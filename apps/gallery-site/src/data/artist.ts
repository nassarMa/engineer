/**
 * Everything brand-specific lives here so it can be edited without touching
 * components. The painter signs "M.A."; swap in the full name when known.
 */
export const artist = {
  name: "M.A.",
  studio: "Atelier M.A.",
  tagline: "Six original paintings, sold once each",
  /** Used for metadata and the social preview. */
  description:
    "Six original acrylic paintings on canvas by M.A. Each is the only one of its kind, signed, and sold directly by the painter.",
  about: [
    "M.A. paints in acrylic on stretched canvas. The surfaces are thick and worked: a flat field of colour first, then the subject built up over it with a dry brush, a sponge or the edge of a knife.",
    "Nothing here is a print. Each canvas exists once, is signed by hand, and leaves the studio on its stretcher bars, ready to hang.",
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

  /** The three steps of buying, in order. */
  buying: [
    { title: "Choose", text: "Add the paintings you want to your selection. Each can be chosen once, because each exists once." },
    { title: "Send", text: "One WhatsApp message carries your list and your details to the painter. No payment is taken on this site." },
    { title: "Receive", text: "Hand delivery in Israel or collection from the studio. Shipping abroad is quoted per painting." },
  ],
} as const;
