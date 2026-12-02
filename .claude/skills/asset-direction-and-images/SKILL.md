---
name: asset-direction-and-images
description: Direct the imagery of a site and ship it fast — what each image must show, how product and food photography is composed and lit so a set reads as one brand, cut-outs for floating ingredients and hero objects, generating or briefing images, and then sizing, formats, lazy loading, priority, placeholders and layout stability so pictures never slow the page. Use when a site needs photos, illustrations or hero visuals, when images look inconsistent or cheap, or when image weight, LCP or layout shift are the problem.
---

# Asset direction and image optimization

Two jobs, one owner. First decide what the pictures are and make them look like
they belong to one product. Then make them cost nothing: right size, right
format, right moment.

## 1. Direction

### Inventory before art

List every image slot on the site with its role, so nothing is generated or
shot twice: hero, category covers, product cards, product detail, ingredients
or objects used as decoration in motion, empty states, about or story, social
preview. For each slot write: subject, aspect ratio, where text sits on it (if
any), light and dark theme needs, and the smallest and largest rendered size.

### One world, one light

- Pick the world from the brand direction (`frontend-design`, or the
  `unslop` direction if the screen is being redesigned): a smash burger joint
  lives near cast iron, paper wrap and neon at night; a bakery near flour,
  linen and morning light. Every image comes from that world.
- One lighting setup across the set: same key direction, same softness, same
  warmth. Mixed lighting is what makes a menu look like stock photos.
- One camera attitude: either all top-down, or all three-quarter at a low
  angle, or all straight-on cut-outs. Product cards especially must match
  each other in angle, scale and crop so the grid reads as a set.
- One background treatment: solid studio tone, a single surface (board,
  marble, tray), or cut-out on transparent. Choose per role, not per image.
- Real texture over gloss: visible sesame seeds, melt, char, crumbs, steam.
  Plastic-looking renders and oversaturated colors read as AI at once.

### Food photography that sells

- Hero shot shows the product at its best moment, slightly larger than life,
  with the layers readable (bun, patty, cheese pull, lettuce) from a low
  three-quarter angle. Steam or a drip is fine; a mess is not.
- Product cards are consistent, centered, same scale, same shadow. A soft
  contact shadow under a cut-out is enough; no drop shadows in every
  direction.
- Keep the garnish honest: show what the customer gets. Props from the world
  (a tray, wrap, a drink) can appear once in a hero, not in every card.
- Color: let the food carry the warm colors and keep backgrounds quiet, in the
  tinted neutrals of the brand palette, so the grid does not fight the food.

### Cut-outs and floating ingredients

For motion (`gsap-*` skills) a hero often needs separate layers: the bun top,
patty, cheese, lettuce, tomato, sesame seeds, a drip.

- One image per layer, same camera, same light, same scale, exported on
  transparent background as WebP (lossy, alpha) or AVIF, with PNG only as the
  source. Give each layer a consistent anchor (center of the product) so they
  stack without nudging.
- Keep the layer count small (five to eight); each is a decoded bitmap on a
  phone.
- Rendered in code with `transform` only; size them with the final composite
  in mind and never scale up beyond their pixel size.

### Getting the images

| Source | When | Notes |
|--------|------|-------|
| The client's real photos | Always first | Ask for originals, not the ones from Instagram. Confirm rights. |
| A photo brief | Real product, budget for a shoot | Hand over the inventory above plus two reference images per role, the lighting note and the aspect ratios. |
| Generated images | Hero scenes, decorative objects, placeholders | Use the prompt recipe in the `unslop` skill's visuals reference. Say what the world is, the light, the lens and the empty space for text. Show the prompt and ask before every paid generation; never generate a picture of a real dish and present it as the real thing on the menu. |
| Stock | Last resort, decorative roles only | Licensed, consistent with the set, never as the product itself. |

Store sources (RAW, PSD, PNG masters) outside the repo. The repo holds only
exported, optimized assets or references to a CDN.

## 2. Optimization

### Formats and sizes

- Serve AVIF with WebP fallback for photos; the framework image component
  does this (`next/image`, `<picture>` elsewhere). Keep PNG for pixel art and
  SVG for logos, icons and simple shapes.
- Export at the largest rendered size times two (for high-density screens),
  and let the pipeline downscale for `srcset`. A card shown at 320 px wide
  needs no 2400 px master in the bundle.
- Quality 70 to 80 for photos is invisible at retina sizes; cut-outs with
  alpha may need 80 to 85 to avoid fringing.
- Budget: hero under 200 KB on mobile, cards under 40 KB each, the whole
  first screen's images under 500 KB. Measure, do not guess.

### Loading

- Exactly one image above the fold is the LCP candidate: the hero. Mark it
  `priority` (`fetchpriority="high"`, no lazy loading), preload it if the
  component does not, and give it `sizes` that match the layout.
- Everything else is `loading="lazy"` with `decoding="async"`. Lazy below the
  fold only; lazy-loading the hero is the most common LCP mistake.
- `sizes` tells the browser what the image will render at; without it the
  browser downloads the largest candidate. Write it from the real layout
  (`(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 480px`).
- Placeholders: a blurred tiny version or a solid dominant color so the box
  is not white while loading. Prefer a color sampled from the image to keep
  the page calm.
- Animated layers are decoded before the animation starts: wait for
  `img.decode()` or the load event, then play, so the entrance never shows a
  half-loaded burger.

### Layout stability

- Every image has `width` and `height` (or `aspect-ratio` on its box) so the
  space is reserved before it loads. Cumulative Layout Shift from images is
  always a missing dimension.
- Cards use a fixed aspect box with `object-fit: cover`; detail pages can use
  `object-fit: contain` on a known ratio.
- Fonts and images do not fight: reserve space for both; see
  `performance-optimization` for the font side.

### Pipeline

- Use the framework's optimizer when deployed on a platform that runs it
  (Next.js on Vercel). For static hosts, pre-generate variants with `sharp`
  in a build script and commit or upload the outputs.
- Remote images need an allow-list of hosts; never a wildcard.
- Name files by content (`smash-classic-card.webp`), not by export number,
  and keep one folder per role.
- Alt text describes what matters for the role: the product name and its
  key visual fact for cards ("Smash Classic burger with double patty and
  melted cheddar"), empty alt (`alt=""`) for purely decorative layers.

## Checklist

- [ ] Image inventory written: every slot with subject, ratio, text area, sizes
- [ ] One world, one light, one camera attitude, one background treatment per role
- [ ] Product cards match in angle, scale, crop and shadow
- [ ] Cut-out layers share camera, light, scale and anchor; five to eight at most
- [ ] Sources and rights confirmed; generated images only where allowed and approved
- [ ] AVIF or WebP, exported at 2x rendered size, within the byte budget
- [ ] Hero is the only priority image; everything else lazy with `sizes` set
- [ ] Every image has dimensions; no layout shift from images
- [ ] Placeholders present; animated layers decoded before the entrance plays
- [ ] Alt text meaningful for content images, empty for decoration

## See also

- `frontend-design` for the brand world the imagery belongs to.
- `unslop` (references/visuals.md) for the generation prompt recipe and hero composition.
- `gsap-timeline` and `gsap-performance` for animating the layers.
- `performance-optimization` and `web-performance-auditor` for measuring LCP and CLS.
