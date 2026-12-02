/**
 * Restaurant configuration. Everything brand-specific lives here so the demo
 * brand can be swapped without touching components. Demo content: "Ember" is a
 * fictional restaurant.
 */
export const restaurant = {
  name: "Ember",
  legalName: "Ember Burger Co.",
  tagline: "Smashed over fire",
  slogan: "Burgers built over open flame, served in eleven minutes.",
  /** Short line for the footer and the social preview. */
  blurb: "A neighborhood smash-burger counter. Two kinds of bun, one kind of fire.",

  currency: "USD",
  locale: "en-US",
  /** Reading direction of the current locale. Flip to "rtl" for Arabic or Hebrew. */
  dir: "ltr" as "ltr" | "rtl",

  /**
   * International format, digits only (no +, spaces or dashes). Set
   * NEXT_PUBLIC_WHATSAPP_NUMBER in the environment; the fallback is a
   * placeholder that opens WhatsApp but reaches nobody.
   */
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "15550100",

  fulfilment: {
    pickup: true,
    delivery: true,
    /** Integer cents. */
    deliveryFee: 350,
    freeDeliveryOver: 4000,
    pickupEta: "11 to 15 min",
    deliveryEta: "30 to 45 min",
    deliveryArea: "Within 5 km of the counter",
  },

  address: {
    line1: "14 Ember Lane",
    line2: "Old Market District",
    city: "Demo City",
    mapsUrl: "https://maps.google.com/?q=Ember+Burger+Co",
  },
  hours: [
    { days: "Mon to Thu", open: "11:30", close: "23:00" },
    { days: "Fri and Sat", open: "11:30", close: "01:00" },
    { days: "Sun", open: "12:00", close: "22:00" },
  ],
  social: {
    instagram: "https://instagram.com/",
    tiktok: "https://tiktok.com/",
  },
  /** Facts shown in the story band. Keep them true for the real restaurant. */
  facts: [
    { value: "180 g", label: "of chuck and brisket per patty" },
    { value: "11 min", label: "from order to counter" },
    { value: "2", label: "buns: potato roll or sesame brioche" },
  ],
} as const;

export type Restaurant = typeof restaurant;

export const moneyConfig = { currency: restaurant.currency, locale: restaurant.locale };

export const pricingRules = {
  deliveryFee: restaurant.fulfilment.deliveryFee,
  freeDeliveryOver: restaurant.fulfilment.freeDeliveryOver,
};
