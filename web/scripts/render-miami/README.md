# Piezas del tema `miami`

La bola de espejos rosa, la guirnalda, el forro del sobre y el papel perla se generan con NumPy y Pillow (sin Blender): la
bola es una esfera de 24 x 12 espejitos planos trazada rayo por píxel contra un «cuarto» procedural (degradado rosa, luz
principal arriba a la izquierda y destellos blancos al azar). Dejan los webp en `src/themes/_shared/assets/`.

    docker build -t miami-render - <<'DOCKERFILE'
    FROM python:3.11-slim
    RUN pip install --no-cache-dir numpy pillow
    DOCKERFILE
    docker run --rm -v "$PWD":/w -w /w/web/scripts/render-miami miami-render python espejos.py   # sola giro guirnalda forro
    docker run --rm -v "$PWD":/w -w /w/web/scripts/render-miami miami-render python papel.py

| Pieza | Archivo | Para qué |
|---|---|---|
| `sola` | `bola-espejos-rosa-sola.webp` (300 px) | El lacre de la portada, la bendición, el programa y la confirmación (`imagen_lacre`), la estampilla de la dedicatoria y la bola que cuelga en el cierre `neon` (ranura `bola`) |
| `giro` | `bola-espejos-rosa-giro.webp` (8 cuadros de 256 px en una tira) | La bola que gira en la fecha `bola-espejos` (ranura `bola_giro`). Gira 15°, lo que mide una columna de espejos: el cuadro 9 es el 1, sin costura |
| `guirnalda` | `bolas-colgantes.webp` (1400 x 336) | `adorno_arriba`: cadena de perlitas en dos festones con bolas colgando; empalma al repetirse en horizontal |
| `forro` | `forro-espejos.webp` (256) | El forro de `sobre-forro` (`imagen_forro`): **máscara** (solo cuenta el alfa; el CSS la tiñe con la paleta) de espejitos con opacidad distinta |
| `papel.py` | `papel-perla.webp` (512) | Fondo de la página (`pagina,fondo` con `fondo_mosaico` 256): nubes rosa muy suaves, asomo de lavanda y grano fino |

Los eventos que las usen deben copiarlas a su `media/` (`adorno_arriba`, el fondo y el lacre buscan ahí; ver `eventos/xv-vane/armar.py`).
Semillas fijas: la misma imagen cada vez.
