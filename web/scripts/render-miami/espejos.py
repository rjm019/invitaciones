"""Bola de espejos rosa (tema `miami`), sin Blender: se traza con NumPy un rayo por píxel sobre una
esfera de espejitos planos (24 columnas x 12 anillos, con su junta oscura). Cada espejo refleja un
«cuarto» procedural: degradado rosa, luz principal arriba a la izquierda y destellos blancos
repartidos al azar; por eso cada espejo se ve distinto y, al girar, centellean.

El giro de `giro` cierra exacto: la bola gira lo que mide una columna (15°) en 8 cuadros, y
como la rejilla de espejos se repite cada 15°, el cuadro 9 es el 1.

    docker run --rm -v "$PWD":/w -w /w/web/scripts/render-miami miami-render \
      python espejos.py [sola giro guirnalda forro]

Salen webp transparentes a `src/themes/_shared/assets/` (peso justo; ver `exportar` al final).
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
os.chdir(HERE)
DEST = os.path.join(HERE, '..', '..', 'src', 'themes', '_shared', 'assets', '')

SEG, RINGS = 24, 12
D_PHI = 2 * np.pi / SEG
D_LAT = np.pi / RINGS


def unit(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


KEY = unit((-0.55, 0.60, 0.58))    # luz principal: arriba a la izquierda, de frente
FILL = unit((0.75, -0.15, 0.45))   # relleno suave por la derecha
DEEP = np.array((0.62, 0.16, 0.36))
MID = np.array((1.0, 0.58, 0.76))
GLINT = np.array((1.0, 0.94, 0.97))
GROUT = np.array((0.62, 0.30, 0.44))


def hash3(a, b, c, seed):
    h = np.sin(a * 127.1 + b * 311.7 + c * 74.7 + seed * 17.3) * 43758.5453
    return h - np.floor(h)


def room(rx, ry, rz, seed):
    """Lo que ve un espejo cuando refleja la dirección (rx, ry, rz): un color por píxel, (K, 3)."""
    t = np.clip(0.5 + 0.5 * ry, 0, 1)
    key = np.clip(rx * KEY[0] + ry * KEY[1] + rz * KEY[2], 0, 1) ** 9 * 1.15
    fill = np.clip(rx * FILL[0] + ry * FILL[1] + rz * FILL[2], 0, 1) ** 7 * 0.45
    h = hash3(np.floor(rx / 0.40 + 0.37), np.floor(ry / 0.40 + 0.37), np.floor(rz / 0.40 + 0.37), seed)
    mosaic = 1 + (h - 0.5) * 0.75
    glint = np.clip((h - 0.70) / 0.3, 0, 1) ** 1.3 * 1.6
    out = np.empty((rx.shape[0], 3), np.float32)
    for k in range(3):
        base = DEEP[k] * (1 - t) + MID[k] * t
        out[:, k] = base * mosaic + key * GLINT[k] + fill * MID[k] + glint * GLINT[k]
    return out


def ball(n, theta=0.0, seed=3, ss=2):
    """Bola de n x n px (RGBA); `theta` la gira alrededor del eje vertical."""
    m = n * ss
    ax = ((np.arange(m, dtype=np.float32) + 0.5) / m * 2 - 1)
    x = np.broadcast_to(ax[None, :], (m, m))
    y = np.broadcast_to(-ax[:, None], (m, m))
    inside = (x * x + y * y) <= 1
    X, Y = x[inside], y[inside]
    Z = np.sqrt(np.maximum(1 - X * X - Y * Y, 0))

    c, sn = np.float32(np.cos(theta)), np.float32(np.sin(theta))
    xb = X * c - Z * sn      # a la «bola» (giro -theta)
    zb = X * sn + Z * c
    phi = np.arctan2(xb, zb)
    lam = np.arcsin(np.clip(Y, -1, 1))
    j = np.floor(phi / D_PHI)
    i = np.clip(np.floor((lam + np.pi / 2) / D_LAT), 0, RINGS - 1)
    phic = (j + 0.5) * D_PHI
    lamc = -np.pi / 2 + (i + 0.5) * D_LAT
    cl = np.cos(lamc)
    tbx, tby, tbz = cl * np.sin(phic), np.sin(lamc), cl * np.cos(phic)
    tnx, tny, tnz = tbx * c + tbz * sn, tby, -tbx * sn + tbz * c
    # Espejo apenas curvo: un degradado chico dentro de cada espejo.
    ux, uy, uz = tnx + 0.28 * (X - tnx), tny + 0.28 * (Y - tny), tnz + 0.28 * (Z - tnz)
    inv = 1 / np.sqrt(ux * ux + uy * uy + uz * uz)
    ux, uy, uz = ux * inv, uy * inv, uz * inv
    mirror = room(2 * uz * ux, 2 * uz * uy, 2 * uz * uz - 1, seed)
    mirror *= (0.92 + 0.13 * hash3(i, i * 0 + 1, i * 0 + 2, seed))[:, None]

    gap = 0.013
    du = (phi - phic) * np.cos(lam)
    hu = D_PHI / 2 * cl
    tile = (np.abs(du) < hu - gap) & (np.abs(lam - lamc) < D_LAT / 2 - gap)
    lit = np.clip(X * KEY[0] + Y * KEY[1] + Z * KEY[2], 0, 1)
    grout = GROUT[None, :] * (0.55 + 0.45 * lit)[:, None]
    col = np.where(tile[:, None], mirror, grout) * (0.82 + 0.18 * Z)[:, None]
    col = 1 - np.exp(-1.9 * col)

    rgba = np.zeros((m, m, 4), np.uint8)
    rgba[inside, :3] = (np.clip(col, 0, 1) * 255).astype(np.uint8)
    rgba[inside, 3] = 255
    # Se reduce premultiplicada: el borde no se tiñe con el negro de afuera.
    im = Image.fromarray(rgba, 'RGBA').convert('RGBa').resize((n, n), Image.LANCZOS)
    return im.convert('RGBA')


def shadowed(b, canvas, dia, off=(0.05, 0.07), blur=0.045, opacity=0.30):
    """La bola de `dia` px al centro de un lienzo `canvas` con una sombra suave hacia abajo."""
    out = Image.new('RGBA', (canvas, canvas), (0, 0, 0, 0))
    cx = cy = canvas / 2
    sh = Image.new('L', (canvas, canvas), 0)
    sx, sy = cx + off[0] * dia, cy + off[1] * dia
    ImageDraw.Draw(sh).ellipse((sx - dia * 0.47, sy - dia * 0.47, sx + dia * 0.47, sy + dia * 0.47),
                               fill=int(255 * opacity))
    sh = sh.filter(ImageFilter.GaussianBlur(blur * dia))
    tint = Image.new('RGBA', (canvas, canvas), (118, 40, 78, 0))
    tint.putalpha(sh)
    out.alpha_composite(tint)
    bb = b.resize((dia, dia), Image.LANCZOS)
    out.alpha_composite(bb, (int(cx - dia / 2), int(cy - dia / 2)))
    return out


def save(im, name, q=80, aq=85):
    path = DEST + name
    im.save(path, 'WEBP', quality=q, alpha_quality=aq, method=6)
    print(name, im.size, os.path.getsize(path) // 1024, 'KB')


# ------------------------------------------------------------------ piezas
def piece_colgante():
    """La bola sola, sin sombra: cuelga de un hilo sobre una foto (el cierre)."""
    save(ball(300, 0.6, 5), 'bola-espejos-rosa-sola.webp', 82)


def piece_giro(fr=256, frames=8):
    """Tira horizontal de `frames` cuadros: un giro de 15° (una columna de espejos), sin costura."""
    strip = Image.new('RGBA', (fr * frames, fr), (0, 0, 0, 0))
    for k in range(frames):
        b = ball(fr * 2, k * D_PHI / frames, 3)
        strip.alpha_composite(shadowed(b, fr, int(fr * 0.76), off=(0.03, 0.05), blur=0.03, opacity=0.24), (k * fr, 0))
    save(strip, 'bola-espejos-rosa-giro.webp', 74, 80)


def star4(d, cx, cy, r, fill, outline=None):
    pts = []
    for k in range(8):
        a = k * np.pi / 4 - np.pi / 2
        rad = r if k % 2 == 0 else r * 0.22
        pts.append((cx + rad * np.cos(a), cy + rad * np.sin(a)))
    d.polygon(pts, fill=fill, outline=outline)


def piece_guirnalda(W=1400, H=336):
    """Cadena plateada en dos festones, de la que cuelgan bolas de espejos; empalma al repetirse.
    La mitad queda sobre la división (el adorno se centra en ella), así que la cadena va a media altura."""
    k = 2
    im = Image.new('RGBA', (W * k, H * k), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    y0, sag, span = 150, 40, 700

    def chain_y(x):
        t = (x % span) / span
        return y0 + sag * 4 * t * (1 - t)

    # La cadena: perlitas plateadas cada 14 px, con su sombrita.
    for x in range(0, W + 1, 14):
        y = chain_y(x)
        d.ellipse(((x - 3.4) * k, (y - 3.0) * k, (x + 3.4) * k, (y + 4.2) * k), fill=(150, 112, 132, 120))
        d.ellipse(((x - 3.4) * k, (y - 3.8) * k, (x + 3.4) * k, (y + 3.0) * k), fill=(236, 224, 230, 255),
                  outline=(176, 140, 158, 255))
        d.ellipse(((x - 1.6) * k, (y - 2.6) * k, (x + 0.4) * k, (y - 0.8) * k), fill=(255, 255, 255, 255))
    balls = [  # (x, diámetro, largo del hilo, semilla)
        (130, 64, 18, 5), (350, 112, 22, 3), (560, 44, 14, 9),
        (830, 56, 16, 7), (1050, 116, 22, 4), (1270, 76, 18, 6),
    ]
    for x, dia, cord, seed in balls:
        cy = chain_y(x) + cord + dia / 2
        d.line((x * k, chain_y(x) * k, x * k, (cy - dia / 2) * k), fill=(190, 160, 176, 255), width=2 * k)
        b = ball(dia * k, seed * 0.9, seed, ss=2)
        im.alpha_composite(b, (int((x - dia / 2) * k), int((cy - dia / 2) * k)))
        # el casquete plateado por donde cuelga
        cr = max(2.6, dia * 0.055)
        d.ellipse(((x - cr) * k, (cy - dia / 2 - cr * 0.6) * k, (x + cr) * k, (cy - dia / 2 + cr * 1.1) * k),
                  fill=(228, 214, 222, 255), outline=(170, 136, 152, 255))
    for x, y, r in [(60, 95, 9), (250, 120, 6), (470, 100, 8), (700, 85, 7), (905, 118, 6),
                    (1160, 96, 9), (1340, 124, 6), (600, 230, 6), (1190, 260, 6), (60, 215, 5)]:
        star4(d, x * k, y * k, r * k, (255, 250, 252, 255), (214, 150, 176, 255))
    out = im.resize((W, H), Image.LANCZOS)
    save(out, 'bolas-colgantes.webp', 78, 85)


def piece_forro(n=256, cell=16):
    """Máscara del forro del sobre: mosaico de espejitos con distinta opacidad y junta transparente.
    `sobre-forro` usa solo el alfa (el CSS lo tiñe con la paleta); repite sin costura."""
    g = n // cell
    rng = np.random.default_rng(11)
    tones = rng.random((g, g)) ** 1.4
    alpha = np.zeros((n, n))
    yy, xx = np.mgrid[0:cell, 0:cell] / (cell - 1)
    for gy in range(g):
        for gx in range(g):
            a = 0.16 + 0.72 * tones[gy, gx]
            tile = np.clip(a + (xx * 0.5 + yy * 0.5 - 0.5) * 0.22, 0, 1)
            tile[-2:, :] = 0   # la junta: abajo y a la derecha
            tile[:, -2:] = 0
            alpha[gy * cell:(gy + 1) * cell, gx * cell:(gx + 1) * cell] = tile
    rgba = np.zeros((n, n, 4), np.uint8)
    rgba[..., :3] = 255
    rgba[..., 3] = (alpha * 255).astype(np.uint8)
    im = Image.fromarray(rgba, 'RGBA')
    path = DEST + 'forro-espejos.webp'
    im.save(path, 'WEBP', quality=80, alpha_quality=90, method=6)
    print('forro-espejos.webp', im.size, os.path.getsize(path) // 1024, 'KB')


PIECES = {'sola': piece_colgante, 'giro': piece_giro, 'guirnalda': piece_guirnalda, 'forro': piece_forro}

if __name__ == '__main__':
    for name in (sys.argv[1:] or list(PIECES)):
        PIECES[name]()
