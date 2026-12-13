# Atelier M.A.: a sales site for six paintings

Date: 2026-12-13. App: `apps/gallery-site`. Status: built, verified in a
browser, preview deployed. Not promoted to production.

## Brief

The user shared photos of six acrylic paintings (swans, the Dome of the Rock,
an abstract tide, a horse on a beach, a pink Milky Way, and a taped map
silhouette) and asked for a sales site: beautiful, using the 3D libraries
already in the toolbox, animated, and as creative as possible.

## Concept

A gallery after closing. The home page is a walk-through hall rendered with
React Three Fiber: the six canvases hang on alternating walls of a dark room,
each under its own spotlight with a faint reflection in the floor. Scrolling
walks the camera from work to work; it dwells in front of each while the
label is readable, then moves on. The label (title, one line, medium, size,
price) sits on the opposite side of the frame from the canvas, which is the
only time the two share the viewport.

Each work page puts the painting on a turntable: a thin box with the
painting on the front, the painting's own average colour wrapped around the
stretcher edges, raw canvas on the back. The visitor drags to turn it, sees
the depth, and the canvas floats gently. Details, a palette strip, the price,
Acquire and a WhatsApp question sit beside it.

Commerce is deliberately light: originals are unique, so there are no
quantities. A visitor collects works, then sends one WhatsApp message with
the list, the total and their details. No payment is taken on the site.

## Design decisions

- Type: Fraunces (variable, optical size and softness axes) for titles,
  Manrope for everything else. One accent, a gilt yellow, used like the gold
  of a frame: the full stop after the logo, the active rail tick, hover.
- Colour: near-black ink surfaces, warm off-white text. The canvases are the
  only saturated things on the page.
- Hall geometry (`hall-state.ts`): works at x = ±2.0 m, 7 m apart, turned
  0.22 rad toward the walk. Desktop stands 4.1 m in front at a quarter of the
  hang offset, looking across, so the canvas fills the far half of the frame.
  Portrait screens get a 74° lens, stand 3.6 m away nearly square on, and look
  above the work so it hangs below the label. The camera dwells for the first
  third of each section, then walks.
- Spotlights carry their own target inside the hang group, so each aims at
  its work (the first build aimed them all at the origin: only the first
  canvas was lit).
- Motion: GSAP SplitText line reveal on the title, ScrollTrigger progress for
  the camera and for label reveals, damped camera (`MathUtils.damp`), pointer
  parallax, WAAPI-free. Reduced motion turns the float and intro off.
- Fallback: no WebGL renders the labels with the thumbnails in the same
  sections; the works grid and work pages carry the catalogue for search
  engines either way.
- Images: perspective-cropped out of the photos (`Image.QUAD` transform from
  hand-picked corners), exported at 2000 px WebP, 640 px thumbnails and
  1024 px JPEG textures. Total 3.5 MB for 18 files.

## Evidence

Checks on the final state: `pnpm typecheck`, `pnpm lint`, `pnpm test`
(11 tests: camera path, money, validation, message round trip, catalogue
invariants) and `pnpm build` all pass. `node qa/site.mjs` drives Chromium
through the hall at five depths on desktop and phone, the grid, a work page
(turn, acquire), the collection flow (validation, filled form, wa.me link
with both works and the total) and reduced motion: 23 screenshots, zero
console, page or network errors, no horizontal overflow.

![Hall hero](assets/gallery-hall-hero.jpg)
![Standing at a work](assets/gallery-hall-work.jpg)
![Turntable, turned](assets/gallery-turntable.jpg)
![Phone](assets/gallery-phone.jpg)

## Open items for the owner

- Titles, sizes, prices and status are placeholders in
  `src/data/paintings.ts`; the years are unknown except 2020 on the tide.
- `NEXT_PUBLIC_WHATSAPP_NUMBER` (digits only) must be set on the Vercel
  project; the fallback reaches nobody.
- English only; copy lives in `src/content/en.ts` and the layout uses
  logical properties, so a Hebrew file and `dir: "rtl"` are a small change.
