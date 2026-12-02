/** Integer amount in the smallest currency unit (cents). Never a float. */
export type Money = number;

export type OptionChoice = {
  id: string;
  name: string;
  /** Added to the product base price when chosen. Negative is allowed (e.g. "no cheese"). */
  priceDelta: Money;
  default?: boolean;
  available?: boolean;
  /** Which layer of the burger diagram this choice adds, if any. */
  layer?: BurgerLayer;
  /** Which base layer this choice removes (for "no onion" style options). */
  removeLayer?: BurgerLayer;
  /** Number of patties this choice sets in the diagram. */
  patties?: 1 | 2 | 3;
};

export type OptionGroup = {
  id: string;
  name: string;
  type: "single" | "multiple";
  required: boolean;
  min?: number;
  max?: number;
  options: OptionChoice[];
};

export type BurgerLayer =
  | "patty"
  | "cheese"
  | "bacon"
  | "lettuce"
  | "tomato"
  | "onion"
  | "pickle"
  | "jalapeno"
  | "egg"
  | "sauce";

export type CategoryId = "signature" | "classic" | "sides" | "drinks" | "combos";

export type Product = {
  id: string;
  slug: string;
  name: string;
  /** One appetizing line for cards and the showcase. */
  tagline: string;
  description: string;
  category: CategoryId;
  basePrice: Money;
  image: ProductImage;
  /** Accent color used by the showcase when this product is selected. */
  accent?: string;
  optionGroups: OptionGroup[];
  /** Base layers of the burger diagram before any option is applied. */
  layers?: BurgerLayer[];
  tags?: ("new" | "bestseller" | "spicy" | "vegetarian")[];
  available: boolean;
  featured?: boolean;
};

export type ProductImage = {
  src: string;
  alt: string;
  width: number;
  height: number;
  /** Where the subject sits, as CSS object-position, so crops keep it in view. */
  position?: string;
  /** Photographer credit for demo imagery. */
  credit?: { name: string; url: string; license: string };
};

export type Category = {
  id: CategoryId;
  name: string;
  description: string;
};

export type SelectedOption = { groupId: string; optionId: string };

export type CartLine = {
  /** Deterministic hash of product, options and note, so equal choices merge. */
  key: string;
  productId: string;
  options: SelectedOption[];
  note?: string;
  quantity: number;
};

export type Fulfilment = "pickup" | "delivery";

export type CustomerDetails = {
  name: string;
  phone: string;
  fulfilment: Fulfilment;
  address?: string;
  note?: string;
};

export type Totals = {
  items: Money;
  delivery: Money;
  total: Money;
};
