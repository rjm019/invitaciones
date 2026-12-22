# Despliegue (Fly.io)

**En producción desde el 13-oct-2026:** https://invitaciones-jiro.fly.dev. El primer evento es `/e/nat`, con su panel en `/panel/nat`. **Hoy (16-oct): release v10**, con todo `main`: el gestor, la landing en `/` y sus tres muestras, los temas `marfil` y `nueva-york` y la mesa de regalos.

Se eligió Fly.io porque es barato y tiene disco persistente. La app guarda todo en CSV, así que necesita un disco que sobreviva a reinicios y un solo servidor escribiendo. Los planes gratis de Koyeb y Render borran el disco y Cloud Run no tiene candados de archivo; la comparación está en `09-avance.md`.

## Cómo está armado

| Pieza | Valor |
|---|---|
| Cuenta | Personal (organización *personal*; `fly auth whoami`) |
| App | `invitaciones-jiro`, región `dfw` (Dallas) |
| Servidor | 1 máquina `shared-cpu-1x`, 512 MB, sin swap. Sin visitas se **suspende** (guarda su memoria) y despierta en unos cientos de ms; si Fly no puede reanudarla, arranca de cero (~5 s) |
| Disco | Volumen `eventos` de 1 GB, cifrado, montado en `/data` |
| Datos | `/data/eventos/<slug>/` (layout, media y los CSV que escribe la app), `/data/eventos/_gestor/usuarios.csv` (las cuentas del gestor) y `/data/cache/` (clima y límites de envíos) |
| Secretos | `APP_KEY` (`fly secrets`). Si cambia, se cierran las sesiones del panel y del gestor. `GESTOR_CLAVE` (16 caracteres o más): enciende `/gestor` y sirve para crear la primera cuenta (después cada persona entra con la suya); sin ella el gestor no abre y, si cambia, se cierran todas las sesiones del gestor (puesta el 15-oct). *Revisado el 16-oct: en Fly solo están `APP_KEY` y `GESTOR_CLAVE`.* Cotizaciones de la landing (opcional): `COTIZACIONES_CORREO` (a dónde llega el aviso) y el correo por SMTP de Resend: `MAIL_MAILER=smtp`, `MAIL_HOST=smtp.resend.com`, `MAIL_PORT=465`, `MAIL_SCHEME=smtps`, `MAIL_USERNAME=resend`, `MAIL_PASSWORD=<API key de Resend>`, `MAIL_FROM_ADDRESS=onboarding@resend.dev` (mientras no haya dominio propio, Resend solo entrega a la cuenta dueña de la key). Sin ellos, las cotizaciones solo se ven en el gestor |
| Costo | ~2–3 USD/mes (máquina por uso + disco 0.15 USD/GB) |

**Imagen** (`Dockerfile` de la raíz):

- Se arma en dos etapas: primero se compila la invitación (Vue, con `VITE_API_URL` vacío) y luego va con Laravel sobre `php:8.3-apache`.
- Apache sirve los archivos de `public/` con `KeepAlive Off` (con prefork, cada conexión abierta del proxy ocupaba un proceso y las demás hacían fila).
- Cualquier ruta que no sea `/api` ni `/media` responde `public/app.html`, que es la invitación compilada (`SpaController`). En `/e/{slug}` y `/i/{token}`, la página ya lleva los datos en `window.__BOOT__`, así la invitación no espera otra petición.
- **La media la entrega Apache directo** (`AliasMatch` a `${EVENTOS_PATH}/<slug>/media/<archivo>`), sin arrancar PHP por cada foto: con las mismas reglas que `MediaController` (solo el primer nivel de `media/`, extensiones de imagen, audio y `mp4`; `_gestor`, `originales/` y `..` nunca coinciden) y sus encabezados (`Cache-Control` de 7 días, `nosniff`, `noindex`). Además contesta 304 y rangos (el MP3 y los MP4 de la sección `video`, que necesitan `Range` para adelantar). Lo que no coincida lo sigue respondiendo Laravel; en desarrollo, todo.
- **Álbum de los invitados (fase 9 §6, sin desplegar):** `eventos/<slug>/album/` (fotos pendientes) queda fuera de `/media` y Apache no la sirve; las elegidas se copian a `eventos/<slug>/media/album/` y las entrega un `AliasMatch` propio (`^/media/<slug>/album/<id>(-480).webp`) en `deploy/apache-site.conf`, así que el álbum **necesita `fly deploy`** para servir sin PHP. El álbum de un evento pesa como máximo `album_max_mb` (300 por defecto) y se borra completo a los 5–20 días del evento: el disco de 1 GB lo recupera solo (limpieza perezosa en la primera petición después del cierre, o `php artisan album:cerrar <slug>` por SSH). Una subida procesa una foto a la vez por evento y `ImageOptimizer` sube `memory_limit` a 256 MB solo mientras decodifica (pico medido ~139 MB con 12 MP). `deploy/subir-evento.sh` no toca `album/` ni `album.csv` (son datos que escribe la app).
- **Compresión:** el HTML, el CSS y el JS los comprime Apache (`deflate.conf` de Debian). El JSON lo comprime el proxy de Fly al salir (se ve sin `Vary` de Apache), así que Apache no lo hace: solo gastaría CPU. Si algún día se agrega un `AddOutputFilterByType`, va fuera del `VirtualHost`: dentro reemplaza la lista de `deflate.conf`.
- Las páginas (invitación, panel y gestor) no abren sesión de Laravel ni mandan cookies: nada las usa (la API trabaja con tokens).
- `.dockerignore` deja fuera `eventos/`, `docs/`, `recepcion/`, los `.env` y lo de la boda original en `web/public` (fotos reales y una canción con derechos).
- `deploy/` trae la configuración de Apache (12 procesos como máximo), la de PHP y el arranque. El arranque crea las carpetas del disco, le pasa `EVENTOS_PATH` a Apache y deja en caché la configuración, las rutas, las vistas y los eventos de Laravel (`php artisan optimize`).
- PHP acepta subidas de hasta 60 MB (`upload_max_filesize=60M`, `post_max_size=64M`) para el audio, los videos MP4 (tope de 40 MB en la app, sin re-codificar) y los zip del gestor; cada imagen se limita en la app (15 MB y un máximo de megapíxeles, con `memory_limit` alto solo mientras se convierte a WebP).
- En `/gestor*` la página lleva `X-Robots-Tag: noindex` y `Content-Security-Policy: frame-ancestors 'self'` (la vista previa es un iframe del mismo sitio).

**Variables** (`[env]` de `fly.toml`):

- `APP_ENV=production`, `APP_DEBUG=false`, `LOG_CHANNEL=stderr`.
- `EVENTOS_PATH=/data/eventos` y `CACHE_FILE_PATH=/data/cache`.
- `APP_URL` y `FRONTEND_URL` = la URL pública. Los enlaces que genera el panel salen de `FRONTEND_URL`.
- Laravel confía en el proxy de Fly (`trustProxies`), así que las URLs de media salen con `https`. No hay base de datos: la caché y la sesión usan archivos.

## Comandos

```bash
fly auth login                         # una vez, con la cuenta de Fly
fly deploy --ha=false                  # publicar el código (un solo servidor: el disco es de uno)
deploy/subir-evento.sh nat             # subir o actualizar media/ (y el layout, si sigue en el formato anterior)
deploy/subir-evento.sh nat --forzar    # además reemplaza invitacion.csv en el servidor (respalda antes la de allá)
deploy/bajar-evento.sh nat             # traer todo el evento del servidor a eventos/nat-servidor-<fecha>/
deploy/plantillas/subir.sh nueva-york  # crear la plantilla en el servidor (si ya existe no la toca; --forzar reemplaza su invitacion.csv)
deploy/demos/subir.sh                  # reemplazar las tres muestras de la landing
fly logs                               # ver lo que pasa
fly ssh console                        # entrar al servidor
fly ssh sftp get /data/eventos/nat/respuestas.csv respuestas.csv   # bajar las respuestas
fly ssh console -C "php /var/www/api/artisan gestor:usuario"        # ver las cuentas del gestor
fly volumes snapshots list <id-del-volumen>                            # respaldos del disco
```

`deploy/subir-evento.sh <slug>` manda `media/` (sin `media/originales`) y, si el evento sigue en el formato anterior, su layout (`layout.xlsx` o sus CSV). **Nunca pisa** lo que escribe la app en producción: invitaciones, respuestas, dedicatorias, aperturas, ajustes, respaldos ni el borrador del gestor.

- `invitacion.csv` solo se sube con `--forzar`: en producción la edita el gestor. Antes de reemplazarla, guarda la del servidor en `respaldos/invitacion-subida-AAAAMMDD-HHMMSS.csv`. Si allá hay un borrador sin publicar, lo avisa (sigue ahí).
- `deploy/bajar-evento.sh <slug> [carpeta]` trae todo lo del servidor a una carpeta **nueva** (por defecto `eventos/<slug>-servidor-AAAAMMDD-HHMM/`); nunca pisa la local.
- Los dos se probaron con un `fly` simulado (el servidor en una carpeta temporal), no contra Fly.

## Respaldos

- Fly hace una copia (snapshot) diaria del volumen y la guarda unos días.
- La API guarda una copia del día de cada CSV antes de cambiarlo (`respaldos/`), pero en el mismo disco.
- Antes y después del evento, baja el evento completo con `deploy/bajar-evento.sh <slug>` (o solo `respuestas.csv`, `dedicatorias.csv` e `invitaciones.csv` con `fly ssh sftp get`).
- Cada publicación del gestor guarda la versión anterior en `respaldos/` (las últimas 50) y se puede restaurar desde su historial.
- Las cuentas del gestor: `fly ssh sftp get /data/eventos/_gestor/usuarios.csv` (solo trae los hash de las claves, nunca las claves).
- **Si nadie recuerda su clave del gestor:** `fly ssh console -C "sh -c 'cd /var/www/api && php artisan gestor:usuario <usuario> --clave-nueva && chown -R www-data:www-data /data/eventos/_gestor'"` muestra una clave temporal (la persona elige la suya al entrar). El `chown` es porque el comando corre como root y la app escribe como `www-data`.

## Pendiente

- ~~**Una sola vez, antes del próximo `subir-evento.sh`:** mover la carpeta del evento a `nat`.~~ *Hecho: revisado en el disco el 16-oct.*
- **Recordatorios por WhatsApp (fase 12):** `WHATSAPP_DRIVER=meta`, `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_TEMPLATE` (por omisión `recordatorio_rsvp`) y `RECORDATORIOS_CLAVE` con `fly secrets set`. Sin ellos no se manda nada (en local, `WHATSAPP_DRIVER=log` solo escribe en el log). Después, un cron externo (cron-job.org o GitHub Actions), cada hora de 10:00 a 19:00 hora del centro: `curl -X POST -H "X-Reminders-Key: …" https://invitaciones-jiro.fly.dev/api/internal/reminders/run` (despierta la máquina suspendida). Pasos de Meta en `04-fases/fase-12-recordatorios-whatsapp.md`.
- Los secretos del correo de las cotizaciones (`MAIL_*` y `COTIZACIONES_CORREO`): la landing ya está publicada y sin ellos el aviso solo llega al gestor.

- Vista previa de WhatsApp (Open Graph). Como Laravel ya sirve `app.html`, se puede inyectar el título y la imagen de cada evento ahí.
- Dominio propio (opcional): `fly certs add <dominio>`, y luego cambiar `APP_URL` y `FRONTEND_URL`.
- CI con las pruebas antes de cada `fly deploy`.
- Confirmar con `fly machine status` que la máquina queda `suspended` (no `stopped`) después de unos minutos sin visitas. Si no, la otra salida es dejar una encendida (`min_machines_running = 1`, ~3 USD/mes).

## Gestor: primera publicación (runbook)

**Solo cuando lo pidas.** Conviene hacerlo fuera de horas pico.

> **15-oct:** pasos 1 y 2 hechos (tu `GESTOR_CLAVE` y `fly deploy`, release v6). Ese día también se subió el Excel de NAT con la clave nueva del panel (`deploy/subir-evento.sh nat`; el contenido público quedó idéntico).
>
> **16-oct, revisado en el disco:** el paso 3 (tu cuenta, `_gestor/usuarios.csv`) y el 7 (NAT migrada, "formato anterior", 15-oct a las 19:19 UTC) ya están. NAT tiene un borrador sin publicar en el gestor. Los pasos 4–6 y 8 no se pueden comprobar desde aquí; el 8 (revisar) sigue sirviendo.

0. **Antes:** lo pendiente de `09-avance.md` → "Qué falta": renombrar la carpeta en el disco (`mv … /data/eventos/nat`) y subir el Excel de NAT con lo último (`deploy/subir-evento.sh nat`). La migración del paso 7 parte del Excel que hay **en el servidor**.
1. **La clave maestra:** `fly secrets set GESTOR_CLAVE='mi-clave-de-16-o-mas'` (escribe tu clave entre las comillas, **sin** `< >`: todo lo que quede entre las comillas es la clave). Reinicia la máquina unos segundos. La eliges tú; no se escribe en ningún archivo. Con `--stage` solo queda en espera hasta el siguiente `fly deploy` (o `fly secrets deploy`).
2. **El código:** merge de `feature/gestor-plantillas` a `main` y `fly deploy --ha=false`. NAT sigue funcionando con su Excel: un evento sin `invitacion.csv` se lee como antes.
3. **Tu cuenta:** abre `https://invitaciones-jiro.fly.dev/gestor` → "Crea la primera cuenta" con la clave maestra, tu nombre, tu usuario y tu clave. Es la única vez que se usa la maestra para entrar. A las demás personas las agregas desde tu menú → "Personas del gestor".
4. **Respaldo:** `deploy/bajar-evento.sh nat` (copia completa en tu Mac).
5. **Ensayo:** en el gestor, "Nueva invitación" → "Copiar /e/nat" como `nat-ensayo`. Cambia algo, publica y revisa la vista previa y el historial (debe decir que tú la publicaste). Después bórrala: `fly ssh console -C "rm -rf /data/eventos/nat-ensayo"`.
6. **Revisar la migración:** `fly ssh console -C "sh -c 'cd /var/www/api && php artisan invitacion:migrar nat --probar'"`. Debe decir que la invitación queda **idéntica**. Si muestra diferencias, para aquí.
7. **Migrar:** `fly ssh console -C "sh -c 'cd /var/www/api && php artisan invitacion:migrar nat && chown -R www-data:www-data /data/eventos/nat'"`. Escribe `invitacion.csv`, pasa `clave_panel` y `publicado` a `ajustes.csv`, copia el Excel a `respaldos/formato-anterior-<fecha>/` y lo anota en la bitácora como "Terminal". No toca invitaciones ni respuestas.
8. **Revisar:** `/e/nat`, una `/i/<token>` que ya hayas mandado, `/panel/nat` (la misma clave de siempre) y `/gestor` (NAT ya sin "Formato anterior").

**Si algo sale mal:** borra `/data/eventos/nat/invitacion.csv` y quita `clave_panel` y `publicado` de `/data/eventos/nat/ajustes.csv` (o restaura el `ajustes-<fecha>.csv` de `respaldos/`). El Excel sigue en su lugar, así que NAT vuelve a leerse como antes.

**Después:** los cambios de NAT se hacen en el gestor (o con `--forzar`, sabiendo que reemplaza lo de allá). `deploy/subir-evento.sh nat` sigue sirviendo para subir media.

## Plantillas y una invitación armada en local

**Plantilla del repositorio** (`deploy/plantillas/<nombre>/`):

```bash
deploy/plantillas/subir.sh nueva-york
```

- Crea `/data/eventos/plantilla-nueva-york/` con su `invitacion.csv` y `ajustes.csv` (`plantilla=SI`, `publicado=NO`), como `instalar.sh` en local. Después aparece en `/gestor` → Plantillas.
- **16-oct:** ya se subió, pero era la versión de solo la portada. La completa (las 18 secciones) se sube con `deploy/plantillas/subir.sh nueva-york --forzar`.
- Para quitar una plantilla o una invitación: en el gestor, ⋯ → "Eliminar…" (una invitación ya compartida pide escribir su dirección). Pasa completa a `/data/eventos/_gestor/papelera/`, y se recupera con `fly ssh console -C "mv /data/eventos/_gestor/papelera/<carpeta> /data/eventos/<slug>"`.
- Si allá ya existe, no la toca: puede tener cambios hechos en el gestor. `--forzar` reemplaza su `invitacion.csv` (guarda antes la del servidor en `respaldos/invitacion-subida-<fecha>.csv`) y deja sus ajustes; si hay un borrador, lo avisa.
- No hace falta `fly deploy`: el código del tema ya va en la imagen (release v10).
- Sin consola: en el gestor, *Nueva* → en blanco, como plantilla → *Importar* `deploy/plantillas/nueva-york/invitacion.csv` → *Guardar plantilla*.

**Una invitación armada en local** (por ejemplo, Ximena: en local `eventos/ximena`; en producción ya existe `xv-ximena`, oculta y con un borrador):

1. En local, exportarla con su media. Queda en `eventos/`, fuera de git:
   ```bash
   docker compose exec api php artisan invitacion:exportar ximena --formato=zip --salida=/var/www/eventos/ximena.zip
   ```
2. En `/gestor` de producción, abrir `xv-ximena` → ⋯ → *Descargar o importar* → *Importar* el zip. Reemplaza el borrador de allá y sube la media (la foto del salón y las de los hoteles).
3. Revisar en la vista previa (celular y computadora; *Enlace general* y *Invitación personal* para la mesa de regalos) y tocar *Publicar*.
4. En *Datos generales*: *Visible* y la clave del cliente (el panel queda en `/panel/xv-ximena`).
5. Borrar `eventos/ximena.zip` de tu Mac.

**Por terminal** (así se subió Ximena el 16-oct; el respaldo de lo que había allá quedó en `eventos/xv-ximena-servidor-20261016-1006/`). Queda en el borrador y nunca publica:

```bash
deploy/bajar-evento.sh xv-ximena                                   # respaldo de lo que hay allá
docker compose exec api php artisan invitacion:exportar ximena --formato=zip --salida=/var/www/eventos/ximena.zip
fly ssh console -C "sh -c 'cat > /tmp/ximena.zip'" < eventos/ximena.zip
fly ssh console -C "sh -c 'cd /var/www/api && php artisan invitacion:importar xv-ximena /tmp/ximena.zip; chown -R www-data:www-data /data/eventos/xv-ximena; rm -f /tmp/ximena.zip'"
fly ssh console -C "sh -c 'cd /var/www/api && php artisan invitacion:validar xv-ximena'"   # "el borrador está listo"
rm eventos/ximena.zip
```

Después, en el gestor de producción: revisar, *Publicar*, *Visible* y la clave del cliente (pasos 3 y 4 de arriba).

Otra forma, sin el gestor: `deploy/subir-evento.sh <slug> --forzar` sube la media y reemplaza `invitacion.csv`. Necesita una carpeta local con ese mismo nombre y nunca sube `ajustes.csv`.

## Bodas de ejemplo (`boda-isabella-mateo` y `boda-isabella-mateo-encaje`)

Son invitaciones regulares (sin `demo`, con panel y clave). Su clave del panel y sus tokens se generan al azar con `python3 deploy/bodas-ejemplo/armar.py` y **no se versionan**; el generador respeta los que ya existan en `eventos/<slug>`.

- **Subirlas completas solo si el slug no existe en Fly.** Revisa antes: `fly ssh console -C "ls /data/eventos"`. Si no está, `deploy/subir-evento.sh <slug> --forzar` sube la media y su `invitacion.csv`; los `ajustes.csv` e `invitaciones.csv` (con la clave y los tokens locales) se dan de alta con el gestor (*Nueva*, *Importar* el zip, *Publicar*, clave en *Datos generales*) o copiándolos a mano una sola vez. **Ojo:** sin `ajustes.csv` en el servidor el evento queda **visible** (la API pública responde 200); crea ese archivo con `publicado,NO` justo después de subir (21-dic, `xv-vane`: así se hizo y se comprobó el 404).
- **Si el slug ya existe allá, no se toca:** podría tener claves, enlaces entregados y respuestas. Solo se actualiza con `--forzar` sabiendo que reemplaza el diseño (respalda antes el del servidor) y nunca sus CSV.
- Solo cuando el usuario lo pida. Nunca subir `ajustes.csv`, `invitaciones.csv` ni respuestas de local.

## Checklist de cada publicación

- [ ] `docker compose exec api php artisan test`, `docker compose exec web npm run test` y `docker compose exec web npm run build` en verde.
- [ ] `fly deploy --ha=false`.
- [ ] Abrir `/up`, `/e/<slug>`, `/panel/<slug>` y `/gestor`. Confirmar con una invitación de prueba y borrarla del CSV si hace falta.
- [ ] La media sale de Apache y el JSON comprimido: `curl -sI https://invitaciones-jiro.fly.dev/media/nat/sobre.webp` trae `ETag` y `X-Content-Type-Options: nosniff` (Laravel no manda `ETag`), y `curl -sI -H 'Accept-Encoding: gzip' https://invitaciones-jiro.fly.dev/api/public/events/nat` trae `Content-Encoding: gzip`.
- [ ] `fly logs` sin errores.
