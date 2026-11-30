# Piezas fotorrealistas del tema `vino`

Lacres, sobres, clip, estrellas, la tiara y el estuche de regalo se renderizan con Blender como librería (`bpy`); el papel
grabado, con NumPy. Los renders van a `render/` (ignorado) y `exportar.py` deja los webp en
`src/themes/_shared/assets/`.

    uv venv --python 3.11 /tmp/vino && uv pip install --python /tmp/vino/bin/python "bpy==4.2.0" pillow numpy
    # La letra del lacre: PinyonScript-Regular.ttf (OFL, google/fonts) en fuentes/
    /tmp/vino/bin/python lacre.py && /tmp/vino/bin/python piezas.py && /tmp/vino/bin/python sobre.py
    /tmp/vino/bin/python joyas.py          # tiara-oro y estuche-regalo
    /tmp/vino/bin/python exportar.py && /tmp/vino/bin/python papel.py

El lacre con la inicial de un evento es `lacre.py lacre-b` (queda en la media del evento, no aquí).
