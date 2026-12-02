#!/usr/bin/env python3
"""Cut product layers out of background-removed photos of one shoot.

Each layer is a horizontal band of one frame, optionally limited to a color
range, with soft wobbly edges, scale-normalized by the base part's width.
Writes <out>/<layer>.webp, <out>/thumb-<layer>.webp and <out>/manifest.json
with the fields a stacking renderer needs (size, centerX, bandTop,
bandBottom, overlap).

Usage:
  python3 -I extract_layers.py <spec.json> <frames-dir> <out-dir>

Spec format: see ../references/layer-spec.example.json.
Needs: pillow, numpy. Background removal is done beforehand (e.g. rembg).
"""
import json
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter


def hsv(arr):
    rgb = arr[..., :3].astype(np.float32) / 255.0
    mx, mn = rgb.max(-1), rgb.min(-1)
    d = mx - mn
    h = np.zeros_like(mx)
    m = d > 1e-6
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    i = m & (mx == r)
    h[i] = ((g - b)[i] / d[i]) % 6
    i = m & (mx == g) & ~(mx == r)
    h[i] = (b - r)[i] / d[i] + 2
    i = m & (mx == b) & ~(mx == r) & ~(mx == g)
    h[i] = (r - g)[i] / d[i] + 4
    return h * 60, np.where(mx > 0, d / np.maximum(mx, 1e-6), 0), mx


def in_hue(h, lo, hi):
    return (h >= lo) & (h <= hi) if lo <= hi else (h >= lo) | (h <= hi)


def color_mask(arr, rule):
    h, s, v = hsv(arr)
    m = np.ones(h.shape, dtype=bool)
    if "hue" in rule:
        m &= in_hue(h, *rule["hue"])
    if "satMin" in rule:
        m &= s >= rule["satMin"]
    if "satMax" in rule:
        m &= s <= rule["satMax"]
    if "valMin" in rule:
        m &= v >= rule["valMin"]
    if "valMax" in rule:
        m &= v <= rule["valMax"]
    return m


def base_metrics(img, rows):
    a = np.array(img)[..., 3]
    best = (0, 0.0)
    for y in range(*rows):
        xs = np.where(a[y] > 128)[0]
        if len(xs) and xs.max() - xs.min() > best[0]:
            best = (xs.max() - xs.min(), (xs.max() + xs.min()) / 2)
    return best


def fill_holes(m):
    H, W = m.shape
    outside = np.zeros_like(m)
    q = deque()
    for x in range(W):
        for y in (0, H - 1):
            if not m[y, x]:
                outside[y, x] = True
                q.append((y, x))
    for y in range(H):
        for x in (0, W - 1):
            if not m[y, x]:
                outside[y, x] = True
                q.append((y, x))
    while q:
        y, x = q.popleft()
        for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
            if 0 <= ny < H and 0 <= nx < W and not m[ny, nx] and not outside[ny, nx]:
                outside[ny, nx] = True
                q.append((ny, nx))
    return m | ~outside


def cut(img, spec):
    arr = np.array(img)
    H, W = arr.shape[:2]
    y0, y1 = spec["rows"]
    erode = spec.get("erode", 2)
    a8 = Image.fromarray(arr[..., 3])
    if erode:
        a8 = a8.filter(ImageFilter.MinFilter(erode * 2 + 1))
    alpha = np.array(a8).astype(np.float32) / 255.0

    rows = np.arange(H)[:, None].astype(np.float32)
    cols = np.arange(W)[None, :].astype(np.float32)
    wob_top = 9 * np.sin(cols / 61.0) + 5 * np.sin(cols / 23.0 + 1.7)
    wob_bot = 7 * np.sin(cols / 53.0 + 0.9) + 4 * np.sin(cols / 19.0)
    ft = spec.get("fadeTop", 16)
    fb = spec.get("fadeBottom", 12)
    top = np.clip((rows - (y0 + wob_top)) / max(ft, 1), 0, 1) if ft else (rows >= y0).astype(np.float32)
    bot = np.clip(((y1 + wob_bot) - rows) / max(fb, 1), 0, 1) if fb else (rows < y1).astype(np.float32)
    band = (top * bot).astype(np.float32)

    over = spec.get("overhang")
    if over:
        xl, xr = over["columnsOutside"]
        band[y0 : over["downTo"], :xl] = 1.0
        band[y0 : over["downTo"], xr:] = 1.0
    if "columns" in spec:
        band[:, : spec["columns"][0]] = 0
        band[:, spec["columns"][1] :] = 0

    mask = alpha * band
    if "keep" in spec:
        mask *= color_mask(arr, spec["keep"]).astype(np.float32)
    if "exclude" in spec:
        mask *= (~color_mask(arr, spec["exclude"])).astype(np.float32)

    m = mask > 0.5
    ylo, yhi = y0, (over["downTo"] if over else y1)
    sub = Image.fromarray((m[ylo:yhi] * 255).astype(np.uint8))
    sub = sub.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))
    sub = sub.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.MinFilter(7))
    sub = np.array(sub) > 127
    if spec.get("fillHoles", True):
        sub = fill_holes(sub)
    m[:] = False
    m[ylo:yhi] = sub
    soft = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.5))
    final = (np.array(soft).astype(np.float32) / 255.0) * alpha * band
    out = arr.copy()
    out[..., 3] = (final * 255).astype(np.uint8)
    return Image.fromarray(out)


def main():
    spec_path, frames_dir, out_dir = map(Path, sys.argv[1:4])
    spec = json.load(open(spec_path))
    out_dir.mkdir(parents=True, exist_ok=True)
    frames = {k: Image.open(frames_dir / v["file"]).convert("RGBA") for k, v in spec["frames"].items()}
    metrics = {k: base_metrics(frames[k], v["baseRows"]) for k, v in spec["frames"].items()}
    ref_w = max(m[0] for m in metrics.values())
    target = spec.get("targetBaseWidth", 1000)
    manifest = {"targetBunWidth": target, "layers": {}}
    for name, ls in spec["layers"].items():
        frame = ls["frame"]
        s = target / metrics[frame][0]
        layer = cut(frames[frame], ls)
        new = layer.resize((round(layer.width * s), round(layer.height * s)), Image.LANCZOS)
        bbox = new.getbbox()
        if not bbox:
            print("EMPTY", name)
            continue
        crop = new.crop(bbox)
        crop.save(out_dir / f"{name}.webp", quality=86, method=6)
        y0, y1 = ls["rows"]
        bt, bb = round(y0 * s - bbox[1]), round(y1 * s - bbox[1])
        cx = round(metrics[frame][1] * s - bbox[0])
        side = max(bb - bt + 60, 260)
        cy = (bt + bb) // 2
        crop.crop((cx - side // 2, cy - side // 2, cx + side // 2, cy + side // 2)).resize((240, 240), Image.LANCZOS).save(
            out_dir / f"thumb-{name}.webp", quality=84, method=6
        )
        manifest["layers"][name] = {
            "src": f"{name}.webp",
            "thumb": f"thumb-{name}.webp",
            "width": crop.width,
            "height": crop.height,
            "centerX": cx,
            "bandTop": bt,
            "bandBottom": bb,
            "overlap": round(ls.get("overlap", 0) * (target / ref_w)),
        }
        print(f"{name:16s} {crop.width}x{crop.height} band {bt}-{bb} cx={cx}")
    json.dump(manifest, open(out_dir / "manifest.json", "w"), indent=2)
    print("wrote", out_dir / "manifest.json")


if __name__ == "__main__":
    main()
