# Piezas del tema `cabina`

Marco dorado, moños y listón de satén, alcatraces y relicario, recortados de **fotografías reales** con
licencia libre (`CREDITOS-cabina.md`). Sin sombra: la pone el CSS.

`recortar.py` baja las fotos a `render/fotos/` y deja los recortes en `render/` (ignorado); `exportar.py` los pasa a webp
en `src/themes/_shared/assets/`.

    docker run --rm -v "$PWD/web":/w -w /w/scripts/render-cabina -v cabina-u2net:/root/.u2net img-tool:local python3 recortar.py
    docker run --rm -v "$PWD/web":/w -w /w/scripts/render-cabina miami-render python exportar.py

El óvalo plisado es un render de Blender (imagen `buganvilia-render`, `--platform linux/amd64`, `python ovalo.py`).

`img-tool:local` trae `rembg`, numpy y scipy. Si cambia una pieza de la versión olivo, volver a correr el `armar.py` del
evento para copiarla a su `media/`.
