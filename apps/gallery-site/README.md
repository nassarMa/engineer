# Atelier M.A. gallery site

Sales site for six original paintings. Next.js 16, React 19, Tailwind 4,
React Three Fiber for the walk-through hall and the turntable, GSAP for the
page motion, zustand for the collection.

- `/` the hall: scroll walks a camera past the six canvases hung in a dark room
- `/works` grid, `/works/[slug]` the work on a turntable with details and Acquire
- `/collection` the chosen works and a WhatsApp hand-off (no payment is taken)

Edit `src/data/paintings.ts` for titles, sizes, prices and status, and
`src/data/artist.ts` for the studio details. Set `NEXT_PUBLIC_WHATSAPP_NUMBER`
(digits only) in the environment.

Images: `public/paintings/<name>.webp` (2000px), `-sm.webp` (640px thumbnails),
`-tex.jpg` (1024px textures for the 3D canvases). They were cut out of the
artist's photos with a perspective crop.

```
pnpm dev          # http://localhost:3000
pnpm ci           # typecheck, lint, test, build
node qa/site.mjs  # Playwright pass: screenshots, flows, console errors
```
