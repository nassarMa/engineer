import type { CartLine, Money, OptionChoice, OptionGroup, Product, SelectedOption, Totals } from "./types";

export type PricingRules = {
  deliveryFee: Money;
  /** Items subtotal at or above which delivery is free. Omit for never. */
  freeDeliveryOver?: Money;
};

export type ValidationError =
  | { code: "unknown-product"; productId: string }
  | { code: "unavailable-product"; productId: string }
  | { code: "unknown-group"; groupId: string }
  | { code: "unknown-option"; groupId: string; optionId: string }
  | { code: "unavailable-option"; groupId: string; optionId: string }
  | { code: "missing-required"; groupId: string; groupName: string }
  | { code: "too-few"; groupId: string; groupName: string; min: number }
  | { code: "too-many"; groupId: string; groupName: string; max: number }
  | { code: "single-choice"; groupId: string; groupName: string }
  | { code: "count-range"; groupId: string; groupName: string; optionId: string; min: number; max: number }
  | { code: "quantity"; min: number; max: number }
  | { code: "note-too-long"; max: number };

export const QUANTITY_MIN = 1;
export const QUANTITY_MAX = 20;
export const NOTE_MAX = 140;

export function findOption(group: OptionGroup, optionId: string): OptionChoice | undefined {
  return group.options.find((o) => o.id === optionId);
}

/** Validate a selection against the product's option groups. Returns [] when valid. */
export function validateSelection(product: Product, options: SelectedOption[]): ValidationError[] {
  const errors: ValidationError[] = [];
  if (!product.available) errors.push({ code: "unavailable-product", productId: product.id });

  const byGroup = new Map<string, string[]>();
  for (const choice of options) {
    const group = product.optionGroups.find((g) => g.id === choice.groupId);
    if (!group) {
      errors.push({ code: "unknown-group", groupId: choice.groupId });
      continue;
    }
    const option = findOption(group, choice.optionId);
    if (!option) {
      errors.push({ code: "unknown-option", groupId: group.id, optionId: choice.optionId });
      continue;
    }
    if (option.available === false) {
      errors.push({ code: "unavailable-option", groupId: group.id, optionId: option.id });
    }
    byGroup.set(group.id, [...(byGroup.get(group.id) ?? []), option.id]);
  }

  for (const group of product.optionGroups) {
    const chosen = byGroup.get(group.id) ?? [];
    if (group.type === "count") {
      for (const choice of options.filter((o) => o.groupId === group.id)) {
        const option = findOption(group, choice.optionId);
        if (!option) continue;
        const q = choice.quantity ?? 1;
        const min = option.min ?? group.min ?? 0;
        const max = option.max ?? group.max ?? 1;
        if (!Number.isInteger(q) || q < min || q > max) {
          errors.push({ code: "count-range", groupId: group.id, groupName: group.name, optionId: option.id, min, max });
        }
      }
      continue;
    }
    if (group.type === "single") {
      if (chosen.length > 1) errors.push({ code: "single-choice", groupId: group.id, groupName: group.name });
      if (group.required && chosen.length === 0) {
        errors.push({ code: "missing-required", groupId: group.id, groupName: group.name });
      }
    } else {
      const min = group.required ? Math.max(1, group.min ?? 1) : (group.min ?? 0);
      if (chosen.length < min) errors.push({ code: "too-few", groupId: group.id, groupName: group.name, min });
      if (group.max !== undefined && chosen.length > group.max) {
        errors.push({ code: "too-many", groupId: group.id, groupName: group.name, max: group.max });
      }
    }
  }
  return errors;
}

/** Price of one unit with the given options. Throws on unknown options; validate first. */
export function unitPrice(product: Product, options: SelectedOption[]): Money {
  return options.reduce((sum, choice) => {
    const group = product.optionGroups.find((g) => g.id === choice.groupId);
    const option = group ? findOption(group, choice.optionId) : undefined;
    if (!group || !option) throw new Error(`Unknown option ${choice.groupId}/${choice.optionId} on ${product.id}`);
    if (group.type === "count") {
      const charged = Math.max(0, (choice.quantity ?? 1) - (option.included ?? 0));
      return sum + charged * option.priceDelta;
    }
    return sum + option.priceDelta;
  }, product.basePrice);
}

export function lineTotal(product: Product, line: CartLine): Money {
  return unitPrice(product, line.options) * line.quantity;
}

export function deliveryFee(itemsSubtotal: Money, rules: PricingRules, needsDelivery: boolean): Money {
  if (!needsDelivery) return 0;
  if (rules.freeDeliveryOver !== undefined && itemsSubtotal >= rules.freeDeliveryOver) return 0;
  return rules.deliveryFee;
}

export function cartTotals(
  lines: CartLine[],
  catalog: ReadonlyMap<string, Product>,
  rules: PricingRules,
  needsDelivery: boolean,
): Totals {
  const items = lines.reduce((sum, line) => {
    const product = catalog.get(line.productId);
    if (!product) throw new Error(`Unknown product ${line.productId}`);
    return sum + lineTotal(product, line);
  }, 0);
  const delivery = deliveryFee(items, rules, needsDelivery);
  return { items, delivery, total: items + delivery };
}

/** Default options for a product: the `default` choice of each required single group. */
export function defaultSelection(product: Product): SelectedOption[] {
  const selection: SelectedOption[] = [];
  for (const group of product.optionGroups) {
    const defaults = group.options.filter((o) => o.default && o.available !== false);
    if (group.type === "count") {
      for (const o of group.options) {
        if (o.available === false) continue;
        const included = o.included ?? 0;
        const min = o.min ?? group.min ?? 0;
        selection.push({ groupId: group.id, optionId: o.id, quantity: Math.max(min, included) });
      }
      continue;
    }
    if (group.type === "single") {
      const pick = defaults[0] ?? (group.required ? group.options.find((o) => o.available !== false) : undefined);
      if (pick) selection.push({ groupId: group.id, optionId: pick.id });
    } else {
      for (const d of defaults) selection.push({ groupId: group.id, optionId: d.id });
    }
  }
  return selection;
}

/** Human-readable list of chosen options, excluding defaults that cost nothing (e.g. "Single"). */
export function describeSelection(product: Product, options: SelectedOption[]): string[] {
  const words: string[] = [];
  for (const group of product.optionGroups) {
    const chosen = options.filter((o) => o.groupId === group.id);
    for (const choice of chosen) {
      const option = findOption(group, choice.optionId);
      if (!option) continue;
      if (group.type === "count") {
        const q = choice.quantity ?? 1;
        const included = option.included ?? 0;
        if (q === included) continue;
        if (option.countNames?.[q]) words.push(option.countNames[q]);
        else if (q === 0) words.push(`No ${option.name.toLowerCase()}`);
        else if (included > 0) words.push(`Extra ${option.name.toLowerCase()}${q - included > 1 ? ` x${q - included}` : ""}`);
        else words.push(`${option.name}${q > 1 ? ` x${q}` : ""}`);
        continue;
      }
      if (group.type === "single" && option.default && option.priceDelta === 0) continue;
      words.push(option.name);
    }
  }
  return words;
}
