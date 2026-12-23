# Avance y cambios contra el plan

**Actualizado:** 21-oct-2026 (release v18 en Fly; NAT comprobada idéntica antes de cada deploy). **Rama:** todo está en `main`: el motor, el gestor (unido el 15-oct), la landing, los temas `marfil` y `nueva-york` y la mesa de regalos. `feature/gestor-plantillas` y `feature/landing-y-secciones` ya quedaron dentro de `main`. En GitHub, todo `main` (push del 20-oct: los commits del 17-oct, con ajustes de Nueva York, estadísticas y SEO, y los de claves del 20-oct). La migración a Google Cloud vive aparte, en `feature/migracion-gcp`. **En Fly:** release v11 (16-oct).

Este archivo dice **qué se hizo, qué cambió contra el plan original y qué falta**. Las fases de `04-fases/` tienen sus casillas marcadas con la misma información. Las dudas abiertas están en `08-decisiones-pendientes.md`.

**Nuevo (21-nov; en `main`): lector de QR en el buscador (recepción de XV Ximena).** Botón «Escanear QR» en el encabezado de `/buscador`: abre la cámara (`getUserMedia`, solo HTTPS o localhost), lee el QR de la invitación con `jsQR` 1.4.0 (Apache-2.0, en `recepcion/public/vendor/`, sin internet) y filtra la lista a esa invitación (`inv:<huella>` en el buscador, con «Todos»); si nadie del layout tiene esa invitación, avisa «Esta invitación no está en la lista». El layout lleva la columna nueva `invitacion` con la **huella** del token (SHA-256, 16 hex; `QrService`), nunca el token: la lista del buscador es pública. `recepcion/scripts/ligar-invitaciones.js` (lógica en `ligador.js`) liga un layout plano con `invitaciones.csv` + `respuestas.csv` del evento (nombre y apellido, alias, el `para` de invitaciones sin respuesta; lo dudoso queda vacío y sale en el informe). Ximena: 121 de 141 personas ligadas. Pruebas: `recepcion/tests/qr.test.js` y `RecepcionTest`; probado en Chromium con cámara falsa.

**Nuevo (4-nov; rama `feature/gestor-lienzo`, sin unir ni publicar): lienzo libre en el gestor.** Modo **Acomodar** en la vista previa: elegir (clic, recuadro, Shift), mover, cambiar de tamaño y girar los textos, imágenes y elementos agregados (texto, imagen de la biblioteca, línea, rectángulo, círculo) de cada sección, con guías magnéticas, flechas (1 px; Shift 10), panel con X/Y/ancho/alto/giro, opacidad, voltear, bloquear, ocultar, capas, alinear, repartir, duplicar y «Volver a su lugar». Manda el celular; lo que se mueve en la vista de computadora queda solo en `e_*` (aviso «Editando escritorio»). Datos: filas `lienzo-N` en `invitacion.csv` (`eventos/README.md`); sin ellas el `config` sale idéntico (NAT y las bodas de ejemplo, comprobadas). Moveable 0.53.0 y Selecto 1.26.3 (versión exacta) se cargan con `import()` solo en el modo, fuera del bundle de la invitación pública. Piezas y decisiones en `01-analisis-codigo/efectos-reutilizables.md`. Un arrastre es un paso de deshacer. **Segunda pasada (4-nov):** estirar sin proporción (lados) o con ella (esquinas) en todo (`escala_y`, `alto`); al frente/atrás, duplicar y eliminar (`eliminado`, libera el lugar, con «Restaurar») también en los textos e imágenes de la sección, que la lista de capas muestra todos; arreglos: selección al agregar elementos seguido, texto agregado que se descuadraba al estirar y gestor probado en 390 y 768 px con eventos táctiles. Límites conocidos: los adornos pintados como fondo CSS no se mueven; duplicar un bloque de la sección es una copia fija (sin espaciado ni peso de letra); si dos bloques comparten un contenedor anidado, subir uno sube también al contenedor; en celular los tiradores de los lados de algo delgado se quitan; un teléfono real no se probó.

**Nuevo (4-nov; rama `feature/boda-alexa-carlos`, sin unir ni publicar): boda de Alexa & Carlos (13-feb-2027).** Invitación real en `eventos/boda-alexa-carlos/` (fuera de git), basada en `boda-isabella-mateo` con el tema `lacre`: portada de carta con lacre A C, sin trivia ni historia, borgoña solo en detalles (la cuenta regresiva pasa a olivo). Código reutilizable nuevo: variante `lamina` (`frase`, `lluvia_sobres`), con `imagen_lamina`, `proporcion` y `zona_*`, y el tipo de campo `number` en el editor del gestor. Su encaje y su sobre con tulipanes vienen de los diseños del cliente. Comprobado: 379 pruebas de la API, 631 de la web, lint, build, y NAT y las dos bodas de ejemplo idénticas. Faltan datos reales (ciudad y mapas de la capilla, recepción, hoteles, tiendas, banco, fecha límite). Sin `fly deploy`.

## Resumen

La invitación de Nat y su panel ya están **publicados en Fly.io**, en https://invitaciones-jiro.fly.dev/e/nat y `/panel/nat` (la carpeta ya se renombró). Lo último ya está publicado (release v10); faltan responder las preguntas abiertas antes de mandar los enlaces. El RSVP cierra el 6-nov-2026.

El cambio más grande contra el plan: **no hay base de datos**. Todo vive en archivos por evento (`eventos/<slug>/`): el diseño y el contenido en `invitacion.csv` (antes, un Excel `layout.xlsx`), y las invitaciones, respuestas y ajustes en CSV que escribe la API.

**Nuevo (14-oct, rama `feature/gestor-plantillas`):** el **gestor** (`/gestor`), un editor visual para armar invitaciones y plantillas con la invitación a la vista, con una cuenta por persona, y el formato `invitacion.csv`, que reemplaza a `layout.xlsx`. NAT ya está en el formato nuevo, en local y en producción (allá, desde el 15-oct). Detalle en `04-fases/fase-8-gestor-de-plantillas.md`. El 15-oct, el gestor pasó a darle al servidor dos tercios menos de trabajo (−66 %) con la mitad de las peticiones, y los textos se ven al instante en la vista previa.

**Nuevo (15-oct, rama `feature/landing-y-secciones`):** plan de las fases 9 (secciones nuevas) y 10 (landing con cotización y 3 demos). Hecho el paso 1 de la fase 10: la landing en `/` (inicio, boda, XV años, graduación y aviso de privacidad; SEO/AEO con JSON-LD, `sitemap.xml` y `llms.txt`) y las cotizaciones (formulario → `eventos/_gestor/cotizaciones.csv`, aviso por correo y la ventana "Cotizaciones" del gestor). Paso 2 también hecho: el tema neutro `marfil` (dibujos de línea, sin fotos), el tipo graduación y las 3 muestras (`deploy/demos/`, con `demo=SI`: no guardan nada). No se iba a publicar todavía, porque la landing anuncia secciones de la fase 9 que no existen. Aun así salió con la release v9 de ese día (15-oct, 16:49), que llegó después de sus commits (ver abajo).

**Nuevo (15-oct, noche, misma rama):** el tema **`nueva-york`** (negro, blanco perla y plata, art déco y brillo), seis efectos nuevos (horizonte de Manhattan, reflectores, luces de ciudad, escarcha, reflejo plateado y panorámica) y su plantilla `deploy/plantillas/nueva-york/` (solo diseño; las secciones se agregan en el gestor). El panel del dueño y la imagen para WhatsApp ya tienen versión oscura.

**Nuevo (27-oct; rama `feature/tema-lacre`, sin unir a `main` ni publicar): tema `lacre` y dos bodas de ejemplo regulares.** Tema de papelería fina (sobre con lacre que se abre, botones finos, efectos tinta, luz rasante y papel que entra, adornos de línea, damasco y piedra) con diseño propio en cada sección. Las bodas de ejemplo son invitaciones **regulares**, no muestras (sin `demo`, con panel y clave; confirmación, dedicatorias, trivia y álbum sí se guardan; comprobado en local y limpiado): `boda-isabella-mateo` (`lacre`) y `boda-isabella-mateo-encaje` (`encaje`), armadas por `deploy/bodas-ejemplo/armar.py`, que genera la clave del panel y dos tokens de 12 caracteres al instalar, no los versiona y los respeta si el evento ya existe. La muestra `demo-boda-encaje` se **retiró** de `deploy/demos/` (su media y créditos pasaron a `bodas-ejemplo/media-encaje` y `CREDITOS-encaje.md`; en local su carpeta quedó en `eventos/_gestor/papelera/`). NAT intacta.

**Nuevo (26-oct; sin commit todavía ni `fly deploy`): recordatorios del RSVP por WhatsApp (fase 12), pensados para NAT.** Cada enlace puede llevar un teléfono (lo escribe el cliente en su panel) y, cada 2, 3, 5 o 7 días, se le manda un recordatorio con la API oficial de Meta a quien todavía no responde. Quien ya confirmó o dijo que no, sale de la lista. Se enciende por evento en el gestor («Datos generales», solo quien administra); apagada, nada cambia (el panel de NAT se ve igual). Sin scheduler: un cron externo llama a `POST /api/internal/reminders/run`, porque la máquina de Fly se suspende. Investigación (Meta contra proveedores, SMS, costos, permisos, LFPDPPP), trámites de Meta, calendario para NAT (en producción el 29-oct, primer envío el 31-oct) y la plantilla exacta en `04-fases/fase-12-recordatorios-whatsapp.md`; preguntas 64–70. Falta: los trámites de Meta, los secretos y el deploy.

**Nuevo (21-oct, noche; en `main` y en Fly, release v18; sin push a GitHub todavía): pie de todas las invitaciones.** `InvitationFooter.vue` (en `InvitationRenderer`, tras el `<main>`, con `complete`; también en la vista previa del gestor): una sola fila discreta: a la izquierda «Jiro Invitaciones» y a la derecha los iconos de TikTok, Instagram y Facebook, chicos y sin círculos (`AppIcon` + SVG de marcas de Font Awesome) con los tokens de la paleta (`--color-text`, `--color-primary`, `--color-primary-strong`), así que se adapta a cada tema (comprobado en NAT, `demo-xv` y Ximena, móvil y escritorio). Es código, no diseño: ningún CSV ni la config de NAT cambian. Enlaces sin parámetros de rastreo, en el componente. Prueba: `ui/__tests__/InvitationFooter.spec.ts`; suite, lint y build en verde. El pie de la landing sigue sin redes. **Arreglo de letras cortadas** (brillo `metalico`, Ximena): el degradado solo se pintaba dentro de la caja del texto y los floreos de las letras cursivas («Dress Code», «Sin niños», «El clima», «Mis momentos»…) se cortaban en seco; ahora cada texto con brillo lleva relleno y margen negativo (`--glyph-x`/`--glyph-y`, `box-sizing: content-box` para que un `max-width: 100%` no parta el nombre de la portada) y no se mueve nada. Tres títulos con espacio propio lo repiten: `.ny-date__title`, `.ny-itin__title` y la skin `postal` de dedicatorias. Comprobado con capturas: pérdida de tinta de 1–3 % a 0 %, y posiciones del texto y alto de la página idénticos en Ximena (móvil y escritorio); NAT y las 3 muestras (sin `metalico`) idénticas.

**Nuevo (27-oct; sin commit):** miniaturas de la galería: al subir una foto, `MediaLibrary` crea `<nombre>-480.webp` (480 px, q 72; las de 480 px o menos no), se borra con su foto y no aparece en la biblioteca; `php artisan media:miniaturas [slug] [--probar]` las crea para las fotos existentes; la galería y sus variantes usan `srcset` solo si la miniatura existe (NAT y eventos sin miniaturas, igual que antes). Apache ya cubre el nombre.

**Nuevo (21-oct; en `main`, GitHub y Fly, release v16):** ajustes de Ximena y piezas nuevas reutilizables. Portada **Estatua de la Libertad** (`variante=estatua`: la estatua se parte por el centro y deja ver la tarjeta) y la portada ahora acepta **foto** (`portada,,imagen`; la usa la variante `estatua`). Sección **Galería** (`galeria`, tipo `gallery`; fase 9 §3 sin miniaturas) con visor a pantalla completa (`PhotoViewer`, `galleryService`) y diseño `marcos` de plata en Nueva York. Sección **Lluvia de sobres** independiente (`lluvia_sobres`, tipo `envelope-rain`, diseño `sobre`); la mesa de regalos conserva sus campos de sobres solo para invitaciones anteriores. Tres efectos de ciudad: `iconos` (12 dibujos de línea en `effects/assets/ciudad/`), `taxi` y `franja_ciudad`, puestos en casi todas las secciones de Nueva York. Botón de Maps como el de "Agregar a mi calendario", foto del salón sin marco y tocadiscos sin el punto central. Ximena: sin padrinos, sin Amazon ni Palacio, sin colores sugeridos. Segunda tanda del 21-oct: los íconos de la ciudad ahora asoman por las orillas (ya no se encimaban al texto) y un solo taxi por carril; sección **Capa de imagen** (`capa`, tipo `layer`): una foto quieta que se ve «por debajo» mientras la página pasa por encima (fondo fijo con recorte, funciona en iOS); tres formas nuevas de aparecer (`aparecer_zoom`, `aparecer_deslizar`, `aparecer_giro`) repartidas en las secciones de Nueva York. Tercera tanda: **arreglo** del «fantasma» que veías al bajar: el efecto `taxi` le ponía a la sección entera la clase `fx-taxi`, la misma del cochecito, así que la sección se encogía, se volvía translúcida y cruzaba la pantalla (Fecha y Hospedaje). El coche ahora es `fx-taxi-car`, y una prueba (`effects/__tests__/effectClasses.spec.ts`) impide que una regla de `effects.css` le dé estilo directo a `.fx-<efecto>`. La galería de marcos respeta la forma de cada foto: el servidor manda `width`/`height` de las que están en `media/`, las horizontales van a lo ancho y las verticales en pares, sin recortes. **Fotos de Ximena** (12, de 37 MB a 649 KB: `sips` a 2400 px y `media:optimizar --ancho=1200 --calidad=80`) en `eventos/ximena/media/ximena-04xx.webp` y subidas a `xv-ximena`; portada con IMG_0503. En producción, la portada, la galería, el dress code sin colores y la mesa de regalos sin la lluvia de sobres de ejemplo quedaron **en el borrador** de `xv-ximena` (hecho sobre tu borrador, con tu canción *Empire*): falta que lo publiques desde el gestor. Cuarta tanda (release v17): **galerías repartidas**: `galeria` es repetible y cada una trae sus fotos en la sección (`photos`, con medidas), ya no hay `gallery` en el evento; presentaciones nuevas `carrusel` (se desliza de lado, todas del mismo alto) y `diapositivas` (pantalla de Times Square: se cambian solas, foto completa sobre su reflejo borroso, solo mientras se ve); el título de la galería solo sale si se escribe. **Capa de imagen con varias fotos** (`imagen` + lista «Más capas»; `layers` en la sección, pintadas por `SectionShell`: una franja por foto con su foto fija). En el gestor, las listas con foto muestran miniatura y nombre de archivo (antes decían «Foto sin datos»). Ximena: galería 1 (3, marcos) tras Foto, capa (2 fotos, «Una noche en Nueva York») después, galería 2 (1) bajo la frase, galería 3 (3, carrusel) tras Dress code y galería 4 (3, diapositivas) antes del cierre; en producción quedó **en el borrador**. **A producción solo código y diseño; no subir CSV/XLSX/plantillas** (el usuario ya editó su mesa de regalos allá).

**Nuevo (16-oct, madrugada, misma rama):** Nueva York ya no se parece a NAT: cada sección tiene **su propio diseño** (elevador art déco, tocadiscos, boleto de Broadway, letrero del metro, neón, letreros de calle, tablero de Grand Central, pase VIP, postal…). **Secciones difuminadas**: sin cortes entre secciones, con franjas de papel que asoman por una hoja rasgada y franjas grises cortadas por la ciudad. Efectos nuevos **bola disco** y **reflejos de bola disco**, confeti plateado, la sección **mesa de regalos** (fase 9) y la invitación de **Ximena** (local). Tres arreglos del gestor: la vista previa de una invitación en blanco, el menú ⋯ de las tarjetas y la vista previa que se quedaba en blanco. Y todo quedó **parametrizable y reutilizable en cualquier tema**: los diseños de cada sección, la división entre secciones, los estilos de botón, el confeti, los títulos metálicos y las esquinas.

**Nuevo (16-oct, mañana):** tú hiciste el commit (`976db50`), lo uniste a `main`, lo subiste a GitHub y lo publicaste en Fly (release v10). Revisado después: la landing y las tres muestras responden en producción (`/`, las páginas por evento y `/i/Demo…`), y por las horas están ahí desde la release v9 (15-oct), aunque la fase 10 decía esperar (pregunta 47). Para la plantilla de Nueva York en producción hay un comando nuevo: `deploy/plantillas/subir.sh nueva-york`.

**Nuevo (16-oct, tarde):** al ver el gestor publicado, tres pedidos:
- **La plantilla de Nueva York, completa:** solo traía la portada; ahora trae las 18 secciones con su diseño y textos de ejemplo.
- **Eliminar plantillas** (van a una papelera del servidor, no se borran).
- **Las tres muestras en su propia pestaña** ("Muestras").

Tú hiciste el commit (`de4a8dc`) y el deploy (release v11). Después vino un pedido más: eliminar también invitaciones (y muestras), con la dirección escrita para las que ya se compartieron. Eso falta publicarlo.

**Nuevo (17-oct, en `main` y en GitHub desde el 20-oct, sin `fly deploy`):**
- **Ajustes de Nueva York para Ximena** (los del 16-oct en la noche, que estaban sin commit en la rama de Google Cloud): pasaron a `main` en dos commits.
- **Estadísticas del sitio:** cada visita a la landing, a una invitación o a una muestra queda anotada, con su IP, de dónde llegó y el dispositivo. Se ven en el gestor → "Estadísticas", con el contador de hoy en el botón.
- **SEO:** imágenes para compartir (no existían), `404` de verdad, `noindex` en la SPA, verificación de Search Console y Bing, y `robots.txt`, `sitemap.xml` y `llms.txt` armados con la dirección del sitio. El aviso de privacidad ya habla de las visitas.
- Detalle abajo, en "Estadísticas del sitio y SEO". Preguntas 54–61.

**Nuevo (20-oct, en `main` y en GitHub, sin `fly deploy`):**
- **La clave del panel se cambia desde el gestor:** en "Datos generales" → "Acceso del cliente" se escribe a mano (de 8 a 64 caracteres, sin espacios) o se genera una aleatoria, se ve, se copia y se guarda con "Guardar clave". El servidor ya aceptaba `panel_password` en `PUT /manager/events/{slug}/settings`; faltaba la entrada en la pantalla. Al cambiarla, los paneles abiertos del cliente piden la clave nueva. Reglas en `panelPasswordService` (con prueba) y en `GeneralPanel`.
- **Quitar la clave del panel** ("Quitar clave", con confirmación): el panel del cliente se apaga y quien lo tenga abierto sale; los enlaces de los invitados siguen sirviendo. Si la clave está escrita en el layout anterior, el servidor no la quita y lo dice. El cliente que entra a un panel sin clave ya no lee "agrega clave_panel en el layout" sino "pide la clave a quien armó tu invitación".
- **Quien administra cambia todas las claves y los ajustes:** en "Personas del gestor" le pone a cualquier persona una clave escrita o generada (llega una generada, a la vista), temporal o fija ("Que la cambie por una suya al entrar"), en lugar de solo una temporal al azar. En "Datos generales" → "Confirmaciones" ve y cambia lo que el cliente movió desde su panel: cuántos de sus 3 cambios de fecha usó (para devolvérselos o cerrarlos) y "Quitar su fecha y dejar la de la invitación". Quien edita sigue cambiando la clave del panel de sus invitaciones, pero no esto (pregunta 62).
- **Ninguna clave lleva espacios:** el mismo campo (`KeyInput`) en la clave del panel, la de otra persona, "Cambiar mi clave", la primera cuenta y "Elige tu clave" no deja escribirlos y quita los que se pegan (también el espacio duro de WhatsApp), con aviso. El servidor tampoco los acepta en las cuentas del gestor (las claves de antes siguen entrando). El generador es uno solo (`passwordService`, mismo formato que el del servidor).
- Pruebas: 5 de `passwordService`, 4 de `KeyInput`, 7 de `GeneralPanel`, 2 de `PeopleDialog` y Feature de quitar la clave, espacios y formato anterior, lo del cliente (solo quien administra) y la clave que pone quien administra.

**Revisado en producción (16-oct, 13:00):**
- **Plantillas:** con lo de la v11 eliminaste `plantilla-nueva-york` (la de solo la portada) y armaste `plantilla-nat` y `plantilla-xv-ximena`.
- **Ximena** (`xv-ximena`): **publicada y visible** desde las 10:12, con el diseño que subí, es decir, con los datos de ejemplo (pregunta 44).

## Qué está hecho

### Repo y entorno

- Monorepo en `~/Documents/buscador-invitados` con `api/`, `web/`, `recepcion/` (el buscador) y `docs/plan-invitaciones/`.
- Todo corre en Docker: `docker compose up -d --build`. API en el 8010, web en el 5173 y recepción en el 8090. No hay contenedor de base de datos.
- `.gitignore` deja fuera los datos reales: `eventos/*`, `privado/`, `recepcion/ejemplos/`, `recepcion/prototipo/` y `.env`.
- Laravel subió de 11 a **13** (PHPUnit 12). Breeze, Sanctum, Eloquent y las migraciones se retiraron.
- Web con Vitest, ESLint y Prettier. El build corre en Linux, dentro del contenedor.
- **Prueba en celular real:** la web reenvía `/api` y `/media` a la API (`VITE_API_PROXY`). La invitación se abre desde cualquier aparato de la red en `http://<ip-de-la-mac>:5173` y las imágenes se piden a esa misma dirección.

### API sin base de datos

- **Lectura del evento:** `LayoutReader` abre `layout.xlsx` o sus CSV. `EventConfigBuilder` los convierte en el `config` que usa la web. Si algo del Excel está mal, responde la lista de errores en español (pestaña y fila).
- **Escritura segura:** `CsvFile` escribe CSV que Excel abre bien (UTF-8 con BOM, CRLF).
  - Cada escritura es atómica (tmp + rename) y usa `flock`.
  - Antes de sobrescribir guarda un respaldo del día y agrega el cambio al historial.
  - Neutraliza fórmulas, para que nadie pueda inyectarle una a Excel desde un nombre.
- **Endpoints públicos:**
  - `GET /public/events/{slug}`
  - `GET /public/invitations/{token}`
  - `POST /public/invitations/{token}/rsvp`, con throttle de 10/min
  - `GET /public/events/{slug}/weather` (clima, con caché)
  - `GET /media/{slug}/{archivo}`
- **Panel:** login con la clave del layout, más los endpoints para la lista, la versión, generar y eliminar enlaces, la fecha límite y las mesas. Eliminar (15-oct) borra también sus invitados y su dedicatoria; quedan en `respuestas-eliminadas.csv` y `dedicatorias-eliminadas.csv`. Ver `03-arquitectura-objetivo/api-contrato.md`.
- **Comandos:**
  - `invitaciones:resumen`: totales y `resumen.csv`.
  - `layout:xlsx`: arma el Excel desde los CSV.
  - `media:optimizar`: pasa los originales a WebP, con las opciones `--recortar` y `--sin-sombra`.
- **Pruebas:** 52 pruebas Feature en verde y Pint sin cambios pendientes.

### Motor de la invitación (web)

- **Servicios** en TS puro, cada uno con su prueba: tema, secciones, assets, fondos, cuenta regresiva, calendario, fechas, audio, efectos, invitación, RSVP y panel.
- **Composables** que limpian todo al desmontarse: `useMusic`, `useInView`, `useParallax`, `useScrollLock`, `usePanel`, `usePolling`, `useClipboard` y otros.
- **Armado de la página:** `InvitationRenderer` + `sectionRegistry` (cada sección se carga solo si se usa). `SectionShell` es el único que pinta fondos, overlays y efectos.
- **Personalización desde el Excel, sin tocar código:** paleta, fuentes, orden y visibilidad de las secciones, fondos y efectos por sección.
  - Efectos disponibles: `aparecer`, `parallax`, `flotar`, `brillo`, `linea` y `escribir`.
  - Todos se apagan con `prefers-reduced-motion`.
- **Diseño:** celular primero. En pantallas de 1024 px o más, las secciones marcadas como `mitad` van en pares, lado a lado (columna `escritorio`).
- **Pruebas:** 118 de Vitest; lint, type-check y build en verde.

### Tema `jardin-azul` (NAT)

- **Las 12 secciones del Canva:**
  1. Sobre que se abre
  2. Reproductor
  3. Bendición
  4. Fecha con calendario
  5. Foto en arco
  6. Ubicación, con "Agregar a mi calendario"
  7. Frase
  8. Itinerario con línea que se llena
  9. Vestimenta
  10. Cuenta regresiva
  11. Confirmación
  12. Cierre

  Además, mariposas flotantes y un mini reproductor fijo.
- **Contenido real** del Canva en `eventos/nat/` (privado): textos, 26 ilustraciones y la foto.
- Verificado en capturas a 390×844 (celular) y 1440×900 (escritorio).
- **Música:** suena al abrir el sobre. La playlist de Spotify es opcional, como reproductor incrustado.

### Clima, playlist y música desde Spotify

- **Sección `clima`:** el clima del día del evento en la ciudad del salón, con datos de Open-Meteo.
  - Mientras faltan más de 16 días, muestra el clima típico de esa fecha (promedio de 10 años). Para NAT da 21°/8°, y 17° a las 5 pm que bajan a 11° a las 11 pm.
  - Desde 16 días antes (para NAT, el 13-nov), muestra el pronóstico real. El servidor lo renueva cada 30 min y la página cada 15 min mientras está abierta, con "Actualizado hace X min".
  - Trae la temperatura en las horas de la fiesta y un consejo (abrigo, paraguas).
  - Si Open-Meteo falla, muestra lo último que obtuvo. Se quita sola un día después del evento.
- **Sección `playlist`:** el reproductor de Spotify con la lista de canciones, como en la imagen de referencia, en español ("Guardar en Spotify", "Muestra"). Mide 560 px (se ven unas 7 canciones; el resto se recorre dentro), con variantes `lista` (352) y `compacta` (152). Verificado en el navegador: play, pausa y recorrer la lista funcionan. Si la sección se vuelve a montar, el reproductor se muda solo.
- **Música desde Spotify** (`musica_fuente`): con `spotify`, al abrir el sobre suena la playlist, sin MP3. Los controles dorados y el botón flotante la manejan (play/pausa y ±10 s). Probado en el navegador: empezó a sonar sola al abrir el sobre.
  - Con MP3 (`archivo`), la playlist es un reproductor aparte, y al tocarla se pausa la canción de la invitación.
  - Límites de Spotify: sin sesión se oyen muestras de 30 s. Al terminar cada muestra, Spotify pasa sola a la siguiente canción y pone encima de la lista su aviso "Escucha estas y millones de canciones más… Obtener Spotify". Se cierra con su X, pero vuelve con cada canción (comprobado en el navegador). No se puede quitar desde la invitación: es contenido de Spotify. En iPhone puede pedir tocar ▶ (la invitación lo avisa a los 6 s).
  - La sesión que cuenta es la de cada invitado en su navegador; una cuenta nuestra no la puede abrir por ellos. La salida para que la lista se vea siempre limpia es dibujarla nosotros con la API de Spotify (pregunta abierta 3).

### Efectos para que la invitación se vea más viva

- **Por sección, desde el Excel** (columna `efectos`; el tema `jardin-azul` ya los trae por defecto):
  - `destellos`: estrellitas doradas que titilan, sobre todo a las orillas.
  - `cascada`: los elementos entran uno tras otro (horas del itinerario, números del contador, horas del clima).
  - `acercamiento`: la foto del salón se acerca muy despacio.
- **Del tema, sin configurar nada:**
  - Mariposas que cruzan la pantalla de vez en cuando, también en el celular.
  - Pétalos y confeti al abrir el sobre y al confirmar asistencia.
  - El corazón late y un ecualizador dorado se mueve mientras suena la música; el botón flotante echa ondas.
  - El segundero de la cuenta regresiva late.
- **Foto en arco:** cada una de las 7 mariposas doradas aletea y se mece a su ritmo, y sobre cada estrella titila un destello. Las figuras están medidas en el tema (`sprites` del manifiesto) y las anima `SpriteDecor`.
- Todo anima solo transform y opacity, no estorba los toques y se apaga con "reducir movimiento".
- Probado en el navegador con `nat-prueba`: confeti al abrir (36 piezas que se quitan solas), mariposa en vuelo, destellos en 4 secciones y cascada completa.

### Secciones como paneles, con el mismo espacio entre todas

- Cada sección es un **panel** con su propio fondo, esquinas redondeadas, sombra suave y una línea dorada fina por dentro. La portada (el sobre) va directo sobre el papel.
- **Mismo espacio entre todas:** 16 px en el celular y 24 px en escritorio (`--section-gap`). Se midió en el navegador sección por sección, incluido el sobre abierto → "Dale play".
- **Al abrir el sobre**, la portada deja de ocupar toda la pantalla: la tarjeta se queda donde está y "Dale play" sube a la misma distancia que las demás.
- **Fondos:** las secciones sin fondo propio se turnan los del tema (papel blanco, cielo y crema; `panels` del manifiesto), así nunca quedan dos iguales seguidas, aunque el Excel oculte o reordene secciones. El fondo del Excel (`fondo`, `color_fondo`) sigue mandando.
- En escritorio, las secciones en pares quedan con la misma altura y el mismo espacio entre columnas.

### Dedicatorias y "sin niños"

- **Sección `dedicatoria`** (al final, antes de "¡Te esperamos!"): nombre y mensaje, **una por enlace**.
  - Ya enviada, se ve fija con un agradecimiento (también al volver a abrir el enlace) y salen pétalos.
  - La API rechaza la segunda (409) dentro del candado, así dos envíos al mismo tiempo no dejan dos. No depende de la fecha límite.
  - Se guardan en `dedicatorias.csv` (una fila por invitación, protegido contra fórmulas de Excel).
  - En la invitación general (`/e/`) el formulario se ve igual, pero al enviar pide abrir el enlace personal.
  - **Panel:** pestaña "Dedicatorias" con buscador, la más reciente primero.
- **Sección `sin_ninos`:** título, etiqueta ("Solo adultos") y mensaje, todo desde el Excel.
- **Efecto `cambio_de_color`** (o `colores`): el fondo de la sección pasa despacio por cielo y champaña. Lo trae el Dress Code.
  - En el Dress Code, además, la tarjeta va y viene a una versión **negra con solo los textos en blanco** (sin sello ni figuras), al mismo ritmo de 12 s. Va en pasos para que los textos nunca se encimen: se van los del papel, el papel se pone negro y aparecen los blancos; de regreso, igual. Verificado cuadro por cuadro.

### Ajustes del 13-oct (noche)

- Textos del sobre más grandes: "mis xv años" y el salón (≈ 31 y 24 px a 390 px de ancho).
- "Agregar a mi calendario" pasó de Ubicación a "Save the date", como botón.
- **Todos los efectos 10 % más lentos**, con una sola perilla: `--motion-scale: 1.1` en `themes/tokens.css` multiplica cada duración y retraso (CSS, estilos en línea con `motionTime()` y temporizadores con `motionScale()`). Medido en el navegador: aparecer 0.88 s, cambio de color 13.2 s, tarjeta del sobre 1.65 s, confeti, mariposas y destellos ×1.1.
- El título "Ubicación" se escribe letra por letra, como la frase (efecto `escribir`; ahora es un componente compartido, `TypewriterText`).
- **Spotify ya no arrastra la página:** al pasar a otra canción, el reproductor de Spotify movía su lista y el navegador llevaba toda la página hasta él (medido: de arriba a la sección de Spotify en 1 s). Ahora, cuando Spotify avisa que cambió la canción, la vista se queda donde está el invitado (`useSteadyScroll`). Si el invitado toca o mueve la página, manda él. Verificado: la página se movió 2 px y regresó.
- **Recargas solas:** venían del servidor de desarrollo, que refresca la página al guardar un archivo o al reconectarse (por ejemplo, cuando el celular se bloquea). La invitación publicada no lo hace. Para revisar en el celular sin eso: la **vista previa** (`docker compose --profile vista-previa up -d preview`, puerto 4173), que es la versión de producción.

### Publicado en Fly.io (13-oct)

- **Dónde:** https://invitaciones-jiro.fly.dev, cuenta personal, región Dallas. Detalle y comandos en `06-despliegue/despliegue.md`.
- **Por qué Fly:** ~2–3 USD/mes con disco persistente. Los planes gratis de Koyeb y Render no tienen disco (se perderían las respuestas en cada reinicio) y Cloud Run no tiene candados de archivo.
- **Cómo:**
  - Un solo contenedor: Apache + Laravel + la invitación compilada (`Dockerfile` de la raíz). Laravel responde `app.html` en toda ruta que no sea `/api` ni `/media`, así todo vive en un solo dominio, sin CORS.
  - Los eventos van en el volumen `eventos` (`/data/eventos`, 1 GB, cifrado), igual que la caché del clima (`/data/cache`).
  - `deploy/subir-evento.sh <slug>` sube layout y media sin pisar lo que escribe la app.
- **Ajustes para producción:**
  - Caché, sesión y cola usan archivos por defecto (Laravel traía `database`, y sin `.env` fallaba el límite de envíos).
  - `trustProxies` para que las fotos salgan con `https`.
  - La imagen no lleva datos reales ni lo de la boda original (`.dockerignore`).
- **Revisión del 13-oct (noche), ya publicado:**
  - El evento real `nat` responde, ya con las secciones nuevas.
  - El panel pide su clave y ya hay un enlace generado.
  - Las fotos llegan por `https` y el servidor despierta en ~5 s después de estar apagado.
- **Clima en producción:** Open-Meteo respondía 429 ("demasiadas a la vez") porque la API pedía los 10 años en paralelo desde la IP compartida de Fly. Ahora los pide de uno en uno, con reintentos (800/1600/3200 ms), y la caché vive en el disco para sobrevivir a que la máquina se apague. **Corregido en el código; falta `fly deploy`.**
- **Música:** el evento real tenía `musica_fuente` = archivo, pero no había MP3 ni enlace de Spotify, así que el sobre abría sin música. Después se puso la canción de Spotify (ver "Canción del evento").

### La invitación aparece completa y carga en menos pasos (13-oct, noche)

**Problema en producción:** la invitación se armaba frente al invitado. Primero aparecían papel, texto con letra genérica y la tarjeta sin textura, y segundos después llegaban el sobre y las fuentes.

**Causas, medidas** con un celular simulado (4G de 10 Mbps y CPU 4× más lenta):

- **90 peticiones en cadena:** código → datos del evento (a los 3.1 s) → una petición por sección y por ícono → imágenes y fuentes (desde 3.6–4.1 s).
- **Apache con 8 procesos y keep-alive:** las conexiones abiertas del proxy de Fly ocupaban procesos, y archivos de 1 KB tardaban 1–5 s en llegar.

**Arreglos:**

- **Pantalla de espera** (`PageLoader`) hasta que cargan el papel, las imágenes de la portada y las fuentes del tema (`useAssetsReady`, máximo 5 s). Luego la invitación aparece completa con un fundido. El resto de las secciones, con Spotify, se monta en el cuadro siguiente.
- **Datos dentro de la página:** Laravel (`SpaController`) mete el evento, o el evento y la invitación, en `window.__BOOT__` dentro de `app.html`, con JSON escapado contra `</script>`. La web los toma una vez (`bootService`) y el tema empieza a cargar desde `main.ts`. En `/i/` la apertura se cuenta igual, una vez.
- **Un solo archivo:** las secciones, los íconos y las páginas de evento e invitación van en el archivo principal. El panel sigue aparte.
- **Apache:** `KeepAlive Off` y 12 procesos.
- **Fly:** `auto_stop_machines = "suspend"` (despierta en unos cientos de ms en vez de ~5 s), 512 MB y sin swap, que suspend no admite.

**Resultado** con la imagen de producción en local, mismo celular simulado:

- 39 peticiones.
- Las imágenes del sobre empiezan a los 0.57 s y las fuentes a los 0.84 s.
- La portada queda completa en ~1.3 s y Spotify carga después, a los 1.7 s.
- En ningún cuadro se ve la invitación a medias.

Verificado:

- Al abrir el sobre suena la canción.
- `/e/` y `/i/` no llaman a la API.
- `/i/` cuenta una apertura.
- El panel carga.

**Falta `fly deploy`**, porque el permiso para publicar desde aquí fue denegado.

### Canción del evento (13-oct)

- En el Excel real (`eventos/nat/layout.xlsx`): `spotify` = la canción (`open.spotify.com/track/5y2ijHECwFYWqcAHKTZgzD`, sin los parámetros de rastreo) y `musica_fuente` = `spotify`.
- Solo cambió la pestaña `evento` (comparado con el respaldo `respaldos/layout-20261014-002333.xlsx`).
- **Falta subirlo:** `deploy/subir-evento.sh nat`.
- Ojo: quien no tiene sesión de Spotify en ese navegador oye **30 s** de la canción. Siendo una sola canción, después se detiene. Para la canción completa en todos lados haría falta el MP3 (pregunta 3).
- **¿Se puede completa desde Spotify?** Para todos, no. Spotify da la canción completa solo a quien tiene sesión en ese navegador, y el navegador de WhatsApp casi nunca la tiene. El reproductor ya trae el permiso que pide Spotify (`encrypted-media`). El Web Playback SDK pide una cuenta Premium por invitado. La salida es el MP3, que ya funciona sin cambios de código (pregunta 3).

### Ajustes de diseño y canción en MP3 (13-oct, noche)

Pedidos sobre capturas del celular:

- **Itinerario perla:** el panel del itinerario ya no es crema. Ahora es blanco con reflejos muy suaves de champaña, rosa y cielo (`--color-panel-pearl`, un degradado).
  - El tema lo pide con `panelColor` en el manifiesto. La sección gasta su turno en la rotación de `panels`, así ninguna otra cambia de fondo (verificado sección por sección).
  - `SectionShell` pinta el panel con `background` (antes `background-color`) para aceptar degradados.
- **"¡Te esperamos!" con rosas azules** (`rosas-azules.webp`, las de la portada y la confirmación):
  - Van dos ramos, uno arriba a la derecha y otro abajo a la izquierda. La esquina de abajo a la derecha queda libre para el botón flotante de la música.
  - En escritorio llegan a las esquinas del panel.
- **Estrellitas al abrir el sobre:** en lugar de pétalos y confeti, 44 estrellas doradas de cuatro puntas salen del sobre, suben y caen destellando. Solo se animan transform, opacity y scale (`starBurst` y `celebrate('stars')`). Al confirmar y al dejar una dedicatoria sigue el confeti.
- **"NAT" en la foto:** el `titulo` de la fila `foto` del Excel va en la esquina de arriba a la izquierda, en la letra de "NOVIEMBRE". En el Excel real, `titulo` = `NAT`.
- **"Save the date" sin brillos:** el tema ya no pone `brillo-oro.webp` detrás de la frase.
- **Canción completa en MP3:**
  - Es "Risk It All" de Bruno Mars, la misma de Spotify, en `eventos/nat/media/cancion.mp3` (privado, fuera de git).
  - El archivo descargado traía 5.4 s casi en silencio al inicio y 5 s al final. Se recortaron sin volver a comprimir y se le quitaron la portada y los datos del video: queda en 3:20 y 3.2 MB a 128 kbps.
  - Se descarga hasta que se abre el sobre, así que no frena la portada. El servidor lo manda por partes (206), como pide el iPhone.
  - En el Excel: `musica_fuente` = `archivo` y `musica_audio` = `cancion.mp3`. El enlace de Spotify sigue en la sección `playlist`. Respaldo: `respaldos/layout-20261014-010634.xlsx`.
  - Verificado: al abrir el sobre suena y el reproductor marca 3:20.
- **Lint:** ESLint ya no revisa `web/.vite/` (el caché de Vite; daba 73 errores que no eran nuestros).

**Falta publicarlo:** `fly deploy --ha=false` (código) y `deploy/subir-evento.sh nat` (Excel y MP3).

### Hospedaje, "Nat" en todo, panel con los colores de la invitación y envío en PDF (13-oct, noche)

- **Sección `hospedaje`** (`hotels`; alias `hoteles`), con la pestaña `hoteles` del Excel (`nombre`, `nota`, `direccion`, `maps`, `telefono`, `foto`).
  - Cada hotel va en una tarjeta de papel (`tarjeta.webp`) con el divisor dorado, su nota, su dirección, "Ver en Maps" y "Llamar". La foto es opcional.
  - En escritorio, las tarjetas van lado a lado.
  - Efectos: aparecer, cascada (las tarjetas entran una tras otra), brillo en los botones, flotar (ícono), destellos y acercamiento (si hay fotos).
  - Sin hoteles, la sección no aparece.
  - La API rechaza un `maps` que no sea `https://…` (va en un botón).
  - Referencias: plantillas de boda de Framer (Miren, Wedded: foto, nombre, texto corto y botón a Maps) y la sección "Recomendación de hospedaje" de la boda original.
- **Hoteles de Nat** (sección 9.55, después del clima):
  - **Luxury Hotel Boutique**: "A unos pasos del salón" (230 m).
  - **Camino Real Pachuca**: "A unos 10 min en auto".
  - **Gamma Pachuca**: "A unos 8 min en auto".
  - Dirección y teléfono salieron de sus fichas de Google Maps. Los tiempos en auto salieron de OSRM (5 y 7 min sin tráfico, redondeados hacia arriba).
- **"Nat" en todo:** el nombre largo anterior desapareció del repo, del Excel y de las direcciones.
  - Las carpetas cambiaron: `eventos/nat`, `eventos/nat-prueba` y `docs/plan-invitaciones/02-diseno-nat`.
  - `festejada` = `Nat`.
  - Los enlaces `/i/<token>` siguen sirviendo: el token busca su evento en todas las carpetas.
  - Siguen con el nombre viejo: el historial de git y los respaldos viejos del Excel. La clave del panel ya la cambiaste tú (pregunta 26).
- **Panel con los colores de la invitación:**
  - La entrada y el panel cargan el tema, la paleta y las fuentes del evento (`usePanelTheme`). El azul es lo principal (`--color-accent-strong`, en el Excel `acento_fuerte`); el oro es el adorno.
  - El título va grande en letra de pluma: "XV de Nat" (`titulo_panel` del Excel o "XV de {festejada_corto}").
  - La entrada recibe sus colores en la misma página (`window.__BOOT__`) o por `GET /admin/events/{slug}/brand`, sin fotos ni datos del evento.
  - El resumen dice "Invitados" (antes "Lugares") y "Pendientes" (antes "Sin llenar").
- **Invitaciones generadas, limpia:**
  - La lista se despliega al tocarla (cerrada al entrar) y no muestra URLs.
  - Cada invitación tiene "Enviar" y, discretos, "copiar link" y "ver link".
  - Al generar una, la lista se abre y la nueva queda marcada.
- **Enviar = PDF con la invitación:**
  - Se arma en el navegador con el tema: papel, tarjeta, rosas, corona, "mis xv años", "Nat", para quién es, cuántos invitados, fecha, salón y un QR.
  - El enlace **no se ve**. Va oculto en el PDF, que se abre al tocar cualquier parte, y en el QR, con la leyenda "Toca o escanea para abrir tu invitación".
  - El PDF se escribe a mano (`cardPdfService`, una página de 540×675 pt con un enlace que la cubre). Se validó con `qpdf --check` (sin errores) y `pdfinfo` (una página, el enlace y el título con acentos). Pesa ~245 KB.
  - En el celular, "Enviar por WhatsApp" abre el menú de compartir con el PDF y el mensaje sin el enlace. En la computadora descarga el PDF y abre WhatsApp con el mensaje para adjuntarlo. También se descarga la imagen sola (JPG).
  - QR con `qrcode` 1.5.4 (MIT), solo en el archivo del panel; la invitación no pesa más.
- Pruebas: API 77 y web 171 en verde; lint y build limpios. Verificado en el navegador: entrada, panel, lista, "ver link" y la ventana de envío en celular y escritorio.

### La imagen para WhatsApp como tu diseño, "Ubicación" letra por letra, fotos de hoteles y dependencias (13-oct, noche)

- **Imagen y PDF para WhatsApp con el diseño de NAT.pdf** (tu referencia de Canva):
  - Fondo: el mármol azul con estrellas y el sobre con el lacre "N", sacado del PDF sin los textos (`tarjeta-fondo.webp`, en `media/`, privado).
  - Arriba, "MIS XV AÑOS" y "NAT" en dorado entre dos estrellas con línea.
  - En el sobre, como si estuviera rotulado: "PARA", el nombre de la invitación en letra de pluma y, debajo del lacre, "3 invitados". Un nombre largo se parte en dos renglones parejos. Sin nombre dice "Tu invitación".
  - Abajo: "Celebremos juntos", "ESTA ETAPA TAN ESPECIAL", la fecha y el QR con "Toca o escanea para abrir tu invitación".
  - Ahora es de 2:3 (1080×1620; el PDF, de 540×810 pt). Pesa ~360 KB.
  - Del Excel (pestaña `evento`): `tarjeta_fondo`, `tarjeta_frase` y `tarjeta_texto`. Sin `tarjeta_fondo`, usa el papel del tema con un recuadro claro y el lacre.
  - Los números de pases van en cursiva: en las mayúsculas del tema (Marcellus) el "1" parece una "I".
- **El QR es el de la recepción:** el lector de la puerta leerá ese mismo QR (D9). Comprobado con `zbarimg`: el QR de la imagen y el del PDF (aun a 72 ppp) dan exactamente el enlace `/i/{token}` de la invitación.
- **"Ubicación" se escribe letra por letra:** la fila del Excel decía `aparecer brillo` y eso reemplazaba los efectos del tema. Se agregó `escribir` y se alargó a 1 s. Medido: 0 de 9 letras antes de llegar, 5 a los 350 ms y todas al segundo; el lector de pantalla lee "Ubicación" completo.
- **Hospedaje solo como mención:** título "Recomendación de hospedaje", sin subtítulo ni el texto de introducción. Fotos de los tres hoteles: Camino Real y Gamma (fachadas de sus sitios oficiales) y Luxury (la que mandaste), en WebP de 920 px.
- **Dependencias:** `npm audit fix` y `npm update` sin cambiar de versión mayor; de 24 avisos a 9, y 0 en lo que se publica. Los 9 son de pruebas y lint y piden versión mayor (pregunta 34). `composer audit`: sin avisos.
- Excel: antes de escribir se respaldó en `respaldos/`, y se comparó celda por celda con el original. Solo cambió lo de arriba; la clave del panel quedó como la dejaste.
- Pruebas: API 78 y web 175 en verde; lint, type-check y build limpios.

### Panel más discreto, imagen para WhatsApp más limpia y sobre sin texto asomado (13-oct, noche)

- **Resumen del panel:** ya no son 5 tarjetas grandes (en el celular ocupaban casi toda la primera pantalla). Ahora es una franja delgada: número arriba y etiqueta chica abajo, separados por líneas finas. En el celular cabe en un renglón (~50 px de alto).
- **Imagen y PDF para WhatsApp, más sutiles:**
  - "MIS XV AÑOS" y "NAT" en letra fina: Cormorant Garamond (rol de fuente nuevo `engraved`; se probaron Marcellus, Cinzel, Italiana y Forum sobre el fondo real). Dorado más suave y estrellas con líneas más finas.
  - Abajo, menos ruido: solo la estrella, la fecha en dorado y el QR. Se quitaron "Celebremos juntos" y "esta etapa tan especial" (en el Excel, `tarjeta_frase` y `tarjeta_texto` quedaron vacías; si se llenan, vuelven a salir).
  - **QR integrado:** puntos redondos y esquinas redondeadas en el azul de la invitación (`acento_fuerte`), sobre un halo blanco que se desvanece en el mármol, sin recuadro blanco. Lo dibuja `drawQr` con los módulos de la librería `qrcode`, con corrección "Q" (aguanta 25 % de daño).
  - Comprobado con `zbarimg`: el QR da exactamente el enlace de la invitación en la imagen y en el PDF, incluso con el PDF a 36 ppp (más chico que una miniatura en el celular).
- **Sobre de la portada:** bajo la orilla del sobre cerrado se asomaba una línea con la parte de arriba de las letras del salón (la tarjeta guardada). La orilla del papel es semitransparente y el recorte quedaba justo en el borde. Ahora la tarjeta tiene su propio recorte, un poco arriba de la orilla (`.hero__slot`, detrás de la bolsa, así que no se ve), y el sobre ya no se recorta: conserva su orilla suave. Al abrir, la tarjeta sale completa.
- **Fly:** se queda como está, la máquina se suspende y despierta sola (pregunta 23).
- Pruebas web: 177 en verde; lint y build limpios.

### Gestor de plantillas y formato `invitacion.csv` (14-oct, rama `feature/gestor-plantillas`)

- **Formato nuevo:** toda la invitación en `invitacion.csv` (`seccion, elemento, campo, valor`): bloques `evento`, `colores`, `fuentes`, `textos` y `pagina`, y una sección por bloque en su orden. Lo explica `eventos/README.md`.
  - `clave_panel`, `publicado` y `plantilla` pasan a `ajustes.csv`: aplican al instante y nunca viajan con el diseño.
  - El borrador vive en `borrador/invitacion.csv`; cada publicación respalda la anterior (últimas 50) y queda en `respaldos/publicaciones.csv`.
  - Un evento sin `invitacion.csv` se sigue leyendo del Excel, sin cambios (camino congelado).
- **Migración verificada:** `invitacion:migrar` arma la invitación de las dos formas y solo escribe si salen idénticas. **NAT local migrado** (capturas a 390 y 1440 px iguales; los CSV del sistema con el mismo hash).
- **Letra, color y tamaño por texto:** cada bloque (título, subtítulo, texto, botón y los propios: horas, nombres, números…) con `<bloque>_fuente`, `_color` y `_tamano`; `textos` los pone para toda la invitación.
- **Por sección:** colores propios (`color_<token>`) y cambiar o quitar cada adorno del tema (`imagen_<adorno>`).
- **Gestor** (`/gestor`):
  - Inicio con invitaciones y plantillas; nueva invitación en blanco, desde plantilla o copia (sin enlaces, respuestas ni clave).
  - Editor: secciones (arrastrar, ocultar, agregar), la invitación de verdad en celular o computadora (tocar un texto abre su estilo), inspector armado desde el catálogo, Estilo (paletas, selector de color, letras), Datos generales (con la tarjeta para WhatsApp en vivo).
  - Colores y tamaños cambian **al instante**; lo demás en ~0.5 s. Autoguardado, deshacer, publicar con lista de cambios, historial, conflicto entre ventanas.
  - Biblioteca de imágenes y audio (WebP con transparencia, recorte de Canva, "en uso"); descargar e importar csv, Excel o zip.
- **Una cuenta por persona** (pregunta 39): cada quien entra con su usuario y su clave (`eventos/_gestor/usuarios.csv`, solo el hash).
  - La primera cuenta se crea en `/gestor` con la clave maestra `GESTOR_CLAVE`; después la maestra ya no entra (solo enciende el gestor).
  - Quien *administra* agrega personas (con una clave temporal que se ve una vez, y el mensaje listo para mandarlo), cambia su rol y les da o quita el acceso. Quien llega con clave temporal elige la suya al entrar. Cada quien cambia su clave desde su menú.
  - El historial dice quién publicó cada versión ("Beto la publicó el 14 oct…") y la tarjeta del inicio, quién publicó la última vez. `publicaciones.csv` y `ajustes-historial.csv` guardan `usuario` y `nombre` (el dueño aparece como `panel`; los comandos, como `terminal`).
  - Si alguien se queda fuera: `php artisan gestor:usuario <usuario> --clave-nueva` da una clave temporal desde la terminal.
  - **Cada quien las suyas** (pregunta 40, D17): quien *edita* ve solo las invitaciones que creó o le asignan (`ajustes.csv` → `personas_gestor`); quien *administra* ve todas y las asigna en "Datos generales" → "Quién la edita". Las plantillas son de todos.
- **El sobre en la vista previa** (pregunta 38): con "reducir movimiento" encendido, "Ver como invitado" igual muestra el sobre cerrado y abre sin animación (solo en el gestor; a los invitados no les cambia).
- **Favicon propio:** el sobre del gestor (índigo, con un corazón de lacre) en lugar del logo de Vue, en la invitación, el panel y el gestor (`favicon.svg`, `favicon.ico` de 16/32/48 y el ícono de iPhone).
- **Desde la terminal:** `invitacion:validar`, `invitacion:exportar`, `invitacion:importar`, `invitacion:migrar` y `gestor:usuario`.
- **Producción:** `deploy/subir-evento.sh` ya no sube `invitacion.csv` sin `--forzar` (allá la edita el gestor); `deploy/bajar-evento.sh` trae un evento del servidor.
- **Pruebas:** API 171 (1148 aserciones); web 266, más lint, type-check y build en verde. (Con la etapa del 15-oct: API 178 y web 280.)

### El gestor le pide menos al servidor (15-oct, rama `feature/gestor-plantillas`)

Pedido: "que sea un 40 % más eficiente, más que nada por la demanda en el servidor". Nada de lo que hace el gestor cambió; lo único que se nota es que los textos ahora se ven al instante en la vista previa.

- **Menos peticiones:**
  - Lo que la vista previa ya muestra sola (colores, letras, tamaños y los textos que pasan tal cual: títulos, subtítulos, textos, botones, nombres y salón) se guarda con calma: 1 s después de dejar de escribir, o cada 5 s si se escribe sin parar.
  - Lo demás se guarda a los 400 ms, como antes.
  - El catálogo, las personas y mis datos ya no se piden dos veces, y publicar no vuelve a pedir el diseño.
- **Cada petición cuesta menos:** guardar o abrir lee cada archivo una vez (antes, el borrador hasta 5 veces por guardado).
- **Producción** (en `deploy/`, sale con el próximo deploy):
  - Apache entrega las fotos sin pasar por PHP; también ayuda a la invitación pública.
  - Las páginas ya no abren sesión ni mandan cookies que nadie usaba.
- **Medido** con la imagen de producción (1 CPU, 512 MB) y una sesión de edición guionada, mediana de 3 corridas:

  | | Antes | Después | Cambio |
  |---|---|---|---|
  | Peticiones a PHP con caché | 58 | 28 | −52 % |
  | Peticiones a PHP la primera vez | 89 | 28 | −69 % |
  | Trabajo del servidor por sesión, con caché | 520 ms | 177 ms | −66 % |
  | Trabajo del servidor por sesión, primera vez | 640 ms | 193 ms | −70 % |

  El detalle y cómo se midió está en `04-fases/fase-8-gestor-de-plantillas.md` → H.

### Tema Nueva York y efectos nuevos (15-oct, noche, rama `feature/landing-y-secciones`)

- **Tema `web/src/themes/nueva-york/`:** una noche en Manhattan, elegante y moderna. Paleta negro, blanco perla y plata (también como paleta de un clic en el gestor); letras Great Vibes (títulos), Bodoni Moda (frases, fecha y números) y Jost (textos y etiquetas).
  - Dibujos propios en SVG, sin fotos: sobre perla con un sol art déco en la solapa, tarjeta negra con marco de esquinas escalonadas, la corona del Chrysler (con sus ventanas en triángulo), sello plateado con el Empire State, divisor art déco, marco en arco para la foto, vestido de noche y esmoquin, moño de satín, estrellas y el papel de noche (estrellas y un sol tenue).
  - Paneles de satín negro con esquinas escalonadas plateadas; el itinerario en satén plateado. Títulos, nombre, fecha y números con brillo de metal (hecho desde el color de cada texto: respeta el que se elija en el gestor). Controles del navegador en su versión oscura.
- **Seis efectos nuevos** (en el catálogo del gestor, para cualquier tema, con los colores de la paleta):
  - `horizonte`: el horizonte de Manhattan (Woolworth, 432 Park, Empire State, Chrysler, One World Trade Center, 30 Rockefeller, MetLife, la torre de la calle 57, tinacos en las azoteas y el puente de Brooklyn) en tres capas que avanzan a distinta velocidad, con ventanas que se encienden a destiempo. Cada edificio sale una vez por vuelta y el ciclo no tiene costura.
  - `reflectores`, `luces`, `escarcha`, `reflejo` (una luz que cruza y solo aviva lo plateado) y `panoramica` (la foto de fondo se desliza: para fotos de la ciudad que suba el cliente).
  - Solo animan transform y opacity, pasan por `--motion-scale` y con "reducir movimiento" se quedan quietos (sin escarcha ni reflejo).
- **Plantilla** `deploy/plantillas/nueva-york/invitacion.csv` (versionada, sin datos de personas): tema, paleta y portada. Las secciones que se agreguen toman solas el diseño del tema. En local: `deploy/plantillas/instalar.sh nueva-york` (ya instalada en `eventos/plantilla-nueva-york/`).
- **Invitaciones oscuras en todo el sistema:**
  - Panel del dueño: con fondo oscuro (`isDarkPalette`, o `dark: true` del tema) usa tarjetas grafito con letra clara y botones del color principal con letra oscura.
  - Imagen para WhatsApp: el sobre apenas se aclara y el QR va en una placa clara con puntos oscuros, para que se lea.
  - Botones "Ver en Maps" de ubicación y hospedaje: letra con el token `--color-on-button` (antes salía blanca sobre plata).
- **Arreglos que salieron al probar:**
  - Portada: un nombre largo ("Valentina") se partía a media palabra; ahora la letra se achica para que quepa la palabra más larga (los cortos, como "Nat", no cambian).
  - Imagen para WhatsApp: un nombre con mayúscula acentuada (SOFÍA) va un poco más chico para que la tilde no toque la frase de arriba; los SVG de los temas llevan su tamaño (sin él, el sello no salía en la imagen; también pasaba con `marfil`).
- Probado en el navegador (celular y computadora) con un evento local de prueba, `eventos/prueba-ny` (todas las secciones, datos ficticios), el panel en oscuro y la imagen para WhatsApp. Pruebas: 305 del front y 194 de la API.

### Nueva York con diseño propio, secciones difuminadas, bola disco y mesa de regalos (16-oct; en `main` y en Fly, release v10)

- **Todo es parametrizable y reutilizable en cualquier diseño** (no se queda en una plantilla):
  - **Diseños de sección** (variantes) para cualquier tema: `components/sectionVariants.ts` (tipo → variante → componente en `components/sections/variants/`, o solo piel CSS en `variants/skins.css`). Cada uno se descarga solo si alguna sección lo pide y la invitación espera a tenerlo (`useSectionComponents`). En el gestor, *Diseño → Diseño* los ofrece todos (más "Clásica"); el tema solo pone los suyos por defecto.
  - **Adornos compartidos** (`themes/_shared/assets/`: la puerta del elevador, la Estatua, el puente, las estrellitas, el grano del papel): cualquier tema los encuentra por nombre y cada diseño los usa si su tema no trae los propios (`decorOr`).
  - **Opciones de la página** (Estilo → Página; vacías = lo del tema, que las declara en su manifest): *División entre secciones* (`orilla`: degradado, hoja rasgada, ciudad, ola, festón o recta; cada sección puede cambiar la suya), *Estilo de los botones* (`botones`: degradado, sólido, contorno, art déco, boleto, neón o texto subrayado; variables `--btn-*` en `effects/buttons.css`, sin estilo los botones se ven como siempre), *Confeti*, *Títulos con brillo de metal* y *Esquinas de los paneles* (art déco o sin adorno; `effects/options.css`).
  - La paleta de la página se guarda en la raíz (`--root-*`) y `.page-palette` la recupera en piezas oscuras sobre papel; las esquinas déco son tokens (`--deco-corner-*`).
  - Comprobado: NAT y las muestras de Marfil se ven igual que antes (capturas comparadas) y una copia de Marfil con boleto, metro, tablero, avenida, pase, olas, botones déco y confeti se ve bien con sus colores.
- **Cómo se reutiliza cada pieza** (qué hay, dónde vive y cómo se enciende): `01-analisis-codigo/efectos-reutilizables.md` → "Piezas de diseño reutilizables". Para agregar un diseño, una división o un estilo de botón nuevo: `03-arquitectura-objetivo/frontend.md` §6.
- **Nueva York, sección por sección** (en `web/src/components/sections/variants/`, para cualquier tema; mismo contenido que siempre, diseño absolutamente distinto al de NAT):
  - Portada `elevador`: puertas art déco con su medallón, indicador de piso y botón de llamada; al tocar, la aguja recorre los pisos, se abren las puertas y aparece la tarjeta (con la música, como el sobre).
  - Música `vinilo` (tocadiscos que gira mientras suena), bendición `programa` (programa de mano de Broadway: el "reparto" con línea de puntos), fecha `boleto` (boleto plateado con talón y la semana del evento con su día encendido), foto `ventana` (la punta escalonada de un rascacielos con la ciudad detrás), ubicación `metro` (letrero de estación y la foto en marco de mosaico; desde el 16-oct en la noche, de plata), frase `neon` (parpadea y se enciende), itinerario `avenida` (línea del metro en un poste con farol: estaciones con íconos y letreros de calle; al pie, la Estatua de la Libertad y el puente de Brooklyn), vestimenta `vitrinas` (escaparates de la Quinta Avenida), sin niños `cordon` (cordón de terciopelo), cuenta regresiva `tablero` (paletas de Grand Central que caen al cambiar), hospedaje `colgantes` (colgantes de puerta de hotel), mesa de regalos `bolsas`, confirmación `pase` (pase VIP con su cinta), dedicatoria `postal` (correo aéreo con timbre de la Estatua) y cierre `marquesina` (focos que corren). El clima y la playlist, con marco déco.
  - Íconos propios para el itinerario: Estatua de la Libertad, puente de Brooklyn, Empire State y bola disco (más taxi, coctel y ciudad de Font Awesome).
- **Efecto `difuminar` y "Secciones difuminadas"** (opción de *Página*): ninguna sección se ve como tarjeta; llegan a las orillas y se tocan. Con color de fondo son franjas: en Nueva York, la ciudad corta las grises arriba y abajo, y el **papel** (color nuevo de la paleta) asoma por una hoja rasgada, con la fibra del papel negro y su sombra; adentro todo va en tinta. En otros temas, la orilla es un degradado. La plantilla de Nueva York ya viene difuminada.
- **Bola disco** (`bola_disco`): bolas de espejos en 3D que giran de verdad (un solo transform), con rayos, destellos y sus reflejos recorriendo la sección; **reflejos** (`luces_disco`): solo los puntos de luz. **Confeti plateado** del tema (como las mariposas de NAT; se apaga con *Adornos que flotan y vuelan*). Los destellos de "Save the date": finos y cada uno titila solo.
- **Mesa de regalos** (`mesa_regalos`, fase 9 §2): tiendas (Liverpool, Amazon, Palacio de Hierro, Sears, Costco u otra) con número de evento para copiar y botón a la mesa; lluvia de sobres con banco, CLABE de 4 en 4 (para copiar), titular y la caja en el salón. Con *Solo con enlace* (lo normal) el servidor quita los datos bancarios del enlace general y de la página `/e/` (`GiftPrivacy`); la vista previa del gestor en *Enlace general* lo imita.
- **Gestor:** una invitación en blanco se quedaba en "Cargando la vista previa…" (PHP manda la paleta vacía como `[]` y la vista previa la rechazaba); el menú ⋯ de las tarjetas no salía (quedaba dentro de la tarjeta que se levanta al pasar el puntero: ahora se pinta aparte); en modo *Elegir*, un toque sobre Spotify elige la sección; el fondo de la página toma el color del tema (antes blanco donde el navegador no alcanzaba a pintar) y las secciones lejos de la pantalla pausan sus efectos.
- **En el gestor:** *Estilo → Página* muestra solas las opciones de `Catalog::PAGE` (secciones difuminadas, división entre secciones, botones, confeti, títulos metálicos, esquinas); en cada sección, *Diseño → Diseño* ofrece "Clásica" y los diseños alternos, y *División con las vecinas* cambia su orilla. El selector de íconos del itinerario suma los de Nueva York y la paleta, el color `papel`.
- **Ximena** (`eventos/ximena`, local, fuera del repo): XV, Nueva York difuminado, 21-nov-2026, salón Centala y los hoteles de NAT (con sus fotos), bolas disco en la portada y el cierre, y la mesa de regalos con datos de ejemplo. Era la muestra `prueba-ny`. Todavía no está en producción (falta con sus datos reales; pregunta 44).
- **Plantilla en producción:** `deploy/plantillas/subir.sh <nombre>` crea `/data/eventos/plantilla-<nombre>/` como `instalar.sh` en local (`plantilla=SI`, oculta). Si allá ya existe no la toca; con `--forzar` reemplaza su `invitacion.csv` y guarda antes la del servidor. Probado con un `fly` simulado (nueva, repetida, `--forzar` con borrador, nombres inválidos) y `shellcheck`.
- Pruebas: 330 del front y 202 de la API; lint, type-check y build en verde.

**Después, el mismo día (tarde), sobre el gestor publicado:**
- **Plantilla `nueva-york` completa** (`deploy/plantillas/nueva-york/invitacion.csv`):
  - Las 18 secciones con el diseño de la invitación de Ximena, con textos de ejemplo ("Nombre", "Nombre Apellido", "Nombre del salón", cuentas en ceros) y sin fotos ni datos de personas.
  - Antes solo traía la portada, y por eso en producción no se veía el diseño.
  - Validada y revisada en capturas a 390 px, con una copia visible temporal que después se borró.
- **Eliminar** desde ⋯ (solo quien administra). En la release v11 solo plantillas; después, también invitaciones y muestras:
  - Nada se borra: la carpeta completa pasa a `_gestor/papelera/`. `papelera.csv` anota quién, cuándo, qué era y cuántos enlaces y confirmados tenía. Se recupera regresándola a `eventos/`.
  - Una invitación visible, con enlaces o con respuestas pide **escribir su dirección**, y el servidor lo revisa (`confirm`). Una plantilla o una invitación nueva y oculta solo pide confirmar.
  - Después, sus enlaces (`/e/`, `/i/`), su panel y su media dejan de abrir.
  - La bitácora de la v11 (columna `plantilla`) se pasa sola al formato nuevo, sin perder renglones.
- **Pestaña "Muestras"** en el inicio del gestor, para las muestras de la landing (`demo=SI`). La tarjeta de una graduación ya dice "Graduación".
- Pruebas: 334 del front y 208 de la API; lint, type-check y build en verde. Probado en el navegador (escritorio y celular): las pestañas, el menú, la confirmación (con la dirección escrita en una visible; sin ella en una oculta) y la papelera.
- **Ximena en producción:** el diseño de Nueva York ya está en el **borrador** de `xv-ximena`, con su media (la foto del salón y las de los hoteles). Sigue oculta y sin publicar. Se subió por terminal (`06-despliegue/despliegue.md` → "Una invitación armada en local").
  - Antes se respaldó lo que había allá (una invitación en blanco: solo "Ximena", "mis xv años" y el 21-nov a las 19:00) en `eventos/xv-ximena-servidor-20261016-1006/`.
  - El número de evento de Liverpool y la CLABE de ejemplo quedaron en ceros, para que nadie deposite a una cuenta inventada.
  - Validado en el servidor: "el borrador está listo (18 secciones visibles)".

**Ajustes de Nueva York pedidos para Ximena (16-oct, noche; en `main` desde el 17-oct, sin `fly deploy`):**
- Tocadiscos ("Dale play"): el botón de reproducir quedaba 29 px a la izquierda del centro del disco (los cuatro botones se centraban juntos). Ahora atrás, reproducir y adelante van centrados bajo el disco, y repetir en la orilla derecha, como en Spotify.
- Ubicación `metro`: la foto del salón va en un **marco de plata** (metal con reflejos en diagonal y filo pulido), sin los cuadritos negros ni la línea negra de adentro. El marco sigue a la paleta (en una franja de papel se ve en tinta, como los demás marcos).
- Cambia en todas las invitaciones con esos diseños (Ximena y la plantilla `nueva-york`); NAT y las muestras de Marfil no los usan. Revisado en capturas a 390 px; lint, 334 pruebas del front y build en verde.

### Estadísticas del sitio y SEO (17-oct; en `main`, sin `fly deploy`)

Pedido: "un contador de visualizaciones en la página y, si no es invasivo, que se capture la IP de quien entró; más prácticas de SEO para la página principal; necesitamos empezar a tener estadísticas del tráfico".

- **Cómo se cuenta:** cada página vista manda un aviso al servidor (`POST /api/public/visits`, con `navigator.sendBeacon`): la landing al cargar, y la invitación (`/e/…`, `/i/…` y las muestras) al abrirse. No frena la página, no usa cookies y nunca muestra un error.
  - El servidor pone la **IP**, el dispositivo, el sistema y el navegador, y de dónde llegó: las etiquetas del enlace (`utm_source`), la página de antes (Google, Instagram, ChatGPT…) o la app en la que se abrió. Sin nada de eso es "Directo" (escribieron la dirección, un QR o WhatsApp, que no dice de dónde viene).
  - No se cuentan los robots ni las vistas previas de WhatsApp o Facebook, ni las visitas del equipo (navegadores con sesión del gestor: se anotan aparte).
  - Con "no rastrear" (DNT o GPC) la visita se cuenta sin IP. La IP se borra a los 365 días; la visita se queda.
  - El token de `/i/` nunca se guarda: queda `/i` con el evento.
  - Dónde: `eventos/_gestor/visitas/AAAA-MM-DD.csv`, un archivo por día, que se abre en Excel.
- **En el gestor → "Estadísticas"** (solo quien administra; el botón dice cuántas visitas lleva hoy la landing):
  - Página principal, Invitaciones o Todo; hoy, 7, 30 o 90 días, o un año.
  - Visitas, personas distintas, cotizaciones y cuántas por cada 100 personas.
  - Gráfica por día (por semana en un año), con tabla.
  - Páginas, de dónde llegan, enlaces con etiqueta, dispositivos, sistemas y navegadores; cada invitación con sus visitas generales y personales.
  - Las últimas 60 visitas con su IP, y la descarga en CSV.
  - Un armador de **enlaces con etiqueta** (`?utm_source=instagram&utm_campaign=expo-bodas`): un enlace distinto para la biografía de Instagram, un volante con QR o una historia, y aquí se ve cuál trae más gente.
- **SEO de la landing:**
  - **Imágenes para compartir:** `/og/inicio.png`, `boda.png`, `xv.png` y `graduacion.png` no existían; WhatsApp y Facebook recibían una página HTML en su lugar. Ya están, a 1200×630 y sin fotos (la paleta y los dibujos de línea), con sus medidas y su texto alternativo.
  - **404 de verdad:** cualquier dirección inventada respondía `200` con la página de la invitación (un "404 suave" para Google). Ahora responde `404`. Toda la SPA (invitaciones, panel, gestor) lleva `X-Robots-Tag: noindex`.
  - `meta robots` con vista previa grande de imagen; la página de "solicitud enviada" sigue con `noindex`.
  - Verificación de Google Search Console y Bing desde `site.json`; `Organization` con descripción, contacto (cuando haya WhatsApp) y redes (pregunta 56).
  - `robots.txt`, `sitemap.xml` (con la fecha de cada página) y `llms.txt` se arman al compilar con `SITE_URL`: el día del dominio propio, basta con compilar con el nuevo.
  - Aviso de privacidad: qué se guarda de cada visita, para qué y cuánto tiempo.
- **Probado:** 221 pruebas de la API y 349 del front (con las nuevas: visitas, clasificador, estadísticas, enlaces con etiqueta, sitemap y cabeceras); lint, tipos y build en verde. En local con Chromium: la landing con etiqueta de Instagram, la página de bodas y `/e/nat` quedaron anotadas; una dirección que no existe, no. La ventana, revisada en capturas de escritorio y de celular.
- **Cambió contra el plan:** la fase 10 no traía estadísticas; se hicieron propias (sin Google Analytics, sin cookies ni avisos de cookies) y con los mismos CSV de siempre.

### Muestra "Isabella & Mateo" con el tema `encaje` (27-oct, rama `feature/secciones-fase-9`; sin publicar ni anunciar)

- `deploy/demos/demo-boda-encaje` (`/i/DemoEncaje27`, `demo=SI`; el token tiene 12 caracteres porque `InvitationStore::PATTERN` no acepta más): boda ficticia en San Miguel de Allende (23-oct-2027), portada `telon` sobre un óleo, 29 secciones: todas las del catálogo, ubicación de ceremonia y de recepción por separado, tres galerías (`bastidor`, `carrusel`, y las del álbum de ejemplo), tres `capa` (óleo, encaje, terciopelo), trivia de 10 preguntas que de paso explica las secciones, álbum, video y publicación en óvalo de encaje. Alterna panel de terciopelo oliva y papel marfil (bendición, ubicación, hospedaje, playlist, carrusel y publicación van en papel).
- Fotos de Wikimedia Commons con licencia CC0 o dominio público (Unsplash espejado y óleos de Constable); autores y URL en `deploy/demos/demo-boda-encaje/CREDITOS.md`. El terciopelo de la última capa es un degradado generado.
- Defectos del tema encontrados con capturas a 390 y 1440 px y corregidos: botones de `muestrario`, `etiqueta`, `grabado` y del calendario sin fondo (salían como enlaces azules); botón «Empezar» de la trivia `tarjetas` ilegible; la fila 31 del calendario quedaba tras la solapa del sobre; etiquetas del corazón de la cuenta regresiva fuera del corazón; texto del lugar de la portada `telon` tapado por los arbustos; título del reproductor y frase en letra ilegible o apagada.
- NAT y las tres muestras anteriores se compararon antes y después a 390 px: iguales (solo cambian el clima, el iframe de Spotify y las fotos perezosas según llegan).
- No se tocó la landing: la muestra aún no se anuncia.
- **Pasada 2 (27-oct):** la portada pasó a `sobre-central` (una sola portada; volver al telón es cambiar esa línea en `armar.py` por `telon`) y cada sección pide sus `efectos` desde el CSV, con 1 a 3 por panel: los 14 nuevos se usan al menos una vez (`encaje_giratorio` en la bendición, `encaje_ondulante` en foto y trivia, `encaje_dibujado` en la recepción, `foco` en frase, playlist y video, `foco_viaja` en la galería, `perlas_destello` en fecha y regalos, `satin_brillo` en música e itinerario, `cortinaje_mece` en hospedaje, `perlas_cuelgan` en la cuenta regresiva, `petalos` en sobres, confirmación y cierre, `polvo_luz` en portada, solo adultos, dedicatoria y cierre, `tul_respira` en clima, `bordado_aparece` en fecha y dedicatoria, `respira` en foto, publicación y confirmación).
- Verificado en movimiento (sin `prefers-reduced-motion`, 390 px, fotogramas cada 0.3 a 0.5 s): apertura del sobre y los efectos anteriores se ven bien; con "menos movimiento" nada queda oculto (solo atenuados los controles deshabilitados). Ninguna animación de `fabric.css` toca blur, sombras ni medidas: solo transform, opacity y el trazo del dibujo; como máximo 34 nodos animados en un panel (cierre) y 22 en la portada.

### Tema `lacre` y la boda "Isabella & Mateo" en papelería fina (27-oct, rama `feature/tema-lacre`; sin publicar)

- **Etapa B del plan del tema `lacre`:** tema nuevo (`web/src/themes/lacre/`: piedra beige de fondo, papel marfil de algodón, lino olivo, una banda borgoña y secciones solo tipográficas; Forum en mayúsculas espaciadas, Cormorant Garamond y Pinyon solo para el "&"). Silueta con muescas solo en tres piezas (tarjeta de la portada, fecha, respuesta y álbum), un efecto sutil por sección.
- **Diseños nuevos, todos globales** (`variante` en el CSV, cualquier tema): portada `sobre-lacre` (sobre olivo con forro de damasco en relieve y lacre dorado; al tocar, el lacre se levanta, la solapa abre con `rotateX`, la tarjeta sube mientras el sobre baja y todo queda como papelería sobre la mesa, con el sello ovalado borgoña; la profundidad es `translateZ` con `preserve-3d`), música `lacre`, bendición `editorial` (no repite a los papás si la portada ya los trae), historia `editorial`, fecha `editorial`, ubicación `papeleria`, cuenta regresiva `banda`, itinerario `minuto`, vestimenta `editorial`, hospedaje `papeleria`, galería `editorial`, mesa de regalos `sobre`, confirmación `tarjeta-rsvp`, álbum `papeleria`, cierre `lacre`; pieles `faq` `editorial`, dedicatorias `muro` y trivia `papeleria`.
- **Piezas compartidas:** adornos `iglesia.svg`, `filigrana.svg`, `damasco.svg`, `piedra.svg` y `camara.svg` (`themes/_shared/assets`), ranuras `iglesia` y `forro`, botones `fino`, efectos `tinta`, `luz_rasante` y `papel_entra` (`effects/paper.css`), `services/stationeryService.ts` y las secciones resueltas en el contexto del evento (`useEvent().sections`).
- **Boda de ejemplo:** `deploy/bodas-ejemplo/armar.py` arma `eventos/boda-isabella-mateo` (invitación regular: sin `demo`, clave del panel y dos tokens al azar solo la primera vez). Lugares y hospedaje iguales a la versión en encaje; lo demás ficticio. La música sale de Spotify: el reproductor de Spotify suena pero no se ve (su caja negra rompía la papelería); queda un enlace fino a la lista.
- **Revisado con capturas** a 390 y 1440 px, sección por sección, fotogramas de la apertura (congelando las animaciones en cada instante) y una pasada con "menos movimiento" (nada oculto); sin desborde ni errores de consola. El muro se revisó con cuatro dedicatorias de prueba, borradas después. NAT y las tres muestras: iguales antes y después (solo cambian la cuenta regresiva, la música y las fotos perezosas); el JSON de NAT, idéntico.
- **Falta (etapa C/D):** quitar la muestra encaje, la invitación regular de encaje, la plantilla `deploy/plantillas/lacre/` y publicar.

### Invitación personal y confirmación

- Cada enlace (`/i/<token>`) muestra la misma invitación. Lo que cambia es el formulario: **un campo de nombre por invitado**, con "Asistiré / Lo siento, no asistiré".
- **Llenado por partes:**
  - Los nombres enviados quedan fijos y los campos vacíos siguen libres.
  - Reenviar un nombre no lo duplica.
  - El cupo se revisa dentro del candado, así que dos envíos al mismo tiempo no pueden pasarse de lugares.
- **Fecha límite:** al pasar, solo cuentan los nombres enviados; los campos vacíos se deshabilitan y la API rechaza envíos.
- Cada apertura queda registrada en `aperturas.csv`.
- Los enlaces viejos (`/invitacion/Familia/4`) muestran "Este enlace cambió".

### Panel del dueño (`/panel/<slug>`)

- **Acceso:** solo con `clave_panel` (mínimo 8 caracteres). En el formato nuevo vive en `ajustes.csv` y la genera el gestor; en el anterior, en la pestaña `evento` del Excel.
  - La sesión dura 12 h y se cierra si cambias la clave.
  - La clave nunca sale en la invitación pública (hay prueba de eso).
- **Generar enlace:** se escribe para cuántos invitados es (1 a 30) y, opcionalmente, el nombre que va en el sobre. Queda lista para "Enviar" (PDF con la invitación).
- **Pestaña Invitaciones:** todos los enlaces (lista desplegable, sin URLs a la vista), para cuántos es cada uno, quiénes confirmaron, cuántas veces se abrió y "Mesa para todos".
- **Pestaña Invitados:** todas las personas, con filtros (asistirán, no asistirán, sin mesa, lugares libres), búsqueda y **mesa por persona** (1 a 999). La mesa se guarda en `respuestas.csv`, lista para el buscador.
- **En vivo:** revisa cada 5 s si algo cambió y se actualiza sin recargar. Se pausa mientras la pestaña está oculta.
- **Fecha límite:** se puede cambiar hasta 3 veces (`ajustes.csv`). El Excel no se toca.

## Cambios contra el plan original

| Plan original (12-oct) | Lo que se hizo | Por qué |
|---|---|---|
| Laravel 11 + MySQL, Eloquent y migraciones | Laravel 13 **sin base de datos**: Excel y CSV por evento | Decisión tuya (13-oct): igual que el buscador, todo se abre en Excel |
| `config` del evento en una columna JSON, cargado con seeder o `evento:importar` | `eventos/<slug>/layout.xlsx`, con una pestaña por tema | Mismo motivo |
| Carpetas `api-invitation/` y `boda-invitacion/` (D2) | `api/`, `web/` y `recepcion/` en un solo monorepo con el buscador | Decisión tuya |
| PHP, MySQL y Node instalados en la máquina | Todo en Docker | Decisión tuya |
| Panel con login (Breeze + Sanctum), multiusuario | Panel por evento con la clave del Excel, un solo dueño | Decisión tuya: acceso único al panel |
| Familias con pases, importadas de un CSV (`familia, pases, teléfono`) | Enlaces generados en el panel por número de invitados, con nombre opcional en el sobre | Decisión tuya |
| RSVP por familia (confirmar o declinar todo; se podía modificar) con canción y mensaje | Un campo por persona; los nombres quedan fijos; se llena por partes; sin canción ni mensaje (pregunta abierta) | Decisión tuya (imagen "ESTÁS INVITADO") |
| Fecha límite fija | Cambiable hasta 3 veces desde el panel | Decisión tuya |
| Panel con tablas que se recargan | En vivo, con lista de invitados y mesas | Decisión tuya |
| Diseño solo para celular (460 px) | Celular primero, más una versión horizontal para escritorio | Decisión tuya |
| Assets del tema en `web/src/themes/jardin-azul/assets/` | Ilustraciones y fotos del evento en `eventos/nat/media/` (privado); el tema trae solo tokens y respaldos en CSS | No versionar material del cliente en un repo público |
| Evento demo `xv-demo` con seeder | Datos ficticios en `api/tests/Fixtures/eventos/` y una copia privada `eventos/nat-prueba` para probar a mano | Sin base de datos no hay seeders |
| Tema `boda-salvia` en la fase 3 | Pospuesto; `web/src/legacy/BodaLegacy.vue` queda de referencia (solo en desarrollo, en `/legacy/boda`) | Prioridad: NAT |
| Rutas `/admin/...` | `/panel/<slug>` | Un panel por evento |
| VPS + Netlify, o Railway/Render (D3) | Fly.io: un contenedor con API e invitación, y un disco para los CSV | Decisión tuya (13-oct): lo más barato con disco persistente |
| Música: MP3 y una playlist de Spotify aparte (fase 6) | Dos fuentes a elegir; con Spotify, la playlist suena al abrir el sobre y los controles dorados la manejan | Decisión tuya (13-oct) |
| Sin clima | Sección `clima`: clima típico y luego pronóstico real, que se actualiza solo | Decisión tuya (13-oct) |
| Efectos de la fase 6 (revisar los existentes) | Efectos nuevos: destellos, cascada, acercamiento, cambio de color, mariposas en vuelo, confeti, música viva | Decisión tuya: que la invitación se vea más viva (13-oct) |
| Secciones una tras otra sobre el papel | Paneles con su propio fondo y el mismo espacio entre todos | Decisión tuya (13-oct) |
| Mensaje para la festejada dentro del RSVP | Sección aparte de dedicatorias, una por enlace, que el dueño lee en el panel | Decisión tuya (13-oct, imagen de referencia) |
| Sin aviso de "sin niños" | Sección `sin_ninos` | Decisión tuya (13-oct) |
| Editar `layout.xlsx` a mano (fase 5 dejó "editor con vista previa" para después) | Gestor visual con vista previa en vivo, borrador y publicar | Decisión tuya (14-oct) |
| `layout.xlsx` con 9 pestañas | `invitacion.csv`: una hoja de 4 columnas; se descarga e importa como csv, Excel o zip | Decisión tuya (14-oct): mucho más simple, sin perder el Excel |
| Clave del panel y "publicado" en el Excel | En `ajustes.csv`, al instante y fuera del diseño | Que copiar o exportar una invitación nunca lleve la clave |
| Letras y colores solo para toda la invitación | Letra, color y tamaño por bloque de texto y colores por sección | Decisión tuya (14-oct) |
| Una clave maestra para entrar al gestor (D12) | Una cuenta por persona, con rol, clave temporal y quién publicó qué | Decisión tuya (14-oct, pregunta 39) |
| Todos ven todas las invitaciones del gestor | Quien edita ve las suyas; quien administra ve y asigna todas (D17) | Decisión tuya (14-oct, pregunta 40) |
| Autoguardado a los 400 ms para todo (plan del gestor) | Dos ritmos: 400 ms si la vista previa necesita al servidor; 1 s (máximo 5 s) si ya lo muestra sola, con los textos al instante | Pedido tuyo (15-oct): menos demanda en el servidor |
| Fotos y audio servidos por Laravel | Los entrega Apache directo del disco (Laravel solo en desarrollo) | Mismo pedido |
| Un tema = tokens y adornos sobre las mismas secciones (`frontend.md` §4) | Cada tema con **su propio diseño de cada sección** (variantes que cualquier tema puede usar), adornos compartidos y opciones de diseño de toda la invitación | Pedido tuyo (16-oct): Nueva York debía ser absolutamente distinta de NAT, y todo reutilizable en otros diseños |
| Secciones como paneles separados (13-oct) | Además, **secciones difuminadas**: franjas de orilla a orilla, sin cortes, con orillas con forma (hoja rasgada, ciudad, ola, festón) | Pedido tuyo (16-oct): integración orgánica, "actualmente se ve muy plana" |
| Fase 9 en su orden (ubicación, itinerario en vivo y regalos) | La mesa de regalos se adelantó | Para la invitación de Ximena (16-oct) |
| Landing publicada al terminar la fase 10 (paso 4) | En producción antes de las secciones que anuncia (desde la release v9, 15-oct) | Los deploys del 15 y 16-oct la incluyeron (pregunta 47) |

- **Trivia (27-oct, fase 9 §7; en el repo, sin commit ni deploy):** sección `trivia` (hasta 10 preguntas de 2 a 4 opciones, `correcta` por número, `cierra`), `POST /public/invitations/{token}/trivia/start` y `/trivia` (throttle, `409` si ya respondió o cerró, muestra sin escribir), `trivia.csv` por evento (`TriviaStore`), `correcta` solo en el servidor (`TriviaQuiz`), pestaña "Trivia" del panel con ranking y CSV. Sin variante propia de `nueva-york` todavía.
- **Álbum de los invitados (27-oct, fase 9 §6; en el repo, sin commit ni deploy):** sección `album` (tipo `guest-album`; `titulo`, `texto`, `boton`, `album_dias` 5–20 acotado en el servidor y `album_max_mb` 300). `AlbumService`: `window()` (zona del evento: antes del día no se sube; desde las 00:00 del día del evento sí; el día N contado desde el día siguiente es el último), `closeIfDue` (perezoso, bajo candado, idempotente: borra `album/` y `media/album/` y marca `borrada` en `album.csv`) y `php artisan album:cerrar <slug>`; después `/e/` e `/i/` responden `410` "Este evento ya terminó. ¡Gracias por acompañarnos!" con los colores del evento (`EndedPage`) y el panel y los CSV se quedan. `POST /public/invitations/{token}/album` (una foto por petición, 2 por invitación dentro del `flock`, rechazar libera el lugar, `ImageOptimizer::toWebp` a 1600 px q80 —ahora con `maxSide`— más miniatura 480 px q72 sin EXIF, rechaza >8 MB o >4096 px, throttle 6/min, `507` al tope, el pico de memoria de una foto de 12 MP medido en la prueba fue ~139 MB). Almacenamiento: `eventos/<slug>/album/` fuera de `/media`; las elegidas se copian a `media/album/` (Laravel en desarrollo y `AliasMatch` nuevo en `deploy/apache-site.conf`, sin desplegar). Panel: pestaña "Álbum" (cuadrícula pendientes/elegidas, Elegir, Quitar, Rechazar de una en una o varias, descargar .zip con `ZipArchive`, "Se borra al terminar el <fecha>", espacio usado y aviso al 80 %; entra al `version()`; eliminar una invitación quita sus fotos). Web: `AlbumSection`, `albumService.ts` (espejo de `window`), `useAlbumUpload` (reduce a 1600 px JPEG 0.85, HEIC → JPEG, progreso, errores en español), `AlbumList`, `EndedPage`. Muestras (`demo=SI`): álbum de ejemplo con las fotos de la lista `foto` y la subida simulada en el navegador, sin guardar ni cerrar nunca. Pendiente: probar con un celular real (HEIC de 12 MP) y publicar (el volumen de Fly necesita el `AliasMatch`: `fly deploy`).
- **Video y publicación de redes (27-oct, fase 9 §4 y §5; en el repo, sin commit ni deploy):** secciones `video` (`fuente`: YouTube, archivo MP4 de la biblioteca ≤ 40 MB, Instagram o Facebook; `formato` 16:9 o 9:16) y `publicacion` (repetibles), con `SocialEmbed` (PHP) y `socialEmbedService.ts` (mismos casos de prueba): solo `https` y esos dominios, sin usuario ni puerto. Fachada `SocialPlayer`: abrir la invitación no pide nada a las redes (ni la miniatura de YouTube; sin `poster` es un fondo con ícono); el reproductor se carga al tocar play y pausa la música; si falla, «Ver en <red>». `MediaLibrary` acepta MP4 con el propósito `video` (pestaña «Videos» del gestor); `mp4` en el `AliasMatch` de Apache (nota en `despliegue.md`). Sin variante propia de `nueva-york` todavía.
- **Ubicación repetible e itinerario en vivo (27-oct, fase 9 §1 y §8; en el repo, sin commit ni deploy):** `ubicacion` es repetible (cada sección con sus lugares: `places` en su entrada del config; la primera además en `locations`), con `tipo` por lugar (etiqueta e ícono por defecto), `acomodo` (`side`/`stack`) y `calendario` (botón «Agregar al calendario» con `placeCalendarUrl`); `itinerario` gana `en_vivo` (`liveItineraryService.ts`, `useLiveItinerary` cada 30 s, `LiveItineraryBanner`; también en `avenida`). Sin los campos nuevos el config es idéntico (NAT sin cambios). `evento.schema.json` está marcado como desactualizado y no se tocó.

## Qué falta

### Antes de mandar los enlaces (RSVP cierra el 6-nov-2026)

1. Responder las preguntas abiertas de `08-decisiones-pendientes.md`. Hay pendientes la hora del evento, el texto de WhatsApp, el número de WhatsApp y el cierre.
2. **Repo** (D1): sigue público. Todo `main` ya está en `origin/main` (lo último, `976db50`, el 16-oct). Falta que revoques el token viejo de GitHub (pregunta 24).
3. **Publicación** (fase 7): ya está en Fly.io. *Revisado en el disco de Fly el 16-oct:* la carpeta ya se llama `nat`, el código va en la release v10 y NAT ya está en el formato nuevo (migrada el 15-oct; ver "Gestor"). Lo de antes, ya hecho:
   1. ~~Renombrar la carpeta en el disco de Fly~~ (`/data/eventos/nat`).
   2. ~~`fly deploy --ha=false`~~ (releases v6 a v10, 15 y 16-oct).
   3. ~~`deploy/subir-evento.sh nat`~~ (15-oct, con la clave nueva del panel).
   4. Abrir `/e/nat`, `/panel/nat` y una invitación que ya hayas generado (`/i/…`, el enlace sigue igual).
   - Vista previa de WhatsApp (Open Graph). Laravel ya sirve `app.html`, así que se puede inyectar ahí.
   - CI con las pruebas.
   - Decidir si dejar una máquina siempre encendida (quita los ~5 s de la primera visita).
   - Dominio propio, si se quiere.
4. QA en celulares reales con `05-calidad/checklist-qa.md`: audio en iPhone, Lighthouse y mandar un PDF de prueba por WhatsApp (iPhone y Android) para confirmar que al tocarlo abre la invitación.

### Gestor

1. **Publicado (15-oct):** merge a `main` y `fly deploy` con tu `GESTOR_CLAVE` (release v6); en GitHub desde el 16-oct. La clave nueva del panel de NAT se subió con su Excel.
2. **Runbook** (`06-despliegue/despliegue.md` → "Gestor: primera publicación"): *revisado en el disco de Fly el 16-oct:* tu cuenta ya existe (`_gestor/usuarios.csv`) y NAT ya está en el formato nuevo (`respaldos/publicaciones.csv`: "formato anterior", 15-oct a las 19:19 UTC). Allá NAT tiene un **borrador sin publicar** en el gestor: publícalo o descártalo.
3. **Etapa F, después del 28-nov:** quitar el camino del Excel y `layout:xlsx`; pasar las fixtures al formato nuevo.

### Tema Nueva York

- **Plantilla en producción:** la de solo la portada ya la eliminaste. Para tener la completa: `deploy/plantillas/subir.sh nueva-york` (ya no existe allá, así que no hace falta `--forzar`).
- **`fly deploy --ha=false`** para eliminar invitaciones y muestras (eliminar plantillas, la pestaña "Muestras" y "Graduación" ya salieron en la v11).
- Probar en un iPhone y un Android reales que los efectos van fluidos (portada con elevador, bolas disco, reflectores y escarcha; confeti; tablero que cae) y que la vista previa del gestor ya no se queda en blanco al elegir una sección (pregunta 46).
- **Ximena:** **ya está publicada y visible** (16-oct, 10:12) con el diseño de Nueva York, pero con los datos de ejemplo. Antes de mandar enlaces, cambia:
  - los nombres de papás y padrinos;
  - la hora (al crearla escribiste las **19:00**; el diseño dice 20:00, y el itinerario empieza a las 20:00);
  - la foto, la canción y la playlist;
  - la mesa de regalos (tiendas, número y cuenta en ceros).

  En su borrador hay un cambio sin publicar (la bendición termina en "amén.").

### Landing (ya en producción)

- Decidir si se queda así mientras faltan las secciones que anuncia (galería, video, álbum, trivia…; pregunta 47).
- El aviso de privacidad sin correo para los derechos ARCO y el pie sin WhatsApp (`web/landing/site.json`: `email` y `whatsapp` vacíos; preguntas 41 y 43).
- En Fly no están los secretos del correo (`MAIL_*`, `COTIZACIONES_CORREO`): las cotizaciones solo se ven en el gestor (pregunta 42).
- Agregar la mesa de regalos a las muestras (`deploy/demos/armar.py`) y volver a subirlas (`deploy/demos/subir.sh`).
- Publicar las estadísticas y el SEO (17-oct): push y `fly deploy`, cuando tú lo decidas (pregunta 60). Después: dar de alta el sitio en Search Console y Bing (pregunta 55).
- Al unir `feature/migracion-gcp`: pasar las visitas al disco virtual y revisar la IP detrás de Firebase Hosting (pregunta 61).

### Después del evento real o cuando se decida

- Pases PDF con QR y check-in en la puerta (D9). El lector lee el QR de la invitación que ya se mandó por WhatsApp (no hay QR aparte).
- Que el buscador de recepción lea `respuestas.csv` (nombres y mesa) y que su backend pase a Laravel.
- Borrar un enlace o cambiar sus invitados (pregunta abierta).
- Tema `boda-salvia`.
- Media Session (título de la canción en la pantalla de bloqueo, solo con MP3) y medición de FPS en un Android de gama media.
- Probar Spotify en un iPhone y un Android reales: si el play al abrir el sobre pasa o pide tocar ▶, y que la vista ya no salte al cambiar de canción.
- Actualizar `evento.schema.json` y `frontend.md §4`, que describen la forma original del config. Hoy la forma real está en `web/src/types/event.ts` y la arma `EventConfigBuilder`.

## 28-oct · Segundo de inicio de la canción (`musica_inicio`)

`evento,,musica_inicio` (segundos, entero ≥ 0; solo con MP3) llega al config como `music.start` solo si es > 0 (NAT y lo existente salen idénticos). Se valida en tres capas: el gestor (`AudioStartField`, `audioDurationService`) lee la duración del MP3 y limita el máximo a `floor(duración) - 1`; el servidor (`InvitationConfigBuilder::musicStart`, `Mp3Duration` lee las cabeceras CBR/Xing/VBRI, sin dependencias nuevas) rechaza negativos, texto, > 36000 e inicio ≥ duración si la conoce; el reproductor (`audioService`) salta al inicio en `loadedmetadata`/`canplay`, lo ignora si no cabe y al repetir regresa a ese segundo.

## 28-oct · Lacres realistas y quietos (tema `lacre`)

- **`WaxSeal` rehecho** con un filtro SVG estático por lacre: mapa de alturas en los canales de color (cera, hueco del sello, relieve), grano de cera (`feTurbulence`), luz difusa y brillo especular suave desde arriba a la izquierda, tinte oro o borgoña y sombra de contacto sobre el papel. Segunda pasada (como la referencia del usuario): orilla casi circular con ondulación suave (`waxBlobPath`), reborde como cordón liso con cresta y escalón nítido contra el fondo, grano fino solo en el fondo, cartela heráldica de filigrana (`cartouchePaths`: volutas, marco con filete, ramas de hojas y bayas, florón, remate y perlas) y monograma caligráfico grande en relieve; en lacres chicos el detalle se simplifica solo (`sealDetail` + `useElementWidth`). El play/pausa va grabado. Mismas props, mismo tamaño y misma accesibilidad.
- **Nada animado en los lacres:** fuera el brillo de pan de oro, el latido y el anillo que giraba en la música, el aviso que mecía el lacre del sobre, el lacre que salía volando al abrir (ahora se desvanece en su lugar), la entrada con rebote del de la tarjeta, el ladeo del lacre del itinerario y las ondas del mini-reproductor (que en `lacre` es un lacre quieto hecho con CSS).
- **Portada:** se quitó el sello ovalado borgoña de la esquina de la tarjeta; el lacre dorado de arriba se queda.
- Revisado con capturas a 390 y 1440 px (sobre cerrado, portada abierta, música, cierre, confirmación, itinerario, regalos, historia y acercamientos a 3x), dos instantes sin cambio y sin animaciones en los lacres, y pasada con "menos movimiento". NAT (config idéntica) y las tres muestras no usan `WaxSeal` ni el tema: sin cambio.


## 5-nov · Aviso de fecha límite en la invitación

Ajuste por evento `aviso_fecha_limite=SI` (casilla en "Datos generales", solo quien administra; pensado para NAT, cuyo RSVP cierra el 6-nov). `InvitationService::present()` agrega `deadline_days` y `deadline_notice` (la frase ya armada) solo con el ajuste encendido, las confirmaciones abiertas y lugares sin nombre; si no, la invitación sale idéntica. `components/ui/DeadlineNotice.vue` (montado en `InvitationRenderer`, fuera de la vista previa del gestor) abre un `<dialog>` con botón OK y los tokens de la invitación; sale una vez por día que falta y por dispositivo (`localStorage`).

La frase de siempre es «Recuerda que {cuando} es la fecha límite para confirmar tu asistencia»; `{cuando}` se vuelve «hoy», «mañana» o «en N días». Cada cliente la cambia en su panel (`NoticeForm` dentro de `DeadlineCard`, `PUT /admin/events/{slug}/deadline-notice`, `aviso_fecha_texto` en `ajustes.csv`): el servidor exige `{cuando}`, hasta 160 caracteres, y restaura la de siempre con texto vacío. Probado de punta a punta en Chromium a 390 px sobre una copia temporal. El panel no lleva modal (primero se puso ahí por un malentendido y se quitó).

## 10-nov · Tema `fiesta` y boda de ejemplo Mariana & Diego

Rama `feature/tema-fiesta`, desde `main`. Sin unir, sin push y sin `fly deploy`.

- **Tema `fiesta` ("Fiesta mexicana"):** rosa mexicano de fondo con paneles que se turnan entre papel crema, rosa, cobalto de talavera y verde nopal. Letras Yeseva One y Fraunces (títulos y textos), Sacramento (firmas y el "&") y Josefin Sans (versalitas y botones). Web en `web/src/themes/fiesta/` (`manifest.ts` y `theme.css`).
- **Piezas globales nuevas** (sirven en cualquier tema; catálogo en `01-analisis-codigo/efectos-reutilizables.md`, sección "Tema `fiesta`"): orilla `picado`, botón `talavera`, esquinas `flores`, textura `amate`, ocho efectos (papel picado, cempasúchil, flores que brotan, corazón que late, notas, sarape, azulejos que se voltean y mariachis), dieciséis diseños de sección (el portada `papel-picado`, la fecha `loteria`, la mesa de regalos `pinata`, el cierre `serenata`, entre otros), 18 adornos compartidos en `themes/_shared/assets/` y el componente `components/ui/MariachiBand.vue`.
- **Menos movimiento:** todo queda quieto y en su lugar; los pétalos de cempasúchil y las notas no se pintan y el trío de mariachis no se mueve.
- **Boda de ejemplo `boda-mariana-diego`:** Mariana & Diego, 13-nov-2027, Guanajuato, con lugares ficticios. Es una invitación regular (sin `demo`), con panel y clave; la clave y los tokens se generan al armar y no se versionan. Tiene 16 secciones y la canción por Spotify («El milagro de tus ojos»). Las fotos son libres y se reutilizaron de `deploy/bodas-ejemplo/media` (las mismas que `boda-isabella-mateo`). Se arma con `deploy/bodas-ejemplo/armar.py` (lista `FIESTA`) y su README está en `deploy/bodas-ejemplo/README.md`.
- **Plantilla:** `deploy/plantillas/fiesta/invitacion.csv` (en `deploy/plantillas/README.md`).
- **Fallo conocido, ajeno al tema:** `DesignFormatTest::a personal link works and guests can confirm` (`api/tests/Feature/DesignFormatTest.php`, cerca de las líneas 52 y 83) falla desde el 10-nov-2026 porque su fecha límite fija es 2026-11-10.
- **Pendiente:** decidir las preguntas 71 a 74 de `08-decisiones-pendientes.md` (nombre del tema y de la pareja, ilustraciones, música completa y mariachis).
- **Mismo día, después del deploy v41:** la portada se tapa con un solo papel picado gigante con las iniciales caladas (campo `iniciales` en la portada, parametrizable; `NO` deja el corazón) y la bandera de las 6:30 del itinerario pasó de cobalto a amarillo para no perderse sobre el panel azul.

## 12-nov · Tema `arrullo` y baby shower de ejemplo de Emilia

Rama `feature/tema-arrullo`, desde `main`. Empezó el 11-nov. **Unida a `main` (avance directo), publicada en Fly el 12-nov (release v43) y en GitHub desde ese mismo día.**

- **Publicación (12-nov):** `fly deploy --ha=false` desde `main`. Antes y después se guardó la config pública de las 11 invitaciones de producción (NAT, Alexa & Carlos, Mariana & Diego, las dos de Isabella & Mateo, las tres muestras, Regina, Valeria y Ximena): idénticas byte a byte. `baby-shower-emilia` no existía en el servidor: se subió con `deploy/subir-evento.sh baby-shower-emilia --forzar` (media y diseño) y, una sola vez, sus `ajustes.csv`, `invitaciones.csv` y `dedicatorias.csv` (regla de las invitaciones de ejemplo con slug nuevo). La plantilla, con `deploy/plantillas/subir.sh arrullo`. Suite previa: web 860 de 864 (las 4 son de la sesión del gestor, intermitentes: pasan al correr solos sus dos archivos); API 404 y las dos de `DesignFormatTest` de la pregunta 81.

- **Tema `arrullo` ("Arrullo · baby shower"):** acuarela suave de cuarto de bebé: rayas rosa pálido de fondo (solo en la página), rosa viejo, crema y salvia. Todas las secciones son el mismo panel de papel crema con vichy rosa que se desvanece arriba y una guirnalda de moño. Letras Imperial Script, Allura, Cormorant Infant y Nunito. Web en `web/src/themes/arrullo/` (`manifest.ts` y `theme.css`) y `web/src/effects/arrullo.css`.
- **Piezas globales nuevas** (sirven en cualquier tema; catálogo en `01-analisis-codigo/efectos-reutilizables.md`, sección "Tema `arrullo`"): opción de página `estampado` (`rayas`, `vichy`, `vichy_arriba`, `lunares`, `ninguno`; el manifest puede traer `sectionPattern`), orilla `holan`, botón `lazo` (píldora con pespunte), esquinas `ramitas` (el tema ya no las usa), textura `acuarela`, doce efectos (globos, listones, moño que se ata, nubes, móvil, margaritas, burbujas, gansito, guirnalda, cigüeñas, juguetes y hilera de juguetes), dieciséis diseños de sección (portada `lazo`, música `movil`, fecha `globos`, regalos `cajas`, cierre `paseo`, entre otros), adornos compartidos y los componentes `RibbonBow`, `RibbonGarland`, `BabyPram`, `PartyGoose`, `FlyingStork` y `CribMobile`. Los dibujos toman el color de `primario`: la misma plantilla sirve para niña, niño o neutro.
- **Menos movimiento:** todo queda quieto y ya puesto; globos, burbujas y nubes no se pintan, el gansito queda parado y queda una sola cigüeña quieta.
- **Cambios que el usuario pidió a media ejecución (11-nov):** (1) unificar las secciones: mismo panel crema, mismo remate y mismos títulos, con las rayas solo al fondo; (2) usar la inspiración de la acuarela de verdad: guirnalda de moño con ramas y bayas, vichy que se desvanece y el ganso sentado con globos, que sube flotando al abrir la portada; (3) cigüeñas que aletean con su bultito; (4) más movimiento en todas las secciones; (5) más cosas de bebé: dibujos nuevos (biberón, sonaja, chupón, osito, zapatitos, cuna, patito y huellitas) y fotos de bebé en el evento de ejemplo.
- **Evento de ejemplo `baby-shower-emilia`:** Emilia (papás Sofía y Andrés), sábado 20-feb-2027, Querétaro, todo ficticio. Invitación regular (sin `demo`), con panel y clave que se generan al armar y no se versionan; 18 secciones, trivia y deseos para la bebé; "lluvia de pañales" como nota de la mesa de regalos; sin fuente de música (se pone en el gestor). Fotos de bebé sin rostros con licencia libre en `deploy/bodas-ejemplo/media-arrullo/` (créditos en `CREDITOS-arrullo.md`). Se arma con `deploy/bodas-ejemplo/armar.py` (README en `deploy/bodas-ejemplo/README.md`). Nuevo tipo de evento `baby_shower` en el select `tipo`.
- **Plantilla:** `deploy/plantillas/arrullo/invitacion.csv` (en `deploy/plantillas/README.md`; foto, galería y capas quedan ocultas hasta poner fotos).
- **Fallos conocidos, ajenos al tema:** dos pruebas de `DesignFormatTest` fallan desde el 11-nov porque usan la fecha fija `2026-11-10` ("La fecha límite no puede ser antes de hoy"); y el botón "Agregar al calendario" de la fecha `loteria` del tema `fiesta` sale sin estilo (enlace azul).
- **Pendiente:** decidir las preguntas 75 a 81 de `08-decisiones-pendientes.md` (nombre y tono, fotos, landing, música, Fly, unir a `main` y los dos fallos). Capturas finales y revisión contra las referencias, si no están hechas.

## 12-nov · Rendimiento del tema `arrullo` (baby shower de Emilia)

Rama `feature/rendimiento-arrullo`, unida a `main` y **publicada en Fly el 12-nov (release v44)**; sin push a GitHub. Motivo: la invitación de Emilia tardaba en pintarse, en algunos celulares no cargaba y en el gestor casi no se podía editar. **Regla del usuario: ningún efecto, movimiento ni diseño cambia; solo la ejecución.**

- **Causas medidas** (Chromium a 390 px, `web/scripts/rendimiento/medir.mjs`): 12 475 elementos, 1 119 grupos con filtro de acuarela y 1 079 animaciones corriendo con 16 de 18 secciones fuera de la pantalla. (1) La pausa de secciones lejanas (`.section.is-idle *` en `effects/effects.css`) perdía contra el atajo `animation:` de los componentes: nunca pausaba. (2) Los filtros (`feTurbulence` + `feDisplacementMap`) envolvían piezas que se mueven dentro de un `<svg>`: se recalculaban en cada cuadro, en el hilo principal. (3) Cada hoja de la guirnalda usaba la región de filtro del dibujo completo.
- **Etapa 1:** `animation-play-state: paused !important` en `.is-idle`; `SectionShell` monta `FabricAmbience` la primera vez que la sección se acerca (y lo deja montado); filtros de la guirnalda con región a la medida de cada hoja, racimo y margarita. Medido: lista en 3.5 s (antes 31.5 s), 3 584 elementos al cargar, ~114–162 animaciones corriendo.
- **Etapa 2a:** `RibbonGarland` en capas: cada pieza que se mueve es un `div` (la mueve el compositor) con su propio `<svg>`, y el filtro queda sobre dibujo quieto. Geometría reutilizable en `services/artLayerService.ts`. Regla nueva para figuras animadas: ver `01-analisis-codigo/efectos-reutilizables.md`, "Rendimiento de figuras animadas".
- **Comprobación:** `web/scripts/rendimiento/comparar.mjs` (reloj fijo, animaciones congeladas en tiempos fijos). Ruido propio de la prueba: 0.011 %. Etapa 1: Emilia 0.008 % y NAT 0 %. Etapa 2a: Emilia media ≤ 0.73/255 y > 32 en ≤ 0.057 % de los pixeles (el grano cae medio pixel corrido); a ojo, igual.
- **Etapas 2b y 2c:** `PartyGoose`, `FlyingStork`, `RibbonBow`, `BabyPram` y `CribMobile` con la misma receta (orígenes `fill-box` medidos con `getBBox()` del dibujo original; volteos con `scaleX(-1)` por fuera de lo que se mueve; el moño sentado y la cara del ganso partidos para que el filtro no envuelva las colas ni los párpados, con su región de antes). Comparación contra la base de antes de todo: media ≤ 0.86/255 y > 32 en ≤ 0.42 % (portada y cierre); a ojo, iguales.
- **Pendiente:** etapa 3 (animaciones internas de las variantes, si la medición en teléfono lo pide). Confirmar en un iPhone y un Android modesto, y preguntar en qué teléfonos no cargaba.

## 20-nov · Rendimiento del tema `arrullo`, segunda ronda (iPhone)

Plan: que el celular descanse sin cambiar nada a la vista. Rama `feature/rendimiento-arrullo-2`.

- **Medir:** `web/scripts/rendimiento/perfil.mjs <slug> [--cpu=4] [--exigir …]` (línea `RESUMEN`) y medidor en pantalla con `?medir=1` (`stallMeterService`, `PerfMeter.vue`; sin el parámetro no se descarga).
- **Etapa 1:** filtros con región por pieza (`RibbonGarland`, `FlyingStork`); listones, margaritas y estrellas animan un envoltorio HTML (nada se anima sobre un elemento SVG); la cuenta regresiva no corre lejos de la pantalla (`useSectionState`) y el avance de la canción solo se publica con el reproductor a la vista (`onlyTimeChanged`); `content-visibility: hidden` en el ambiente de secciones lejanas.
- **Etapa 2:** `ArtSprite` (`artSpriteService`, `useArtSprites`): cada pieza quieta se hornea una vez (SVG → canvas → blob) y las 18 guirnaldas comparten la imagen; si hornear falla, va en línea. Nodos a la medida de su pieza. `FabricAmbience` se monta en ratos libres (`idleQueueService`, `useIdleMount`); la portada espera las estampas (tope 5 s).
- **Etapa 3:** ganso, cigüeña, moño, carriola y móvil de cuna con estampas; puntos del caminito en `<span>`; loseta de acuarela horneada (`--texture-baked`); `translateZ(0)` en los dibujos de bebé de la tira (un SVG en `<img>` animado pedía un cuadro cada 16 ms) y `will-change` en el cubo de la cuenta regresiva.
- **Diseño:** el vichy de arriba de cada sección pasa a rayas (`rayas_arriba` / `stripes-top`, opción nueva de `estampado`; el tema `arrullo` la usa).
- **Números (Chromium, CPU ÷4):** bajar la página 86 → 26 s; atascado 36 → 7 s; lista 15.1 → 8.4 s; elementos 14 720 → 4 197; animaciones fuera del compositor 4 → 0. NAT idéntica pixel a pixel.
- **Pendiente:** la sombra de los moños de vestimenta (`DressCodeBows.vue`, `filter: drop-shadow`) mantiene 30-50 % del hilo principal en las secciones 10-12; quitarla u hornearla cambia algo a la vista (decisión del usuario). Etapa 4 (montar por tandas) no se hizo. Desplazamiento más lento: descartado (no se reemplaza el scroll nativo).

## 27-nov · Tema `seda` y XV de Annie

Diseño tomado de un video de referencia (sobre con listón, papel con orilla de barba sobre satén rosa, oro rosa), combinado con la estructura de Regina (mismo salón Centala y mismos hoteles de Pachuca). Plan en la sesión; detalle de piezas en `01-analisis-codigo/efectos-reutilizables.md`.

- **Piezas globales:** opción `tarjeta` (`deckle`: tarjeta con orilla de barba en los 4 lados), adorno `gypsophila.svg`, `RibbonBow` con `solid`, `WaxSeal` con `plain`, botón de envío de la confirmación configurable (`boton_enviar` → `send_button`; sin valor, «Enviar»).
- **Variantes nuevas:** portada `sobre-liston` (`HeroRibbonEnvelope`), bendición `vellum`, fecha `tarjeta-cuenta`, galería `mazo` (`deckService`), ubicación `bolsillo`, vestimenta `cintas`, foto `expandir`, mesa de regalos `joyero`, cierre `liston`, itinerario `hilo` y pieles `deckle` (confirmación, sin niños, cuenta regresiva, hospedaje, dedicatoria, lluvia de sobres; clima y playlist por `data-card`).
- **Tema `seda`** y plantilla `deploy/plantillas/seda`.
- **Annie** (`eventos/xv-annie/`, ignorado; `armar.py`): XV el 30-ene-2027 a las 4:30 pm en Centala; papás, padrinos, itinerario, dress code formal sin rosa, mesa en Liverpool, lluvia de sobres y sus fotos. Salón y hoteles comprobados idénticos a `xv-regina` en Fly.
- **Pendientes de Annie:** canción y playlist (ocultas), fecha límite real del RSVP (provisional 15-ene-2027).
- Suites: web 985/985; API 411 + 2 fallas ya conocidas de `DesignFormatTest` (pregunta 81).

## 27-nov (tarde) · Annie con la referencia de papelería y pliegos

- **Referencia de papelería** (sobre con forro toile y tarjeta troquelada): tarjeta `troquel` (`tarjeta`, doble capa), estampado `toile` (`toile-rosas.svg`, con velo `--toile-veil`), portada `sobre-forro` (`HeroLinedEnvelope`), `MonogramFlourish` (X a mano + V romana), color `sobre`, `pagina,,fondo,ninguna` y `pagina,,fondo_mosaico`.
- **Pliegos que se enciman** (`pliego,<id>,…` y `<sección>,,pliego,<id>` → `page.sheets` + `sheet_group`): pocas hojas de distinta forma y tono que agrupan secciones planas; `sheetService`, `PaperSheetGroup`, `effects/sheets.css`.
- **Annie:** lino en mosaico, malva, Cinzel y Great Vibes, portada `sobre-forro` y 6 pliegos. Pendiente del usuario: afinar cómo se integran las secciones dentro de los pliegos.
- Suites: web 1010/1010; API 418 + las 2 fallas conocidas de `DesignFormatTest`.

## 27-nov (noche) · Annie: peonías, hojas derechas, etiqueta y listón

- Marco `marco` (pliego o sección: `peonias` o imagen de la media; `effects/frames.css`), listón conductor `pagina,,hilo,liston` con `hilo,lacre|frente` por sección (`RibbonThread`, `ribbonPathService`), regalos `etiqueta` en seda (sustituye al joyero en Annie), portada `sobre-forro` rehecha (forro de peonías, listón y moño), hojas sin giro y centradas, botón de enviar `boton_enviar`.
- `perfil.mjs` abre la portada con `section:first-of-type` (el listón es el primer hijo). Annie: 0 animaciones fuera del compositor, 696 elementos, 3 % ocupado en reposo.
- Suites: web 1026/1026; API 421 + las 2 fallas conocidas de `DesignFormatTest`.


## 27-nov (noche, 2) · Annie: sobre como la referencia, sin listones y todo derecho

El usuario no quiere listones (ni el conductor ni el del sobre), nada inclinado, las peonías una sola vez y completas (no de contorno), un estilo elegante y clásico con detalles reales y sin las flores blancas.
- Opciones globales nuevas (opt-in, config idéntica sin ellas): `pagina,,derecho` (`--tilt-scale`), `pagina,,ramita` (`--sprig-image`), `fondo_ajuste,completa`, `alto,pantalla`, `imagen_lacre` en la bendición.
- Portada `sobre-forro` rehecha como su foto de referencia: sobre apaisado de papel de algodón (`papel-algodon.webp`, textura propia con generador), dobleces con brillo y sombra, lacre en foto y sin cinta ni moño.
- Annie: sin hilo ni marcos, divisores lisos, fondo crema liso, sobre `#EBCED3` con el lacre recortado de la foto del cliente (también en la bendición), cierre `clasica` con su fondo de peonías a pantalla completa (recomprimido 208 → 110 KB).
- Después pidió más vida (el itinerario se veía simple y chico): itinerario `sello` con dibujos finos, línea que se entinta, el mismo lacre en foto y horas/actividades al 125/130 %; capa con una foto grande de Annie entre hospedaje y regalos; papel de algodón crema de fondo (`papel-crema.webp`, 10 KB, en la media de Annie). Arreglos: los segundos de la cuenta regresiva y el final de los pliegos ya no se cortan.


## 28-nov · Annie: secciones independientes pero relacionadas (como Nueva York) y vida sutil

El usuario pidió:
- quitar la cuenta de la tarjeta de fecha;
- dibujos de itinerario con sentido para unos XV;
- más animación y vida, con pétalos en toda la invitación de manera controlada y sutil;
- usar las flores del fondo de peonías en otros lugares;
- íconos de vestimenta en el dress code;
- secciones más independientes pero relacionadas, como en Nueva York;
- un logo más delicado y simple.

Opciones globales nuevas. Son opt-in: sin ellas, la config de los otros 13 eventos sale idéntica (comprobado con `cmp`).
- `pagina,,petalos`.
- `<sección>,,adorno_arriba`.
- `fecha,,cuenta,NO`.
- `vestimenta,,iconos`.
- `imagen_lacre` en confirmación e `imagen_estampilla` en dedicatoria.

Código:
- Cinco dibujos de XV en `engravedIconService`.
- Monograma fino en `MonogramFlourish`.
- La postal con tinta por variables, con la paleta de `seda` en su tema.
- Con `derecho`, los colgantes quedan quietos y el cordón ya no se mece.

Detalle en `efectos-reutilizables.md`, «Vida sutil y secciones relacionadas».

Annie (`eventos/xv-annie/armar.py`, ignorado):
- **Estructura:**
  - sin pliegos;
  - franjas que se alternan entre crema y rosa con orilla de hoja rasgada;
  - un ramo de peonías del fondo del cliente (`peonias-tira.webp`, 875×210, 29 KB) sobre la división de bendición, itinerario y confirmación;
  - estampilla de peonía en la postal.
- **Un objeto por sección**, tomando diseños de Nueva York en su paleta:
  - cordón en «sin niños»;
  - tablero en la cuenta regresiva;
  - colgantes en el hospedaje;
  - sobre en la lluvia de sobres;
  - tarjeta de respuesta con su lacre en la confirmación;
  - postal ciruela y rosa en la dedicatoria.
- **Itinerario:** tiara, plato, vestido y bola disco.
- **Movimiento:**
  - entradas que alternan `aparecer_zoom` y `aparecer_deslizar`;
  - `caligrafia` en los títulos en script;
  - `pan_de_oro` en el XV;
  - títulos en Great Vibes en vestimenta, clima y regalos. En el itinerario y la confirmación no, porque esos títulos van en mayúsculas.

Verificado:
- **Auditoría:** solo giran los 8 pétalos, sin ramitas ni listones.
- **`perfil.mjs xv-annie --cpu=4`:**
  - 0 animaciones fuera del compositor;
  - 0 filtros;
  - 635 elementos;
  - 5 % de trabajo;
  - 1.3 MB de capas.
- **Ximena:** su postal conserva los mismos colores calculados.
- **NAT, `boda-isabella-mateo` y `baby-shower-emilia`:** sin cambios de diseño. Las diferencias son de fecha: el 28-nov el clima de NAT ya muestra el pronóstico real. Lo demás son figuras animadas y estampas que se hornean al llegar.

En `main` (commit `49c498f`) y en Fly, release v53. La máquina corre la imagen nueva. Annie se subió con `subir-evento.sh --forzar`, sin borrador en el servidor y con respaldo. Las 12 configuraciones públicas que no son de Annie quedaron idénticas byte por byte antes y después, NAT incluida. La de Annie es igual a la local, salvo el dominio de la media.

### 28-nov · Annie: XV en Safari, música y dependencias (release v54)

- `SaveTheDateCard`: el «XV» va primero y «Te espero el» debajo. Safari no pintaba el degradado recortado a las letras con el brillo de `pan_de_oro` animado adentro; ahora el degradado va en `.fxt__base` (nuevo `span` del texto en `FxText`, efecto `gold-leaf`). Verificado con WebKit (Playwright, iPhone 13).
- Annie: `musica` visible con variante `lacre`, `musica_fuente=archivo`; la sección aparece cuando el usuario suba el MP3 en el gestor de producción.
- Dependabot: vitest 4.1, vite 6.4.5, happy-dom 21.0.4, `overrides` de minimatch 11 y glob 14, Laravel 13.44.1. `npm audit`: 0. El lockfile se regenera con `npx npm@11` (npm 10 truena con `edgesOut`); `npm ci` con npm 10 sí lo instala. Laravel nuevo aún no está en Fly (va en el siguiente deploy).

## 28-nov · Varios avisos al abrir la invitación, con plantillas

- El aviso único de la fecha límite ahora es una lista: quien administra pone en el gestor cuántos caben (`avisos_max`, 0 a 5) y cada cliente los arma en la pestaña «Avisos» de su panel con las plantillas recordatorio de confirmación, dresscode, ubicación y personalizable (`PUT /admin/events/{slug}/notices`; catálogo y reglas en `Services/Invitations/Notices.php`).
- Solo salen en el enlace personal (`/i/`). `InvitationNotices.vue`: una hoja por aviso, puntos debajo (lleno el actual), «Siguiente» y «OK»; Escape no lo cierra. Los avisos vistos se recuerdan por dispositivo (confirmación: una vez por día que falta; los demás, hasta que cambie el texto).
- Cada plantilla trae su dibujo de línea negra (`noticeService` + `engravedIconService`; nuevos `pin` y `calendario`); la personalizable va sin dibujo.
- Compatibilidad: `aviso_fecha_limite=SI` se lee como un aviso de confirmación; sin avisos activos la invitación sale idéntica.
- Probado en Chromium a 390 px sobre un evento temporal (`eventos/zz-avisos`, ignorado por git).

En `main` y en Fly, release v55 (incluye Laravel 13.44.1, pendiente desde la v54). Las configuraciones públicas de NAT, Alexa & Carlos, Annie, Emilia y Ximena quedaron idénticas byte por byte antes y después. Falta que el usuario active el aviso de dresscode de NAT desde su panel.

### 28-nov · Imagen para WhatsApp de papelería (Annie)

Pedido del usuario: el documento que se manda (la imagen y el PDF del panel) se veía muy feo. Lo quería como la tarjeta de confirmación de la invitación, con el QR disimulado lo más posible.

- **Diseño nuevo `papeleria`** (`tarjeta_diseno`; el tema `seda` lo trae por defecto con `shareCard`):
  - la tarjeta de algodón con muesca, filete y el lacre dorado de Annie (`tarjeta_sello`), sobre las peonías del cierre (`tarjeta_fondo`);
  - adentro: «MIS XV», «Annie» en caligrafía con foil oro rosa, para quién y sus pases, «Te espero», la fecha, el salón y la ciudad;
  - el QR como medallón de puntos en oro rosa, con ojos de anillo y borde de perlas.
- **Lectura del QR** (jsQR, como la recepción; 20 a 30 tokens al azar):
  - Con los puntos separados fallaba uno de cada tres tokens al verlo grande. Con puntos de medio módulo, corrección L y 170 px se lee 20 de 20 hasta a 0.30 de escala; el de siempre, 0 de 20.
  - Con un reflejo fuerte encima, los dos leen mal. Por eso el centro del foil quedó a medio tono.
- **Lo demás:**
  - NAT y Alexa & Carlos (diseños de siempre) salen idénticas pixel por pixel.
  - Probado en WebKit (iPhone) desde el panel.
  - La vista previa del gestor carga las versalitas.
- **API:** `PanelService` manda `card.design` solo si es un diseño que existe; `tarjeta_diseno` está en el catálogo, en «Compartir».
- **Annie:** `tarjeta_diseno`, `tarjeta_fondo=peonias.webp` y `tarjeta_sello=sello.webp` en su `armar.py`.

En `main`, GitHub y Fly, release v56 (commit 9a34953). Las 13 configuraciones públicas, NAT incluida, quedaron idénticas byte por byte antes y después.

Después, para Annie en producción:
- Se bajó su `invitacion.csv` publicada, que ya traía la canción, `capa` sin oscurecer y el subtítulo «Confirma tu asistencia».
- Se le agregaron solo las tres filas de la tarjeta: `tarjeta_diseno`, `tarjeta_fondo=peonias.webp` y `tarjeta_sello=sello.webp`.
- Se subió con `subir-evento.sh --forzar`, con respaldo. Su configuración pública quedó idéntica.

Se probó que WebKit dibuje y exporte la textura del papel tal como queda en producción: Vite la mete al código como `data:`, y Safari la acepta. El `armar.py` local quedó igual a producción.

Ojo: la carpeta `borrador/` del servidor puede quedar con solo `.invitacion.csv.lock` después de publicar. Eso no es un borrador; el borrador es `borrador/invitacion.csv`.


### 28-nov · Annie: misa, accesorio vaquero y sí habrá niños

- La ubicación `bolsillo` acepta varios lugares: en la misma tarjeta, cada uno con su rótulo y hora (`etiqueta · hora`), su foto si la tiene, su nombre, dirección y «Cómo llegar», separados por un filete. Con un solo lugar se ve igual que antes. Sirve en cualquier tema.
- Annie (producción y `armar.py`): misa a las 3:00 pm en la Parroquia de la Resurrección (Col. ISSSTE) como primer lugar y primer momento del programa (dibujo de iglesia); la ubicación se titula «Te espero en»; en el dress code, que si pueden traigan un accesorio vaquero; `sin_ninos` oculta. La `invitacion.csv` se tomó del servidor y solo cambiaron esas filas.
- Después, a pedido: en `bolsillo` con varios lugares, el que no trae foto lleva en su marco un dibujo de línea grande (`placeDrawing`: la parroquia de dos campanarios para lo religioso; si no, el de su ícono). Vestimenta con **accesorio especial** (`accesorio_titulo`, `accesorio_texto`, `accesorio_dibujos`, hasta 4: sombrero, bota, paliacate, herradura y los de XV): recuadro con pespunte y dibujos que entran escalonados (`components/ui/DressAccessory.vue`, hoy en `cintas`; sirve en cualquier diseño). Annie: «Toque vaquero» con sombrero, bota, paliacate y herradura, y el texto del dress code vuelve a ser el original.
- `fecha,,hora,NO` quita la hora junto al año en `tarjeta-cuenta` (`show_time: false`); Annie la usa porque la misa (3:00 pm) y la recepción (4:30 pm) van a horas distintas. Antes de subir se tomó la `invitacion.csv` del servidor, que ya traía la canción nueva elegida en el gestor (`vals-mp3-v6-c3ea.mp3`, también en `armar.py`).

### 29-nov · Tema `vino` y XV de Betzabe

- Tema nuevo «vino» a partir de una referencia de papelería (borgoña, marfil y oro): diseño propio en cada sección, tarjeta `perforado`, estrellas que caen y piezas fotorrealistas (sobres, lacres, tiara, estuche de regalo, clip, estrellas, papel grabado y saxofón). Pedido del usuario: sin alusiones a la luna y elementos realistas.
- Después, a pedido («no uses rosas tampoco ni moños y agrega más efectos»): fuera la rosa y el moño (bendición `corona`, regalos `estuche`, joya sobre terciopelo en vestimenta, estrellas en la foto, tiara en itinerario y cierre) y ocho efectos nuevos globales (estrellas fugaces, estallido, destello en metales, lacres que se estampan, tiara que desciende, entradas alternas, polaroids que caen y chispas en el programa), repartidos por el manifest junto con caligrafía, pan de oro, polvo de luz, destellos, luces y acercamiento (el foco de escenario se descartó: en una sección sin panel deja un corte recto).
- `eventos/xv-betzabe` (ignorado; `armar.py` ahí): base de Annie (Salón Centala y mismos hoteles), programa 7:00 recepción, 8:00 cena, 10:00 vals, 11:00 fiesta; sus fotos en portada, foto, galería, capa y despedida. `publicado,NO`.
- Faltan: fecha real (hoy 15-may-2027 provisional), fecha límite del RSVP (1-may provisional), misa, canción, mesa de regalos y colores reservados del dress code.
- 30-nov: foto de portada nueva (de cuerpo entero frente a la puerta); código en `main` y en Fly (release v60), las 17 configuraciones públicas idénticas antes y después. `xv-betzabe` subida a producción **oculta** (`publicado,NO`) y sin enlaces; desde ahora se edita en el gestor de producción. Sin push a GitHub.
- 30-nov (segunda ronda; en Fly, release v61): portada con **cubierta** (`imagen_cubierta`: el sobre en manos que mandó la clienta, con el lacre de la inicial) y `foto_completa` (la foto del inicio entera, sin recorte); rótulo «Mis XV» en lugar de «Invitación»; fecha 23-ene-2027 y RSVP 9-ene (provisional); despedida sin título. La canción subida en producción suena en Chromium y WebKit. Corregido el brillo `pan_de_oro`, que podía partir la última palabra en otro renglón.
- Publicación v61: las 18 configuraciones públicas idénticas tras el código; en `xv-betzabe` se cambiaron en producción solo siete filas de su `invitacion.csv` (subtítulo, fecha, RSVP, título e imagen de portada, cubierta y título del cierre), con respaldo en `respaldos/`, y se subió la imagen de la cubierta. Probada en WebKit: la canción suena al tocar.
- 30-nov (tercera ronda, en `main`, sin publicar): con cubierta, las barras del navegador toman el color de las orillas de la portada (`--color-cover-edge`, `useBrowserTint`); Safari no permite ocultarlas desde la página. La foto «cortada» de la galería en producción era un desplazamiento guardado en el modo Acomodar (`galeria,lienzo-1`, `imagen:3`), no un error de diseño.
- 30-nov: a pedido del usuario se quitó en producción el desplazamiento de la segunda foto de la galería (solo las tres filas `galeria,lienzo-1`, con respaldo); el resto de la configuración quedó idéntica.

### 30-nov · XV de ejemplo en `seda` (`xv-valentina`, clon de Annie)

- Invitación regular de ejemplo (con panel y clave, guarda respuestas) con el diseño de los XV de Annie y datos ficticios: Valentina, sábado 13-mar-2027, Puebla (misa en la Parroquia de San José y recepción en la Hacienda Los Arcos, ficticia). Bloque `SEDA` en `deploy/bodas-ejemplo/armar.py`; fotos en `media-seda/`, créditos en `CREDITOS-seda.md`.
- Fotos: en Wikimedia Commons no hay quinceañeras CC0 (solo CC BY, y de calle), así que las cuatro de la festejada son de Pexels (licencia libre, sin atribución obligatoria). Los hoteles son los CC0 de las bodas (el vestíbulo también es la foto de la recepción; el tercer hotel va sin foto).
- Lo del cliente de Annie no se reutiliza: las peonías (`peonias`, `peonias-tira`, `peonia`) se renderizaron del marco propio del tema `peonias-marco.svg` y el lacre es `lacre-oro-liso.webp`; `papel-crema.webp` es nuestra textura.
- Sin canción: el usuario sube el MP3 en el gestor de producción. Validada (18 secciones) y revisada con capturas.
- En producción desde el 30-nov (slug nuevo): `deploy/subir-evento.sh xv-valentina --forzar` y, una sola vez, sus `ajustes.csv` e `invitaciones.csv`. Sin `fly deploy`: no hubo cambios de código.

### 30-nov · XV de ejemplo en `vino` (`xv-bianca`, clon de Betzabe)

- Invitación regular de ejemplo con el diseño de los XV de Betzabe (tomado de su `invitacion.csv` de producción, igual a la local) y datos ficticios: Bianca Morales, sábado 17-abr-2027, Querétaro (Salón Los Virreyes, ficticio). Bloque `VINO` en `deploy/bodas-ejemplo/armar.py`; fotos en `media-vino/`, créditos en `CREDITOS-vino.md`.
- Fotos de la festejada: una sola sesión de Pexels (vestido rojo, como Betzabe); cinco cuadros de cuatro fotos (la de la orilla va ancha en la galería y alta en el cierre). Hoteles CC0 de las bodas (el vestíbulo también es la foto del salón; el tercer hotel va sin foto).
- Se reutilizan el lacre con la «B» (`lacre.py lacre-b`, por eso el nombre empieza con B) y el fondo borgoña de la tarjeta, ambos nuestros. No se usa el sobre en manos de la portada (`imagen_cubierta`, era de la clienta): abre con el sobre del tema. Sin canción.
- En producción desde el 30-nov (slug nuevo): `deploy/subir-evento.sh xv-bianca --forzar` y, una sola vez, sus `ajustes.csv` e `invitaciones.csv`. Sin `fly deploy`.

### 2-dic · Tema `rodeo` y cumpleaños 3 de Madison (`cumple-madison`)

- Tema nuevo `rodeo` («Rodeo rosa»: vichy rosa, papel crema, cuero y oro; botones `cuero`, nueva opción de `pagina,,botones`; orilla de festón). Dibujos nuevos y globales en `themes/_shared/assets`: `sombrero-rosa`, `bota-vaquera`, `herradura-rosa`, `lazo-rosa`, `estrella-sheriff`. Sin vaquitas.
- Siete diseños de sección nuevos, reutilizables en cualquier tema: portada `sobre-vaquero` (sobre rosa con la foto y un sombrero; abre con toque), música `herradura`, ubicación `letrero`, itinerario `reata`, vestimenta `botas`, galería `cartel` y cuenta regresiva `banderines`. En el tema, la fecha usa `calendario` (su sobre se tiñe de rosa desde `rodeo/theme.css`). Registrados en `sectionVariants.ts` y en `Catalog.php`; prueba `themes/__tests__/rodeo.spec.ts`.
- Primera versión sin efectos propios; el mismo día, a pedido («más efectos, mejora el diseño»):
  - Efectos globales nuevos (`Catalog::EFFECTS`, `FabricAmbience`, `effects/rodeo.css`): `banderitas` (`pennants`, guirnalda de banderines arriba), `caballito` (`rocking-horse`, caballito mecedor en la esquina; dibujo nuevo `caballito-mecedor.svg`), `iconos_rodeo` y `franja_rodeo` (los acomodos de `juguetes` y `franja_bebe` con dibujos de rodeo: `babyIcons`/`babyShelf` aceptan la lista de dibujos).
  - Filete `pespunte` (`stitch`): costura de guiones por dentro de cada panel.
  - En el tema: sombreros, moños, estrellas y herraduras que caen por toda la invitación (`petals: 'stars'` + `fallingStars`), globos, listones, notas y destellos repartidos por sección.
  - Portada: moño que sella el sobre, estrellitas que titilan, el sobre se sacude cada tanto, estallido de estrellas, moños y sombreros al abrir (`estallido_estrellas`), sombrero que cae, destellos junto al nombre y caballito mecedor. Itinerario: moño en cada herradura, que se mecen, y estrella de sheriff arriba de la reata. Cuenta regresiva: banderines en la paleta (rosa, vichy), con moñito y números que saltan al cambiar.
- Evento `eventos/cumple-madison` (ignorado: fotos reales de una menor; `armar.py` ahí): Madison, viernes 25-dic-2026 13:00, Salón Franco, Ixmiquilpan; sin confirmación (`rsvp_modo off`), solo `/e/cumple-madison`. Itinerario 1:00 ceremonia, 2:00 comida, 4:00 show de payaso.
- Pendientes: canción (MP3 en el gestor) y dirección exacta del salón (hoy solo «Ixmiquilpan, Hidalgo»).

### 3-dic · Cumple 3 de Carlota (`cumple-carlota`) y plantilla `rodeo`

- Invitación de ejemplo, igual al cumple de Madison (con lo que se le ajustó del 2 al 3 de dic: marfil con franjas de vichy, sobre de cuero, placa con el nombre arriba, reata que reacciona al scroll), con datos ficticios: Carlota, sábado 20-mar-2027 13:00, Rancho Las Margaritas, Tequisquiapan. Lleva 8 secciones y va sin confirmación (`rsvp_modo off`): no tiene enlaces personales y se comparte solo `/e/cumple-carlota`.
- La arma `deploy/bodas-ejemplo/armar.py` (`RODEO`, `install` con la lista de invitados vacía). Fotos en `media-rodeo/` (créditos en `CREDITOS-rodeo.md`): una sola niña de Pexels (Daniel Duarte, sombrero rosa), recortada en cuadro para el sobre cerrado y completa al abrirlo; la galería lleva botas, pastel rosa y un pony, sin rostros. Ese mismo día se cambió la primera versión, que tenía dos niñas en el sobre. Va sin canción.
- Plantilla `deploy/plantillas/rodeo`: el mismo diseño con textos de ejemplo, sin fotos (la galería queda oculta hasta que se pongan fotos).
- `sobre-vaquero`: sin foto, el aro de reata del sobre cerrado ya no sale vacío.
- No se ha subido a Fly. Para subirla: `deploy/subir-evento.sh cumple-carlota --forzar` (es un slug nuevo) y `deploy/plantillas/subir.sh rodeo`.

## XV de Betzabe: misa y fotos (3-dic)
- Se agregó la misa (Iglesia Preciosa Sangre de Cristo, 17:00, con mapa) como primera ubicación y primer momento del programa (icono `church`); `evento,inicia` pasa a las 17:00 y la recepción sigue a las 19:00.
- Se quitaron las fotos del vestido largo: galería de 4 (umbral, fachada, banca, umbral ancho), portada con `betzabe-fachada.webp` y capa con `betzabe-umbral-ancho.webp`.
- En producción solo se subió `invitacion.csv` (editando únicamente esas filas del CSV del servidor; respaldo en `respaldos/invitacion-subida-20261203-185711.csv`). La invitación sigue con `publicado,NO` en Fly (el usuario la ocultó el 2-dic).

## Boda en Centala: tema `buganvilia` (3-dic)
- Tema `buganvilia` (`web/src/themes/buganvilia/`): la papelería de `lacre` en arena, beige y marfil, filetes en oro antiguo, banda de la cuenta regresiva, sobre y lacre en azul marino y fiusha solo en detalles (`--color-borgona` fiusha profundo; en la banda marino pasa a oro). Reusa los diseños de `lacre`; no es un diseño nuevo.
- Buganvilias renderizadas con Blender (`web/scripts/render-buganvilia/`, ver su README): `buganvilia-esquina|guirnalda|ramita|bractea|arco.webp` en `_shared/assets`. Opción global nueva `pagina,,esquinas` = `buganvilias` (`CornerStyle` `bougainvillea`, `Catalog::CORNERS`, `effects/options.css`). La guirnalda va como `adorno_arriba` (hay que copiarla a la media del evento).
- Evento `boda-centala` (ignorado; `eventos/boda-centala/armar.py`, partiendo de `LACRE`): «Novia & Novio», Salón Centala (Pachuca), hoteles y fotos reales de Centala; fecha 20-nov-2027 y RSVP 20-oct-2027 **provisionales**. Sin historia, trivia, bendición ni canción. Sin deploy a Fly.
- Pruebas: web 1192 OK, lint y build OK. En la API fallan 2 de `DesignFormatTest` por fechas fijas de 2026-11-10 que ya pasaron (no son de este cambio).

## Cumple 5 de Violeta: tema `alberca` (7-dic)
- Tema `alberca` («Pool party rosa») con diseño propio en cada sección, cuatro efectos, botón `inflable` e imagen para WhatsApp `alberca` (ver `efectos-reutilizables.md`). La referencia que mandaron tiene derechos: se tomó el estilo, los dibujos son propios y no usan la marca Barbie.
- Evento `cumple-violeta` (ignorado; `eventos/cumple-violeta/armar.py`): sábado 19-dic-2026, 11:30–17:30, con panel y confirmación, dos avisos al abrir (el mensaje de la mamá no cabe en uno de 160) y el mensaje completo en una sección. Sin itinerario. Plantilla `deploy/plantillas/alberca`.
- En `main` y en Fly (el evento se subió completo por ser un slug nuevo, sin enlaces de prueba). Faltan lugar, fecha límite real y canción (preguntas 90–93).

## Sobre y detalles de playa del tema `alberca` (7-dic; en Fly, release v72)

Portada `sobre-alberca` (7-dic): sobre apaisado con la fiesta impresa en la solapa, sello de lacre con la inicial y la foto asomando, sobre mármol; al abrir entra `flotador` con detalles de playa. Efectos nuevos `calcomanias_playa` (`beach-stickers`), `sol_playa` (`beach-sun`) y `convertible`; diez dibujos propios en `_shared/assets` (sin marcas).

Reestructura «pool party & spa» (7-dic): pantalla del sobre con título arriba, foto recortada hacia la festejada y adornos repartidos con aire; capas que siguen al dedo (`usePointerLayers` + `parallaxService`); portada abierta con fotos en capas que se cambian al tocar; galería `capas-globos` (abanico con `deckService`, puntos y arrastre); frase `spa` (letrero que cuelga, `headlineService` separa el arranque); cinco calcomanías de spa en `beach-stickers`; más aire en el tema (`--section-padding-block: var(--space-5)`).


Corrección del sobre (7-dic, a pedido del usuario): título de la portada más chico; la foto del sobre va redonda en un aro de flotador, medio encimada abajo a la derecha (como `sobre-vaquero`) y los lentes abajo a la izquierda; el sobre va en capas (interior `.pe__back`, foto de adentro, bolsillo `.pe__body`, solapa, sello) y al abrir la foto vuela a la boca del sobre y se guarda en él (2.75 s). `flotador` con `beach` vuelve a una sola foto (la de la portada). En Violeta, las fotos en capas son la sección `capa` (tres fotos, después de vestimenta).

Un solo fondo en `alberca` (7-dic): la portada (sobre y abierta) llega a las orillas de la pantalla (sin el espacio de la página ni ancho máximo) y en escritorio las franjas van a todo lo ancho (`theme.css`); el contenido sigue centrado.

## 15-dic · Cumple 6 de Renata (`cumple-renata`), copia de ejemplo de Violeta (tema `alberca`)
- Invitación de ejemplo con el mismo diseño del cumple de Violeta y datos ficticios: Renata, sábado 17-abr-2027 12:00, Jardín Las Palmas, Cuernavaca; RSVP con límite 3-abr-2027, dos enlaces (Familia Torres Vega, 3 pases; Sofía Herrera, 2) y dos avisos al abrir. 12 secciones, regular (panel y clave, se arman al instalar y no se versionan).
- Se arma con `deploy/bodas-ejemplo/armar.py` (`ALBERCA`; `install` ahora acepta `extra_settings` con `setdefault`, para los avisos sin pisar lo del panel). Fotos de Wikimedia Commons en `media-alberca/` (créditos en `CREDITOS-alberca.md`): niño chapoteando en un flotador de flamenco con la cara cortada (portada, foto redonda del sobre y galería), lentes rosas, flotadores de playa y pastel rosa. No se encontró una niña de Pexels descargable (Pexels bloquea las descargas automáticas), así que no hay rostros.
- Sin canción: el MP3 se sube en el gestor. La plantilla `deploy/plantillas/alberca` no cambió.

## 21-dic · Boda en Centala: `boda-centala` pasa a `boda-jose-maria`
- `eventos/boda-jose-maria` (ignorado): fecha real, hora provisional (5:00 pm) y RSVP provisional (25-ene), sus fotos en portada, capa (recorte vertical, sin texto para no tapar las caras) y galería. Se quitaron las fotos de ejemplo de la vestimenta y el marfil de la paleta.
- `sobre-lacre` admite foto en la tarjeta (`portada,,imagen` + `foto_tarjeta,SI`); sin esas filas no cambia.
- `buganvilia`: más aire arriba en las secciones con guirnalda (tapaba el acento de «Dónde»).
- `deploy/bodas-ejemplo/armar.py`: `install` acepta `media=None` y `credits=None`.
- Sin sección de álbum. En producción desde el 21-dic, release v76; las 25 configuraciones públicas salieron idénticas antes y después (slug nuevo: se subió completo, sin enlaces de prueba y sin las fotos que no se usan).

## 21-dic · Cambios del cliente a la boda en Centala (en Fly, release v77)
- El azul del tema `buganvilia` pasa de marino a pizarra (`#6a7b8d`, el de la muestra que mandaron): sobre, lacre y banda de la cuenta regresiva; los títulos usan un paso más hondo para que se lean.
- Textos: «para renovar nuestro sí frente a ustedes», «un abrigo no sobra», fuera lo del tacón de aguja, los niños son bienvenidos.
- Vestimenta: campo nuevo `paleta_titulo` (encabezado de los colores, variante `editorial`), aquí «Colores vivos / alegres», con muestras fucsia, naranja, amarillo y verde.
- Sección `bendicion` después de la portada con «Una historia, una vida, un amor…».
- La rama de la esquina ya no tapa los títulos de la frase, la vestimenta y el hospedaje.
- Publicado: `fly deploy` y solo su `invitacion.csv` (respaldo en `respaldos/` del servidor). Las otras 25 configuraciones salieron idénticas antes y después.

## 21-dic · Las fotos de la capa ya no se oscurecen (en Fly, release v78)
- El interruptor «Quitar el oscurecido» del gestor pasa a «Oscurecer las fotos», apagado de fábrica (`oscurecer`). `sin_oscurecer` se ignora sin avisar.
- Cambia en las capas que no lo tenían: la boda en Centala, `boda-isabella-mateo` (y `-encaje`), `xv-valeria` y `xv-ximena`. NAT no tiene capa.

## 21-dic · Boda en Centala: música y guirnalda sin rama de esquina (en Fly, release v79)
- Sección `musica` (`musica_fuente=archivo`) sin MP3: lo sube el usuario en el gestor de producción (`musica_audio`); mientras, los botones quedan desactivados.
- Los paneles con guirnalda (`adorno_arriba`) ya no llevan la rama de la esquina: se encimaban.
- En el servidor solo se agregaron esas filas a su `invitacion.csv` (respaldo en `respaldos/`). Lo que se ocultó en local (las preguntas frecuentes) no se subió.


## 21-dic · Tema `miami` y XV de Vane (en `main`, GitHub y Fly release v82; el evento `xv-vane` en Fly desde el mismo día; el usuario lo publicó desde el gestor a las 03:46 UTC del 22-dic)
- **Pedido:** una invitación «basada completamente en la de Annie» con enfoque de fiesta rosa elegante, tendencias de Miami (referencia: invitación de TikTok con bola de espejos rosa, copas de champaña, la fecha apilada en serif y «Faltan» sobre un arco). Alcance elegido por el usuario: Annie + toque Miami (mismas secciones y orden; diseño nuevo solo en fecha, cuenta regresiva y cierre).
- **Tema `miami`** («Miami rosa»; `themes/miami/`): copia de `seda` (tarjetas de barba, mismos diseños de sección, portada `sobre-forro`) con perla, frambuesa, plata y champaña; Cormorant Garamond, Pinyon Script y Jost; franjas fundidas con orilla de ola y confeti metálico. Efectos repartidos: `escarcha` (`glitter`), `luces_disco` (`disco-lights`) y las palmeras de alberca (`palm-trees`) en la ubicación.
- **Tres diseños nuevos, globales:** fecha `bola-espejos` (`SaveTheDateDisco.vue`; copas, frase, bola que gira y DD / MM / AA en serif), cuenta regresiva `arco` (`CountdownArc.vue`) y cierre `neon` (`ClosingNeon.vue`; bola colgante y título en tubo de neón). Más `ChampagneToast.vue` y `numericDateParts` (`dateFormatService`).
- **Homenaje en la bendición:** campo `memoria,SI` por grupo (`Catalog`, `InvitationConfigBuilder::family()` y `BlessingVellum.vue`): estrella, rol en versalitas y nombres en cursiva. Sin el campo, la config no cambia: NAT, Annie y Alexa & Carlos salieron idénticas byte a byte antes y después.
- **Piezas** (`web/scripts/render-miami/`, NumPy y Pillow; ver su README): bola de espejos rosa (quieta, tira de giro de 8 cuadros y guirnalda), forro del sobre en máscara de espejitos y papel perla; 8 a 42 KB cada una.
- **`eventos/xv-vane`** (ignorado; `armar.py` ahí, lee salón y hoteles de `eventos/xv-annie/invitacion.csv`): XV de Vane, sábado 6-feb-2027, todo en Centala (19:00 recepción, 19:15 ceremonia, 20:00 entrada oficial, 20:05 banquete), dress code formal sin rosa, 15 secciones visibles y 8 fotos de su sesión (webp de 1600 px, sin EXIF). Mamá y padrastro juntos, su papá en homenaje («que me cuida desde el cielo»), padrinos. Local con `publicado,NO` (se pone `SI` solo para verla). Sin música, mesa de regalos, lluvia de sobres ni playlist hasta tener los datos.
- **Desviaciones del plan:** la bola se trazó con NumPy (no Blender); no se creó la esquina `palmas` (con `difuminar` no hay paneles: se reusó el efecto `palmeras`) ni el efecto `brillantina` (se reusó `escarcha`; el id `glitter` ya existía).
- **Aviso:** `eventos/xv-annie/armar.py` no corre: en su línea 200 la coma quedó dentro del comentario (`# sí habrá niños,`). No se tocó; el `invitacion.csv` de Annie sí es el vigente.
- **Ajuste a pedido (21-dic):** la portada de Vane muestra su foto en la tarjeta que sale del sobre (`portada,,foto_tarjeta,SI`; la cubierta a pantalla completa `imagen_cubierta` queda como alternativa, pero su velo es casi negro: `--color-cover-edge`) y su cierre pasa a la variante nueva `retrato` (`ClosingPortrait.vue`, global): foto entera sin bola, velo rosa ni neón, con el título debajo. El tema `miami` la usa por defecto en el cierre (sin `disco-lights` ni `glitter`); `neon` sigue disponible.
- **Segundo ajuste a pedido (21-dic): foto de portada grande.** La portada de Vane usa su foto v13 como foco: `portada,,foto_completa,SI` además de `foto_tarjeta,SI` (la tarjeta sale del sobre con la foto entera y crece hasta ocupar todo el ancho, fundida con el papel perla) y las letras de la portada en `primario_fuerte` (`titulo_`, `subtitulo_`, `nombre_`, `fecha_` y `lugar_color`), porque sus colores por defecto son claros, para páginas oscuras, y sobre el papel perla no se leen. Código: en `HeroLinedEnvelope.vue` la ciudad sigue el color del bloque `lugar` si no tiene uno propio (`--t-place-color`). La foto de antes (v4) pasó a la galería. En producción (release v82): se intercambiaron `vane-portada.webp` y `vane-galeria-1.webp` y se agregaron 6 filas a su `invitacion.csv` (respaldo `respaldos/invitacion-subida-20261222-042543.csv`), sin `--forzar` y sin tocar nada del gestor. Las fotos de `/media` llevan `Cache-Control` de 7 días: quien ya había abierto la página puede ver la foto vieja hasta recargar con Cmd+Shift+R.
- Preguntas 94–99 de `08-decisiones-pendientes.md`. Producción: el código está en Fly (release v82) y el evento `xv-vane` también. El ajuste de arriba se aplicó en el servidor editando solo dos filas de su `invitacion.csv` (respaldo en `respaldos/invitacion-subida-20261222-040315.csv`), no con `--forzar`: el usuario ya había publicado desde el gestor (música visible) y `--forzar` lo habría pisado. Quien tenga el gestor abierto desde antes debe recargar (Cmd+Shift+R) o publicará el diseño viejo.

### 23-dic · Tema `cabina` y save the date de Yoselin & Javier (rama `feature/tema-cabina`)

- Pedido: un save the date corto según la especificación «marco vintage y tira de fotos» (basada en un video de referencia; aquí todas las piezas son propias), con cuenta regresiva, calendario con corazón y las fotos de la pedida, en dos paletas.
- Seis diseños globales: portada `cabina` (la tira sale por la ranura de un marco dorado y, al tocar, se arma el collage), ubicación `caligrafia`, fecha `hoja`, cuenta `odometro`, galería `tiras` y cierre `querubines`. Piezas recortadas de fotografías con licencia libre (`web/scripts/render-cabina/`, `recortar.py` y `CREDITOS-cabina.md`; el usuario pidió que se vieran reales, no dibujadas como los primeros renders de Blender); los querubines son un SVG de línea hecho a mano. `googleCalendarUrl` acepta evento de todo el día (lo usa `hoja` con `hora,NO`).
- `eventos/boda-yoselin-javier` y `-olivo` (ignorados; `armar.py` y `fotos.py` en la primera): 17-abr-2027; sin confirmación, solo `/e/`. La cuenta corre al inicio del día y no se muestra hora.
- Se omitió la vista del formulario (decisión del usuario). En producción desde el 23-dic (release v83; las dos subidas como eventos nuevos, con NAT idéntica); a partir de ahora su CSV de referencia es el del servidor. Moños en marfil (olivo en la segunda) y óvalo plisado en las dos, a pedido del usuario.
- Después: la frase de los novios en una sección `frase` con la variante nueva `carta`, antes del cierre, y el acomodo de «Save the Date» que el usuario hizo en el gestor local, fijado en la portada en medidas del collage (con las filas de lienzo se descuadraba en pantallas anchas; borradores anteriores en `respaldos/`). Con la sección `musica` («Nuestra canción», sin archivo: el MP3 lo sube el usuario en el gestor); todo en producción desde el 23-dic.
- Opción nueva en la sección de música, para cualquier tema: interruptor «Solo escuchar (sin reproductor)» (`musica,,solo_audio,SI`): la canción suena, la sección no se pinta y queda el botón flotante para pausarla; con Spotify no aplica.

## 23-dic — Yoselin & Javier: queda la olivo

- El cliente eligió la olivo: en producción pasó a `/e/boda-yoselin-javier` y la de la paleta del documento a `/e/boda-yoselin-javier-vintage` (se renombraron las carpetas en Fly; `-olivo` ya no existe).
- Lugar: «Nuestra celebración», primero la ceremonia religiosa (sin lugar ni hora todavía) y después la fiesta en Spacio Jardín.
- Cierre: «Más adelante les haremos llegar su invitación formal. Por ahora, ¡reserven la fecha!».
- Se conservó la canción que subió el usuario, con «Solo escuchar». Solo cambió el diseño; sin deploy de código.
