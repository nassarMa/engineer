import type { Product } from "./catalog";
import { PREVIEW } from "./preview";

// Product pictures are 3D renders of our own models (render/ in the design
// doc), one per product and catalog colour: public/renders/<slug>-<colour>.webp.
// The print sequence is public/print/fNNN.webp, played by the home hero.

export type ColorId = "white" | "sand" | "taupe" | "black";
export const COLOR_IDS: ColorId[] = ["white", "sand", "taupe", "black"];

/** Public files: relative in the single-file preview, absolute on the real site. */
export function asset(path: string): string {
  return PREVIEW ? `./${path}` : `/${path}`;
}

export function isColorId(value: string | undefined): value is ColorId {
  return !!value && (COLOR_IDS as string[]).includes(value);
}

export function renderSrc(slug: string, color: ColorId): string {
  return asset(`renders/${slug}-${color}.webp`);
}

/** The colour each product shows in the catalog grid, so the grid reads as a mixed set. */
const CARD_COLOR: Record<string, ColorId> = {
  "book-tower": "sand",
  "floating-bookshelf": "white",
  "u-towel-rack": "taupe",
  "arch-key-shelf": "white",
  "toothbrush-box": "sand",
  "u-floating-shelf": "black",
  "shower-shelf": "white",
  "folding-hooks": "taupe",
  "tilt-bath-box": "sand",
  "phone-pocket": "white",
  "hook-rail": "black",
  "sunglasses-rail": "taupe",
  "door-frame-name": "white",
  "calligraphy-keychain": "sand",
  "name-keychain": "black",
};

export function cardColor(product: Product): ColorId {
  return CARD_COLOR[product.slug] ?? "white";
}

export const PRINT_FRAMES = 240;
/** Frames where the nozzle is laying down layers (the rest is the approach and the reveal). */
export const PRINT_START = 28;
export const PRINT_END = 185;

export function printFrameSrc(i: number): string {
  return asset(`print/f${String(i).padStart(3, "0")}.webp`);
}

/** How far the print is at a frame, 0 to 100. */
export function printPercent(frame: number): number {
  const p = (frame - PRINT_START) / (PRINT_END - PRINT_START);
  return Math.round(Math.min(1, Math.max(0, p)) * 100);
}

/** Load order for the print frames: the first and last frame, a coarse pass across the whole print, then fill in, so early scrubbing already moves. */
export function loadOrder(frames = PRINT_FRAMES): number[] {
  const order: number[] = [];
  const seen = new Set<number>();
  const take = (i: number) => { if (!seen.has(i)) { seen.add(i); order.push(i); } };
  take(0);
  take(frames - 1);
  for (const step of [32, 16, 8, 4, 2, 1]) {
    for (let i = 0; i < frames; i += step) take(i);
  }
  return order;
}

/** Number of "layer" ticks on the hero's print meter. */
export const METER_LAYERS = 20;

/** How many of the meter's layer ticks are lit at a print percentage. */
export function litLayers(pct: number, layers = METER_LAYERS): number {
  return Math.min(layers, Math.max(0, Math.floor((pct / 100) * layers + 1e-9)));
}

/** Smoothing for the hero: the share of the remaining distance to cover after dt ms, with a time constant of tau ms. */
export function easeStep(dt: number, tau = 110): number {
  if (!(dt > 0)) return 0;
  return 1 - Math.exp(-dt / tau);
}
