import { isColorId, type ColorId } from "./media";

// A choice made on the home page (a colour dot on a card, a name in the name
// studio) carries over to the product page through sessionStorage, once.

export type Handoff = { slug: string; color?: ColorId; text?: string };

const KEY = "oleya:handoff";

export function parseHandoff(raw: string | null, slug: string): Handoff | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<Handoff>;
    if (!v || v.slug !== slug) return null;
    const out: Handoff = { slug };
    if (isColorId(v.color)) out.color = v.color;
    if (typeof v.text === "string" && v.text.trim()) out.text = v.text.slice(0, 40);
    return out;
  } catch {
    return null;
  }
}

export function saveHandoff(h: Handoff): void {
  try { sessionStorage.setItem(KEY, JSON.stringify(h)); } catch { /* private mode: the product page just starts fresh */ }
}

/** Reads the hand-off for this product and clears it, so it applies once. */
export function takeHandoff(slug: string): Handoff | null {
  try {
    const h = parseHandoff(sessionStorage.getItem(KEY), slug);
    sessionStorage.removeItem(KEY);
    return h;
  } catch {
    return null;
  }
}

/** Arabic letters decide which keychain the name studio offers. */
export function isArabicText(text: string): boolean {
  return /[؀-ۿݐ-ݿࢠ-ࣿ]/.test(text);
}
