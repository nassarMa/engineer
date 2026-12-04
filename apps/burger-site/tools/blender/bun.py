"""Phase 3b: brioche bun top and bottom, photoreal, rendered for evaluation.

Run:  <venv>/bin/python -I bun.py
Writes out/bun-34.png, out/bun-bottom-34.png, bun.blend
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector, noise

import food_lib as F

random.seed(3)


def bun_top(name="BunTop", radius=1.0, height=0.52, seed=2.0):
    # start from a UV sphere, keep the upper part, squash to a dome with a soft shoulder
    bpy.ops.mesh.primitive_uv_sphere_add(segments=128, ring_count=64, radius=1.0, location=(0, 0, 0))
    obj = bpy.context.active_object
    obj.name = name
    me = obj.data
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(me)
    # delete lower hemisphere
    low = [v for v in bm.verts if v.co.z < -0.02]
    bmesh.ops.delete(bm, geom=low, context="VERTS")
    # dome profile: super-ellipse mapping of the hemisphere to a flatter brioche shape
    for v in bm.verts:
        x, y, z = v.co
        r = math.hypot(x, y)
        a = math.atan2(y, x)
        t = min(1.0, r)  # 0 at the pole, 1 at the rim
        zz = (1 - t ** 3.2) ** 0.42  # flat crown, rounded shoulder
        # proofing irregularity
        bul = 1 + 0.018 * math.sin(a * 3 + seed) + 0.012 * math.sin(a * 5 + 1.9) + 0.02 * noise.noise(Vector((x * 1.6 + seed, y * 1.6, 0)))
        # tuck under the rim toward the crumb face
        rr = radius * (t if t < 0.94 else 0.94 + (t - 0.94) * 0.35)
        v.co = Vector((math.cos(a) * rr * bul, math.sin(a) * rr * bul, zz * height + 0.06 * (1 - t) ** 0.5 * 0 + 0.0))
    # close the bottom with a face (crumb underside)
    boundary = [e for e in bm.edges if e.is_boundary]
    bmesh.ops.edgeloop_fill(bm, edges=boundary) if boundary else None
    bm.to_mesh(me)
    bm.free()
    # skin wrinkles / crust micro bumps
    F.subdivide(obj, levels=1)
    F.apply_modifiers(obj)

    def crust(co, n):
        x, y, z = co
        if z < 0.02:
            return co
        d = 0.01 * noise.noise(Vector((x * 6 + seed, y * 6, z * 6))) + 0.004 * noise.noise(Vector((x * 24, y * 24, z * 24 + seed)))
        return co + n * d

    F.displace_verts(obj, crust)
    F.smooth(obj)
    F.uv_smart(obj)
    return obj


def bun_bottom(name="BunBottom", radius=1.0, height=0.38, seed=4.0):
    obj = F.disc_grid(name, radius=radius, thickness=height, res=96, bevel=0.07, bevel_segments=5)

    def deform(co, n):
        x, y, z = co
        r = math.hypot(x, y)
        a = math.atan2(y, x)
        t = min(1.0, r / radius)
        bul = 1 + 0.015 * math.sin(a * 4 + seed) + 0.02 * noise.noise(Vector((x * 1.4, y * 1.4, seed)))
        # sides bulge slightly outward in the middle (a heel), crumb face flat
        side = 1 + 0.05 * math.sin(math.pi * min(1.0, max(0.0, z / height))) * (t ** 6)
        x *= bul * side
        y *= bul * side
        if z > height * 0.9:
            z += 0.006 * noise.noise(Vector((x * 20, y * 20, seed)))  # crumb
        return Vector((x, y, z))

    F.displace_verts(obj, deform)
    F.smooth(obj)
    F.uv_smart(obj)
    return obj


def sesame_seeds(bun, count=130, seed=11):
    """Instance small ellipsoid seeds on the upper crust, aligned to the surface."""
    rnd = random.Random(seed)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=1.0)
    proto = bpy.context.active_object
    proto.name = "SeedProto"
    proto.scale = (0.024, 0.014, 0.011)
    F.smooth(proto)
    mat, nt, p = F.new_material("SeedMat")
    p.inputs["Base Color"].default_value = (0.80, 0.64, 0.40, 1)
    p.inputs["Roughness"].default_value = 0.5
    F.set_input(p, "Subsurface Weight", 0.15)
    proto.data.materials.append(mat)
    seeds = []
    me = bun.data
    bun.data.calc_loop_triangles()
    tris = [t for t in me.loop_triangles if me.vertices[t.vertices[0]].co.z > 0.22]
    weights = [t.area for t in tris]
    for i in range(count):
        tri = rnd.choices(tris, weights)[0]
        a, b = rnd.random(), rnd.random()
        if a + b > 1:
            a, b = 1 - a, 1 - b
        v0, v1, v2 = (me.vertices[j].co for j in tri.vertices)
        pos = v0 + (v1 - v0) * a + (v2 - v0) * b
        nrm = tri.normal
        inst = proto.copy()
        inst.data = proto.data
        inst.parent = bun
        inst.location = pos - nrm * 0.003
        inst.rotation_euler = nrm.to_track_quat("Z", "Y").to_euler()
        inst.rotation_euler.rotate_axis("Z", rnd.random() * math.pi)
        s = 0.85 + rnd.random() * 0.35
        inst.scale = (0.024 * s, 0.014 * s, 0.011 * s)
        bpy.context.collection.objects.link(inst)
        seeds.append(inst)
    bpy.data.objects.remove(proto)
    return seeds


def bread_material(name, crust_dark=(0.22, 0.08, 0.02), crust_light=(0.56, 0.29, 0.10), crumb=(0.90, 0.78, 0.55), gloss=True):
    mat, nt, p = F.new_material(name)
    tex = F.node(nt, "ShaderNodeTexCoord")
    geo = F.node(nt, "ShaderNodeNewGeometry")
    # crust tone varies with large blotches and with how much the face points up (egg wash browns on top)
    blot = F.node(nt, "ShaderNodeTexNoise")
    blot.inputs["Scale"].default_value = 2.2
    blot.inputs["Detail"].default_value = 4.0
    F.link(nt, tex, "Object", blot, "Vector")
    sep = F.node(nt, "ShaderNodeSeparateXYZ")
    F.link(nt, geo, "Normal", sep, "Vector")
    # bake gradient: the crown (normal pointing up) browns most, the shoulder and sides stay golden
    k = F.node(nt, "ShaderNodeMath")
    k.operation = "MULTIPLY_ADD"
    F.link(nt, sep, "Z", k, 0)
    k.inputs[1].default_value = 0.75
    blotk = F.node(nt, "ShaderNodeMath")
    blotk.operation = "MULTIPLY_ADD"
    F.link(nt, blot, "Fac", blotk, 0)
    blotk.inputs[1].default_value = 0.45
    blotk.inputs[2].default_value = -0.12
    F.link(nt, blotk, 0, k, 2)
    mid = ((crust_light[0] + crust_dark[0]) / 2, (crust_light[1] + crust_dark[1]) / 2, (crust_light[2] + crust_dark[2]) / 2)
    tone = F.ramp(nt, [(0.15, (crust_light[0] * 1.08, crust_light[1] * 1.06, crust_light[2] * 1.1, 1)), (0.45, (*crust_light, 1)), (0.72, (*mid, 1)), (0.92, (*crust_dark, 1)), (1.0, (crust_dark[0] * 0.75, crust_dark[1] * 0.65, crust_dark[2] * 0.55, 1))])
    F.link(nt, k, 0, tone, "Fac")
    # fine mottling of the crust (blistered egg wash)
    mott = F.node(nt, "ShaderNodeTexNoise")
    mott.inputs["Scale"].default_value = 14.0
    mott.inputs["Detail"].default_value = 6.0
    F.link(nt, tex, "Object", mott, "Vector")
    mr = F.ramp(nt, [(0.0, (0.70, 0.66, 0.62, 1)), (0.5, (1.0, 1.0, 1.0, 1)), (1.0, (1.18, 1.1, 1.0, 1))])
    F.link(nt, mott, "Fac", mr, "Fac")
    tone2 = F.node(nt, "ShaderNodeMixRGB")
    tone2.blend_type = "MULTIPLY"
    tone2.inputs["Fac"].default_value = 0.7
    F.link(nt, tone, "Color", tone2, "Color1")
    F.link(nt, mr, "Color", tone2, "Color2")
    # crumb face: faces pointing straight down (bun top) or up (bun bottom) with z near the cut get crumb colour
    pos = F.node(nt, "ShaderNodeSeparateXYZ")
    F.link(nt, tex, "Object", pos, "Vector")
    cut = F.ramp(nt, [(0.0, (1, 1, 1, 1)), (0.012, (1, 1, 1, 1)), (0.03, (0, 0, 0, 1)), (1.0, (0, 0, 0, 1))])
    F.link(nt, pos, "Z", cut, "Fac")
    crumbtex = F.node(nt, "ShaderNodeTexNoise")
    crumbtex.inputs["Scale"].default_value = 40.0
    crumbtex.inputs["Detail"].default_value = 10.0
    F.link(nt, tex, "Object", crumbtex, "Vector")
    crumbcol = F.ramp(nt, [(0.3, (crumb[0] * 0.75, crumb[1] * 0.7, crumb[2] * 0.6, 1)), (0.7, (*crumb, 1)), (1.0, (0.98, 0.9, 0.7, 1))])
    F.link(nt, crumbtex, "Fac", crumbcol, "Fac")
    mixc = F.node(nt, "ShaderNodeMixRGB")
    F.link(nt, tone2, "Color", mixc, "Color1")
    F.link(nt, crumbcol, "Color", mixc, "Color2")
    F.link(nt, cut, "Color", mixc, "Fac")
    sat = F.node(nt, "ShaderNodeHueSaturation")
    sat.inputs["Saturation"].default_value = 1.14
    sat.inputs["Value"].default_value = 1.0
    F.link(nt, mixc, "Color", sat, "Color")
    F.link(nt, sat, "Color", p, "Base Color")
    # roughness: crust glossy from egg wash, crumb matte
    rmix = F.node(nt, "ShaderNodeMixRGB")
    rmix.inputs["Color1"].default_value = (0.42 if gloss else 0.6,) * 3 + (1,)
    rmix.inputs["Color2"].default_value = (0.95, 0.95, 0.95, 1)
    F.link(nt, cut, "Color", rmix, "Fac")
    F.link(nt, rmix, "Color", p, "Roughness")
    F.set_input(p, "Specular IOR Level", 0.5)
    F.set_input(p, "Subsurface Weight", 0.05)
    try:
        p.inputs["Subsurface Radius"].default_value = (0.12, 0.04, 0.01)
        p.inputs["Subsurface Scale"].default_value = 0.03
    except Exception:
        pass
    F.set_input(p, "Specular IOR Level", 0.4)
    if gloss:
        F.set_input(p, "Coat Weight", 0.15)
        F.set_input(p, "Coat Roughness", 0.35)
    bump = F.node(nt, "ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.6
    bump.inputs["Distance"].default_value = 0.015
    bn = F.node(nt, "ShaderNodeTexNoise")
    bn.inputs["Scale"].default_value = 30.0
    bn.inputs["Detail"].default_value = 8.0
    F.link(nt, tex, "Object", bn, "Vector")
    # crumb gets a much stronger bump
    bmul = F.node(nt, "ShaderNodeMixRGB")
    bmul.inputs["Color1"].default_value = (0.3, 0.3, 0.3, 1)
    F.link(nt, cut, "Color", bmul, "Fac")
    F.link(nt, crumbtex, "Fac", bmul, "Color2")
    bmul2 = F.node(nt, "ShaderNodeMixRGB")
    bmul2.blend_type = "ADD"
    F.link(nt, bn, "Fac", bmul2, "Color1")
    F.link(nt, bmul, "Color", bmul2, "Color2")
    F.link(nt, bmul2, "Color", bump, "Height")
    F.link(nt, bump, "Normal", p, "Normal")
    return mat



if __name__ == "__main__":
    F.reset_scene()
    F.studio_lighting()
    F.ground()
    top = bun_top()
    top.data.materials.append(bread_material("BunTopMat"))
    sesame_seeds(top)
    top.location.z = 0.42  # sit above the bottom for the shot

    bottom = bun_bottom()
    bottom.data.materials.append(bread_material("BunBottomMat", gloss=False))

    cam34 = F.camera("Cam34", (0.0, -4.0, 2.3), target=(0, 0, 0.45), fov=28)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(F.OUT, "bun.blend"))
    F.render(cam34, "bun-34.png")
    print("done", flush=True)
