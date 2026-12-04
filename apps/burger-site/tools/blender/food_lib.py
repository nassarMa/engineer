"""Shared Blender (bpy, headless) helpers for the Ember food assets.

Units: 1 Blender unit = the bun radius (matches the web app's stack units).
Every asset is centred on X/Y with its base at Z = 0.
"""
import math
import os
import sys

import bpy
import bmesh
from mathutils import Vector, noise

OUT = os.environ.get("EMBER_OUT", os.path.join(os.path.dirname(__file__), "out"))
os.makedirs(OUT, exist_ok=True)


# ---------------------------------------------------------------- scene

def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = int(os.environ.get("EMBER_SAMPLES", "96"))
    sc.cycles.use_denoising = True
    try:
        sc.cycles.denoiser = "OPENIMAGEDENOISE"
    except Exception:
        pass
    sc.render.resolution_x = int(os.environ.get("EMBER_RES", "1024"))
    sc.render.resolution_y = int(os.environ.get("EMBER_RES", "1024"))
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Base Contrast"
    sc.view_settings.exposure = -0.1
    return sc


def studio_lighting(warm=True):
    """Soft studio food lighting: large key from upper left-front, fill right, warm rim behind."""
    world = bpy.data.worlds.new("World")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (0.18, 0.15, 0.12, 1.0) if warm else (0.2, 0.2, 0.2, 1.0)
    bg.inputs[1].default_value = 0.35

    def area(name, loc, rot, size, energy, color):
        light_data = bpy.data.lights.new(name, "AREA")
        light_data.energy = energy
        light_data.color = color
        light_data.size = size
        light_data.shape = "RECTANGLE"
        light_data.size_y = size * 0.6
        obj = bpy.data.objects.new(name, light_data)
        obj.location = loc
        obj.rotation_euler = rot
        bpy.context.collection.objects.link(obj)
        return obj

    area("Key", (-3.2, -4.2, 5.2), (math.radians(44), 0, math.radians(-36)), 5.0, 650, (1.0, 0.93, 0.84))
    area("Fill", (4.5, -3.0, 2.6), (math.radians(60), 0, math.radians(55)), 4.0, 160, (1.0, 0.97, 0.92))
    area("Rim", (0.5, 4.5, 3.5), (math.radians(-55), 0, math.radians(175)), 3.0, 420, (1.0, 0.75, 0.52))


def camera(name, loc, target=(0, 0, 0.25), fov=28):
    cam_data = bpy.data.cameras.new(name)
    cam_data.lens_unit = "FOV"
    cam_data.angle = math.radians(fov)
    cam = bpy.data.objects.new(name, cam_data)
    bpy.context.collection.objects.link(cam)
    cam.location = loc
    direction = Vector(target) - Vector(loc)
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    return cam


def render(cam, filename):
    sc = bpy.context.scene
    sc.camera = cam
    sc.render.filepath = os.path.join(OUT, filename)
    bpy.ops.render.render(write_still=True)
    print("rendered", sc.render.filepath, flush=True)


def ground(radius=4.0, z=-0.001):
    bpy.ops.mesh.primitive_plane_add(size=radius * 2, location=(0, 0, z))
    g = bpy.context.active_object
    g.name = "Ground"
    mat = bpy.data.materials.new("GroundMat")
    mat.use_nodes = True
    p = mat.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (0.09, 0.06, 0.045, 1)
    p.inputs["Roughness"].default_value = 0.6
    g.data.materials.append(mat)
    # shadow catcher so renders stay transparent except for the contact shadow
    g.is_shadow_catcher = True
    return g


# ---------------------------------------------------------------- mesh helpers

def smooth(obj, auto_angle=math.radians(40)):
    for poly in obj.data.polygons:
        poly.use_smooth = True
    try:
        obj.data.use_auto_smooth = True
        obj.data.auto_smooth_angle = auto_angle
    except AttributeError:
        pass  # Blender 4.1+ uses a modifier; shade_smooth is enough for our renders


def subdivide(obj, levels=2, simple=False):
    m = obj.modifiers.new("Subd", "SUBSURF")
    m.levels = levels
    m.render_levels = levels
    m.subdivision_type = "SIMPLE" if simple else "CATMULL_CLARK"
    return m


def apply_modifiers(obj):
    bpy.context.view_layer.objects.active = obj
    for m in list(obj.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)


def displace_verts(obj, fn):
    """fn(co: Vector, normal: Vector) -> Vector (new co). Works on object-local coordinates."""
    me = obj.data
    me.calc_normals_split() if hasattr(me, "calc_normals_split") else None
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.verts.ensure_lookup_table()
    bm.normal_update()
    for v in bm.verts:
        v.co = fn(v.co.copy(), v.normal.copy())
    bm.to_mesh(me)
    bm.free()
    me.update()


def fbm(p, octaves=4, lac=2.0, gain=0.5):
    return noise.fractal(p, 1.0, lac, octaves, noise_basis="PERLIN_ORIGINAL") if hasattr(noise, "fractal") else noise.noise(p)


def uv_smart(obj):
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.02)
    bpy.ops.object.mode_set(mode="OBJECT")


def disc_grid(name, radius=1.0, thickness=0.2, res=110, bevel=0.03, bevel_segments=3):
    """A thick disc with grid topology on both faces (no triangle fan), so
    displacement and shading stay smooth. Base at z = 0."""
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=res, y_subdivisions=res, size=2.0, location=(0, 0, 0))
    obj = bpy.context.active_object
    obj.name = name
    me = obj.data
    for v in me.vertices:
        u, w = v.co.x, v.co.y
        # square -> disc, keeps the grid nearly uniform
        x = u * math.sqrt(max(0.0, 1 - (w * w) / 2))
        y = w * math.sqrt(max(0.0, 1 - (u * u) / 2))
        v.co = Vector((x * radius, y * radius, 0.0))
    sol = obj.modifiers.new("Solidify", "SOLIDIFY")
    sol.thickness = thickness
    sol.offset = 1.0  # extrude upward
    sol.use_even_offset = True
    if bevel:
        bv = obj.modifiers.new("Bevel", "BEVEL")
        bv.width = bevel
        bv.segments = bevel_segments
        bv.limit_method = "ANGLE"
        bv.angle_limit = math.radians(50)
    apply_modifiers(obj)
    return obj


# ---------------------------------------------------------------- material helpers

def new_material(name):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    for n in list(nt.nodes):
        if n.type not in ("OUTPUT_MATERIAL",):
            nt.nodes.remove(n)
    out = nt.nodes["Material Output"]
    p = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(p.outputs[0], out.inputs[0])
    return mat, nt, p


def node(nt, kind, **props):
    n = nt.nodes.new(kind)
    for k, v in props.items():
        setattr(n, k, v)
    return n


def link(nt, a, ao, b, bi):
    nt.links.new(a.outputs[ao], b.inputs[bi])


def ramp(nt, stops):
    r = nt.nodes.new("ShaderNodeValToRGB")
    cr = r.color_ramp
    while len(cr.elements) > 1:
        cr.elements.remove(cr.elements[-1])
    cr.elements[0].position = stops[0][0]
    cr.elements[0].color = stops[0][1]
    for pos, col in stops[1:]:
        e = cr.elements.new(pos)
        e.color = col
    return r


def set_input(p, name, value):
    """Set a Principled input by name, tolerating version renames."""
    aliases = {
        "Subsurface Weight": ["Subsurface Weight", "Subsurface"],
        "Subsurface Radius": ["Subsurface Radius"],
        "Coat Weight": ["Coat Weight", "Clearcoat"],
        "Coat Roughness": ["Coat Roughness", "Clearcoat Roughness"],
        "Specular IOR Level": ["Specular IOR Level", "Specular"],
        "Sheen Weight": ["Sheen Weight", "Sheen"],
    }
    for n in aliases.get(name, [name]):
        if n in p.inputs:
            p.inputs[n].default_value = value
            return True
    return False
