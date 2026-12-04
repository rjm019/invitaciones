"""Pasa los renders de render/ a webp transparentes en src/themes/_shared/assets/ (peso justo)."""
import os

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
os.chdir(HERE)
dest = os.path.join(HERE, '..', '..', 'src', 'themes', '_shared', 'assets', '')


def save(piece, width, q, trim=False):
    im = Image.open('render/buganvilia-%s.png' % piece).convert('RGBA')
    if trim:
        box = im.getchannel('A').point(lambda v: 255 if v > 3 else 0).getbbox()
        im = im.crop(box)
    im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    path = dest + 'buganvilia-%s.webp' % piece
    im.save(path, quality=q, alpha_quality=88, method=6)
    print(piece, im.size, os.path.getsize(path))


# Tamaños = lo que se muestra (con el doble de píxeles para pantallas retina).
save('esquina', 560, 80)       # 8.5 rem en escritorio
save('guirnalda', 1500, 78)    # franja a lo ancho (proporción 100:24)
save('ramita', 420, 80, trim=True)
save('bractea', 200, 82, trim=True)
save('arco', 640, 80)
