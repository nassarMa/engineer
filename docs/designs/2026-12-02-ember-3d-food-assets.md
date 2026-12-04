# Ember burger: photoreal food assets for the configurator

- **Status:** Cheeseburger assets shipped on the branch; vegetables, bacon, egg and the two other buns still procedural
- **Date:** 2026-12-02
- **Scope:** `apps/burger-site`, the `/build` configurator only. No other pages change.

## Tool audit (verified, not assumed)

| Asked for | Found | Evidence |
|-----------|-------|----------|
| Blender MCP | Not configured | `.mcp.json` declares `exa`, `playwright`, `graphify` only |
| Blender modelling skill | None in the brain | `.claude/skills` has no blender skill |
| Blender itself | No binary; the official `bpy` module (Blender 5.1 as a Python module) is on PyPI for this Python 3.13 and is being installed into a throwaway venv | `which blender` empty; `pip download bpy` lists 5.1.0 to 5.3.0 |
| Frontend Design skill | Yes | `.claude/skills/frontend-design` |
| GSAP official skills | Yes, eight | `.claude/skills/gsap-*` |
| React Best Practices skill | Yes | `.claude/skills/vercel-react-best-practices` |
| Three.js / R3F skill | Our `webgl-3d` skill; no vendored Three.js pack | `.claude/skills/webgl-3d` |
| Playwright | Node module on the machine plus the `playwright` MCP server | used for every QA pass so far |
| glTF-Transform | CLI 4.5.1 through `npx` | `npx @gltf-transform/cli@4 --version` |
| Reference screenshot and screen recording | **Not received**: the brief mentions them but no files arrived with the message | The photography reference used instead is the Jonathan Borba studio shoot already in `public/images/menu` (dark table, one warm key, three-quarter angle) |

No paid generation API will be called; nothing is deployed without approval.

## Phase 1: what the burger is today

- **Technique:** real-time 3D, React Three Fiber. Every ingredient is a React
  component with analytic geometry: lathed bun domes, cylinders for patty,
  tomato, pickles and egg white, planes for cheese and bacon, tori for onion
  and jalapeño rings, displaced circles for lettuce
  (`src/components/builder/three/Ingredients.tsx`).
- **Textures:** all procedural, drawn on 2D canvases at runtime (noise,
  speckles, gradients) and used as colour maps; bump maps are derived from the
  same canvases. There are no measured albedo, normal or roughness maps and no
  subsurface scattering (`textures.ts`; zero `normalMap`/`roughnessMap` uses).
- **Lighting:** one shadow-casting directional key, a fill, a warm spot rim, a
  hemisphere light and a small three-Lightformer environment; soft shadows and
  contact shadows; ACES tone mapping (`BurgerScene.tsx`).
- **Exploded view:** a constant gap added between layers in `layoutStack`
  (`EXPLODE_GAP = 0.3` bun radii); layers tween on the y axis.
- **Why it reads as artificial:**
  1. Surfaces are mathematically smooth with painted-on detail. Real food has
     geometric micro-relief (mince grain, crust bubbles, crumb) that catches
     light; a bump map on a perfect cylinder cannot fake a lacy smashed edge.
  2. Materials lack subsurface scattering, so bread, cheese and tomato look
     like painted plastic rather than translucent organic matter.
  3. Colour is uniform noise rather than the varied, high-frequency albedo of
     seared meat or egg-washed brioche; roughness is nearly constant per
     ingredient, so there are no wet highlights next to matte crust.
  4. Proportions are close (patty 0.22, bun 0.72 of a bun radius) but
     compression is absent: layers sit on each other without deforming, which
     is why they feel stacked rather than assembled.
  5. The lighting is plausible but generic; without an HDRI the specular
     reflections are flat.
- **What can be preserved:** the configuration model and step logic
  (`burger-stack.ts`, `builder.ts`, tests), the scene container with camera,
  drag and drop, enter/exit animation and the exploded gap, the tray UI, and
  pricing, cart and order code. Only the ingredient components and their
  materials need replacing, and the stack heights need re-measuring per asset.

## Phase 2: rendering strategy

| | A. Photoreal 2.5D compositing | B. Blender assets in React Three Fiber |
|---|---|---|
| Visual quality | Can be photoreal per sprite (offline render with SSS and HDRI), but one fixed camera per set; the assembled burger is a stack of flat cards, so parallax, turning and the top-down build view are lost or need a second sprite set | Photoreal depends on asset quality; offline-baked albedo, roughness and normal maps carry most of the realism; real SSS is approximated at runtime |
| Interaction fit | Drag-off and drop work; turning the burger does not; the current build view (look into the open burger) and finish view (three-quarter) need two renders of every ingredient, kept in register | Everything already built keeps working: orbit, two views, drag and drop, exploded gap, enter/exit tweens |
| Development complexity | New compositor, two sprite sets, careful band metadata again; discards the working R3F scene | Asset pipeline (model, shade, bake, export, compress) is new; runtime changes are confined to swapping components |
| Mobile performance | Lowest: a dozen WebP images | Good if disciplined: compressed GLBs, baked textures, no real-time SSS, capped DPR, demand frame loop |
| Risk | Visual seams between sprites, no depth, hard to make "assembly" believable | Asset quality is the whole bet; a mediocre model looks worse than a good photo |

**Recommendation: B**, because the codebase is already an R3F scene with the
interaction layer the brief requires (turn, look into the open burger, drag
off, explode), and only the food needs to change. 2.5D would throw that away
for a format that cannot turn or be looked into. The condition is asset-first:
prove one patty, then bun and cheese, then one assembled burger, and only then
touch the interface.

Pipeline: model and shade in Blender (headless `bpy`), render for evaluation,
bake colour, roughness and normal maps, export GLB, compress with
glTF-Transform (Draco or Meshopt geometry, WebP or KTX2 textures), load with
`useGLTF` behind the same component interface.

## Phase 3: asset proof (patty first)

Pipeline in `scratchpad/blender/` (headless `bpy` 5.1, Cycles CPU, 48 to 96
samples, OpenImageDenoise): `food_lib.py` (scene, studio lighting, grid-disc
helper, material helpers), `patty.py`, `bun.py`, `cheese.py`, `burger.py`
(assembly), `bake_export.py` (bake colour, roughness, normal; export GLB),
`compress.sh` (glTF-Transform: meshopt, WebP, capped texture size).

Patty iterations:
1. Cylinder cap (triangle fan) plus a light colour ramp under a 1400 W key:
   radial streaks from the fan topology, washed-out cork look. Rejected.
2. Grid-topology disc (square-to-disc mapping, solidify, bevel), lacy edge
   from low-frequency lobes plus noise crag, top relief; shader still a
   uniform brown. Shape accepted, material rejected.
3. Shader rebuilt: voronoi mince grain with dark crevices, large browning
   blotches, thresholded char specks, rendered-fat flecks with low roughness,
   seared bias on upward-facing normals, subsurface on thin rims, bump from
   grain and fine crust. Reads as seared ground beef. Fat flecks then warmed
   and thinned (they read as salt).

Camera and lighting for every asset: one 5 m soft key upper left-front,
small fill right, warm rim behind, dark warm world, AgX base contrast, which
matches the Borba shoot's single warm key on a dark table.

Bun iteration 1: UV-sphere dome remapped to a flat crown with a soft shoulder
and a tuck under the rim; grid-disc heel for the bottom half. Shape and
egg-wash gloss accepted. Colour was one flat caramel and the seeds were
missing (placed before the bun was moved). Fix: a bake gradient driven by the
upward-facing normal (crown browns most, shoulder stays golden), blistered
mottling, glossier crown, seeds parented to the bun.

Cheese iteration 1: subdivided square draped over a patty proxy with corner
sag and bevelled corners. Drape and gloss accepted; colour read as beige
because a 0.6 subsurface weight washed out the orange. Fix: saturated
American-cheese orange, subsurface 0.22 with an orange radius, deeper fold
over the patty edge, slight pooling toward the centre.

## Phase 4: assembled cheeseburger

Iteration 1 (bun bottom, patty, cheese, bun top; patty sunk 0.035 into the
crumb, bun top sunk 0.06): the patty and cheese gloss read well, but the bun
dome was too tall and hemispherical, its flat underside clipped the cheese so
only two corners showed, the crust was pale caramel (subsurface and coat
washing out the ramp) and the 1.66-wide slice barely overhung a 1.06 patty.
Fixes queued: flatter crown (height 0.52, cubic falloff) with a deeper tuck
under the rim, richer crust ramp with saturation, subsurface 0.05 and coat
0.3, cheese 1.92 wide with a deeper fold, bun resting on the cheese instead of
sinking through it.

Pipeline proof: `bake_export.py` baked colour, roughness and tangent normals
for the patty at 512 px and exported a 2.3 MB GLB; `compress.sh` (meshopt,
WebP) brought it to 460 KB with 33.6 k vertices. Draco is disabled on the
loader so no CDN decoder is fetched at runtime.

Iteration 2: the flatter crown, deeper tuck and wider slice worked; the
burger now reads as a cheeseburger with the patty rim and melted cheese
showing under the bun. Remaining faults: the crust turned mustard-yellow
(saturation push on top of AgX) and too uniformly glossy, the cheese corners
hung as long stiff tongues with a crease, and a dark gap showed between bun
and patty. Fixes queued: browner crust ramp without the saturation boost,
coat 0.15 and roughness 0.42, stronger crust bump, cheese 1.8 wide with a
soft power drape and rounder corners, bun pressed 0.025 onto the cheese.
The approved patty is being baked at 1024 px in parallel.

Iteration 3 (accepted as the asset proof): browner crust ramp with a mild
saturation lift, coat 0.15, stronger crust bump, cheese 1.8 wide with a soft
drape and rounded corners, bun pressed 0.025 onto the cheese. Render:
`assets/ember-cheeseburger-blender-v3.jpg`; patty alone:
`assets/ember-patty-blender.png`. Against the Borba reference the burger has
the right proportions, a believable crust, visible compression and no
floating layers. What it still lacks compared with photography: steam and
grease sheen on the patty, crumb visible at the bun's cut edge from the
three-quarter angle, and the softness of real melted cheese corners.

Bakes: patty (1024 px, 729 KB compressed) is in `public/models/patty.glb`;
bun top with seeds, bun bottom and cheese are baked from the assembled scene
with their stacking offsets zeroed so the app places them.

## Phase 5 and 6: integration

First browser pass with the four models: the page hydrates in about five
seconds, every step changes the stack and price, the cart line matches, no
console errors. Two asset bugs were visible: the cheese rendered black with
yellow corners, and loose seeds lay on the patties. Causes: the colour bake
lights the object with a white world, and in the assembled scene the cheese
was sandwiched so most of it baked as occluded black; and the seed mesh was
joined into every export, not only the bun top. Fix: bake each object in
isolation (other meshes hidden from render) and attach seeds only to the bun
top. A missing model used to break the whole scene; each GLB ingredient now
sits in an error boundary that falls back to the procedural component.

## Phase 7: browser evidence

Chromium (SwiftShader) against the production build, desktop 1440 by 900 and
phone 390 by 844. Captured and checked against the stack list and price:
default assembled (reduced-motion run), added cheese, double patty, removed
lettuce, exploded, reassembled, mobile finish. The cart line for the built
burger reads "Double, Extra american cheese, Smoked bacon, No lettuce" at
$17.50. No console, page or network errors; no horizontal overflow on the
phone. Captures: `assets/ember-builder-finish.png`,
`assets/ember-builder-exploded.png`, `assets/ember-builder-phone.png`.

Performance: four GLBs, 2.0 MB total (meshopt geometry, 1024 px WebP
colour, roughness and normal maps), loaded on demand with preloading, DPR
capped at 1.75, demand-driven frame loop, one shadow-casting light. The page
hydrates in about five seconds in the software-rendered test browser.

## Remaining differences from the reference

- Only the brioche bun, the patty and the cheese are baked assets. Tomato,
  onion, pickles, lettuce, bacon, egg, sauce and the potato and rustic buns
  are still the procedural components and now look noticeably simpler next
  to the baked ones; the pink tomato slab in the finish view is the worst
  offender. Each needs the same treatment: model, shade, bake in isolation,
  compress, register in `GltfIngredient.tsx`. About ten minutes of CPU per
  asset on this machine.
- No steam, grease sheen or crumbs; the bun's cut edge does not show crumb
  from the three-quarter angle.
- Cheese corners are stiffer than real melted cheese.
- The reference recording and screenshot named in the brief never arrived, so
  the comparison is against the Borba studio photographs in the repo.


## Phase 8 (2026-12-03): physical motion model

Reference: the user's screen recording of a 2D side-view builder where the
burger stays closed, the top bun lifts to admit each ingredient, the
ingredient falls in under gravity and squashes, the layers beneath dip and
recover, and the bun drops back with a bounce. Removal pops the layer out
sideways and the layers above fall onto the gap.

Implemented in `BurgerScene.tsx` with a small event bus per scene
(`arrive-start`, `impact`, `arrive-end`, `leave`): both buns are always in
the stack (`composeStack` no longer gates the top bun by step), the camera
holds a low side view while building, arrivals are staggered per step, and
drag-and-drop arrivals fall from the drop point. Reduced motion snaps.

Evidence: the container's software GL is too slow to judge motion in
wall-clock time (canvas screenshot 13 s, rAF median 300 ms), so frames were
captured with Playwright's paused page clock advanced in fixed steps
(`apps/burger-site/qa/clockframes.mjs`):
`assets/ember-motion-patty-drop.jpg` (patty step: lift, fall, land, settle)
and `assets/ember-motion-remove-tomato.jpg` (tomato pops out, layers above
fall). Functional pass (`apps/burger-site/qa/builder.mjs`) green: prices,
stack list, cart line, phone overflow 0, no console or network errors.
Preview: ember-burger-g9u0wre0e.

## Superseded (2026-12-04)

The reference the user wants is a 2D photographic layer stack, not a 3D
scene; see `2026-12-04-ember-stack-reference-study.md`. The 3D builder stays
at `/build/3d` for comparison and its baked assets are reused as the source
of the side-view cut-outs.
