---
name: design-system
description: Define and enforce one visual language for a product — color and type tokens, spacing and radius scales, motion tokens, component variants and states, and the rules for using them — so every screen reads as the same brand. Use when starting a product UI, when screens drift apart, when a brief says "consistent", "brand", "design system", "tokens" or "component library", or before handing a codebase to several people or agents. Lighter than a corporate design system: a token file, a short set of components, and a one-page guide.
---

# Design system

A design system at product scale is three things: tokens (the values), a
small set of components built only from tokens, and written rules for
choosing among them. It exists so the fifth screen looks like the first
without anyone remembering the first.

## Run it

1. **Start from the direction**, not from a template. `frontend-design`
   gives the brand's character, palette, type and signature detail; this
   skill turns them into named values. If no direction exists yet, get one.
2. **Write the tokens** as CSS custom properties on `:root` (and a dark or
   alternate theme block if there is one), then expose them to the framework
   (Tailwind `@theme`, CSS modules, styled components). One file.
3. **Build the primitives** only from tokens: button, icon button, chip or
   toggle, input and textarea, card or panel, dialog or drawer, toast. Each
   with every state. No component defines its own color or radius literal.
4. **Write the one-page guide**: when to use which variant, spacing between
   sections, type roles, motion rules, do-nots. Put it in the repo next to
   the tokens (a `DESIGN.md` or a Storybook-like page).
5. **Enforce by review**: `web-design-guidelines` for interface rules, a grep
   for raw hex values and one-off pixel values in components, screenshots of
   new screens next to old ones.

## Tokens

| Group | What to define | Typical count |
|-------|----------------|---------------|
| Color | A tinted neutral ramp (6 to 9 steps), one accent with a hover and a text-safe shade, semantic success, warning, danger toned to the ramp, and role aliases: surface, raised, text, muted, faint, hairline, accent | 15 to 25 |
| Type | One or two families with roles (display, text, mono if figures matter), a size scale (6 to 8 steps, fluid with `clamp` for display sizes), two or three weights, line heights per role | 12 to 18 |
| Space | A 4 px base scale: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 96, plus a fluid gutter | 10 to 12 |
| Radius | Control, card, panel, pill; nested radius equals outer minus padding | 3 to 4 |
| Elevation | Hairline borders on dark themes; one or two soft neutral shadows on light | 2 to 3 |
| Motion | Durations (fast 120 to 180, base 240 to 320, slow 500 to 700 ms) and two easings (out, in-out) | 5 |
| Layout | Nav height, max content width, breakpoints, safe-area paddings | 4 to 6 |

Rules: role aliases, not raw ramp steps, in components (`--text-muted`, not
`--grey-500`); every alias has a value in every theme; contrast of text roles
on their surfaces is checked once, in the token file, with the numbers
written down; no token named after a screen.

## Components

- Variants are explicit props (`variant="primary" | "ghost"`), not stacks of
  booleans (`vercel-composition-patterns`).
- Every interactive component ships default, hover (pointer only), focus
  visible, active, disabled, loading and, where relevant, selected and error.
- Sizes come from the space scale; touch targets are at least 44 px.
- Icons: one set, one stroke, sized by token, colored by the text role.
- Components never reach outside themselves for layout (no margins on the
  outer element); the parent decides spacing.
- Content components (cards, list rows) share one padding, one radius and
  one gap, and vary by content, not by decoration.

## The one-page guide

Short, concrete, and about decisions people actually make:

- Surfaces: which background each page region uses and where the theme
  flips (dark hero, cream content, dark footer).
- Type roles with examples: page title, section title, card title, body,
  caption, figures.
- Spacing rhythm: inside a group, between groups, between sections.
- Buttons: one primary per view, when ghost, when a text link.
- Motion: which tokens for which feedback, and the one hero moment.
- Imagery rules from `asset-direction-and-images`: one world, one light.
- Do-nots: gradients on surfaces, gradient text, glows, emoji as icons,
  ALL CAPS labels, decorative numbering, hairline rules everywhere.

## Working in Tailwind

- Put tokens in `:root` and map them in `@theme inline` so utilities like
  `bg-surface`, `text-muted`, `rounded-card` exist; avoid arbitrary values in
  markup (`bg-[#...]`, `mt-[13px]`) except for one-off measurements that
  really are one-off.
- Keep component classes (`.btn`, `.chip`, `.field`) in `@layer components`
  so utilities still win when a caller needs `hidden` or `md:flex`.
- A theme switch is a class on a container that redefines the role aliases;
  components do not know which theme they are in.

## Drift control

- Review new screens by placing them beside two existing ones at the same
  size; if a stranger could tell they were made on different days, find the
  token that was bypassed.
- Grep components for hex colors, `px` values not on the scale, `font-size`
  literals and `transition: all`. Each hit is either a token to add or a
  mistake to fix.
- When a new need arrives (a third accent, a seventh radius), first ask
  whether an existing token can serve; add a token only with a written reason.
- Document deliberate exceptions in the guide; undocumented exceptions are
  bugs.

## Checklist

- [ ] One token file with color roles, type roles, space, radius, elevation, motion and layout
- [ ] Contrast of every text role on every surface written down and passing
- [ ] Primitives built only from tokens, with every state, no outer margins
- [ ] One-page guide covering surfaces, type roles, spacing rhythm, buttons, motion, imagery and do-nots
- [ ] Component classes layered so utilities override them
- [ ] A drift review (side-by-side screenshots plus a literal-value grep) is part of the definition of done for new screens

## See also

- `frontend-design` for the direction the tokens encode.
- `frontend-ui-engineering` for building the components accessibly.
- `unslop` when a system exists but screens have drifted into template defaults.
- `web-design-guidelines` for the interface rules enforced at review.
