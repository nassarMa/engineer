/**
 * The Build Your Burger product and how its options map to 3D ingredients.
 * Prices are integer cents. Options without a visual rule still price and
 * order correctly; they just draw nothing.
 */
import type { StackSpec } from "@/lib/burger-stack";

export type { BuildStep } from "@/lib/burger-stack";
import type { OptionGroup, Product } from "@/lib/types";

export const BUILDER_PRODUCT_ID = "build-your-own";

const countGroup = (id: string, name: string, option: OptionGroup["options"][number]): OptionGroup => ({
  id,
  name,
  type: "count",
  required: false,
  options: [option],
});

export const builderOptionGroups: OptionGroup[] = [
  {
    id: "bun",
    name: "Bun",
    type: "single",
    required: true,
    options: [
      { id: "brioche", name: "Sesame brioche", priceDelta: 0, default: true },
      { id: "potato", name: "Potato roll", priceDelta: 0 },
      { id: "rustic", name: "Rustic roll", priceDelta: 50 },
    ],
  },
  countGroup("patty", "Patties", {
    id: "patty",
    name: "Smashed beef patty",
    priceDelta: 350,
    included: 1,
    min: 1,
    max: 3,
    countNames: ["No patty", "Single", "Double", "Triple"],
  }),
  countGroup("cheese", "Cheese", { id: "cheese", name: "American cheese", priceDelta: 100, included: 1, min: 0, max: 3 }),
  countGroup("bacon", "Bacon", { id: "bacon", name: "Smoked bacon", priceDelta: 200, included: 0, min: 0, max: 2 }),
  countGroup("egg", "Egg", { id: "egg", name: "Fried egg", priceDelta: 150, included: 0, min: 0, max: 1 }),
  countGroup("pickle", "Pickles", { id: "pickle", name: "Pickles", priceDelta: 0, included: 1, min: 0, max: 1 }),
  countGroup("onion", "Onion", { id: "onion", name: "Red onion", priceDelta: 0, included: 1, min: 0, max: 1 }),
  countGroup("tomato", "Tomato", { id: "tomato", name: "Tomato", priceDelta: 0, included: 1, min: 0, max: 1 }),
  countGroup("jalapeno", "Jalapeño", { id: "jalapeno", name: "Pickled jalapeños", priceDelta: 75, included: 0, min: 0, max: 1 }),
  countGroup("lettuce", "Lettuce", { id: "lettuce", name: "Lettuce", priceDelta: 0, included: 1, min: 0, max: 1 }),
  countGroup("mayo", "Sauce", { id: "mayo", name: "Garlic mayo", priceDelta: 0, included: 1, min: 0, max: 1 }),
];

export const builderProduct: Product = {
  id: BUILDER_PRODUCT_ID,
  slug: "build",
  name: "Build Your Burger",
  tagline: "Start with the classic, make it yours",
  description:
    "A smashed patty with American cheese, pickles, red onion, tomato, lettuce and garlic mayo on a sesame brioche. Add patties, cheese, bacon or an egg, leave out what you do not want, or switch the bun.",
  category: "signature",
  basePrice: 1100,
  image: {
    src: "/images/menu/garden-smash.jpg",
    alt: "Burger stacked with lettuce, tomato, red onion, bacon and cheese",
    width: 2200,
    height: 1466,
    position: "50% 58%",
    credit: { name: "Jonathan Borba", url: "https://www.pexels.com/@jonathanborba/", license: "Pexels" },
  },
  accent: "#F2541B",
  optionGroups: builderOptionGroups,
  available: true,
  builder: true,
};

/** Visual rules: which ingredient each option draws and where it sits in the stack. */
export const builderStackSpec: StackSpec = {
  pattyOptionId: "patty",
  cheeseOptionId: "cheese",
  visuals: {
    brioche: { kind: "bun", variant: "brioche" },
    potato: { kind: "bun", variant: "potato" },
    rustic: { kind: "bun", variant: "rustic" },
    patty: { kind: "ingredient", ingredient: "patty", order: 10 },
    cheese: { kind: "ingredient", ingredient: "cheese", order: 11 },
    bacon: { kind: "ingredient", ingredient: "bacon", order: 30 },
    egg: { kind: "ingredient", ingredient: "egg", order: 32 },
    pickle: { kind: "ingredient", ingredient: "pickle", order: 35 },
    onion: { kind: "ingredient", ingredient: "onion", order: 40 },
    tomato: { kind: "ingredient", ingredient: "tomato", order: 50 },
    jalapeno: { kind: "ingredient", ingredient: "jalapeno", order: 55 },
    lettuce: { kind: "ingredient", ingredient: "lettuce", order: 60 },
    mayo: { kind: "ingredient", ingredient: "mayo", order: 5 },
  },
  steps: [
    { id: "bun", name: "Bun", groupIds: ["bun"] },
    { id: "sauce", name: "Sauce", groupIds: ["mayo"] },
    { id: "meat", name: "Meat", groupIds: ["patty", "bacon", "egg"] },
    { id: "cheese", name: "Cheese", groupIds: ["cheese"] },
    { id: "veg", name: "Vegetables", groupIds: ["pickle", "onion", "tomato", "jalapeno", "lettuce"] },
  ],
};

/** Thumbnail for an option in the controls: the same side-view cut-out the stack draws. */
export function builderThumb(optionId: string): string | null {
  const rule = builderStackSpec.visuals[optionId];
  if (!rule) return null;
  return rule.kind === "bun" ? `/images/layers/bun-top-${rule.variant}.webp` : `/images/layers/${rule.ingredient}.webp`;
}
