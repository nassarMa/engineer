import type { Product } from "./catalog";
import type { Money } from "./money";

export type Choice = { groupId: string; optionId: string };

export function lineUnitPrice(product: Product, choices: Choice[]): Money {
  return choices.reduce((sum, choice) => {
    const group = product.optionGroups.find((g) => g.id === choice.groupId);
    const option = group?.options.find((o) => o.id === choice.optionId);
    if (!group || !option) throw new Error(`unknown option ${choice.groupId}/${choice.optionId}`);
    return sum + option.priceDelta;
  }, product.basePrice);
}

/** Lowest price a product can be bought at, for "from" labels. */
export function fromPrice(product: Product): Money {
  return product.optionGroups.reduce(
    (sum, g) => sum + Math.min(...g.options.map((o) => o.priceDelta)),
    product.basePrice,
  );
}

export function hasPriceRange(product: Product): boolean {
  return product.optionGroups.some((g) => new Set(g.options.map((o) => o.priceDelta)).size > 1);
}
