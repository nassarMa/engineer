/**
 * Everything brand-specific lives here so it can be edited without touching
 * components. The painter signs "M.A."; swap in the full name when known.
 */
export const artist = {
  name: "M.A.",
  studio: "Atelier M.A.",
  tagline: "Original paintings. One of each.",
  /** Used for metadata and the social preview. */
  description:
    "Six original acrylic paintings on canvas by M.A., shown in a walk-through gallery. Each work is unique and signed.",
  about: [
    "M.A. paints in acrylic on stretched canvas: thick, worked surfaces, a flat colour field behind the subject, and skies that are built up with a dry brush.",
    "The works here are the originals, not prints. Each is one of a kind, signed, and comes unframed on its stretcher bars, ready to hang.",
  ],

  currency: "ILS",
  locale: "en-IL",
  /** Reading direction of the current locale. Flip to "rtl" for Hebrew or Arabic. */
  dir: "ltr" as "ltr" | "rtl",

  /**
   * International format, digits only. Set NEXT_PUBLIC_WHATSAPP_NUMBER in the
   * environment; the fallback opens WhatsApp but reaches nobody.
   */
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "972500000000",
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "",
  instagram: process.env.NEXT_PUBLIC_INSTAGRAM_URL ?? "",

  delivery: {
    local: "Hand delivery in Israel, or collection from the studio.",
    abroad: "Worldwide shipping on request, quoted per work.",
    payment: "Bank transfer or cash on delivery. A work is reserved for you once we have spoken.",
  },
} as const;
