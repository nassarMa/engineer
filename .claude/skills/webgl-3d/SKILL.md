---
name: webgl-3d
description: Decide whether a site really needs real-time 3D, and if so build it with Three.js and React Three Fiber so it loads fast and runs on phones — model preparation and compression, lazy loading with a fallback image, device pixel ratio and draw-call budgets, lighting, interaction, and cleanup. Use when the user asks for a 3D product, an interactive model, WebGL, Three.js, R3F or Spline, or when a hero would show an object people can turn. Default answer for most marketing sites is "not yet"; this skill says how to tell and what to do instead.
---

# 3D and WebGL

A spinning burger is memorable once and expensive every time. Real-time 3D costs
megabytes, battery, a whole runtime and a second rendering model to maintain. Use
it when the interaction is the point; otherwise fake it well.

## Is it genuinely needed?

Answer these before adding `three` to the bundle.

| Question | If yes | If no |
|----------|--------|-------|
| Does the user need to control the view (rotate, open, configure parts) and does that control change what they buy? | 3D earns its cost | A rendered image or short video loop does the job |
| Can the same wow come from layered 2D (`asset-direction-and-images` cut-outs animated with `gsap-*`)? | Do that first; it is a tenth of the weight and works everywhere | Consider 3D |
| Is there a real model, or budget to make one, in the product's actual look? | Proceed | A generic model is worse than a good photo |
| Will most visitors be on phones with poor connections? | Budget hard and ship a fallback | Still ship a fallback |

Write the decision and its reason in the design notes. If the answer is no, the
alternatives in order are: a rendered still from the world (`unslop` visuals
recipe), a short muted autoplaying video loop with a poster, a pre-rendered
turntable as an image sequence scrubbed by scroll, then CSS 3D transforms for a
few layers.

## If yes: build it right

### Stack

- `three` plus `@react-three/fiber` for React, `@react-three/drei` for
  loaders, controls, environment and helpers. Pin versions; the three APIs
  move.
- Load the whole 3D scene with `next/dynamic` (`ssr: false`) behind a
  component that renders the fallback image first. The canvas is never in the
  server-rendered critical path.
- Gate on capability: no WebGL, `prefers-reduced-motion`, data saver, or a
  very small device stays on the fallback image. Check once, early.

### Model preparation

- glTF binary (`.glb`) only. Compress geometry with Draco or Meshopt and
  textures with KTX2 (Basis) using `gltf-transform`; a hero model should land
  under 1 to 2 MB total, textures at 1024 px or smaller for a phone, 2048 at
  most for desktop.
- Merge meshes and materials where the model does not need them separate;
  aim for a few dozen draw calls, not hundreds. Remove hidden geometry.
- Bake what can be baked (ambient occlusion, soft shadows) into textures;
  real-time shadows on a phone are a luxury.
- Center the model at the origin, scale to meters, orient the "front" to
  +Z, so placement code stays trivial. Name nodes you will animate.

### Scene and rendering

- Clamp `dpr` to `[1, 1.5]` on phones and `[1, 2]` on desktop. Rendering at
  3x device pixels is the most common reason a scene melts a phone.
- `frameloop="demand"` when nothing moves without input; invalidate on
  interaction. Only continuous loops need `always`.
- Lighting from an environment map (`<Environment>`, a small HDR or a preset)
  plus one key light, matching the light of the photos on the page. Tone
  mapping and color space set once; do not fight them per material.
- Materials: physically based, with the real albedo from the product. Avoid
  procedural glow and emissive tricks that look like a demo.
- Shadows: a baked contact shadow (`<ContactShadows>`) or none.
- Postprocessing only if it is the look (grain, bloom) and the budget allows;
  measure before and after on a phone.

### Interaction

- Orbit with damping, limited polar angle so the underside never shows, zoom
  disabled or bounded. On touch, one finger rotates and the page still
  scrolls when the gesture starts outside the canvas.
- Give a visible affordance ("Drag to rotate") that fades after the first
  interaction, and a reset view control.
- Scroll-driven camera or part animation goes through GSAP (`gsap-react`,
  `gsap-scrolltrigger`) driving a ref, not through React state per frame.
- Hover and click on parts use R3F pointer events; keep hit targets large and
  mirror every interaction with an accessible control in the DOM (buttons
  that select the same parts) so keyboard and screen reader users get the
  same information.

### Loading experience

- Fallback image first (the exact framing the scene opens with), then the
  canvas fades in over it once the model is ready. No spinner over an empty
  box.
- Preload the model after the first screen is interactive, not before; use
  `useGLTF.preload` behind an idle callback or intersection.
- Show progress only for large models, as a quiet percentage, not a loading
  screen.

### Cleanup and correctness

- Dispose geometries, materials and textures when the scene unmounts;
  `useGLTF` caches, so clear the cache on route change if the model is
  route-specific. Watch memory on client-side navigation.
- One `<Canvas>` per page. Several canvases mean several contexts, which
  phones limit.
- Handle context loss (`webglcontextlost`) by showing the fallback image.
- Test on a real or emulated phone: frame rate while rotating, time to first
  interaction, memory, and that scrolling the page still works.

### Budget to hold

| Metric | Target on a mid-range phone |
|--------|-----------------------------|
| Extra JavaScript for 3D | under 250 KB gzipped |
| Model and textures | under 2 MB, ideally 1 MB |
| Draw calls | under 50 |
| Frame rate while interacting | 50 to 60 fps |
| Time from scroll into view to model visible | under 2 seconds on 4G |

## Do not

- Do not ship 3D as decoration. If nobody turns it, it is a heavier image.
- Do not render on the server, autoplay a continuous loop on battery, or
  render at full device pixel ratio.
- Do not put per-frame values in React state; use refs and `useFrame`.
- Do not use a model that does not look like the product; a stylized generic
  burger undermines a real menu.
- Do not skip the fallback image. It is the actual experience for a share of
  visitors and the LCP element for everyone.

## See also

- `asset-direction-and-images` for the fallback image and the 2D alternative.
- `gsap-react`, `gsap-scrolltrigger`, `gsap-performance` for scroll-driven camera work.
- `vercel-react-best-practices` for dynamic imports and bundle budgets.
- `visual-qa-playwright` for testing on phone viewports, including WebGL disabled.
