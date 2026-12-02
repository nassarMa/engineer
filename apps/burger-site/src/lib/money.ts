import type { Money } from "./types";

export type MoneyConfig = { currency: string; locale: string; minorUnits?: number };

/** Format an integer minor-unit amount for display. The only place a division happens. */
export function formatMoney(amount: Money, config: MoneyConfig): string {
  const factor = 10 ** (config.minorUnits ?? 2);
  return new Intl.NumberFormat(config.locale, {
    style: "currency",
    currency: config.currency,
    minimumFractionDigits: config.minorUnits ?? 2,
    maximumFractionDigits: config.minorUnits ?? 2,
  }).format(amount / factor);
}

/** Plain-text variant for the order message, e.g. "12.50 USD" -> "$12.50" without non-breaking spaces. */
export function formatMoneyPlain(amount: Money, config: MoneyConfig): string {
  return formatMoney(amount, config).replace(/ /g, " ");
}

export function assertMoney(value: unknown, label: string): asserts value is Money {
  if (typeof value !== "number" || !Number.isInteger(value)) {
    throw new Error(`${label} must be an integer amount in minor units, got ${String(value)}`);
  }
}
