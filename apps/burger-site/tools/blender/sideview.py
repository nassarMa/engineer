"""Render each Ember ingredient alone as a side-view cut-out (transparent PNG),
the way a 2D layer stack wants it: same camera, same light, base at z=0.

Usage: python sideview.py [names...]   (default: all)
Writes out/side-<name>.png and out/side-<name>.json (camera facts for layout).
"""
import json
import math
import os
import sys

import bpy

import food_lib as F
import patty as P
import bun as B
import cheese as C

ELEV = math.radians(13)      # camera elevation, like a plated burger seen from a seat
DIST = 9.0                   # far away with a long lens so layers barely change size with height
FOV = float(os.environ.get("SIDE_FOV", "14"))
RES_X = int(os.environ.get("SIDE_RES", "1400"))
RES_Y = int(RES_X * float(os.environ.get("SIDE_ASPECT", "0.6")))

def build(name):
    if name == "bun-top":
        obj = B.bun_top()
        obj.data.materials.append(B.bread_material("BunTopMat"))
        B.sesame_seeds(obj)
        return obj
    if name == "bun-bottom":
        obj = B.bun_bottom()
        obj.data.materials.append(B.bread_material("BunBottomMat", gloss=False))
        return obj
    if name == "patty":
        obj = P.build_patty(radius=1.06, seed=1.0)
        obj.data.materials.append(P.patty_material())
        return obj
    if name == "cheese":
        obj = C.cheese_slice()
        obj.data.materials.append(C.cheese_material())
        return obj
    raise SystemExit(f"unknown {name}")

names = [a for a in sys.argv[1:] if not a.startswith("-")] or ["bun-bottom", "patty", "cheese", "bun-top"]
for name in names:
    sc = F.reset_scene()
    sc.render.resolution_x = RES_X
    sc.render.resolution_y = RES_Y
    F.studio_lighting()
    build(name)
    loc = (0.0, -DIST * math.cos(ELEV), DIST * math.sin(ELEV))
    cam = F.camera("CamSide", loc, target=(0, 0, 0), fov=FOV)
    F.render(cam, f"side-{name}.png")
    # pixels per world unit at the target plane, and where z=0 (object base centre) lands
    frame_w = 2 * DIST * math.tan(math.radians(FOV) / 2)
    info = {"name": name, "elev_deg": 13, "px_per_unit": RES_X / frame_w, "base_row": RES_Y / 2, "cos_elev": math.cos(ELEV), "fov": FOV}
    with open(os.path.join(F.OUT, f"side-{name}.json"), "w") as fh:
        json.dump(info, fh)
    print("info", info, flush=True)
print("done", flush=True)
