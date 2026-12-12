"""Render one product: venv/bin/python shot.py <slug> <color> <out.png> [samples] [w h]"""
import sys
sys.path.insert(0, __file__.rsplit("/", 1)[0])
import lib, products
FLOOR = {"book-tower"}
slug, color, out = sys.argv[1], sys.argv[2], sys.argv[3]
samples = int(sys.argv[4]) if len(sys.argv) > 4 else 96
w, h = (int(sys.argv[5]), int(sys.argv[6])) if len(sys.argv) > 6 else (1200, 1500)
lib.reset(samples, (w, h))
objs = products.PRODUCTS[slug](color=color)
if slug in FLOOR:
    lo, hi = lib.bbox(objs)
    dy = -hi.y - 0.12 * (hi - lo).y
    for o in objs:
        if o.parent is None:
            o.location.y += dy
lib.studio_for(objs, aspect=w / h)
lib.render(out)
