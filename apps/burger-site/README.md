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

## Build Your Burger

`/build` is the centre of the site: a real-time 3D burger in which every
ingredient is a React component with its own geometry and material (Three.js
through React Three Fiber), lit together so they read as one object. Add a
patty and a second cooked patty drops in with its own cheese; remove lettuce
and the stack closes the gap; switch the bun and both halves change; "Show
layers" explodes the stack. One configuration (`SelectedOption[]` with
quantities) drives the picture, the live price, the cart line and the
WhatsApp message, so the visual and the order can never disagree.

The build is guided in six steps: Bun, Sauce, Meat, Cheese, Vegetables,
Finish. Each step reveals its ingredients on the burger as you arrive (the
first patty and one slice of cheese are included and cannot be removed), the
camera looks down into the open burger while you build, and the top bun hovers
out of the way until the Finish step, when it lands and the view pulls back to
three quarters. Steps live in `builderStackSpec.steps`.

Interaction: drag an ingredient tile onto the burger to add it (it drops in
from where you let go), tap a tile to add or toggle, drag a layer sideways off
the burger to remove it, drag the burger to turn it. Reduced motion places
everything instantly. Browsers without WebGL get a photo fallback and the same
controls, pricing and cart.

- Product and option groups: `src/data/builder.ts` (quantity-based `count`
  groups with `included` units, so default ingredients are never charged twice).
- Stack order and heights: `src/lib/burger-stack.ts` (tested in
  `burger-stack.test.ts`).
- Ingredient components and procedural textures:
  `src/components/builder/three/Ingredients.tsx`, `textures.ts`.
- Scene, camera, lights, drag and drop, enter and exit animation:
  `src/components/builder/three/BurgerScene.tsx` (GSAP on object transforms,
  demand-driven frame loop, DPR capped at 1.75).
- Tile thumbnails are rendered from the same components by the tooling page
  `/build/thumbs` and saved to `public/images/ingredients/`.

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
| `/build` (`Builder`, `BurgerScene`) | The interactive 3D burger: ingredient components, drag and drop, live price, reset, exploded view, add to order |
| `Hero` | Entrance timeline (type, burger, details) and scroll parallax |
| `Showcase` | Featured burgers: slide transition, accent cross-fade, swipe, arrows, keyboard |
| `ProductDialog` | Option dialog for the rest of the menu (sides, drinks, combos, signature burgers) with live price |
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
- The builder covers one product; the signature burgers still use the option dialog. Mapping them to builder presets is the natural next step.
- The brioche bun, patty and cheese are Blender-authored assets baked to GLB (`public/models`, pipeline and renders in `docs/designs/2026-12-02-ember-3d-food-assets.md`). The other ingredients and the potato and rustic buns are still procedural and look simpler; each can be replaced by registering a GLB in `src/components/builder/three/GltfIngredient.tsx`.
- No payments, order tracking or back office. An order exists only as the
  WhatsApp message the customer sends.
- English only for now. Strings and layout (logical properties, `dir` from
  config) are ready for Arabic and Hebrew dictionaries.
- Menu data lives in a TypeScript file; swap `src/data/menu.ts` for a CMS or
  API later without touching components.
