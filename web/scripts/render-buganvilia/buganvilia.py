"""Buganvilias fotorrealistas: brácteas de papel fino en fiusha (tres por flor), florecitas crema,
hojas verde oscuro y ramas leñosas con espinas. Cámara cenital ortográfica, fondo transparente.

    python buganvilia.py [pieza ...]     # esquina guirnalda ramita bractea arco
"""
import math
import os
import random
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'render-vino'))
from comun import *  # noqa: E402,F401,F403

bpy = __import__('bpy')


# ---------------------------------------------------------------- materiales
def paper_material(name, base, deep, light, vein=0.35):
    """Papel fino: color que varía a lo largo de la bráctea (más claro en la punta), nervaduras
    finas, translucidez (subsurface) y un poco de brillo satinado."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    b = nt.nodes.new('ShaderNodeBsdfPrincipled')
    uv = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(uv.outputs['UV'], sep.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.0, (*deep, 1)
    el[1].position, el[1].color = 1.0, (*light, 1)
    mid = ramp.color_ramp.elements.new(0.55)
    mid.color = (*base, 1)
    nt.links.new(sep.outputs['Y'], ramp.inputs['Fac'])
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 7.0
    noise.inputs['Detail'].default_value = 5.0
    nt.links.new(uv.outputs['UV'], noise.inputs['Vector'])
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.inputs['Factor'].default_value = 0.08
    nt.links.new(ramp.outputs['Color'], mix.inputs['A'])
    nt.links.new(noise.outputs['Color'], mix.inputs['B'])
    nt.links.new(mix.outputs['Result'], b.inputs['Base Color'])
    # Nervaduras: ondas finas a lo largo de la bráctea.
    wave = nt.nodes.new('ShaderNodeTexWave')
    wave.wave_type = 'BANDS'
    wave.bands_direction = 'Y'
    wave.inputs['Scale'].default_value = 34.0
    wave.inputs['Distortion'].default_value = 2.5
    wave.inputs['Detail'].default_value = 3.0
    nt.links.new(uv.outputs['UV'], wave.inputs['Vector'])
    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = vein * 1.3
    bump.inputs['Distance'].default_value = 0.01
    nt.links.new(wave.outputs['Fac'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
    b.inputs['Roughness'].default_value = 0.5
    b.inputs['Subsurface Weight'].default_value = 0.35
    b.inputs['Subsurface Radius'].default_value = (0.5, 0.12, 0.2)
    b.inputs['Sheen Weight'].default_value = 0.0
    b.inputs['Specular IOR Level'].default_value = 0.35
    nt.links.new(b.outputs['BSDF'], out.inputs['Surface'])
    return m


def leaf_material():
    m = bpy.data.materials.new('hoja')
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    uv = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(uv.outputs['UV'], sep.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.0, (0.035, 0.085, 0.04, 1)
    el[1].position, el[1].color = 1.0, (0.12, 0.2, 0.07, 1)
    nt.links.new(sep.outputs['Y'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
    # Nervio central y secundarias.
    wave = nt.nodes.new('ShaderNodeTexWave')
    wave.wave_type = 'BANDS'
    wave.bands_direction = 'Y'
    wave.inputs['Scale'].default_value = 9.0
    wave.inputs['Distortion'].default_value = 1.5
    nt.links.new(uv.outputs['UV'], wave.inputs['Vector'])
    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.12
    bump.inputs['Distance'].default_value = 0.005
    nt.links.new(wave.outputs['Fac'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
    b.inputs['Roughness'].default_value = 0.42
    b.inputs['Subsurface Weight'].default_value = 0.2
    b.inputs['Subsurface Radius'].default_value = (0.1, 0.25, 0.05)
    b.inputs['Coat Weight'].default_value = 0.25
    return m


def tube_material():
    m = bpy.data.materials.new('florecita')
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (0.96, 0.9, 0.7, 1)
    b.inputs['Roughness'].default_value = 0.6
    b.inputs['Subsurface Weight'].default_value = 0.3
    return m


def wood_material():
    m = bpy.data.materials.new('rama')
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (0.2, 0.12, 0.07, 1)
    b.inputs['Roughness'].default_value = 0.75
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 80.0
    n.inputs['Detail'].default_value = 8.0
    bn = nt.nodes.new('ShaderNodeBump')
    bn.inputs['Strength'].default_value = 0.6
    bn.inputs['Distance'].default_value = 0.02
    nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
    nt.links.new(n.outputs['Fac'], bn.inputs['Height'])
    nt.links.new(bn.outputs['Normal'], b.inputs['Normal'])
    return m


# ---------------------------------------------------------------- mallas
def uv_mesh(name, verts, faces, uvs, mat):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(map(float, v)) for v in verts], [], faces)
    me.update()
    for p in me.polygons:
        p.use_smooth = True
    uv = me.uv_layers.new(name='UV')
    for poly in me.polygons:
        for li in poly.loop_indices:
            uv.data[li].uv = uvs[me.loops[li].vertex_index]
    me.materials.append(mat)
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def bract(rng, length, width_k, mat, lift=0.0, curl=0.22, name='bractea'):
    """Una bráctea: ovalada con la base angosta, punta redondeada con una muesca leve, el
    cuenco de lado a lado, la curva a lo largo y la orilla ondulada. Sale del origen hacia +X."""
    nu, nv = 26, 17
    verts, uvs = [], []
    ph1, ph2 = rng.uniform(0, 6.3), rng.uniform(0, 6.3)
    for i in range(nu):
        u = i / (nu - 1)
        # Perfil: angosta en la base, más ancha hacia el 62 %, cerrada en la punta.
        w = width_k * length * 3.16 * u * (1 - u) ** 0.7
        w *= 1 + 0.06 * math.sin(7 * u + ph1)
        for j in range(nv):
            v = j / (nv - 1) * 2 - 1
            x = u * length
            y = v * w
            edge = abs(v) ** 3
            z = curl * w * (v * v) \
                + lift * length * (u ** 1.6) \
                + 0.05 * length * edge * math.sin(11 * u + ph1 + 2 * v) \
                + 0.018 * length * math.sin(9 * u * v + ph2) * math.sin(math.pi * u) \
                + 0.012 * length * math.sin(15 * u + 3 * v + ph1) * (1 - edge)
            # El centro se hunde apenas, como el papel doblado por la nervadura.
            z -= 0.02 * length * (1 - abs(v)) * math.sin(math.pi * u)
            verts.append((x, y, z))
            uvs.append((u, (v + 1) / 2))
    faces = []
    for i in range(nu - 1):
        for j in range(nv - 1):
            a = i * nv + j
            faces.append([a, a + nv, a + nv + 1, a + 1])
    return uv_mesh(name, verts, faces, uvs, mat)


def leaf(rng, length, width_k, mat):
    nu, nv = 22, 9
    verts, uvs = [], []
    for i in range(nu):
        u = i / (nu - 1)
        w = width_k * length * (math.sin(math.pi * u ** 0.75) ** 0.9)
        for j in range(nv):
            v = j / (nv - 1) * 2 - 1
            z = 0.18 * w * v * v + 0.1 * length * u * u + 0.02 * length * math.sin(8 * u + 3 * v)
            verts.append((u * length, v * w, z))
            uvs.append((u, (v + 1) / 2))
    faces = [[i * nv + j, (i + 1) * nv + j, (i + 1) * nv + j + 1, i * nv + j + 1]
             for i in range(nu - 1) for j in range(nv - 1)]
    return uv_mesh('hoja', verts, faces, uvs, mat)


def place(o, x, y, z, ang, tilt=0.0, scale=1.0):
    o.location = (x, y, z)
    o.rotation_euler = (0, tilt, ang)
    o.scale = (scale, scale, scale)
    return o


def tube(rng, x, y, z, ang, mat, size):
    """La florecita real: un tubito crema con cinco puntas, al centro de las tres brácteas."""
    for k in range(3):
        a = ang + k * math.tau / 3 + rng.uniform(-.3, .3)
        bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=size * 0.026, radius2=size * 0.04, depth=size * 0.2,
                                        location=(x + math.cos(a) * size * 0.07, y + math.sin(a) * size * 0.07, z + size * 0.1))
        o = bpy.context.object
        o.rotation_euler = (math.sin(a) * 0.45, -math.cos(a) * 0.45, 0)
        o.data.materials.append(mat)
        for p in o.data.polygons:
            p.use_smooth = True


def cluster(rng, x, y, z, ang, size, mats, leafm, tubem, spread=1.0):
    """Tres brácteas (más o menos a 120 °) con su florecita: una flor de buganvilia."""
    base = rng.uniform(0, math.tau)
    for k in range(3):
        a = base + k * math.tau / 3 + rng.uniform(-.28, .28)
        L = size * rng.uniform(0.85, 1.15)
        o = bract(rng, L, rng.uniform(0.25, 0.32), rng.choice(mats), lift=rng.uniform(0.1, 0.32), curl=rng.uniform(0.18, 0.3))
        place(o, x + math.cos(a) * size * 0.04, y + math.sin(a) * size * 0.04, z + k * 0.004, a, rng.uniform(-.1, .1))
    tube(rng, x, y, z + 0.01, ang, tubem, size)


def twig(pts, radius, mat, taper=0.5):
    curve = bpy.data.curves.new('rama', 'CURVE')
    curve.dimensions = '3D'
    curve.bevel_depth = radius
    curve.bevel_resolution = 3
    sp = curve.splines.new('BEZIER')
    sp.bezier_points.add(len(pts) - 1)
    for p, (x, y, z) in zip(sp.bezier_points, pts):
        p.co = (x, y, z)
        p.handle_left_type = p.handle_right_type = 'AUTO'
    for i, p in enumerate(sp.bezier_points):
        p.radius = 1.0 - taper * i / max(1, len(pts) - 1)
    o = bpy.data.objects.new('rama', curve)
    curve.materials.append(mat)
    bpy.context.scene.collection.objects.link(o)
    return o


def bezier(p0, p1, p2, p3, n):
    out = []
    for i in range(n):
        t = i / (n - 1)
        a, b, c, d = (1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t * t, t ** 3
        out.append((a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]))
    return out


def branch(rng, path, size, mats, leafm, tubem, woodm, density=1.0, z0=0.02, wood=0.017):
    """Rama a lo largo de `path` (lista de (x, y)): el leño, una hoja cada tanto y racimos de
    flores que cuelgan a los lados, más grandes cerca de la base y más chicos hacia la punta."""
    twig([(x, y, z0) for x, y in path], wood * size / 0.3, woodm)
    n = len(path)
    for i in range(1, n):
        t = i / (n - 1)
        x, y = path[i]
        px, py = path[i - 1]
        tang = math.atan2(y - py, x - px)
        s = size * (1.0 - 0.38 * t)
        # Hojas: alternas, a ambos lados, con el ángulo abierto.
        side = 1 if i % 2 else -1
        lf = leaf(rng, s * 1.15, 0.36, leafm)
        place(lf, x, y, z0 + 0.01, tang + side * rng.uniform(0.7, 1.1), rng.uniform(-.1, .1))
        # Flores: racimos sobre el costado contrario a la hoja y a veces en la rama misma.
        if rng.random() < density:
            off = side * -1 * s * rng.uniform(0.25, 0.7)
            nx, ny = -math.sin(tang), math.cos(tang)
            cluster(rng, x + nx * off, y + ny * off, z0 + 0.05 + 0.01 * i, tang, s * rng.uniform(0.85, 1.15), mats, leafm, tubem)
        if rng.random() < density * 0.85:
            off = side * s * rng.uniform(0.15, 0.5)
            nx, ny = -math.sin(tang), math.cos(tang)
            cluster(rng, x + nx * off, y + ny * off, z0 + 0.03 + 0.01 * i, tang + 1.2, s * rng.uniform(0.75, 1.0), mats, leafm, tubem)
        # Espina ocasional.
        if rng.random() < 0.3:
            bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=0.006 * size / 0.3, depth=0.03 * size / 0.3,
                                            location=(x, y, z0 + 0.012))
            sp = bpy.context.object
            sp.rotation_euler = (math.pi / 2, 0, tang + side * 1.5)
            sp.data.materials.append(woodm)


# ---------------------------------------------------------------- piezas
def mats_set():
    return [
        paper_material('fiusha-a', (0.80, 0.012, 0.30), (0.52, 0.004, 0.17), (0.93, 0.10, 0.45)),
        paper_material('fiusha-b', (0.72, 0.008, 0.27), (0.46, 0.003, 0.15), (0.88, 0.07, 0.40)),
        paper_material('fiusha-c', (0.86, 0.02, 0.34), (0.58, 0.006, 0.19), (0.97, 0.16, 0.52)),
    ]


def build(piece, seed=7):
    rng = random.Random(seed)
    if piece == 'esquina':
        # Rama que entra por la esquina superior derecha y cae hacia el centro.
        sc = scene(1000, 2.4, samples=128, shadow=False)
        mats, leafm, tubem, woodm = mats_set(), leaf_material(), tube_material(), wood_material()
        path = bezier((1.25, 1.3), (0.5, 1.25), (0.5, 0.2), (-0.7, -0.95), 12)
        branch(rng, path, 0.46, mats, leafm, tubem, woodm)
        path2 = bezier((1.25, 0.95), (1.0, 0.5), (0.95, -0.2), (0.55, -0.95), 8)
        branch(rng, path2, 0.38, mats, leafm, tubem, woodm, density=0.8)
    elif piece == 'guirnalda':
        sc = scene(2400, 2.4, samples=128, aspect=100 / 24, shadow=False)
        sc.render.resolution_y = 576
        mats, leafm, tubem, woodm = mats_set(), leaf_material(), tube_material(), wood_material()
        # Más ligera: dos ramas que salen del centro y se afinan hacia las puntas (sin llegar al
        # borde, para que no se corte recto); racimos espaciados y hojas entre ellos.
        for sgn, seed in ((1, 3), (-1, 11)):
            r = random.Random(seed)
            path = bezier((0.0, 0.0), (0.35 * sgn, 0.12), (0.65 * sgn, -0.1), (1.0 * sgn, 0.0), 10)
            branch(r, path, 0.2, mats, leafm, tubem, woodm, density=0.6)
    elif piece == 'ramita':
        sc = scene(600, 1.4, samples=128, shadow=False)
        mats, leafm, tubem, woodm = mats_set(), leaf_material(), tube_material(), wood_material()
        path = bezier((-0.55, -0.45), (-0.3, 0.0), (0.1, 0.1), (0.5, 0.5), 7)
        branch(rng, path, 0.3, mats, leafm, tubem, woodm, density=1.0)
    elif piece == 'bractea':
        sc = scene(360, 0.5, samples=128, shadow=False)
        mats, leafm, tubem, woodm = mats_set(), leaf_material(), tube_material(), wood_material()
        o = bract(rng, 0.38, 0.25, mats[0], lift=0.25, curl=0.28)
        place(o, -0.19, 0, 0.0, 0.5)
    elif piece == 'arco':
        sc = scene(1000, 2.4, samples=128, aspect=0.7, shadow=False)
        mats, leafm, tubem, woodm = mats_set(), leaf_material(), tube_material(), wood_material()
        sc.render.resolution_y = 1428
        path = bezier((-0.8, 1.7), (-0.9, 0.7), (-0.1, 0.2), (0.8, -1.5), 14)
        branch(rng, path, 0.5, mats, leafm, tubem, woodm)
        path2 = bezier((-0.3, 1.7), (-0.4, 1.1), (-0.3, 0.7), (0.3, 0.1), 9)
        branch(rng, path2, 0.36, mats, leafm, tubem, woodm, density=0.75)
    else:
        raise SystemExit('Pieza desconocida: ' + piece)
    return sc


if __name__ == '__main__':
    os.makedirs(os.path.join(HERE, 'render'), exist_ok=True)
    pieces = sys.argv[1:] or ['esquina', 'guirnalda', 'ramita', 'bractea', 'arco']
    for p in pieces:
        build(p)
        render(os.path.join(HERE, 'render', 'buganvilia-%s.png' % p))
        print('listo', p)
