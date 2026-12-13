import type { Money } from "./types";

export type MoneyConfig = { currency: string; locale: string };

/** Format an integer minor-unit amount for display. Whole amounts show no decimals. */
export function formatMoney(amount: Money, config: MoneyConfig): string {
  const whole = amount % 100 === 0;
  return new Intl.NumberFormat(config.locale, {
    style: "currency",
    currency: config.currency,
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount / 100);
}

/** Plain-text variant for the message: no narrow no-break spaces. */
export function formatMoneyPlain(amount: Money, config: MoneyConfig): string {
  return formatMoney(amount, config).replace(/[  ]/g, " ");
}

export function sum(amounts: Money[]): Money {
  return amounts.reduce((a, b) => a + b, 0);
}
