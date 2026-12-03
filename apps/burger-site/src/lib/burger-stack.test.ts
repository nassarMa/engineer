import { describe, expect, it } from "vitest";
import { builderProduct, builderStackSpec } from "@/data/builder";
import { FINISH_STEP, INGREDIENT_GEOMETRY, composeStack, layoutStack } from "./burger-stack";
import { defaultSelection, describeSelection, unitPrice, validateSelection } from "./pricing";
import type { SelectedOption } from "./types";

const base = defaultSelection(builderProduct);
const withQty = (options: SelectedOption[], optionId: string, quantity: number) =>
  options.map((o) => (o.optionId === optionId ? { ...o, quantity } : o));
const withBun = (options: SelectedOption[], bun: string) => options.map((o) => (o.groupId === "bun" ? { ...o, optionId: bun } : o));
const kinds = (options: SelectedOption[]) => composeStack(builderProduct, options, builderStackSpec).map((l) => l.kind);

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
    o = withQty(o, "egg", 1);
    expect(unitPrice(builderProduct, o)).toBe(1100 + 200 + 350 + 400 + 150);
    o = withQty(o, "lettuce", 0); // removals are free
    o = withQty(o, "pickle", 0);
    expect(unitPrice(builderProduct, o)).toBe(1100 + 200 + 350 + 400 + 150);
    o = withBun(o, "rustic");
    expect(unitPrice(builderProduct, o)).toBe(1100 + 200 + 350 + 400 + 150 + 50);
    expect(describeSelection(builderProduct, o)).toEqual([
      "Rustic roll",
      "Double",
      "Extra american cheese x2",
      "Smoked bacon x2",
      "Fried egg",
      "No pickles",
      "No lettuce",
    ]);
  });
  it("rejects quantities outside the allowed range", () => {
    expect(validateSelection(builderProduct, withQty(base, "patty", 0)).map((e) => e.code)).toContain("count-range");
    expect(validateSelection(builderProduct, withQty(base, "cheese", 4)).map((e) => e.code)).toContain("count-range");
  });
});

describe("stack composition", () => {
  it("draws the default build bottom to top in the right order", () => {
    expect(kinds(base)).toEqual(["bun-bottom", "mayo", "patty", "cheese", "pickle", "onion", "tomato", "lettuce", "bun-top"]);
  });
  it("adds a cheese slice, a second patty with its own cheese, bacon and egg in their places", () => {
    expect(kinds(withQty(base, "cheese", 2))).toEqual(["bun-bottom", "mayo", "patty", "cheese", "cheese", "pickle", "onion", "tomato", "lettuce", "bun-top"]);
    expect(kinds(withQty(withQty(base, "patty", 2), "cheese", 2))).toEqual(["bun-bottom", "mayo", "patty", "cheese", "patty", "cheese", "pickle", "onion", "tomato", "lettuce", "bun-top"]);
    const k = kinds(withQty(withQty(base, "bacon", 1), "egg", 1));
    expect(k.indexOf("bacon")).toBeGreaterThan(k.indexOf("cheese"));
    expect(k.indexOf("egg")).toBeGreaterThan(k.indexOf("bacon"));
    expect(k.indexOf("egg")).toBeLessThan(k.indexOf("pickle"));
  });
  it("removes lettuce and switches the bun variant on both bun halves", () => {
    expect(kinds(withQty(base, "lettuce", 0))).not.toContain("lettuce");
    const stack = composeStack(builderProduct, withBun(base, "rustic"), builderStackSpec);
    expect(stack[0]).toMatchObject({ kind: "bun-bottom", variant: "rustic" });
    expect(stack.at(-1)).toMatchObject({ kind: "bun-top", variant: "rustic" });
    expect(composeStack(builderProduct, base, builderStackSpec)[0].variant).toBe("brioche");
  });
  it("gives every patty and cheese instance a stable key", () => {
    const stack = composeStack(builderProduct, withQty(withQty(base, "patty", 3), "cheese", 3), builderStackSpec);
    expect(stack.map((l) => l.key)).toEqual(["bun-bottom", "mayo-0", "patty-0", "cheese-0", "patty-1", "cheese-1", "patty-2", "cheese-2", "pickle-0", "onion-0", "tomato-0", "lettuce-0", "bun-top"]);
  });
});

describe("guided steps", () => {
  const at = (step: number) => composeStack(builderProduct, base, builderStackSpec, step).map((l) => l.kind);
  it("reveals the fillings step by step while both buns stay on", () => {
    expect(at(0)).toEqual(["bun-bottom", "bun-top"]);
    expect(at(1)).toEqual(["bun-bottom", "mayo", "bun-top"]);
    expect(at(2)).toEqual(["bun-bottom", "mayo", "patty", "bun-top"]);
    expect(at(3)).toEqual(["bun-bottom", "mayo", "patty", "cheese", "bun-top"]);
    expect(at(4)).toEqual(["bun-bottom", "mayo", "patty", "cheese", "pickle", "onion", "tomato", "lettuce", "bun-top"]);
    expect(at(FINISH_STEP(builderStackSpec))).toEqual(kinds(base));
  });
  it("prices the whole default build from the first step, so hidden defaults are not surprises", () => {
    expect(unitPrice(builderProduct, base)).toBe(1100);
  });
});

describe("stack layout", () => {
  it("stacks each ingredient on the one below and grows with more layers", () => {
    const single = layoutStack(composeStack(builderProduct, base, builderStackSpec));
    const triple = layoutStack(composeStack(builderProduct, withQty(base, "patty", 3), builderStackSpec));
    expect(single.layers[0].y).toBe(0);
    for (let i = 1; i < single.layers.length; i++) {
      const below = single.layers[i - 1];
      const here = single.layers[i];
      const g = INGREDIENT_GEOMETRY[here.kind];
      expect(here.y).toBeCloseTo(below.y + INGREDIENT_GEOMETRY[below.kind].height - g.sink, 6);
    }
    expect(triple.height).toBeGreaterThan(single.height);
    expect(triple.height - single.height).toBeCloseTo(2 * (INGREDIENT_GEOMETRY.patty.height - INGREDIENT_GEOMETRY.patty.sink) + 0, 1);
  });
  it("explodes with a constant gap without changing order", () => {
    const stack = composeStack(builderProduct, base, builderStackSpec);
    const tight = layoutStack(stack);
    const loose = layoutStack(stack, 0.3);
    expect(loose.height).toBeCloseTo(tight.height + 0.3 * (stack.length - 1), 6);
    expect(loose.layers.map((p) => p.key)).toEqual(tight.layers.map((p) => p.key));
  });
});
