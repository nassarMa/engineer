import type { Product } from "./catalog";
import type { Choice } from "./pricing";

export const MAX_QTY = 20;
export const STORAGE_KEY = "oleya.cart.v1";

export type CartLine = { key: string; productId: string; choices: Choice[]; quantity: number; text?: string };
export type Cart = { lines: CartLine[] };

export type AddError = "unknown-product" | "unavailable" | "bad-choice" | "missing-choice" | "bad-quantity" | "bad-text";

export function lineKey(productId: string, choices: Choice[], text?: string): string {
  const parts = [...choices].sort((a, b) => a.groupId.localeCompare(b.groupId)).map((c) => `${c.groupId}=${c.optionId}`);
  const name = text ? `|t=${encodeURIComponent(text)}` : "";
  return `${productId}|${parts.join("&")}${name}`;
}

/** A printed name: trimmed, inner spaces collapsed, no line breaks. */
export function cleanText(text: unknown): string {
  return typeof text === "string" ? text.replace(/\s+/g, " ").trim() : "";
}

/** Checks a line against the catalog. Returns null when it can be bought. */
export function validateLine(
  catalog: Record<string, Product>,
  productId: string,
  choices: Choice[],
  quantity: number,
  text?: string,
): AddError | null {
  const product = catalog[productId];
  if (!product) return "unknown-product";
  if (!product.available) return "unavailable";
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QTY) return "bad-quantity";
  if (!Array.isArray(choices)) return "bad-choice";
  const seen = new Set<string>();
  for (const c of choices) {
    // Lines come back from localStorage, so their shape is not guaranteed.
    if (!c || typeof c.groupId !== "string" || typeof c.optionId !== "string") return "bad-choice";
    const group = product.optionGroups.find((g) => g.id === c.groupId);
    if (!group || !group.options.some((o) => o.id === c.optionId) || seen.has(c.groupId)) return "bad-choice";
    seen.add(c.groupId);
  }
  if (product.optionGroups.some((g) => g.required && !seen.has(g.id))) return "missing-choice";
  const name = cleanText(text);
  if (product.personal ? !name || name !== text || [...name].length > product.personal.max : text !== undefined) {
    return "bad-text";
  }
  return null;
}

export type CartAction =
  | { type: "add"; productId: string; choices: Choice[]; quantity: number; text?: string }
  | { type: "setQty"; key: string; quantity: number }
  | { type: "remove"; key: string }
  | { type: "restore"; line: CartLine; index: number }
  | { type: "clear" }
  | { type: "load"; cart: Cart };

export function makeReducer(catalog: Record<string, Product>) {
  return function reducer(cart: Cart, action: CartAction): Cart {
    switch (action.type) {
      case "add": {
        if (validateLine(catalog, action.productId, action.choices, action.quantity, action.text)) return cart;
        const key = lineKey(action.productId, action.choices, action.text);
        const existing = cart.lines.find((l) => l.key === key);
        if (existing) {
          const quantity = Math.min(MAX_QTY, existing.quantity + action.quantity);
          return { lines: cart.lines.map((l) => (l.key === key ? { ...l, quantity } : l)) };
        }
        const line: CartLine = { key, productId: action.productId, choices: action.choices, quantity: action.quantity };
        if (action.text !== undefined) line.text = action.text;
        return { lines: [...cart.lines, line] };
      }
      case "setQty": {
        if (!Number.isFinite(action.quantity)) return cart;
        const quantity = Math.max(1, Math.min(MAX_QTY, Math.round(action.quantity)));
        return { lines: cart.lines.map((l) => (l.key === action.key ? { ...l, quantity } : l)) };
      }
      case "remove":
        return { lines: cart.lines.filter((l) => l.key !== action.key) };
      case "restore": {
        if (cart.lines.some((l) => l.key === action.line.key)) return cart;
        const lines = [...cart.lines];
        lines.splice(Math.min(action.index, lines.length), 0, action.line);
        return { lines };
      }
      case "clear":
        return { lines: [] };
      case "load":
        return sanitize(catalog, action.cart).cart;
    }
  };
}

/** Drops lines that no longer match the catalog (removed product, changed options). */
export function sanitize(catalog: Record<string, Product>, raw: unknown): { cart: Cart; dropped: number } {
  const input = raw as { lines?: unknown };
  if (!input || !Array.isArray(input.lines)) return { cart: { lines: [] }, dropped: 0 };
  const lines: CartLine[] = [];
  let dropped = 0;
  for (const l of input.lines as CartLine[]) {
    const ok =
      l && typeof l.productId === "string" && Array.isArray(l.choices) &&
      validateLine(catalog, l.productId, l.choices, l.quantity, l.text) === null;
    if (!ok) { dropped++; continue; }
    const key = lineKey(l.productId, l.choices, l.text);
    if (lines.some((x) => x.key === key)) { dropped++; continue; }
    const line: CartLine = { key, productId: l.productId, choices: l.choices, quantity: l.quantity };
    if (l.text !== undefined) line.text = l.text;
    lines.push(line);
  }
  return { cart: { lines }, dropped };
}
