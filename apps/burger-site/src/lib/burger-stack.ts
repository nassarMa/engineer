/**
 * Turns a builder configuration into a list of photographic layers and their
 * positions. One source of truth: the same SelectedOption[] that prices the
 * product and goes into the cart also decides which layers are drawn.
 *
 * Layers are horizontal bands cut from one photo shoot (see layers.json).
 * Stacking rule: a layer's band bottom sits `overlap` px below the band top
 * of the layer beneath it; pixels outside the band (hanging bacon) add no
 * height.
 */
import manifest from "@/data/layers.json";
import type { Product, SelectedOption } from "./types";

export type LayerKey = keyof typeof manifest.layers;

export type LayerAsset = {
  src: string;
  thumb: string;
  width: number;
  height: number;
  centerX: number;
  bandTop: number;
  bandBottom: number;
  overlap: number;
};

export const LAYERS = manifest.layers as Record<LayerKey, LayerAsset>;
export const BUN_WIDTH = manifest.targetBunWidth;

export type BunStyle = { top: LayerKey; bottom: LayerKey };

/** How an option id maps to visuals. Order is bottom-to-top within the stack. */
export type VisualRule =
  | { kind: "bun"; style: BunStyle }
  | { kind: "layer"; layer: LayerKey; order: number; pairsWithPatty?: boolean };

export type LayerInstance = { key: string; layer: LayerKey; order: number };

export type StackSpec = {
  /** Option ids -> visual rules. Options with no rule draw nothing. */
  visuals: Record<string, VisualRule>;
  /** Option id whose quantity is the number of patties. */
  pattyOptionId: string;
  /** Option id whose quantity is the number of cheese slices. */
  cheeseOptionId: string;
};

function quantityOf(options: SelectedOption[], optionId: string): number {
  return options.filter((o) => o.optionId === optionId).reduce((n, o) => n + (o.quantity ?? 1), 0);
}

/** Bottom-to-top list of layer instances for a configuration. */
export function composeStack(product: Product, options: SelectedOption[], spec: StackSpec): LayerInstance[] {
  const bunChoice = options
    .map((o) => spec.visuals[o.optionId])
    .find((v): v is Extract<VisualRule, { kind: "bun" }> => !!v && v.kind === "bun");
  const defaultBun = Object.values(spec.visuals).find((v): v is Extract<VisualRule, { kind: "bun" }> => v.kind === "bun");
  const bun = bunChoice ?? defaultBun;
  if (!bun) throw new Error(`Product ${product.id} has no bun visual`);

  const patties = quantityOf(options, spec.pattyOptionId);
  const cheese = quantityOf(options, spec.cheeseOptionId);
  const pattyRule = spec.visuals[spec.pattyOptionId];
  const cheeseRule = spec.visuals[spec.cheeseOptionId];
  if (!pattyRule || pattyRule.kind !== "layer" || !cheeseRule || cheeseRule.kind !== "layer") {
    throw new Error("patty and cheese need layer visuals");
  }

  const middle: LayerInstance[] = [];
  // Patties with a cheese slice on each, extra slices stacked on the last patty.
  for (let i = 0; i < patties; i++) {
    middle.push({ key: `patty-${i}`, layer: pattyRule.layer, order: pattyRule.order + i * 2 });
    if (i < cheese) middle.push({ key: `cheese-${i}`, layer: cheeseRule.layer, order: pattyRule.order + i * 2 + 1 });
  }
  for (let i = patties; i < cheese; i++) {
    middle.push({ key: `cheese-${i}`, layer: cheeseRule.layer, order: pattyRule.order + patties * 2 + (i - patties) });
  }
  // Everything else, by quantity.
  for (const o of options) {
    if (o.optionId === spec.pattyOptionId || o.optionId === spec.cheeseOptionId) continue;
    const rule = spec.visuals[o.optionId];
    if (!rule || rule.kind !== "layer") continue;
    const q = o.quantity ?? 1;
    for (let i = 0; i < q; i++) middle.push({ key: `${o.optionId}-${i}`, layer: rule.layer, order: rule.order + i * 0.01 });
  }
  middle.sort((a, b) => a.order - b.order);

  return [
    { key: "bun-bottom", layer: bun.style.bottom, order: -1 },
    ...middle,
    { key: "bun-top", layer: bun.style.top, order: 1000 },
  ];
}

export type PlacedLayer = LayerInstance & {
  /** Stage coordinates in px, top-left of the image. */
  x: number;
  y: number;
  w: number;
  h: number;
  z: number;
};

export type StackLayout = {
  layers: PlacedLayer[];
  /** Total visual height from the top of the top bun to the bottom of the bottom bun. */
  height: number;
  /** y of the top bun's top edge (smallest y). */
  top: number;
  scale: number;
};

/**
 * Lay the stack out inside a stage of `stageWidth` px, with the bottom bun's
 * bottom edge at `baseY`. `bunWidth` is the rendered width of the top bun;
 * `gap` adds explosion spacing between layers. `maxHeight` scales the stack
 * down when it would not fit (tall triples), keeping the base in place.
 */
export function layoutStack(
  stack: LayerInstance[],
  opts: { stageWidth: number; baseY: number; bunWidth: number; gap?: number; maxHeight?: number },
): StackLayout {
  const place = (scale: number): StackLayout => {
    const cx = opts.stageWidth / 2;
    const gap = (opts.gap ?? 0) * scale;
    const placed: PlacedLayer[] = [];
    let bandTopBelow: number | null = null;
    stack.forEach((inst, i) => {
      const a = LAYERS[inst.layer];
      const w = a.width * scale;
      const h = a.height * scale;
      let y: number;
      if (bandTopBelow === null) {
        y = opts.baseY - h;
      } else {
        y = bandTopBelow + a.overlap * scale - a.bandBottom * scale - gap;
      }
      bandTopBelow = y + a.bandTop * scale;
      placed.push({ ...inst, x: cx - a.centerX * scale, y, w, h, z: i });
    });
    const top = Math.min(...placed.map((p) => p.y));
    return { layers: placed, height: opts.baseY - top, top, scale };
  };
  const scale = opts.bunWidth / BUN_WIDTH;
  let layout = place(scale);
  if (opts.maxHeight && layout.height > opts.maxHeight) {
    layout = place(scale * (opts.maxHeight / layout.height));
  }
  return layout;
}
