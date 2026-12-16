"""The scroll hero: a printer builds the book tower layer by layer.
venv/bin/python printer.py <out_dir> <first> <last> [samples] [w h]"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector

import lib
import products
from lib import PLA, box, cyl, mat_plain, profile_solid, rounded_rect, torus

N = 240  # frames 0..N-1 (v3: twice the frames of v1)
U = 119  # the timeline below is written in v1 units 0..119; frame f maps to u = f*U/(N-1)
PRINT_START, PRINT_END = 14, 92

out_dir, first, last = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
samples = int(sys.argv[4]) if len(sys.argv) > 4 else 40
W, H = (int(sys.argv[5]), int(sys.argv[6])) if len(sys.argv) > 6 else (960, 1200)

sc = lib.reset(samples, (W, H))
sc.world.node_tree.nodes["Background"].inputs[0].default_value = lib.hex_rgb("#2A2624")
sc.world.node_tree.nodes["Background"].inputs[1].default_value = 0.35

# ---- set: dark seamless ------------------------------------------------------------------------
cyc = lib.cyclorama(color="#322D2A", r=0.35, scale=1.0, wall_y=0.55)

# ---- printer -----------------------------------------------------------------------------------
graphite = mat_plain("graphite", "#2E2F31", rough=0.5)
alu = mat_plain("alu", "#8D9095", rough=0.32, metal=1.0)
dark_alu = mat_plain("dalu", "#3A3C40", rough=0.35, metal=0.9)
plate_m = mat_plain("pei", "#2B2622", rough=0.75)
bed_m = mat_plain("bed", "#151515", rough=0.4)
brass = mat_plain("brass", "#C9A56A", rough=0.25, metal=1.0)
head_m = mat_plain("head", "#ECE7E1", rough=0.38, coat=0.3)
accent = mat_plain("accent", "#D8B6A6", rough=0.5)
screen_m = bpy.data.materials.new("screen")
screen_m.use_nodes = True
em = screen_m.node_tree.nodes.new("ShaderNodeEmission")
em.inputs[0].default_value = lib.hex_rgb("#F3D9CB")
em.inputs[1].default_value = 1.4
screen_m.node_tree.links.new(em.outputs[0], screen_m.node_tree.nodes["Material Output"].inputs["Surface"])

base = profile_solid("base", rounded_rect(0.40, 0.42, 0.04), 0.07, axis="Z", loc=(0, 0, 0.035), mat=graphite, bevel=0.006)
foot_objs = [cyl(f"foot{i}", 0.018, 0.008, (sx * 0.17, sy * 0.18, -0.002), mat=bed_m) for i, (sx, sy) in
             enumerate([(-1, -1), (1, -1), (-1, 1), (1, 1)])]
box("screen", (0.07, 0.002, 0.03), (0.12, -0.211, 0.04), bevel=0.0, mat=screen_m)
box("rail_l", (0.012, 0.40, 0.012), (-0.07, 0, 0.076), bevel=0.002, mat=alu)
box("rail_r", (0.012, 0.40, 0.012), (0.07, 0, 0.076), bevel=0.002, mat=alu)

# bed (moves in Y); everything printed is parented to it
bed = bpy.data.objects.new("bed_root", None)
lib.link(bed)
slab = box("bed_slab", (0.27, 0.27, 0.012), (0, 0, 0.088), bevel=0.003, mat=bed_m)
plate = box("pei", (0.256, 0.256, 0.0025), (0, 0, 0.0955), bevel=0.0008, mat=plate_m)
for o in (slab, plate):
    o.parent = bed
BED_TOP = 0.097

# Z column on the left, gantry beam across
col = box("column", (0.045, 0.05, 0.46), (-0.215, 0.05, 0.07 + 0.23), bevel=0.004, mat=graphite)
cap = box("colcap", (0.05, 0.055, 0.02), (-0.215, 0.05, 0.54), bevel=0.006, mat=graphite)
gantry = bpy.data.objects.new("gantry_root", None)
lib.link(gantry)
beam = box("beam", (0.40, 0.03, 0.034), (0.0, 0.05, 0), bevel=0.003, mat=dark_alu)
beam.parent = gantry
carriage = box("zcar", (0.06, 0.06, 0.06), (-0.215, 0.05, 0), bevel=0.006, mat=graphite)
carriage.parent = gantry

head = bpy.data.objects.new("head_root", None)
lib.link(head)
head.parent = gantry
hb = profile_solid("headbody", rounded_rect(0.07, 0.095, 0.016), 0.07, axis="Y", loc=(0, 0.01, 0.032), mat=head_m, bevel=0.005)
hb.parent = head
panel = profile_solid("panel", rounded_rect(0.052, 0.056, 0.01), 0.004, axis="Y", loc=(0, -0.0255, 0.042), mat=graphite, bevel=0.0012)
panel.parent = head
fan = cyl("fan", 0.019, 0.003, (0, -0.0275, 0.042), rot=(math.pi / 2, 0, 0), mat=mat_plain("fan", "#151515", 0.6))
fan.parent = head
hub = cyl("hub", 0.006, 0.004, (0, -0.029, 0.042), rot=(math.pi / 2, 0, 0), mat=accent)
hub.parent = head
stripe = box("stripe", (0.036, 0.003, 0.004), (0, -0.0255, 0.004), bevel=0.0015, mat=screen_m)
stripe.parent = head
noz_body = cyl("nozbody", 0.007, 0.018, (0, 0.0, -0.022), mat=alu)
noz_body.parent = head
bpy.ops.mesh.primitive_cone_add(vertices=48, radius1=0.006, radius2=0.0008, depth=0.012, location=(0, 0, -0.037),
                                rotation=(math.pi, 0, 0))
tip = bpy.context.active_object
tip.name = "tip"
lib.assign(tip, brass)
bpy.ops.object.shade_smooth()
tip.parent = head
NOZZLE_DROP = -0.043  # tip below the head origin

# spool on the column
spool_root = bpy.data.objects.new("spool_root", None)
lib.link(spool_root)
spool_root.location = (-0.215, 0.05 + 0.06, 0.47)
sp1 = cyl("spool_a", 0.1, 0.006, (0, 0, 0), rot=(0, math.pi / 2, 0), mat=bed_m)
sp2 = cyl("spool_b", 0.1, 0.006, (0.065, 0, 0), rot=(0, math.pi / 2, 0), mat=bed_m)
fil = cyl("spool_fil", 0.082, 0.06, (0.0325, 0, 0), rot=(0, math.pi / 2, 0), mat=lib.mat_pla("fil", PLA["sand"], layer_mm=0.8))
for o in (sp1, sp2, fil):
    o.parent = spool_root
spool_root.location.x = -0.215 - 0.11

# ---- the print ---------------------------------------------------------------------------------
cut = bpy.data.objects.new("cut", None)
lib.link(cut)
S = 0.5
tower = products.book_tower(color="sand", books=False, scale=S, clip=cut)
lo, hi = lib.bbox(tower)
TOWER_H = hi.z - lo.z
for o in tower:
    o.location.z += BED_TOP - lo.z
    o.parent = bed
# ---- books for the last frames: they drop in after the print -------------------------------------
TW, TD = 0.24 * S, 0.16 * S


def smooth(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def ease_io(t):
    t = max(0.0, min(1.0, t))
    return 0.5 - 0.5 * math.cos(math.pi * t)


cam = lib.camera((0, -1, 0.3), (0, 0, 0.2), lens=50)
cam.data.dof.use_dof = True
cam.data.dof.aperture_fstop = 5.6

# lights
key = lib.area("key", (-0.7, -0.6, 0.9), (0, 0, 0.18), 0.8, 85, "#FFE9DA")
fill = lib.area("fill", (0.8, -0.7, 0.35), (0, 0, 0.18), 0.9, 14, "#E6E8FF")
rim = lib.area("rim", (0.35, 0.7, 0.8), (0, 0, 0.2), 0.5, 70, "#FFD9C2")
top = lib.area("top", (0, -0.1, 1.0), (0, 0, 0.1), 1.0, 18, "#FFFFFF")
glow = bpy.data.lights.new("hot", "POINT")
glow.energy = 0.0
glow.color = lib.hex_rgb("#FF8A4C")[:3]
glow.shadow_soft_size = 0.004
glow_ob = bpy.data.objects.new("hot", glow)
lib.link(glow_ob)


def lerp(a, b, t):
    return a + (b - a) * t


def lerpv(a, b, t):
    return Vector(a).lerp(Vector(b), t)


# camera keys: (frame, location, target, lens)
CAM = [
    (0, (0.66, -0.80, 0.52), (-0.02, 0.03, 0.24), 44),
    (14, (0.50, -0.62, 0.34), (0.0, 0.0, 0.14), 50),
    (55, (0.30, -0.52, 0.27), (0.0, 0.0, 0.17), 55),
    (92, (-0.08, -0.56, 0.32), (0.0, 0.0, 0.18), 55),
    (119, (-0.34, -0.50, 0.24), (0.0, -0.05, 0.16), 62),
]


def cam_at(f):
    for (f0, l0, t0, z0), (f1, l1, t1, z1) in zip(CAM, CAM[1:]):
        if f0 <= f <= f1:
            t = ease_io((f - f0) / (f1 - f0))
            return lerpv(l0, l1, t), lerpv(t0, t1, t), lerp(z0, z1, t)
    return Vector(CAM[-1][1]), Vector(CAM[-1][2]), CAM[-1][3]


def set_frame(f):
    # print progress
    p = (f - PRINT_START) / (PRINT_END - PRINT_START)
    p = max(0.0, min(1.0, p))
    pe = p  # linear: progress equals scroll
    layer = BED_TOP + 0.0004 + pe * (TOWER_H + 0.001)
    printing = PRINT_START <= f < PRINT_END
    if f >= PRINT_END:
        layer = BED_TOP + TOWER_H + 0.05
    cut.location.z = layer if f >= PRINT_START else BED_TOP - 0.01
    # nozzle path over the part: a smooth sweep across the footprint
    if printing:
        # both start at 0, so the head and bed leave the rest position without a jump
        u = f - PRINT_START
        hx = 0.5 * TW * math.sin(u * 0.9)
        by = 0.5 * TD * math.sin(u * 0.6)
        gz = layer
    elif f < PRINT_START:
        t = smooth(f / PRINT_START)
        hx = lerp(0.12, 0.0, t)
        by = lerp(-0.04, 0.0, t)
        gz = BED_TOP + lerp(0.06, 0.0, t)
    else:
        t = smooth((f - PRINT_END) / 14)
        u = PRINT_END - PRINT_START
        hx = lerp(0.5 * TW * math.sin(u * 0.9), 0.14, t)
        by = lerp(0.5 * TD * math.sin(u * 0.6), -0.07, smooth((f - PRINT_END) / 18))
        gz = BED_TOP + TOWER_H + 0.004 + 0.06 * t
    # the gantry carries the head; the tip sits on the layer
    gantry.location = (0, 0, gz - NOZZLE_DROP - 0.0)
    head.location = (hx, 0.0, 0.0)
    bed.location = (0, by, 0)
    # hot light at the nozzle while printing
    glow_ob.location = (hx, -0.002 + by * 0 + 0.0, gz + 0.004)
    glow_ob.location.y = 0.0
    glow.energy = 0.35 if printing else 0.0
    loc, tgt, lens = cam_at(f)
    cam.location = loc
    lib.look_at(cam, tgt)
    cam.data.lens = lens
    cam.data.dof.focus_distance = (tgt - loc).length


os.makedirs(out_dir, exist_ok=True)
for f in range(first, last + 1):
    set_frame(f * U / (N - 1))
    bpy.context.view_layer.update()
    lib.render(os.path.join(out_dir, f"f{f:03d}.png"))
    print("frame", f, flush=True)
