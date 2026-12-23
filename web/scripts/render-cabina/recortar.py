"""Fotografías reales (licencia libre, ver CREDITOS-cabina.md) → piezas recortadas en render/.

Se corre en la imagen `img-tool:local` (rembg + numpy + scipy); después `exportar.py`."""
import os
import urllib.request

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from rembg import new_session, remove
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, 'render', 'fotos')
OUT = os.path.join(HERE, 'render')
PAPER = os.path.join(HERE, '..', '..', 'src', 'themes', '_shared', 'assets', 'papel-algodon.webp')

SOURCES = {
    'marco': 'https://images.metmuseum.org/CRDImages/rl/original/86Y_211R4m-1.jpg',
    'mono': 'https://live.staticflickr.com/4746/39775046305_6a4c3469ed_b.jpg',
    'calla': 'https://pd.w.org/2025/08/61668a2e04b994dc2.56053218-1536x2048.jpg',
    'relicario': 'https://images.rawpixel.com/editor_1024/cHJpdmF0ZS9sci9pbWFnZXMvd2Vic2l0ZS8yMDIyLTEyL2FpYzIzNDM0OS1pbWFnZS5qcGc.jpg',
}


def source(name):
    os.makedirs(CACHE, exist_ok=True)
    path = os.path.join(CACHE, name)
    if not os.path.exists(path):
        request = urllib.request.Request(SOURCES[name], headers={'User-Agent': 'Mozilla/5.0 asset-fetch'})
        with urllib.request.urlopen(request, timeout=120) as response, open(path, 'wb') as file:
            file.write(response.read())
    return Image.open(path).convert('RGB')


def rgba(rgb, alpha):
    data = np.dstack([np.clip(rgb, 0, 255), np.clip(alpha, 0, 1) * 255]).astype(np.uint8)
    return Image.fromarray(data, 'RGBA')


def save(image, name):
    image.save(os.path.join(OUT, name + '.png'))
    print(name, image.size)


def trimmed(image):
    return image.crop(image.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox())


def soft_edge(mask, shrink=1, blur=0.8):
    """Máscara binaria → alfa con la orilla metida un píxel: sin halo del fondo."""
    mask = ndimage.binary_erosion(mask, iterations=shrink) if shrink else mask
    return ndimage.gaussian_filter(mask.astype(float), blur)


def largest(mask, keep=1):
    labels, count = ndimage.label(mask)
    sizes = ndimage.sum(mask, labels, range(1, count + 1))
    return np.isin(labels, np.argsort(sizes)[::-1][:keep] + 1)


def paper(width, height, color):
    """Grano de papel de algodón real, llevado al color pedido."""
    grain = Image.open(PAPER).convert('L')
    tile = Image.new('L', (width, height))
    for x in range(0, width, grain.width):
        for y in range(0, height, grain.height):
            tile.paste(grain, (x, y))
    g = np.asarray(tile, float)
    return np.array(color, float) + (g - g.mean())[..., None] * 0.9


# --- marco ---------------------------------------------------------------------------------

def marco():
    photo = source('marco').crop((40, 56, 1700, 2072))
    rgb = np.asarray(photo, float)
    # Los lados crecen repitiendo un tramo entre dos perforaciones, hasta la proporción 540×1133.
    top, period, repeats = 516, 327, 4
    seam = 36
    tile = rgb[top - seam:top + period]
    height = rgb.shape[0] + period * repeats
    tall = np.zeros((height, rgb.shape[1], 3))
    tall[:top] = rgb[:top]
    ramp = np.linspace(0, 1, seam)[:, None, None]
    for i in range(repeats + 1):
        y = top + i * period
        piece = tile if i < repeats else rgb[top - seam:]
        tall[y - seam:y] = tall[y - seam:y] * (1 - ramp) + piece[:seam] * ramp
        tall[y:y + len(piece) - seam] = piece[seam:]

    bright = ndimage.gaussian_filter(tall.max(axis=2), 1.2)
    dark = bright < 30
    labels, _ = ndimage.label(dark)
    h, w = dark.shape
    outside = np.isin(labels, np.unique(np.r_[labels[0], labels[-1], labels[:, 0], labels[:, -1]])) & dark
    window = labels == labels[h // 2, w // 2]
    alpha = soft_edge(~outside, shrink=2)

    # Fondo de la cabina: cartón café claro con la sombra que le hace la moldura.
    board = paper(w, h, (186, 154, 117))
    depth = ndimage.gaussian_filter((~window).astype(float), 26)
    board *= 1 - np.clip(depth * 0.75, 0, 0.45)[..., None]
    inside = soft_edge(window, shrink=0, blur=1.0)[..., None]
    result = tall * (1 - inside) + board * inside
    save(rgba(result, alpha), 'marco')


# --- moños y listón (el mismo moño de satén, teñido) ----------------------------------------

SATIN = {
    'marfil': ((148, 128, 100), (228, 214, 188), (255, 251, 240)),
    'olivo': ((44, 48, 22), (104, 112, 62), (188, 192, 142)),
}


def bow_photo():
    rgb = np.asarray(source('mono'), float)
    mask = rgb[..., 0] > 26
    mask = ndimage.binary_opening(largest(mask), iterations=1)
    holes = ndimage.binary_fill_holes(mask) & ~mask
    labels, count = ndimage.label(holes)
    sizes = ndimage.sum(holes, labels, range(1, count + 1))
    mask |= np.isin(labels, np.where(sizes < 1500)[0] + 1)
    return rgb, mask


def dye(rgb, mask, name):
    """El rojo lleva todo el sombreado del satén: se reparte entre sombra, base y brillo."""
    red = rgb[..., 0]
    low, mid, high = np.percentile(red[mask], [1, 50, 99.5])
    shadow, base, light = (np.array(c, float) for c in SATIN[name])
    stops = [low, mid, high]
    return np.dstack([np.interp(red, stops, [shadow[i], base[i], light[i]]) for i in range(3)])


def poly(size, points):
    image = Image.new('L', size, 0)
    ImageDraw.Draw(image).polygon(points, fill=255)
    return np.asarray(image) > 0


def mono(name):
    rgb, mask = bow_photo()
    size = (rgb.shape[1], rgb.shape[0])
    # Colas cortas con corte en pico: el mismo moño en el marco, el collage y el calendario.
    keep = poly(size, [(0, 0), (839, 0), (839, 430), (600, 440), (556, 640), (500, 590), (440, 650),
                       (400, 450), (330, 520), (262, 660), (222, 590), (148, 610), (180, 420), (0, 380)])
    cut = mask & keep
    save(trimmed(rgba(dye(rgb, cut, name), soft_edge(cut))), f'mono_{name}')


def liston(name):
    """La cola izquierda del moño, acostada y con una onda suave."""
    rgb, mask = bow_photo()
    size = (rgb.shape[1], rgb.shape[0])
    tail = mask & poly(size, [(196, 452), (338, 488), (302, 640), (290, 880), (96, 1023), (112, 880), (140, 660)])
    piece = trimmed(rgba(dye(rgb, tail, name), soft_edge(tail)))
    flat = trimmed(piece.rotate(82, expand=True, resample=Image.BICUBIC))
    flat = flat.resize((1040, round(flat.height * 1040 / flat.width * 0.55)), Image.LANCZOS)
    data = np.asarray(flat, float)
    h, w = data.shape[:2]
    # Una torcedura y un par de pliegues: la cinta se afina, gira y enseña el revés.
    t = np.arange(w) / w
    turn = np.tanh((t - 0.34) / 0.075)  # media vuelta: los bordes se cruzan
    twist = np.where(turn < 0, -1, 1) * np.maximum(np.abs(turn), 0.05)
    creases = 1 - 0.3 * np.exp(-((t - 0.34) / 0.03) ** 2) - 0.14 * np.exp(-((t - 0.71) / 0.012) ** 2)
    creases = creases + 0.16 * np.exp(-((t - 0.40) / 0.035) ** 2) + 0.13 * np.exp(-((t - 0.735) / 0.02) ** 2)
    creases = creases * np.where(t < 0.34, 0.86, 1.0)
    mid = (h - 1) / 2
    gy, gx = np.mgrid[0:h, 0:w]
    squeeze = [mid + (gy - mid) / twist[None, :], gx]
    data = np.dstack([ndimage.map_coordinates(data[..., i], squeeze, order=1) for i in range(4)])
    weave = paper(w, h, (128, 128, 128))[..., 0] - 128
    across = (gy - mid) / (h * twist[None, :])  # cambia de signo al voltearse
    sheen = 1 + 0.2 * np.exp(-((across + 0.14) / 0.1) ** 2) - 0.16 * np.clip(np.abs(across) * 4 - 0.8, 0, 1)
    data[..., :3] = data[..., :3] * (creases[None, :] * sheen)[..., None] + 0.14 * weave[..., None]
    amplitude = 20
    x = np.arange(w)
    offset = amplitude * np.sin(x / w * 2.6 * np.pi + 0.4)
    yy, xx = np.mgrid[0:h + 2 * amplitude, 0:w]
    coords = [yy - amplitude - offset[xx], xx]
    wave = np.dstack([ndimage.map_coordinates(data[..., i], coords, order=1) for i in range(4)])
    # La onda cambia la inclinación de la tela y con ella la luz que le pega.
    slope = np.cos(x / w * 2.6 * np.pi + 0.4)
    wave[..., :3] *= (1 + 0.16 * slope)[None, :, None]
    save(trimmed(rgba(wave[..., :3], wave[..., 3] / 255)), f'liston_{name}')


# --- alcatraces ----------------------------------------------------------------------------

def alcatraz(session):
    box = (170, 340, 1310, 1625)
    full = source('calla')
    cut = remove(full.crop(box), session=session, post_process_mask=True)
    data = np.asarray(cut, float)
    # Los tallos, delgados, se le escapan al recorte: van con su contorno trazado.
    stems = Image.new('L', full.size, 0)
    draw = ImageDraw.Draw(stems)
    draw.polygon([(829, 1285), (891, 1285), (938, 1520), (978, 1760), (1017, 1990), (962, 2000), (918, 1760),
                  (868, 1500)], fill=255)
    draw.polygon([(1043, 1470), (1124, 1470), (1112, 1560), (1122, 1760), (1134, 1900), (1077, 1900),
                  (1062, 1700), (1047, 1540)], fill=255)
    traced = np.asarray(stems.crop(box)) > 0
    solid = (data[..., 3] > 128) | traced
    data[..., :3] = np.asarray(full.crop(box), float)
    data[..., 3] = np.maximum(data[..., 3], traced * 255)
    alpha = data[..., 3] / 255 * ndimage.binary_erosion(solid, iterations=2)
    alpha = ndimage.gaussian_filter(alpha, 0.8)
    # Crema cálida, para que se asienten en la misma luz que las demás piezas.
    rgb = data[..., :3] * np.array([1.0, 0.985, 0.945])
    save(trimmed(rgba(rgb, alpha)), 'alcatraz')


# --- relicario -----------------------------------------------------------------------------

def relicario(session):
    photo = source('relicario').crop((330, 130, 700, 540))
    cut = remove(photo, session=session, post_process_mask=True)
    data = np.asarray(cut, float)
    solid = ndimage.binary_fill_holes(largest(data[..., 3] > 128))
    body = solid.copy()
    body[:42, 108:222] = False  # sin la argolla de arriba
    body = largest(ndimage.binary_opening(body, iterations=3))

    # La tapa lleva flores: queda el borde cincelado y dentro va un papel marfil para la inicial.
    dist = ndimage.distance_transform_edt(body)
    window = ndimage.binary_opening(dist > 46, iterations=4)
    window = ndimage.gaussian_filter(window.astype(float), 1.0)
    card = paper(data.shape[1], data.shape[0], (244, 233, 210))
    depth = ndimage.gaussian_filter(1 - window, 9)
    card *= (1 - 0.4 * np.clip(depth * 1.3 - 0.05, 0, 1))[..., None]
    lip = np.clip(ndimage.gaussian_filter(window, 3) * (1 - window) * 3, 0, 1)
    rgb = data[..., :3] * (1 - window[..., None]) + card * window[..., None]
    rgb = rgb * (1 - lip[..., None]) + np.array([232, 196, 128], float) * lip[..., None]
    heart = trimmed(rgba(rgb, soft_edge(body, shrink=1) * (data[..., 3] / 255)))

    data = np.asarray(heart, float)
    h, w = data.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    notch = h * 0.17 * np.exp(-((xx[0] - w / 2) / (w * 0.17)) ** 2) + h * 0.06 * (np.abs(xx[0] / w - 0.5) * 2) ** 4
    source_y = (yy - notch[None, :]) / (h - notch[None, :]) * h
    heart = trimmed(Image.fromarray(np.dstack(
        [ndimage.map_coordinates(data[..., i], [source_y, xx], order=1) for i in range(4)]).astype(np.uint8), 'RGBA'))

    left = heart.rotate(14, expand=True, resample=Image.BICUBIC)
    right = heart.rotate(-14, expand=True, resample=Image.BICUBIC)
    width = round(left.width * 2.04)
    height = round(width * 199 / 440)
    canvas = Image.new('RGBA', (width, height))
    y = (height - left.height) // 2
    canvas.alpha_composite(left, (0, y))
    canvas.alpha_composite(right, (width - right.width, y))

    loop = np.asarray(photo.crop((112, 18, 216, 46)), float)
    gold_mask = (loop.max(axis=2) - loop.min(axis=2)) > 55
    half = trimmed(rgba(loop, soft_edge(largest(gold_mask), shrink=0, blur=0.6)))
    ring = Image.new('RGBA', (half.width, half.height * 2 - 4))
    ring.alpha_composite(half.transpose(Image.FLIP_TOP_BOTTOM), (0, half.height - 4))
    ring.alpha_composite(half, (0, 0))
    scale = width * 0.15 / ring.width
    ring = ring.resize((round(ring.width * scale), round(ring.height * scale)), Image.LANCZOS)
    canvas.alpha_composite(ring, ((width - ring.width) // 2, round(height * 0.4) - ring.height // 2))
    save(canvas, 'relicario')


if __name__ == '__main__':
    marco()
    for color in ('marfil', 'olivo'):
        mono(color)
        liston(color)
    session = new_session('isnet-general-use')
    alcatraz(session)
    relicario(session)
