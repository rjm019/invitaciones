"""Papel perla rosa (fondo de la página del tema `miami`): nubes muy suaves entre rosa y blanco, un
asomo de lavanda y grano fino; en mosaico sin costuras (todo el ruido se filtra con FFT, que es
periódico). Semilla fija: la misma imagen cada vez.

    docker run --rm -v "$PWD":/w -w /w/web/scripts/render-miami miami-render python papel.py
"""
import os

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
DEST = os.path.join(HERE, '..', '..', 'src', 'themes', '_shared', 'assets', 'papel-perla.webp')
N = 512
rng = np.random.default_rng(23)


def fft_blur(a, sigma):
    fy = np.fft.fftfreq(a.shape[0])[:, None]
    fx = np.fft.fftfreq(a.shape[1])[None, :]
    g = np.exp(-2 * (np.pi * sigma) ** 2 * (fx ** 2 + fy ** 2))
    return np.real(np.fft.ifft2(np.fft.fft2(a) * g))


def field(sigma):
    f = fft_blur(rng.standard_normal((N, N)), sigma)
    return f / f.std()


pink = field(46)       # nubes rosas, grandes
lav = field(70)        # asomo de lavanda
mid = field(14)        # moteado medio
grain = field(0.9)     # pulpa fina

white = np.array((253, 249, 251), float)
rose = np.array((249, 236, 243), float)
t = np.clip(0.5 + 0.55 * pink + 0.16 * mid, 0, 1)[..., None]
img = white * (1 - t) + rose * t
img[..., 2] += 2.0 * np.clip(lav, -1.5, 1.5)          # un poco más azul: nácar
img[..., 0] -= 1.2 * np.clip(lav, -1.5, 1.5)
img += (grain * 2.4)[..., None]
# Perlitas: motas claras y oscuras, muy pocas.
spots = rng.random((N, N))
img += np.where(spots > 0.9993, 5.0, 0)[..., None]
img -= np.where(spots < 0.0006, 7.0, 0)[..., None]

out = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8), 'RGB')
out.save(DEST, 'WEBP', quality=82, method=6)
print('papel-perla.webp', out.size, os.path.getsize(DEST) // 1024, 'KB')
