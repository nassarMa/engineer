import type { Product } from "./catalog";
import type { Cart } from "./cart";
import { validateLine } from "./cart";
import { t, type Locale } from "./i18n";
import { formatMoney, type Money } from "./money";
import { lineUnitPrice } from "./pricing";

export type Delivery = "ship" | "pickup";
export type Customer = { name: string; phone: string; city: string; delivery: Delivery; note: string };
export type OrderError = "errorEmpty" | "errorName" | "errorPhone" | "errorCity";

export const NOTE_MAX = 300;

export function cartItemsTotal(cart: Cart, catalog: Record<string, Product>): Money {
  return cart.lines.reduce((sum, l) => sum + lineUnitPrice(catalog[l.productId], l.choices) * l.quantity, 0);
}

export function cartCount(cart: Cart): number {
  return cart.lines.reduce((n, l) => n + l.quantity, 0);
}

export function validPhone(phone: string): boolean {
  const digits = phone.replace(/[\s\-()]/g, "");
  return /^\+?\d{9,15}$/.test(digits);
}

export function validateOrder(cart: Cart, catalog: Record<string, Product>, c: Customer): OrderError[] {
  const errors: OrderError[] = [];
  const linesOk = cart.lines.every((l) => validateLine(catalog, l.productId, l.choices, l.quantity, l.text) === null);
  if (cart.lines.length === 0 || !linesOk) errors.push("errorEmpty");
  if (c.name.trim().length < 2 || c.name.length > 80) errors.push("errorName");
  if (!validPhone(c.phone)) errors.push("errorPhone");
  if (c.delivery === "ship" && c.city.trim().length < 2) errors.push("errorCity");
  return errors;
}

/** Short reference both sides can quote, e.g. OL-4K7Q. */
export function makeRef(now: number, random: number): string {
  const time = Math.floor(now / 1000).toString(36).toUpperCase().slice(-3);
  const rand = Math.floor(random * 36 * 36).toString(36).toUpperCase().padStart(2, "0");
  return `OL-${time}${rand}`;
}

function choiceText(product: Product, choices: Cart["lines"][number]["choices"], locale: Locale): string {
  return choices
    .map((c) => {
      const g = product.optionGroups.find((x) => x.id === c.groupId)!;
      const o = g.options.find((x) => x.id === c.optionId)!;
      return `${g.name[locale]}: ${o.name[locale]}`;
    })
    .join(locale === "ar" ? "، " : ", ");
}

/**
 * The order as a WhatsApp message. Every number is recomputed from the catalog
 * here; nothing the browser stored is trusted.
 */
export function buildOrderMessage(
  cart: Cart, catalog: Record<string, Product>, c: Customer, locale: Locale, ref: string,
): string {
  const money = (m: Money) => formatMoney(m, locale);
  const greeting = locale === "he" ? "שלום Oleya, הזמנה חדשה מהאתר" : "مرحبا Oleya، طلب جديد من الموقع";
  const lines = cart.lines.map((l) => {
    const p = catalog[l.productId];
    const unit = lineUnitPrice(p, l.choices);
    const details = [choiceText(p, l.choices, locale), ...(l.text ? [`${t("printedName", locale)}: ${l.text}`] : [])];
    return `- ${l.quantity} × ${p.name[locale]} (${details.join(locale === "ar" ? "، " : ", ")}) ${money(unit * l.quantity)}`;
  });
  const delivery = c.delivery === "ship" ? t("deliveryShip", locale) : t("deliveryPickup", locale);
  const out = [
    greeting,
    `${t("orderRef", locale)}: ${ref}`,
    "",
    ...lines,
    "",
    `${t("total", locale)}: ${money(cartItemsTotal(cart, catalog))}`,
    t("shippingNote", locale),
    "",
    `${t("name", locale)}: ${c.name.trim()}`,
    `${t("phone", locale)}: ${c.phone.trim()}`,
    `${t("delivery", locale)}: ${delivery}`,
  ];
  if (c.delivery === "ship") out.push(`${t("city", locale)}: ${c.city.trim()}`);
  const note = c.note.trim().slice(0, NOTE_MAX);
  if (note) out.push(`${t("note", locale).replace(/ \(.*\)$/, "")}: ${note}`);
  return out.join("\n");
}

/** wa.me link, or null when the shop number is missing or malformed. */
export function whatsappLink(number: string | undefined, message: string): string | null {
  const digits = (number ?? "").replace(/\D/g, "");
  // International format only: a local number such as 050... makes a dead link.
  if (!/^[1-9]\d{9,14}$/.test(digits)) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
