import os, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
os.chdir(HERE)
dest = os.path.join(HERE, '..', '..', 'src', 'themes', '_shared', 'assets', '')
def clean(im):
    """Quita el velo parejo que deja la sombra sobre el plano invisible."""
    a = np.asarray(im).astype(float)
    al = a[..., 3]
    edge = np.concatenate([al[0], al[-1], al[:, 0], al[:, -1]])
    floor = np.percentile(edge, 98) + 3
    al = np.clip((al - floor) * 255 / (255 - floor), 0, 255)
    a[..., 3] = al
    a[al == 0] = 0
    return Image.fromarray(a.astype(np.uint8), 'RGBA')
def save(src, name, width, q, shadow=False, trim=False):
    im = Image.open('render/%s.png' % src).convert('RGBA')
    if shadow: im = clean(im)
    if trim:
        box = im.getchannel('A').point(lambda v: 255 if v > 3 else 0).getbbox()
        im = im.crop(box)
    im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    im.save(dest + name + '.webp', quality=q, alpha_quality=90, method=6)
    print(name, im.size, os.path.getsize(dest + name + '.webp'))
for n in ['bolsa', 'solapa', 'forro']:
    save('sobre-vino-' + n, 'sobre-vino-' + n, 960, 76)
save('sobre-vino-interior', 'sobre-vino-interior', 640, 70)
save('sobre-vino-cerrado', 'sobre-vino-cerrado', 900, 76)
save('sobre-marfil', 'sobre-marfil', 900, 76)
for n, w in [('liso', 360), ('play', 360), ('pausa', 360)]:
    save('lacre-' + n, 'lacre-oro-' + n, w, 82, shadow=True)
save('clip-oro', 'clip-oro', 110, 86, shadow=True)
save('estrella-oro', 'estrella-oro', 120, 84, shadow=True, trim=True)
save('estrella5-oro', 'estrella5-oro', 120, 84, shadow=True, trim=True)
save('tiara-oro', 'tiara-oro', 560, 80, trim=True)
save('estuche', 'estuche-regalo', 520, 80, trim=True)
