# Atelier M.A. gallery site

Sales site for six original paintings. Next.js 16, React 19, Tailwind 4,
React Three Fiber for the framed canvases, GSAP for the page motion, zustand
for the selection.

- `/` a white wall with all six hung together, then six rooms. Each room is
  painted in a colour mixed from its painting. One fixed 3D view hangs each
  canvas where the scroll says it should be
- `/works` all six on one wall at their true relative sizes, and a price list
- `/works/[slug]` the painting on a turntable in its room, its facts, the
  painting drawn to scale above a sofa, and three enlarged details
- `/selection` the chosen paintings and a WhatsApp hand-off (no payment is taken)

Edit `src/data/paintings.ts` for titles, sizes, prices, status, room colours
and detail points, and `src/data/artist.ts` for the studio details. Sizes and
prices are placeholders until the painter confirms them. Set
`NEXT_PUBLIC_WHATSAPP_NUMBER` (digits only) in the environment.

Images: `public/paintings/<name>.webp` (2000px), `-sm.webp` (800px),
`-tex.jpg` (1400px textures for the 3D canvases). They were cut out of the
painter's photos with a perspective crop and turned upright.

```
pnpm dev          # http://localhost:3000
pnpm ci           # typecheck, lint, test, build
node qa/site.mjs  # Playwright pass: screenshots, flows, console errors
```
