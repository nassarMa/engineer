/** Digits only, no plus sign: what wa.me expects. */
export function normalizeWhatsappNumber(raw: string): string {
  return raw.replace(/\D/g, "");
}

export function isValidPhone(raw: string): boolean {
  const digits = normalizeWhatsappNumber(raw);
  return digits.length >= 7 && digits.length <= 15;
}

/** Build the click-to-chat link with a prefilled message. */
export function whatsappLink(number: string, message: string): string {
  return `https://wa.me/${normalizeWhatsappNumber(number)}?text=${encodeURIComponent(message)}`;
}

export function messageFromLink(href: string): string | null {
  try {
    return new URL(href).searchParams.get("text");
  } catch {
    return null;
  }
}
