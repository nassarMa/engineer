import { moneyConfig } from "@/data/restaurant";
import { formatMoney } from "@/lib/money";
import type { Money } from "@/lib/types";

export function Price({ amount, className = "" }: { amount: Money; className?: string }) {
  return <span className={`tabular ${className}`}>{formatMoney(amount, moneyConfig)}</span>;
}

export function price(amount: Money): string {
  return formatMoney(amount, moneyConfig);
}

/** "+ $2.00" or "- $2.50" for option deltas; empty for zero. */
export function delta(amount: Money): string {
  if (amount === 0) return "";
  const sign = amount > 0 ? "+" : "−";
  return `${sign} ${formatMoney(Math.abs(amount), moneyConfig)}`;
}
