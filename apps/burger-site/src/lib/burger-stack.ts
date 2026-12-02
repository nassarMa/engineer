/**
 * Turns a builder configuration into an ordered list of ingredient instances
 * and their vertical positions. One source of truth: the same
 * SelectedOption[] that prices the product and goes into the cart decides
 * what is drawn.
 *
 * Units are "bun radii": the bun has radius 1. Each ingredient kind has a
 * height (how much it adds to the stack) and a sink (how far it nests into
 * the ingredient below). The renderer places each instance with its base at
 * the computed y.
 */
import type { Product, SelectedOption } from "./types";

export type IngredientKind =
  | "bun-top"
  | "bun-bottom"
  | "patty"
  | "cheese"
  | "bacon"
  | "lettuce"
  | "tomato"
  | "onion"
  | "pickle"
  | "jalapeno"
  | "egg"
  | "mayo";

/**
 * Heights measured from the Blender assets (burger.py): bun bottom 0.38, patty
 * 0.19 pressed 0.035 into the crumb, cheese 0.03, bun top 0.52 pressed 0.025
 * onto the cheese. Procedural fallbacks share these numbers.
 */
export const INGREDIENT_GEOMETRY: Record<IngredientKind, { height: number; sink: number }> = {
  "bun-bottom": { height: 0.38, sink: 0 },
  patty: { height: 0.19, sink: 0.035 },
  cheese: { height: 0.03, sink: 0.0 },
  bacon: { height: 0.075, sink: 0.01 },
  egg: { height: 0.06, sink: 0.0 },
  pickle: { height: 0.055, sink: 0.0 },
  onion: { height: 0.09, sink: 0.01 },
  tomato: { height: 0.1, sink: 0.0 },
  jalapeno: { height: 0.08, sink: 0.01 },
  lettuce: { height: 0.11, sink: 0.02 },
  mayo: { height: 0.065, sink: 0.0 },
  "bun-top": { height: 0.52, sink: 0.025 },
};

export type BunVariant = "brioche" | "potato" | "rustic";

/** How an option id maps to visuals. Order is bottom-to-top within the stack. */
export type VisualRule =
  | { kind: "bun"; variant: BunVariant }
  | { kind: "ingredient"; ingredient: IngredientKind; order: number };

export type LayerInstance = { key: string; kind: IngredientKind; order: number; variant?: BunVariant; seed: number };

export type BuildStep = { id: string; name: string; groupIds: string[] };

export type StackSpec = {
  /** Option ids -> visual rules. Options with no rule draw nothing. */
  visuals: Record<string, VisualRule>;
  /** Option id whose quantity is the number of patties. */
  pattyOptionId: string;
  /** Option id whose quantity is the number of cheese slices. */
  cheeseOptionId: string;
  /** Guided build order. The top bun belongs to the final "finish" step, which is steps.length. */
  steps: BuildStep[];
};

export const FINISH_STEP = (spec: StackSpec) => spec.steps.length;

export function stepOfGroup(spec: StackSpec, groupId: string): number {
  const i = spec.steps.findIndex((st) => st.groupIds.includes(groupId));
  return i === -1 ? 0 : i;
}

function quantityOf(options: SelectedOption[], optionId: string): number {
  return options.filter((o) => o.optionId === optionId).reduce((n, o) => n + (o.quantity ?? 1), 0);
}

/**
 * Bottom-to-top list of ingredient instances for a configuration. With
 * `upToStep`, only ingredients whose group belongs to that step or an earlier
 * one are included, and the top bun only at the finish step; this is how the
 * guided build reveals the burger progressively.
 */
export function composeStack(product: Product, options: SelectedOption[], spec: StackSpec, upToStep?: number): LayerInstance[] {
  const groupOf = new Map(product.optionGroups.flatMap((g) => g.options.map((o) => [o.id, g.id] as const)));
  const visible = (optionId: string) => upToStep === undefined || stepOfGroup(spec, groupOf.get(optionId) ?? "") <= upToStep;
  const finished = upToStep === undefined || upToStep >= FINISH_STEP(spec);
  const bunChoice = options
    .map((o) => spec.visuals[o.optionId])
    .find((v): v is Extract<VisualRule, { kind: "bun" }> => !!v && v.kind === "bun");
  const defaultBun = Object.values(spec.visuals).find((v): v is Extract<VisualRule, { kind: "bun" }> => v.kind === "bun");
  const bun = bunChoice ?? defaultBun;
  if (!bun) throw new Error(`Product ${product.id} has no bun visual`);

  const patties = visible(spec.pattyOptionId) ? quantityOf(options, spec.pattyOptionId) : 0;
  const cheese = visible(spec.cheeseOptionId) ? quantityOf(options, spec.cheeseOptionId) : 0;
  const pattyRule = spec.visuals[spec.pattyOptionId];
  const cheeseRule = spec.visuals[spec.cheeseOptionId];
  if (!pattyRule || pattyRule.kind !== "ingredient" || !cheeseRule || cheeseRule.kind !== "ingredient") {
    throw new Error("patty and cheese need ingredient visuals");
  }

  const middle: LayerInstance[] = [];
  // Patties with a cheese slice on each, extra slices stacked on the last patty.
  for (let i = 0; i < patties; i++) {
    middle.push({ key: `patty-${i}`, kind: pattyRule.ingredient, order: pattyRule.order + i * 2, seed: i });
    if (i < cheese) middle.push({ key: `cheese-${i}`, kind: cheeseRule.ingredient, order: pattyRule.order + i * 2 + 1, seed: i });
  }
  for (let i = patties; i < cheese; i++) {
    middle.push({ key: `cheese-${i}`, kind: cheeseRule.ingredient, order: pattyRule.order + patties * 2 + (i - patties), seed: i });
  }
  for (const o of options) {
    if (o.optionId === spec.pattyOptionId || o.optionId === spec.cheeseOptionId) continue;
    if (!visible(o.optionId)) continue;
    const rule = spec.visuals[o.optionId];
    if (!rule || rule.kind !== "ingredient") continue;
    const q = o.quantity ?? 1;
    for (let i = 0; i < q; i++) middle.push({ key: `${o.optionId}-${i}`, kind: rule.ingredient, order: rule.order + i * 0.01, seed: i });
  }
  middle.sort((a, b) => a.order - b.order);

  return [
    { key: "bun-bottom", kind: "bun-bottom", order: -1, variant: bun.variant, seed: 0 },
    ...middle,
    ...(finished ? [{ key: "bun-top", kind: "bun-top" as const, order: 1000, variant: bun.variant, seed: 0 }] : []),
  ];
}

export type PlacedLayer = LayerInstance & {
  /** y of the ingredient's base, in bun radii. */
  y: number;
  /** index from the bottom */
  index: number;
};

export type StackLayout = {
  layers: PlacedLayer[];
  /** y of the top of the top bun. */
  height: number;
};

/** Stack the instances; `gap` adds explosion spacing between them. */
export function layoutStack(stack: LayerInstance[], gap = 0): StackLayout {
  let cursor = 0;
  const layers = stack.map((inst, index) => {
    const g = INGREDIENT_GEOMETRY[inst.kind];
    const y = Math.max(0, cursor - (index === 0 ? 0 : g.sink)) + (index === 0 ? 0 : gap);
    cursor = y + g.height;
    return { ...inst, y, index };
  });
  return { layers, height: cursor };
}
