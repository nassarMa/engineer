import type { CartLine, Product, SelectedOption } from "./types";
import { NOTE_MAX, QUANTITY_MAX, QUANTITY_MIN, validateSelection, type ValidationError } from "./pricing";

/** Stable key: same product, same options (order-independent), same note -> same line. */
export function lineKey(productId: string, options: SelectedOption[], note?: string): string {
  const opts = [...options]
    .map((o) => `${o.groupId}=${o.optionId}${o.quantity !== undefined ? `*${o.quantity}` : ""}`)
    .sort()
    .join("&");
  const n = (note ?? "").trim();
  return `${productId}|${opts}|${n}`;
}

export type CartState = { lines: CartLine[] };

export type CartAction =
  | { type: "add"; product: Product; options: SelectedOption[]; quantity: number; note?: string }
  | { type: "setQuantity"; key: string; quantity: number }
  | { type: "remove"; key: string }
  | { type: "clear" }
  | { type: "replace"; lines: CartLine[] };

export type AddResult = { ok: true; key: string } | { ok: false; errors: ValidationError[] };

export function validateAdd(
  product: Product,
  options: SelectedOption[],
  quantity: number,
  note?: string,
): ValidationError[] {
  const errors = validateSelection(product, options);
  if (!Number.isInteger(quantity) || quantity < QUANTITY_MIN || quantity > QUANTITY_MAX) {
    errors.push({ code: "quantity", min: QUANTITY_MIN, max: QUANTITY_MAX });
  }
  if (note && note.length > NOTE_MAX) errors.push({ code: "note-too-long", max: NOTE_MAX });
  return errors;
}

export function clampQuantity(q: number): number {
  return Math.min(QUANTITY_MAX, Math.max(QUANTITY_MIN, Math.round(q)));
}

export function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case "add": {
      const note = action.note?.trim() || undefined;
      const key = lineKey(action.product.id, action.options, note);
      const existing = state.lines.find((l) => l.key === key);
      if (existing) {
        return {
          lines: state.lines.map((l) =>
            l.key === key ? { ...l, quantity: clampQuantity(l.quantity + action.quantity) } : l,
          ),
        };
      }
      return {
        lines: [
          ...state.lines,
          { key, productId: action.product.id, options: action.options, note, quantity: clampQuantity(action.quantity) },
        ],
      };
    }
    case "setQuantity": {
      if (action.quantity < QUANTITY_MIN) return { lines: state.lines.filter((l) => l.key !== action.key) };
      return {
        lines: state.lines.map((l) => (l.key === action.key ? { ...l, quantity: clampQuantity(action.quantity) } : l)),
      };
    }
    case "remove":
      return { lines: state.lines.filter((l) => l.key !== action.key) };
    case "clear":
      return { lines: [] };
    case "replace":
      return { lines: action.lines };
  }
}

export function cartCount(lines: CartLine[]): number {
  return lines.reduce((n, l) => n + l.quantity, 0);
}

/**
 * Drop lines whose product or options no longer exist or are unavailable.
 * Used when loading a persisted cart against the current catalog.
 */
export function pruneLines(lines: CartLine[], catalog: ReadonlyMap<string, Product>): { kept: CartLine[]; dropped: string[] } {
  const kept: CartLine[] = [];
  const dropped: string[] = [];
  for (const line of lines) {
    const product = catalog.get(line.productId);
    if (!product || validateSelection(product, line.options).length > 0) {
      dropped.push(product?.name ?? line.productId);
      continue;
    }
    kept.push({ ...line, quantity: clampQuantity(line.quantity) });
  }
  return { kept, dropped };
}
