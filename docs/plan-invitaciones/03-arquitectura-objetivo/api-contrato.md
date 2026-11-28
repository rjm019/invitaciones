# Contrato de la API (v1)

- **Base URL:** `{API_URL}/api`.
- **Respuestas:** JSON (Laravel API Resources).
- **Errores de validación:** `422` con `{ message, errors }`.
- **Autenticación:**
  - **Panel del dueño:** `clave_panel` (en `ajustes.csv`, o en el Excel en el formato anterior) → token cifrado que se manda como `Authorization: Bearer` (ver "Panel del dueño" abajo). Sanctum y Breeze se retiraron el 13-oct.
  - **Gestor:** cada persona con su usuario y su clave → token cifrado con alcance `manager` y su usuario; `GESTOR_CLAVE` enciende el gestor y crea la primera cuenta (ver "Gestor" abajo).
  - **Público:** sin login; el **token** de la URL es la credencial.
- **Almacenamiento:** sin base de datos. El evento sale de `eventos/<slug>/invitacion.csv` (o, en el formato anterior, de `layout.xlsx`); invitaciones, respuestas, aperturas y ajustes se guardan en CSV en esa carpeta (ver `eventos/README.md`). Una plantilla (`plantilla=SI`) responde 404 en todo lo público y no tiene panel.

---

## Página de la invitación (no es API)

`GET /e/{slug}` y `GET /i/{token}` responden la invitación compilada (`app.html`) con los mismos datos que darían `GET /public/events/{slug}` o `GET /public/invitations/{token}` dentro de `<script>window.__BOOT__={kind, key, data}</script>`. `GET /panel/{slug}` trae `{ brand }`, lo mismo que `GET /admin/events/{slug}/brand`. El JSON va escapado contra `</script>`. En `/i/` se registra la apertura, igual que en la API. Con `Cache-Control: no-cache, private` y `X-Robots-Tag: noindex, nofollow` (nada de la SPA se indexa; lo que se busca es la landing). Las rutas del router de Vue (`/`, `/i/…`, `/e/…`, `/panel/…`, `/gestor…`) responden `200`; cualquier otra que no sea `/api` ni `/media` da la misma página ("no encontramos esta página") con **`404`** (17-oct; antes era `200`, un "404 suave" para los buscadores).

## Público

### `GET /public/invitations/{token}`

Devuelve el evento y la invitación (para cuántas personas es y quiénes ya están). Registra la apertura en `aperturas.csv`.

`event` es el mismo objeto que `GET /public/events/{slug}` (el config completo, plano: ver `web/src/types/event.ts`), con una diferencia: aquí la mesa de regalos lleva los datos bancarios de la lluvia de sobres (`gifts.envelope.bank`, `account`, `holder`). El enlace general los recibe vacíos y con `hidden: true` si la sección pide `solo_con_enlace` (lo normal; `GiftPrivacy`).

```json
{
  "event": { "slug": "xv-demo", "theme": "jardin-azul", "rsvp": { "mode": "token", "deadline": "2026-11-06", "open": true }, "sections": ["…"] },
  "invitation": {
    "label": "Familia Pérez",
    "passes": 3,
    "guests": [
      { "slot": 1, "full_name": "Ana Pérez", "attending": true, "responded_at": "2026-10-13T12:00:00-06:00" }
    ],
    "remaining": 2,
    "open": true,
    "closed_message": null,
    "deadline": "2026-11-06",
    "dedication": { "name": "Ana Pérez", "message": "¡Felicidades!", "sent_at": "2026-10-13T12:00:00-06:00" },
    "trivia": { "open": true, "closed_message": null, "result": null },
    "album": { "state": "event_day", "can_upload": true, "used": 0, "remaining": 2, "max": 2, "closes_at": "2026-12-04T00:00:00-06:00", "last_day": "2026-12-03" }
  }
}
```

`dedication` es `null` mientras ese enlace no deje su dedicatoria. `trivia` es `null` si el evento no tiene trivia; si la tiene, `open` dice si ese enlace aún puede participar y `result` trae `{ name, correct, total, seconds }` cuando ya respondió (nunca las respuestas correctas). `album` solo aparece si el evento tiene la sección `album`: `state` es `before` · `event_day` · `after` · `closed`, `can_upload` dice si este enlace puede subir ahora y `remaining` cuántos de sus 2 lugares quedan (nunca trae las fotos pendientes de nadie).

**Errores:** `404` si el token no existe o el evento no está publicado.

### `POST /public/invitations/{token}/rsvp`

**Throttle:** 10/min por IP e invitación. Registra **solo nombres nuevos** en los lugares libres; los ya registrados nunca cambian.

```json
{ "attending": true, "guests": [ { "full_name": "Luis Pérez" } ] }
```

**Validación (en el servidor):**

- `attending`: requerido, booleano (aplica a los nombres de este envío).
- `guests`: arreglo `min:1`, `max:{passes}`; `guests.*.full_name` requerido, máximo 120.
- Un nombre que ya está en la invitación se ignora (reenviar no duplica).
- Más nombres nuevos que lugares libres → `422` "Solo queda 1 lugar en tu invitación." / "Tu invitación ya está completa."
- Después de la fecha límite (fin del día, zona del evento) → `409` "Las confirmaciones cerraron el 6 de noviembre."

**Respuesta `200`:** `{ "invitation": … }` con la misma forma, ya actualizada.

### `POST /public/invitations/{token}/dedication`

**Throttle:** 5/min por IP e invitación. **Una dedicatoria por enlace**; ya guardada, no cambia. No depende de la fecha límite.

```json
{ "name": "Ana Pérez", "message": "¡Muchas felicidades!\nTe queremos." }
```

**Validación (en el servidor):** `name` requerido, máximo 80 (en una línea); `message` requerido, máximo 600 (conserva renglones, máximo una línea en blanco seguida). Si después de limpiar caracteres de control queda vacío → `422`. Si el enlace ya dejó una → `409` "Ya enviaste tu dedicatoria. ¡Gracias!". Se guarda en `dedicatorias.csv`, protegida contra fórmulas de Excel.

**Respuesta `200`:** `{ "invitation": … }` con `dedication` ya lleno.

### `GET /public/events/{slug}/dedications` y `GET /public/invitations/{token}/dedications`

El muro de dedicatorias (solo lectura), para la sección `dedicatoria` con `muro,SI` (en el config, `wall: true` en esa sección; apagado, la llave no existe). Throttle `dedication-wall`: 30 por minuto por IP y evento (o enlace).

**Respuesta `200`:** `{ "dedications": [{ "name": "Ana Pérez", "message": "¡Felicidades!" }] }`, las más recientes primero, máximo 60. **Nunca** trae token, `para`, id interno ni fechas. Las dedicatorias de invitaciones eliminadas no están (pasan a `dedicatorias-eliminadas.csv`). En una muestra (`demo`) la lista va vacía.
**Errores:** `404` si el evento o el token no existen, el evento no está publicado, o ninguna sección de dedicatorias tiene `muro` encendido · `429` por throttle.

### `POST /public/invitations/{token}/trivia/start`

Abre la trivia: el servidor anota el inicio (abrirla otra vez no reinicia el reloj; así mide los segundos). Sin cuerpo. **Throttle:** 10/min por IP e invitación. `404` si el token no existe o el evento no tiene trivia · `409` "La trivia ya cerró." o "Ya respondiste la trivia. ¡Gracias por participar!". **Respuesta `200`:** `{ "total": 10, "started_at": "…" }`. En una muestra no escribe nada.

### `POST /public/invitations/{token}/trivia`

```json
{ "name": "Ana Pérez", "answers": [2, 1, 3] }
```

`answers` trae el número de la opción elegida (desde 1) de cada pregunta, en orden. **Validación (en el servidor):** `name` requerido (máx. 80, una línea); una respuesta por pregunta y dentro de sus opciones (`422`); `409` si ya respondió o ya cerró (`cierra` o el inicio del evento). Se guarda en `trivia.csv`, protegida contra fórmulas de Excel; los segundos van desde `trivia/start`. **Throttle:** 10/min por IP e invitación. **Respuesta `200`:** `{ "result": { name, correct, total, seconds }, "invitation": … }`; las respuestas correctas no se revelan. En una muestra califica pero no guarda.

### `POST /public/invitations/{token}/album`

`multipart/form-data` con **una** foto en `photo` (JPG, PNG o WebP; la web ya la reduce a 1600 px). Hasta 2 por invitación, revisado dentro del `flock`; se recodifica a WebP 1600 px q80 + miniatura 480 px q72, sin EXIF, en `eventos/<slug>/album/` (no público) y queda `pendiente` en `album.csv`. **Throttle:** 6/min por IP y enlace. **Respuestas:** `201 { album: {…} }` · `404` token desconocido o sin álbum · `409` "Todavía no es el día de la fiesta…" · `410` el evento ya terminó · `422` más de 8 MB, más de 4096 px, no es una foto o ya subió sus 2 · `507` el álbum llegó a su tope (`album_max_mb`) · `429` throttle. En una muestra (`demo`) responde `201` sin escribir nada (la web ni siquiera llama: simula la subida).

### `410` — el evento ya terminó

Al terminar el último día del álbum (`album_dias`, 5–20, desde el día siguiente al evento), `GET /public/events/{slug}`, `GET /public/invitations/{token}` y cualquier otra llamada de un enlace responden `410 { message: "Este evento ya terminó. ¡Gracias por acompañarnos!", ended: true, brand: { title, theme, palette, fonts } }`; la web muestra esa pantalla con los colores del evento. En ese momento (la primera petición, `AlbumService::closeIfDue`) se borra el álbum completo. El panel y los CSV se quedan.

### `GET /media/{slug}/album/{archivo}`

Solo las fotos **elegidas** (`<id>.webp` y `<id>-480.webp`), de `eventos/<slug>/media/album/`; en producción las sirve Apache (`AliasMatch`). Las pendientes no están en esa carpeta: `404`.

### `GET /public/events/{slug}` (modo abierto, sin pases)

Devuelve solo `event` (sin los datos bancarios "solo con enlace" de `gifts.envelope`; la página `/e/{slug}` ya precargada, igual). Si `config.rsvp.mode = "open"`, también existe `POST /public/events/{slug}/rsvp` con `{ family_name, guests[], song, message }`, protegido con throttle y honeypot.

### `GET /public/events/{slug}/weather`

Clima del día del evento en la ciudad del salón (Open-Meteo, con caché en el servidor). Throttle 60/min.

```json
{
  "weather": {
    "kind": "typical",
    "date": "2026-11-28",
    "place": "Pachuca, Hidalgo",
    "day": { "code": 3, "max": 20.6, "min": 7.9, "rain_chance": 4 },
    "hours": [ { "time": "17:00", "temp": 16.8, "code": null, "rain_chance": null, "is_day": true } ],
    "years": [2016, 2025],
    "updated_at": "2026-10-13T13:10:34-06:00",
    "forecast_from": "2026-11-13"
  }
}
```

- `kind`: `forecast` desde 16 días antes (se pide de nuevo cada 30 min); antes, `typical`: la misma fecha ±3 días en los últimos 10 años (se guarda 30 días). En `typical`, `rain_chance` es el % de días con lluvia (≥ 1 mm).
- `hours`: inicio de la fiesta y cada 2 h, hasta 6 h después (sin pasar de medianoche).
- `weather: null` si el evento ya pasó o Open-Meteo falló sin una respuesta guardada para esa fecha.
- Ubicación: `clima_coordenadas` → coordenadas dentro de `salon_maps` → `salon_ciudad` buscada en Open-Meteo.
- `404` si el evento no existe o no está publicado.

### `GET /public/invitations/{token}/pass.pdf` (fase 5)

PDF con el nombre de la familia, los asistentes y un QR (que contiene el token).

**Disponibilidad:**

- Solo cuando `status = confirmed`.
- Desde el día en que se abre el registro (configurable).

---

### Cotizaciones (landing)

| Método | Ruta | Qué hace |
|---|---|---|
| POST | `/public/quotes` | `{ telefono, nombre?, tipo: boda\|xv\|graduacion\|otro, fecha_evento?: AAAA-MM-DD, idea? (600), pagina?, privacidad: aceptado, empresa (trampa), t (ms en que se abrió la página) }` → `201 { ok }`. El teléfono se guarda en E.164 (`+52` + 10 dígitos; otro país con `+`). `422` con mensajes en español · `429` después de 5 por hora por IP. Si el campo trampa trae algo o pasan menos de 3 s desde `t`, responde `201` pero no guarda (contra robots, sin captcha). Sin JS (POST de formulario): redirige a `/cotizacion-enviada`, o a `/#cotizar` si algo está mal. Se guarda en `eventos/_gestor/cotizaciones.csv` y, después de responder, se avisa por correo a `COTIZACIONES_CORREO` (si está) |

### Visitas (estadísticas)

| Método | Ruta | Qué hace |
|---|---|---|
| POST | `/public/visits` | Cada página vista: la landing (`landing.ts`), `/e/{slug}` y `/i/{token}` (al cargar la invitación) lo mandan con `navigator.sendBeacon`. Cuerpo JSON enviado como `text/plain` (sin OPTIONS): `{ pagina, ref?, utm_source?, utm_medium?, utm_campaign?, evento?, muestra?, equipo? }` → siempre `204` (la página nunca ve un error) · `429` después de 60/min por IP. El servidor pone la IP (`$request->ip()`; vacía con `DNT: 1` o `Sec-GPC: 1`), el dispositivo, el sistema y el navegador (User-Agent) y de dónde llegó (utm_source, luego el dominio de `ref`, luego la app: Instagram, Facebook, TikTok; si no, "Directo"). No anota robots ni vistas previas (Googlebot, WhatsApp, facebookexternalhit…), páginas raras ni eventos que no existen. `/i/{token}` se anota como `/i` con su evento: **el token nunca se guarda**. `equipo: true` (hay sesión del gestor en ese navegador) se anota pero no cuenta. Se guarda en `eventos/_gestor/visitas/AAAA-MM-DD.csv` |

## Panel del dueño (sin base de datos)

Se entra con `clave_panel` (mínimo 8 caracteres): en `ajustes.csv`, donde la pone el gestor, o en el layout (`evento → clave_panel`) en el formato anterior. La sesión es un token cifrado con `APP_KEY` (12 h; deja de servir si la clave cambia) que se manda como `Authorization: Bearer`.

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/admin/events/{slug}/brand` | Sin sesión, para la entrada: `{ brand: { title, theme, palette, fonts } }`. `title` es `titulo_panel` del layout o, en unos XV, "XV de {festejada_corto}". Sin fotos ni datos del evento. `404` evento desconocido · throttle 60/min |
| POST | `/admin/events/{slug}/session` | `{ password }` → `{ token, expires_at }`. `422` clave incorrecta · `403` evento sin clave · throttle 5/min |
| GET | `/admin/events/{slug}` | `{ version, brand: { title, theme, palette, fonts, subtitle, celebrant, starts_at, timezone, venue: { name, city }, assets, card: { background, phrase, text } }, event, rsvp: { deadline, open, changes_used, changes_left, max_changes, notices?: { max, items: [{ kind, text }], templates: [{ kind, label, default }] } }, summary: { invitations, seats, attending, declined, empty }, invitations: [{ id, label, passes, url, message, whatsapp_url, guests: [{ slot, full_name, attending, table, responded_at }], opens, created_at }], dedications: [{ invitation, label, name, message, sent_at }], trivia: { total, closes_at, ranking: [{ rank, invitation, label, name, correct, total, seconds, sent_at }] }, album: { state, closes_at, last_day, days, used_bytes, max_bytes, percent, near_limit, counts: { pending, chosen }, photos: [{ id, invitation, label, status: pending\|chosen, width, height, uploaded_at }] } \| null, max_passes }` (dedicatorias: la más reciente primero; `trivia`: por aciertos y, en empate, menos segundos; `null` si no hay) y `album` (`null` si el evento no tiene álbum; con el álbum ya cerrado, `state: closed` y sin fotos). `message` es el texto de `mensaje_whatsapp` ya armado; el panel lo manda sin el enlace junto al PDF de la invitación. `brand.card` sale de `tarjeta_fondo`, `tarjeta_frase` y `tarjeta_texto` del layout (`null` si no están) |
| POST | `/admin/events/{slug}/invitations` | `{ passes: 1…30, label? }` → `201 { invitation }` |
| DELETE | `/admin/events/{slug}/invitations/{id}` | Elimina la invitación con sus invitados y su dedicatoria → el panel actualizado. `404` si no existe o ya se eliminó. El enlace deja de abrir |
| PUT | `/admin/events/{slug}/deadline` | `{ deadline: AAAA-MM-DD }` → `{ rsvp }`. Entre hoy y el día del evento; **máximo 3 cambios** (`409` después) |
| PUT | `/admin/events/{slug}/notices` | `{ notices: [{ kind, text }] }` (en orden; vacío los quita) → `{ rsvp }`. Hasta `avisos_max`; `kind`: `confirmacion` (una sola vez y con `{cuando}`), `vestimenta`, `ubicacion`, `personalizable`; texto de 1 a 160 caracteres (`422` si no). `409` si el gestor no permite avisos. La invitación personal los recibe como `invitation.notices: [{ kind, text }]` (y `deadline_days` si va el de confirmación) |
| GET | `/admin/events/{slug}/album/{id}/{photo\|thumb}` | Una foto del álbum (pendiente o elegida) o su miniatura; solo con la sesión del panel (la web la pide como archivo). `404` si se rechazó o no existe |
| PUT | `/admin/events/{slug}/album` | `{ ids: [id…], action: choose\|unchoose\|reject }` → el panel actualizado. Elegir copia a `media/album/`; Quitar la regresa a pendiente; Rechazar borra el archivo al instante y libera el lugar de esa invitación. `404` sin álbum · `409` si ya se borró |
| GET | `/admin/events/{slug}/album.zip` | Las fotos elegidas en .zip (`ZipArchive`, sin comprimir, enviado en streaming). `404` sin fotos elegidas · `409` si ya se borró |
| GET | `/admin/events/{slug}/trivia.csv` | El ranking de la trivia en CSV (UTF-8 con BOM): `lugar, nombre, invitacion, aciertos, total, segundos, fecha`. `404` si el evento no tiene trivia |
| GET | `/admin/events/{slug}/version` | `{ version }`: huella de los archivos del evento. El panel la consulta cada 5 s y recarga solo si cambió (en vivo sin base de datos) |
| PUT | `/admin/events/{slug}/invitations/{id}/phone` | `{ phone: string \| null }` → el panel actualizado. `403` si la invitación no tiene recordatorios · `422` teléfono inválido (campo `phone`). `POST …/invitations` también acepta `phone` |
| PUT | `/admin/events/{slug}/reminders` | `{ every_days: 0\|2\|3\|5\|7, consent: bool }` → el panel actualizado. `422` (campo `consent`) si se encienden sin permiso. Con los recordatorios encendidos, el panel trae `reminders: { every_days, options, consent_at, cap, used, per_link_max, with_phone, pending_with_phone, pending_without_phone, next_run, active, stopped_reason }` y en cada invitación `phone` y `reminder: { status, sent, last_sent_at, next_at }`; apagados, todo eso es `null` |
| PUT | `/admin/events/{slug}/tables` | `{ assignments: [{ invitation, slot, table: 1…999 \| null }] }` → el panel actualizado. Todo o nada; `422` si el lugar está vacío o la persona no asistirá |

Sin sesión válida: `401` "Tu sesión terminó. Entra de nuevo."

## Recordatorios por WhatsApp (fase 12)

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/internal/reminders/run` | Lo llama el cron externo con `X-Reminders-Key: <RECORDATORIOS_CLAVE>`. Manda lo que toca hoy (idempotente) → `{ sent, failed, skipped, events, stopped }`. `503` sin clave configurada · `401` clave incorrecta |
| GET | `/webhooks/whatsapp` | Verificación de Meta: `hub.mode=subscribe` + `hub.verify_token` → `hub.challenge`; si no, `403` |
| POST | `/webhooks/whatsapp` | Avisos de Meta, firmados con `X-Hub-Signature-256` (`401` si no cuadra): estados (entregado, leído, fallido) a `recordatorios.csv`; «Ya no recibir» o «BAJA» a `_gestor/whatsapp/bajas.csv` |

## Gestor (`/api/manager`)

Cada persona entra con su usuario y su clave (`eventos/_gestor/usuarios.csv`, solo el hash). `GESTOR_CLAVE` (16 caracteres o más) enciende el gestor —sin ella, todo responde `403`— y sirve para crear la primera cuenta; después ya no entra. La sesión es un token cifrado con alcance `manager` y el usuario (12 h) que se manda como `Authorization: Bearer`; deja de servir si esa persona cambia su clave o pierde el acceso, y si cambia `GESTOR_CLAVE`. Un token del panel no sirve aquí. Todo lo de abajo, salvo la sesión, lleva `throttle:240,1` (el editor guarda solo mientras se escribe). Lo que se publica, crea o cambia en los ajustes queda anotado con el `usuario` y el `nombre` de quien lo hizo. Quien *edita* solo ve y abre las invitaciones que creó o le asignaron (`personas_gestor` en `ajustes.csv`) y todas las plantillas; en cualquier otra, todo `/manager/events/{slug}/…` responde `403` "Esta invitación no está asignada a ti…" (si no existe, `404`). Quien *administra* ve todas.

Lo que viaja es el **diseño**: `{ event, colors, fonts, texts, page, sections: [{ id, fields, items }] }`, las filas de `invitacion.csv` agrupadas. La **versión** es la huella del archivo: `b-…` el borrador, `p-…` lo publicado, `a-…` un evento todavía en el formato anterior.

| Método | Ruta | Cuerpo → respuesta |
|---|---|---|
| GET | `/manager/session` | `{ enabled, setup }`: si el gestor está encendido y si falta crear la primera cuenta · throttle 60/min |
| POST | `/manager/session` | `{ username, password }` → `{ token, expires_at, user }` · `422` usuario o clave incorrectos (el mismo mensaje si el usuario no existe) · `403` sin `GESTOR_CLAVE`, o cuenta sin acceso (solo si la clave era correcta) · throttle 5/min por IP |
| POST | `/manager/setup` | `{ master_password, name, username, password }` → `201 { token, expires_at, user }`: la primera cuenta, que administra · `409` si ya hay cuentas · `422` clave maestra incorrecta o datos inválidos · throttle 5/min por IP |
| GET | `/manager/me` | `{ user }` · `user` = `{ username, name, role: admin\|editor, active, must_change_password, created_at, last_login_at }` (nunca la clave) |
| PUT | `/manager/me/password` | `{ current_password, password }` (10–128 caracteres, distinta de la actual y del usuario) → `{ token, expires_at, user }`: las sesiones anteriores de esa persona dejan de servir · `422` · throttle 5/min por persona |
| GET | `/manager/users` | Solo *admin* (`403` si no): `{ users }` |
| POST | `/manager/users` | Solo *admin*: `{ name, username, role }` → `201 { user, password }` (clave temporal; se ve esta vez y la persona la cambia al entrar) · `409` usuario repetido · `422` |
| GET | `/manager/quotes` | Solo *admin*: `{ quotes: [{ id, created_at, name, phone, type, event_date, idea, page, status, note, handled_by, updated_at }], new }` (la más reciente primero) |
| GET | `/manager/quotes/count` | Solo *admin*: `{ new }` (el contador del inicio del gestor, cada minuto) |
| PUT | `/manager/quotes/{id}` | Solo *admin*: `{ status?: nueva\|contactada\|cotizada\|cerrada\|descartada, note? }` → `{ quote }` (anota quién la atendió) · `404` · `422` |
| DELETE | `/manager/quotes/{id}` | Solo *admin*: la borra del archivo (derechos ARCO) → `204` · `404` |
| GET | `/manager/quotes/export` | Solo *admin*: `cotizaciones.csv` (UTF-8 con BOM, para Excel) |
| GET | `/manager/visits?dias=1\|7\|30\|90\|365&alcance=sitio\|invitaciones\|todo` | Solo *admin*: `{ from, to, scope, totals: { visits, visitors, team, quotes, conversion }, days: [{ date, visits, visitors }], pages, origins, campaigns, devices, systems, browsers: [{ label, visits, visitors }], events: [{ slug, demo, visits, visitors, general, personal }], recent: [{ at, page, kind, origin, campaign, device, system, browser, ip }] }`. `sitio` = la landing; `invitaciones` = invitaciones, enlaces personales y muestras. Sin las visitas del equipo (`team` las cuenta). `visitors` = personas distintas (misma IP y navegador). `quotes` = cotizaciones que llegaron esos días; `conversion` = cotizaciones por cada 100 personas (`null` en `invitaciones`). `recent`: las últimas 60. `422` con otro periodo |
| GET | `/manager/visits/count` | Solo *admin*: `{ today }`: visitas a la landing hoy (el contador del botón "Estadísticas", cada minuto) |
| GET | `/manager/visits/export?dias=…` | Solo *admin*: `visitas-<desde>-a-<hasta>.csv` con todo lo anotado esos días (con la IP y las del equipo; UTF-8 con BOM) |
| PUT | `/manager/users/{username}` | Solo *admin*: `{ name?, role?, active?, reset_password?, password?, temporary? }` → `{ user, password? }`. `password` es la clave que escribe o genera quien administra (10 a 128 caracteres, sin espacios); con `temporary` (por omisión `true`) la persona la cambia al entrar. Sus sesiones abiertas se cierran · `404` · `422` si te quitas el acceso o el rol a ti, pides o pones tu propia clave, la clave no cumple o no quedaría nadie activo que administre |
| GET | `/manager/catalog` | `{ catalog }`: tipos de sección (campos, lista, adornos, bloques de texto, `hidden_without`), grupos de `evento`, colores, fuentes, efectos, límites |
| GET | `/manager/events` | Solo las que ve esa persona: `{ events: [{ slug, title, type, celebrant, starts_at, published, template, demo, format: design\|legacy, has_draft, pending, updated_at, last_publish: null\|{ published_at, origin, by: null\|{ username, name } }, people: [usernames], cover: { theme, colors, font }, counts: { invitations, guests, attending } }], user }`. `user` son los datos al día de quien pide (lo mismo que `/me`): el inicio no los pide aparte. Las plantillas traen sus conteos en 0 (no tienen invitados). `demo` = una muestra de la landing (`demo=SI` en `ajustes.csv`): el inicio la pone en su pestaña "Muestras" |
| POST | `/manager/events` | `{ slug, source: blank\|event, from?, template?, event? }` → `201 { slug, panel_password }`. Quien la crea queda asignado; solo se copia lo que esa persona ve (`403` si no) (clave nueva; `null` en plantillas) · `409` ya existe · `422` slug inválido o reservado (`vista-previa`, `gestor`, `api`, `media`, `nuevo`). Copia el diseño y `media/` (sin `originales/`); nunca los CSV del sistema, `respaldos/` ni `borrador/`. Nace con `publicado=NO` |
| DELETE | `/manager/events/{slug}` | `{ confirm? }` · solo quien *administra* (`403` si no). Una invitación o muestra visible, con enlaces o con respuestas pide `confirm` = su dirección (`422` con `errors.confirm` si falta o no coincide); una plantilla o una invitación nueva y oculta, no. `200 { deleted }` · `404` no existe. La carpeta no se borra: pasa completa a `eventos/_gestor/papelera/<slug>-<AAAAMMDD-HHMMSS>/` y `papelera.csv` anota quién, qué era (`invitacion`, `plantilla`, `muestra`) y cuántos enlaces y confirmados tenía. Sus enlaces, su panel y su media dejan de abrir; para recuperarla, se regresa la carpeta a `eventos/` |
| GET | `/manager/events/{slug}/design` | `{ slug, design, version, source: draft\|live\|legacy, has_draft, pending, changes, config, issues, brand, settings, warnings, conversion: null\|{ identical, differences, errors } }`. Un evento en el formato anterior llega convertido (todavía sin escribir nada) |
| PUT | `/manager/events/{slug}/draft` | `{ design, version }` → `{ version, has_draft, pending, changes, config, issues, brand }`. La `config` se arma en modo tolerante (con errores, igual responde). `409 { message, version, design }` si alguien guardó antes · `422` si el diseño pasa de los límites |
| DELETE | `/manager/events/{slug}/draft` | Descarta el borrador → lo mismo que `GET design` |
| POST | `/manager/events/{slug}/publish` | `{ version, replace_owner_deadline? }` → `{ published_at, migrated, version }` más lo mismo que `GET design` (el editor queda al día sin pedirlo otra vez) · `422 { issues }` si hay errores · `409` versión vieja. Respalda lo publicado, escribe atómico, borra el borrador y anota en `respaldos/publicaciones.csv`. Con `replace_owner_deadline`, quita la fecha que movió el cliente |
| PUT | `/manager/events/{slug}/settings` | `{ panel_password?, published?, people?, owner_deadline?, deadline_changes? }` → `{ settings }`. Aplica al instante; `panel_password` se escribe a mano o se genera en el gestor (8 a 64 caracteres, sin espacios) y el historial anota "(cambiada)", nunca la clave; `null` la quita y apaga el panel (`422` si la clave también está escrita en el layout anterior o en `invitacion.csv`). Solo quien administra (`403` si no): `people` (los usuarios que la ven en el gestor; `422` si alguno no existe), `owner_deadline: null` (quita la fecha límite que movió el cliente; una fecha nueva → `422`: va en la invitación y se publica) y `deadline_changes` (0 a 3: los cambios de fecha que ya usó el cliente). `settings.people` = `[{ username, name, role, active }]` |
| GET | `/manager/events/{slug}/history` | `{ current: null\|{ published_at, origin, by }, versions: [{ id, published_at, origin, by, replaced_at, bytes }] }` (las últimas 50). `current` es la que ven los invitados; en cada versión de antes, `published_at`/`origin`/`by` salen de la bitácora (`null` si no hay registro) y `replaced_at` es cuándo dejó de verse. `origin`: `borrador`, `formato anterior`, `nueva` o `copia de <slug>` |
| POST | `/manager/events/{slug}/history/{id}/restore` | Esa versión pasa al borrador → lo mismo que `GET design` |
| GET | `/manager/events/{slug}/media` | `{ files: [{ name, url, kind, bytes, width, height, modified, used_in }], total_bytes }` |
| POST | `/manager/events/{slug}/media` | `multipart: file, purpose?: fondo\|foto\|adorno, trim?` → `201 { file }`. Imágenes jpg, png, webp o gif (≤ 15 MB, revisadas con `finfo`; nunca SVG ni HTML) → WebP con nombre único (`nombre-3f9a.webp`); audio mp3 o m4a (≤ 20 MB) |
| DELETE | `/manager/events/{slug}/media/{file}` | `204` · `409 { used_in }` si la invitación (publicada o borrador) lo usa |
| GET | `/manager/events/{slug}/export?format=csv\|xlsx\|zip` | El archivo (`invitacion-<slug>.<formato>`). El zip lleva `invitacion.csv` y `media/`. Nunca la clave |
| POST | `/manager/events/{slug}/import` | `multipart: file` (csv, xlsx —también del formato anterior— o zip) → lo mismo que `GET design` + `import: { warnings, media }`. Queda en el borrador. Revisa zip-slip, tamaño (200 MB) y cantidad de archivos (300) |

Sin sesión válida: `401` "Tu sesión terminó. Entra de nuevo."

## CORS (`.env`)

```dotenv
APP_URL=https://api.tudominio.com
FRONTEND_URL=https://invitaciones.tudominio.com
```

`config/cors.php`: `allowed_origins => [env('FRONTEND_URL')]` y `paths => ['api/*']`, sin cookies (`supports_credentials = false`): todo va con tokens.
