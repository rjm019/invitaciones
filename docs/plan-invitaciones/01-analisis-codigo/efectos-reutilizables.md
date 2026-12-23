# Inventario de efectos — qué existe, cómo funciona y cómo reutilizarlo

Fuentes:

- **A** = `boda-invitacion/src/components/invitation.vue` (repo).
- **B** = invitación NY que armamos en Canva.
- **C** = diseño "NAT".

Cada efecto se convierte en un **composable** o **componente** genérico, configurable por tema.

| # | Efecto | Origen | Implementación actual | Problemas | Versión reutilizable |
|---|---|---|---|---|---|
| E1 | Reproductor de audio (play/pausa, barra con seek, tiempo, "Reproduce y desliza hacia abajo") | A | `<audio ref>` + métodos `togglePlay`, `updateProgress`, `seekAudio`, `setDuration`, `formatTime`; intenta `audio.play()` en `mounted` | El autoplay falla sin interacción (lo maneja con `catch`, pero `isPlaying` queda desincronizado); 9.4 MB | `useAudioPlayer(src)` (estado reactivo `isPlaying`, `progress`, `currentTime`, `duration`, `toggle()`, `seek()`) + `MusicPlayer.vue` (skin por tema: controles estilo "DALE PLAY" de C) + `MiniPlayer.vue` fijo |
| E2 | Cuenta regresiva días/horas/min/seg | A, C (iframe) | `setInterval` cada 1 s con fecha fija | Intervalo sin limpiar; fecha fija; sin zona horaria. En C el widget externo apunta a otra fecha | `useCountdown(startsAt, timezone)` que devuelve `{days,hours,minutes,seconds,isOver}` y limpia en unmount + `Countdown.vue` |
| E3 | Línea de itinerario que se llena con el scroll y círculos que se activan | A | `updateTimeline` con throttle 100 ms, `querySelectorAll` global, calcula `height` de `.timeline-line` y la clase `.circle.active` | Selectores globales; mide en cada scroll | `useTimelineProgress(containerRef, itemRefs)` con IntersectionObserver + rAF; CSS `transform: scaleY()` en lugar de `height` (más fluido) |
| E4 | Fondo fijo que cambia (fecha → dress code) | A | Secciones `position: fixed` 100vh con `v-if` según `scrollY > 2300` | Punto fijo en px; `position: fixed` + `background-attachment: fixed` tiene fallos en iOS | `StickyBackdrop.vue`: capas `position: sticky` y un IntersectionObserver por sección; cambio con fade de 400 ms |
| E5 | Scroll "lento" | A | `wheel` + `preventDefault` + `scrollBy(delta*0.6)` | Rompe trackpads y la accesibilidad | **Eliminar**. Opcional: Lenis con `prefers-reduced-motion` respetado |
| E6 | Tarjetas de ubicación con foto y botón GPS | A, C | HTML fijo con `<a href=maps>` | Datos fijos | `Location.vue` con lista `locations[]` y botón dorado con *shine* (C) |
| E7 | Hoteles recomendados | A | Tarjetas fijas | Datos fijos | `Hotels.vue` opcional (`hotels[]`) |
| E8 | Confirmación con pases por familia | A | `RegisterGuests.vue` con N inputs | Rutas rotas y validación débil | `RsvpForm.vue` (sí/no, nombres ≤ pases, canción, mensaje) + API por token |
| E9 | Generador de links por familia | A | `GenerateLink.vue` sin login | Público; link inseguro | Panel admin con login: alta individual, **importar CSV**, copiar link o mensaje de WhatsApp, QR |
| E10 | Spotify embebido | B | App "Embed" de Canva (playlist falló; las canciones sueltas sí funcionaron) | Limitación de Canva | `SpotifyEmbed.vue` con iframe directo `open.spotify.com/embed/{playlist|track}/{id}` |
| E11 | Pregunta "¿qué canción no puede faltar?" en el RSVP | B | Pregunta del formulario de Canva | — | Campo `song` en RSVP y lista en el panel admin |
| E12 | Botón que salta a la sección de confirmación | B | Enlace a "Sección 7" en Canva | — | `scrollIntoView({behavior:'smooth'})` hacia `#rsvp` |
| E13 | Imágenes a escala de grises | B | Ajuste de saturación −100 en Canva | — | Clase utilitaria `.is-mono { filter: grayscale(1) contrast(1.05) }` por tema |
| E14 | Sobre que se abre | **Nuevo** (sugerido por C) | — | — | `HeroEnvelope.vue`: solapa con `rotateX`, la tarjeta sube; ese toque inicia el audio (resuelve el autoplay) |
| E15 | Calendario generado con el día marcado | **Nuevo** (C lo tiene como imagen) | — | — | `useCalendar(date)` + `MonthCalendar.vue`; corazón SVG con `stroke-dashoffset` |
| E16 | Aparición de secciones al hacer scroll | **Nuevo** | — | — | Directiva `v-reveal` (IntersectionObserver, `opacity`/`translateY`, `prefers-reduced-motion`) |
| E17 | Mariposas y destellos flotantes | **Nuevo** (C los tiene estáticos) | — | — | `FloatingDecor.vue` con keyframes `float` (6–9 s) y `twinkle` (2.4 s) |
| E18 | Foto "pop-out" con parallax leve | **Nuevo** (C, sección foto) | — | — | `PhotoArch.vue`: la foto (PNG sin fondo) sobresale del marco; `translateY` proporcional al scroll (máx. 24 px) |

## Piezas de diseño reutilizables (lo que hay hoy, 16-oct-2026)

La tabla de arriba es el inventario del código original (12-oct). Esto es lo que existe hoy.

**Cómo se usan:**
- Todo sirve **en cualquier tema** y toma los colores de su paleta (solo tokens).
- Se enciende desde el gestor o desde `invitacion.csv`, sin tocar código (`eventos/README.md`).
- El tema pone sus valores por defecto en su `manifest.ts`; lo que diga la invitación gana.
- Para agregar una pieza nueva: `../03-arquitectura-objetivo/frontend.md` §6.

### 1. Efectos por sección

Van en `efectos`, separados por espacio; en el gestor, *Diseño → Animaciones*. `ninguno` apaga los que trae el tema. `SectionShell` pone la clase `fx-<efecto>` y pinta las capas.

| En el CSV | Qué hace | Dónde vive |
|---|---|---|
| `aparecer` | La sección entra suave al llegar a ella | `SectionShell` |
| `parallax` | La foto se mueve un poco más lento que la página | `useParallax` (foto en arco, `ventana`) |
| `flotar` · `brillo` | Los adornos se mecen · un destello cruza los botones | `effects.css` |
| `linea` | La línea del itinerario se llena al bajar | `useTimelineProgress` (itinerario, `avenida`) |
| `escribir` | El texto aparece letra por letra | `TypewriterText` (frase, ubicación, `neon`, `metro`) |
| `destellos` · `cascada` · `acercamiento` | Estrellitas que titilan · los elementos entran uno tras otro · la foto se acerca despacio | `SectionShell` + `effects.css` |
| `cambio_de_color` (`colores`) | El fondo pasa por los tonos del tema | `SectionShell` (capas que solo cambian de opacidad) |
| `horizonte` (`ciudad`) | Manhattan al pie, en tres capas que avanzan, con ventanas que se encienden | `SectionAmbience` + máscaras `effects/assets/horizonte-*.svg` (`--fx-skyline-*` para otros colores) |
| `reflectores` · `luces` · `escarcha` (`brillitos`) | Haces de luz que barren el cielo · luces desenfocadas · brillitos que caen | `SectionAmbience` (posiciones en `effectsService`) |
| `reflejo` | Una luz cruza de vez en cuando y aviva solo lo claro | `SectionShell` (`.section__sheen`, `color-dodge`) |
| `panoramica` (`paneo`) | La imagen de fondo se desliza de lado a lado | `effects.css` |
| `bola_disco` (`disco`) | Bolas de espejos en 3D que giran, con rayos, destellos y reflejos | `SectionAmbience` + `discoBalls`, `discoTiles`, `discoRays` y `discoSpots` (`effectsService`) |
| `aparecer_zoom` · `aparecer_deslizar` · `aparecer_giro` | Otras formas de aparecer: crece, entra de un costado (alterna) o se levanta como tarjeta | `SectionShell` (`REVEALS`) + `effects.css` (`.fx-reveal-zoom/-slide/-tilt`) |
| sección `capa` | Fotos quietas que se ven por debajo mientras la página pasa por encima; cada foto es otra capa | `LayerSection` (ventanas) + `SectionShell` (`section.layers`: una franja recortada por foto con la foto `position: fixed`) |
| galería `carrusel` · `diapositivas` | Fotos que se deslizan de lado (imán por foto) · que se cambian solas como un gif | `GalleryCarousel` · `GallerySlideshow` (+ `galleryItems` en `galleryService`) |
| `iconos` | Dibujos de línea de la ciudad (Estatua, taxi, Empire State, pretzel, puente, café, manzana…) a los costados, que se mecen | `SectionAmbience` + `cityIcons` (`effectsService`) + máscaras `effects/assets/ciudad/*.svg` (`--fx-icons-color`) |
| `taxi` | Taxis que cruzan la sección por el pie, uno hacia cada lado | `SectionAmbience` + `taxis` (`--fx-taxi-color`) |
| `franja_ciudad` | Hilera de esos dibujos en la orilla de arriba | `SectionAmbience` (`.fx-strip`) |
| `luces_disco` (`reflejos_disco`) | Solo los reflejos: puntos de luz que cruzan la sección | `SectionAmbience` + `discoSpots` |
| `difuminar` (`integrar`, `sin_cortes`) | La sección deja de ser tarjeta y se funde con sus vecinas (ver §3) | `SectionShell` + `withEdges` (`sectionService`) |

### 2. De toda la página (bloque `pagina`; en el gestor, *Estilo → Página*)

| Campo | Valores | Qué hace | Dónde vive | Lo pone el tema con |
|---|---|---|---|---|
| `difuminar` | `SI` | Secciones difuminadas en toda la invitación | `resolveSections` (le pone `blend` a todas) | su plantilla (`pagina,,difuminar,SI`) |
| `orilla` | `degradado`, `hoja`, `ciudad`, `ola`, `feston`, `recta` | La forma de las orillas de las franjas; cada sección puede cambiar la suya con su `orilla` | `SectionShell` (`.section--edge-*`) + máscaras `effects/assets/{hoja,borde,ola,feston}-*.svg` | `edges: { default, <color> }` (Nueva York: ciudad, y hoja en el papel) |
| `botones` | `degradado`, `solido`, `contorno`, `deco`, `boleto`, `neon`, `texto` | El estilo de todos los botones (clase `inv-btn`); sin estilo, cada uno se ve como siempre | `effects/buttons.css` (variables `--btn-*`) | `buttons` |
| `confeti` | `SI`/`NO` | Papel metálico que cae por toda la página (se apaga con `decoracion`) | `FoilConfetti` + `foilConfetti` (`effectsService`) | `confetti: { count }` |
| `metalico` | `SI`/`NO` | Títulos, nombres, fecha y números con brillo de metal, desde el color de cada texto. El degradado se pinta solo dentro de la caja del texto, así que cada uno lleva relleno y margen negativo (`--glyph-x`, `--glyph-y`) para que no se corten los floreos de las letras cursivas; un título con margen o relleno propio lo repite bajo `.invitation[data-metal]` (ver `.ny-date__title`, `.ny-itin__title`, skin `postal` de dedicatorias) | `effects/options.css` (`data-metal`) | `metallic` |
| `esquinas` | `deco`, `ninguna` | Esquinas escalonadas art déco en los paneles, el clima y la playlist | `effects/options.css` (`data-corners`, tokens `--deco-corner-*`) | `corners` |
| `decoracion` | `SI`/`NO` | Lo que cruza la pantalla: mariposas (`flights`) o confeti | `ButterflyFlight`, `FoilConfetti` | `flights`, `confetti` |

### 3. Secciones difuminadas, por dentro

- **Sin fondo:** la sección va directo sobre el papel de la página.
- **Con fondo, es una franja:** el color o la imagen van en `.section__sheet`, con una máscara de tres capas (orilla de arriba, cuerpo, orilla de abajo).
- **Variables de cada orilla:** `--blend-top`, `--blend-bottom` y `--blend-edge`. `--blend-shift` mueve la máscara para que dos orillas seguidas no se vean iguales.
- **Hoja rasgada:** suma la fibra (`--blend-rim`) y la sombra (`--blend-shade`) de la hoja.
- **El papel:** el color `papel` (`--color-paper`) lleva grano (`themes/_shared/assets/grano.svg`). La tinta de una franja la cambia el tema con `.section--bg-<color>` (Nueva York: el papel en tinta).
- **Piezas oscuras sobre papel:** `.page-palette` recupera la paleta de la página (`--root-*`).

### 4. Diseños de sección (`variante`; en el gestor, *Diseño → Diseño*)

Nacieron para Nueva York, pero cualquier tema los usa con sus colores y letras. `clasica` vuelve al diseño de siempre. Están en `components/sectionVariants.ts` → `components/sections/variants/`; el pase y la postal son solo piel CSS (`variants/skins.css`).

| Sección | Diseño | Idea |
|---|---|---|
| portada | `elevador` | Puertas art déco; al tocar, la aguja recorre los pisos y se abren |
| música | `vinilo` | Tocadiscos que gira mientras suena |
| bendición | `programa` | Programa de mano de Broadway, con el "reparto" |
| fecha | `boleto` | Boleto plateado con talón y la semana del evento |
| foto | `ventana` | La punta escalonada de un rascacielos, con la ciudad detrás |
| ubicación | `metro` | Letrero de estación; la foto en marco de plata |
| frase | `neon` | Letrero de neón que parpadea y se enciende |
| itinerario | `avenida` | Línea del metro en un poste con farol y letreros de calle; al pie, la Estatua y el puente |
| vestimenta | `vitrinas` | Escaparates de la Quinta Avenida |
| sin niños | `cordon` | Cordón de terciopelo |
| cuenta regresiva | `tablero` | Paletas de Grand Central que caen (`FlapDigit`) |
| hospedaje | `colgantes` | Colgantes de puerta de hotel |
| mesa de regalos | `bolsas` | Bolsas de compras y un sobre déco |
| confirmación | `pase` | Pase VIP con su cinta (piel CSS) |
| dedicatoria | `postal` | Correo aéreo con timbre de la Estatua (piel CSS) |
| cierre | `marquesina` | Marquesina de Broadway con focos que corren |

### 5. Adornos, íconos y otras piezas

- **Adornos compartidos** (`themes/_shared/assets/`: `puerta`, `estatua`, `puente`, `destellos-titulo`, `grano`):
  - Cualquier tema los encuentra por nombre: `themeAssets` los mezcla debajo de los suyos.
  - Cada diseño los usa si su tema no trae los propios (`decorOr`), y la invitación los cambia o los quita con `imagen_<adorno>`.
- **Destellos de título:** `TITLE_SPARKLES` (`themes/_shared/sprites.ts`), animados por `SpriteDecor`. Cada estrella titila sola; el color va en `--glint-tint`.
- **Íconos del itinerario:** los de Font Awesome y los propios de `assets/icons/` (Estatua de la Libertad, puente de Brooklyn, Empire State, bola disco), en `AppIcon`.
- **Ahorro:** las secciones lejos de la pantalla llevan `.is-idle`, que pausa sus animaciones y quita su ambiente (`SectionShell` + `useInView`).

## Reglas para todos los efectos

1. **Sin selectores globales:** solo refs del componente.
2. **Limpiar en `onBeforeUnmount`** todo listener, observer, intervalo y audio.
3. **Animar solo `transform` y `opacity`**, para mantener 60 fps en gama media.
4. **`@media (prefers-reduced-motion: reduce)`** desactiva los movimientos decorativos.
5. **Configuración por props o por tema**, nunca valores fijos.
6. **Cada composable con su prueba en Vitest** (countdown, calendar y timeline al menos).

## Tema `encaje` (boda en salvia, encaje y telas): piezas nuevas

Todo es global: el tema `encaje` solo les pone valor en su manifest.

**Opciones de página** (`Catalog::PAGE`, `InvitationConfigBuilder::page()`, `designAttrs`):

| Opción | Valores nuevos | Dónde vive |
|---|---|---|
| `orilla` (página y sección) | `encaje` (`lace`) | `effects/assets/encaje-arriba.svg` y `encaje-abajo.svg` (repiten sin costura); `.section--edge-lace` en `SectionShell.vue` |
| `esquinas` | `encaje` (`lace`) | `effects/assets/encaje-esquina-{tl,tr,bl,br}.svg`; reglas en `effects/options.css` |
| `botones` | `liston` (`ribbon`) | `effects/buttons.css`: cinta de satén con puntas en V |
| `textura` | `terciopelo`, `satin`, `gasa`, `lino`, `papel`, `piedra`, `algodon`, `ninguna` | `effects/options.css` (`data-texture`); mosaicos neutros en `effects/assets/textura-*.svg` |

**Efecto `velo`** (`fx-veil`): tul marfil que ondea sobre la sección (solo `::after`, transform y opacity).

**Adornos compartidos** (`themes/_shared/assets/`): `cortinaje` (guirnalda de gasa con hilo de perlas), `pliegues` (luz y sombra de una cortina, neutro), `perlas` (divisor), `alcatraz`, `tela-pie` (tela arrugada), `encaje` (carpeta o doily). Ranuras nuevas: `paisaje`, `cortinaje`, `telon`, `pliegues`, `tela`, `alcatraz`, `encaje`.

**Diseños de sección nuevos**

| Sección | Variante | Componente |
|---|---|---|
| portada | `telon` | `HeroCurtain.vue`: telón de terciopelo en dos mitades que se recogen y descubren un paisaje (`paisaje` o la `imagen` de la portada) |
| portada | `encaje` | El sobre de siempre con el sobre, la tarjeta y el lacre del tema `encaje` |
| fecha | `calendario` | `SaveTheDateEnvelope.vue`: mes en tarjeta dentro de un sobre, día en corazón |
| foto | `camafeo` | `PhotoCameo.vue`: óvalo sobre carpeta de encaje |
| vestimenta | `muestrario` | `DressCodeSwatches.vue`: retazos de tela con borde de tijera de picos (colores sugeridos o `--color-pastel-*`) |
| mesa de regalos | `etiqueta` | `GiftsTags.vue`: etiquetas de papel rasgado con perforaciones y perla o moño |
| cuenta regresiva | `corazon` | `CountdownHeart.vue`: doily recortado en corazón con los números |
| cierre | `bordado` | `ClosingEmbroidery.vue`: tela arrugada al pie, alcatraces y firma (bloque `firma`) |

### Tema `encaje`, etapa 6b-2: grabado, bastidores, tarjetas y óvalos de encaje

Todos globales: cualquier tema los usa con `variante` y sus propios colores; `encaje` los pone en su manifest.

| Sección | Variante | Pieza |
|---|---|---|
| itinerario | `grabado` | `ItineraryEngraving.vue`: hilo vertical con un medallón por momento (hora a un lado, actividad al otro). El dibujo de línea (copa, anillos, plato, pastel, música, iglesia, cámara, corazón, flor) sale de `services/engravedIconService.ts`: primero por el `icono` del editor (`champagne-glasses`, `ring`, `utensils`, `cake-candles`…) y, si no, por las palabras de la actividad. Soporta `en_vivo` (`useLiveItinerary` + `LiveItineraryBanner`) y la línea que se llena (`timeline-fill`). Ranura `divisor` (perlas) |
| ubicación | `grabado` | `LocationEngraving.vue`: lámina de panel oliva (`page-palette`) con la hacienda dibujada a línea (ranura `hacienda`, adorno compartido `hacienda.svg`, pintado con máscara en el color de la tinta), etiqueta, nombre, hora y dirección; "Ver ubicación" y "Agregar al calendario" por lugar. Mismas props que `metro`: `acomodo` (lado a lado/apilado), `calendario` y el `tipo` de cada lugar |
| galería | `bastidor` | `GalleryHoops.vue`: cada foto en un aro de bordado (madera clara con tornillo, tela de lino y puntada discontinua), una de cada tres a todo el ancho. Usa `galleryItems` (miniaturas con `srcset`) y el `PhotoViewer` |
| trivia | `tarjetas` | Piel en `skins.css` sobre `TriviaSection` (mismo comportamiento y mismo servicio): tarjeta de papel con puntada y carpeta de encaje que asoma arriba; tinta y papel de `--color-on-button` y `--color-paper` |
| video, publicación | `encaje` | Piel en `skins.css` sobre `SocialPlayer`: marco ovalado con aro de perlas y puntadas. La fachada no cambia: sigue sin cargar nada de terceros hasta tocar play |

- Las pieles no se descargan: se registran en `skinVariants` (`sectionVariants.ts`) y el spec del tema comprueba que su regla exista en `skins.css`.
- **Adorno nuevo compartido:** `hacienda` (`themes/_shared/assets/hacienda.svg`, ranura `estate`).
- **Enlace de la vestimenta:** `muestrario` ya no busca en Google; su botón ("Ver ejemplos", o el `boton` de la sección) lleva al campo `enlace` de la sección (https validado por el servidor, `section.link`). Sin enlace no hay botón.
- **Plantilla:** `deploy/plantillas/encaje/invitacion.csv` (boda con todas las secciones y variantes, datos neutros; galería, video y publicación quedan ocultas hasta poner sus fotos o enlaces).


## Tema `encaje`: sobre central y efectos de tela y encaje

Todo global: cualquier tema los pide por nombre en `efectos` (o en su manifest, `sections[tipo].effects`) y los pinta con sus colores. Un efecto nuevo = entrada en `Catalog::EFFECTS` (nombre CSV, ayuda en español) + el id en `EffectName` (`types/event.ts`) + su pintura. Las capas con nodos van en `components/ui/FabricAmbience.vue` (cuyos números salen de funciones con semilla en `services/effectsService.ts`, con prueba) y su CSS en `effects/fabric.css`; los que son solo CSS cuelgan de la clase `fx-<id>` de la sección. Todas las capas llevan `.ambience`, así que se pausan y se ocultan con `.is-idle`. `SectionShell` le avisa a `FabricAmbience` (`entered`) la primera vez que se ve la sección, para las entradas (luz que se enciende, hilos que caen, encaje que se dibuja).

**Portada `sobre-central`** (`variante` de la portada; `HeroCenterEnvelope.vue`): sobre marfil cerrado con una costura de lado a lado, perla (o el lacre de la ranura `lacre`) al centro y una tira de encaje en la costura. Al tocar: la perla salta, la mitad de arriba se levanta sobre la costura (bisagra en el centro, `rotateX` con perspectiva hasta quedar de canto), la tarjeta sube desde adentro con una luz detrás y la mitad de abajo baja y se desvanece. Ranuras: `tarjeta`, `lacre` y la nueva `papel` (`imagen_papel`, textura del papel de las dos mitades). Mismas reglas de las otras portadas: sin scroll mientras está cerrada, música al tocar, "menos movimiento" la deja abierta, `motionTime`/`--motion-scale`, y nada de lo que anima sale de transform y opacity.

**Portada `sobre-liston`** (`variante` de la portada; `HeroRibbonEnvelope.vue`): sobre vertical con grano (ranura `papel`), listón de satén con `RibbonBow` al centro de la solapa, `WaxSeal` con las iniciales (o `XV`; `iniciales` las cambia) y la ramita `gypsophila.svg` (ranura `flores`). Al tocar: música, el ▶ se va, el moño se afloja (`tied`) y el listón resbala al pie, lacre y ramita se desvanecen, la solapa gira `rotateX` (perspectiva propia), la tarjeta con la foto (`imagen` o ranura `tarjeta`) sube, el sobre baja y se desvanece y la tarjeta se asienta con FLIP. Abierta: «Mis XV» en versalitas, el nombre se escribe letra a letra (opacity + scale escalonados) y la fecha larga. Sin scroll mientras está cerrada (`useScrollLock` estricto), `motionTime`/`--motion-scale`, "menos movimiento" la deja abierta.

**Portada `sobre-forro`** (`variante` de la portada; `HeroLinedEnvelope.vue`; rehecha el 27-nov con la foto de referencia del cliente): sobre apaisado 3:2 del color `colores,,sobre` (token `--color-envelope`) con la textura `papel-algodon.webp` en soft-light y un velo del mismo color; piezas: interior, bolsa con solapas laterales, solapa de abajo en pentágono con filete de luz, sombra bajo la V (se desvanece al abrir), solapa de arriba de dos caras y sombra de contacto, sin filtros. Lacre: foto de la ranura `lacre` (`decor.seal`) o `WaxSeal`. Al tocar, música, el lacre se va, la solapa gira `rotateX` (pasa detrás de la tarjeta a medio giro), la tarjeta (dentro de `.rn__env`) sube de la bolsa y queda delante, centrada, con `MonogramFlourish`, nombre, fecha y ciudad. Forro: ranura `forro` (toile por defecto; `ninguna` = papel liso). Solo transform/opacity; «menos movimiento» la deja abierta. `pagina,,fondo,ninguna` quita el papel que pone el tema (queda el color de fondo); la textura `lino` solo pinta los paneles, no la página. `pagina,,fondo_mosaico` (`SI` = 320 px o 40–2000) repite la imagen de fondo de la página como mosaico (`page.background_tile` → `--page-tile` en `InvitationRenderer`) en lugar de `cover`. El estampado `toile` lleva un velo del color del panel (`--toile-veil`, 0.6) para no estorbar la lectura; el forro de la portada usa el dibujo sin velo.

| CSV (`efectos`) | Id | Qué hace | Luce en |
|---|---|---|---|
| `encaje_giratorio` | `lace-spin` | carpetas de encaje que giran muy lento en dos esquinas, detrás del contenido | bendición, paneles oscuros |
| `encaje_ondulante` | `lace-wave` | las orillas de encaje de arriba y abajo se mecen como tela con brisa | foto, trivia, vestimenta |
| `encaje_dibujado` | `lace-draw` | una flor de encaje se arma trazo a trazo (aros, pétalos, puntadas) al llegar a la sección | ubicación, cierre |
| `foco` | `spotlight` | luz de escenario: los bordes se oscurecen y un haz cae sobre el centro al llegar | frase, spotify, video |
| `foco_viaja` | `spotlight-travel` | el mismo foco, que recorre la sección de lado a lado | música, galería |
| `perlas_destello` | `pearl-glint` | un collar de perlas al borde con un destello que lo recorre perla por perla | fecha, mesa de regalos |
| `satin_brillo` | `satin-sweep` | un barrido de brillo de satén cruza el fondo | itinerario, música |
| `cortinaje_mece` | `drape-sway` | guirnaldas de gasa con perlas (adorno `cortinaje`) arriba, que se balancean | hospedaje, portadas |
| `perlas_cuelgan` | `pearl-strands` | siete hilos de perlas caen al entrar y se balancean | cuenta regresiva |
| `petalos` | `petals` | una docena de pétalos blancos caen muy despacio, meciéndose | lluvia de sobres, asistencia, cierre |
| `polvo_luz` | `light-dust` | motas de luz nítidas (sin desenfoque) que suben y se encienden | portada, sin niños, dedicatorias |
| `tul_respira` | `tulle-breathe` | velos de tul en las orillas que respiran (distinto a `velo`, que cruza la sección) | clima |
| `bordado_aparece` | `stitch-in` | el título aparece de a poco y debajo se cose una línea de puntadas, una tras otra | bendición, fecha, frase |
| `respira` | `breathe` | el panel crece y se encoge apenas (propiedad `scale`, que no estorba al resto) | foto, asistencia |

Alias: `polvo`/`luciernagas` → `polvo_luz`, `bordado` → `bordado_aparece`, `saten` → `satin_brillo`, `foco_escenario` → `foco`. Con "menos movimiento": el encaje, el collar, el satén y el cortinaje quedan quietos, la luz y el dibujo ya encendidos, y los pétalos y destellos no se pintan.

- **Adornos nuevos:** ninguno en archivo; la flor que se dibuja es SVG en línea (data de `laceStrokes()`), el resto reusa `encaje.svg`, `cortinaje.svg` y `encaje-arriba/abajo.svg`.
- **Nota sobre "dibujado":** no usa `stroke-dashoffset` (repinta) sino trazos que aparecen escalonados con opacity + scale, para respetar la regla de solo transform y opacity.
- **Prueba:** `effectsService.spec.ts` (funciones), `SectionShell.spec.ts` (capas, orden y velocidad), `HeroCenterEnvelope.spec.ts`, `encaje.spec.ts` y `CatalogTest`/`EventEffectsTest` (nombres en español).


## Papelería fina: monograma, lacre, silueta, filete, texturas y relieve

Piezas globales (etapa A del tema `lacre`): ninguna cambia lo que ya se ve; se encienden por opción de `pagina` o de sección, o se usan desde una variante.

| Pieza | Dónde | Cómo se usa |
|---|---|---|
| Monograma | `components/ui/Monogram.vue`, `services/monogramService.ts`, `composables/useMonogram.ts` | `<Monogram initials="I M" ampersand size="8rem" />`. Sin `initials`, usa `celebrant.monogram` (`evento,,monograma`) o las deriva del nombre corto ("Isabella & Mateo" → I M; un nombre + `pareja`; un nombre → su inicial). Dos letras se entrelazan (la segunda recorta a la primera con `--monogram-gap` y la primera vuelve a cruzar por arriba). Tokens: `--monogram-color` (si no `--color-primary`), `--monogram-font` (si no `--font-serif`), `--monogram-amp-font` (si no `--font-script`), `--monogram-gap` (color del papel). Decorativo (`aria-hidden`); con `:decorative="false"` es `role="img"` |
| Lacre | `components/ui/WaxSeal.vue`, `services/monogramService.ts` (`waxBlobPath`, `cartouchePaths`, `sealDetail`), `composables/useElementWidth.ts` | `<WaxSeal initials="I M" shape="round\|oval" tone="gold\|burgundy" size="5rem" seed="portada" />`. **Realista y quieto** (sin animación). Las piezas se dibujan como mapa de alturas en los canales de color (rojo = reborde, verde = fondo hundido y su altura, azul = relieve; el signo play/pausa baja el verde y queda grabado) y **un filtro SVG estático por lacre** (id propio con `useId`) las vuelve cera: el reborde se desenfoca (σ 3.3) hasta un cordón redondeado con cresta y se corta en seco contra el fondo (`in` con el reborde nítido: el escalón del sello); el relieve, nítido (σ 0.24) y con su propia sombra; grano fino (`feTurbulence`) solo en el fondo; luz difusa desde arriba a la izquierda, brillo satinado largo (`feSpecularLighting`, elevación baja), tinte del tono (`feFlood`), fondo un poco más mate y sombra de contacto y sombra suave sobre el papel (no hace falta `drop-shadow` afuera). Orilla casi circular con ondulación suave (armónicos 3, 5, 6 y 7 de amplitud chica, sin ruido fino; `waxBlobPath`) y fondo apenas fuera de centro, ambos por `seed`. En el fondo, la **cartela heráldica** (`cartouchePaths`, coordenadas de −50 a 50, simétrica): volutas grandes arriba, marco con panza y filete fino por dentro, volutas cerradas abajo, remate con colgante, florón, hojas de acanto, ramas con hojas lanceoladas pareadas y bayas, y anillo de perlas junto a la pared; trazos de tres grosores (gruesos 2.3, medios 1.35, finos 0.75). El monograma caligráfico va grande, más alto que ancho y con más relieve que la cartela. **Detalle según el tamaño** (`sealDetail` con el ancho medido por `useElementWidth`): ≥ 110 px completo; 56–109 px sin perlas, filete, bayas ni la mitad de las hojas; < 56 px solo marco, volutas, florón y monograma. `shine` ya no hace nada (se acepta por compatibilidad). Tokens: `--seal-gold` (si no `--color-oro`, #b08d57), `--seal-burgundy` (si no `--color-borgona`, #6e1f2c), `--seal-light` (tinte del brillo), `--seal-font` (si no `--font-script`). La ranura `lacre` (imagen) y los `lacre.svg` de `marfil`, `nueva-york` y `encaje` siguen igual |
| Silueta | `pagina,,silueta` / `<sección>,,silueta` = `muesca`\|`ninguna` | `data-silhouette` en `.invitation` y en la tarjeta (`SectionShell`); máscara de cuatro cuartos en `effects/options.css` (el recorte se lleva la sombra del panel; solo paneles). Radio: `--notch-size` (1.1rem). Clase utilitaria `.paper-notched` para piezas internas de una variante (recorta, no pinta fondo) |
| Filete | `pagina,,filete` / `<sección>,,filete` = `borgona`\|`oro`\|`ninguno` | Línea fina a `--fillet-inset` (0.5rem) del borde, que sigue las muescas (cuatro arcos y cuatro rectas) o es un marco simple si la tarjeta es recta. Color: `--color-borgona` / `--color-oro` de la paleta. En una pieza interna: `class="paper-notched" data-fillet="borgona"`. Con otro `--notch-size`, ajustar `--notch-a` = sqrt((n+d)² − d²) − d |
| Texturas | `pagina,,textura` = `piedra`, `algodon` (además de `lino`…) | Mosaicos neutros `effects/assets/textura-piedra.svg` y `textura-algodon.svg`; piedra cae a `--color-stone` (#d8cfc0) y algodón a `--color-cotton` (#f5f0e6) si la sección no trae color |
| Relieve | `pagina,,relieve` = `SI`\|`NO` | `data-relief` en `.invitation`: letterpress estático (`text-shadow` de luz y sombra, `--relief-light`/`--relief-dark`) en `title`, `name` y `date`; no aplica con `metalico` |

Datos nuevos de secciones (en `eventos/README.md`): `hospedaje` (`distancia`, `precio`, `reserva`), `vestimenta` (`restricciones`, `referencias`), secciones `historia` (`story`) e `informacion` (`faq`, acordeón accesible) y `dedicatoria` con `muro`. El tema pone sus valores en el manifest (`silhouette`, `fillet`, `relief`, `texture`).


## Tema `lacre`: diseños de papelería fina y tres efectos

Todo global; el tema solo lo pide en su manifest. Componentes en `components/sections/variants/` (o pieles en `skins.css`), registrados en `sectionVariants.ts`.

| Sección | Variante | Pieza |
|---|---|---|
| portada | `sobre-lacre` | `HeroSealedEnvelope.vue`: sobre apaisado (k·W × 0.66·k·W; k = 1 en celular y 1.3 en pantallas anchas, por container query) sobre un escenario del tamaño de la tarjeta (W × 1.4 W). Fases `closed → opening → presenting → open`. **Sin 3D compartido** (así nada queda flotando): la solapa son dos piezas planas con su propia `perspective()`: la de afuera gira 0→90° (de canto) y la de adentro, parada detrás de la tarjeta, −90→0°. La tarjeta viaja a escala 0.39·k dentro del sobre, sube detrás de la bolsa y, en `presenting`, pasa al frente (orden del DOM + `z-index` por clase, no animado) y crece mientras el sobre baja y se desvanece; en `open` el sobre ya no está en el DOM y la tarjeta se acomoda con un FLIP (`--lh-settle`, solo transform). Candado de scroll estricto mientras abre. Damasco en relieve: el mismo dibujo como máscara tres veces (sombra, luz y cara). Todo lo de la tarjeta en `cqi` de la tarjeta Los lacres no se mueven: el de la solapa se desvanece en su lugar al abrir y el de la tarjeta aparece sin rebote (solo opacidad); la tarjeta ya no lleva el sello ovalado borgoña. Con `imagen` y `foto_tarjeta`, la tarjeta lleva la foto arriba (si falta alto, se recorta ella) y los nombres van en un renglón. |
| música | `lacre` | `MusicSeal.vue`: el lacre es el botón (`WaxSeal icon="play"\|"pause"`: el signo grabado en la cera). Nada se mueve: ni el lacre ni su anillo de puntos; el estado (sonando o en pausa) se lee solo en el signo y en la marca "Sonando". El reproductor de Spotify queda presente pero invisible |
| bendición | `editorial` | `BlessingEditorial.vue` (lee `useEvent().sections` para no repetir a los papás) |
| historia | `editorial` | `StoryEditorial.vue` |
| historia | `cronologia` | `StoryTimeline.vue`: pestañas WAI-ARIA (`role=tablist/tab/tabpanel`, flechas, Inicio y Fin con `tabsService.tabTarget`) y deslizar con `swipeStep`. Todas las tarjetas viven en la misma celda del grid (el alto no salta); la activa entra con `translateX` + `rotate` + `opacity` y las demás quedan `visibility: hidden` e `inert`. El lacre del hilo es un `WaxSeal` cuyo contenedor mide lo que el hilo: `translateX((i + .5) / n · 100 %)` lo lleva al año sin medir nada |
| fecha | `editorial` | `SaveTheDateEditorial.vue` (pieza interna `paper-notched` con `data-fillet`; la sombra va en el contenedor porque la máscara la recortaría) |
| ubicación | `papeleria` | `LocationStationery.vue` (tinta de la página, `--root-text`, aunque el panel sea oscuro). Con `dibujo_vivo` pinta `components/ui/LivingLandmark.vue` en lugar de la máscara (solo si el dibujo es el compartido) |
| cuenta regresiva | `banda` | `CountdownBand.vue` (con `difuminar` y orilla recta es una franja de lado a lado) |
| itinerario | `minuto` | `ItineraryMinute.vue` |
| itinerario | `sello` | `ItinerarySeal.vue`: `useTimelineProgress` (el de `avenida`/`grabado`) da `fill` y `active`; el lacre va en un contenedor del alto de la lista, así `translateY(fill · 100 %)` lo baja por el hilo. Cada dibujo (`momentDrawing` de `engravedIconService`: suma `pareja`, `luna` y `auto` sin cambiar `engravedIcon`) se traza por partes (`> *` con retrasos) al encenderse su momento El lacre baja con el hilo pero no gira ni se ladea. |
| vestimenta | `editorial` | `DressCodeEditorial.vue` |
| hospedaje | `papeleria` | `HotelsStationery.vue` |
| galería | `editorial` | `GalleryEditorial.vue` |
| mesa de regalos | `sobre` | `GiftsEnvelope.vue` |
| mesa de regalos | `volteo` | `GiftsFlip.vue`: `perspective` + `preserve-3d` + `rotateY(180deg)` y `backface-visibility: hidden`; la cara que no se ve queda `inert`, el frente es un `button` con `aria-pressed` que cubre la tarjeta y el foco pasa a la cara visible. Con menos movimiento, fundido. Respeta `hidden` de GiftPrivacy |
| confirmación | `tarjeta-rsvp` | `RsvpReplyCard.vue`: envuelve a `RsvpSection` (misma lógica) |
| álbum | `papeleria` | `AlbumStationery.vue`: envuelve a `AlbumSection` |
| cierre | `lacre` | `ClosingSeal.vue` |
| información, dedicatorias, trivia | `editorial`, `muro`, `papeleria` | Pieles en `skins.css` |

| CSV (`efectos`) | Id | Qué hace |
|---|---|---|
| `tinta` | `ink` | el título pasa de transparente a firme con un desplazamiento mínimo (solo avisa cuándo se ve la sección) |
| `luz_rasante` | `raking-light` | `SectionShell` pinta `.section__raking`; un haz cálido cruza cada ~11 s con `mix-blend-mode: soft-light` |
| `papel_entra` | `paper-in` | la sección entra desde abajo, apenas girada, como sacada de un sobre |
| `dibujo_vivo` | `living-drawing` | `LivingLandmark.vue`: los mismos trazos de `iglesia.svg`/`hacienda.svg` en línea, agrupados; al entrar cada grupo aparece con opacity + scale (la técnica de `encaje_dibujado`) y luego se mecen campanas y árboles (`rotate` con `transform-origin` en unidades del dibujo), vuelan y aletean aves, giran los rayos del sol y se encienden ventanas y rosetón (opacity). Los ciclos se pausan fuera de pantalla (`useInView` sin `once`); con menos movimiento, dibujo completo y quieto |

Con "menos movimiento": el título ya firme, sin luz y sin entrada. CSS en `effects/paper.css`. Adornos nuevos compartidos: `iglesia`, `filigrana`, `damasco`, `piedra`, `camara`. Botón `fino` en `effects/buttons.css`. Ayudas puras en `services/stationeryService.ts` (nombres de la pareja, papás y padrinos, fecha impresa, romanos).

### Efectos de texto (`FxText`) y piezas del lacre

`components/ui/FxText.vue` va dentro de un título (hereda su letra) y pinta el efecto de texto de la sección (`services/textEffectService.ts` elige uno: `textEffect(effects, allow?)`; CSS en `effects/text.css`). El texto real siempre está: los efectos por letra llevan el texto completo en `.fxt__read` (solo lector de pantalla) y las letras `aria-hidden`; con "menos movimiento" FxText ni parte el texto. Arranca con la sección (`.fx-reveal-target.is-visible`, `SectionShell` los cuenta como `REVEALS_QUIET`) o con `active` (`data-play="wait|go"`, la portada). Solo transform y opacity, con `--motion-scale` (los retrasos por letra son `calc(var(--i) * var(--fxt-step) * var(--motion-scale))`; sin `steps()`, que con tiempos cortos deja letras en su primer cuadro).

| CSV (`efectos`) | Id | Técnica |
|---|---|---|
| `maquina_escribir` | `typewriter-title` | opacity escalonada por letra; el cursor es el `::after` de cada letra, visible solo mientras es la última escrita (parpadea al final) |
| `sello_estampado` | `stamp` | cada letra cae grande y girada y rebota a su lugar |
| `tinta_seca` | `ink-dry` | la letra aparece con una copia encima en el acento (`::before` con `attr(data-c)`) que se desvanece |
| `caligrafia` | `calligraphy` | ventana que avanza (`translateX(-101% → 0)`) con su contenido retrocediendo lo mismo: el texto se descubre de izquierda a derecha sin animar máscaras ni `clip-path` |
| `pan_de_oro` | `gold-leaf` | la misma técnica con una banda (35 % del ancho, orillas suaves por máscara fija) que cruza el texto con su copia en oro claro (solo texto: los lacres ya no llevan brillo) |
| `letterpress` | `letterpress` | el título baja apenas y se asienta (scale + translate); solo CSS sobre `[data-text='title']`, sirve en cualquier sección |

Otras piezas: `WaxSeal` con `icon` (play/pausa grabados); `useScrollLock(locked, { strict: true })` (además del overflow, impide `touchmove` y las teclas de desplazamiento; los candados se cuentan, así un visor cerrado no suelta el del sobre); el mini-reproductor como lacre borgoña quieto en `themes/lacre/theme.css` (orilla irregular, borde alto, hueco con su pared en sombra y el signo grabado; sin ondas ni entrada con movimiento); `capa` con velo cálido y letra marfil en el tema.

## Variante `lamina` (frase y lluvia de sobres): papel o encaje con zona segura

Global: cualquier tema la puede pedir (`variante = lamina`). `components/ui/PaperSheet.vue` pinta la imagen de la ranura `lamina` (`imagen_lamina`, `section.decor.sheet`) como `<img>` a todo el ancho (máx. 34 rem), con su proporción intacta y sin recortar, y coloca el contenido dentro de una **zona segura** (márgenes en % de la imagen, por defecto 18/16/18/16) con `container-type: inline-size` para que el texto escale en `cqi`. Sin imagen cae a una tarjeta lisa (`--color-paper`).

| Sección | Variante | Pieza |
|---|---|---|
| frase | `lamina` | `QuoteSheet.vue`: la frase (`data-text="text"`) dentro de la lámina |
| lluvia de sobres | `lamina` | `EnvelopeRainSheet.vue`: título (y texto) en la lámina; el bloque bancario (banco, CLABE, titular, Copiar, notas) va debajo, fuera de la imagen |

Campos por sección (CSV): `zona_arriba`, `zona_derecha`, `zona_abajo`, `zona_izquierda` (% de la imagen, 0 a 45) y `proporcion` (ancho / alto, p. ej. `0.72`; vacío: se mide con `naturalWidth/naturalHeight` al cargar). El servidor los pasa como `section.sheet = {top, right, bottom, left, aspect}` (solo lo escrito). Editor: `input: number` en `FieldInput.vue`.

## Lienzo y modo «Acomodar» (mover, girar, escalar y agregar elementos)

Global: cualquier sección de cualquier tema admite filas `lienzo-N` (formato en `eventos/README.md`). Sin ellas no cambia nada.

| Pieza | Qué hace |
|---|---|
| `services/canvasService.ts` | Lógica pura: qué valores tocan según el ancho (celular manda; `desktop` pisa desde 64 rem), `existingStyle` (propiedades `translate`, `rotate`, `scale`, `opacity`; nunca `transform`, que es de los efectos) y `freeVars` (variables `--cv-*` de los agregados) |
| `composables/useSectionCanvas.ts` | Aplica el lienzo a los bloques que la sección ya pinta (`listCanvasTargets` los nombra: `texto:<bloque>:<n>`, `imagen:<n>`); `canvasPaused` lo detiene mientras se arrastra en el editor |
| `components/ui/CanvasLayer.vue` | Pinta los elementos agregados (marcador `[data-canvas-layer]`), recortados en la orilla de la sección |
| `services/arrangeService.ts` | Lógica pura del editor: filas ↔ valores, px ↔ %, alinear y repartir, capas, duplicar, «volver a su lugar», `valuesFromBox` (de la caja que mueve Moveable a los valores) |
| `composables/useArrange.ts` | Lo elegido, sus medidas y las acciones del panel; cada acción es un solo `update` (un paso de deshacer; las flechas seguidas se juntan) |
| `components/manager/ArrangeOverlay.vue` | Dentro de la vista previa: un velo que no deja pasar toques a la invitación, cajas de ayuda (`proxy`) en coordenadas de la página, Moveable (tamaño, giro, guías magnéticas contra el centro y las orillas de la sección y los demás elementos) y Selecto (recuadro). Moveable y Selecto se cargan con `import()` solo al entrar al modo, así la invitación pública no los descarga |
| `components/manager/ArrangePanel.vue` | Inspector: capas, X/Y/ancho/alto/giro, opacidad, voltear, bloquear, ocultar, orden, alinear, repartir, duplicar, eliminar, «Volver a su lugar» y, en lo agregado, texto, letra, tamaño, color, alineación, borde y radio |
| Protocolo (`previewProtocol.ts`) | Modo `arrange`; `arrange-select` (de ida y vuelta: lo elegido y sus medidas en px), `arrange-change` (UN mensaje al soltar el arrastre; `nudge` para las flechas) y `key` (⌘Z, ⇧⌘Z, ⌘D, ⌘S y Supr, porque con el foco en el iframe no llegan al editor) |

Cómo se agrega algo nuevo: un campo del lienzo = columna en `Catalog::CANVAS_FIELDS` y en `InvitationConfigBuilder` (y su espejo en `previewPatchService.sectionCanvas`), valor en `CanvasValues`/`CanvasElement` y su uso en `canvasService`. Un tipo nuevo de elemento agregado = rama en `CanvasLayer.vue`, en `addElement` y en `ArrangePanel.vue`.

Deformar (4-nov): como en Canva, una esquina conserva la proporción y un lado estira solo ese eje (`keepRatio` de Moveable se fija al empezar cada gesto: `applyKeepRatio` al tocar el tirador y en `resizeStart`). Un bloque que ya existe guarda `escala` y `escala_y`; una imagen o forma agregada, `ancho` y `alto` (la imagen rellena con `object-fit: fill`; `data-sized` en `CanvasLayer`). En un texto agregado no hay tiradores de arriba y abajo: un lado cambia `ancho`, una esquina cambia `tamano` y `ancho` juntos (en la vista de escritorio, solo `e_ancho`, porque la letra es de las dos pantallas) y al soltar la esquina que no se mueve se queda fija con la altura real del texto (`anchorTextCenter`). El panel tiene Ancho y Alto independientes con el candado «Mantener proporción».

Capas en todo: `restack` y la lista de capas cubren todos los textos e imágenes de la sección (la vista previa los enumera en `arrange-select.blocks`, toquen o no) y lo agregado. `useSectionCanvas` da `z-index` (y `position: relative` si era estático) al bloque y a cada ancestro que forme contexto de apilamiento (`formsStackingContext`), y `.canvas-layer` ya no tiene `z-index` propio. Los bloques sin tocar que quedan debajo de todo no reciben fila. Límite: si dos bloques comparten un contenedor anidado, al subir uno por encima de algo de afuera sube con su contenedor.

Duplicar y eliminar en bloques que ya existen: duplicar crea un elemento agregado con lo que la vista previa leyó (`arrange-select.copies`: texto, letra, tamaño, color y alineación de `getComputedStyle`; `src` y proporción de la imagen); es una copia fija (si luego se edita el original, no cambia), el texto copiado trae las mayúsculas que se ven (`text-transform`) y no copia espaciado ni peso de letra. Eliminar escribe `eliminado` / `e_eliminado` (`display: none`: libera el lugar; ⌘Z lo deshace; la lista de capas lo muestra tachado con «Restaurar»; «Volver a su lugar» también lo regresa).

Celular: con la vista previa reducida, los tiradores de los lados de algo delgado caen sobre los de las esquinas y se quitan (solo quedan las esquinas).

## Tema `fiesta` (boda mexicana): piezas nuevas

Todo es global: el tema `fiesta` solo les pone valor en su manifest (`web/src/themes/fiesta/manifest.ts`).

**Opciones de página** (`Catalog::EDGES`, `BUTTONS`, `CORNERS` y `TEXTURES`; `designAttrs`):

| Opción | Valor nuevo | Dónde vive |
|---|---|---|
| `orilla` (página y sección) | `picado` | `effects/assets/picado-arriba.svg` y `picado-abajo.svg` (calados de papel picado); `.section--edge-picado` en `SectionShell.vue` |
| `botones` | `talavera` | `effects/buttons.css`: azulejo cobalto, filo blanco doble y esquinas con florecita |
| `esquinas` | `flores` | `effects/assets/flores-esquina-tl.svg` y `flores-esquina-br.svg` (ramito de gerbera y cempasúchil en dos esquinas opuestas); reglas en `effects/options.css` |
| `textura` | `amate` | `effects/assets/textura-amate.svg` (fibras cruzadas); `effects/options.css` (`data-texture`). El velo del color del panel es poco sobre el crema y casi todo sobre el rosa, el cobalto y el nopal |

**Efectos** (`Catalog::EFFECTS`, `EFFECT_ALIASES`, `EffectName` y `services/effectsService.ts`; los pinta `FabricAmbience.vue`; CSS en `effects/fiesta.css`):

| CSV (`efectos`) | Id | Qué hace |
|---|---|---|
| `papel_picado` (o `banderines`) | `papel-picado` | dos hileras de banderas de papel picado colgadas de un hilo arriba; se mecen con la brisa, cada una girando desde su hilo |
| `cempasuchil` (o `petalos_cempasuchil`) | `marigold` | pétalos naranjas, rosas y amarillos que caen meciéndose |
| `flores_brotan` | `bloom` | gerberas y cempasúchil brotan en dos esquinas opuestas al llegar a la sección (scale y rotate) y luego se mecen apenas |
| `corazon_late` | `heartbeat` | el corazón sagrado late con doble pulso y sus rayos giran muy despacio |
| `notas` | `music-notes` | notas musicales que suben desde abajo y se desvanecen |
| `sarape` | `sarape-drift` | una franja de sarape al pie de la sección se desliza despacio de lado |
| `azulejos_voltean` | `tile-flip` | una cenefa de azulejos en la orilla de arriba; al llegar, se voltean uno tras otro |
| `mariachis` (o `serenata`) | `mariachi-band` | un trío de mariachis chico al pie, centrado (`MariachiBand`), tocando: se mecen, rasguean y sus notas salen de los instrumentos |

Con "menos movimiento": todo queda quieto y en su lugar (las flores ya brotadas, los azulejos ya volteados). Los pétalos de cempasúchil y las notas no se pintan (`display: none` en `fiesta.css`) y el trío de mariachis no se mueve.

**Diseños de sección** (`variante`; `components/sectionVariants.ts` → `components/sections/variants/`, o pieles en `variants/skins.css`):

| Sección | Variante | Componente | Idea |
|---|---|---|---|
| portada | `papel-picado` | `HeroPapelPicado.vue` | collage de una carpeta de encaje con gerberas, cactus, corazón y azulejos, tapado por **un solo papel picado gigante** (`papel-picado-grande.svg` vertical y `papel-picado-grande-ancho.svg` apaisada; van en línea como máscara SVG: el dibujo en blanco se ve y lo negro es hueco). Las **iniciales** van caladas al centro con la letra de títulos (`--pp-initials-font`): campo `iniciales` de la portada (`section.initials`), o el monograma, o el nombre; `NO` deja el corazón. El color de la hoja es `--pp-sheet-color` (si no, `--color-rosa`). Al tocar, la hoja se levanta desde su hilo (rotateX) y se desvanece; quedan las banderas chicas arriba |
| música | `mariachi` | `MusicMariachi.vue` (con `MariachiBand`) | el trío en acuarela: al sonar, se mece y echa notas; en pausa queda quieto |
| bendición | `retablo` | `BlessingRetablo.vue` | nicho de hojalata con el corazón sagrado arriba y los papás dentro; si la portada ya lleva a los papás (`sobre-lacre`), aquí van solo los demás grupos |
| fecha | `loteria` | `SaveTheDateLoteria.vue` | carta de lotería que se voltea: el número es el día y el dorso enseña el mes con `MonthCalendar` |
| cuenta regresiva | `azulejos` | `CountdownTiles.vue` | cuatro azulejos de talavera para días, horas, minutos y segundos; el que cambia da un saltito |
| foto | `nicho` | `PhotoNicho.vue` | foto recortada en arco dentro de un marco de hojalata, con flores que abrazan las esquinas y una monarca arriba |
| frase | `picado` | `QuotePicado.vue` | la frase en una bandera grande de papel picado que cuelga de un hilo y se mece |
| ubicación | `placa` | `LocationPlaque.vue` | placa de talavera por lugar, corazón de encaje con la hora y polaroid del lugar |
| itinerario | `tendedero` | `ItineraryBunting.vue` | un hilo con una bandera de papel picado por momento; con "línea que se llena", cada bandera se enciende cuando el hilo llega a ella |
| vestimenta | `sarape` | `DressCodeSarape.vue` | tarjeta crema entre dos franjas de sarape; los colores sugeridos cuelgan como listones que se mecen |
| hospedaje | `azulejo` | piel en `skins.css` | cada hotel en una tarjeta crema con una cenefa de cuatro azulejos |
| galería | `collage` | `GalleryCollage.vue` | polaroids giradas con cinta washi, con gerberas, cempasúchil y una monarca entre ellas; al tocar una se abre el visor |
| mesa de regalos | `pinata` | `GiftsPinata.vue` | la piñata se mece; al tocarla caen confeti y dulces, pero solo es adorno: las tarjetas de datos siempre se ven |
| confirmación | `carpeta` | piel en `skins.css` (`section--rsvp--carpeta`) | la tarjeta de respuesta descansa sobre una carpeta de encaje, con flores |
| dedicatorias | `exvoto` | piel en `skins.css` (`section--dedications--exvoto`) | cada dedicatoria es una laminita tipo exvoto |
| cierre | `serenata` | `ClosingSerenade.vue` | papel picado arriba, firma en letra caligráfica y, al pie, los mariachis con un saguaro, un nopal y una franja de sarape |

**Adornos compartidos nuevos** (`themes/_shared/assets/`): `papel-picado.svg`, `sarape.svg`, `mariachis.svg` (el trío, dibujado en línea en `MariachiBand`), `pinata.svg`, `corazon-sagrado.svg`, `hojalata.svg` (marco de nicho), `monarca.svg`, `nopal.svg`, `saguaro.svg`, `cempasuchil.svg`, `gerbera.svg`, `gerbera-naranja.svg`, `gerbera-palo.svg`, `gerbera-roja.svg` y `azulejo-1.svg` a `azulejo-4.svg` (talavera). Ranuras nuevas: `cempasuchil`, `nopal`, `saguaro`, `azulejo`, `hojalata`, `monarca`, `pinata` y `corazon` (corazón sagrado).

**Componente `MariachiBand.vue`** (`components/ui/`): el trío (guitarra, acordeón y guitarrón) en acuarela, en línea para que cada pieza se mueva por separado. Con `playing` se mece, rasguea, abre el fuelle y echa notas desde la boca de cada instrumento; sin `playing` queda quieto. `size` puede ser `md` (ancho de su contenedor) o `sm` (unos 7 rem de alto). Lo usan la música `mariachi`, el cierre `serenata` y el efecto `mariachi-band`. Sirve en cualquier tema.

## Tema `arrullo` (baby shower): piezas nuevas

Todo es global: el tema `arrullo` solo les pone valor en su manifest (`web/src/themes/arrullo/manifest.ts`). Detalle de cada fila del CSV en `eventos/README.md`, sección "Piezas del tema `arrullo`".

**Opciones de página** (`Catalog::PAGE`, `EDGES`, `BUTTONS`, `CORNERS`, `TEXTURES` y `PATTERNS`; `designAttrs`):

| Opción | Valor nuevo | Dónde vive |
|---|---|---|
| `estampado` (**opción nueva**, página y sección, como `silueta` y `filete`) | `rayas`, `vichy`, `vichy_arriba`, `lunares`, `toile`, `ninguno` | Dibujo de tela quieto sobre el color del panel y del fondo de la página, en un tono más claro (`--pattern-ink`, `--pattern-size`). `vichy_arriba` (código `gingham-top`) lo pinta solo en la parte alta del panel y lo desvanece hacia abajo (`--pattern-fade`, 9 rem por defecto); el panel debe ser de un color liso. Reglas en `effects/options.css`. `toile` (etapa 2 de Annie, 27-nov): rosas, capullos y hojas a línea, `themes/_shared/assets/toile-rosas.svg` (360 px, negro con `stroke-opacity` 0.2, sin costura); al ser capa de fondo no toma `--pattern-ink` (siempre un tono más oscuro del papel), `--pattern-size` 16 rem |
| `orilla` (página y sección) | `holan` | Holán fruncido con pespunte (`effects/assets/holan-arriba.svg` y `holan-abajo.svg`) (valor interno `ruffle`) |
| `botones` | `lazo` | `effects/buttons.css`: píldora con pespunte punteado por dentro, con los colores de la paleta; sin moñito (los botones con brillo recortan lo que sale de su caja) |
| `esquinas` | `ramitas` | Ramita de hojas y bayas con una margarita en dos esquinas; reglas en `effects/options.css`. Existe, pero el tema `arrullo` ya no la usa (`corners: 'none'`) |
| `textura` | `acuarela` | Papel de acuarela con grano fino y manchas suaves de pigmento (`data-texture`, `effects/options.css`) |
| `sectionPattern` (manifest, no es una fila del CSV) | `gingham-top` en `arrullo` | Estampado por defecto de los paneles cuando la sección no trae el suyo; la sección puede pedir otro o `ninguno`. Un tema que no lo declara no cambia. Con `panels: [{ color: 'paper' }]` todas las secciones llevan el mismo papel crema, el mismo remate y los mismos títulos. `pattern: 'stripes'` del manifest pone las rayas solo en el fondo de la página |

**Efectos** (`Catalog::EFFECTS`, `EFFECT_ALIASES`, `EffectName` y `services/effectsService.ts`; los pinta `FabricAmbience.vue`; CSS en `effects/arrullo.css`):

| CSV (`efectos`) | Id | Qué hace | Con "menos movimiento" |
|---|---|---|---|
| `globos` | `balloons` | globos con su hilo suben por los costados, meciéndose, y se pierden arriba | no se pintan |
| `listones` | `ribbon-curls` | rizos de listón cuelgan de las esquinas de arriba y se mecen como resortes | quedan quietos |
| `lazo_se_ata` (o `lazo`) | `bow-tie` | un moño arriba al centro se ata al llegar y luego mece sus colas (el tema usa `guirnalda`) | queda atado y quieto |
| `nubes` | `clouds` | nubes suaves cruzan muy despacio, en dos capas | no se pintan |
| `movil` (o `movil_cuna`) | `crib-mobile` | un móvil de cuna chico cuelga arriba y se balancea (`CribMobile`) | queda quieto |
| `margaritas` | `daisies` | hilera de margaritas al pie que brotan una tras otra y se mecen | quedan brotadas |
| `burbujas` | `bubbles` | burbujas de jabón que suben y se desvanecen | no se pintan |
| `gansito` (o `ganso`) | `goose-walk` | el gansito con gorro y dos globos cruza la sección por el pie (`PartyGoose`) | queda parado cerca de una esquina |
| `guirnalda` | `garland` | `RibbonGarland` como remate de la sección: se ata al llegar y luego se mece; reserva arriba el 30 % de su ancho | queda atada y quieta |
| `ciguena` (o `ciguenas`) | `stork-flight` | una cigüeña grande cruza la franja de arriba y más tarde otra chica regresa (`FlyingStork`); reserva 5.4 rem arriba | una sola, quieta, en la esquina |
| `juguetes` (o `cosas_bebe`) | `baby-icons` | dibujos de bebé a los costados, que entran uno tras otro y se mecen a destiempo | quietos y visibles |
| `franja_bebe` (o `hilera_bebe`) | `baby-strip` | hilera de siete dibujos de bebé al pie, como juguetes en una repisa; reserva 5.4 rem abajo | quieta |

**Diseños de sección** (`variante`; `components/sectionVariants.ts` → `components/sections/variants/`, o pieles en `variants/skins.css`):

| Sección | Variante | Componente | Idea |
|---|---|---|---|
| portada | `lazo` | `HeroBow.vue` | cerrada: papel crema con vichy arriba, guirnalda a todo lo ancho, ganso sentado con globos y «Toca el moño». Al tocar, la guirnalda se desata, el ganso sube flotando, crece un medallón ovalado, el nombre se traza y la carriola entra rodando con el día y la hora a los lados; al final cruza una cigüeña |
| música | `movil` | `MusicMobile.vue` | el móvil de cuna es el reproductor; el botón es una luna |
| bendición | `medallon` | `BlessingMedallion.vue` | óvalo con doble filete y moñito de línea arriba, con papás y padrinos dentro |
| frase | `nube` | `QuoteCloud.vue` | la frase en una nube que respira, con nubes chicas y estrellas |
| fecha | `globos` | `SaveTheDateBalloons.vue` | racimo de globos que sube; el día va en el grande; debajo, `MonthCalendar` |
| cuenta regresiva | `cubos` | `CountdownBlocks.vue` | cuatro cubos de juguete; el que cambia da un cuarto de vuelta |
| foto | `retrato` | `PhotoPortrait.vue` | óvalo que cuelga de un moño y se mece como cuadro |
| galería | `medallones` | `GalleryMedallions.vue` | fotos en óvalos con moñito, colgadas de un listón; al tocar una se abre el visor |
| ubicación | `caminito` | `LocationPath.vue` | un camino punteado se marca y la carriola lo recorre hasta el pin |
| itinerario | `ropita` | `ItineraryClothesline.vue` | tendedero de ropita, una prenda por momento con pinzas; soporta `en_vivo` |
| vestimenta | `lazos` | `DressCodeBows.vue` | un moño (`RibbonBow`) por color sugerido, que se ata al llegar |
| mesa de regalos | `cajas` | `GiftsBoxes.vue` | caja de regalo por mesa que gira al tocarla (lógica de `GiftsFlip.vue`); respeta `GiftPrivacy` |
| confirmación | `vichy` | piel en `skins.css` | tarjeta con orilla de vichy, doble filete y margaritas |
| dedicatorias | `deseos` | piel en `skins.css` | cada deseo es una etiqueta que cuelga de un globo |
| trivia | `juego` | piel en `skins.css` | tarjeta de juego con pespunte y cubos como opciones |
| cierre | `paseo` | `ClosingStroll.vue` | firma manuscrita y, al pie, el gansito empuja la carriola en un paseo sin fin; arriba cruza una cigüeña |

**Adornos compartidos nuevos** (`themes/_shared/assets/`, acuarela): `mono.svg`, `mono-linea.svg`, `carriola.svg`, `gansito.svg`, `globo.svg`, `margarita.svg`, `ramita.svg`, `nube.svg`, `luna.svg`, `cubo.svg`, `caja-regalo.svg`, `pinza.svg`, `ropita-1.svg` a `ropita-5.svg` y los dibujos de bebé `biberon.svg`, `sonaja.svg`, `chupon.svg`, `osito.svg`, `zapatitos.svg`, `cuna.svg`, `patito.svg` y `huellitas.svg`. No hay ranuras nuevas en `Catalog`.

**Componentes de `components/ui/`** (en línea, para mover cada pieza por separado; sirven en cualquier tema). Todos toman el listón de `--color-primary` (con `-strong` y `-soft`; `tone` los pisa) y las hojas de `--color-accent`: con otro `primario` en *Estilo → Colores*, la misma plantilla sale para niña, niño o neutro.

- **`RibbonBow.vue`**: moño de listón. Props: `tied` (lo ata: los lazos crecen desde el nudo y caen las colas), `sway` (mece las colas), `size`, `tone`. Lo usan la vestimenta `lazos` y la foto `retrato`.
- **`RibbonGarland.vue`**: moño grande con dos listones en guirnalda, ramas de hojas con bayas y una margarita. Props: `tied`, `sway`, `size` (`md` o `lg`), `tone`. Hojas en `--color-accent`; la margarita en `--color-paper` y `--color-mantequilla`. Lo usan el efecto `guirnalda` y la portada.
- **`BabyPram.vue`**: carriola antigua. Props: `rolling` (gira las ruedas y mece la capota), `size`. Moño del listón, hojas en `--color-accent`, asa, chasis y ruedas en `--color-oro`.
- **`PartyGoose.vue`**: gansito con gorro y moño. Props: `pose` (`standing` o `sitting`), `walking` (anda), `balloons` (cuántos globos), `flip`, `size`. Mejilla y moño del listón y detalles en `--color-oro`; pico y patas llevan su naranja fijo.
- **`FlyingStork.vue`**: cigüeña blanca de alas con puntas negras que lleva un bultito de tela. Props: `flying` (aletea), `flip`, `size`. El bultito toma `--bow-color`; pico y patas llevan su naranja fijo.
- **`CribMobile.vue`**: móvil de cuna con luna, estrellas, nube y globo. Props: `playing` (gira y cada pieza se balancea a su ritmo), `size`. El globo toma el listón; luna, estrellas y aro, `--color-oro`; la nube, `--color-paper`.

## Rendimiento de figuras animadas (12-nov)

Reglas para cualquier dibujo animado nuevo (acuarelas en línea como `RibbonGarland`):

- **Nada se anima dentro de un `<svg>`.** Cada pieza que se mueve es un `div` posicionado (`inset: 0` sobre la caja del dibujo) con su propio `<svg>` de ventana (`viewBox` en coordenadas del dibujo); así la mueve el compositor y no se repinta. Los `transform-origin` pasan a % de la caja. Geometría (ventana de una pieza, origen en %) en `services/artLayerService.ts`.
- **Ningún filtro SVG envuelve algo que se mueve**, y cada filtro lleva una región a la medida de su pieza (con `userSpaceOnUse` la región se mide en el espacio local de la pieza).
- **La pausa lejos de la pantalla es real**: `.section.is-idle` usa `!important`, así que un componente no la puede anular con el atajo `animation:`. Los efectos de tela (`FabricAmbience`) se montan la primera vez que la sección se acerca.
- Medir y comparar antes y después con `web/scripts/rendimiento/` (README ahí).

### Reglas añadidas (20-nov)

- Nada se anima sobre un elemento SVG (`rotate`/`scale` en un `<svg>` sale del compositor): se anima un envoltorio HTML.
- Lo que cambia cada segundo (cuenta regresiva, avance de la canción) no escribe lejos de la pantalla (`useSectionState`).
- Piezas quietas de acuarela con `ArtSprite` (se hornean una vez); filtros con región a la medida de su pieza.
- Un `<img>` con SVG que se anima lleva `transform: translateZ(0)`; si no, Chromium pide un cuadro del hilo principal cada 16 ms.
- Medir con `web/scripts/rendimiento/perfil.mjs` y, en el teléfono, con `?medir=1`.


## Tema `seda` (XV en satén rosa): diseños con tarjeta de barba

Variantes globales (`components/sectionVariants.ts` → `components/sections/variants/`); cada una dibuja su `paper-deckle` (opción de tarjeta en `effects/options.css`: máscara de cuatro orillas, esquinas redondeadas con `clip-path` para que las tiras no dejen cuadritos) y sirve en cualquier tema. Registro en `Catalog.php` (opción de `variante` y, donde hace falta, los campos `boton`, `subtitulo`, `texto` y los bloques de texto `signature`, `year`, `digits`, `units`).

| Sección | `variante` | Componente | Qué hace |
|---|---|---|---|
| bendición | `vellum` | `BlessingVellum.vue` | Tarjeta con grupos, texto y firma bajo una hoja de papel vegetal con `WaxSeal`; al entrar a la vista la hoja sube y se desvanece (`useInView`; transform/opacity). Reduced-motion: descubierta |
| fecha | `tarjeta-cuenta` | `SaveTheDateCard.vue` | Rótulo, palabra en foil (degradado de `--color-oro` recortado a las letras; corre encima `pan_de_oro`), DÍA·número·MES, año y hora, cuenta (`useCountdown`) y «Guardar la fecha» (`googleCalendarUrl`) |
| galería | `mazo` | `GalleryDeck.vue` + `services/deckService.ts` | Pila de polaroids. Pointer events con `touch-action: pan-y` (el scroll vertical es del navegador), un `requestAnimationFrame` para el arrastre, flechas de lado, toque = visor (`PhotoViewer`). Lógica pura y probada en `deckService` |
| ubicación | `bolsillo` | `LocationPocket.vue` | La tarjeta sale de un bolsillo de sobre (corte en V con `clip-path` estático) al entrar a la vista; luego el bolsillo baja |
| foto | `expandir` | `PhotoExpand.vue` | Pista alta con la foto pegada (`position: sticky`); el scroll solo se escucha mientras la pista está a la vista (`IntersectionObserver`) y cada cuadro escribe `transform` (giro y escala), la opacidad del marco y la de la leyenda. Reduced-motion: foto a sangre quieta |
| vestimenta | `cintas` | `DressCodeRibbons.vue` | Tarjeta `paper-deckle`: título y tipo en caligrafía, columnas Damas/Caballeros (`lista_mujer`/`lista_hombre`), rótulo (líneas de `restricciones`), barra con un listón de punta en V (`clip-path` estático) por color de `colores`; bajan escalonados con `scaleY` desde arriba y `opacity` al entrar a la vista. Con `reduced-motion` ya cuelgan |

| regalos | `joyero` | `GiftsJewelBox.vue` | Joyero de terciopelo sobre seda dibujado en HTML/CSS (o con las fotos de las ranuras `joyero_cerrado` y `joyero_abierto`): dos capas que se cruzan con `opacity` y la tapa con `transform` al entrar a la vista. Título, texto y botón «Datos bancarios» (voltea la tarjeta de la transferencia); debajo, cada tienda y la transferencia son una tarjeta `paper-deckle` que gira al tocarla (misma lógica de `GiftsFlip`, con `GiftPrivacy`). Reduced-motion: abierto y caras que solo se funden |
| cierre | `liston` | `ClosingRibbon.vue` | Foto a sangre (`imagen` del cierre o la de la foto principal) con velo oscuro abajo, título serif blanco y `texto` en versalitas; un listón vertical de satén baja por la izquierda al entrar a la vista y después se ata un `RibbonBow` `solid`. Reduced-motion: ya bajó y está atado |
| itinerario | `hilo` | `ItineraryThread.vue` | Hilo vertical de oro rosa con un punto por momento, hora en serif y actividad en versalitas; «en vivo» como los demás itinerarios. Sin animación |

Pieles `deckle` (en `variants/skins.css`, sin componente): sin niños, cuenta regresiva, lluvia de sobres, hospedaje (cada hotel una hoja de barba apilada, `.hotels__card` está en la regla de `options.css`) y dedicatoria con `variante=deckle`. El clima y la playlist no tienen diseños alternos: toman la misma piel de cualquier página con `tarjeta=deckle` (`.invitation[data-card='deckle']`). Todas ponen la ramita `gypsophila.svg` en la esquina, el título en serif y un filete de oro rosa.

El lacre de `WaxSeal` toma, si el tema lo pide, `--seal-tone: gold`, `--seal-serif` (letras de imprenta con `--seal-font`, prop `plain`) y `--seal-initials`; `seda` los pone en oro rosa (`--seal-gold`). La vestimenta `muestrario` de este tema ya existía (retazos de tela, `DressCodeSwatches.vue`): los listones colgando de una barra del video están pendientes de otro nombre.

## Tarjeta `troquel` y `.paper-card` (27-nov, etapa 1 de Annie)

Valor nuevo de la opción `tarjeta` (`Catalog::CARDS`, `data-card='troquel'`, reglas en `effects/options.css` justo después de deckle). Máscara de cuatro esquinas cóncavas fijas (`--troquel-notch`, 1.1 rem; no se estiran con el alto, el método de `silueta: muesca`) y lados rectos; la orilla de color (`--troquel-rim` 0.55 rem, `--troquel-rim-color` = `--color-primary-soft`) la pinta `::before` con ocho degradados (cuatro arcos y cuatro tiras) sobre el papel, que es el fondo del elemento (con su textura y estampado). La sombra exterior se la lleva la máscara: sombra interior `--troquel-shade`. El `filete` se mete a `(notch + rim) * 0.72` para librar las esquinas. `.paper-card` es la pieza interna de las variantes de seda (vellum, tarjeta-cuenta, bolsillo, cintas, joyero, portada de listón): deckle por defecto y troquel con `tarjeta=troquel` en la página; `.paper-deckle` queda como alias deckle. Las pieles y los selectores de hospedaje, clima y playlist también siguen al troquel. Seda sin `tarjeta` explícita queda píxel a píxel igual (capturas antes y después).

## Pliegos que se enciman (27-nov)

Agrupan secciones en pocas hojas para que la invitación no sea una tarjeta por sección (formato en `eventos/README.md`, «Pliegos»). `pliego,<id>,forma|tono|giro|ancho|divisor` y `<sección>,,pliego,<id>` → `page.sheets[]` + `sheet_group`. `groupSheets` (`services/sheetService.ts`) arma los tramos; `PaperSheetGroup.vue` pinta la hoja: sombra con `drop-shadow` en el envoltorio (la máscara no la recorta), forma reutilizando las máscaras `troquel` y `deckle` (más `recta` con filete y `sobre` con `clip-path` en V), tono (`papel`, `rosa`, `lino`), giro, divisor (ramita gypsophila, filete o nada), encimado con margen negativo (`--sheet-overlap`, 2.5rem) y entrada con `IntersectionObserver` (translateY + rotate + opacity, `--motion-scale`; reducido: en su lugar). En `effects/sheets.css`, todo lo de adentro queda plano: sin máscara, sombra, `::before/::after` ni fondo (tampoco `.section__fill/__bg/__overlay/__sheet/__tint`).

## Marco, listón conductor, etiqueta de regalos y opciones para un estilo sobrio (27-nov)

- **Marco** (`pliego,<id>,marco` o `<sección>,,marco`): `peonias` (el grabado propio, `themes/_shared/assets/peonias-marco.svg`) o una imagen de la media, pintada con `border-image` de 9 cortes alrededor de la hoja o la sección (`effects/frames.css`).
- **Listón conductor** (`pagina,,hilo,liston`; `<sección>,,hilo,lacre|frente`): `RibbonThread.vue` + `ribbonPathService.ts` + `effects/thread.css`, un solo trazo quieto de la portada al cierre.
- **Regalos `etiqueta` en `seda`** (`GiftsTags.vue`, piel `tagf`): etiqueta de papel con ojal que gira al tocarla (frente: frase y tienda; dorso: número de evento con Copiar y Ver mesa).
- **Todo derecho** (`pagina,,derecho,SI` → `page.straight` → `data-straight` → `--tilt-scale: 0`): cada giro decorativo se escribe `calc(<giro> * var(--tilt-scale, 1))` (pliegos, mazo y su arrastre, foto que crece, hojas de hospedaje, etiquetas) y el balanceo de la etiqueta se apaga. **Regla nueva:** todo giro decorativo que se agregue debe multiplicarse por `--tilt-scale`; los volteos de 180° y los rombos de 45° no cuentan.
- **Ramita** (`pagina,,ramita,ninguna|<imagen>` → `page.sprig` → `data-sprig='none'` o `--sprig-image`): la gypsophila de la piel `deckle`, de la confirmación `deckle` y del divisor `sprig` de los pliegos se pinta con `var(--sprig-image)` (por defecto la gypsophila, definida en `skins.css`).
- **Fondo completo y sección a pantalla** (`fondo_ajuste,completa` → `background.fit: 'contain'`; `alto,pantalla` → `section.height: 'screen'` → `.section--screen`, `min-height: 100svh`): para fondos hechos para celular, como el de peonías del cierre de Annie (`cubrir` + `pantalla`).
- **Lacre en foto** (`imagen_lacre` → `decor.seal`): la portada `sobre-forro` y la bendición `vellum` usan la foto (webp con fondo transparente) en lugar del `WaxSeal` dibujado.
- **Papel de algodón** (`themes/_shared/assets/papel-algodon.webp`, 512 px, 26 KB): textura gris neutra en mosaico sin costura que se tiñe con `background-blend-mode: soft-light`; se rearma con `web/scripts/texturas/papel-algodon.py` (semilla fija, ruido periódico con FFT).
- **Itinerario `sello`**: acepta `imagen_lacre` (foto del lacre que baja por el hilo) y sus dibujos se escalan con `--t-activity-size` (`actividad_tamano`).
- **Pliegos**: una hoja seguida de otra deja libre al pie lo que la siguiente se le encima (`.sheet-wrap:has(+ .sheet-wrap) > .sheet`, `padding-bottom` + `--sheet-overlap`), para que nada quede tapado.
- **Cuenta regresiva `deckle`**: los números siguen el ancho (`clamp(1.9rem, 11.5cqi, 3.4rem)`) y los rótulos llevan menos tracking: caben los cuatro también en una hoja angosta.


## Vida sutil y secciones relacionadas, como Nueva York (28-nov)

- **Pétalos en toda la invitación** (`pagina,,petalos,SI` → `page.petals`): `components/ui/PetalDrift.vue` + `services/petalService.ts`, montado en `InvitationRenderer` en cuanto carga la invitación (`complete && decorOn`: ya caen sobre el sobre cerrado; nunca con «menos movimiento»). Son 8 pétalos con semilla (el slug), de 0.7 a 1.2 rem y opacidad de 0.35 a 0.65, que tardan de 16 a 26 s en caer meciéndose y giran despacio. Es una capa fija con `z-index: 15` (la de `FoilConfetti`), por debajo del reproductor y del visor; usa solo transform y opacity, sin filtros. Toman el color de `--color-envelope` y, si no, de `--color-primary-soft`. No confundir con el efecto de sección `petalos`.
- **Adorno sobre la división** (`<sección>,,adorno_arriba,<imagen>` → `section.top_ornament`):
  - `SectionShell` pinta `.section__ornament` como hijo directo de la sección, fuera de las capas con máscara: centrado, repetido a lo ancho y con `translateY(-50%)` sobre la división.
  - El alto es `--ornament-h`, por defecto `clamp(4.6rem, 24vw, 8rem)`; la imagen ideal mide 100×24.
  - Con adorno, la sección no recorta (`overflow: visible` en panel, lienzo y `has-bg`). En una franja recorta su hoja (`.section__sheet`), así una foto con acercamiento no se sale.
  - Hace el papel del horizonte de Nueva York: es lo que relaciona las franjas.
- **Fecha sin cuenta** (`fecha,,cuenta,NO` → `section.countdown: false`): `SaveTheDateCard` no pinta `.sc__count`.
- **Dibujos de XV para el itinerario** (`engravedIconService`):
  - `tiara`, `vestido`, `traje`, `zapatilla` y `bola_disco`, con el mismo trazo de 1.3.
  - Llaves `crown`, `dress`, `tuxedo`, `shoe` y `disco`, más palabras («tiara», «corona», «vestido», «zapatilla», «bola disco»).
  - Las llaves y palabras de antes no cambian: «vals» sigue siendo la pareja y «fiesta», la música.
- **Íconos del dress code** (`vestimenta,,iconos,SI` → `section.icons`): en `cintas` (`DressCodeRibbons.vue`) van el vestido sobre DAMAS y el traje sobre CABALLEROS, en SVG en línea de 3.4 rem con `--color-oro`. Entran escalonados como los listones.
- **Monograma fino** (`MonogramFlourish`, `variant: 'fine' | 'flourish'`, por defecto `fine`):
  - Iniciales en `--monogram-caps-font` (o `--font-caps`) de peso 400, espaciadas.
  - Debajo, un filete de 0.4 con un rombo, en `--monogram-color` (o `--color-primary`).
  - El monograma con floreos de antes sigue como `flourish`. Solo lo usa la portada `sobre-forro`, con el nombre ya debajo, sin encimarse.
- **Lacre y estampilla en foto en diseños de Nueva York**: la confirmación `tarjeta-rsvp` (`RsvpReplyCard`) acepta `imagen_lacre` (`decor.seal`) y la dedicatoria `postal` acepta `imagen_estampilla` (`decor.stamp` → `--postal-stamp` + `data-stamp`; el timbre muestra la imagen a color).
- **Postal en otra paleta**: la tinta (`--postal-ink`, `--postal-ink-soft`), las rayas (`--postal-stripe-a`, `--postal-stripe-b`) y el botón (`--postal-button`) son variables con los valores de Nueva York de respaldo (Ximena no cambia). `themes/seda/theme.css` las toma de la paleta en `.section--dedications--postal`; se declaran en la sección y no en `.dedication`, porque ahí se redefinen los tokens.
- **Todo derecho en diseños que se mecen**: con `data-straight`, los colgantes de hotel (`HotelsHangers`) quedan quietos, porque son tarjetas grandes y moverlas costaba 12 MB de capas. El cordón (`NoKidsRope`) cambia el mecerse por `straight-bob`, que sube y baja 0.22 rem, siempre con «menos movimiento» respetado.

## Imagen para WhatsApp de papelería y QR en medallón (28-nov)

La imagen que el panel manda por WhatsApp («Enviar», `shareCardService` + `useShareCard`) tiene un diseño más, para cualquier tema: `tarjeta_diseno=papeleria` en el evento, o `shareCard: 'papeleria'` en el manifest del tema (`seda` lo trae). El de siempre (`sobre`, y el enmarcado con `tarjeta_marco`) no cambia: NAT y Alexa & Carlos salen idénticas pixel por pixel.

- **La tarjeta** (`drawStationeryCard`): la de respuesta (`tarjeta-rsvp`) dibujada en el lienzo. Papel de algodón (`effects/assets/textura-algodon.svg` en mosaico) con muesca y filete (`notchedPath`: los mismos arcos que `.paper-notched[data-fillet]`) y dos sombras, sobre `tarjeta_fondo` (si no, el papel de la paleta). Arriba, prendida con `tarjeta_sello` (si no, el lacre del tema). Letras de la invitación: versalitas (`caps`), caligrafía con el degradado del oro y serif en itálica; colores `paper`, `filete`/`borgona`, `primary-strong` y `primary`. El espacio se reparte por bloques, según lo que haya.
- **El QR como medallón** (`drawMedallion`): puntos redondos y ojos de anillo (`drawQr(…, 'round')`), en el degradado del oro (claro solo a medio camino, por los reflejos), sin halo ni placa, dentro de un borde de perlas.
- **Reglas medidas con jsQR**, el lector de la recepción. Se probó con 20 a 30 tokens al azar, en un cuadro de cámara de 640 × 480 a varias escalas, con desenfoque, reflejo, poca luz y giro:
  - Los puntos van de **medio módulo**: separados, uno de cada tres tokens fallaba al ver el QR grande.
  - **Corrección L y 170 px** (`QR_LEVEL`, `STATIONERY`): el enlace de producción cabe en la versión 3 (29 × 29) y se lee hasta a 0.30 de escala, donde el de siempre no se leía.
  - Las perlas van a 1.8 módulos del código; sin ellas se leía peor de lejos.
  - Un fondo con grabados (las peonías) no estorba.

## Tema `vino` (XV en borgoña, marfil y oro): papelería con piezas fotorrealistas

Todo global: cualquier tema lo pide por `variante`, opción o ranura; `vino` solo pone los valores en su manifest.

| Sección | `variante` | Componente | Idea |
|---|---|---|---|
| portada | `sobre-forro` + `costura`, `adornos`, `forro`, `encabezado`, `foto_tarjeta` | `HeroLinedEnvelope.vue` | Sobre vino en foto (ranuras `sobre_bolsa/solapa/forro/interior`), «Invitación» y fecha arriba; la tarjeta que sale lleva la foto en arco |
| música | `saxofon` | `MusicSax.vue` | Boleto con saxofón; el botón es un lacre (`lacre_play`, `lacre_pausa`) |
| bendición | `corona` | `BlessingCrown.vue` | Tarjeta con doble filete coronada por una tiara (`corona`); al pie, estrellas y lacre |
| fecha | `sobre-celeste` | `SaveTheDateCelestial.vue` | Sobre cerrado (`sobre_cerrado`) con la fecha y estrellas |
| ubicación | `boleto` | `LocationTicket.vue` | Un boleto perforado por lugar, cuadrícula día y hora |
| itinerario | `constelacion` | `ItineraryConstellation.vue` | Hilo de puntos, una estrella por momento y una tiara chica al final (`corona`) |
| vestimenta | `nota-clip` | `DressCodeClipped.vue` | Polaroid con una joya sobre terciopelo (`joya`) y nota prendida con clip |
| cuenta regresiva | `lacres` | `CountdownSeals.vue` | Los números sobre lacres |
| foto | `marco-oro` | `PhotoGilded.vue` | Arco con filete doble y un racimo de tres estrellas en volumen |
| galería | `clip` | `GalleryClip.vue` | Polaroids con clip, fila con imán |
| regalos | `estuche` | `GiftsCase.vue` | Título en arco sobre un estuche de regalo (`estuche`) con estrellas; tarjetas que giran |
| cierre | `sobre-marfil` | `ClosingIvoryEnvelope.vue` | Foto de despedida en arco (`imagen`) coronada por una tiara (`corona`) y sobre marfil con lacre |
| lluvia de sobres, hospedaje, confirmación | `perforado` | `skins.css` | Boletos perforados |
| dedicatoria | `carta` | `skins.css` | Hoja con lacre |

- **Tarjeta `perforado`** (`tarjeta`, `data-card='perforado'`): boleto con perforaciones, esquinas cóncavas y filete; ajustes `--perforation-*`.
- **Estrellas que caen** (`pagina,,petalos,estrellas`): `PetalDrift` usa las ranuras `estrella` y `estrella_cinco`; `petalos,NO` apaga las del tema.
- **Clima sin luna** (`clima,,sin_luna`): de noche, estrella o nube.
- **Piezas** (`themes/_shared/assets/`): `saxofon.webp` (CC0, `CREDITOS-vino.md`); `sobre-*`, `lacre-oro-*`, `clip-oro`, `estrella*-oro`, `tiara-oro`, `estuche-regalo` y `papel-grabado` se renderizan con `web/scripts/render-vino/` (Blender como librería y NumPy). Pesan de 3 a 55 KB.
- **Cómo hacer algo realista:** renderizar la pieza (o recortar una foto libre) y exponerla como ranura; el CSS o SVG de antes queda de respaldo sin la ranura.

### Efectos de movimiento (29-nov)

Globales: cualquier sección los pide en `efectos`; `vino` los reparte en su manifest. Solo transform y opacity; con «menos movimiento» todo está en su lugar y quieto, y lejos de la pantalla se pausan (`.is-idle`). Posiciones con semilla (`shootingStars` y `starShower` en `effectsService`). Toman las ranuras `estrella` y `estrella_cinco` (sin ellas, el destello dibujado).

| En el CSV | Id | Qué hace | Dónde vive |
|---|---|---|---|
| `estrellas_fugaces` | `shooting-stars` | Cada pocos segundos una estrella cruza en diagonal con su estela, detrás del contenido | `FabricAmbience` + `fabric.css` |
| `estallido_estrellas` | `star-burst` | Un solo estallido de 20 estrellas: al abrir el sobre (`sobre-forro`) o al llegar a la sección | `HeroLinedEnvelope` / `SectionShell` + `.fx-burst` en `effects.css` |
| `destello` | `metal-glint` | Un reflejo barre lacres, tiara, estuche y estrellas en foto (capa `.fx-glint` con máscara quieta de la misma imagen) | cada variante + `effects.css` |
| `lacre_estampado` | `seal-stamp` | El lacre cae grande y rebota (`data-fx-stamp`; en las pieles `perforado` y `carta`, su lacre dibujado) | `effects.css`, `skins.css` |
| `corona_desciende` | `crown-drop` | La tiara baja y se asienta (`data-fx-crown`) | `effects.css` |
| `entrada_alterna` | `slide-alternate` | Boletos de ubicación y hoteles entran de un lado y de otro (`data-fx-slide`) | `LocationTicket`, `HotelsSection` |
| `piezas_caen` | `drop-in` | Las polaroids caen una a una (`data-fx-drop`) | `GalleryClip` |
| `estrellas_estallan` | `star-pop` | Chispas al encenderse cada momento (`.is-on [data-fx-pop]`) | `ItineraryConstellation` |

Las entradas usan la directiva `v-reveal` en cada pieza: entran cuando la pieza se ve, no cuando asoma la sección. Un diseño nuevo se suma marcando su pieza con el atributo.

## Tema `rodeo` (cumple en rosa, 2-dic): efectos y detalles

Globales; `rodeo` los reparte en su manifest. Solo transform y opacity; con «menos movimiento» todo queda quieto y a la vista; lejos de la pantalla se pausan (`.is-idle`).

| En el CSV | Id | Qué hace | Dónde vive |
|---|---|---|---|
| `banderitas` | `pennants` | Guirnalda de nueve banderines (rosa, vichy, rosa pálido, cuero, rosa fuerte) de un cordón que se vence al centro; se despliegan al llegar y se mecen. En un panel el contenido baja 3.4 rem | `FabricAmbience` + `pennantRow` + `effects/rodeo.css` |
| `caballito` | `rocking-horse` | Caballito mecedor (`caballito-mecedor.svg`) entra por la esquina de abajo y se mece | `FabricAmbience` + `effects/rodeo.css` |
| `iconos_rodeo` · `franja_rodeo` | `rodeo-icons` · `rodeo-strip` | Los acomodos de `juguetes` y `franja_bebe` con sombrero, bota, herradura, moño, estrella y caballito (`RODEO_ICONS`) | `babyIcons(seed, n, names)` / `babyShelf(seed, names)` + CSS de `arrullo.css` |

- **Filete `pespunte`** (`filete=pespunte` → `stitch`): costura de guiones de 2 px que sigue el radio del panel, en `--color-filete` o el rosa de la paleta (`effects/options.css`).
- **Cosas que caen**: `petals: 'stars'` con `fallingStars` de dibujos (no solo estrellas): sombreros, moños, estrellas y herraduras.
- **Portada `sobre-vaquero`** con `star-burst`: el estallido reparte estrellas, moños, sombreros, herraduras y botas.
- **Franjas de vichy y lisas (como Nueva York)**: el manifest puede poner `blend: true` (lo mismo que `pagina,,difuminar`, sin tarjetas) y, por tipo de sección, `pattern` (estampado propio que gana sobre `sectionPattern`). Con `background` + `pattern: 'gingham'` la sección es una franja de vichy; sin fondo, va lisa sobre el color de la página. En `rodeo`: página marfil lisa y vichy rosa en portada, fecha, itinerario y fotos. La primera franja con fondo llega hasta arriba, sin espacio ni orilla superior (`InvitationRenderer`).
- **Portada `sobre-vaquero`, sobre de cuero**: papel rosa con orillas de cuero (pespunte, estoperoles, esquinas con conchas, flecos que se mecen), forro de vichy, moño con estrella de sheriff, placa de cuero con nombre y edad, foto redonda en reata trenzada y tarjeta que sale al abrir. Las solapas se doblan en 2D (`scaleY` 1 → 0 y 0 → -1), sin 3D: Safari pinta mal `rotateX` + `backface-visibility` bajo un `filter`. Adentro, foto en arco de cuero; la ranura `imagen_foto_abierta` (`open_photo`) pone otra foto (sin ella, la misma de la portada).
- **Itinerario `reata`** con `linea` (`timeline-fill`): reacciona al scroll como los otros itinerarios (`useTimelineProgress`): la reata se pinta de rosa al bajar y cada herradura, tenue hasta entonces, cae con rebote cuando la cuerda llega a ella. Sin el efecto, caen todas al aparecer.


## Tema `alberca` (pool party rosa, 7-dic): efectos y detalles

Globales; `alberca` los reparte en su manifest. Solo transform y opacity (y translate/rotate); con «menos movimiento» quedan quietos.

| En el CSV | Id | Qué hace | Dónde vive |
|---|---|---|---|
| `palmeras` | `palm-trees` | Palmeras rosas (clara alta y fucsia) en las dos orillas, meciéndose | `FabricAmbience` + `effects/pool.css` |
| `franja_alberca` | `pool-strip` | La alberca al pie con pelota y flamenco; el contenido le deja 6.2 rem | `components/ui/PoolBand.vue` |
| `reflejo_agua` | `water-light` | Red de luz del agua, muy tenue, que se desliza | `effects/pool.css` |
| `iconos_alberca` | `pool-icons` | Acomodo de `juguetes` con dona, lentes, chancla, pelota, traje de baño y moño (`POOL_ICONS`) | `FabricAmbience` |

- **Botón `inflable`** (`pagina,,botones`): píldora de plástico brillante (`effects/buttons.css`).
- **Diseños de sección:** `flotador` (portada), `lentes`, `toalla` (`texto` = horario), `escalerilla`, `traje-bano`, `arco-globos`, `pelotas` y la piel de confirmación `pulsera`.
- **Imagen para WhatsApp `alberca`** (`tarjeta_diseno`): palmeras, alberca y el QR en un flotador (`drawPoolCard` en `shareCardService.ts`). Leída con jsQR en 30 de 30 enlaces al azar, a tamaño completo y a la mitad.
- **Dibujos** en `themes/_shared/assets`: `palmera`, `palmera-clara`, `flamenco-inflable`, `pelota-playa`, `escalerilla`, `dona-inflable`, `lentes-corazon`, `chancla`, `traje-bano` (SVG propios).

## Sobre de alberca y playa (7-dic)

Portada `sobre-alberca` (7-dic): sobre apaisado con la fiesta impresa en la solapa, sello de lacre con la inicial y la foto asomando, sobre mármol; al abrir entra `flotador` con detalles de playa. Efectos nuevos `calcomanias_playa` (`beach-stickers`), `sol_playa` (`beach-sun`) y `convertible`; diez dibujos propios en `_shared/assets` (sin marcas). Desde el 7-dic la foto del sobre cerrado va redonda (aro de flotador) en la esquina de abajo a la derecha y, al abrir, se guarda en el sobre (capas interior → foto → bolsillo → solapa; la de la esquina vuela y cambia por la de adentro con `opacity`).

Reestructura «pool party & spa» (7-dic): pantalla del sobre con título arriba, foto recortada hacia la festejada y adornos repartidos con aire; capas que siguen al dedo (`usePointerLayers` + `parallaxService`); portada abierta con fotos en capas que se cambian al tocar; galería `capas-globos` (abanico con `deckService`, puntos y arrastre); frase `spa` (letrero que cuelga, `headlineService` separa el arranque); cinco calcomanías de spa en `beach-stickers`; más aire en el tema (`--section-padding-block: var(--space-5)`).

## Tema `miami` (XV en rosa de fiesta, 21-dic): diseños y piezas

Sale de `seda` (mismos diseños de sección y portada `sobre-forro`). Todo es global: cualquier tema puede pedirlo. Solo transform y opacity; con «menos movimiento» la bola queda en su primer cuadro y el neón, encendido; lejos de la pantalla se pausa (`.section.is-idle`).

| Sección | Diseño | Componente | Qué hace |
|---|---|---|---|
| fecha | `bola-espejos` | `SaveTheDateDisco.vue` | Copas que brindan, frase (`texto`), día de la semana y DD / MM / AA apilados en serif enorme (`numericDateParts`), y una bola de espejos que gira: tira de 8 cuadros (`bola-espejos-rosa-giro.webp`) movida con `steps()` y `translateX`. `titulo` es un rótulo opcional. Ranura `bola_giro` (`imagen_bola_giro`) |
| cuenta regresiva | `arco` | `CountdownArc.vue` | «Faltan» y el reloj grande (días : horas : min : seg) sobre una colina de papel que llega a la orilla de la sección (margen negativo igual al relleno lateral) |
| cierre | `neon` | `ClosingNeon.vue` | Foto a sangre con velo, una bola colgando de un hilo que se mece y el título en tubo de neón (`::after` con `data-neon`: solo cambia su opacity al entrar a la vista). Ranura `bola` (`imagen_bola`) |
| cierre | `retrato` | `ClosingPortrait.vue` | Cierre limpio: la foto entera (`imagen` o la de portada, 2:3) sin velo, bola ni neón y, debajo, sobre el papel de la página, el título en letra de pluma y el texto en versalitas. Nada se mueve |

- **`ChampagneToast.vue`** (`components/ui`): dos copas de línea fina que brindan, con una chispa que titila; toma `currentColor`.
- **Bendición `vellum`, campo `memoria`:** un grupo con `memoria,SI` sale aparte (nunca se junta con otro del mismo rol), con una ✦ (`aria-hidden`) y nombres en cursiva más suaves; es un homenaje a quien ya no está. La config trae `memorial: true` solo en ese grupo.
- **Piezas** (`themes/_shared/assets/`, de `web/scripts/render-miami/`): `bola-espejos-rosa-sola`, `bola-espejos-rosa-giro`, `bolas-colgantes` (`adorno_arriba`: cadena de perlitas en festones con bolas; repite en horizontal), `forro-espejos` (**máscara**: `sobre-forro` solo lee su alfa y la tiñe con la paleta) y `papel-perla` (fondo de página en mosaico de 256 px). Los eventos las copian a su `media/` (ver `eventos/xv-vane/armar.py`).
- **Con una sola ubicación**, `bolsillo` no muestra la etiqueta ni la hora (solo con dos o más): van en el `titulo`.
- **Trampa:** el servidor de desarrollo de PHP atiende de uno en uno; una petición lenta al clima (servicio externo) traba todo lo demás en las capturas.

## Tema `cabina` (save the date vintage, 23-dic): diseños y piezas

| Variante | Sección | Qué hace | Ranuras |
|---|---|---|---|
| `cabina` | portada | Marco con ranura que imprime una tira en blanco y negro; al tocar, collage por capas. Fecha `DD.MM.AA`, «Save the Date» (o `subtitulo`) e iniciales sobre el relicario | `marco`, `lazo`, `lazo_largo`, `ovalo`, `liston`, `alcatraz`, `relicario`, `tira_1..3` |
| `caligrafia` | ubicación | Lugar en letra de pluma, sin tarjetas | — |
| `hoja` | fecha | Mes en una hoja con moño y el día en un corazón relleno (`--color-contador`); `hora,NO` guarda el día completo | `lazo` |
| `odometro` | cuenta regresiva | Una línea `d:hh:mm:ss`; solo gira el dígito que cambia (`OdometerDigit`) | — |
| `tiras` | galería | Fotos a color en dos tiras de cabina, con visor | — |
| `carta` | frase | Texto largo repartido por renglones: apertura, destacado en caligrafía, cuerpo y cierre en versalitas | — |
| `querubines` | cierre | Dibujo de línea, texto, despedida y nombres | `querubines` |

Colores propios del tema: `caligrafia`, `contador` y `tinta_suave` (bloque `colores`). Piezas: `marco-barroco`, `mono-marfil`,
`mono-olivo`, `liston-saten-{marfil,olivo}`, `ovalo-perlas-{marfil,olivo}`, `alcatraces-crema`, `relicario-oro` y
`querubines.svg`. Salvo los querubines y el óvalo (Blender, `ovalo.py`; lo pidió el usuario en las dos paletas), son fotografías recortadas (`web/scripts/render-cabina/`, con créditos). Para cambiar una pieza en un evento, se copia a su `media/` y se pone en `imagen_<ranura>`.
