---
name: motion-design
description: Decide what moves, why, how far and how fast before writing any animation code — micro-interactions that answer a tap, orchestrated entrances, product transitions, scroll-driven storytelling and parallax, with durations, easing, choreography and reduced-motion rules. Use when a brief says "cinematic", "smooth", "alive", "micro-interaction", "scroll animation" or "parallax", when motion feels random or excessive, or before picking between CSS, the Web Animations API and GSAP. The gsap-* skills then implement what this skill decides.
---

# Motion design

Motion is a design decision first and a GSAP call second. Each movement
should answer one of three questions for the person watching: what just
happened, where did this come from, or what should I look at. If it answers
none, cut it.

## Run it

1. **Inventory the moments.** List every place something could move and sort
   it into one of four kinds: feedback (a tap, a toggle), transition (one
   state or product to the next), entrance (first paint) and ambient (loops).
   Ambient is almost always the one to cut.
2. **Pick one hero moment.** The single orchestrated sequence the page is
   remembered for, usually the first screen or the product transition. Spend
   the budget there. Everything else is quiet feedback.
3. **Write the motion spec** before code, one line per moment: trigger, what
   changes, from where, duration, easing, what it means. A table of twelve
   lines is normal; sixty means the page is over-animated.
4. **Choose the tool** per moment with the table below. Do not import a
   library for what CSS does.
5. **Build, then watch it on a phone** at phone speed, with the
   `visual-qa-playwright` checks for end states, cleanup and reduced motion.

## Durations and easing

| Kind | Duration | Easing | Notes |
|------|----------|--------|-------|
| Feedback (hover, press, toggle, badge bump) | 120 to 220 ms | ease-out, or a small overshoot for a press | Must start within 100 ms of the input |
| Transition (panel, tab, product swap) | 250 to 500 ms | expo or power ease-out; ease-in-out for things that go and come back | Outgoing is faster than incoming |
| Entrance (first screen) | 600 to 1,400 ms total, 1 to 3 stages | expo-out, staggers of 60 to 140 ms | One per page load, never on every scroll |
| Physical (something drops, lands, settles) | 500 to 800 ms | back-out(1.2 to 1.6) or a damped spring | Use for objects, not for text |
| Scroll-driven | scrubbed to scroll, no fixed duration | linear mapping, eased endpoints at most | Progress equals scroll; no time-based delay |

Rules of thumb: distance matters more than duration, so move further for
important things and shorter for small controls; one easing family per site;
exits are quick and plain, entrances are slow and expressive; nothing on
screen moves more than about 10 to 15 percent of the viewport unless the
motion is the content.

## Micro-interactions

A micro-interaction confirms a single action in place. The good ones are
almost invisible.

- Press: scale to 0.97 or 0.98 and back; never a bounce on a button.
- Toggle: the knob slides, the track recolors, 180 ms, no spring.
- Add to cart: the button swaps to a check for about a second, the cart badge
  pops once (scale 0.6 to 1.25 to 1), the count ticks. Do not fly a product
  across the screen unless the cart is visible and the flight is short.
- Price change: the number updates immediately; a short color flash or a
  tween of the digits is enough. Never animate currency so slowly that the
  person reads a wrong number.
- Quantity stepper: the number crossfades or slides a few pixels in the
  direction of change.
- Form field: focus ring appears instantly; error text slides down 4 to 8 px.
- Disabled or at-limit: no motion at all; motion on a dead control lies.

## Transitions between products or states

- Keep the frame still and change the content. Move what changed, not the
  page.
- Crossfade plus a small displacement (40 to 140 px) in the direction of
  navigation reads as a slide without a hard slide.
- Shared geometry: when an image or color persists between states, tween its
  position and color rather than swapping it (the FLIP pattern; the
  `gsap-plugins` Flip plugin does it for DOM layout changes).
- Text does not slide across the screen; it fades and rises 12 to 24 px, or
  reveals from an overflow-hidden clip.
- Accent colors cross-fade over 400 to 800 ms so a product switch feels like
  the light changing, not the page reloading.

## Layered objects (configurators, hero stacks)

- Added parts arrive from where they would come from in life: a slice drops
  from above and settles with a small overshoot; a removed part lifts and
  fades; neighbors slide to close the gap with an expo ease. All of it under
  a second.
- Stagger neighbors by 15 to 25 ms so the stack flexes instead of jumping.
- Keep the base fixed and let the object grow upward; if it no longer fits,
  scale the whole object down a few percent rather than cropping it.
- An exploded view is a single tween of the gap, with the same order kept.
  See `product-configurator`.

## Scroll-driven motion and parallax

- Scrubbing beats triggering: motion tied to scroll progress can be paused,
  reversed and never plays when nobody is looking. Use time-based triggers
  only for one-shot reveals.
- Parallax works when layers have real depth to express (background slower,
  subject faster) and when the offset stays small, 5 to 15 percent of the
  element's height. Text never parallaxes against its own image.
- Pinning holds a scene while content changes; always release it, size it to
  the viewport and check the page's final height.
- Background color transitions between sections are one of the cheapest and
  most cinematic scroll effects: tween the body color on enter and reverse
  on leave.
- Prefer CSS scroll-driven animations (`animation-timeline: scroll()` or
  `view()`) for simple progress-linked effects on modern browsers, with a
  static fallback; use ScrollTrigger when you need pinning, scrub smoothing,
  callbacks or broad support (`gsap-scrolltrigger`).

## Tool choice

| Need | Use |
|------|-----|
| Hover, press, toggle, color, simple enter or exit | CSS transitions and keyframes |
| One element, one timeline, no scroll | Web Animations API or CSS |
| Choreography across elements, staggers, timelines you can scrub | GSAP (`gsap-core`, `gsap-timeline`) |
| React components with cleanup | `gsap-react` (`useGSAP`), or CSS classes toggled by state |
| Pinning, scrub, scroll scenes | `gsap-scrolltrigger` |
| Layout changes that should morph | Flip (`gsap-plugins`) or the View Transition API where supported |

Never ship two animation libraries for the same job.

## Accessibility and performance

- `prefers-reduced-motion: reduce` turns every entrance, parallax and loop
  into an instant state and keeps only tiny feedback (color, opacity). Test
  it; it is a bug class, not a nicety.
- Animate `transform` and `opacity`; never width, height, top, left, margins
  or large blurs (`gsap-performance`).
- Nothing waits on an animation to become usable: buttons work during an
  entrance, content is readable before its reveal ends, and animated images
  are decoded before they move.
- Hydration: elements the server renders visible must not flash before an
  entrance hides them. Hide with a class the client adds, not inline styles.
- One continuous loop per page at most, and only if it carries meaning (a
  live indicator, a marquee of real words). Pulsing, floating, breathing and
  shimmering decoration is the first thing people call AI-looking.

## Checklist

- [ ] A written motion spec exists: trigger, change, duration, easing, meaning per moment
- [ ] One hero sequence; everything else is feedback under 250 ms
- [ ] One easing family; exits quicker than entrances
- [ ] Added objects arrive from a plausible direction and settle; removed ones leave fast
- [ ] Scroll effects are scrubbed, offsets are small, pins release
- [ ] Reduced motion verified; transform and opacity only; nothing blocks interaction
- [ ] Watched on a phone-sized viewport at real speed

## See also

- `gsap-core`, `gsap-timeline`, `gsap-scrolltrigger`, `gsap-react`, `gsap-performance` for implementation.
- `ux-interaction-design` for which interactions exist in the first place.
- `product-configurator` for layered, state-driven objects.
- `visual-qa-playwright` for verifying end states, pins and cleanup.
