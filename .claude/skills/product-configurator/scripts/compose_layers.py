#!/usr/bin/env python3
"""Stack extracted layers into a test image to judge the asset set.

Usage:
  python3 -I compose_layers.py <layer-dir> <out.jpg> bun-bottom,patty,cheese,bun-top
  python3 -I compose_layers.py <layer-dir> <out.jpg> SHEET      # one tile per layer with its band marked

Stack rule (same as the web renderer): a layer's band bottom sits `overlap`
px below the band top of the layer beneath; overhang outside the band adds
no height. Layers are centered on the base part's center line.
"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw

d = Path(sys.argv[1])
out = sys.argv[2]
m = json.load(open(d / "manifest.json"))["layers"]


def stack(names, canvas=(1400, 1600), bg=(20, 18, 16)):
    img = Image.new("RGBA", canvas, bg + (255,))
    cx = canvas[0] // 2
    placed = []
    band_top_below = None
    for name in names:
        info = m[name]
        layer = Image.open(d / info["src"]).convert("RGBA")
        if band_top_below is None:
            y = canvas[1] - 120 - layer.height
        else:
            y = band_top_below + info["overlap"] - info["bandBottom"]
        band_top_below = y + info["bandTop"]
        placed.append((layer, cx - info["centerX"], y))
    for layer, x, y in placed:
        img.alpha_composite(layer, (x, y))
    return img.convert("RGB")


if sys.argv[3] == "SHEET":
    tiles = []
    for n, info in m.items():
        layer = Image.open(d / info["src"]).convert("RGBA")
        t = Image.new("RGBA", (layer.width + 40, layer.height + 60), (30, 28, 26, 255))
        t.alpha_composite(layer, (20, 40))
        dr = ImageDraw.Draw(t)
        dr.text((10, 10), f"{n} {layer.width}x{layer.height} band {info['bandTop']}-{info['bandBottom']}", fill=(255, 255, 0, 255))
        for yy in (info["bandTop"], info["bandBottom"]):
            dr.line([(20, 40 + yy), (20 + layer.width, 40 + yy)], fill=(0, 255, 255, 200), width=2)
        tiles.append(t.convert("RGB"))
    W = max(t.width for t in tiles)
    sheet = Image.new("RGB", (W, sum(t.height for t in tiles)), (30, 28, 26))
    y = 0
    for t in tiles:
        sheet.paste(t, (0, y))
        y += t.height
    sheet.thumbnail((1400, 4200))
    sheet.save(out, quality=85)
else:
    stack(sys.argv[3].split(",")).save(out, quality=88)
print("wrote", out)
