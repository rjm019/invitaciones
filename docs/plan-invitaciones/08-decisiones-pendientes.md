# Decisiones pendientes

Marca tu elección. Lo que esté en **negritas** es la recomendación y lo que el plan asume por defecto. La columna **Estado** dice qué se decidió hasta el 16-oct-2026.

| # | Decisión | Opciones | Impacto | Estado |
|---|---|---|---|---|
| D1 | Visibilidad del repo | **Privado** · Público con datos de ejemplo | Privacidad (fotos y nombres reales) | Pendiente (acción tuya). Sigue público y el motor ya se subió a `main` (13-oct). No hay datos de la familia en git; las fotos y la canción de la boda original ya no se versionan, pero siguen en el historial (pregunta 16) |
| D2 | Nombres de carpetas | **Mantener `api-invitation/` y `boda-invitacion/`** · Renombrar a `api/` y `web/` | Si se renombra, actualizar las rutas del plan y del CI | **Decidido:** `api/`, `web/` y `recepcion/` en un solo monorepo |
| D3 | Hosting | **API en VPS + web en Netlify/Vercel** · Todo en el VPS (Laravel sirve la SPA) · Railway/Render | Costo, CORS y Open Graph | **Decidido:** Fly.io, un contenedor con API e invitación y un disco para `eventos/` (~2–3 USD/mes). Ver `06-despliegue/despliegue.md` |
| D4 | Dominio | `invitaciones.<tu-dominio>` + `api.<tu-dominio>` · Otro | ~~Cookies de Sanctum~~ Ya no aplica: el panel usa token, no cookies | En uso: `invitaciones-jiro.fly.dev` (un solo dominio para todo). Un dominio propio es opcional (`fly certs add`) |
| D5 | ¿Quién administra los eventos? | **Solo tú** · También clientes (multiusuario con políticas) | Si hay clientes: registro, roles y límites | **Decidido:** un panel por evento, con la clave del Excel (`clave_panel`); solo entra quien tenga la clave |
| D6 | Origen de los assets de NAT | **Exportarlos desde tu editor de Canva** (si el diseño es tuyo y la licencia lo permite) · Comprar o crear ilustraciones propias | Fidelidad y licencia | En uso: 26 ilustraciones del Canva en `eventos/nat/media/` (privado). Falta confirmar la licencia y conseguir la foto original |
| D7 | Música del evento real | Archivo del cliente · **Playlist de Spotify** · Ambos | Peso y derechos | **Decidido (13-oct):** MP3 (`cancion.mp3`, canción completa). El enlace de Spotify sigue en la sección `playlist` para guardarla |
| D8 | Modo de RSVP del evento real | **Token por familia (pases)** · Abierto · WhatsApp | Control de cupo | **Decidido:** enlaces generados en el panel por número de invitados, con un campo por persona; los nombres quedan fijos |
| D9 | Pases PDF con QR y check-in en la puerta | Sí, en esta versión · **Después del evento real** | Tiempo de la fase 5 | Sin hacer (después). La mesa ya se guarda en `respuestas.csv` para el buscador. **Decidido (13-oct):** el lector de la recepción lee **el mismo QR** de la invitación que se manda por WhatsApp (el del PDF, con el enlace `/i/{token}`); no habrá un QR aparte |
| D10 | Marca propia en el pie (en lugar de "Diseñado con Canva") | Nombre de tu marca (¿"invitecs"?) · Ninguna | Branding | Pendiente (pregunta 6) |
| D11 | Fecha y hora real del evento | 28-nov-2026, 17:00 (inferida) · Otra | El countdown del sitio original apunta a ≈18-dic: **confirmar** | Pendiente (pregunta 1). Se usa 28-nov-2026 17:00 |
| D12 | Acceso al gestor (`/gestor`) | Una clave maestra (`GESTOR_CLAVE`) · **Una cuenta por persona** | Quién puede crear y publicar invitaciones, y saber quién publicó qué | ~~Clave maestra para todos~~ **Cambió (14-oct, pregunta 39):** cada persona entra con su usuario y su clave (`eventos/_gestor/usuarios.csv`, solo el hash); rol *Administra* (además agrega personas y les da o quita el acceso) o *Edita*. Quien llega recibe una clave temporal y elige la suya al entrar. El historial y las bitácoras dicen quién publicó o cambió cada cosa. `GESTOR_CLAVE` (16+ caracteres) enciende el gestor y crea la primera cuenta; si cambia, se cierran todas las sesiones. Sesión de 12 h, 5 intentos por minuto. Es aparte de la clave de cada panel |
| D13 | Formato de la invitación | **Un solo archivo `invitacion.csv` (+ `ajustes.csv`)** · Varias hojas como antes | Simplicidad; desarmar y armar | **Decidido (14-oct):** `seccion, elemento, campo, valor`; se descarga e importa como csv, Excel o zip. `layout.xlsx` queda deprecado (se lee igual hasta la limpieza, después del 28-nov) |
| D14 | Cuándo ven los invitados los cambios | **Borrador + Publicar** · Al instante | Seguridad al editar una invitación ya enviada | **Decidido (14-oct):** autoguardado en `borrador/`; los invitados ven los cambios al publicar. La clave y "visible" sí aplican al instante |
| D15 | Plantillas | **Biblioteca de plantillas + eventos, mismo formato** · Solo copiar eventos | Reusar diseños | **Decidido (14-oct):** una plantilla es un evento con `plantilla=SI`: nunca pública y sin panel |
| D16 | Estilo de los textos | **Letra, color y tamaño por bloque de texto y por sección** · Solo para toda la invitación | Combinaciones de letras | **Decidido (14-oct):** `<bloque>_fuente`, `_color` (hex o nombre de la paleta) y `_tamano` (50–250 %); `textos` vale para toda la invitación y la sección gana |
| D17 | Quién ve qué en el gestor | Todos ven todas · **Cada quien las suyas** | Varias personas armando invitaciones de distintos clientes | **Decidido (14-oct, pregunta 40):** quien *edita* ve solo las invitaciones que creó o le asignan (`ajustes.csv` → `personas_gestor`); quien *administra* ve todas y las asigna en "Datos generales" → "Quién la edita". Las plantillas son de todos. Entrar a una que no es tuya responde "no está asignada a ti" |

| D18 | Raíz del sitio | Nada · **Landing de ventas con cotización** | Traer clientes | **Decidido (15-oct):** landing sin precios con "Cotizar" (deja su teléfono; aviso en el gestor y por correo), 3 demos (boda, XV, graduación) en un tema neutro nuevo, **sin fotos** (dibujos de línea y bloques de la paleta). Marca: Jiro Solutions; dominio propio después (`jirosolutions.com/.mx` y `invites.…`). Ver `04-fases/fase-10-landing-y-demos.md` |
| D19 | Secciones nuevas | — | Lo que falta en bodas y XV | **Decidido (15-oct):** ubicación por lugar, mesa de regalos, galería, video (YouTube, archivo, Instagram, Facebook), publicación de redes, álbum (2 fotos por enlace; visible de 5 a 20 días después del evento y luego se borra), trivia e itinerario en vivo. Ver `04-fases/fase-9-secciones-nuevas.md` |
| D20 | Diseño de cada tema | Recolorear las secciones de NAT · **Diseño propio de cada sección, reutilizable en cualquier tema** | Que cada plantilla se distinga y que nada quede amarrado a una sola | **Decidido (16-oct):** "aunque las secciones poseen el mismo contenido el diseño debe de ser absolutamente distinto", y todo "parametrizable al más alto nivel". Cada diseño es una variante global (`components/sectionVariants.ts`), cualquier tema la puede usar y el tema solo dice cuál pone por defecto. Cada detalle nuevo (orillas, botones, confeti, esquinas…) es una opción de `pagina` |
| D21 | División entre secciones | Paneles con espacio entre ellos · **Secciones difuminadas, a elegir por invitación** | Que la invitación se vea integrada | **Decidido (16-oct):** opción `pagina → difuminar`: franjas de orilla a orilla, sin cortes, con orilla de hoja rasgada, ciudad, ola, festón, recta o degradado (`orilla`, por página o por sección). NAT sigue con paneles; la plantilla de Nueva York viene difuminada |

Cuando decidas, actualiza esta tabla (o díselo a Claude Code en VS Code) para que el plan y el `CLAUDE.md` queden alineados.

## Preguntas abiertas (13-oct-2026)

Salieron durante la implementación y se juntaron para el final. Al responder una, se quita de aquí.

**Contenido del evento**

1. **Hora de inicio:** se usó 28-nov-2026 a las 17:00, deducida de "Recepción 5:00 pm". El contador del Canva apuntaba a otra fecha. ¿Es correcta?
2. **Foto de la festejada:** la actual es la versión comprimida del sitio de Canva. ¿Hay una original en mejor calidad?
3. **Música de NAT:** **Decidido (13-oct, noche): MP3.** Pasaste el MP3 de "Risk It All" y ya suena completo al abrir el sobre (ver `09-avance.md`). Lo de abajo queda como historia. *13-oct:* se puso la canción de Spotify que mandaste (`track/5y2ijHECwFYWqcAHKTZgzD`). Sin sesión de Spotify se oyen 30 s y se detiene. ¿Basta así, o consigues el MP3 para que suene completa? Antes: ¿MP3 propio o playlist de Spotify? Las dos ya funcionan (`musica_fuente`). Con Spotify, al abrir el sobre suena la playlist, pero:
   - Quien no tiene sesión de Spotify en ese navegador oye **muestras de 30 s** por canción y ve el aviso "Obtener Spotify" de Spotify.
   - En iPhone, Safari puede pedir tocar ▶ en el reproductor.

   Con MP3 suena la canción completa en todos lados. Para usarla, hace falta el MP3 (≤ 3 MB) o el enlace de la playlist.

   **¿Completa desde Spotify? (revisado el 13-oct):** solo para quien tiene sesión de Spotify en el mismo navegador donde abre el enlace. No depende de la invitación: el reproductor ya trae el permiso `encrypted-media` que pide Spotify (revisado en su script).
   - Desde WhatsApp el enlace abre en el navegador de WhatsApp, que casi nunca tiene esa sesión. En celular, casi todos oirán 30 s.
   - El reproductor completo de Spotify (Web Playback SDK) pide que cada invitado entre con su cuenta Premium. No sirve para una invitación.
   - YouTube suena completo sin cuenta, pero obliga a dejar el video a la vista y puede poner anuncios.
   - **Recomendación: MP3.**
     - Ya funciona: `musica_fuente` = `archivo` y `musica_audio` = el nombre del archivo en `media/`.
     - Se guarda en el disco de Fly (lo sube `deploy/subir-evento.sh`) y nunca entra a git.
     - La canción de Spotify puede seguir como sección `playlist`, para guardarla en Spotify. Al tocarla se pausa el MP3.
     - Ojo: es una canción comercial en una página pública, aunque no aparece en buscadores. Los derechos los decides tú.

   **Lista de canciones sin el aviso de Spotify:** el reproductor de Spotify muestra su aviso "Obtener Spotify" a quien no tiene sesión, después de cada muestra. La alternativa es una **app de desarrollador de Spotify** (gratis, con cualquier cuenta, en developer.spotify.com): con su Client ID y Client Secret, la API lee tu playlist (portada, canciones, artistas, duración) y la invitación la dibuja con su propio estilo, siempre visible y sin aviso. Cada canción abre en Spotify. No incluye el audio: para el sobre, MP3. ¿Lo hacemos así?
4. **Ortografía:** se corrigió la del Canva ("por sí solos", "capítulo"). ¿Se queda así?
5. **Hora de término** para "Agregar a mi calendario": se supusieron 6 h (17:00–23:00).
6. **Cierre:** hoy solo dice "¡Te esperamos!". ¿Agregamos créditos de marca propia ("Hecho por…"), un hashtag o un texto final? (D10)
7. **Sobre cerrado:** la página no deja bajar hasta abrir el sobre, como pedía el plan. ¿Se queda así o se permite bajar sin abrirlo?

**Envío y confirmación**

8. **Texto de `mensaje_whatsapp`** con el que se manda cada enlace. Si no se pone, se usa uno genérico.
9. **WhatsApp de la invitación general:** ¿qué número (`rsvp_whatsapp`) lleva el botón de `/e/nat`?
10. **"Asistiré / No asistiré":** hoy aplica a todos los nombres de un mismo envío, como en la imagen. ¿O prefieres elegirlo por persona?
11. **Nombre de la invitación:** el nombre opcional ("Familia Pérez") se muestra en el sobre. ¿Está bien, o debe ser solo una nota interna?
12. **Enlaces generados:** ~~hoy no se pueden borrar~~ ya se pueden eliminar desde el panel, con sus invitados y su dedicatoria (15-oct). ¿Hace falta también cambiar para cuántos invitados es un enlace ya enviado?
13. **Canción para la festejada:** el mensaje ya está, como dedicatoria (una por enlace). ¿Quieres también pedir una canción?
14. **Mesas:** hoy son números del 1 al 999, igual que en el buscador. ¿Necesitas mesas con nombre ("Honor", "Principal")? ¿Y un cupo por mesa que avise cuando se llene?

**Publicación y repo**

15. **Dominio de producción:** ya publicado en `https://invitaciones-jiro.fly.dev` y los enlaces del panel salen con esa dirección. ¿Lo dejamos así o pones un dominio propio? (D4)
16. **Archivos de la boda original en `web/public/`:** *Hecho (13-oct):* se dejaron de versionar (`git rm --cached` + `.gitignore`); las copias locales siguen para la referencia en desarrollo. Ojo: siguen en el historial de git. Para borrarlos de ahí habría que reescribir el historial (`git filter-repo`) y forzar el push. ¿Lo hacemos?
17. **Acción tuya:** agregar `clave_panel` (mínimo 8 caracteres) en la pestaña `evento` del Excel real de NAT.

**Clima y playlist**

18. **Licencia del clima:** Open-Meteo es gratis para uso no comercial. Si las invitaciones se van a vender, hay que contratar su plan comercial (basta poner `OPEN_METEO_API_KEY`) o cambiar de proveedor. ¿Es para uso comercial?
19. **NAT real:** *Hecho:* el Excel real ya trae `sin_ninos` (9.2), `clima` (9.5), `playlist` (9.6), `dedicatoria` (11.5) y `cambio_de_color` en el Dress Code (revisado el 13-oct).

**Dedicatorias, sin niños y diseño**

20. **Dedicatorias:** hoy se aceptan siempre, también después de la fecha límite y del evento. ¿Se cierran en alguna fecha? ¿Las quieres exportar para imprimir o leerlas en la fiesta?
21. **Textos:** los de "Sin niños" ("Queremos mucho a sus pequeños, pero esta celebración es solo para adultos…") y de la dedicatoria ("Déjame un mensaje bonito: lo guardaré para siempre como recuerdo de mis XV años.") son propuestas mías. ¿Se quedan o tienes los definitivos?
22. **Paneles:** las secciones quedaron como tarjetas con 16 px entre ellas y a las orillas. ¿Así, o de orilla a orilla (bandas)? Es un cambio de tokens (`--section-gap`, `--panel-radius`). *16-oct:* las bandas ya existen como opción (D21: `pagina → difuminar`); NAT sigue con paneles mientras no digas otra cosa.
23. **Primera visita lenta:** *Atendido en el código:* la máquina ahora se suspende en lugar de apagarse (despierta en unos cientos de ms). **Comprobado (13-oct):** `fly status` la muestra `suspended`, así que Fly sí la suspende. **Decidido (13-oct):** se siente muy fluido; se queda como está, sin máquina siempre encendida.
24. **Token de GitHub:** *Hecho (13-oct):* el remoto ya no lleva el token (`git remote -v` → `https://github.com/rjm019/invitaciones.git`). **Acción tuya:** revocar ese token en GitHub → Settings → Developer settings → Personal access tokens. El push ya va con `gh` (sesión de `rjm019` en el llavero de macOS). Así subiste los 5 commits del 13-oct (`d2915da..87f4626`).
25. **"La palabra ubicación…":** *Hecho (13-oct):* que se escriba letra por letra. El tema ya lo traía, pero la fila `ubicacion` del Excel decía solo `aparecer brillo` y eso reemplaza los efectos del tema; se agregó `escribir` y el título tarda 1 s.

**Nat, hospedaje y envío (13-oct, noche)**

26. **Clave del panel:** *Hecho (13-oct):* la cambiaste tú en el Excel. Hay que subirla a producción con `deploy/subir-evento.sh nat`.
27. **¿Nat o Nath?** En un mensaje escribiste "nath" y en los demás "Nat". Hoy todo dice **Nat** (sobre, foto, panel, imagen para WhatsApp), y así viene en tu diseño de referencia (NAT.pdf). Se queda Nat salvo que digas otra cosa.
28. **Mensaje que acompaña al PDF:** *Decidido (13-oct):* sin enlace. El QR lleva el enlace, y **es el mismo que leerá el lector en la recepción** (ver D9). Comprobado: el QR de la imagen y el del PDF dan exactamente el enlace `/i/{token}` de esa invitación, aun con el PDF a baja resolución.
29. **PDF de referencia:** *Hecho (13-oct):* llegó NAT.pdf (Canva). La imagen para WhatsApp ahora sigue ese diseño: su fondo de mármol azul con el sobre y el lacre (`tarjeta-fondo.webp`, sacado del PDF), "MIS XV AÑOS" y "NAT" en dorado entre estrellas, en el sobre para quién es y cuántos pases, y abajo "Celebremos juntos / esta etapa tan especial", la fecha y el QR.
30. **Hospedaje:** *Decidido (13-oct):* solo como mención, sin tarifas: el título es "Recomendación de hospedaje", sin subtítulo y sin el texto "Si vienes de fuera…" (lo quitaste); se quedan las notas de distancia. Fotos: Camino Real y Gamma, de las fotos de fachada de sus sitios oficiales (caminoreal.com.mx y gammahoteles.com); la del Luxury la mandaste tú. Todas en `media/` (privado). Si prefieres no usar fotos de los hoteles, se borra la columna `foto`.
31. **Nombre anterior en el historial de git:** el repo público ya no lo tiene en ningún archivo, pero sigue en commits viejos (rutas `02-diseno-…` y textos). Borrarlo de ahí es lo mismo que la pregunta 16: reescribir el historial y forzar el push. ¿Lo hacemos junto?
32. **Dependencias con avisos de seguridad:** *Hecho (13-oct):* `npm audit fix` y `npm update`, sin cambiar de versión mayor (vue 3.5.44, axios 1.20, lodash 4.18, vue-router 4.6, vite 6.4). De 24 avisos quedan 9, y **0 en lo que llega al navegador** (`npm audit --omit=dev`). `@tsconfig/node22` se quedó en 22.0.0 porque la 22.0.6 pide un TypeScript más nuevo. La API (`composer audit`) no tiene avisos. Lo que queda, en la pregunta 34.

**Hospedaje y dependencias (13-oct, noche)**

33. **Foto del Luxury Hotel Boutique:** *Hecho (13-oct):* la mandaste por WhatsApp; va como `hotel-luxury.webp` (920 px).
34. **Los 9 avisos que quedan** son de las herramientas de pruebas y de revisión de código (vitest, eslint-plugin-vue, @vue/eslint-config-typescript), que no se publican. Solo se quitan subiendo de versión mayor (vitest 3 → 5, eslint-plugin-vue 9 → 10). ¿Lo hago? Puede pedir ajustes en pruebas o en la configuración.

**Gestor de plantillas (14-oct)**

35. **Revisar y unir la rama:** el gestor y el formato nuevo están en `feature/gestor-plantillas` (sin push). Para probarlo en local, la clave maestra ya está en `api/.env` (`GESTOR_CLAVE`, generada al azar; cámbiala si quieres) y se entra en `http://localhost:5173/gestor`. ¿Lo uno a `main` y hago push cuando lo revises? *Respuesta (14-oct): todavía no; primero lo revisas en local.* La primera vez, `/gestor` te pide crear tu cuenta con esa clave maestra (después cada quien entra con la suya). *Hecho:* unida a `main` el 15-oct y en GitHub desde el 16-oct.
36. **Producción, cuándo:** el runbook (`06-despliegue/despliegue.md` → "Gestor: primera publicación") empieza con `fly secrets set GESTOR_CLAVE=…`, que reinicia la máquina unos segundos, y termina migrando NAT en el servidor. ¿Lo corremos antes de mandar los enlaces o después del 6-nov? La clave de producción la eliges tú; no se escribe en ningún archivo. *Respuesta (14-oct): todavía no (va con la 35).* Ahora el runbook también incluye crear tu cuenta en `/gestor` justo después del deploy. *Hecho (15-oct, revisado en el disco el 16-oct):* `GESTOR_CLAVE`, el deploy, tu cuenta y NAT migrada.
37. **Primera plantilla:** la base "En blanco" sale sin adornos, porque el tema no trae imágenes propias (D6). Lo práctico es hacer una plantilla "Jardín azul" desde NAT, pero se llevaría las ilustraciones del Canva y, si no las quitas, la foto de Nat y las de los hoteles. ¿La armamos sin las fotos personales? ¿Las ilustraciones se pueden usar para otros clientes (licencia, D6)? *Respuesta (14-oct): no por ahora; "solo me importa tener funcionando la de NAT".* No se arma ninguna plantilla.
38. **"Ver como invitado" y "reducir movimiento":** si en tu computadora está activado "reducir movimiento", la invitación nunca muestra el sobre cerrado (igual que a un invitado con esa opción), así que ese botón no cambia nada. ¿Está bien, o quieres que en el gestor siempre se vea cerrado? *Explicado (14-oct):* "reducir movimiento" es una opción de accesibilidad del sistema (Mac: Ajustes → Accesibilidad → Pantalla); tu Mac la tiene apagada, por eso en local ves el sobre cerrado igual que en producción. Solo afecta a quien edite con esa opción encendida: en su vista previa nunca vería el sobre cerrado. *Decidido (14-oct): cerrado en el gestor.* Hecho: en la vista previa del gestor ("Ver como invitado") el sobre se ve cerrado aunque la persona tenga "reducir movimiento", y abre sin animación; a los invitados no les cambia nada.
39. **Una o varias personas en el gestor:** hoy hay una sola clave maestra para todos (D12). Si va a entrar más gente a armar invitaciones, conviene una cuenta por persona (y saber quién publicó qué). ¿Hace falta? *Hecho (14-oct): una cuenta por persona (D12).*
40. **Quién ve qué en el gestor:** hoy cada persona ve y edita todas las invitaciones (y quien administra, además, las cuentas). ¿Está bien así, o cada quien debería ver solo las suyas (las que creó o las que le asignes)? *Decidido (14-oct): cada quien las suyas (D17).* Hecho.

**Landing (fase 10)**

*16-oct: la landing ya está en producción (desde la release v9 del 15-oct), así que estas tres ya se notan allá.*

41. **Aviso de privacidad:** nombre del responsable (persona o empresa) y correo de contacto para derechos ARCO. *Hoy:* responsable "Jiro Solutions" y sin correo (`web/landing/site.json`).
42. **Cotizaciones:** ¿a qué correo llegan (`COTIZACIONES_CORREO`)? El correo sale por SMTP de Resend (cuenta gratis; secretos `MAIL_*`, ver `06-despliegue/despliegue.md`). *Hoy:* en Fly no están esos secretos, así que las cotizaciones solo se ven en el gestor.
43. **WhatsApp del negocio:** número para el botón de respaldo del formulario y el pie de la landing. *Hoy:* vacío; el botón no aparece.

**Nueva York y Ximena (16-oct)**

44. **Datos reales de Ximena.** `xv-ximena` ya está **publicada y visible** en producción (16-oct, 10:12) con estos datos de ejemplo; cámbialos antes de mandar enlaces:
    - **Hora:** el diseño dice 8:00 pm; al crearla escribiste 7:00 pm.
    - **Papás y padrinos:** los nombres son de ejemplo.
    - **Foto:** la ventana del rascacielos está vacía.
    - **Música:** falta la canción (MP3), y la playlist de ahora es una pública de Spotify.
    - **Mesa de regalos:** Liverpool, Amazon y Palacio de Hierro de ejemplo, con el número y la cuenta en ceros.
    - **Fecha límite para confirmar:** dejé el 7-nov.

    Todo se cambia en el gestor y se vuelve a publicar.
45. **Publicar:** *Hecho (16-oct), por ti:* commit `976db50` ("Nuevo tema NY"), merge a `main`, push a GitHub y `fly deploy` (release v10). La plantilla ya se subió (16-oct), pero era la de solo la portada; la eliminaste, y la completa se sube con `deploy/plantillas/subir.sh nueva-york`. Commit `de4a8dc` y release v11 (eliminar plantillas, pestaña "Muestras"); eliminar invitaciones falta publicarlo. *Hecho (16-oct):* el diseño de Ximena se subió a `xv-ximena` y tú la publicaste y la hiciste visible (con los datos de ejemplo: pregunta 44).
46. **Vista previa en blanco al elegir una sección:** no la pude reproducir aquí (el navegador de pruebas no usa la tarjeta de video); dejé tres medidas (un toque sobre Spotify ya no le llega a Spotify en modo *Elegir*, el fondo de la página toma el del tema y las secciones lejos de la pantalla pausan sus efectos). ¿En qué navegador te pasó, y te sigue pasando?
47. **Landing publicada antes de tiempo:** los deploys del 15-oct (release v9) y del 16-oct (v10) la incluyeron: `/`, las páginas por evento y las tres muestras ya están en producción. La fase 10 decía esperar, porque la landing anuncia secciones que todavía no existen (galería, video, álbum, trivia, itinerario en vivo…). ¿La dejamos así mientras se terminan, quito esas menciones por ahora, o la escondo (que `/` vuelva a no mostrar nada) hasta el paso 4 de la fase 10?
48. **Borradores sin publicar en producción:** NAT y `xv-ximena` tienen cambios sin publicar en el gestor de Fly. Los invitados no los ven hasta que alguien toque *Publicar*. ¿Son tuyos y siguen en curso?

**Estadísticas del sitio y SEO (17-oct)**

*Se numeran desde la 54: la rama `feature/migracion-gcp` ya usa de la 49 a la 53.*

54. **Contador de visitas:** quedó en el gestor: el botón "Estadísticas" muestra las visitas de hoy a la landing y abre la ventana completa. ¿Quieres además un contador público en la landing ("N personas nos han visitado")? No lo recomiendo: con pocas visitas resta en lugar de sumar.
55. **Google Search Console y Bing:** dar de alta el sitio y poner su código en `web/landing/site.json` (`google_verification`, `bing_verification`). Ahí se ven las búsquedas con las que te encuentran, y eso nuestras estadísticas no lo pueden ver. ¿Ya con `invitaciones-jiro.fly.dev` o esperamos al dominio propio (pregunta 50, en la rama de Google Cloud)?
56. **Redes del negocio:** los perfiles de Instagram, Facebook o TikTok van en `site.json` → `redes` (entran al JSON-LD y ayudan a que Google relacione la marca). *Hoy:* vacío.
57. **La IP de los invitados:** quien abre una invitación también queda contado, con su IP, pero la invitación no enlaza al aviso de privacidad (la landing sí). ¿Agrego un enlace discreto "Aviso de privacidad" al pie de cada invitación, o prefieres no guardar la IP en las invitaciones (solo en la landing)?
58. **Ciudad de cada visita:** con la IP se puede saber la ciudad aproximada. Hace falta una base de ubicaciones (MaxMind GeoLite2, gratis con registro) o un servicio externo (habría que mandarles las IP: no lo recomiendo). ¿La agrego?
59. **Buscador de recepción en producción:** hoy no está publicado; `.dockerignore` deja fuera `recepcion/` y solo corre en local (`http://localhost:8090`). ¿Lo publicamos antes de Ximena (21-nov) y NAT (28-nov)? Hoy está en "Después del evento real" (`09-avance.md`).
60. **Publicar:** los commits de esto están en `main` y en GitHub (push del 20-oct), sin `fly deploy`. Se publica como siempre, cuando tú lo decidas.
61. **La rama de Google Cloud:** las visitas se escriben directo en la carpeta, como todo en `main`. Al unir `feature/migracion-gcp` hay que pasarlas al disco virtual: un archivo por día, cada uno muy por debajo del límite de 1 MB de Firestore. También hay que revisar que, detrás de Firebase Hosting, la IP sea la del visitante. ¿Traigo `main` a la rama ya o cuando se haga el corte?

**Claves y ajustes desde el gestor (20-oct)**

62. **Quién cambia la clave del panel:** quien administra cambia todas las claves y los ajustes; quien edita sigue pudiendo crear, cambiar o quitar la clave del panel de las invitaciones que tiene asignadas (como antes), pero no lo que movió el cliente ni las cuentas. ¿Lo dejo así, o la clave del panel también es solo de quien administra?
63. **Fecha límite del cliente:** quien administra puede quitar la fecha que movió el cliente (vuelve la de la invitación) y cambiar cuántos de sus 3 cambios usó. Una fecha nueva se pone en "Confirmaciones" y se publica, para que pase por las mismas revisiones (antes del evento, etc.). ¿Te sirve así, o quieres poner una fecha del cliente directo desde el gestor?

**Recordatorios por WhatsApp (26-oct, fase 12)**

64. **Quién paga los mensajes:** cada recordatorio cuesta ≈0.16 MXN (≈0.73 si Meta clasifica la plantilla como *marketing*) y se cobra a la cuenta de Meta de Jiro. ¿Se cobra al cliente como extra (precio fijo por evento, o por paquete de mensajes), o va incluido? En NAT, ¿va por cuenta de Jiro?
65. **El número:** ¿coexistencia con el WhatsApp Business actual de Jiro (el mismo número sigue en la app, si Meta lo deja elegible) o un chip nuevo solo para los recordatorios? Con coexistencia, las respuestas de los invitados llegan a tu app y las tendrías que atender tú.
66. **El texto de la plantilla:** propuesta en `04-fases/fase-12-recordatorios-whatsapp.md`. Una vez aprobada, cambiarla tarda otra revisión de Meta. Su botón queda fijo en `invitaciones-jiro.fly.dev`; con un dominio propio (pregunta 50, en la rama de Google Cloud) hay que crear otra plantilla.
67. **La hora de envío:** el plan manda entre las 10:00 y las 19:00, hora del centro, en la primera corrida del día que le toque a cada evento. ¿Te sirve, o prefieres una hora fija (por ejemplo, 11:00)?
68. **Los topes:** 5 recordatorios por enlace como máximo, 300 mensajes por evento (cambiable en el gestor) y 200 al día en total (por el límite de Meta sin verificar). ¿Te sirven?
69. **Lo que contesten los invitados:** si alguien responde al recordatorio con texto («sí vamos»), ese mensaje no confirma nada: hay que entrar con el botón. ¿Mando una respuesta automática que lo diga (cuesta lo mismo que un mensaje desde el 1-oct-2026), o lo dejamos sin respuesta?
70. **Aviso de privacidad:** hay que agregar que se tratan teléfonos de invitados que entrega el cliente, para los recordatorios del RSVP, por medio de WhatsApp (Meta), y que se borran 30 días después del evento. ¿Lo redacto yo y lo revisa un abogado, o ya tienes un texto?

**Tema `fiesta` y boda de ejemplo (10-nov)**

71. **El nombre:** ¿se queda el tema `fiesta` («Fiesta mexicana») y la pareja de ejemplo Mariana & Diego, o lo cambiamos?
72. **Las ilustraciones:** ¿seguimos con ilustraciones SVG hechas para el tema, o prefieres recortes de fotos reales con licencia libre (flores, azulejos)?
73. **La música:** la canción de Mariana & Diego («El milagro de tus ojos») suena por Spotify, y quien no tenga sesión abierta solo oye un fragmento. ¿Hay un MP3 con permiso para que suene completa, como en NAT?
74. **Los mariachis:** hoy son dibujos vectoriales planos. ¿Los rehacemos con trazo de acuarela, como la referencia?

**Tema `arrullo` y baby shower de ejemplo (12-nov)**

75. **El nombre y el tono:** ¿se queda el tema `arrullo` («Arrullo · baby shower») y la bebé de ejemplo Emilia, o los cambiamos? ¿La muestra sale en rosa o en un tono neutro? (Con cambiar `primario` en *Estilo → Colores* se vuelve azul, verde o lila.)
76. **Las fotos:** hoy el evento de ejemplo usa fotos de bebé libres y sin caras (piecitos, zapatitos, osito…). ¿Se quedan así o prefieres fotos con caras?
77. **La landing:** ¿se suma el baby shower como muestra (`demo=SI`) además de la invitación regular, y la landing menciona baby shower entre los eventos?
78. **La música:** `baby-shower-emilia` no trae fuente de música. ¿Un MP3 propio (una canción de cuna libre, para que suene completa como en NAT) o una lista de Spotify?
79. ~~**Fly:** ¿se sube a Fly como invitación de prueba y como plantilla del gestor?~~ *Hecho el 12-nov por orden del usuario: release v43, `/e/baby-shower-emilia` y `plantilla-arrullo`.*
80. ~~**La rama:** ¿el tema `arrullo` se une a `main` y se hace push?~~ *Hecho el 12-nov por orden del usuario: unido a `main` y en GitHub.*
81. **Fallos que no son del tema:** (a) dos pruebas de `DesignFormatTest` fallan desde el 11-nov porque usan la fecha fija `2026-11-10` ("La fecha límite no puede ser antes de hoy"): ¿las arreglo con una fecha relativa a hoy? (b) el botón "Agregar al calendario" de la fecha `loteria` del tema `fiesta` sale sin estilo (enlace azul): ¿lo estilizo con los botones de la página?

### XV de Betzabe (tema `vino`, 29-nov)

82. **Fecha límite del RSVP:** la fiesta es el 23-ene-2027; ¿se confirma hasta el 9-ene (provisional)? También falta confirmar los derechos de la imagen del sobre en manos que mandó la clienta.
83. **Misa:** resuelta el 3-dic: Iglesia Preciosa Sangre de Cristo (Pachuquilla), 17:00, con su mapa; ya está en la ubicación y el programa de Betzabe.
84. **Canción:** falta el MP3 (se puede subir en el gestor); sin él el botón de música sale apagado.
85. **Mesa de regalos:** ¿tienda y número de evento? Hoy solo sale el estuche con el mensaje.
86. **Dress code:** ¿hay colores reservados para ella (rojo, vino)?

87. **Madison (cumple 3):** ¿canción? Falta el MP3 (se sube en el gestor); sin él el botón sale apagado.
88. **Madison:** ¿calle y número del Salón Franco? Hoy solo sale «Ixmiquilpan, Hidalgo» y el mapa. ¿La ceremonia es en el mismo salón?

89. **Boda en Centala** (`boda-jose-maria`): ¿hora? (hoy 5:00 pm), ¿hay misa aparte (dónde)?, papás y padrinos, canción (la sección ya está; el MP3 lo sube el usuario en producción), mesa de regalos y datos bancarios y fecha límite del RSVP (hoy 25-ene-2027). Itinerario, código de vestimenta y estacionamiento siguen de relleno en `eventos/boda-jose-maria/armar.py` (los niños ya se confirmaron: sí van). La cuenta regresiva habla de renovar votos: ¿se cambian también «nos casamos», «Nuestra boda» y «nuestro matrimonio»?

90. **Violeta (cumple 5):** ¿lugar, dirección y enlace de Maps? Hoy dice «Lugar por confirmar».
91. **Violeta:** ¿fecha límite para confirmar? Quedó 15-dic (provisional).
92. **Violeta:** ¿canción? Falta el MP3 (se sube en el gestor).
93. **Violeta:** «cada invitada»: ¿confirman solo las niñas o también el adulto que acompaña? Cambia cuántos pases se generan.

94. **Vane (XV, 6-feb-2027):** ¿canción? Falta el MP3 (se sube en el gestor); mientras, la sección de música está oculta.
95. **Vane:** ¿fecha límite para confirmar? Quedó 23-ene-2027 (provisional).
96. **Vane:** ¿mesa de regalos (tienda y número de evento) y lluvia de sobres? Hoy están ocultas.
97. **Vane:** ¿la ceremonia es religiosa (misa) y es en Centala? Hoy dice «Ceremonia» a las 19:15 en Centala y la bendición dice «Con la bendición de Dios y el amor de mi familia».
98. **Vane:** ¿su nombre completo? ¿El segundo nombre de su papá lleva acento? ¿Se queda la frase de la fecha («Hay noches que se viven una vez…», tomada de la referencia) o ponemos una propia?
99. **Vane:** el texto de la vestimenta (vestido largo o midi, traje oscuro y corbata) es el de Annie: ¿se queda? ¿Habrá niños? Sobre las fotos: ¿se usan también las horizontales (v8, v10, v11, v12 del Drive)?

### Save the date de Yoselin & Javier (tema `cabina`, 23-dic)

100. **¿Cuál propuesta se queda?** La vintage (`boda-yoselin-javier`) o la olivo (`boda-yoselin-javier-olivo`).
101. **¿A qué hora es la boda?** La cuenta corre al inicio del 17-abr-2027 y el calendario guarda el día completo.
102. **¿Canción?** Hoy no tiene música.
103. **¿La dirección final?** Se llama `boda-yoselin-javier`; si se publica la olivo, ¿con ese mismo nombre?
