/** Money is an integer number of agorot (1 ILS = 100 agorot). */
export type Money = number;

const formatters = new Map<string, Intl.NumberFormat>();

export function formatMoney(amount: Money, locale: "he" | "ar"): string {
  if (!Number.isInteger(amount)) throw new Error(`money must be an integer, got ${amount}`);
  const tag = locale === "he" ? "he-IL" : "ar-IL";
  let f = formatters.get(tag);
  if (!f) {
    f = new Intl.NumberFormat(tag, {
      style: "currency",
      currency: "ILS",
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
      numberingSystem: "latn",
    });
    formatters.set(tag, f);
  }
  return f.format(amount / 100);
}

export const ils = (shekels: number): Money => Math.round(shekels * 100);
