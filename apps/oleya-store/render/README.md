# Oleya renders

The product pictures and the home page's print sequence are 3D renders of our
own models, built in code with Blender's Python module (`bpy`) and rendered
with Cycles. They show the designs, not photos of real prints, and the site's
demo banner says so.

| File | What it does |
|---|---|
| `lib.py` | Studio: PLA material with layer lines, cyclorama, lights, camera fit, text from fonts (HarfBuzz shaping, so Arabic joins) |
| `products.py` | One builder per catalog product (`PRODUCTS`, keyed by slug), each takes a catalog colour |
| `shot.py` | Renders one product: `shot.py <slug> <colour> <out.png> [samples] [w h]` |
| `printer.py` | Renders the print sequence (120 frames of a printer building the book tower): `printer.py <out dir> <first> <last> [samples] [w h]` |
| `queue.sh` | The full set: the sequence, then all 15 products in the 4 colours |
| `to_webp.py` | Turns the PNGs into the WebP files in `public/renders` and `public/print` |

## Setup

```bash
python3.13 -m venv venv && venv/bin/pip install -r requirements.txt
mkdir fonts   # from github.com/google/fonts (OFL): ofl/jost, ofl/amiri
curl -Lo fonts/Jost.ttf "https://raw.githubusercontent.com/google/fonts/main/ofl/jost/Jost%5Bwght%5D.ttf"
curl -Lo fonts/Amiri-Bold.ttf https://raw.githubusercontent.com/google/fonts/main/ofl/amiri/Amiri-Bold.ttf
# a static, overlap-free SemiBold, or letters render with holes
venv/bin/python -c "from fontTools.ttLib import TTFont; from fontTools.varLib import instancer; \
  instancer.instantiateVariableFont(TTFont('fonts/Jost.ttf'), {'wght': 600}, overlap=instancer.OverlapMode.REMOVE).save('fonts/Jost-SemiBold.ttf')"
```

## Render and publish

```bash
PYTHON=venv/bin/python ./queue.sh          # about 1.5 hours on 4 CPU cores
python3 to_webp.py out ../public
```

Catalog colours live in `lib.PLA` and must match `COLOR_GROUP` in `src/lib/catalog.ts`.
The print timing (`N`, `PRINT_START`, `PRINT_END` in `printer.py`) must match `src/lib/media.ts`.
