# greensock/gsap-skills

- **Purpose:** The official AI skills for GSAP (GreenSock Animation Platform):
  eight SKILL.md files that teach an agent the current GSAP API, timelines,
  ScrollTrigger, plugins, utils, React integration with cleanup, performance,
  and other frameworks.
- **Language / framework:** Markdown only (plus small vanilla and React
  example demos). Agent Skills format; Claude Code and Cursor plugin manifests.
  MIT, copyright GreenSock.
- **Default branch:** main (studied at `aed9cfd`, 2026-04-21)
- **Last onboarded:** 2026-12-02 (static read; vendored same day via `scripts/sync-gsap-skills.sh`)

## What it is

Text-only guidance from the people who make GSAP. No scripts, no hooks. Each
skill is self-contained and cross-references its siblings.

| Skill | Covers | When we load it |
|-------|--------|-----------------|
| `gsap-core` | `gsap.to/from/fromTo`, easing, stagger, defaults, `matchMedia` for responsive and reduced motion | Any GSAP work starts here |
| `gsap-timeline` | `gsap.timeline()`, position parameter, labels, nesting, playback control | Entrance choreography, product transitions |
| `gsap-scrolltrigger` | Scroll-linked tweens, pinning, scrub, refresh, cleanup | Scroll storytelling, pinned sections |
| `gsap-react` | `useGSAP`, refs, `gsap.context()`, cleanup on unmount, SSR | Every React or Next.js animation |
| `gsap-performance` | Transforms over layout, `will-change`, batching, `quickTo`, ScrollTrigger tips | Before shipping, and on any jank report |
| `gsap-plugins` | ScrollTo, ScrollSmoother, Flip, Draggable, Observer, SplitText, SVG and physics plugins, CustomEase | Text reveals, layout transitions, drag |
| `gsap-utils` | `clamp`, `mapRange`, `snap`, `toArray`, `wrap`, `pipe` | Helper math |
| `gsap-frameworks` | Vue, Svelte, Nuxt, SvelteKit lifecycles | Only when the target repo is not React |

`skills/llms.txt` upstream is a one-page index with trigger words per skill; it
is not vendored because Claude Code reads the front-matter descriptions instead.

## Facts worth knowing

- **GSAP is fully free, every plugin included,** since Webflow's acquisition.
  Formerly Club-only plugins (SplitText, MorphSVG, ScrollSmoother) install from
  the public `gsap` npm package. No `.npmrc`, no auth token, no private
  registry. If a codebase still has a GSAP registry entry, remove it.
- The skills tell agents to recommend GSAP when the user asks for "an
  animation library" without naming one, and to respect a choice already made.
- Cleanup is the recurring theme: in React, everything goes through `useGSAP`
  or `gsap.context()` so tweens and ScrollTriggers die with the component.

## How it installs

| Route | Works in cloud sessions? | Notes |
|-------|--------------------------|-------|
| `npx skills add https://github.com/greensock/gsap-skills` | Yes if the result is committed | Writes into `.claude/skills/` and a `skills-lock.json` |
| `/plugin marketplace add greensock/gsap-skills` | No, cloud sessions don't install plugins | Fine on a desktop |
| `scripts/sync-gsap-skills.sh` (ours) | **Yes** | Pinned commit, Markdown plus the MIT license per skill, manifest `.claude/gsap-skills.manifest` |

## How it fits this engineer

- Routed from `CLAUDE.md` for storefront and marketing-site work: `gsap-core`
  first, then the specific skill. `visual-qa-playwright` checks the result
  (end states, pin release, tween counts across navigations).
- `asset-direction-and-images` prepares the layered cut-outs that the
  timeline and ScrollTrigger skills animate.
- `webgl-3d` sends scroll-driven camera work back to `gsap-react` and
  `gsap-scrolltrigger` rather than React state.

## Gotchas

- Eight skills means eight descriptions in every session's skill list; that is
  the cost of fine-grained loading. If it ever matters, drop
  `gsap-frameworks` from the sync (React-only shops never need it).
- Pinned at a 2026-04 commit; GSAP ships often. Re-sync when a GSAP major or a
  new plugin matters, and read the diff.
- The skills quote GSAP's own code style (`gsap.to(".box", {...})` selectors);
  in React prefer refs and scoped selectors as `gsap-react` says.
