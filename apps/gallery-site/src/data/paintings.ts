import type { Painting } from "@/lib/types";

/**
 * The six works, in the order of the rooms. Sizes and prices are placeholders
 * until the painter confirms them: edit here and nothing else needs to change.
 * Prices are integer agorot. `ratio` is width / height of the cropped canvas.
 *
 * Each room's wall is a colour mixed from the painting and chosen to contrast
 * it in value: bright canvases hang on deep walls, dark ones on pale walls.
 */
export const paintings: Painting[] = [
  {
    slug: "shore-runner",
    file: "horse",
    title: "Shore Runner",
    medium: "Acrylic on canvas",
    size: { w: 90, h: 63 },
    ratio: 1.4335,
    price: 260000,
    status: "available",
    tone: "#6a6452",
    palette: ["#1f6f96", "#f3ead2", "#2a2523", "#6f9a2f"],
    wall: "#0f4c5c",
    fg: "#f6ecd9",
    line: "A black horse breaks through the surf under a bending palm",
    story:
      "The spray is built up in white relief and the mane is dragged through wet paint so it streams. It is the one painting here made at full gallop.",
    details: [
      { x: 45, y: 30, caption: "The mane, pulled through wet paint" },
      { x: 56, y: 84, caption: "Surf built up in thick white" },
      { x: 14, y: 34, caption: "Palm fronds, a stroke each" },
    ],
  },
  {
    slug: "under-the-milky-way",
    file: "galaxy",
    title: "Under the Milky Way",
    medium: "Acrylic on canvas",
    size: { w: 70, h: 50 },
    ratio: 1.4055,
    price: 190000,
    status: "available",
    tone: "#5c4a5a",
    palette: ["#5a2d7a", "#ec9fc0", "#4f8fc9", "#14121a"],
    wall: "#d9cde8",
    fg: "#24143d",
    line: "Someone sits on the cliff edge and watches a pink and blue Milky Way cross the sky",
    story:
      "The band of stars is laid on in dabs of pink, blue and white, then flicked with highlights. A bare branch reaches in from the left and keeps the sky from floating away.",
    details: [
      { x: 9, y: 72, caption: "The figure on the cliff edge" },
      { x: 56, y: 38, caption: "Pink and blue, laid on in dabs" },
      { x: 5, y: 24, caption: "A bare branch at the edge" },
    ],
  },
  {
    slug: "mirror-swans",
    file: "swans",
    title: "Mirror Swans",
    medium: "Acrylic on canvas",
    size: { w: 70, h: 51 },
    ratio: 1.3712,
    price: 180000,
    status: "available",
    tone: "#a08f6c",
    palette: ["#3a93d2", "#f6ecd8", "#c2283c", "#77802c"],
    wall: "#7b2036",
    fg: "#fbe9e4",
    line: "Two swans meet under a flowering branch and make a heart of their necks",
    story:
      "Thick white wings over a flat summer blue. The blossom overhead is dabbed on with a sponge, so it reads as colour before it reads as flowers.",
    details: [
      { x: 50, y: 42, caption: "Two beaks, one red heart" },
      { x: 46, y: 12, caption: "Blossom dabbed on with a sponge" },
      { x: 8, y: 92, caption: "Signed in the corner" },
    ],
  },
  {
    slug: "tide-over-stone",
    file: "tide",
    title: "Tide Over Stone",
    year: 2020,
    medium: "Acrylic on canvas",
    size: { w: 70, h: 49 },
    ratio: 1.4318,
    price: 160000,
    status: "available",
    tone: "#6b5b4b",
    palette: ["#2f7f99", "#4a3a2e", "#e6e3d8", "#161310"],
    wall: "#cfdcd7",
    fg: "#14313a",
    line: "An abstract tide of teal over umber, sponged on and scraped back",
    story:
      "It reads like a shoreline seen from above: the blue gathers in the middle and the brown closes around it. Signed and dated 2020 in the corner.",
    details: [
      { x: 48, y: 30, caption: "Teal sponged over umber" },
      { x: 93, y: 92, caption: "Signed M.A. 2020" },
      { x: 36, y: 78, caption: "Scraped back to the dark ground" },
    ],
  },
  {
    slug: "the-golden-dome",
    file: "jerusalem",
    title: "The Golden Dome",
    medium: "Acrylic on canvas",
    size: { w: 50, h: 69 },
    ratio: 0.7273,
    price: 220000,
    status: "available",
    tone: "#8d8069",
    palette: ["#dfa72f", "#2f5fc0", "#e3a878", "#2c7a44"],
    wall: "#22408f",
    fg: "#f8ecd2",
    line: "A lane in the Old City opens onto the Dome of the Rock",
    story:
      "Sun-warmed walls, hanging planters and a gate laid down in long dry strokes. The dome is a single flat gold against a sky that was worked wet.",
    details: [
      { x: 56, y: 20, caption: "The dome, one flat gold" },
      { x: 52, y: 70, caption: "The gate in dry black strokes" },
      { x: 20, y: 42, caption: "Planters on the lane wall" },
    ],
  },
  {
    slug: "held-together",
    file: "map",
    title: "Held Together",
    medium: "Acrylic, raw canvas and tape",
    size: { w: 50, h: 70 },
    ratio: 0.712,
    price: 240000,
    status: "available",
    tone: "#3b363a",
    palette: ["#1f1e24", "#e8e2d5", "#8d867a", "#3c3b44"],
    wall: "#e6dfd0",
    fg: "#1f1e24",
    line: "A pale silhouette left unpainted on a charcoal ground, crossed by two strips of tape",
    story:
      "The quietest painting here, and the only one where the canvas itself is the subject. The tape is part of the piece.",
    details: [
      { x: 56, y: 52, caption: "Two strips of tape" },
      { x: 58, y: 28, caption: "Raw canvas, left unpainted" },
      { x: 18, y: 82, caption: "Charcoal, brushed thin" },
    ],
  },
];

export function paintingBySlug(slug: string): Painting | undefined {
  return paintings.find((p) => p.slug === slug);
}

export function paintingSrc(p: Painting, variant: "full" | "sm" | "tex" = "full"): string {
  if (variant === "sm") return `/paintings/${p.file}-sm.webp`;
  if (variant === "tex") return `/paintings/${p.file}-tex.jpg`;
  return `/paintings/${p.file}.webp`;
}

/** Pixel size of an exported image, for next/image. The long side is `long`. */
export function paintingPixels(p: Painting, long = 2000): { width: number; height: number } {
  return p.ratio >= 1
    ? { width: long, height: Math.round(long / p.ratio) }
    : { width: Math.round(long * p.ratio), height: long };
}
