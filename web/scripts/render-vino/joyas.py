"""Tiara de oro con rubíes y estuche de regalo vino con cinta dorada (sin moño)."""
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from comun import *  # noqa: E402,F401,F403
from sobre import paper  # noqa: E402


def tube(pts, radius, mat, taper=None, name='t'):
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = radius
    cu.bevel_resolution = 6
    cu.use_fill_caps = True
    sp = cu.splines.new('POLY')
    sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        sp.points[i].co = (*p, 1)
        sp.points[i].radius = 1.0 if taper is None else taper[i]
    cu.materials.append(mat)
    o = bpy.data.objects.new(name, cu)
    bpy.context.scene.collection.objects.link(o)
    return o


def ball(p, r, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=r, location=p)
    o = bpy.context.object
    for f in o.data.polygons:
        f.use_smooth = True
    o.data.materials.append(mat)


def gem(p, w, h, mat, gold, drop=False):
    """Piedra facetada (talla gota o redonda) con su montura."""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1.0, location=p)
    o = bpy.context.object
    for v in o.data.vertices:
        x, y, z = v.co
        if drop:
            x *= 1 - 0.55 * max(0, y) ** 1.2
        v.co = (x * w, y * h, z * min(w, h) * 0.75)
    o.data.materials.append(mat)
    ring = []
    for i in range(49):
        a = i / 48 * math.tau
        x, y = math.cos(a), math.sin(a)
        if drop:
            x *= 1 - 0.55 * max(0, y) ** 1.2
        ring.append((p[0] + x * w * 1.08, p[1] + y * h * 1.06, p[2]))
    tube(ring, min(w, h) * 0.13, gold, name='montura')


def tiara():
    scene(900, 4.6, samples=128, aspect=900 / 520, shadow=False)
    bpy.context.scene.render.resolution_x, bpy.context.scene.render.resolution_y = 900, 520
    gold = material('oro', (0.83, 0.58, 0.22), metallic=1.0, rough=0.2)
    ruby = material('rubi', (0.42, 0.003, 0.018), metallic=0.75, rough=0.06, coat=1.0)
    diam = material('diamante', (0.92, 0.9, 0.86), metallic=1.0, rough=0.04)

    def base_y(x):
        return -0.78 + 0.22 * (x / 2.1) ** 2

    def zc(x):
        return 0.35 - 0.55 * (x / 2.1) ** 2

    def band(off, r):
        tube([(x, base_y(x) + off, zc(x)) for x in np.linspace(-2.1, 2.1, 120)], r, gold)

    band(0.0, 0.045)
    band(0.20, 0.030)
    for x in (-2.1, 2.1):
        ball((x, base_y(x), zc(x)), 0.075, gold)
        ball((x, base_y(x) + 0.20, zc(x)), 0.052, gold)
    for x in np.linspace(-1.95, 1.95, 21):
        gem((x, base_y(x) + 0.10, zc(x) + 0.03), 0.062, 0.062, diam if int(round((x + 1.95) / 0.195)) % 2 else ruby, gold)

    # Picos: altos al centro, bajos en las orillas.
    peaks = [(0.0, 1.62, 0.46), (-0.62, 1.12, 0.38), (0.62, 1.12, 0.38), (-1.15, 0.78, 0.32),
             (1.15, 0.78, 0.32), (-1.62, 0.52, 0.26), (1.62, 0.52, 0.26)]
    for cx, h, half in peaks:
        y0 = base_y(cx) + 0.20
        for side in (-1, 1):
            pts, rad = [], []
            for t in np.linspace(0, 1, 50):
                x = cx + side * half * (1 - t) ** 1.0 * (1 + 0.25 * math.sin(math.pi * t))
                y = y0 + h * t ** 1.7
                pts.append((x, y, zc(x) + 0.02))
                rad.append(1.15 - 0.5 * t)
            tube(pts, 0.036, gold, taper=rad)
            # Voluta interior.
            curl = []
            for t in np.linspace(0, 1, 60):
                a = math.pi * 1.7 * t
                rr = half * 0.42 * (1 - 0.7 * t)
                x = cx + side * (half * 0.55 - math.cos(a) * rr * 0.6)
                y = y0 + h * 0.13 + math.sin(a) * rr
                curl.append((x, y, zc(x)))
            tube(curl, 0.020, gold)
        ball((cx, y0 + h + 0.07, zc(cx) + 0.02), 0.085 if h > 1 else 0.062, gold)
        gem((cx, y0 + h + 0.07, zc(cx) + 0.09), 0.052 if h > 1 else 0.040, 0.052 if h > 1 else 0.040, diam, gold)
        gh = h * 0.23
        gem((cx, y0 + h * 0.40, zc(cx) + 0.06), gh * 0.52, gh, ruby, gold, drop=True)
    for x in (-0.31, 0.31, -0.89, 0.89, -1.39, 1.39):
        gem((x, base_y(x) + 0.46, zc(x) + 0.04), 0.075, 0.095, diam, gold, drop=True)
        ball((x, base_y(x) + 0.64, zc(x) + 0.02), 0.038, gold)
    bpy.context.scene.camera.location = (0, 0.16, 10)
    render(os.path.join(HERE, 'render', 'tiara-oro.png'))


def box(name, size, loc, mat, bevel=0.03):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0))
    o = bpy.context.object
    o.data.transform(Matrix.Diagonal((*size, 1)))
    o.location = loc
    m = o.modifiers.new('b', 'BEVEL')
    m.width, m.segments = bevel, 4
    o.data.materials.append(mat)
    o.name = name
    return o


def gift():
    scene(760, 4.3, samples=128, shadow=False)
    vino = paper('vino', '#7F0E22', rough=0.55)
    gold = material('cinta', (0.88, 0.62, 0.22), metallic=0.95, rough=0.24, bump=0.04, bump_scale=160, aniso=0.6)
    shiny = material('oro', (0.92, 0.68, 0.28), metallic=1.0, rough=0.24, bump=0.04, bump_scale=60)
    bpy.context.scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value = 1.35
    for loc, en, col in (((1.2, -3.4, 3.2), 70, (1.0, 0.92, 0.8)), ((-3.6, -0.5, 1.5), 40, (1.0, 0.9, 0.78))):
        l = bpy.data.lights.new('extra', 'AREA')
        l.energy, l.size, l.color = en, 2.0, col
        o = bpy.data.objects.new('extra', l)
        o.location = loc
        o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
        bpy.context.scene.collection.objects.link(o)
    parts = [
        box('base', (2.1, 2.1, 1.25), (0, 0, 0), vino),
        box('tapa', (2.26, 2.26, 0.42), (0, 0, 0.78), vino),
        box('c1', (0.36, 2.285, 0.43), (0, 0, 0.79), gold, 0.012),
        box('c2', (2.285, 0.36, 0.432), (0, 0, 0.791), gold, 0.012),
        box('c3', (0.36, 2.125, 1.25), (0, 0, -0.001), gold, 0.012),
        box('c4', (2.125, 0.36, 1.249), (0, 0, -0.002), gold, 0.012),
    ]
    # La estrella del diseño, en volumen, sobre el cruce de la cinta.
    ring = []
    for i in range(10):
        a = math.pi / 2 + i * math.pi / 5
        r = 0.80 if i % 2 == 0 else 0.35
        ring.append((r * math.cos(a), r * math.sin(a), 1.03))
    verts = ring + [(0, 0, 1.38)] + [(x, y, 1.09) for x, y, _ in ring]
    faces = []
    for i in range(10):
        j = (i + 1) % 10
        faces += [(i, j, 11 + j, 11 + i), (11 + i, 11 + j, 10)]
    parts.append(mesh('estrella', verts, faces, shiny, smooth=False))
    root = bpy.data.objects.new('raiz', None)
    bpy.context.scene.collection.objects.link(root)
    for o in parts:
        o.parent = root
    root.rotation_euler = (Matrix.Rotation(math.radians(-56), 4, 'X') @ Matrix.Rotation(math.radians(38), 4, 'Z')).to_euler()
    root.location = (0, -0.12, 0)
    render(os.path.join(HERE, 'render', 'estuche.png'))


if __name__ == '__main__':
    for k in (sys.argv[1:] or ['tiara', 'gift']):
        {'tiara': tiara, 'gift': gift}[k]()
