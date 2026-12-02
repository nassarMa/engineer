/**
 * DEMO MENU for the fictional restaurant "Ember". Replace this file to change
 * the menu; the UI reads everything from here. Prices are integer cents.
 *
 * Photography: demo images from Pexels (free license), credited per image.
 * They are placeholders for the real restaurant's own photography.
 */
import type { BurgerLayer, Category, OptionGroup, Product } from "@/lib/types";
import { builderProduct } from "./builder";

export const categories: Category[] = [
  { id: "signature", name: "Signature", description: "The ones people cross town for" },
  { id: "classic", name: "Classics", description: "Smashed thin, edges crisp, nothing fancy" },
  { id: "combos", name: "Combos", description: "A burger, fries and a drink, priced as a set" },
  { id: "sides", name: "Sides", description: "Fried in beef tallow, salted at the counter" },
  { id: "drinks", name: "Drinks", description: "Cold, in a glass, with real ice" },
];

const borba = { name: "Jonathan Borba", url: "https://www.pexels.com/@jonathanborba/", license: "Pexels" };
const cruz = { name: "Mony Cruz", url: "https://www.pexels.com/", license: "Pexels" };

const img = (file: string, alt: string, w: number, h: number, position = "50% 60%", credit = borba) => ({
  src: `/images/menu/${file}.jpg`,
  alt,
  width: w,
  height: h,
  position,
  credit,
});

/* Option groups shared by burgers. Deltas are cents. */

const pattyGroup: OptionGroup = {
  id: "patty",
  name: "Patties",
  type: "single",
  required: true,
  options: [
    { id: "single", name: "Single", priceDelta: 0, default: true, patties: 1 },
    { id: "double", name: "Double", priceDelta: 350, patties: 2 },
    { id: "triple", name: "Triple", priceDelta: 700, patties: 3 },
  ],
};

const bunGroup: OptionGroup = {
  id: "bun",
  name: "Bun",
  type: "single",
  required: true,
  options: [
    { id: "potato", name: "Potato roll", priceDelta: 0, default: true },
    { id: "brioche", name: "Sesame brioche", priceDelta: 50 },
    { id: "lettuce-wrap", name: "Lettuce wrap", priceDelta: 0 },
  ],
};

const extrasGroup: OptionGroup = {
  id: "extras",
  name: "Add",
  type: "multiple",
  required: false,
  max: 5,
  options: [
    { id: "extra-cheese", name: "Extra American cheese", priceDelta: 100, layer: "cheese" },
    { id: "bacon", name: "Smoked bacon", priceDelta: 200, layer: "bacon" },
    { id: "egg", name: "Fried egg", priceDelta: 150, layer: "egg" },
    { id: "jalapeno", name: "Pickled jalapeños", priceDelta: 75, layer: "jalapeno" },
    { id: "onion-jam", name: "Onion jam", priceDelta: 100, layer: "onion" },
  ],
};

const removeGroup = (layers: { id: string; name: string; layer: BurgerLayer }[]): OptionGroup => ({
  id: "remove",
  name: "Leave out",
  type: "multiple",
  required: false,
  options: layers.map((l) => ({ id: `no-${l.id}`, name: `No ${l.name}`, priceDelta: 0, removeLayer: l.layer })),
});

const removeAll = removeGroup([
  { id: "lettuce", name: "lettuce", layer: "lettuce" },
  { id: "tomato", name: "tomato", layer: "tomato" },
  { id: "onion", name: "onion", layer: "onion" },
  { id: "pickles", name: "pickles", layer: "pickle" },
  { id: "sauce", name: "sauce", layer: "sauce" },
]);

const removeSmash = removeGroup([
  { id: "onion", name: "onion", layer: "onion" },
  { id: "pickles", name: "pickles", layer: "pickle" },
  { id: "sauce", name: "sauce", layer: "sauce" },
]);

const drinkFlavour: OptionGroup = {
  id: "flavour",
  name: "Flavour",
  type: "single",
  required: true,
  options: [
    { id: "cola", name: "Cola", priceDelta: 0, default: true },
    { id: "lemon-lime", name: "Lemon lime", priceDelta: 0 },
    { id: "orange", name: "Orange", priceDelta: 0 },
    { id: "ginger-beer", name: "Ginger beer", priceDelta: 50 },
  ],
};

const drinkSize: OptionGroup = {
  id: "size",
  name: "Size",
  type: "single",
  required: true,
  options: [
    { id: "regular", name: "Regular", priceDelta: 0, default: true },
    { id: "large", name: "Large", priceDelta: 100 },
  ],
};

const friesSize: OptionGroup = {
  id: "size",
  name: "Size",
  type: "single",
  required: true,
  options: [
    { id: "regular", name: "Regular", priceDelta: 0, default: true },
    { id: "large", name: "Large", priceDelta: 150 },
  ],
};

const friesExtras: OptionGroup = {
  id: "extras",
  name: "Add",
  type: "multiple",
  required: false,
  options: [
    { id: "cheese-sauce", name: "Cheese sauce", priceDelta: 150 },
    { id: "ember-dust", name: "Ember chilli dust", priceDelta: 0 },
  ],
};

const comboBurger: OptionGroup = {
  id: "burger",
  name: "Burger",
  type: "single",
  required: true,
  options: [
    { id: "ember-smash", name: "The Ember Smash", priceDelta: 0, default: true },
    { id: "the-classic", name: "The Classic", priceDelta: -100 },
    { id: "smoke-stack", name: "Smoke Stack", priceDelta: 200 },
    { id: "crispy-bird", name: "Crispy Bird", priceDelta: 50 },
  ],
};

const comboDrink: OptionGroup = { ...drinkFlavour, id: "drink", name: "Drink" };

export const products: Product[] = [
  /* Build your own: the interactive configurator (src/data/builder.ts) */
  { ...builderProduct, builder: true },

  /* Signature */
  {
    id: "ember-smash",
    slug: "ember-smash",
    name: "The Ember Smash",
    tagline: "Two thin patties, crisp edges, ember sauce",
    description:
      "Two 90 g patties smashed hard on the flat top, American cheese melted into the lace, pickles, shaved onion and our smoky ember sauce on a toasted potato roll.",
    category: "signature",
    basePrice: 1150,
    image: img("ember-smash", "Cheeseburger with melted American cheese on a glossy bun, on a dark table", 2200, 1467, "50% 62%"),
    accent: "#F2541B",
    optionGroups: [
      { ...pattyGroup, options: pattyGroup.options.map((o) => ({ ...o, default: o.id === "double", priceDelta: o.id === "single" ? -250 : o.id === "double" ? 0 : 350 })) },
      bunGroup,
      extrasGroup,
      removeSmash,
    ],
    layers: ["sauce", "onion", "pickle", "cheese", "patty"],
    tags: ["bestseller"],
    available: true,
    featured: true,
  },
  {
    id: "smoke-stack",
    slug: "smoke-stack",
    name: "Smoke Stack",
    tagline: "Bacon, smoked cheddar, onion jam",
    description:
      "A single thick patty under a slab of smoked cheddar, three rashers of maple bacon and slow-cooked onion jam. Sweet, salty, a little charred.",
    category: "signature",
    basePrice: 1350,
    image: img("smoke-stack", "Bacon cheeseburger with cheese melting over the patty, on a dark table", 2200, 1467, "50% 60%"),
    accent: "#B8321B",
    optionGroups: [pattyGroup, bunGroup, extrasGroup, removeSmash],
    layers: ["onion", "bacon", "cheese", "patty"],
    available: true,
    featured: true,
  },
  {
    id: "double-trouble",
    slug: "double-trouble",
    name: "Double Trouble",
    tagline: "Double patty, bacon, jalapeño, chipotle mayo",
    description:
      "Two patties, two cheeses, crisp bacon and pickled jalapeños under a drift of chipotle mayo. The one that needs both hands and a plan.",
    category: "signature",
    basePrice: 1500,
    image: img("double-trouble", "Double cheeseburger with bacon and sauce dripping down the side, fries behind", 2400, 1600, "42% 60%"),
    accent: "#E9B531",
    optionGroups: [
      { ...pattyGroup, options: pattyGroup.options.map((o) => ({ ...o, default: o.id === "double", priceDelta: o.id === "single" ? -300 : o.id === "double" ? 0 : 400 })) },
      bunGroup,
      extrasGroup,
      removeAll,
    ],
    layers: ["sauce", "jalapeno", "bacon", "cheese", "patty"],
    tags: ["spicy"],
    available: true,
    featured: true,
  },
  {
    id: "garden-smash",
    slug: "garden-smash",
    name: "Garden Smash",
    tagline: "Lettuce, tomato, red onion, bacon, cheddar",
    description:
      "The full stack: a smashed patty with sharp cheddar, bacon, ripe tomato, red onion and crunchy lettuce. Everything in its place, nothing sliding out.",
    category: "signature",
    basePrice: 1250,
    image: img("garden-smash", "Burger stacked with lettuce, tomato, red onion, bacon and cheese, on a dark table", 2200, 1466, "50% 58%"),
    accent: "#3F7D4E",
    optionGroups: [pattyGroup, bunGroup, extrasGroup, removeAll],
    layers: ["lettuce", "tomato", "onion", "bacon", "cheese", "patty"],
    available: true,
    featured: true,
  },
  {
    id: "crispy-bird",
    slug: "crispy-bird",
    name: "Crispy Bird",
    tagline: "Buttermilk fried chicken, slaw, hot honey",
    description:
      "A buttermilk-brined thigh fried until it shatters, with tangy slaw, pickles and hot honey on a brioche bun.",
    category: "signature",
    basePrice: 1200,
    image: img("crispy-bird", "Crispy chicken burger with lettuce, tomato and bacon, on a dark table", 2200, 1467, "50% 55%"),
    accent: "#D98E2B",
    optionGroups: [
      { ...bunGroup, options: bunGroup.options.map((o) => ({ ...o, default: o.id === "brioche", priceDelta: 0 })) },
      { ...extrasGroup, options: extrasGroup.options.filter((o) => o.id !== "onion-jam") },
      removeGroup([
        { id: "slaw", name: "slaw", layer: "lettuce" },
        { id: "pickles", name: "pickles", layer: "pickle" },
        { id: "hot-honey", name: "hot honey", layer: "sauce" },
      ]),
    ],
    layers: ["sauce", "lettuce", "pickle", "patty"],
    available: true,
    featured: true,
  },

  /* Classics */
  {
    id: "the-classic",
    slug: "the-classic",
    name: "The Classic",
    tagline: "Single patty, cheese, lettuce, tomato, onion",
    description: "One patty, American cheese, lettuce, tomato, onion and house sauce. The burger you picture when someone says burger.",
    category: "classic",
    basePrice: 950,
    image: img("the-classic", "Classic cheeseburger with lettuce, tomato and onion on a sesame bun", 2000, 1333, "50% 60%"),
    accent: "#F2541B",
    optionGroups: [pattyGroup, bunGroup, extrasGroup, removeAll],
    layers: ["sauce", "lettuce", "tomato", "onion", "cheese", "patty"],
    available: true,
  },
  {
    id: "plain-smash",
    slug: "plain-smash",
    name: "Plain Smash",
    tagline: "Patty, cheese, onion, sauce. That is all.",
    description: "A smashed patty, American cheese, griddled onion and sauce on a potato roll. For purists and for kids.",
    category: "classic",
    basePrice: 850,
    image: img("plain-smash", "Simple cheeseburger on a dark table", 2000, 3000, "50% 50%"),
    optionGroups: [pattyGroup, bunGroup, extrasGroup, removeSmash],
    layers: ["sauce", "onion", "cheese", "patty"],
    available: true,
  },
  {
    id: "onion-mayo",
    slug: "onion-mayo",
    name: "Onion and Mayo",
    tagline: "Caramelized onion, bacon, garlic mayo, lettuce",
    description: "Sweet caramelized onions, bacon and a heavy spoon of garlic mayo over a patty and crisp lettuce. Messy on purpose.",
    category: "classic",
    basePrice: 1100,
    image: img("onion-mayo", "Burger with caramelized onions, bacon and mayo on a seeded bun", 2000, 1333, "50% 60%"),
    optionGroups: [pattyGroup, bunGroup, extrasGroup, removeAll],
    layers: ["sauce", "onion", "bacon", "cheese", "lettuce", "patty"],
    available: true,
  },
  {
    id: "bacon-jam",
    slug: "bacon-jam",
    name: "Bacon Jam Burger",
    tagline: "Bacon jam, American cheese, aioli",
    description: "A thick patty with bacon jam cooked down with brown sugar and coffee, American cheese and aioli on a seeded roll.",
    category: "classic",
    basePrice: 1200,
    image: img("bacon-jam", "Burger with bacon, caramelized onions and sauce on a seeded bun", 2000, 1333, "50% 60%"),
    optionGroups: [pattyGroup, bunGroup, extrasGroup, removeSmash],
    layers: ["sauce", "onion", "bacon", "cheese", "patty"],
    available: true,
  },
  {
    id: "tall-boy",
    slug: "tall-boy",
    name: "Tall Boy",
    tagline: "Double patty, crispy onions, barbecue glaze",
    description: "Two patties, crispy fried onions, cheddar and a barbecue glaze. Tall enough to need the skewer.",
    category: "classic",
    basePrice: 1400,
    image: img("tall-boy", "Tall double cheeseburger with crispy onions on a dark table", 2000, 1333, "50% 58%"),
    optionGroups: [
      { ...pattyGroup, options: pattyGroup.options.map((o) => ({ ...o, default: o.id === "double", priceDelta: o.id === "single" ? -300 : o.id === "double" ? 0 : 400 })) },
      bunGroup,
      extrasGroup,
      removeSmash,
    ],
    layers: ["sauce", "onion", "cheese", "patty"],
    available: true,
  },

  /* Combos */
  {
    id: "ember-combo",
    slug: "ember-combo",
    name: "Ember Combo",
    tagline: "A burger, fries and a drink",
    description: "Pick a burger, add regular fries and a regular drink. Priced as a set so the fries are nearly free.",
    category: "combos",
    basePrice: 1600,
    image: img("ember-combo", "Cheeseburger with fries and a cola on a dark table", 2200, 1467, "50% 60%"),
    optionGroups: [comboBurger, comboDrink],
    available: true,
  },
  {
    id: "double-combo",
    slug: "double-combo",
    name: "Double Trouble Combo",
    tagline: "Double Trouble, fries and a drink",
    description: "The Double Trouble with regular fries and a regular drink.",
    category: "combos",
    basePrice: 1950,
    image: img("double-combo", "Double cheeseburger with bacon, fries and a drink on a dark table", 2200, 1467, "50% 60%"),
    optionGroups: [comboDrink, { ...extrasGroup, options: extrasGroup.options.filter((o) => o.id === "jalapeno" || o.id === "egg") }],
    available: true,
  },
  {
    id: "loaded-plate",
    slug: "loaded-plate",
    name: "The Plate",
    tagline: "Garden Smash, fries, chicken bites and a drink",
    description: "For a real appetite: the Garden Smash, fries, four chicken bites with ember ketchup, and a drink.",
    category: "combos",
    basePrice: 2200,
    image: img("loaded-plate", "Burger with lettuce and tomato, fries and a drink on a dark table", 2200, 1467, "50% 60%"),
    optionGroups: [comboDrink],
    available: true,
  },

  /* Sides */
  {
    id: "fries",
    slug: "fries",
    name: "Tallow Fries",
    tagline: "Twice cooked, salted at the counter",
    description: "Skin-on fries cooked twice in beef tallow and salted the moment they leave the fryer. Ember ketchup on the side.",
    category: "sides",
    basePrice: 400,
    image: img("fries", "Golden french fries with ketchup on a black background", 1600, 1600, "50% 50%", cruz),
    optionGroups: [friesSize, friesExtras],
    available: true,
  },
  {
    id: "chicken-bites",
    slug: "chicken-bites",
    name: "Chicken Bites",
    tagline: "Six pieces, ember ketchup",
    description: "Six buttermilk chicken bites in the same crust as the Crispy Bird, with ember ketchup for dipping.",
    category: "sides",
    basePrice: 650,
    image: img("chicken-bites", "Crispy chicken bites and fries with a pot of ketchup", 1200, 1266, "40% 40%"),
    optionGroups: [
      {
        id: "dip",
        name: "Dip",
        type: "single",
        required: true,
        options: [
          { id: "ember-ketchup", name: "Ember ketchup", priceDelta: 0, default: true },
          { id: "garlic-mayo", name: "Garlic mayo", priceDelta: 0 },
          { id: "hot-honey", name: "Hot honey", priceDelta: 50 },
        ],
      },
    ],
    available: true,
  },

  /* Drinks */
  {
    id: "fountain-drink",
    slug: "fountain-drink",
    name: "Fountain Drink",
    tagline: "Cola, lemon lime, orange or ginger beer",
    description: "Poured over real ice in a tall glass. Refills are on the house if you are eating in.",
    category: "drinks",
    basePrice: 300,
    image: img("fountain-drink", "Tall glass of cola with ice on a dark table", 748, 1144, "50% 40%"),
    optionGroups: [drinkFlavour, drinkSize],
    available: true,
  },
];

export const catalog: ReadonlyMap<string, Product> = new Map(products.map((p) => [p.id, p]));

export const featuredProducts = products.filter((p) => p.featured && p.available);

export function productsIn(category: Category["id"]): Product[] {
  return products.filter((p) => p.category === category);
}

export function productBySlug(slug: string): Product | undefined {
  return products.find((p) => p.slug === slug);
}
