# Blender food assets

Headless Blender (the `bpy` wheel, Cycles on CPU) builds the Ember
ingredients procedurally and renders them two ways:

- `sideview.py`: one transparent side-view cut-out per ingredient for the
  layer stack (`src/components/builder/StackStage.tsx`). Camera 13° up,
  9 units away, 14° lens; base at the origin so the image centre row is the
  resting line. `qa/layers.py` crops the renders, measures `w`, `ratio`,
  `rise` and `sink`, and writes `public/images/layers/*.webp` plus
  `src/data/layer-images.ts`.
- `bake_export.py`: baked glTF models for the Three.js scene kept at
  `/build/3d` (`public/models/*.glb`, compressed by `compress.sh`).
- `burger.py`: the assembled cheeseburger proof render.

Setup (once):

```bash
python3 -m venv blender-venv && blender-venv/bin/pip install bpy
```

Render the cut-outs (a few minutes each on CPU):

```bash
EMBER_OUT=out blender-venv/bin/python tools/blender/sideview.py
SIDE_FOV=17 SIDE_ASPECT=0.8 blender-venv/bin/python tools/blender/sideview.py cheese
```

Units everywhere: 1 Blender unit = the bun radius, matching
`INGREDIENT_GEOMETRY` in `src/lib/burger-stack.ts`.
