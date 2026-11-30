"""Escena base de Blender: cámara cenital ortográfica, luz de estudio cálida y sombra sobre el papel."""
import math

import bpy
import numpy as np
from mathutils import Vector


def scene(size_px, ortho, samples=96, aspect=1.0, shadow=True, plane_z=0.0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.render.film_transparent = True
    sc.render.resolution_x = size_px
    sc.render.resolution_y = int(size_px / aspect)
    sc.view_settings.view_transform = 'Standard'
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'

    cam = bpy.data.cameras.new('cam')
    cam.type = 'ORTHO'
    cam.ortho_scale = ortho
    co = bpy.data.objects.new('cam', cam)
    co.location = (0, 0, 10)
    sc.collection.objects.link(co)
    sc.camera = co

    world = bpy.data.worlds.new('w')
    sc.world = world
    world.use_nodes = True
    nt = world.node_tree
    bg = nt.nodes['Background']
    # Entorno suave con franjas claras y oscuras: es lo que el metal refleja.
    tc = nt.nodes.new('ShaderNodeTexCoord')
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 1.7
    noise.inputs['Detail'].default_value = 1.0
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.38, (0.06, 0.035, 0.025, 1)
    el[1].position, el[1].color = 0.68, (0.95, 0.86, 0.72, 1)
    nt.links.new(tc.outputs['Generated'], noise.inputs['Vector'])
    nt.links.new(noise.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = 0.75

    def area(loc, energy, size, color):
        l = bpy.data.lights.new('a', 'AREA')
        l.energy, l.size, l.color = energy, size, color
        o = bpy.data.objects.new('a', l)
        o.location = loc
        o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
        sc.collection.objects.link(o)

    k = ortho / 2.4
    area((-3.0 * k, 2.8 * k, 3.4 * k), 170 * k * k, 1.6 * k, (1.0, 0.95, 0.86))
    area((3.4 * k, -0.6 * k, 2.2 * k), 45 * k * k, 2.6 * k, (1.0, 0.88, 0.74))
    area((0.4 * k, -3.2 * k, 1.4 * k), 22 * k * k, 1.2 * k, (0.92, 0.94, 1.0))

    if shadow:
        bpy.ops.mesh.primitive_plane_add(size=ortho * 3, location=(0, 0, plane_z - 0.004))
        bpy.context.object.is_shadow_catcher = True
    return sc


def material(name, color, metallic=1.0, rough=0.32, bump=0.0, bump_scale=60.0, aniso=0.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Roughness'].default_value = rough
    b.inputs['Anisotropic'].default_value = aniso
    b.inputs['Coat Weight'].default_value = coat
    if bump:
        tc = nt.nodes.new('ShaderNodeTexCoord')
        n = nt.nodes.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value = bump_scale
        n.inputs['Detail'].default_value = 6.0
        bn = nt.nodes.new('ShaderNodeBump')
        bn.inputs['Strength'].default_value = bump
        bn.inputs['Distance'].default_value = 0.02
        nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
        nt.links.new(n.outputs['Fac'], bn.inputs['Height'])
        nt.links.new(bn.outputs['Normal'], b.inputs['Normal'])
    return m


def mesh(name, verts, faces, mat, smooth=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(map(float, v)) for v in verts], [], faces)
    me.update()
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    me.materials.append(mat)
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def height_mesh(name, height, inside, half, mat):
    """Malla a partir de un mapa de alturas cuadrado; solo las celdas dentro de `inside`."""
    n = height.shape[0]
    xs = np.linspace(-half, half, n)
    idx = -np.ones((n, n), dtype=int)
    cell = inside[:-1, :-1] & inside[1:, :-1] & inside[:-1, 1:] & inside[1:, 1:]
    used = np.zeros((n, n), dtype=bool)
    for dy in (0, 1):
        for dx in (0, 1):
            used[dy:n - 1 + dy, dx:n - 1 + dx] |= cell
    ys_i, xs_i = np.nonzero(used)
    idx[ys_i, xs_i] = np.arange(len(ys_i))
    # Fila 0 de la imagen = arriba.
    verts = np.stack([xs[xs_i], -xs[ys_i], height[ys_i, xs_i]], axis=1)
    cy, cx = np.nonzero(cell)
    faces = np.stack([idx[cy, cx], idx[cy + 1, cx], idx[cy + 1, cx + 1], idx[cy, cx + 1]], axis=1).tolist()
    return mesh(name, verts, faces, mat)


def preview(png, out, color=(110, 20, 34)):
    from PIL import Image
    o = Image.open(png)
    bg = Image.new('RGBA', o.size, (*color, 255))
    bg.alpha_composite(o)
    bg.convert('RGB').save(out, quality=92)


def render(path):
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)
