"""Recortes de render/ → webp en los adornos compartidos (ancho al doble de lo que se ve)."""
import os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
DEST = os.path.join(HERE, '..', '..', 'src', 'themes', '_shared', 'assets')


def save(src, name, width, quality, trim=True):
    im = Image.open(os.path.join(HERE, 'render', src + '.png')).convert('RGBA')
    if trim:
        im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 3 else 0).getbbox())
    im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    out = os.path.join(DEST, name + '.webp')
    im.save(out, quality=quality, alpha_quality=88, method=6)
    print(name, im.size, os.path.getsize(out))


save('marco', 'marco-barroco', 540, 72)
save('mono_marfil', 'mono-marfil', 340, 80)
save('mono_olivo', 'mono-olivo', 340, 80)
save('liston_marfil', 'liston-saten-marfil', 520, 78)
save('liston_olivo', 'liston-saten-olivo', 520, 78)
save('ovalo_salvia', 'ovalo-perlas-marfil', 560, 76)
save('ovalo_olivo', 'ovalo-perlas-olivo', 560, 76)
save('alcatraz', 'alcatraces-crema', 440, 80)
save('relicario', 'relicario-oro', 440, 80)
