"""Procedural models of the 15 Oleya products. Units: meters. Wall pieces mount on the wall at y=0
and stick out toward -Y; floor pieces stand on z=0."""
import math
import random

import bpy

from lib import (PLA, arch, darker, assign, box, cyl, mat_pla, mat_plain, profile_solid, rounded_rect,
                 text_solid, torus)

BOOK_COLORS = ["#2F3A4A", "#8A3B2E", "#D9CDB8", "#56624E", "#C7A36A", "#1F1F1F", "#9C8576", "#B9B2A6"]


def book(name, w, d, h, loc, color, rot_z=0.0):
    cover = mat_plain(name + "c", color, rough=0.55)
    pages = mat_plain(name + "p", "#F1E9DA", rough=0.9)
    x, y, z = loc
    t = min(0.0018, h * 0.12)
    objs = [
        box(name + "_pages", (w - 0.004, d - 0.003, h - 2 * t), (x, y + 0.0015, z + h / 2), bevel=0.0004, mat=pages),
        box(name + "_top", (w, d, t), (x, y, z + h - t / 2), bevel=0.0006, mat=cover),
        box(name + "_bot", (w, d, t), (x, y, z + t / 2), bevel=0.0006, mat=cover),
        box(name + "_spine", (w, t, h), (x, y - d / 2 + t / 2, z + h / 2), bevel=0.0008, mat=cover),
    ]
    if rot_z:
        import mathutils
        piv = mathutils.Vector((x, y, z))
        for o in objs:
            o.location = piv + mathutils.Matrix.Rotation(rot_z, 3, "Z") @ (o.location - piv)
            o.rotation_euler.z += rot_z
    return objs


# 1 ---------------------------------------------------------------------------------------------
def book_tower(color="white", books=True, scale=1.0, clip=None):
    m = mat_pla("tower", PLA[color], clip=clip)
    W, D, T, H, LIP = 0.24 * scale, 0.16 * scale, 0.007 * scale, 0.085 * scale, 0.022 * scale
    objs = []
    n = 5
    for i in range(n):
        z = i * H
        # shelf
        objs.append(box(f"shelf{i}", (W, D, T), (0, 0, z + T / 2), bevel=0.0015 * scale, mat=m))
        # wall on alternating ends, rising to the next shelf
        side = -1 if i % 2 == 0 else 1
        if i < n - 1:
            objs.append(box(f"wall{i}", (T, D, H), (side * (W / 2 - T / 2), 0, z + H / 2 + T / 2), bevel=0.0015 * scale, mat=m))
        # lip at the open end
        objs.append(box(f"lip{i}", (T, D, LIP), (-side * (W / 2 - T / 2), 0, z + T + LIP / 2 - 0.0005), bevel=0.0015 * scale, mat=m))
    if books:
        rnd = random.Random(7)
        for i in range(n):
            z = i * H + T
            room = H - T - 0.004 * scale
            hh = 0
            k = 0
            while k < 3:
                bh = rnd.uniform(0.018, 0.03) * scale
                if hh + bh > room - 0.012 * scale:
                    break
                bw = rnd.uniform(0.17, 0.2) * scale
                bd = rnd.uniform(0.12, 0.145) * scale
                objs += book(f"b{i}{k}", bw, bd, bh, (rnd.uniform(-0.01, 0.01) * scale, rnd.uniform(-0.008, 0.008), z + hh),
                             BOOK_COLORS[(i * 3 + k) % len(BOOK_COLORS)], rot_z=rnd.uniform(-0.06, 0.06))
                hh += bh
                k += 1
    return objs


# 2 ---------------------------------------------------------------------------------------------
def floating_shelf(color="white"):
    m = mat_pla("floating", PLA[color])
    objs = []
    # wall plate and the shelf blade that slides into the bottom book
    objs.append(box("plate", (0.12, 0.006, 0.05), (0, -0.003, 0.30), bevel=0.0012, mat=m))
    objs.append(box("blade", (0.11, 0.15, 0.004), (0, -0.078, 0.282), bevel=0.0008, mat=m))
    objs.append(box("gusset", (0.006, 0.04, 0.03), (0, -0.026, 0.292), bevel=0.0008, mat=m))
    # books float: the bottom one hides the blade
    z = 0.282 - 0.008
    rnd = random.Random(3)
    hh = 0
    for k, c in enumerate(["#D9CDB8", "#2F3A4A", "#8A3B2E", "#56624E"]):
        bh = [0.03, 0.026, 0.022, 0.028][k]
        objs += book(f"fb{k}", 0.2, 0.155, bh, (0.0, -0.078, z + hh), c, rot_z=rnd.uniform(-0.04, 0.04) if k else 0)
        hh += bh
    # the open bottom book: show the blade inside, cut the pages away
    return objs


# 3 ---------------------------------------------------------------------------------------------
def towel_rack(color="white"):
    from lib import to_mesh
    m = mat_pla("towel", PLA[color])
    objs = [profile_solid("plate", rounded_rect(0.1, 0.03, 0.01), 0.006, axis="Y", loc=(0, -0.003, 0.33), mat=m, bevel=0.0012)]
    cu = bpy.data.curves.new("u", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = 0.0055
    cu.bevel_resolution = 6
    sp = cu.splines.new("POLY")
    r, L, half = 0.022, 0.11, 0.04
    pts = [(-half, -0.004, 0.33), (-half, -L + r, 0.33)]
    for i in range(1, 12):
        t = math.pi * i / 12
        pts.append((-half + r - r * math.cos(t) if False else -half + (half) * (1 - math.cos(t)), -L + r - r * math.sin(t), 0.33))
    pts += [(half, -L + r, 0.33), (half, -0.004, 0.33)]
    sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        sp.points[i].co = (*p, 1)
    ob = bpy.data.objects.new("ubar", cu)
    bpy.context.scene.collection.objects.link(ob)
    cu.materials.append(m)
    objs.append(to_mesh(ob))
    # a hand towel folded over the front of the U
    cloth = mat_plain("cloth", "#8F9B8A", rough=0.98)  # sage, so the rack reads against the towel
    th = 0.009
    prof = []
    yb = -L + r - r - 0.006
    for i in range(0, 13):
        t = math.pi * i / 12
        prof.append((yb + 0.012 - 0.012 * math.cos(t), 0.33 + 0.006 + 0.012 * math.sin(t) - 0.006))
    outer = [(yb + 0.024 + 0.002, 0.33 - 0.12)] + prof[::-1] + [(yb - 0.002, 0.33 - 0.095)]
    inner = [(yb + th - 0.002, 0.33 - 0.095)] + [(yb + 0.012 - (0.012 - th) * math.cos(math.pi * i / 12),
                                                    0.33 + (0.012 - th) * math.sin(math.pi * i / 12)) for i in range(0, 13)] + [(yb + 0.024 - th + 0.002, 0.33 - 0.12)]
    poly = outer + inner[::-1]
    tw = profile_solid("towel_cloth", [(-y, z) for y, z in poly], 0.066, axis="X", loc=(0, 0, 0), mat=cloth, bevel=0.003)
    tw.rotation_euler = (math.pi / 2, 0, -math.pi / 2)
    objs.append(tw)
    return objs


# 4 ---------------------------------------------------------------------------------------------
def arch_key_shelf(color="white"):
    m = mat_pla("archkey", PLA[color])
    objs = [profile_solid("back", arch(0.2, 0.24), 0.008, axis="Y", loc=(0, -0.004, 0.2), mat=m)]
    objs.append(box("ledge", (0.2, 0.06, 0.008), (0, -0.034, 0.2 + 0.004), bevel=0.002, mat=m))
    objs.append(box("lip", (0.2, 0.006, 0.016), (0, -0.061, 0.2 + 0.012), bevel=0.0015, mat=m))
    for i in range(4):
        x = -0.07 + i * 0.0467
        objs.append(cyl(f"peg{i}", 0.0045, 0.03, (x, -0.019, 0.25), rot=(math.pi / 2, 0, 0), mat=m, bevel=0.001))
        objs.append(cyl(f"cap{i}", 0.007, 0.004, (x, -0.034, 0.25), rot=(math.pi / 2, 0, 0), mat=m, bevel=0.0012))
    brass = mat_plain("brass", "#C9A56A", rough=0.28, metal=1.0)
    objs.append(torus("ring", 0.011, 0.0012, (-0.07 + 0.0467, -0.03, 0.235), rot=(0, math.radians(90), 0), mat=brass))
    objs.append(box("key", (0.004, 0.0025, 0.035), (-0.07 + 0.0467, -0.03, 0.208), bevel=0.0006, mat=brass))
    return objs


# 5 ---------------------------------------------------------------------------------------------
def toothbrush_box(color="white"):
    m = mat_pla("tbox", PLA[color])
    objs = [profile_solid("body", rounded_rect(0.09, 0.19, 0.018), 0.06, axis="Y", loc=(0, -0.03, 0.3), mat=m, bevel=0.002)]
    lid = profile_solid("lid", rounded_rect(0.094, 0.05, 0.018), 0.064, axis="Y", loc=(0, -0.03, 0.4), mat=m, bevel=0.002)
    lid.rotation_euler.x += math.radians(-28)
    lid.location = (0, -0.038, 0.392)
    objs.append(lid)
    groove = mat_pla("tbox_g", darker(PLA[color], 0.85))
    objs.append(box("band", (0.092, 0.062, 0.004), (0, -0.03, 0.385), bevel=0.001, mat=groove))
    brushes = [("#E7E3DA", -0.018), ("#9DB3B0", 0.016)]
    for c, x in brushes:
        bm = mat_plain("brush" + c, c, rough=0.35)
        objs.append(cyl("h" + c, 0.0055, 0.13, (x, -0.03, 0.38), mat=bm, bevel=0.002))
    return objs


# 6 ---------------------------------------------------------------------------------------------
def u_shelf(color="white"):
    m = mat_pla("ushelf", PLA[color])
    L, D, T = 0.4, 0.11, 0.006
    prof = [(0, 0), (-D, 0), (-D, 0.05), (-D + T, 0.05), (-D + T, T), (-T, T), (-T, 0.05), (0, 0.05)]
    ob = profile_solid("u", [(-y, z) for y, z in prof], L, axis="X", loc=(0, 0, 0.27), mat=m, bevel=0.0015)
    ob.rotation_euler = (math.pi / 2, 0, -math.pi / 2)
    objs = [ob]
    # props: a small vase and a candle
    v = mat_plain("vase", "#E9E2D6", rough=0.5)
    objs.append(cyl("vase", 0.022, 0.09, (-0.1, -0.055, 0.282 + 0.045), mat=v, bevel=0.004))
    objs.append(cyl("candle", 0.03, 0.05, (0.08, -0.055, 0.282 + 0.025), mat=mat_plain("candle", "#F3EEE6", 0.7), bevel=0.003))
    objs += book("ub", 0.12, 0.09, 0.022, (0.0, -0.055, 0.282), "#56624E", rot_z=0.15)
    return objs


# 7 ---------------------------------------------------------------------------------------------
def shower_shelf(color="white"):
    m = mat_pla("shower", PLA[color])
    W, D = 0.26, 0.11
    holes = []
    for i in range(7):
        x = -0.09 + i * 0.03
        holes.append(rounded_rect(0.012, 0.07, 0.006, cx=x, cy=-D / 2 - 0.006))
    floor = profile_solid("floor", rounded_rect(W, D, 0.02, cy=-D / 2), 0.008, axis="Z", loc=(0, 0, 0.26), mat=m,
                          bevel=0.0015, holes=holes)
    objs = [floor]
    objs.append(box("rail", (W, 0.006, 0.03), (0, -D + 0.003, 0.276), bevel=0.0018, mat=m))
    objs.append(box("back", (W, 0.008, 0.08), (0, -0.004, 0.3), bevel=0.002, mat=m))
    tile = mat_plain("tile", "#DCD6CE", rough=0.25)
    for i, (c, x, h) in enumerate([("#E9DED3", -0.07, 0.17), ("#6E7C70", 0.0, 0.15), ("#2C2C2C", 0.07, 0.12)]):
        bm = mat_plain(f"bot{i}", c, rough=0.3)
        objs.append(cyl(f"bot{i}", 0.026, h, (x, -0.055, 0.264 + h / 2), mat=bm, bevel=0.01))
        objs.append(cyl(f"pump{i}", 0.009, 0.02, (x, -0.055, 0.264 + h + 0.01), mat=mat_plain(f"pp{i}", "#1C1C1C", 0.4)))
    return objs


# 8 ---------------------------------------------------------------------------------------------
def folding_hooks(color="white"):
    m = mat_pla("fold", PLA[color])
    dark = mat_pla("fold_slot", darker(PLA[color]))
    objs = []
    for i, x in enumerate([-0.075, 0.0, 0.075]):
        objs.append(profile_solid(f"plate{i}", rounded_rect(0.045, 0.09, 0.012), 0.006, axis="Y", loc=(x, -0.003, 0.3), mat=m,
                                  bevel=0.0012))
        objs.append(box(f"slot{i}", (0.016, 0.002, 0.066), (x, -0.0055, 0.302), bevel=0.0006, mat=dark))
        if i == 1:
            # folded out: an arm from the bottom of the slot with a tip that turns up
            objs.append(box("arm", (0.012, 0.06, 0.008), (x, -0.036, 0.273), bevel=0.0025, mat=m))
            objs.append(box("tip", (0.012, 0.008, 0.026), (x, -0.062, 0.284), bevel=0.0025, mat=m))
            objs.append(cyl("pin", 0.003, 0.02, (x, -0.007, 0.273), rot=(0, math.pi / 2, 0), mat=m))
        else:
            objs.append(box(f"flat{i}", (0.012, 0.005, 0.06), (x, -0.006, 0.302), bevel=0.002, mat=m))
    return objs


# 9 ---------------------------------------------------------------------------------------------
def tilt_box(color="white"):
    m = mat_pla("tilt", PLA[color])
    back = profile_solid("back", rounded_rect(0.11, 0.15, 0.014), 0.006, axis="Y", loc=(0, -0.003, 0.3), mat=m, bevel=0.0012)
    bin_ = box("bin", (0.1, 0.05, 0.11), (0, -0.03, 0.31), bevel=0.006, mat=m)
    bin_.rotation_euler.x = math.radians(-22)
    bin_.location = (0, -0.042, 0.305)
    inner = box("cotton", (0.08, 0.035, 0.03), (0, -0.05, 0.36), bevel=0.008, mat=mat_plain("cotton", "#FBFAF7", 0.95))
    inner.rotation_euler.x = math.radians(-22)
    return [back, bin_, inner]


# 10 --------------------------------------------------------------------------------------------
def phone_pocket(color="white"):
    m = mat_pla("pocket", PLA[color])
    objs = [profile_solid("pocket", rounded_rect(0.09, 0.12, 0.016), 0.028, axis="Y", loc=(0, -0.016, 0.24), mat=m, bevel=0.002)]
    phone = box("phone", (0.074, 0.009, 0.155), (0, -0.016, 0.31), bevel=0.008, mat=mat_plain("ph", "#2A2B2E", 0.35, coat=0.25))
    screen = box("screen", (0.068, 0.0005, 0.148), (0, -0.0207, 0.31), bevel=0.0, mat=mat_plain("scr", "#121316", 0.12))
    cable = cyl("cable", 0.0018, 0.1, (0, -0.012, 0.13), mat=mat_plain("cab", "#EDEBE7", 0.6))
    return objs + [phone, screen, cable]


# 11 --------------------------------------------------------------------------------------------
def five_hooks(color="white"):
    m = mat_pla("five", PLA[color])
    objs = [profile_solid("rail", rounded_rect(0.42, 0.045, 0.012), 0.012, axis="Y", loc=(0, -0.006, 0.3), mat=m, bevel=0.0015)]
    for i in range(5):
        x = -0.16 + i * 0.08
        prof = [(0, 0), (0, 0.012), (0.04, 0.012), (0.05, 0.03), (0.06, 0.03), (0.05, 0.0)]
        hk = profile_solid(f"hk{i}", [(-p[0], p[1]) for p in prof], 0.014, axis="X", loc=(x, 0, 0.29), mat=m, bevel=0.002)
        hk.rotation_euler = (math.pi / 2, 0, math.pi / 2)
        hk.location = (x, -0.012, 0.29)
        objs.append(hk)
    return objs


# 12 --------------------------------------------------------------------------------------------
def sunglasses_rail(color="white"):
    m = mat_pla("sun", PLA[color])
    objs = [profile_solid("rail", rounded_rect(0.36, 0.03, 0.01), 0.01, axis="Y", loc=(0, -0.005, 0.32), mat=m, bevel=0.0015)]
    frame = mat_plain("frame", "#1B1A19", 0.25, coat=0.4)
    lens = mat_plain("lens", "#2D241D", 0.05, coat=1.0)
    for i in range(3):
        x = -0.12 + i * 0.12
        objs.append(box(f"arm{i}", (0.012, 0.05, 0.008), (x, -0.03, 0.32), bevel=0.003, mat=m))
        # glasses hanging by the bridge
        for s in (-1, 1):
            objs.append(torus(f"rim{i}{s}", 0.022, 0.0025, (x + s * 0.026, -0.05, 0.296), rot=(math.pi / 2, 0, 0), mat=frame))
            objs.append(cyl(f"lens{i}{s}", 0.021, 0.002, (x + s * 0.026, -0.05, 0.296), rot=(math.pi / 2, 0, 0), mat=lens))
        objs.append(box(f"bridge{i}", (0.012, 0.003, 0.003), (x, -0.05, 0.31), bevel=0.001, mat=frame))
    return objs


# 13 --------------------------------------------------------------------------------------------
def door_name(color="white", name="Noa", font="Jost-SemiBold.ttf"):
    m = mat_pla("door", PLA[color])
    wood = mat_plain("trim", "#F6F3EE", rough=0.45)
    objs = [box("trim", (0.5, 0.022, 0.07), (0, -0.011, 0.215), bevel=0.004, mat=wood),
            box("trimcap", (0.52, 0.03, 0.012), (0, -0.015, 0.256), bevel=0.003, mat=wood)]
    t, (w, h) = text_solid("name", name, font, 0.1, 0.012, mat=m)
    t.location = (0, -0.016, 0.262 + 0.004)
    base = box("clip", (w + 0.012, 0.03, 0.005), (0, -0.015, 0.2645), bevel=0.0015, mat=m)
    lip = box("cliplip", (w + 0.012, 0.004, 0.018), (0, -0.032, 0.256), bevel=0.0012, mat=m)
    return objs + [t, base, lip]


# 14 --------------------------------------------------------------------------------------------
def calligraphy_keychain(color="white", name="سلمى", font="Amiri-Bold.ttf"):
    m = mat_pla("calli", PLA[color])
    t, (w, h) = text_solid("calli", name, font, 0.07, 0.004, mat=m, direction="rtl")
    z0 = 0.26
    t.location = (0, -0.012, z0)
    bar = profile_solid("bar", rounded_rect(w + 0.012, 0.006, 0.003), 0.003, axis="Y", loc=(0, -0.0105, z0 + 0.0015), mat=m, bevel=0.0006)
    steel = mat_plain("steel", "#C4C6C8", rough=0.2, metal=1.0)
    brass = mat_plain("brass", "#C9A56A", rough=0.3, metal=1.0)
    x = w / 2 + 0.011
    zl = z0 + 0.004
    objs = [t, bar,
            torus("loop", 0.005, 0.0019, (x, -0.0105, zl), rot=(math.pi / 2, 0, 0), mat=m),
            torus("ring", 0.014, 0.001, (x, -0.0105, zl + 0.017), rot=(0, math.pi / 2, 0), mat=steel),
            cyl("hookpin", 0.0025, 0.03, (x, -0.012, zl + 0.029), rot=(math.pi / 2, 0, 0), mat=brass),
            cyl("hookcap", 0.006, 0.003, (x, -0.027, zl + 0.029), rot=(math.pi / 2, 0, 0), mat=brass, bevel=0.001),
            cyl("hookrose", 0.009, 0.003, (x, -0.0015, zl + 0.029), rot=(math.pi / 2, 0, 0), mat=brass, bevel=0.001)]
    return objs


def hang(objs, w, h, m, top):
    """A loop on top, a steel ring, a small brass hook in the wall."""
    steel = mat_plain("steel", "#C4C6C8", rough=0.2, metal=1.0)
    brass = mat_plain("brass", "#C9A56A", rough=0.3, metal=1.0)
    objs.append(torus("loop", 0.005, 0.0019, (0, -0.012, top + 0.003), rot=(math.pi / 2, 0, 0), mat=m))
    objs.append(torus("ring", 0.014, 0.001, (0, -0.012, top + 0.02), rot=(0, math.pi / 2, 0), mat=steel))
    objs.append(cyl("hookpin", 0.0025, 0.03, (0, -0.012, top + 0.032), rot=(math.pi / 2, 0, 0), mat=brass))
    objs.append(cyl("hookcap", 0.006, 0.003, (0, -0.027, top + 0.032), rot=(math.pi / 2, 0, 0), mat=brass, bevel=0.001))
    objs.append(cyl("hookrose", 0.009, 0.003, (0, -0.0015, top + 0.032), rot=(math.pi / 2, 0, 0), mat=brass, bevel=0.001))
    return objs


# 15 --------------------------------------------------------------------------------------------
def name_keychain(color="white", name="Lina"):
    m = mat_pla("namek", PLA[color])
    t, (w, h) = text_solid("namet", name, "Jost-SemiBold.ttf", 0.032, 0.006, mat=m)
    base = 0.26
    t.location = (0, -0.012, base)
    fh = h + 0.02
    frame = profile_solid("frame", rounded_rect(w + 0.018, fh, 0.01), 0.004, axis="Y", loc=(0, -0.0105, base + h / 2),
                          mat=m, bevel=0.0008, holes=[rounded_rect(w + 0.008, h + 0.01, 0.007)])
    return hang([t, frame], w, h, m, top=base + h / 2 + fh / 2)


PRODUCTS = {
    "book-tower": book_tower,
    "floating-bookshelf": floating_shelf,
    "u-towel-rack": towel_rack,
    "arch-key-shelf": arch_key_shelf,
    "toothbrush-box": toothbrush_box,
    "u-floating-shelf": u_shelf,
    "shower-shelf": shower_shelf,
    "folding-hooks": folding_hooks,
    "tilt-bath-box": tilt_box,
    "phone-pocket": phone_pocket,
    "hook-rail": five_hooks,
    "sunglasses-rail": sunglasses_rail,
    "door-frame-name": door_name,
    "calligraphy-keychain": calligraphy_keychain,
    "name-keychain": name_keychain,
}
