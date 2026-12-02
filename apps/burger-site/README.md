# Ember, a burger restaurant storefront

A cinematic, mobile-first ordering site for a fictional smash-burger counter.
Next.js App Router, React 19, TypeScript, Tailwind 4 and GSAP. Customers browse
the menu, customize a burger, build a cart that survives a refresh, and send the
order to the restaurant's WhatsApp as a pre-written message.

## Run it

```bash
pnpm install
pnpm dev            # http://localhost:3000
pnpm ci             # typecheck + lint + unit tests + production build
pnpm build && pnpm start
```

Set the restaurant's WhatsApp number (digits only, international format) in
`.env.local` or the hosting environment, otherwise orders open a placeholder
number that reaches nobody:

```bash
NEXT_PUBLIC_WHATSAPP_NUMBER=15551234567
```

## Where to edit things

| What | File |
|------|------|
| Restaurant name, slogan, currency, delivery fee and area, hours, address, facts | `src/data/restaurant.ts` |
| Categories, products, prices, option groups, images, which burgers are featured | `src/data/menu.ts` |
| Every interface string (add `ar.ts` or `he.ts` with the same keys for RTL) | `src/content/en.ts` |
| Colors, type scale, radii, easing, button and chip styles | `src/app/globals.css` |
| Photos | `public/images/menu/` |

Prices are integer cents. Option prices are deltas on the base price. A
product with `layers` gets the side-view burger diagram in its dialog.

## Main pages and components

| Route / component | Role |
|-------------------|------|
| `/` (`src/app/page.tsx`) | Hero, signature showcase, menu preview, story band, visit, footer |
| `/menu` (`MenuBrowser`) | Full menu with a sticky category bar |
| `/checkout` (`Checkout`) | Pickup or delivery, contact details, summary, WhatsApp hand-off and confirmation |
| `Hero` | Entrance timeline (type, burger, details) and scroll parallax |
| `Showcase` | Featured burgers: slide transition, accent cross-fade, swipe, arrows, keyboard |
| `ProductDialog` + `BurgerDiagram` | Customization with live price and a diagram that redraws per choice |
| `CartDrawer`, `Toast`, `Nav` | Cart with quantity, remove with undo, totals; badge; mobile menu |
| `src/lib/pricing.ts`, `cart.ts`, `order-message.ts`, `whatsapp.ts` | Pure logic with unit tests in `src/lib/pricing.test.ts` |
| `src/store/cart-store.ts` | Cart state persisted to `localStorage`, pruned against the catalog on load |

## What works

- Entrance animation, scroll parallax, background color transition into the
  menu, showcase transitions with touch swipe, all respecting reduced motion.
- Data-driven menu and customization; every option updates the price; invalid
  selections are refused with an inline message.
- Cart: add, merge identical lines, change quantity, remove with undo, clear,
  persistence across reloads and tabs.
- Checkout: pickup or delivery with fee and free-delivery threshold, validation,
  a complete WhatsApp message with items, options, line prices, totals,
  fulfilment and contact details, a confirmation screen that explains the
  message still has to be sent, copy fallback.
- Keyboard: dialogs are native `<dialog>` elements (focus trap, Escape),
  visible focus rings, arrow keys in the showcase.

## Limitations

- Photography is demo stock from Pexels (credited in the footer). The real
  restaurant needs one consistent shoot: each signature burger at the same
  angle and light, a hero burger, fries, drinks (the current drink image is a
  soft-focus crop), and ideally cut-out layers for a richer hero.
- The burger diagram is a flat illustration, not a photo of the configured burger.
- No payments, order tracking or back office. An order exists only as the
  WhatsApp message the customer sends.
- English only for now. Strings and layout (logical properties, `dir` from
  config) are ready for Arabic and Hebrew dictionaries.
- Menu data lives in a TypeScript file; swap `src/data/menu.ts` for a CMS or
  API later without touching components.
