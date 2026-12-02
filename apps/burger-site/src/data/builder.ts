/**
 * The Build Your Burger product and how its options map to photographic
 * layers. Prices are integer cents. Options without a visual rule still price
 * and order correctly; they just draw nothing.
 */
import type { StackSpec } from "@/lib/burger-stack";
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
      { id: "brioche", name: "Toasted brioche", priceDelta: 0, default: true },
      { id: "rustic", name: "Seeded rustic roll", priceDelta: 50 },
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
  countGroup("onion", "Onion", { id: "onion", name: "Red onion", priceDelta: 0, included: 1, min: 0, max: 1 }),
  countGroup("tomato", "Tomato", { id: "tomato", name: "Tomato", priceDelta: 0, included: 1, min: 0, max: 1 }),
  countGroup("lettuce", "Lettuce", { id: "lettuce", name: "Lettuce", priceDelta: 0, included: 1, min: 0, max: 1 }),
  countGroup("mayo", "Sauce", { id: "mayo", name: "Garlic mayo", priceDelta: 0, included: 1, min: 0, max: 1 }),
];

export const builderProduct: Product = {
  id: BUILDER_PRODUCT_ID,
  slug: "build",
  name: "Build Your Burger",
  tagline: "Start with the classic, make it yours",
  description:
    "A smashed patty with American cheese, red onion, tomato, lettuce and garlic mayo on a toasted brioche. Add patties, cheese or bacon, leave out what you do not want, or switch the bun.",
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

/** Visual rules: which layer each option draws and where it sits in the stack. */
export const builderStackSpec: StackSpec = {
  pattyOptionId: "patty",
  cheeseOptionId: "cheese",
  visuals: {
    brioche: { kind: "bun", style: { top: "bun-top", bottom: "bun-bottom" } },
    rustic: { kind: "bun", style: { top: "bun-top-rustic", bottom: "bun-bottom-rustic" } },
    patty: { kind: "layer", layer: "patty", order: 10 },
    cheese: { kind: "layer", layer: "cheese", order: 11 },
    bacon: { kind: "layer", layer: "bacon", order: 30 },
    onion: { kind: "layer", layer: "onion", order: 40 },
    tomato: { kind: "layer", layer: "tomato", order: 50 },
    lettuce: { kind: "layer", layer: "lettuce", order: 60 },
    mayo: { kind: "layer", layer: "mayo", order: 70 },
  },
};

/** Thumbnail for an option in the controls, from the layer it draws. */
export function builderThumb(optionId: string): string | null {
  const rule = builderStackSpec.visuals[optionId];
  if (!rule) return null;
  return rule.kind === "bun" ? `/images/layers/thumb-${rule.style.top}.webp` : `/images/layers/thumb-${rule.layer}.webp`;
}
