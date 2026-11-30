"""Sobre de papel (vino y marfil) por piezas, con la misma geometría que la portada `sobre-forro`.

Coordenadas del diseño: 150 x 100 (origen arriba a la izquierda), como los clip-path del componente.
"""
import math
import os
import sys

import bpy
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from comun import *  # noqa: E402,F401,F403

POCKET_L = [(0, 0), (75, 53), (82, 61), (60, 100), (0, 100)]
POCKET_R = [(150, 0), (75, 53), (68, 61), (90, 100), (150, 100)]
BOTTOM = [(0, 100), (54.75, 36.9), (60, 33.8), (65, 36.4), (75, 47.5), (85, 36.4), (90, 33.8), (95.25, 36.9), (150, 100)]
BOTTOM = [(0, 100), (54.75, 36.9), (75, 60), (95.25, 36.9), (150, 100)]
FLAP = [(0, 0), (150, 0), (79.5, 49.8), (77.4, 51.9), (75, 52.7), (72.6, 51.9), (70.5, 49.8)]
LINING = [(0, 53), (70.5, 3.2), (72.6, 1.1), (75, .3), (77.4, 1.1), (79.5, 3.2), (150, 53)]


def xy(p, h=100):
    return ((p[0] - 75) / 50, (h / 2 - p[1]) / 50)


def srgb(hexa):
    c = [int(hexa[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c)


def paper(name, hexa, rough=0.78):
    m = material(name, srgb(hexa), metallic=0.0, rough=rough)
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Specular IOR Level'].default_value = 0.25
    tc = nt.nodes.new('ShaderNodeTexCoord')

    def noise(scale, detail):
        n = nt.nodes.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value = scale
        n.inputs['Detail'].default_value = detail
        nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
        return n.outputs['Fac']

    bumps = None
    for scale, strength, dist in ((1.2, 0.30, 0.16), (30, 0.60, 0.022), (110, 0.70, 0.008)):
        bn = nt.nodes.new('ShaderNodeBump')
        bn.inputs['Strength'].default_value = strength
        bn.inputs['Distance'].default_value = dist
        nt.links.new(noise(scale, 5.0), bn.inputs['Height'])
        if bumps is not None:
            nt.links.new(bumps, bn.inputs['Normal'])
        bumps = bn.outputs['Normal']
    nt.links.new(bumps, b.inputs['Normal'])
    # Fibras: variación leve de color.
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    base = srgb(hexa)
    el[0].position, el[0].color = 0.3, (*[v * 0.88 for v in base], 1)
    el[1].position, el[1].color = 0.75, (*[min(1, v * 1.10) for v in base], 1)
    nt.links.new(noise(90, 3.0), ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
    return m


def sheet(name, pts, z, mat, h=100, thick=0.007):
    verts = [(*xy(p, h), z) for p in pts]
    o = mesh(name, verts, [tuple(range(len(verts)))[::-1]], mat, smooth=False)
    sol = o.modifiers.new('s', 'SOLIDIFY')
    sol.thickness = thick
    sol.offset = 0
    bev = o.modifiers.new('b', 'BEVEL')
    bev.width, bev.segments = thick * 0.45, 2
    bpy.context.view_layer.objects.active = o
    # La cara debe mirar a la cámara.
    me = o.data
    if me.polygons[0].normal.z < 0:
        me.flip_normals()
    return o


def beads(path, z, mat, step=0.060, r=0.0138, h=100):
    pts = [np.array(xy(p, h)) for p in path]
    carry = 0.0
    me = None
    for a, b in zip(pts[:-1], pts[1:]):
        ln = np.linalg.norm(b - a)
        d = carry
        while d < ln:
            p = a + (b - a) * (d / ln)
            if me is None:
                bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, radius=r)
                o = bpy.context.object
                o.scale = (1, 1, 0.55)
                for poly in o.data.polygons:
                    poly.use_smooth = True
                o.data.materials.append(mat)
                me = o.data
            else:
                o = bpy.data.objects.new('p', me)
                o.scale = (1, 1, 0.55)
                bpy.context.scene.collection.objects.link(o)
            o.location = (p[0], p[1], z)
            d += step
        carry = d - ln


def foil_star(cx, cy, r, z, mat, h=53):
    c = np.array(xy((cx, cy), h))
    ring = []
    for i in range(8):
        a = math.pi / 2 + i * math.pi / 4
        rr = r if i % 2 == 0 else r * 0.24
        ring.append((c[0] + rr * math.cos(a), c[1] + rr * math.sin(a), z))
    verts = ring + [(c[0], c[1], z + r * 0.12)]
    mesh('e', verts, [(i, (i + 1) % 8, 8) for i in range(8)], mat, smooth=False)


def setup(w, h_units):
    scene(w, 3.0, samples=64, aspect=150 / h_units, shadow=False)
    sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y = w, round(w * h_units / 150)
    for o in sc.collection.objects:
        if o.type == 'LIGHT':
            o.data.energy *= LIGHT
    sc.world.node_tree.nodes['Background'].inputs['Strength'].default_value = WORLD


LIGHT, WORLD = 1.08, 0.68
VINO = '#850F23'
VINO_HONDO = '#4E0B17'
MARFIL = '#F6EEDF'


def gold():
    return material('oro', (0.82, 0.57, 0.22), metallic=1.0, rough=0.27)


def inset_flap(dx=3.4):
    return [(5.4, 1.7), (72.2, 48.4), (75, 49.4), (77.8, 48.4), (144.6, 1.7)]


def pocket(color, stitched):
    m = paper('p', color)
    sheet('l', POCKET_L, 0.012, m)
    sheet('r', POCKET_R, 0.028, m)
    sheet('b', BOTTOM[:2] + [(72.4, 57.4), (75, 58.6), (77.6, 57.4)] + BOTTOM[3:], 0.052, m)
    if stitched:
        g = gold()
        beads([(4.2, 97.2), (55.2, 40.9), (75, 63.4), (94.8, 40.9), (145.8, 97.2)], 0.058, g)
        beads([(2.2, 4), (2.2, 97.6), (147.8, 97.6), (147.8, 4)], 0.036, g)


def flap(color, stitched, z=0.078):
    sheet('f', FLAP, z, paper('f', color))
    if stitched:
        beads(inset_flap(), z + 0.006, gold())


def build(name):
    out = os.path.join(HERE, 'render', name + '.png')
    if name == 'sobre-vino-bolsa':
        setup(1200, 100)
        pocket(VINO, True)
    elif name == 'sobre-vino-solapa':
        setup(1200, 53)
        sheet('f', FLAP, 0.0, paper('f', VINO))
        o = bpy.context.scene.collection.objects
        for ob in list(o):
            if ob.name == 'f':
                ob.location.y = 0
        # La misma solapa, centrada en su propia caja de 150 x 53.
        ob = o['f']
        ob.data.transform(__import__('mathutils').Matrix.Translation((0, -(100 - 53) / 100, 0)))
        beads(inset_flap(), 0.006, gold(), h=53)
    elif name == 'sobre-vino-forro':
        setup(1200, 53)
        sheet('f', LINING, 0.0, paper('f', VINO_HONDO, rough=0.7), h=53)
        g = gold()
        rng = np.random.default_rng(5)
        placed = []
        tries = 0
        while len(placed) < 40 and tries < 20000:
            tries += 1
            x, y = rng.uniform(6, 144), rng.uniform(5, 50)
            if y < 53 - (53 / 75) * (75 - abs(x - 75)) + 4 if False else False:
                continue
            inside = y > 53 * abs(x - 75) / 75 + 5
            r = float(rng.choice([.03, .042, .058, .082, .11], p=[.3, .28, .22, .14, .06]))
            if inside and all((x - px) ** 2 + (y - py) ** 2 > 70 for px, py in placed):
                placed.append((x, y))
                foil_star(x, y, r, 0.006, g)
        beads([(5.6, 51.2), (72.4, 4.4), (75, 3.4), (77.6, 4.4), (144.4, 51.2)], 0.006, g, h=53)
    elif name == 'sobre-vino-interior':
        setup(900, 100)
        sheet('i', [(0, 0), (150, 0), (150, 100), (0, 100)], 0.0, paper('i', VINO_HONDO))
    elif name in ('sobre-vino-cerrado', 'sobre-marfil'):
        ivory = name == 'sobre-marfil'
        setup(1200, 100)
        color = MARFIL if ivory else VINO
        sheet('i', [(0, 0), (150, 0), (150, 100), (0, 100)], 0.0, paper('i', color))
        pocket(color, not ivory)
        flap(color, not ivory)
    render(out)


if __name__ == '__main__':
    if os.environ.get('LUZ'):
        LIGHT, WORLD = (float(v) for v in os.environ['LUZ'].split(','))
    names = sys.argv[1:] or ['sobre-vino-bolsa', 'sobre-vino-solapa', 'sobre-vino-forro', 'sobre-vino-interior',
                             'sobre-vino-cerrado', 'sobre-marfil']
    for n in names:
        if n == 'sobre-marfil' and not os.environ.get('LUZ'):
            LIGHT, WORLD = 1.15, 1.25
        build(n)
