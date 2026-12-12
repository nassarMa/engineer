# Oleya Studio storefront

- **Status:** Draft (demo built, waiting for Nassar's choices)
- **Date:** 2026-12-12
- **Target repo(s):** nassarMa/engineer, `apps/oleya-store` (can move to its own repo later, as the restaurant builder did)

## Problem
Oleya Studio sells 3D-printed wall and home-organization pieces, designed and
printed in the Galilee. Sales start on Instagram, where a post can show one
product but not the catalog, the colors or the price. Followers need one link
(in the bio and in every post) where they can see everything and order in a
few taps, in Hebrew or Arabic.

## Goals / Non-goals
- Goals: a fast, mobile-first catalog in the Oleya brand; product pages with
  color choice and price; a cart; an order sent as a WhatsApp message to the
  shop; Hebrew and Arabic; free hosting; easy to add a product.
- Non-goals for now: online card payment, customer accounts, stock tracking,
  a CMS, shipping-fee calculation. The data model leaves room for each.

## Constraints and assumptions
- One person runs the shop; orders are few at first and every piece is printed
  to order, so each order needs a human conversation anyway (color, timing,
  delivery).
- The audience is on phones and splits between Hebrew and Arabic speakers
  (the Instagram account: about 1.3k followers in the Palestinian territories
  and 1.1k in Israel).
- No product photos of our own yet: the demo uses drawn placeholders, clearly
  marked. Real photos replace them product by product.
- Prices are estimates from `insta-store/products.md` until Nassar sets them.
- Brand: Oleya in Bodoni Moda, STUDIO in Jost; blush #ECDFD6, black #161515,
  taupe #A8978A, white #FBF8F5. Bodoni and Jost have no Hebrew or Arabic, so
  Hebrew uses Frank Ruhl Libre (headlines) and Assistant (text), Arabic uses
  Noto Naskh Arabic and IBM Plex Sans Arabic.

## Options considered
### Option A: catalog site with WhatsApp ordering (own code, Next.js static export)
Customer picks products and colors, fills name, phone and city, and the site
opens WhatsApp with the full order as a receipt.
Pros: free (Vercel hobby or any static host), no business paperwork, fits
made-to-order, full control over the look. Cons: payment happens outside the
site (bit, PayBox, transfer, cash on pickup). Cost: 0 plus an optional domain.

### Option B: hosted shop with card checkout (Shopify, Wix Stores)
Pros: checkout, payments and shipping built in. Cons: monthly fee (about
$30-40), payment-provider setup needs a registered business (עוסק), Arabic and
Hebrew RTL themes are limited, the look is a theme.

### Option C: own site plus an Israeli payment page (Grow/Meshulam, PayPlus, Cardcom)
Option A, with a "pay now" step that opens the provider's hosted payment page.
Pros: real checkout, our own design. Cons: needs a business number, a contract
and fees per transaction; worth it only once orders are regular.

## Recommendation
Start with A now and keep C as the next step. A is free, ships this week and
matches how a made-to-order shop really works. The catalog, cart and pricing
are already modeled so a payment step (C) slots in after the order summary
without a rewrite.

## Detailed design
- `src/lib/catalog.ts`: the only place products, options and prices live
  (integer agorot, names and copy in he/ar).
- `src/lib/pricing.ts`, `src/lib/cart.ts`, `src/lib/order.ts`: pure functions
  (unit price, totals, reducer, WhatsApp message and link), unit-tested.
- Pages: `/` (Hebrew home), `/he` and `/ar` (home: hero, rooms filter, grid,
  how to order, about, questions), `/[locale]/p/[slug]` (product),
  `/[locale]/cart` (cart and order form). Static export, so any static host works.
- Config: `NEXT_PUBLIC_WHATSAPP_NUMBER`, international format (972...). With no
  number the order button opens no link: the site shows the finished message
  with a copy button instead, so the demo can never message a stranger.
- Orders are not recorded anywhere: there is no backend. The WhatsApp chat is
  the order record until a payment page (option C) is added.
- Preview build (`pnpm preview`, `NEXT_PUBLIC_PREVIEW=1`): one page with hash
  routes and relative asset paths, so it opens from a private preview link or a
  zip with no server.
- Cart in localStorage under a versioned key, loaded after hydration; stale
  lines are dropped.
- Privacy: the order message is never logged or sent anywhere but WhatsApp.

## Testing strategy
Vitest for pricing, cart reducer and the order message (exact snapshot);
Playwright screenshots at phone and desktop sizes for the main flow (not run in
the first cloud session: no Chromium could be installed there).

## Rollout and rollback
Preview deploy on Vercel first (needs `VERCEL_TOKEN`). Production, a domain
and any payment setup only on Nassar's yes. Rollback: `scripts/vercel.sh rollback`.

## Implementation plan
1. Catalog, pricing, cart, order message with tests.
2. Layout, fonts, tokens in the Oleya look; he/ar.
3. Home, product, cart pages.
4. Screenshots, review, commit on `claude/project-thread-4xfbr5`.
5. After his answers: real number, prices, photos; preview deploy; then production on his yes.

## Version 2: the print hero and real pictures (2026-12-12)

The owner asked for a site at a much higher level before choosing how customers
pay: strong images, animation, 3D, a printer that builds a product as the
visitor scrolls, and Arabic as the default language with Hebrew second.

**Language.** Arabic is the default (`DEFAULT_LOCALE` in `src/lib/i18n.ts`):
the site root and the preview open in Arabic; Hebrew stays at `/he`.

**Print hero.** `webgl-3d` asks first whether real-time 3D is needed. It is
not: the visitor only scrubs one fixed camera move, and nothing is rotated or
configured. So the printer and the book tower are rendered offline
(`render/printer.py`, Blender Cycles, 120 frames) and drawn on a canvas,
frame by frame, from the scroll position (GSAP ScrollTrigger, `scrub`), with
four text beats on the same timeline and a print-progress meter. This costs
no WebGL, looks like a film render on every phone, and degrades cleanly:
before scripts run, and with reduced motion, the section is a normal block
showing the finished print and all four texts. Frames load coarse-to-fine
(every 16th, then 8th, 4th, 2nd, 1st), six at a time, and the nearest loaded
frame is drawn, so scrubbing works from the first second.

**Pictures.** Every product is modelled in code (`render/products.py`) and
rendered in one studio in each of the four catalog colours, so the colour
picker on a product page swaps the real picture. Cards show one colour and
cross-fade to a second on hover. These are renders of our designs, not
photos: the demo banner says so, and real photos of real prints should
replace or join them before launch (`asset-direction-and-images`: never
present a generated picture as the real product).

**Motion budget** (`motion-design`): one scroll-driven scene; everything else
is small (card rise on entry, 0.5 s cross-fades, a 6 px lift on hover). All
of it is off under `prefers-reduced-motion`.

**Weight.** 120 frames at 900 x 1125 WebP and 60 product pictures at
800 x 1000. The hero's first frame and the finished-print poster load first;
product pictures are lazy.

## Open questions
- WhatsApp only for now, or card payment from day one (needs a business number)?
- Hebrew and Arabic both, Hebrew first?
- Final prices, the order phone number, delivery areas and fees, domain name.
