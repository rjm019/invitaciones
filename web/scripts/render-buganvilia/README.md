# Buganvilias del tema `buganvilia`

Brácteas de papel fino en fiusha (tres por flor), florecitas crema, hojas y ramas con espinas, renderizadas con Blender como
librería (`bpy`). Reusa la escena de `../render-vino/comun.py`. Los renders van a `render/` (ignorado) y `exportar.py`
deja los webp transparentes en `src/themes/_shared/assets/` (`buganvilia-esquina`, `-guirnalda`, `-ramita`, `-bractea`, `-arco`).

`bpy` no tiene rueda para Linux arm64, así que en Mac con Apple Silicon se corre en una imagen amd64 (emulada, ~1 a 4 min por pieza):

    docker build --platform linux/amd64 -t buganvilia-render - <<'DOCKERFILE'
    FROM python:3.11-slim
    RUN apt-get update && apt-get install -y --no-install-recommends libxi6 libxrender1 libxfixes3 libxxf86vm1 libxkbcommon0 libsm6 libgl1 libegl1 libgomp1
    RUN pip install --default-timeout=300 --retries 8 bpy==4.2.0 pillow numpy
    DOCKERFILE
    docker run --rm --platform linux/amd64 -v "$PWD/..":/w -w /w/scripts/render-buganvilia buganvilia-render \
      sh -c "python buganvilia.py [esquina guirnalda ramita bractea arco] && python exportar.py"

`adorno_arriba` busca el archivo en la **media del evento**: hay que copiar `buganvilia-guirnalda.webp` ahí (lo hace el `armar.py` de `boda-jose-maria`).
