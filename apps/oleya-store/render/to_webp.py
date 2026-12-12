"""Convert finished renders to the WebP files the site serves.

    python3 to_webp.py <render out dir> <app public dir>

products/<slug>-<colour>.png -> public/renders/<slug>-<colour>.webp (800 x 1000)
seq/fNNN.png                 -> public/print/fNNN.webp (900 x 1125)
"""
import sys
from pathlib import Path
from PIL import Image

src, dst = Path(sys.argv[1]), Path(sys.argv[2])
jobs = [("products", "renders", (800, 1000), 82), ("seq", "print", (900, 1125), 74)]
for sub, out_sub, size, quality in jobs:
    out = dst / out_sub
    out.mkdir(parents=True, exist_ok=True)
    for png in sorted((src / sub).glob("*.png")):
        im = Image.open(png).convert("RGB")
        if im.size != size:
            im = im.resize(size, Image.LANCZOS)
        im.save(out / (png.stem + ".webp"), "WEBP", quality=quality, method=6)
    print(sub, len(list(out.glob("*.webp"))))
