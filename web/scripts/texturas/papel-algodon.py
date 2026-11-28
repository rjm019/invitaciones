"""Textura de papel de algodón hecho a mano para `themes/_shared/assets/papel-algodon.webp`.

Sale en gris neutro (media 128) y en mosaico sin costuras (todo el ruido es periódico: se filtra
con FFT y el relieve usa np.roll), para que el CSS la tiña con cualquier color de la paleta
(`background-blend-mode: soft-light`). Capas: fibras largas y delgadas en direcciones al azar,
arrugas de papel hecho a mano (ruido «en cresta», 1 - |n|), pulpa fina, moteado grande muy
suave y unas pocas motas; luego se ilumina desde arriba a la izquierda. Semilla fija: la misma
imagen cada vez.

    docker run --rm -v "$PWD":/w -w /w python:3.12-slim sh -c \
      "pip install -q pillow numpy && python web/scripts/texturas/papel-algodon.py \
       web/src/themes/_shared/assets/papel-algodon.webp"
"""
import sys

import numpy as np
from PIL import Image

N = 512
rng = np.random.default_rng(7)


def fft_blur(a, sigma):
    fy = np.fft.fftfreq(a.shape[0])[:, None]
    fx = np.fft.fftfreq(a.shape[1])[None, :]
    g = np.exp(-2 * (np.pi * sigma) ** 2 * (fx ** 2 + fy ** 2))
    return np.real(np.fft.ifft2(np.fft.fft2(a) * g))


def anisotropic(sigma_long, sigma_short, angle):
    """Gaussiano alargado en una dirección (una fibra), periódico."""
    fy = np.fft.fftfreq(N)[:, None]
    fx = np.fft.fftfreq(N)[None, :]
    c, s = np.cos(angle), np.sin(angle)
    u = fx * c + fy * s
    v = -fx * s + fy * c
    return np.exp(-2 * np.pi ** 2 * ((sigma_long * u) ** 2 + (sigma_short * v) ** 2))


# 1) fibras largas y delgadas
h = np.zeros((N, N))
for _ in range(12):
    w = rng.standard_normal((N, N))
    ang = rng.uniform(0, np.pi)
    h += np.real(np.fft.ifft2(np.fft.fft2(w) * anisotropic(10, 0.9, ang))) * 0.45
# 2) arrugas del papel hecho a mano
n = fft_blur(rng.standard_normal((N, N)), 2.6)
n /= n.std()
h += (1 - np.abs(n)) * 1.3
n2 = fft_blur(rng.standard_normal((N, N)), 4.5)
n2 /= n2.std()
h += (1 - np.abs(n2)) * 0.9
# 3) pulpa fina
h += fft_blur(rng.standard_normal((N, N)), 1.0) * 0.7
# 4) moteado grande muy suave
h += fft_blur(rng.standard_normal((N, N)), 18) * 4
h = (h - h.mean()) / h.std()

# relieve iluminado desde arriba a la izquierda
dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2
dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2
lx, ly, lz = -0.55, -0.65, 0.52
nz = 1.0 / np.sqrt(dx ** 2 + dy ** 2 + 1)
shade = (-dx * lx - dy * ly + lz) * nz
shade = (shade - shade.mean()) / shade.std()

# motas: inclusiones chiquitas, claras y oscuras
spots = np.zeros((N, N))
for _ in range(70):
    y, x = rng.integers(0, N, 2)
    spots[y, x] = rng.choice([-1, 1]) * rng.uniform(2, 5)
spots = fft_blur(spots, 0.7) * 6

lum = 128 + np.tanh(shade * 0.8) * 20 + h * 3 + spots
out = sys.argv[1] if len(sys.argv) > 1 else 'papel-algodon.webp'
Image.fromarray(np.clip(lum, 0, 255).astype('uint8'), 'L').save(out, quality=72, method=6)
print(out)
