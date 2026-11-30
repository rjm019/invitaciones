"""Clip de oro y estrellas de oro."""
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from comun import *  # noqa: E402,F401,F403


def out(name):
    return os.path.join(HERE, 'render', name + '.png')


def clip():
    scene(220, 4.4, samples=96, aspect=220 / 520)
    bpy.context.scene.render.resolution_x, bpy.context.scene.render.resolution_y = 220, 520
    gold = material('oro', (0.80, 0.58, 0.24), metallic=1.0, rough=0.22, bump=0.02, bump_scale=120)
    pts = []

    def line(a, b, n=24):
        for i in range(n):
            t = i / n
            pts.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))

    def arc(cx, cy, r, a0, a1, n=40):
        for i in range(n):
            a = a0 + (a1 - a0) * i / n
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))

    # Clip clásico de tres vueltas, de la punta interior a la exterior.
    line((-0.20, 0.75), (-0.20, -0.95))
    arc(0.07, -0.95, 0.27, math.pi, 2 * math.pi)
    line((0.34, -0.95), (0.34, 1.35))
    arc(-0.08, 1.35, 0.42, 0, math.pi)
    line((-0.50, 1.35), (-0.50, -1.38))
    arc(0.04, -1.38, 0.54, math.pi, 2 * math.pi)
    line((0.58, -1.38), (0.58, 0.85))
    pts.append((0.58, 0.85))
    cu = bpy.data.curves.new('c', 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = 0.062
    cu.bevel_resolution = 8
    cu.use_fill_caps = True
    sp = cu.splines.new('POLY')
    sp.points.add(len(pts) - 1)
    for i, (x, y) in enumerate(pts):
        sp.points[i].co = (x, y, 0.075 + 0.02 * math.sin(i / len(pts) * math.pi), 1)
    cu.materials.append(gold)
    o = bpy.data.objects.new('clip', cu)
    bpy.context.scene.collection.objects.link(o)
    render(out('clip-oro'))


def star(name, points, inner, size=360):
    """Estrella facetada de metal: aristas del centro a cada punta, como un dije."""
    scene(size, 2.35, samples=96)
    gold = material('oro', (0.83, 0.60, 0.23), metallic=1.0, rough=0.26, bump=0.05, bump_scale=45)
    ring = []
    for i in range(points * 2):
        a = math.pi / 2 + i * math.pi / points
        r = 1.0 if i % 2 == 0 else inner
        ring.append((r * math.cos(a), r * math.sin(a)))
    verts = [(x, y, 0.015) for x, y in ring] + [(0, 0, 0.30)]
    for i, (x, y) in enumerate(ring):
        k = 0.5 if i % 2 == 0 else 0.62
        verts.append((x * k, y * k, 0.16 if i % 2 == 0 else 0.12))
    n = len(ring)
    c = n
    faces = []
    for i in range(n):
        j = (i + 1) % n
        faces += [(i, j, c + 1 + j, c + 1 + i), (c + 1 + i, c + 1 + j, c)]
    o = mesh(name, verts, faces, gold, smooth=False)
    bev = o.modifiers.new('b', 'BEVEL')
    bev.width, bev.segments = 0.012, 2
    render(out(name))


if __name__ == '__main__':
    jobs = {
        'clip': clip,
        'estrella4': lambda: star('estrella-oro', 4, 0.27),
        'estrella5': lambda: star('estrella5-oro', 5, 0.45),
    }
    for k in (sys.argv[1:] or jobs):
        jobs[k]()
