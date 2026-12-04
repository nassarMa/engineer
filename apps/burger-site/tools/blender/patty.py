"""Phase 3: one photoreal smashed beef patty, rendered from three angles.

Run:  <venv>/bin/python -I patty.py
Writes out/patty-34.png, out/patty-top.png, out/patty-side.png and patty.blend
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector, noise

import food_lib as F

random.seed(7)


def build_patty(name="Patty", radius=1.03, thickness=0.19, seed=1.0):
    obj = F.disc_grid(name, radius=radius, thickness=thickness, res=120, bevel=0.035, bevel_segments=3)

    def deform(co, n):
        x, y, z = co
        r = math.hypot(x, y)
        a = math.atan2(y, x)
        t = min(1.0, r / radius)
        # irregular, lacy smash edge: low-frequency lobes plus high-frequency crag
        edge = 1.0 + 0.05 * math.sin(a * 5 + seed) + 0.035 * math.sin(a * 9 + 1.3 * seed) + 0.1 * noise.noise(Vector((math.cos(a) * 2.3 + seed, math.sin(a) * 2.3, 0.0)))
        crag = 0.06 * noise.noise(Vector((x * 7.0 + seed, y * 7.0, 0.0)))
        k = 1.0 + (edge - 1.0) * (t ** 2) + crag * (t ** 5)
        x *= k
        y *= k
        if z > thickness * 0.75:
            # crust bubbles, dimples, mince relief; ragged rim slightly higher than the centre
            relief = 0.04 * noise.noise(Vector((x * 5.0, y * 5.0, seed))) + 0.016 * noise.noise(Vector((x * 16.0, y * 16.0, seed * 2))) + 0.007 * noise.noise(Vector((x * 40.0, y * 40.0, seed * 3)))
            z += relief + 0.025 * (t ** 2)
        elif z < thickness * 0.25:
            z += 0.01 * noise.noise(Vector((x * 9.0, y * 9.0, seed + 5)))
        else:
            z += 0.015 * noise.noise(Vector((x * 10.0, y * 10.0, z * 12.0 + seed)))
        return Vector((x, y, z))

    F.displace_verts(obj, deform)
    F.smooth(obj)
    F.uv_smart(obj)
    return obj


def patty_material():
    mat, nt, p = F.new_material("PattyMat")
    tex = F.node(nt, "ShaderNodeTexCoord")
    geo = F.node(nt, "ShaderNodeNewGeometry")

    # mince grains: small voronoi cells with dark crevices between them
    vor = F.node(nt, "ShaderNodeTexVoronoi")
    vor.inputs["Scale"].default_value = 38.0
    vor.inputs["Randomness"].default_value = 1.0
    vor.feature = "F1"
    F.link(nt, tex, "Object", vor, "Vector")
    crev = F.ramp(nt, [(0.0, (1, 1, 1, 1)), (0.55, (1, 1, 1, 1)), (0.82, (0.35, 0.3, 0.28, 1)), (1.0, (0.18, 0.14, 0.12, 1))])
    F.link(nt, vor, "Distance", crev, "Fac")

    # large browning blotches (where the pan touched)
    blotch = F.node(nt, "ShaderNodeTexNoise")
    blotch.inputs["Scale"].default_value = 2.6
    blotch.inputs["Detail"].default_value = 5.0
    blotch.inputs["Roughness"].default_value = 0.55
    F.link(nt, tex, "Object", blotch, "Vector")
    # char specks: sharp threshold on a mid-scale noise
    charn = F.node(nt, "ShaderNodeTexNoise")
    charn.inputs["Scale"].default_value = 9.0
    charn.inputs["Detail"].default_value = 8.0
    charn.inputs["Roughness"].default_value = 0.7
    F.link(nt, tex, "Object", charn, "Vector")
    char = F.ramp(nt, [(0.0, (0, 0, 0, 1)), (0.56, (0, 0, 0, 1)), (0.64, (1, 1, 1, 1)), (1.0, (1, 1, 1, 1))])
    F.link(nt, charn, "Fac", char, "Fac")
    # rendered fat flecks: light, glossy
    fatn = F.node(nt, "ShaderNodeTexVoronoi")
    fatn.inputs["Scale"].default_value = 20.0
    fatn.feature = "F1"
    fatn.inputs["Randomness"].default_value = 0.9
    F.link(nt, tex, "Object", fatn, "Vector")
    fat = F.ramp(nt, [(0.0, (1, 1, 1, 1)), (0.05, (1, 1, 1, 1)), (0.12, (0, 0, 0, 1)), (1.0, (0, 0, 0, 1))])
    F.link(nt, fatn, "Distance", fat, "Fac")

    # how seared: facing-up faces plus blotches, with a spread of values
    sep = F.node(nt, "ShaderNodeSeparateXYZ")
    F.link(nt, geo, "Normal", sep, "Vector")
    sear = F.node(nt, "ShaderNodeMath")
    sear.operation = "MULTIPLY_ADD"
    F.link(nt, blotch, "Fac", sear, 0)
    sear.inputs[1].default_value = 1.1
    upk = F.node(nt, "ShaderNodeMath")
    upk.operation = "MULTIPLY"
    F.link(nt, sep, "Z", upk, 0)
    upk.inputs[1].default_value = -0.18
    F.link(nt, upk, 0, sear, 2)

    col = F.ramp(nt, [
        (0.25, (0.075, 0.030, 0.016, 1)),   # deep crust
        (0.45, (0.17, 0.062, 0.028, 1)),    # dark seared
        (0.60, (0.33, 0.115, 0.05, 1)),     # seared red-brown
        (0.74, (0.46, 0.20, 0.10, 1)),      # cooked meat
        (0.90, (0.55, 0.30, 0.19, 1)),      # lighter, fattier bits
    ])
    F.link(nt, sear, 0, col, "Fac")
    # apply crevices
    m1 = F.node(nt, "ShaderNodeMixRGB")
    m1.blend_type = "MULTIPLY"
    m1.inputs["Fac"].default_value = 1.0
    F.link(nt, col, "Color", m1, "Color1")
    F.link(nt, crev, "Color", m1, "Color2")
    # apply char (mix toward near-black)
    m2 = F.node(nt, "ShaderNodeMixRGB")
    m2.blend_type = "MIX"
    m2.inputs["Color2"].default_value = (0.02, 0.009, 0.006, 1)
    F.link(nt, m1, "Color", m2, "Color1")
    F.link(nt, char, "Color", m2, "Fac")
    # apply fat (mix toward pale warm)
    m3 = F.node(nt, "ShaderNodeMixRGB")
    m3.blend_type = "MIX"
    m3.inputs["Color2"].default_value = (0.50, 0.30, 0.19, 1)
    F.link(nt, m2, "Color", m3, "Color1")
    F.link(nt, fat, "Color", m3, "Fac")
    F.link(nt, m3, "Color", p, "Base Color")

    # roughness: crust 0.7, crevices 0.45, fat 0.22 (wet)
    r1 = F.node(nt, "ShaderNodeMixRGB")
    r1.blend_type = "MIX"
    r1.inputs["Color1"].default_value = (0.7, 0.7, 0.7, 1)
    r1.inputs["Color2"].default_value = (0.2, 0.2, 0.2, 1)
    F.link(nt, fat, "Color", r1, "Fac")
    r2 = F.node(nt, "ShaderNodeMixRGB")
    r2.blend_type = "MIX"
    F.link(nt, r1, "Color", r2, "Color1")
    r2.inputs["Color2"].default_value = (0.42, 0.42, 0.42, 1)
    inv = F.node(nt, "ShaderNodeInvert")
    F.link(nt, crev, "Color", inv, "Color")
    F.link(nt, inv, "Color", r2, "Fac")
    F.link(nt, r2, "Color", p, "Roughness")
    F.set_input(p, "Specular IOR Level", 0.5)
    F.set_input(p, "Subsurface Weight", 0.1)
    try:
        p.inputs["Subsurface Radius"].default_value = (0.08, 0.025, 0.012)
        p.inputs["Subsurface Scale"].default_value = 0.06
    except Exception:
        pass
    F.set_input(p, "Coat Weight", 0.15)
    F.set_input(p, "Coat Roughness", 0.35)

    # bump: grains dominate, fine crust on top
    bump = F.node(nt, "ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.9
    bump.inputs["Distance"].default_value = 0.045
    fine = F.node(nt, "ShaderNodeTexNoise")
    fine.inputs["Scale"].default_value = 90.0
    fine.inputs["Detail"].default_value = 6.0
    F.link(nt, tex, "Object", fine, "Vector")
    bmix = F.node(nt, "ShaderNodeMath")
    bmix.operation = "MULTIPLY_ADD"
    F.link(nt, vor, "Distance", bmix, 0)
    bmix.inputs[1].default_value = -1.0
    F.link(nt, fine, "Fac", bmix, 2)
    F.link(nt, bmix, 0, bump, "Height")
    F.link(nt, bump, "Normal", p, "Normal")
    return mat



if __name__ == "__main__":
    F.reset_scene()
    F.studio_lighting()
    F.ground()
    patty = build_patty()
    patty.data.materials.append(patty_material())

    cam34 = F.camera("Cam34", (0.0, -3.9, 2.4), target=(0, 0, 0.12), fov=26)
    camtop = F.camera("CamTop", (0.0, -0.9, 4.6), target=(0, 0, 0.1), fov=26)
    camside = F.camera("CamSide", (2.2, -3.0, 0.65), target=(0, 0, 0.12), fov=22)

    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(F.OUT, "patty.blend"))
    F.render(cam34, "patty-34.png")
    F.render(camside, "patty-side.png")
    print("done", flush=True)
