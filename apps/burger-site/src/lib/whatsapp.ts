/** Digits only, no plus sign: what wa.me expects. */
export function normalizeWhatsappNumber(raw: string): string {
  return raw.replace(/\D/g, "");
}

export function isValidWhatsappNumber(raw: string): boolean {
  const digits = normalizeWhatsappNumber(raw);
  return digits.length >= 7 && digits.length <= 15;
}

/** Build the click-to-chat link with a prefilled message. */
export function whatsappLink(number: string, message: string): string {
  const digits = normalizeWhatsappNumber(number);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/** Decode the text back out of a wa.me link (used by tests and the confirmation screen). */
export function messageFromLink(href: string): string | null {
  try {
    const url = new URL(href);
    return url.searchParams.get("text");
  } catch {
    return null;
  }
}
