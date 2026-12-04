#!/usr/bin/env bash
# Compress a baked GLB for the web: meshopt geometry, WebP textures, capped size.
# Usage: compress.sh in.glb out.glb [texture-size]
set -euo pipefail
IN="$1"; OUT="$2"; SIZE="${3:-1024}"
npx -y @gltf-transform/cli@4 optimize "$IN" "$OUT" --compress meshopt --texture-compress webp --texture-size "$SIZE" --simplify false
npx -y @gltf-transform/cli@4 inspect "$OUT" | head -40
