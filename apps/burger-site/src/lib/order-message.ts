import { formatMoneyPlain, type MoneyConfig } from "./money";
import { cartTotals, describeSelection, lineTotal, unitPrice, validateSelection, type PricingRules } from "./pricing";
import type { CartLine, CustomerDetails, Product, Totals } from "./types";

export type OrderInput = {
  lines: CartLine[];
  customer: CustomerDetails;
  catalog: ReadonlyMap<string, Product>;
  rules: PricingRules;
  money: MoneyConfig;
  restaurantName: string;
  /** Short reference shown to both sides. Pass a fixed one in tests. */
  reference: string;
  /** Local time string, e.g. "Tue 2 Dec, 19:42". Pass a fixed one in tests. */
  placedAt: string;
};

export type OrderResult =
  | { ok: true; message: string; totals: Totals }
  | { ok: false; problems: string[] };

/** Short, human-readable order reference: two letters and four digits, e.g. "EB-4821". */
export function makeReference(prefix: string, random: () => number = Math.random): string {
  const digits = String(Math.floor(random() * 10000)).padStart(4, "0");
  return `${prefix.slice(0, 2).toUpperCase()}-${digits}`;
}

export function validateCustomer(c: CustomerDetails): string[] {
  const problems: string[] = [];
  if (c.name.trim().length < 2) problems.push("Add your name so the counter knows who the order is for.");
  const digits = c.phone.replace(/[^\d+]/g, "");
  if (digits.replace(/\D/g, "").length < 7) problems.push("Add a phone number we can reach you on.");
  if (c.fulfilment === "delivery" && (!c.address || c.address.trim().length < 6)) {
    problems.push("Add a delivery address, including the building or floor.");
  }
  return problems;
}

/**
 * Build the WhatsApp order message from a validated cart. Every number is
 * recomputed here from the catalog; nothing is trusted from the UI.
 */
export function buildOrderMessage(input: OrderInput): OrderResult {
  const problems = validateCustomer(input.customer);
  if (input.lines.length === 0) problems.push("Your order is empty.");
  for (const line of input.lines) {
    const product = input.catalog.get(line.productId);
    if (!product) {
      problems.push(`An item is no longer on the menu and was removed (${line.productId}).`);
      continue;
    }
    for (const err of validateSelection(product, line.options)) {
      problems.push(`${product.name}: invalid option (${err.code}).`);
    }
  }
  if (problems.length) return { ok: false, problems };

  const needsDelivery = input.customer.fulfilment === "delivery";
  const totals = cartTotals(input.lines, input.catalog, input.rules, needsDelivery);
  const fmt = (n: number) => formatMoneyPlain(n, input.money);

  const out: string[] = [];
  out.push(`New order for ${input.restaurantName}`);
  out.push(`Ref ${input.reference} - ${input.placedAt}`);
  out.push("");
  for (const line of input.lines) {
    const product = input.catalog.get(line.productId)!;
    const extras = describeSelection(product, line.options);
    const unit = unitPrice(product, line.options);
    out.push(`${line.quantity} x ${product.name} - ${fmt(lineTotal(product, line))}`);
    if (extras.length) out.push(`   ${extras.join(", ")}`);
    if (line.quantity > 1) out.push(`   (${fmt(unit)} each)`);
    if (line.note) out.push(`   Note: ${line.note}`);
  }
  out.push("");
  out.push(`Items: ${fmt(totals.items)}`);
  if (needsDelivery) out.push(`Delivery: ${totals.delivery === 0 ? "free" : fmt(totals.delivery)}`);
  out.push(`Total: ${fmt(totals.total)}`);
  out.push("");
  out.push(needsDelivery ? "Delivery" : "Pickup at the counter");
  out.push(`Name: ${input.customer.name.trim()}`);
  out.push(`Phone: ${input.customer.phone.trim()}`);
  if (needsDelivery && input.customer.address) out.push(`Address: ${input.customer.address.trim()}`);
  if (input.customer.note?.trim()) out.push(`Note: ${input.customer.note.trim()}`);

  return { ok: true, message: out.join("\n"), totals };
}
