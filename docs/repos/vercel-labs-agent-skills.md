# vercel-labs/agent-skills

- **Purpose:** Vercel Engineering's skills for AI agents: React and Next.js
  performance rules, React composition patterns, the Web Interface Guidelines
  as a UI review, React View Transitions, Vercel deployment and cost
  optimization, and a writing-style review.
- **Language / framework:** Markdown rule packs (one SKILL.md plus a `rules/`
  folder per skill), with Node build and test scripts for two of them.
  MIT (stated in README and package.json; no LICENSE file in the repo).
- **Default branch:** main (studied at `5a37a63`, 2026-11-20)
- **Last onboarded:** 2026-12-02 (static read; three skills vendored same day via `scripts/sync-vercel-skills.sh`)

## What it is

| Upstream folder | Skill name | Vendored | What it does |
|-----------------|------------|----------|--------------|
| `react-best-practices` | `vercel-react-best-practices` | yes | 70 rules in 8 categories, prioritized: waterfalls, bundle size, server performance, client fetching, re-renders, rendering, JS, advanced. Each rule is a file with wrong/right examples. |
| `composition-patterns` | `vercel-composition-patterns` | yes | Compound components, lifting state, children over render props, explicit variants, React 19 changes (no `forwardRef`). |
| `web-design-guidelines` | `web-design-guidelines` | yes | Reviews given files against a pinned snapshot of vercel-labs/web-interface-guidelines (`references/command.md`), outputs `file:line` findings. Accessibility, forms, focus, motion, touch, typography. |
| `react-view-transitions` | `vercel-react-view-transitions` | no | React's `<ViewTransition>` API for page transitions. Overlaps GSAP routing; add if a project chooses it. |
| `vercel-optimize` | `vercel-optimize` | no | Cost and performance audit of deployed Vercel projects; ships Node scripts and needs Vercel metrics. |
| `writing-guidelines` | `writing-guidelines` | no | Prose review against Vercel's writing handbook. |
| `react-native-skills`, `deploy-to-vercel`, `vercel-cli-with-tokens` | | no | Out of scope here; `deploy-vercel` is our own. |

Folder names differ from skill names, so our sync copies each into a folder
named after the front-matter `name` and writes an MIT license file with
Vercel as the holder, since upstream ships none.

## How it installs

| Route | Works in cloud sessions? | Notes |
|-------|--------------------------|-------|
| `npx skills add vercel-labs/agent-skills --skill react-best-practices` | Yes if committed | skills.sh CLI |
| `scripts/sync-vercel-skills.sh` (ours) | **Yes** | Pinned commit, Markdown only, manifest `.claude/vercel-skills.manifest`. Edit `SKILLS=(...)` to add a skill. |

## How it fits this engineer

- `vercel-react-best-practices` is the React/Next.js build and review
  reference for storefront work; `performance-optimization` stays the general
  one.
- `vercel-composition-patterns` guides component APIs (configurators, cards,
  option groups) so they do not grow boolean props.
- `web-design-guidelines` is the code-level UI review that pairs with the
  browser pass in `visual-qa-playwright`; `.claude/references/accessibility-checklist.md`
  stays the short list.

## Gotchas

- `vercel-react-best-practices` is large (around 400 KB of rules). The
  SKILL.md is the index; load individual rule files, not the folder.
- `web-design-guidelines` asks for files or a pattern; with none given it asks
  the user. Do not fetch the guidelines from the network; the pinned snapshot
  is the source.
- Rules assume current Next.js (App Router, React 19). Check the target repo's
  versions before applying `react19-*` rules.
- Re-sync shows a large diff; read the categories that changed, not every line.
