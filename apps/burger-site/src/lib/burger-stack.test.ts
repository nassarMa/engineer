import { describe, expect, it } from "vitest";
import { builderProduct, builderStackSpec } from "@/data/builder";
import { composeStack, LAYERS, layoutStack } from "./burger-stack";
import { defaultSelection, describeSelection, unitPrice, validateSelection } from "./pricing";
import type { SelectedOption } from "./types";

const base = defaultSelection(builderProduct);
const withQty = (options: SelectedOption[], optionId: string, quantity: number) =>
  options.map((o) => (o.optionId === optionId ? { ...o, quantity } : o));
const withBun = (options: SelectedOption[], bun: string) => options.map((o) => (o.groupId === "bun" ? { ...o, optionId: bun } : o));
const keys = (options: SelectedOption[]) => composeStack(builderProduct, options, builderStackSpec).map((l) => l.layer);

describe("builder pricing with count groups", () => {
  it("prices the default build at the base price and describes nothing", () => {
    expect(validateSelection(builderProduct, base)).toEqual([]);
    expect(unitPrice(builderProduct, base)).toBe(1100);
    expect(describeSelection(builderProduct, base)).toEqual([]);
  });
  it("charges only units above what is included", () => {
    let o = withQty(base, "cheese", 3); // one included, two extra
    expect(unitPrice(builderProduct, o)).toBe(1100 + 200);
    o = withQty(o, "patty", 2);
    expect(unitPrice(builderProduct, o)).toBe(1100 + 200 + 350);
    o = withQty(o, "bacon", 2);
    expect(unitPrice(builderProduct, o)).toBe(1100 + 200 + 350 + 400);
    o = withQty(o, "lettuce", 0); // removals are free
    expect(unitPrice(builderProduct, o)).toBe(1100 + 200 + 350 + 400);
    o = withBun(o, "rustic");
    expect(unitPrice(builderProduct, o)).toBe(1100 + 200 + 350 + 400 + 50);
    expect(describeSelection(builderProduct, o)).toEqual(["Seeded rustic roll", "Double", "Extra american cheese x2", "Smoked bacon x2", "No lettuce"]);
  });
  it("rejects quantities outside the allowed range", () => {
    expect(validateSelection(builderProduct, withQty(base, "patty", 0)).map((e) => e.code)).toContain("count-range");
    expect(validateSelection(builderProduct, withQty(base, "cheese", 4)).map((e) => e.code)).toContain("count-range");
  });
});

describe("stack composition", () => {
  it("draws the default build bottom to top in the right order", () => {
    expect(keys(base)).toEqual(["bun-bottom", "patty", "cheese", "onion", "tomato", "lettuce", "mayo", "bun-top"]);
  });
  it("adds a cheese slice, a second patty with its own cheese, and bacon", () => {
    expect(keys(withQty(base, "cheese", 2))).toEqual(["bun-bottom", "patty", "cheese", "cheese", "onion", "tomato", "lettuce", "mayo", "bun-top"]);
    expect(keys(withQty(withQty(base, "patty", 2), "cheese", 2))).toEqual(["bun-bottom", "patty", "cheese", "patty", "cheese", "onion", "tomato", "lettuce", "mayo", "bun-top"]);
    expect(keys(withQty(base, "bacon", 1))).toContain("bacon");
  });
  it("removes lettuce and switches the bun", () => {
    expect(keys(withQty(base, "lettuce", 0))).not.toContain("lettuce");
    expect(keys(withBun(base, "rustic"))[0]).toBe("bun-bottom-rustic");
    expect(keys(withBun(base, "rustic")).at(-1)).toBe("bun-top-rustic");
  });
  it("gives every patty and cheese instance a stable key", () => {
    const stack = composeStack(builderProduct, withQty(withQty(base, "patty", 3), "cheese", 3), builderStackSpec);
    expect(stack.map((l) => l.key)).toEqual(["bun-bottom", "patty-0", "cheese-0", "patty-1", "cheese-1", "patty-2", "cheese-2", "onion-0", "tomato-0", "lettuce-0", "mayo-0", "bun-top"]);
  });
});

describe("stack layout", () => {
  it("grows taller with more layers and shrinks to fit a max height", () => {
    const single = layoutStack(composeStack(builderProduct, base, builderStackSpec), { stageWidth: 800, baseY: 700, bunWidth: 500 });
    const triple = layoutStack(composeStack(builderProduct, withQty(base, "patty", 3), builderStackSpec), { stageWidth: 800, baseY: 700, bunWidth: 500 });
    expect(triple.height).toBeGreaterThan(single.height);
    const fitted = layoutStack(composeStack(builderProduct, withQty(base, "patty", 3), builderStackSpec), { stageWidth: 800, baseY: 700, bunWidth: 500, maxHeight: single.height });
    expect(fitted.height).toBeLessThanOrEqual(single.height + 0.01);
    expect(fitted.scale).toBeLessThan(triple.scale);
  });
  it("keeps the bottom bun on the base line and centers layers on the bun", () => {
    const l = layoutStack(composeStack(builderProduct, base, builderStackSpec), { stageWidth: 1000, baseY: 900, bunWidth: 500 });
    const bottom = l.layers[0];
    expect(bottom.y + bottom.h).toBeCloseTo(900, 5);
    for (const p of l.layers) {
      const a = LAYERS[p.layer];
      expect(p.x + a.centerX * l.scale).toBeCloseTo(500, 5);
    }
  });
  it("explodes with a gap without changing order", () => {
    const stack = composeStack(builderProduct, base, builderStackSpec);
    const tight = layoutStack(stack, { stageWidth: 800, baseY: 700, bunWidth: 500 });
    const loose = layoutStack(stack, { stageWidth: 800, baseY: 700, bunWidth: 500, gap: 30 });
    expect(loose.height).toBeGreaterThan(tight.height);
    expect(loose.layers.map((p) => p.key)).toEqual(tight.layers.map((p) => p.key));
  });
});
