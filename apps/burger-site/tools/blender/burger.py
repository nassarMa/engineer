"""Phase 4: one assembled cheeseburger from the proven assets.

Stack (bottom to top): bun bottom, patty, cheese, bun top, with compression:
the patty sinks a little into the crumb, the cheese drapes over the patty,
the top bun presses down on the cheese. Renders a three-quarter hero view and
a lower side view.

Run: <venv>/bin/python -I burger.py [double]
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector

import food_lib as F
import patty as P
import bun as B
import cheese as C

double = "double" in sys.argv

F.reset_scene()
F.studio_lighting()
F.ground()

# measured asset heights (bun radii). Keep in sync with INGREDIENT_GEOMETRY in the app.
BUN_BOTTOM_H = 0.38
CHEESE_H = 0.03
PATTY_H = 0.19
CHEESE_H = 0.03
SINK_PATTY = 0.035     # patty presses into the crumb
SINK_BUN_TOP = 0.025   # the bun presses lightly onto the cheese

bottom = B.bun_bottom()
bottom.data.materials.append(B.bread_material("BunBottomMat", gloss=False))

z = BUN_BOTTOM_H - SINK_PATTY
layers = []
count = 2 if double else 1
for i in range(count):
    pat = P.build_patty(name=f"Patty{i}", radius=1.06, seed=1.0 + i * 2.3)
    pat.data.materials.append(P.patty_material())
    pat.location.z = z
    pat.rotation_euler.z = i * 1.9
    z += PATTY_H - 0.01
    ch = C.cheese_slice(name=f"Cheese{i}", seed=1.0 + i, rot=math.radians(22 + i * 40))
    ch.data.materials.append(C.cheese_material())
    ch.location.z = z
    z += CHEESE_H
    layers += [pat, ch]

top = B.bun_top()
top.data.materials.append(B.bread_material("BunTopMat"))
B.sesame_seeds(top)
top.location.z = z - SINK_BUN_TOP  # seeds are parented to the bun and follow it

cam34 = F.camera("Cam34", (0.0, -4.6, 2.5), target=(0, 0, z * 0.5), fov=27)
camlow = F.camera("CamLow", (1.6, -4.4, 1.1), target=(0, 0, z * 0.45), fov=24)
suffix = "-double" if double else ""
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(F.OUT, f"burger{suffix}.blend"))
if "norender" in sys.argv:
    print("saved only", flush=True)
    sys.exit(0)
F.render(cam34, f"burger{suffix}-34.png")
if "low" in sys.argv:
    F.render(camlow, f"burger{suffix}-low.png")
print("done", flush=True)
