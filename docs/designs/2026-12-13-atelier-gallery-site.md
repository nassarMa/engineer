# Atelier M.A.: a sales site for six paintings

Date: 2026-12-13. App: `apps/gallery-site`. Status: second design built and
verified in a browser. The first design was rejected by the user and is
described at the end, with what was learned from it.

## Brief

The user shared photos of six acrylic paintings (swans, the Dome of the Rock,
an abstract tide, a horse on a beach, a pink Milky Way, and a taped
silhouette) and asked for a sales site: beautiful, using the 3D libraries
already in the toolbox, animated, and as creative as possible.

## Direction

- Product: a small gallery that sells six original acrylics, each once,
  through a WhatsApp message to the painter.
- Character: warm, hand-made, colourful.
- World: a sunlit gallery. Plaster walls, oak frames, canvas.
- Moments: the paintings themselves, large, in oak floater frames, each on a
  wall painted in a colour mixed from that painting.
- Signature: dabs of paint. Each painting's four colours appear as small
  irregular dabs beside its title, and the six-dab rail at the foot of the
  screen shows which room you are in.

One typeface, Bricolage Grotesque, set condensed (width axis 80) for titles
and at normal width for text. The chrome is ink on plaster, or the room's own
pair of colours. Nothing else is coloured.

![The first wall](assets/gallery-first-wall.jpg)

## The journey (home page)

The page is ordinary scrolling HTML: a white wall one screen tall, then six
coloured sections, 1.7 screens each, whose labels stick while they are read.
One fixed, transparent React Three Fiber view sits between the walls and the
labels. Every frame it reads two numbers per canvas from the DOM (how far the
first wall has scrolled away, and how far each room is from being pinned) and
places the canvas from them. All of that placement is pure maths in
`src/components/journey/stage-state.ts`, with unit tests.

- First wall: the six hang together, salon style, and drop onto their hooks
  one after another on load while the headline rises line by line. That is
  the only entrance animation on the site.
- Into room 1: the first canvas lifts off the white wall and travels to the
  first room's wall. The other five leave with the white wall.
- Rooms 2 to 6: each canvas arrives with its room, tilted and off the wall,
  and settles flat when the room pins. Canvases alternate sides; the label
  takes the other side. On a phone the canvas is above and the label below.
- The nav and the rail take the colours of the room behind them.
- Hovering a canvas lifts it and shows a round "View" tag at the pointer;
  clicking opens the painting's page. Each room also has a plain link.

![A room](assets/gallery-room.jpg)
![Between two rooms](assets/gallery-between-rooms.jpg)

Rendering choices that matter:

- The painting is an unlit material, so it shows the photographed colours
  exactly whatever the scene lights do. Only the oak frame takes light. The
  renderer runs without tone mapping for the same reason.
- Shadows are one shared texture (a tight contact shadow plus a wide soft
  one) on planes placed well behind the canvases and scaled up to match, so a
  tilted frame never cuts through its own shadow. The shadow spreads and
  fades as a canvas lifts off the wall.
- The 3D layout switches to one column below 900 px of width, the same
  breakpoint as the CSS, so the two can never disagree.
- Frames render only while the journey is on screen.
- Without WebGL the same rooms show the paintings as framed images. With
  reduced motion the canvases move with their rooms without tilting and the
  text does not animate.

## Other pages

- `/works`: all six on one wall. Each frame's width is its real width in
  centimetres times one scale factor, so the sizes are true to each other. A
  price list follows.
- `/works/[slug]`: the room's colour fills the first screen. The painting is
  on a turntable (drag to turn it and see the frame's depth). Below: the
  story, a facts list, "On your wall" (the painting drawn to scale on a
  300 cm wall above a 210 cm sofa in the painting's main colour), "Look
  closer" (three enlarged details with a line each), then the previous and
  next rooms as two blocks of colour.
- `/selection`: the chosen paintings, the total, the buyer's details, and one
  WhatsApp message. Originals are unique, so there are no quantities. No
  payment is taken on the site.

![Turntable](assets/gallery-turntable.jpg)
![On your wall](assets/gallery-on-your-wall.jpg)
![Phone](assets/gallery-phone.jpg)

## Images

The six photos were rectified with a hand-picked perspective quad, cropped
inside the canvas edge and lightly levelled. Two of the photos (the swans and
the Milky Way) had been taken upside down; both were turned upright. The
signature on the swans and the seated figure in the Milky Way are the
evidence for the orientation.

## Verification

`pnpm ci` (typecheck, lint, 14 unit tests, build) and `node qa/site.mjs`,
a Playwright pass at 1440x900 and 390x844: 44 screenshots, the journey at
ten scroll positions, hover and click on a canvas, the turntable drag, the
selection flow with validation and the decoded WhatsApp message, reduced
motion, horizontal overflow, console and network errors.

## Open items

- Sizes, prices, the painter's full name and the WhatsApp number are
  placeholders in `src/data`.
- The interface is in English. The copy lives in `src/content/en.ts`, and
  the layout uses logical properties, so a Hebrew file can be added.

## The first design, and why it was replaced

The first version was a dark walk-through hall: a camera moved past the six
canvases hung under spotlights in a black room. The user's verdict was that
it was not beautiful and looked under-invested, and that an image was upside
down. What went wrong:

- Bright, naive acrylics looked dim and small in a black void. Lit materials
  dulled their colours.
- The look was the generic "luxury dark" template: all-caps tracked labels,
  one gilt accent, an italic phrase in the headline, fade-ups everywhere.
- Two source photos were upside down and that was not caught.

The second design answers each point: colour-led rooms taken from the
paintings, true-colour canvases, one entrance instead of scattered fades,
and every image checked for orientation.
