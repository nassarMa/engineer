---
name: ux-interaction-design
description: Design how a screen behaves, not how it looks — navigation, browsing, selection, forms, feedback and mobile ergonomics. Use when building or reviewing a menu, catalog, product page, configurator, cart or checkout, when the user says "intuitive", "easy to use", "confusing", "mobile navigation" or "UX", or before a UI is built so the flow is decided first. Pairs with frontend-design (look) and frontend-ui-engineering (build).
---

# UX and interaction design

Visual identity decides whether people trust a site. Interaction design decides
whether they finish what they came to do. Decide the flow before the look, write
it down, and build the look on top of it.

## Run it

1. **Name the jobs.** List the two or three things a visitor comes to do, in
   their words ("see what's on the menu", "order the usual", "find the address").
   Everything else is secondary and must not compete for the first screen.
2. **Walk each job as a path.** Screen by screen, write what the person sees,
   what they tap, what happens, and how they know it worked. Count the taps.
   A storefront's main path (land, browse, pick, customize, add, review, send)
   should take as few decisions as the product allows; every extra step needs a
   reason.
3. **Check it against the rules below** and the Web Interface Guidelines
   (`web-design-guidelines` skill) before building.
4. **Prototype the risky part first.** The configurator, the sticky cart bar, the
   mobile nav. Build it plain, test it on a phone-sized viewport with the
   `visual-qa-playwright` skill, then style it.
5. **Write the states.** Every interactive element has default, hover (pointer
   only), focus-visible, active, disabled, loading, success and error. Every
   list has empty, loading, partial and error. Decide them now, not in a bug
   report.

## Navigation

- One primary navigation, visible on every page, with at most five to seven
  items. On mobile it collapses into one clearly labeled control (the word
  "Menu" or a recognizable icon with a label), never a mystery glyph.
- The current place is marked. People should always be able to answer "where am
  I, how do I go back, how do I get home".
- Anchored sections on a long page (a menu with categories) get a sticky
  category bar that scrolls horizontally on mobile, highlights the section in
  view, and scrolls the page when tapped. Keep it under one row.
- The primary action of the site (order, book, call) is reachable from every
  screen without scrolling back up: a sticky bar or button on mobile, in the
  header on desktop.
- Back behaves like back. Modals, drawers and steps push history state or close
  on the hardware back button; a closed drawer never leaves the page scrolled
  to a surprise.

## Browsing a catalog or menu

- Category first, then items. Show the categories before the items on mobile;
  on desktop they can sit side by side.
- A card carries exactly what is needed to decide: name, one line, price,
  image, and a dietary or availability tag if the product has them. Not the
  full description.
- Prices always visible and always in one format. No "from" prices unless the
  base price really is the lowest total.
- Sold out stays visible but clearly unavailable; hiding it makes people think
  the search is broken.
- Search and filters only when the catalog is big enough to need them. A
  burger menu with twenty items needs categories, not a search box.
- Images load lazily below the fold, with fixed aspect boxes so nothing jumps.

## Selecting and customizing

- Mandatory choices come before optional ones, in the order a person would
  say them out loud ("a double, no onions, add bacon, with fries").
- Single choice is a radio group or segmented control; multiple choice is
  checkboxes or toggle chips. Never a dropdown for fewer than six options on
  mobile.
- Each option shows its price delta next to it (`+ 2.50`), and the running
  total updates in place as choices change. The total near the add button is
  the number that will be charged.
- Quantity is a stepper with a visible number, minimum one, large enough to
  tap. Removing the last one asks or is clearly reversible.
- The add action confirms in place (button state change plus the cart count
  moving) and does not navigate away. Give one obvious way to continue
  shopping and one to review the cart.
- Validation is inline and immediate: a missing required choice highlights the
  group and scrolls to it, with text that names what is missing.

## Cart, review and checkout

- The cart shows each line with its customizations in words, the line total,
  edit and remove. Totals break down into items, extras, delivery or fees,
  and the final amount.
- Any change recalculates instantly; nothing is "updated" by a separate
  button.
- The checkout asks only for what the fulfilment needs. Group fields, use the
  right keyboard types (`inputmode`, `autocomplete`), and show errors beside
  the field after it loses focus, not on every keystroke.
- A hand-off checkout (WhatsApp, email, phone) tells people what is about to
  happen before it happens: "This opens WhatsApp with your order pre-filled.
  Send the message to place the order." See `ecommerce-storefront`.
- After the hand-off, the site shows a confirmation state with the order
  summary and what to expect next. Do not leave people staring at the cart.

## Mobile ergonomics

- Touch targets at least 44 by 44 CSS pixels with 8 px between neighbors.
- The thumb zone is the bottom third of the screen. Primary actions live
  there; destructive ones do not sit next to them.
- No hover-only information. Anything revealed on hover is also reachable by
  tap or always visible on touch devices.
- Horizontal scrolling only for deliberate carousels and category bars, with
  a visible hint that there is more (peeking next card).
- Respect the viewport: no fixed heights from `100vh` under the browser bars,
  use `100dvh` or `min-height` with content-driven sizing. Account for the
  safe area on notched phones for sticky bars.
- Type stays readable: body text at least 16 px, line length 45 to 75
  characters, inputs at least 16 px so iOS does not zoom.

## Feedback and motion

- Every action acknowledges within 100 ms (state change) and finishes or shows
  progress within one second. Longer waits show a skeleton or spinner with
  text that says what is happening.
- Motion explains, never decorates: a drawer slides from where it came, an
  item flies toward the cart it entered, a count ticks. Keep it short
  (150 to 300 ms) and honor `prefers-reduced-motion` by replacing movement with
  a fade or nothing. For richer motion use the `gsap-*` skills, and keep the
  page usable with JavaScript animation disabled.
- Errors say what happened and what to do next, in plain language, next to
  where it happened. Success is quiet and specific ("Added. 3 items, 24.50").

## Checklist

- [ ] The main job takes the fewest decisions the product allows, counted and written down
- [ ] Navigation shows where you are, how to go back, how to go home, on every page
- [ ] The primary action is reachable from every screen without scrolling up
- [ ] Every card shows name, price and the one fact needed to decide
- [ ] Required choices come first; option prices and the running total are visible
- [ ] Add-to-cart confirms in place; the cart recalculates on every change
- [ ] Hand-off checkout explains what will happen before it happens, and confirms after
- [ ] Touch targets 44 px, primary actions in the thumb zone, nothing hover-only
- [ ] Every control has focus-visible, disabled, loading and error states; every list has empty and error states
- [ ] Motion is short, explanatory and respects reduced motion
- [ ] Reviewed against the Web Interface Guidelines (`web-design-guidelines`) and the accessibility checklist in `.claude/references/accessibility-checklist.md`

## See also

- `frontend-design` for the visual identity that sits on top of this flow.
- `frontend-ui-engineering` for building it accessibly and responsively.
- `ecommerce-storefront` for cart, pricing and checkout logic.
- `visual-qa-playwright` for testing the flow in a real browser.
