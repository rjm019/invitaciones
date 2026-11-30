"""Papel marfil con fibra y grabado floral en seco, en mosaico sin costura (luz arriba a la izquierda)."""
import math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
N, S = 600, 3
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'themes', '_shared', 'assets', 'papel-grabado.webp')
rng = np.random.default_rng(21)
M = N * S
im = Image.new('L', (M, M), 0)
d = ImageDraw.Draw(im)
def wrap(fn):
    for ox in (-M, 0, M):
        for oy in (-M, 0, M):
            fn(ox, oy)
def bez(p0, p1, p2, n=60):
    t = np.linspace(0, 1, n)[:, None]
    return (1-t)**2*np.array(p0) + 2*(1-t)*t*np.array(p1) + t**2*np.array(p2)
def leaf(c, ang, ln, wd):
    t = np.linspace(0, 1, 30)
    w = np.sin(np.pi*t)**.85*wd
    ux, uy = math.cos(ang), math.sin(ang)
    side1 = [(c[0]+ux*a*ln-uy*b, c[1]+uy*a*ln+ux*b) for a, b in zip(t, w)]
    side2 = [(c[0]+ux*a*ln+uy*b, c[1]+uy*a*ln-ux*b) for a, b in zip(t[::-1], w[::-1])]
    wrap(lambda ox, oy: d.polygon([(x+ox, y+oy) for x, y in side1+side2], fill=150))
    wrap(lambda ox, oy: d.line([(c[0]+ox, c[1]+oy), (c[0]+ux*ln*.8+ox, c[1]+uy*ln*.8+oy)], fill=40, width=S*2))
def rose(c, R):
    for k in range(5):
        r = R*(1-k*.18)
        a0 = rng.uniform(0, 6.28)
        for j in range(5 if k < 3 else 3):
            a = a0 + j*6.28/(5 if k < 3 else 3)
            box = [c[0]-r, c[1]-r, c[0]+r, c[1]+r]
            wrap(lambda ox, oy: d.arc([box[0]+ox, box[1]+oy, box[2]+ox, box[3]+oy], math.degrees(a), math.degrees(a)+62, fill=190, width=int(S*3.2)))
cells = 3
for i in range(cells):
    for j in range(cells):
        c = np.array([(i + .5 + (j % 2)*.5)*M/cells, (j+.5)*M/cells]) + rng.uniform(-30, 30, 2)*S
        rose(c, 38*S)
        for k in range(3):
            a = rng.uniform(0, 6.28) + k*2.09
            end = c + np.array([math.cos(a), math.sin(a)])*rng.uniform(85, 125)*S
            mid = (c+end)/2 + np.array([-math.sin(a), math.cos(a)])*rng.uniform(-45, 45)*S
            pts = bez(c + np.array([math.cos(a), math.sin(a)])*40*S, mid, end)
            wrap(lambda ox, oy: d.line([(x+ox, y+oy) for x, y in pts], fill=150, width=int(S*2.4), joint='curve'))
            for m in (24, 40, 59):
                p = pts[m]; q = pts[m-4]
                base = math.atan2(*(p-q)[::-1])
                leaf(p, base + (0.8 if (m + k) % 2 else -0.8), rng.uniform(26, 40)*S, rng.uniform(8, 12)*S)
flor = np.asarray(im.filter(ImageFilter.GaussianBlur(S*2.2)).resize((N, N), Image.LANCZOS), float)/255
def pnoise(power, seed):
    g = np.random.default_rng(seed).normal(size=(N, N))
    fx = np.fft.fftfreq(N)[None, :]; fy = np.fft.fftfreq(N)[:, None]
    f = np.sqrt(fx**2 + fy**2); f[0, 0] = 1
    o = np.real(np.fft.ifft2(np.fft.fft2(g) / f**power))
    return (o - o.mean())/o.std()
h = flor*13 + pnoise(1.5, 1)*1.1 + pnoise(0.8, 2)*.7 + pnoise(0.2, 3)*.22
gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1))/2
gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0))/2
shade = (gx*0.7 + gy*0.7)
shade = np.tanh(shade)
base = np.array([248, 242, 231], float)
col = base[None, None, :] + shade[..., None]*np.array([17, 17, 18]) + (pnoise(1.1, 4)*1.2)[..., None]
Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)).resize((512, 512), Image.LANCZOS).save(
    OUT, quality=78, method=6)
print(os.path.getsize(OUT))
