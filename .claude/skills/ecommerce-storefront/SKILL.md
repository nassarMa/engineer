---
name: ecommerce-storefront
description: Build the commerce logic of a storefront correctly — product catalog and options, customization with price deltas, cart state, exact money arithmetic, totals, validation, and a WhatsApp (or other hand-off) checkout. Use when adding products, variants, modifiers, a cart, pricing, promotions, order messages or a "send order on WhatsApp" flow to a site, or when prices, totals or stock look wrong. Framework-agnostic; examples assume TypeScript and Next.js.
---

# E-commerce storefront logic

A storefront is a small accounting system wearing a nice shirt. The shirt is the
job of `frontend-design` and `ux-interaction-design`; this skill is about the
numbers and the state being right every time.

## Principles

- **Money is integers.** Store and compute prices in the smallest currency
  unit (cents, fils, piastres) as integers. Format for display at the last
  moment with `Intl.NumberFormat`. Never do arithmetic on floats or on
  formatted strings.
- **The server owns the price.** The client shows prices; the server (or the
  order message generator, when there is no server) recomputes every total from
  the catalog before anything is sent or stored. Client state is a request,
  not a fact.
- **One source of truth for the catalog.** Products, options and prices live in
  one typed module, CMS or database, imported everywhere. No price literal
  inside a component.
- **Derive, don't duplicate.** Line totals and cart totals are computed from
  the lines each render; they are never stored alongside them.
- **Everything is testable without a browser.** Pricing, cart reducers and the
  order message are pure functions with unit tests.

## Catalog model

Keep the model as small as the business needs, but model customization
explicitly instead of free-text notes.

```ts
type Money = number; // integer minor units, e.g. cents

type OptionGroup = {
  id: string;
  name: string;                 // "Size", "Extras", "Remove"
  type: "single" | "multiple";
  required: boolean;
  min?: number; max?: number;   // for multiple
  options: { id: string; name: string; priceDelta: Money; default?: boolean; available?: boolean }[];
};

type Product = {
  id: string; slug: string; name: string; description: string;
  category: string;
  basePrice: Money;
  image: { src: string; alt: string; width: number; height: number };
  optionGroups: OptionGroup[];
  tags?: ("vegetarian" | "spicy" | "new" | "bestseller")[];
  available: boolean;
};
```

- Option groups carry their own validation (`required`, `min`, `max`); the UI
  reads these rather than hard-coding rules.
- "Remove X" choices are options with a zero delta, not a notes field. A free
  text note can exist, bounded in length, and is never parsed for meaning.
- Availability is a flag on products and options; the UI shows unavailable
  items as unavailable, and `addLine` refuses them.

## Cart

A cart line is a product plus a frozen snapshot of the choices made, so a
later catalog change does not silently alter an existing line.

```ts
type CartLine = {
  key: string;                  // hash of productId + sorted option ids + note
  productId: string;
  options: { groupId: string; optionId: string }[];
  note?: string;
  quantity: number;
};
```

- Identical choices merge into one line with a higher quantity; different
  choices are different lines. The `key` makes that deterministic.
- Keep the cart in one store (reducer, Zustand, a context with `useReducer`),
  persisted to `localStorage` under a versioned key, loaded after hydration so
  server and client markup match. Wrap storage access in try/catch; it can be
  unavailable.
- On load, drop lines whose product or options no longer exist or are
  unavailable, and tell the user what was removed.
- Quantity bounds: minimum 1, a sensible maximum per line (for example 20),
  validated in the reducer, not only in the stepper.
- Clearing the cart and removing a line are reversible for a few seconds
  (undo toast) or confirmed; never both silent and final.

## Pricing

```ts
function lineUnitPrice(product: Product, options: CartLine["options"]): Money {
  return options.reduce((sum, choice) => {
    const group = product.optionGroups.find((g) => g.id === choice.groupId);
    const option = group?.options.find((o) => o.id === choice.optionId);
    if (!group || !option) throw new Error(`unknown option ${choice.groupId}/${choice.optionId}`);
    return sum + option.priceDelta;
  }, product.basePrice);
}

function cartTotals(lines: CartLine[], catalog: Record<string, Product>, rules: PricingRules) {
  const items = lines.reduce((sum, l) => sum + lineUnitPrice(catalog[l.productId], l.options) * l.quantity, 0);
  const discount = applyPromotions(lines, items, rules);     // integer, >= 0, <= items
  const delivery = deliveryFee(items - discount, rules);      // integer
  const total = items - discount + delivery;
  return { items, discount, delivery, total };
}
```

- Rounding happens once, at the point a rule says to (for example a 10%
  discount rounds half up to the minor unit), and the test pins that rule.
- Taxes: know whether displayed prices include tax (common outside the US) or
  add it at checkout; show the same rule everywhere and in the order message.
- Promotions are data (`{ type: "percent", value: 10, minItems: 2000 }`), not
  `if` statements scattered in components. Stacking rules are explicit.
- Formatting: `new Intl.NumberFormat(locale, { style: "currency", currency })`
  with the amount divided by the unit factor at the very end. One helper,
  used everywhere, with the locale and currency from one config.

## Validation at the boundary

- `addLine` validates: product exists and is available, every required group
  has a choice, multiple groups respect `min`/`max`, every option belongs to
  its group and is available, quantity within bounds, note within length.
  It returns a typed error the UI can show inline; it never throws into the UI.
- The order generator validates the whole cart again from the catalog, then
  builds the message from recomputed numbers. Anything it rejects is shown to
  the user before the hand-off.
- Customer fields: name (required, bounded), phone (normalized to E.164 when
  the country is known), address or pickup choice, time. Keep what fulfilment
  needs and nothing more.

## WhatsApp checkout

When there is no payment provider, the order is sent as a prefilled WhatsApp
message to the business number. It is a hand-off, so design it as one.

- **Link format.** `https://wa.me/<number>?text=<encoded>` where `<number>` is
  the business number in international format with no `+`, spaces or dashes,
  and `<encoded>` is `encodeURIComponent(message)`. Open it in a new tab on
  desktop and the same tab on mobile (where it deep-links into the app).
- **The number lives in config**, an environment variable exposed to the
  client (`NEXT_PUBLIC_WHATSAPP_NUMBER`) or a settings record. Never hard-code
  it in a component, and validate its format at startup.
- **The message is a receipt**, generated by a pure function from the
  validated cart and customer details, so it can be unit-tested and read by
  someone taking orders. One line per item with quantity, options in words,
  line total; then the breakdown and total; then name, phone, delivery or
  pickup, time and note. Include an order reference (short, time-based or
  random) so the shop and the customer can refer to it. Keep it under a few
  thousand characters; very long URLs fail on some devices, so summarize
  options when the cart is large.
- **Before the tap**, say what will happen: "Opens WhatsApp with your order.
  Send the message to place it." The button is the primary action and is
  disabled while the cart is invalid, with the reason shown.
- **After the tap**, show a confirmation screen with the reference and the
  summary, keep the cart until the user confirms it was sent (or clears it),
  and offer a fallback: copy the message, or the number to call. Opening a
  link is not proof that the message was sent.
- **Record the order** when a backend exists (an API route writing to a
  database or sheet) before opening WhatsApp, so the shop has a copy even if
  the message is never sent. Without a backend, say so in the design notes.
- **Privacy.** The message contains personal data. Do not log it client-side,
  do not send it to analytics, and do not include anything the customer did
  not type or choose.

The same shape applies to email (`mailto:` with `subject` and `body`), SMS
(`sms:`) or a phone call; only the link builder changes.

## Testing

- Unit tests for `lineUnitPrice`, `cartTotals`, promotions, rounding, the
  reducer (merge, bounds, removal of stale lines) and the order message
  (exact string snapshot for a fixed cart, with a fixed reference and time).
- Property-style checks: totals are never negative, discount never exceeds
  items, the sum of line totals equals `items`.
- One browser test for the main path (browse, customize, add, review, build
  the WhatsApp link) with `visual-qa-playwright`, asserting the generated
  `href` decodes to the expected message rather than following the link.

## Do not

- Do not store prices as floats or strings, or compute totals in a component.
- Do not trust a total that came from the client.
- Do not put free text where a choice belongs, or parse notes for meaning.
- Do not hard-code the business phone number, currency or locale in markup.
- Do not clear the cart just because a WhatsApp link was opened.
- Do not add a payment provider, accounts or stock management unless the user
  asked; model the data so they can be added later.

## See also

- `ux-interaction-design` for the browsing, selection and checkout flow.
- `frontend-ui-engineering` and `vercel-react-best-practices` for building it.
- `security-and-hardening` when a backend or payments enter the picture.
- `test-driven-development` for the pricing tests.
