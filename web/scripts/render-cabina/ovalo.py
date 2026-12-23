"""Óvalo plisado con perlas del tema `cabina` (marfil y olivo), en Blender → render/; después `exportar.py`."""
import math
import os
import random
import sys
import bpy
import numpy as np
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'render-vino'))
from comun import material, mesh, render, scene  # noqa: E402
SAMPLES = int(os.environ.get('SAMPLES', '96'))


def lin(hexa):
    """Color #RRGGBB (sRGB) en el espacio lineal que usa Blender."""
    out = []
    for i in (1, 3, 5):
        c = int(hexa[i:i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return tuple(out)


def setup(w_px, h_px, width_units, strength=0.9):
    """Escena en la que el ancho de la imagen mide `width_units`."""
    ortho = width_units * max(w_px, h_px) / w_px
    sc = scene(max(w_px, h_px), ortho, samples=SAMPLES, shadow=False)
    sc.render.resolution_x, sc.render.resolution_y = w_px, h_px
    sc.world.node_tree.nodes['Background'].inputs['Strength'].default_value = strength
    return sc


def satin(name, hexa, rough=0.34, alpha=1.0, sheen=0.5):
    m = material(name, lin(hexa), metallic=0.0, rough=rough, aniso=0.7)
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Sheen Weight'].default_value = sheen
    b.inputs['Specular IOR Level'].default_value = 0.7
    b.inputs['Alpha'].default_value = alpha
    return m


def tube(pts, radius, mat, taper=None, res=6):
    cu = bpy.data.curves.new('t', 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = radius
    cu.bevel_resolution = res
    cu.use_fill_caps = True
    sp = cu.splines.new('POLY')
    sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        sp.points[i].co = (*map(float, p), 1)
        sp.points[i].radius = 1.0 if taper is None else float(taper[i])
    cu.materials.append(mat)
    o = bpy.data.objects.new('t', cu)
    bpy.context.scene.collection.objects.link(o)
    return o


def ball(p, r, mat, squash=1.0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=r, location=tuple(map(float, p)))
    o = bpy.context.object
    o.scale = (1, 1, squash)
    for f in o.data.polygons:
        f.use_smooth = True
    o.data.materials.append(mat)
    return o


def grid(points, mat, name='s'):
    """Malla a partir de una rejilla (filas, columnas, 3)."""
    rows, cols = points.shape[:2]
    idx = np.arange(rows * cols).reshape(rows, cols)
    faces = np.stack([idx[:-1, :-1], idx[1:, :-1], idx[1:, 1:], idx[:-1, 1:]], axis=-1).reshape(-1, 4).tolist()
    return mesh(name, points.reshape(-1, 3), faces, mat)


def _ovalo(cloth_hex, center_hex):
    setup(640, 940, 2.0, strength=1.05)
    a, b = 0.76, 1.19
    cloth = satin('encaje', cloth_hex, rough=0.6, alpha=0.78, sheen=0.8)
    veil = satin('velo', cloth_hex, rough=0.6, alpha=0.42, sheen=0.8)

    def ruffle(inner, outer, pleats, amp, z, mat, phase=0.0, scallop=0.0):
        t = np.linspace(0, math.tau, 900)
        r = np.linspace(0, 1, 16)
        T, R = np.meshgrid(t, r, indexing='ij')
        k = inner + (outer - inner) * R
        k = k + R ** 3 * scallop * (np.abs(np.sin(T * pleats / 2)) - 0.6)
        wave = np.sin(T * pleats + phase + np.sin(T * 7) * 0.7) * amp * R ** 0.7
        pts = np.stack([np.cos(T) * a * k, np.sin(T) * b * k, z + wave + (1 - R) * 0.03], axis=-1)
        grid(pts, mat)

    ruffle(0.98, 1.24, 62, 0.04, 0.0, veil, scallop=0.05)
    ruffle(0.95, 1.14, 74, 0.032, 0.02, cloth, phase=1.6, scallop=0.035)

    # Centro liso, apenas abombado.
    t = np.linspace(0, math.tau, 200)
    r = np.linspace(0, 1, 24)
    T, R = np.meshgrid(t, r, indexing='ij')
    pts = np.stack([np.cos(T) * a * R, np.sin(T) * b * R, 0.05 + 0.07 * (1 - R ** 4)], axis=-1)
    center = material('centro', lin(center_hex), metallic=0.0, rough=0.75, bump=0.12, bump_scale=90.0)
    grid(pts, center)

    # Hilo de perlas y bordado de ojales alrededor del centro.
    pearl = material('perla', lin('#F3ECDD'), metallic=0.25, rough=0.18, coat=1.0)
    for i in range(132):
        th = i / 132 * math.tau
        ball((math.cos(th) * a * 0.985, math.sin(th) * b * 0.99, 0.085), 0.019, pearl)
    thread = satin('hilo', cloth_hex, rough=0.5)
    for i in range(46):
        th = i / 46 * math.tau
        cx, cy = math.cos(th) * a * 0.915, math.sin(th) * b * 0.945
        tube([(cx + math.cos(q) * 0.026, cy + math.sin(q) * 0.026, 0.11) for q in np.linspace(0, math.tau, 24)], 0.006, thread, res=3)
        th2 = th + math.tau / 92
        ball((math.cos(th2) * a * 0.915, math.sin(th2) * b * 0.945, 0.11), 0.008, thread)


def ovalo_salvia():
    _ovalo('#EFE6DA', '#EADFD3')


def ovalo_olivo():
    _ovalo('#E7E6D3', '#E6E5D2')


PIECES = {'ovalo_salvia': ovalo_salvia, 'ovalo_olivo': ovalo_olivo}

if __name__ == '__main__':
    out = os.path.join(HERE, 'render')
    os.makedirs(out, exist_ok=True)
    for name in sys.argv[1:] or PIECES:
        random.seed(7)
        PIECES[name]()
        render(os.path.join(out, name + '.png'))
        print('listo', name, flush=True)
