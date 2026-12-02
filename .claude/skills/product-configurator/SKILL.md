---
name: product-configurator
description: Build a product configurator where the product visual itself changes with every choice — a burger, pizza, sneaker, sofa or phone case assembled from independent layers, with a real-time preview, one state that drives the picture, the price and the cart, and animations that make additions and removals legible. Use when a brief asks for "build your own", "customize and see it", "configurator", "layered rendering" or "the image must change", or when an existing customizer only changes a price and some checkboxes. Includes the asset pipeline for cutting coherent layers from photographs.
---

# Product configurator

The test of a configurator is simple: the customer changes something and the
product changes in front of them, correctly, every time. Everything in this
skill serves that sentence: coherent layer assets, one source of truth, a
layout rule, honest animation, and verification that compares pictures.

## Run it

1. **Stage A, audit.** Find the existing customization UI, product and option
   data, cart and pricing code, and image assets. Decide what to keep (usually
   pricing, cart, persistence) and what to replace (static image, checkbox
   form).
2. **Stage B, asset proof.** Produce a fully assembled product from separate
   layers and look at it. Do not write UI until the still image looks like a
   real product. If the assets are not coherent, solve that first (below).
3. **Stage C, real interaction.** Connect the option state to the renderer and
   prove, in a browser, that each kind of change alters the visual: add,
   remove, count up, swap a base part, reset.
4. **Stage D, polish.** Motion (`motion-design`), mobile layout, live price,
   cart integration, exploded view if useful.
5. **Stage E, verification.** Screenshots of every required state, compared
   side by side, plus price and cart checks. "The visual difference is not
   evident" means not finished.

## Assets: coherent layers or nothing

Layers must share camera angle, perspective, scale and light. Mixed sources
read as a collage immediately. In order of preference:

| Source | When | Notes |
|--------|------|-------|
| A dedicated shoot or render of each part, same rig | Always the goal | Brief it with `asset-direction-and-images`: one camera, one light, each part on transparent background at identical scale |
| One existing shoot, parts cut as bands | No shoot yet, but consistent photos of the assembled product exist | Works for stacked products (burgers, cakes, sandwiches): each ingredient is a horizontal band of a full-product photo; same shoot means matching light and scale. Pipeline below |
| 3D model, layers baked to sprites | A model exists or is worth making | Render each part from one fixed camera; see `webgl-3d` for when live 3D is worth it |
| Generated images | Only with an image tool, and only for parts that cannot be sourced | Same prompt skeleton, same described camera and light; cut out and normalize; disclose it |

Do not: decompose a single photo of an assembled product into fake parts;
mix photos from different angles; use emoji, flat colored shapes or clip art
as a stand-in for food or materials; offer an option in the UI that has no
layer. Fewer honest options beat more fake ones.

### Band pipeline for stacked products

`scripts/extract_layers.py` in this skill cuts layers from background-removed
photos according to a JSON spec (`references/layer-spec.example.json`) and
writes a manifest the renderer reads. `scripts/compose_layers.py` stacks them
into test images.

1. Remove backgrounds (rembg with the `isnet-general-use` model is good; it
   runs locally).
2. Draw rulers on each frame and pick, per ingredient, the frame and the
   row range of its band. Measure the base part (bun, plate) per frame to
   normalize scale between frames.
3. Isolate the ingredient within the band with a color range when neighbors
   intrude (green for lettuce, magenta for onion), limit columns where needed,
   keep a hanging overhang (bacon) outside the silhouette.
4. Soften the band's top and bottom edges with a fade and a low-frequency
   wobble so cuts are not ruler-straight, erode the alpha a pixel or two to
   kill background fringe, fill small holes.
5. Record, per layer: image size, horizontal center of the base, the
   structural band rows (what carries stack height), and how far it overlaps
   the layer beneath. Export WebP with alpha plus a square thumbnail.
6. Compose test stacks (basic, maximal, each base variant) and fix the band
   or overlap of anything that shows a gap, a shelf or a straight edge.

## Data model: one state, three readers

```ts
type Config = { optionId: string; quantity: number }[];   // the only state
visual(config)  -> Layer[]      // what to draw, bottom to top
price(config)   -> Money        // integer minor units
cartLine(config)-> CartLine     // what is ordered
```

- Options live in the product data with: id, name, price delta, included
  quantity (part of the base price), min and max, availability, and the layer
  they draw with its stack order. Buns, crusts or frames are a single-choice
  group mapped to a base layer pair.
- Quantity-based options ("count" groups) express single, double, triple and
  "extra" without separate option ids; charge only units above `included`;
  removal of an included unit is free unless the business says otherwise.
- Never keep a second state for the visual. The renderer derives layers from
  the same config the cart will receive, in the same module as pricing.
- Reset returns to the product's default config, not to an empty one.
- Presets (signature products) are configs; opening one in the configurator
  is just loading its config.

## Layout rule for stacked layers

Each layer records a structural band `[bandTop, bandBottom]` inside its image
and an `overlap` with the layer below. Place bottom-up: the band bottom of
layer *i* sits `overlap_i` below the band top of layer *i - 1*; pixels outside
the band (overhang) add no height. Center every layer on the base part's
center line. Keep the base fixed on a baseline; if the stack exceeds the
stage, scale the whole stack down. An exploded view adds a constant gap in
the same rule. Pairing rules (a cheese slice on each patty, extras on the
last) live in the composer, not in the data.

For non-stacked products (shoes, furniture, cases) the same idea holds with
anchors instead of bands: each layer declares its anchor point and z-order
relative to the base image at one canonical size.

## Rendering and animation

- Absolutely positioned images inside a measured stage; positions from the
  layout rule; `transform` and `opacity` only. Preload every layer at mount.
- Keyed instances (`patty-1`, `cheese-0`) so React and GSAP can tell a moved
  layer from a new one. Keep removed layers mounted until their exit tween
  ends.
- Entrance: drop from above 120 to 180 px, settle with a small overshoot,
  600 to 800 ms. Exit: lift 80 to 120 px and fade in about 350 ms. Moves:
  expo-out, 500 to 650 ms, staggered 15 to 25 ms bottom-up so the stack
  flexes. Reduced motion: set positions instantly.
- A soft contact shadow under the base, widening with the stack, sells the
  object; an exploded toggle should be one tween of the gap.
- Mobile: the product stays visible while controls scroll (fixed or sticky
  stage, 40 to 50 percent of the viewport), controls are thumbnail tiles with
  toggles or steppers, the total and primary action are a sticky bar.
  Desktop: the product large and centered, controls in a compact column.
- Thumbnails come from the layers themselves so controls match the picture.

## Verification (Stage E)

Capture, in a real browser at desktop and phone sizes, at least: default,
each kind of addition (count up, toggle on), each kind of removal, each base
variant, reset, exploded if present. For each, assert three things: the
rendered layer list, the displayed price, and after adding to the cart, the
cart line's description and total. Compare the screenshots by eye; a change
that is not visible is a bug. Run the same pass with reduced motion on.

## Do not

- Do not ship a configurator whose image never changes; that is a form.
- Do not invent ingredients, prices or options the business did not give.
- Do not charge for an included unit, or lose a removal in the order message.
- Do not block the add action on an animation.
- Do not let a 3D engine or a backend become the project; a well-cut 2D set
  with a correct state model is the deliverable.

## See also

- `asset-direction-and-images` for briefing a real shoot and image performance.
- `motion-design` and the `gsap-*` skills for the movement.
- `ecommerce-storefront` for pricing, cart and the order message the config feeds.
- `ux-interaction-design` for control patterns and mobile ergonomics.
- `visual-qa-playwright` for the Stage E pass.
