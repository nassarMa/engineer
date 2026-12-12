"""Shared Blender helpers for Oleya Studio renders: studio, PLA material, shapes, text."""
import math
import os

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(HERE, "fonts")


def hex_rgb(h):
    h = h.lstrip("#")
    srgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb) + (1.0,)


PLA = {
    # the catalog's four colors
    "white": "#F2EEE8",
    "sand": "#D6C3AA",
    "taupe": "#A8978A",
    "black": "#262424",
}


def darker(h, k=0.78):
    h = h.lstrip("#")
    return "#" + "".join(f"{int(int(h[i:i + 2], 16) * k):02X}" for i in (0, 2, 4))


def reset(samples=96, size=(1200, 1500)):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.02
    sc.cycles.max_bounces = 6
    sc.cycles.glossy_bounces = 3
    sc.cycles.transparent_max_bounces = 8
    sc.render.resolution_x, sc.render.resolution_y = size
    sc.render.resolution_percentage = 100
    sc.render.film_transparent = False
    sc.view_settings.view_transform = "AgX"
    try:
        sc.view_settings.look = "AgX - Medium High Contrast"
    except TypeError:
        pass
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGB"
    world = bpy.data.worlds.new("w")
    sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs[0].default_value = hex_rgb("#E9E1D9")
    bg.inputs[1].default_value = 0.25
    return sc


def mat_plain(name, color, rough=0.6, metal=0.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = hex_rgb(color) if isinstance(color, str) else color
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if coat:
        b.inputs["Coat Weight"].default_value = coat
    return m


def mat_pla(name, color, layer_mm=0.32, clip=None, glow_color="#FF8A4C"):
    """PLA with visible layer lines. clip: (driver object, ) the material hides everything above
    the empty's world Z and draws a hot band at the cut, for the print animation."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    N, L = nt.nodes, nt.links
    b = N["Principled BSDF"]
    b.inputs["Base Color"].default_value = hex_rgb(color)
    b.inputs["Roughness"].default_value = 0.42
    b.inputs["Specular IOR Level"].default_value = 0.45
    b.inputs["Coat Weight"].default_value = 0.08
    b.inputs["Coat Roughness"].default_value = 0.3
    b.inputs["Subsurface Weight"].default_value = 0.04
    b.inputs["Subsurface Radius"].default_value = (0.004, 0.002, 0.001)
    geo = N.new("ShaderNodeNewGeometry")
    sep = N.new("ShaderNodeSeparateXYZ")
    L.new(geo.outputs["Position"], sep.inputs[0])
    # layer lines: a soft ridge every layer_mm along world Z
    mul = N.new("ShaderNodeMath"); mul.operation = "MULTIPLY"
    mul.inputs[1].default_value = 2 * math.pi / (layer_mm / 1000.0)
    L.new(sep.outputs["Z"], mul.inputs[0])
    sin = N.new("ShaderNodeMath"); sin.operation = "SINE"
    L.new(mul.outputs[0], sin.inputs[0])
    bump = N.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.22
    bump.inputs["Distance"].default_value = layer_mm / 1000.0 * 0.35
    L.new(sin.outputs[0], bump.inputs["Height"])
    L.new(bump.outputs["Normal"], b.inputs["Normal"])
    b.inputs["Coat Normal"]
    out = N["Material Output"]
    if clip is None:
        return m
    # cut height from a driver on a value node
    val = N.new("ShaderNodeValue")
    val.name = "cut"
    fc = val.outputs[0].driver_add("default_value")
    var = fc.driver.variables.new()
    var.name = "z"
    var.type = "TRANSFORMS"
    var.targets[0].id = clip
    var.targets[0].transform_type = "LOC_Z"
    var.targets[0].transform_space = "WORLD_SPACE"
    fc.driver.expression = "z"
    above = N.new("ShaderNodeMath"); above.operation = "GREATER_THAN"
    L.new(sep.outputs["Z"], above.inputs[0])
    L.new(val.outputs[0], above.inputs[1])
    # hot band: within 0.5 mm under the cut
    d = N.new("ShaderNodeMath"); d.operation = "SUBTRACT"
    L.new(val.outputs[0], d.inputs[0]); L.new(sep.outputs["Z"], d.inputs[1])
    band = N.new("ShaderNodeMath"); band.operation = "LESS_THAN"
    band.inputs[1].default_value = 0.0007
    L.new(d.outputs[0], band.inputs[0])
    em = N.new("ShaderNodeEmission")
    em.inputs[0].default_value = hex_rgb(glow_color)
    em.inputs[1].default_value = 6.0
    mix1 = N.new("ShaderNodeMixShader")
    L.new(band.outputs[0], mix1.inputs[0])
    L.new(b.outputs[0], mix1.inputs[1]); L.new(em.outputs[0], mix1.inputs[2])
    tr = N.new("ShaderNodeBsdfTransparent")
    mix2 = N.new("ShaderNodeMixShader")
    L.new(above.outputs[0], mix2.inputs[0])
    L.new(mix1.outputs[0], mix2.inputs[1]); L.new(tr.outputs[0], mix2.inputs[2])
    L.new(mix2.outputs[0], out.inputs["Surface"])
    return m


def link(ob):
    bpy.context.scene.collection.objects.link(ob)
    return ob


def assign(ob, mat):
    ob.data.materials.clear()
    ob.data.materials.append(mat)
    return ob


def box(name, size, loc=(0, 0, 0), bevel=0.0015, mat=None, rot=(0, 0, 0), segs=3):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    ob = bpy.context.active_object
    ob.name = name
    ob.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        mod = ob.modifiers.new("bev", "BEVEL")
        mod.width = bevel
        mod.segments = segs
        mod.limit_method = "ANGLE"
    bpy.ops.object.shade_smooth()
    if mat:
        assign(ob, mat)
    return ob


def cyl(name, r, h, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, verts=64, bevel=0.0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=h, location=loc, rotation=rot)
    ob = bpy.context.active_object
    ob.name = name
    if bevel:
        mod = ob.modifiers.new("bev", "BEVEL")
        mod.width = bevel
        mod.segments = 3
        mod.limit_method = "ANGLE"
    bpy.ops.object.shade_smooth()
    if mat:
        assign(ob, mat)
    return ob


def torus(name, R, r, loc=(0, 0, 0), rot=(0, 0, 0), mat=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=loc, rotation=rot,
                                     major_segments=64, minor_segments=20)
    ob = bpy.context.active_object
    ob.name = name
    bpy.ops.object.shade_smooth()
    if mat:
        assign(ob, mat)
    return ob


def profile_solid(name, pts2d, depth, axis="X", loc=(0, 0, 0), mat=None, bevel=0.0012, holes=()):
    """Extrude a closed 2D polygon (u, v) by depth. axis X: polygon in the YZ plane, extruded along X.
    axis Y: polygon in XZ, extruded along Y. axis Z: polygon in XY, extruded along Z."""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "2D"
    cu.fill_mode = "BOTH"
    cu.extrude = depth / 2
    cu.resolution_u = 12
    if bevel:
        cu.bevel_depth = bevel
        cu.bevel_resolution = 3
        cu.offset = -bevel
    for poly in (pts2d, *holes):
        sp = cu.splines.new("POLY")
        sp.points.add(len(poly) - 1)
        for i, (u, v) in enumerate(poly):
            sp.points[i].co = (u, v, 0, 1)
        sp.use_cyclic_u = True
    ob = bpy.data.objects.new(name, cu)
    link(ob)
    if axis == "X":
        ob.rotation_euler = (math.pi / 2, 0, math.pi / 2)
    elif axis == "Y":
        ob.rotation_euler = (math.pi / 2, 0, 0)
    ob.location = loc
    if mat:
        cu.materials.append(mat)
    return to_mesh(ob)


def to_mesh(ob):
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.convert(target="MESH")
    ob = bpy.context.active_object
    bpy.ops.object.shade_auto_smooth(angle=math.radians(35))
    return ob


def rounded_rect(w, h, r, n=10, cx=0.0, cy=0.0):
    r = min(r, w / 2, h / 2)
    pts = []
    for k, (ox, oy, a0) in enumerate([(w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90),
                                       (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)]):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n)
            pts.append((cx + ox + r * math.cos(a), cy + oy + r * math.sin(a)))
    return pts


def arch(w, h, n=24, cx=0.0, base=0.0):
    """An arch: straight sides with a half circle on top. Base at v=base."""
    r = w / 2
    pts = [(cx + r, base), (cx + r, base + h - r)]
    for i in range(1, n):
        a = math.pi * i / n
        pts.append((cx + r * math.cos(a), base + h - r + r * math.sin(a)))
    pts += [(cx - r, base + h - r), (cx - r, base)]
    return pts


# ---------- text to curves (HarfBuzz shaping, so Arabic joins correctly) ----------

def text_outlines(text, font, size_m, direction=None):
    import uharfbuzz as hb
    from fontTools.pens.basePen import BasePen
    from fontTools.ttLib import TTFont

    path = os.path.join(FONTS, font)
    blob = hb.Blob.from_file_path(path)
    face = hb.Face(blob)
    hbf = hb.Font(face)
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    if direction:
        buf.direction = direction
    hb.shape(hbf, buf, {"kern": True, "liga": True})
    tt = TTFont(path)
    gs = tt.getGlyphSet()
    order = tt.getGlyphOrder()
    upm = tt["head"].unitsPerEm
    k = size_m / upm

    class Pen(BasePen):
        def __init__(self, gs, ox, oy):
            super().__init__(gs)
            self.ox, self.oy = ox, oy
            self.contours, self.cur = [], None

        def P(self, p):
            return ((p[0] + self.ox) * k, (p[1] + self.oy) * k)

        def _moveTo(self, p):
            self.cur = [[self.P(p)]]

        def _lineTo(self, p):
            self.cur.append([self.P(p)])

        def _curveToOne(self, p1, p2, p3):
            a = self.cur[-1][-1]
            b, c, d = self.P(p1), self.P(p2), self.P(p3)
            for i in range(1, 7):
                t = i / 6
                mt = 1 - t
                self.cur.append([(mt ** 3 * a[0] + 3 * mt * mt * t * b[0] + 3 * mt * t * t * c[0] + t ** 3 * d[0],
                                  mt ** 3 * a[1] + 3 * mt * mt * t * b[1] + 3 * mt * t * t * c[1] + t ** 3 * d[1])])

        def _qCurveToOne(self, p1, p2):
            a = self.cur[-1][-1]
            b, c = self.P(p1), self.P(p2)
            for i in range(1, 6):
                t = i / 5
                mt = 1 - t
                self.cur.append([(mt * mt * a[0] + 2 * mt * t * b[0] + t * t * c[0],
                                  mt * mt * a[1] + 2 * mt * t * b[1] + t * t * c[1])])

        def _closePath(self):
            pts = [q[0] for q in self.cur]
            if len(pts) > 2 and pts[0] == pts[-1]:
                pts = pts[:-1]
            self.contours.append(pts)
            self.cur = None

        _endPath = _closePath

    x = 0
    contours = []
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        name = order[info.codepoint]
        pen = Pen(gs, x + pos.x_offset, pos.y_offset)
        gs[name].draw(pen)
        contours += pen.contours
        x += pos.x_advance
    return contours, x * k


def text_solid(name, text, font, size_m, depth, mat=None, direction=None, center=True):
    contours, width = text_outlines(text, font, size_m, direction)
    xs = [p[0] for c in contours for p in c]
    ys = [p[1] for c in contours for p in c]
    cx = (min(xs) + max(xs)) / 2 if center else 0
    cy = min(ys)
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "2D"
    cu.fill_mode = "BOTH"
    cu.extrude = depth / 2
    cu.bevel_depth = min(0.0004, size_m * 0.006)
    cu.bevel_resolution = 2
    cu.offset = -cu.bevel_depth
    for c in contours:
        sp = cu.splines.new("POLY")
        sp.points.add(len(c) - 1)
        for i, (u, v) in enumerate(c):
            sp.points[i].co = (u - cx, v - cy, 0, 1)
        sp.use_cyclic_u = True
    ob = bpy.data.objects.new(name, cu)
    link(ob)
    if mat:
        cu.materials.append(mat)
    ob.rotation_euler = (math.pi / 2, 0, 0)  # stands up, facing -Y
    ob = to_mesh(ob)
    return ob, (max(xs) - min(xs), max(ys) - min(ys))


# ---------- studio ----------

def cyclorama(color="#E8DDD4", r=0.25, scale=1.0, wall_y=0.0):
    """Floor (z=0) curving into a wall (y=wall_y) facing -Y."""
    r *= scale
    prof = [(-4 * scale, 0.0)]
    for i in range(0, 17):
        t = (math.pi / 2) * i / 16
        prof.append((wall_y - r + r * math.sin(t), r - r * math.cos(t)))
    prof.append((wall_y, 4 * scale))
    me = bpy.data.meshes.new("cyc")
    W = 6 * scale
    verts, faces = [], []
    for (y, z) in prof:
        verts += [(-W, y, z), (W, y, z)]
    for i in range(len(prof) - 1):
        a = 2 * i
        faces.append((a, a + 1, a + 3, a + 2))
    me.from_pydata(verts, [], faces)
    ob = bpy.data.objects.new("cyc", me)
    link(ob)
    for p in me.polygons:
        p.use_smooth = True
    m = mat_plain("cyc", color, rough=0.85)
    assign(ob, m)
    return ob


def area(name, loc, target, size, energy, color="#FFF4EA", shape="RECTANGLE", size_y=None):
    ld = bpy.data.lights.new(name, "AREA")
    ld.energy = energy
    ld.shape = shape
    ld.size = size
    if size_y is not None:
        ld.size_y = size_y
    ld.color = hex_rgb(color)[:3]
    ob = bpy.data.objects.new(name, ld)
    link(ob)
    ob.location = loc
    look_at(ob, target)
    return ob


def look_at(ob, target):
    d = Vector(target) - ob.location
    ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def camera(loc, target, lens=70, name="cam"):
    cd = bpy.data.cameras.new(name)
    cd.lens = lens
    cd.clip_start = 0.005
    ob = bpy.data.objects.new(name, cd)
    link(ob)
    ob.location = loc
    look_at(ob, target)
    bpy.context.scene.camera = ob
    return ob


def bbox(objs):
    lo = Vector((1e9, 1e9, 1e9))
    hi = Vector((-1e9, -1e9, -1e9))
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    for ob in objs:
        ev = ob.evaluated_get(dg)
        for c in ev.bound_box:
            w = ev.matrix_world @ Vector(c)
            lo = Vector(map(min, lo, w))
            hi = Vector(map(max, hi, w))
    return lo, hi


def studio_for(objs, az=-28, el=16, lens=85, fill=1.2, aspect=1200 / 1500, wall_y=0.0, key=1.0,
               target_shift=(0, 0, 0)):
    """Seamless set, soft key from the upper left, fill from the right, camera framed on the objects."""
    lo, hi = bbox(objs)
    c = (lo + hi) / 2 + Vector(target_shift)
    size = max((hi - lo).x, (hi - lo).z * aspect * 1.0, (hi - lo).y)
    s = max(size, 0.05)
    cyclorama(scale=max(s * 2.2, 0.2), r=0.06, wall_y=wall_y)
    # camera distance from the projected extents
    a_, e_ = math.radians(az), math.radians(el)
    d = hi - lo
    ext_w = abs(d.x * math.cos(a_)) + abs(d.y * math.sin(a_))
    ext_h = d.z * math.cos(e_) + (abs(d.y * math.cos(a_)) + abs(d.x * math.sin(a_))) * math.sin(e_)
    vfov = 2 * math.atan(36.0 / 2 / lens) if aspect <= 1 else 2 * math.atan(36.0 / aspect / 2 / lens)
    hfov = 2 * math.atan(math.tan(vfov / 2) * aspect)
    dist = max(ext_w / 2 / math.tan(hfov / 2) / (0.80 * fill / 1.2), ext_h / 2 / math.tan(vfov / 2) / (0.78 * fill / 1.2))
    dist += d.y / 2
    a, e = math.radians(az), math.radians(el)
    cam_loc = c + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * dist
    cam = camera(cam_loc, c, lens)
    # lights scale with the subject
    L = max(s, 0.12)
    area("key", c + Vector((-1.6, -1.4, 2.0)) * L, c, 2.2 * L, 150 * L * L * key, "#FFF1E4")
    area("fill", c + Vector((2.2, -1.6, 0.6)) * L, c, 2.6 * L, 40 * L * L * key, "#F1F0FF")
    area("rim", c + Vector((1.2, 1.0, 2.4)) * L, c, 1.2 * L, 70 * L * L * key, "#FFFFFF")
    area("top", c + Vector((0, -0.4, 3.0)) * L, c, 3.0 * L, 35 * L * L * key, "#FFF8F0")
    return cam, c, dist


def render(path):
    sc = bpy.context.scene
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
