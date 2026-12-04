"""Phase 3c: one slice of melted American cheese draped over a patty-sized proxy.

Run:  <venv>/bin/python -I cheese.py
Writes out/cheese-34.png, cheese.blend
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector, noise

import food_lib as F



def cheese_slice(name="Cheese", size=1.8, patty_r=1.0, thickness=0.026, seed=1.0, rot=math.radians(22)):
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=90, y_subdivisions=90, size=size, location=(0, 0, 0))
    obj = bpy.context.active_object
    obj.name = name

    def drape(co, n):
        x, y, z = co
        # rotate the square so corners do not align with the camera
        xr = x * math.cos(rot) - y * math.sin(rot)
        yr = x * math.sin(rot) + y * math.cos(rot)
        d = math.hypot(xr, yr)
        # on the patty: nearly flat with soft melt pooling; past the edge: droop with a melted curl
        over = max(0.0, d - patty_r * 0.96)
        zz = 0.0
        if over > 0:
            # melted cheese folds down over the patty edge, more at the corners
            # soft melted drape: eases off the edge, no crease
            zz -= 1.9 * over ** 1.45
            zz -= 0.14 * over * (0.5 + 0.5 * math.sin(math.atan2(yr, xr) * 4 + seed))
        else:
            # slight pooling toward the centre of the patty
            zz -= 0.01 * (1 - d / (patty_r * 0.96)) ** 2
        zz += 0.012 * noise.noise(Vector((xr * 3.0 + seed, yr * 3.0, 0))) + 0.004 * noise.noise(Vector((xr * 14.0, yr * 14.0, seed)))
        # corners soften: round the far corners of the square
        return Vector((xr, yr, zz))

    F.displace_verts(obj, drape)
    # give it thickness
    sol = obj.modifiers.new("Solidify", "SOLIDIFY")
    sol.thickness = thickness
    sol.offset = 1.0
    F.apply_modifiers(obj)
    # soften the sharp square corners into melted rounded ones
    bv = obj.modifiers.new("Bevel", "BEVEL")
    bv.width = 0.06
    bv.segments = 3
    F.apply_modifiers(obj)
    F.smooth(obj)
    F.uv_smart(obj)
    return obj


def cheese_material():
    mat, nt, p = F.new_material("CheeseMat")
    tex = F.node(nt, "ShaderNodeTexCoord")
    n = F.node(nt, "ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = 6.0
    n.inputs["Detail"].default_value = 3.0
    F.link(nt, tex, "Object", n, "Vector")
    col = F.ramp(nt, [(0.3, (0.95, 0.42, 0.03, 1)), (0.7, (1.0, 0.55, 0.06, 1)), (1.0, (1.0, 0.66, 0.14, 1))])
    F.link(nt, n, "Fac", col, "Fac")
    F.link(nt, col, "Color", p, "Base Color")
    p.inputs["Roughness"].default_value = 0.25
    F.set_input(p, "Specular IOR Level", 0.55)
    F.set_input(p, "Subsurface Weight", 0.22)
    try:
        p.inputs["Subsurface Radius"].default_value = (0.3, 0.1, 0.01)
        p.inputs["Subsurface Scale"].default_value = 0.08
    except Exception:
        pass
    F.set_input(p, "Coat Weight", 0.5)
    F.set_input(p, "Coat Roughness", 0.2)
    bump = F.node(nt, "ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.15
    bump.inputs["Distance"].default_value = 0.01
    bn = F.node(nt, "ShaderNodeTexNoise")
    bn.inputs["Scale"].default_value = 25.0
    F.link(nt, tex, "Object", bn, "Vector")
    F.link(nt, bn, "Fac", bump, "Height")
    F.link(nt, bump, "Normal", p, "Normal")
    return mat



if __name__ == "__main__":
    F.reset_scene()
    F.studio_lighting()
    F.ground()
    # a plain dark proxy patty so the drape reads; the real patty comes from patty.py
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=1.0, depth=0.19, location=(0, 0, 0.095))
    proxy = bpy.context.active_object
    pm, pnt, pp = F.new_material("ProxyMat")
    pp.inputs["Base Color"].default_value = (0.16, 0.07, 0.035, 1)
    pp.inputs["Roughness"].default_value = 0.7
    proxy.data.materials.append(pm)

    cheese = cheese_slice()
    cheese.data.materials.append(cheese_material())
    cheese.location.z = 0.19

    cam34 = F.camera("Cam34", (0.0, -3.6, 1.9), target=(0, 0, 0.15), fov=28)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(F.OUT, "cheese.blend"))
    F.render(cam34, "cheese-34.png")
    print("done", flush=True)
