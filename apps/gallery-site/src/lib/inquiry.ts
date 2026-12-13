import { formatMoneyPlain, sum, type MoneyConfig } from "./money";
import type { Buyer, Painting } from "./types";

export type BuyerErrors = Partial<Record<keyof Buyer, string>>;

export function validateBuyer(b: Buyer): BuyerErrors {
  const errors: BuyerErrors = {};
  if (b.name.trim().length < 2) errors.name = "Please tell us your name.";
  const digits = b.phone.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) errors.phone = "A phone number we can reach you on.";
  if (b.city.trim().length < 2) errors.city = "City, so we can quote delivery.";
  if (b.note && b.note.length > 500) errors.note = "Keep the note under 500 characters.";
  return errors;
}

/**
 * The message that opens in WhatsApp. Plain text, one line per work, the
 * total, then the buyer. Written so the artist can answer it from a phone.
 */
export function inquiryMessage(works: Painting[], buyer: Buyer, money: MoneyConfig, studio: string): string {
  const lines: string[] = [];
  lines.push(`Hello ${studio}, I would like to acquire:`);
  lines.push("");
  for (const w of works) {
    const year = w.year ? `, ${w.year}` : "";
    lines.push(`- ${w.title}${year} (${w.size.w} x ${w.size.h} cm) - ${formatMoneyPlain(w.price, money)}`);
  }
  lines.push("");
  lines.push(`Total: ${formatMoneyPlain(sum(works.map((w) => w.price)), money)}`);
  lines.push("");
  lines.push(`Name: ${buyer.name.trim()}`);
  lines.push(`Phone: ${buyer.phone.trim()}`);
  lines.push(`City: ${buyer.city.trim()}`);
  if (buyer.note?.trim()) lines.push(`Note: ${buyer.note.trim()}`);
  return lines.join("\n");
}

/** Short message for the "Ask about this work" link on a work page. */
export function askMessage(work: Painting, studio: string): string {
  return `Hello ${studio}, I am interested in "${work.title}" (${work.size.w} x ${work.size.h} cm). Is it still available?`;
}
