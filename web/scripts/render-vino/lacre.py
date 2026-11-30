"""Sellos de lacre dorado: reborde irregular, fondo estampado, laurel y letra o signo en relieve."""
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from comun import *  # noqa: E402,F401,F403

N = 900
HALF = 1.2


def relief(kind):
    S = 2
    n = N * S
    im = Image.new('L', (n, n), 0)
    d = ImageDraw.Draw(im)

    def p(x, y):
        return ((x + HALF) / (2 * HALF) * n, (HALF - y) / (2 * HALF) * n)

    def leaf(cx, cy, ang, ln, wd, val=210):
        pts = []
        for i in range(41):
            t = i / 40
            w = math.sin(math.pi * t) ** 0.8 * wd
            pts.append((t * ln, w))
        pts += [(x, -w) for x, w in reversed(pts)]
        c, s = math.cos(ang), math.sin(ang)
        d.polygon([p(cx + x * c - y * s, cy + x * s + y * c) for x, y in pts], fill=val)
        d.line([p(cx, cy), p(cx + ln * .85 * c, cy + ln * .85 * s)], fill=110, width=int(n * .0022))

    # Anillo de perlas junto a la pared del fondo.
    for i in range(64):
        a = i / 64 * math.tau
        x, y = p(0.585 * math.cos(a), 0.585 * math.sin(a))
        r = n * 0.0062
        d.ellipse([x - r, y - r, x + r, y + r], fill=200)
    # Dos ramas de laurel desde abajo.
    big = kind == 'liso'
    if not big:
        for side in (-1, 1):
            R = 0.45
            a0, a1 = math.radians(-82), math.radians(52)
            stem = []
            for i in range(60):
                a = a0 + (a1 - a0) * i / 59
                stem.append(p(side * R * math.cos(a), R * math.sin(a)))
            d.line(stem, fill=170, width=int(n * .0065))
            for i in range(8):
                a = a0 + (a1 - a0) * (i + .6) / 8.4
                x, y = side * R * math.cos(a), R * math.sin(a)
                tang = math.atan2(math.cos(a), -side * math.sin(a))
                scale = 1 - i * 0.045
                for off in (0.62, -0.62):
                    leaf(x, y, tang + off * side, 0.135 * scale, 0.033 * scale)
            leaf(side * R * math.cos(a1), R * math.sin(a1),
                 math.atan2(math.cos(a1), -side * math.sin(a1)), 0.11, 0.024)
        x, y = p(0, -0.45)
        r = n * 0.017
        d.ellipse([x - r, y - r, x + r, y + r], fill=235)

    if kind.startswith('letra:'):
        text = kind.split(':', 1)[1]
        size = int(n * (0.30 if len(text) == 1 else 0.22))
        font = ImageFont.truetype(os.path.join(HERE, 'fuentes', 'PinyonScript-Regular.ttf'), size)
        box = d.textbbox((0, 0), text, font=font, stroke_width=int(n * .0035))
        d.text((n / 2 - (box[0] + box[2]) / 2, n / 2 - (box[1] + box[3]) / 2), text, font=font,
               fill=255, stroke_width=int(n * .0035), stroke_fill=255)
    elif kind == 'play':
        d.polygon([p(-0.13, 0.22), p(-0.13, -0.22), p(0.24, 0.0)], fill=255)
    elif kind == 'pausa':
        for x0 in (-0.17, 0.06):
            d.rounded_rectangle([p(x0, 0.21), p(x0 + 0.11, -0.21)], radius=n * .012, fill=255)

    soft = im.filter(ImageFilter.GaussianBlur(n * 0.0028)).resize((N, N), Image.LANCZOS)
    dome = im.filter(ImageFilter.GaussianBlur(n * 0.009)).resize((N, N), Image.LANCZOS)
    return (np.asarray(soft, float) * .65 + np.asarray(dome, float) * .35) / 255.0


def seal(kind, seed, out, size=640):
    rng = np.random.default_rng(seed)
    NR, NA = 520, 900
    a1 = np.linspace(-math.pi, math.pi, NA, endpoint=False)
    u1 = np.linspace(0, 1, NR) ** 0.92
    A, U = np.meshgrid(a1, u1)
    edge = np.ones_like(A) * 0.955
    for k, amp in ((2, .018), (3, .030), (4, .016), (5, .022), (7, .012), (11, .005)):
        edge += amp * np.sin(k * A + rng.uniform(0, math.tau))
    u = U
    X, Y = U * edge * np.cos(A), U * edge * np.sin(A)

    def sample(img):
        fx = np.clip((X + HALF) / (2 * HALF) * (N - 1), 0, N - 1.001)
        fy = np.clip((HALF - Y) / (2 * HALF) * (N - 1), 0, N - 1.001)
        x0, y0 = fx.astype(int), fy.astype(int)
        dx, dy = fx - x0, fy - y0
        return (img[y0, x0] * (1 - dx) * (1 - dy) + img[y0, x0 + 1] * dx * (1 - dy)
                + img[y0 + 1, x0] * (1 - dx) * dy + img[y0 + 1, x0 + 1] * dx * dy)

    def noise(scale, s):
        g = np.random.default_rng(seed * 31 + s).random((scale, scale))
        return sample(np.asarray(Image.fromarray((g * 255).astype(np.uint8)).resize((N, N), Image.BICUBIC), float) / 255 - .5)

    cx, cy = rng.uniform(-.02, .02, 2)
    Rc = np.hypot(X - cx, Y - cy)
    floor = 0.13
    # Reborde: cordón redondeado que cae a la orilla; el fondo se corta en seco.
    lip_in = 0.655 + 0.008 * np.sin(3 * A + 1.3)
    t = np.clip((Rc - lip_in) / np.maximum(edge - lip_in, 1e-3), 0, 1)
    crest = 0.34 + 0.034 * np.sin(2 * A + rng.uniform(0, 6)) + 0.022 * np.sin(5 * A + rng.uniform(0, 6))
    bead = floor * (1 - t) + (crest - floor * 0.5) * np.sin(np.pi * np.clip(t * 0.8 + 0.17, 0, 1)) ** 0.8
    h = np.where(Rc < lip_in, floor, floor + (bead - floor) * smoothstep(0.0, 0.2, t))
    h *= np.sqrt(np.clip(1 - (1 - np.clip((1 - u) / 0.12, 0, 1)) ** 2, 0, 1)) * 0.985 + 0.015
    inner = smoothstep(lip_in - .01, lip_in - .035, Rc)
    h += sample(relief(kind)) * 0.085 * inner
    h += noise(14, 1) * 0.020 * (1 - inner * .8) + noise(60, 2) * 0.0022 + noise(300, 3) * 0.0007

    scene(size, 2.28, samples=128)
    gold = material('lacre', (0.58, 0.36, 0.10), metallic=0.94, rough=0.33, bump=0.05, bump_scale=30, coat=0.25)
    h[0, :] = h[0, 0]
    verts = np.stack([X, Y, h], axis=2).reshape(-1, 3)
    faces = []
    for i in range(NR - 1):
        for j in range(NA):
            a, b = i * NA + j, i * NA + (j + 1) % NA
            faces.append((a, a + NA, b + NA, b))
    mesh('lacre', verts, faces, gold)
    render(out)


if __name__ == '__main__':
    os.makedirs(os.path.join(HERE, 'render'), exist_ok=True)
    jobs = {'lacre-b': ('letra:B', 7), 'lacre-liso': ('liso', 12), 'lacre-play': ('play', 7), 'lacre-pausa': ('pausa', 7)}
    for name in (sys.argv[1:] or jobs):
        kind, seed = jobs[name]
        seal(kind, seed, os.path.join(HERE, 'render', name + '.png'))
