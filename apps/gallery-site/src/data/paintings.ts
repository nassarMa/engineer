import type { Painting } from "@/lib/types";

/**
 * The six works. Sizes and prices are placeholders until the artist confirms
 * them: edit here and nothing else needs to change. Prices are integer agorot.
 * `ratio` is width / height of the cropped canvas (measured from the photos).
 */
export const paintings: Painting[] = [
  {
    slug: "shore-runner",
    file: "horse",
    title: "Shore Runner",
    medium: "Acrylic on canvas",
    size: { w: 90, h: 65 },
    ratio: 1.3887,
    price: 260000,
    status: "available",
    tone: "#665f4f",
    palette: ["#1f5f7a", "#f1e9d3", "#2b2420", "#7da33b"],
    line: "A black horse breaks through the surf under a bending palm.",
    story:
      "The spray is built up in white relief and the mane is dragged through wet paint so it streams. The one work in the set painted at full gallop.",
  },
  {
    slug: "mirror-swans",
    file: "swans",
    title: "Mirror Swans",
    medium: "Acrylic on canvas",
    size: { w: 70, h: 50 },
    ratio: 1.3878,
    price: 180000,
    status: "available",
    tone: "#a4886e",
    palette: ["#3a93d2", "#f4ecdc", "#b8333a", "#6a7a2e"],
    line: "Two swans meet at the water line and make a heart of their necks.",
    story:
      "Thick white impasto wings over a flat summer blue. The hedge below is dabbed in with a sponge rather than drawn, so it reads as colour before it reads as flowers.",
  },
  {
    slug: "the-golden-dome",
    file: "jerusalem",
    title: "The Golden Dome",
    medium: "Acrylic on canvas",
    size: { w: 50, h: 70 },
    ratio: 0.7349,
    price: 220000,
    status: "available",
    tone: "#877965",
    palette: ["#d9a33a", "#2f55a8", "#d59a6a", "#2d6b3a"],
    line: "A lane in the Old City opens onto the Dome of the Rock.",
    story:
      "Sun-warmed walls, hanging planters, and the gate laid down in long dry strokes. The dome is a single flat gold against a sky that was worked wet.",
  },
  {
    slug: "milky-way-pink",
    file: "galaxy",
    title: "Milky Way, Pink",
    medium: "Acrylic on canvas",
    size: { w: 70, h: 50 },
    ratio: 1.4512,
    price: 190000,
    status: "available",
    tone: "#83707a",
    palette: ["#5a2d7a", "#e9b3c9", "#4f8fc9", "#0a0a10"],
    line: "A band of stars in pink, blue and white across a violet dusk.",
    story:
      "Splattered highlights catch the light at an angle. A bare branch reaches in from the right edge and keeps the sky from floating away.",
  },
  {
    slug: "tide-over-stone",
    file: "tide",
    title: "Tide Over Stone",
    year: 2020,
    medium: "Acrylic on canvas",
    size: { w: 70, h: 50 },
    ratio: 1.3703,
    price: 160000,
    status: "available",
    tone: "#807263",
    palette: ["#2f7f99", "#4a3a2e", "#e6e3d8", "#141210"],
    line: "An abstract pour of teal and umber, sponged and scraped.",
    story:
      "Like a shoreline seen from above: the blue sits in the centre and the brown closes around it. Signed and dated 2020 in the corner.",
  },
  {
    slug: "held-together",
    file: "map",
    title: "Held Together",
    medium: "Acrylic, raw canvas and tape",
    size: { w: 50, h: 70 },
    ratio: 0.73,
    price: 240000,
    status: "available",
    tone: "#70655e",
    palette: ["#1d1c20", "#e4ded2", "#8d867a", "#3a3940"],
    line: "A pale silhouette left unpainted on a charcoal ground, crossed by two strips of tape.",
    story:
      "The quietest work in the set, and the only one where the canvas itself is the subject. The tape is part of the piece.",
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

/** Pixel size of the full web image, for next/image. Height follows the ratio. */
export function paintingPixels(p: Painting): { width: number; height: number } {
  const width = p.ratio >= 1 ? 2000 : Math.round(2000 * p.ratio);
  return { width, height: Math.round(width / p.ratio) };
}
