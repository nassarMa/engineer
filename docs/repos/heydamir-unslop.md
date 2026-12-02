# heydamir/unslop

- **Purpose:** A skill that turns vibecoded, AI-looking UI into a designed
  interface with its own character: audit the slop, set a direction from the
  product, then fix the screen in nine ordered passes like a designer's
  redline review. Optional before/after "story video" for sharing.
- **Language / framework:** Markdown (one SKILL.md plus references) and three
  Node ESM scripts (Playwright, ffmpeg). Claude Code plugin; also Codex and
  Google Antigravity. CC BY 4.0 by Damir Sokolovsky (@heydamir).
- **Default branch:** main (studied at `620163e`, 2026-11-15)
- **Last onboarded:** 2026-12-02 (static read; vendored same day via `scripts/sync-unslop.sh`)

## What it is

A design procedure, not a component library. The skill has no opinion about
the stack: it works in Next.js, React, Vue, Svelte, Tailwind or plain HTML
and CSS, on dashboards, apps and landing pages, and even on a live site when
all there is is a URL.

| Piece | File | Role |
|-------|------|------|
| Procedure | `skills/unslop/SKILL.md` | Run order, the nine passes, do-nots, checklist, story video recipe |
| Signs of slop | `references/signs.md` | The audit list: what to look for and where it lives |
| Tokens | `references/tokens.md` | Exact values: 4px spacing scale, tinted neutral ramps, type families, radii, motion |
| Visuals | `references/visuals.md` | Which hero visuals work, prompt recipe for image generation, how to place the image |
| Refs | `references/refs.md` + `refs/*.webp` | Finished examples to learn composition and restraint from |
| Effects | `references/effects.md` | Code treatments, like drawing an image in glyphs |
| RTL | `references/rtl.md` | Rules for Arabic, Persian, Urdu and Hebrew screens; they win over the passes |
| `scripts/snapshot.mjs` | | Saves a live page (or local HTML) as one standalone HTML file plus a screenshot, scrolling first so lazy content loads |
| `scripts/story.mjs` | | Renders the story video: serves the story file on 127.0.0.1, screenshots frames with Playwright, encodes with ffmpeg |
| `scripts/story-path.mjs` | | Path guard for the story server so it only serves files under the story folder |

## How it runs

1. Look at the screen (render it if possible; snapshot a live URL; rebuild a screenshot as HTML).
2. Audit against `signs.md`, one line per sign.
3. Decide how much to change: heavy slop (full process), light slop (polish
   mode, keep the brand), no slop (say so, suggest two or three refinements, stop).
4. Write the five-line direction (product, character, world, moments,
   signature) and **stop for the user's answer** before editing.
5. Nine passes in order: spacing, color, icons, copy, type, layout, details,
   visuals, motion. Finish a pass across the whole screen before the next.
6. Check against the checklist, render again, fix what is left.
7. Report direction, per-pass changes and any image prompt.
8. Story video only when asked.

Hard rules worth remembering: never rename the product, never invent features
or claims, never swap one trend for another (glass, grain, neon, bento), never
fall back to the same look for every product, and never change a good screen
just to make it different.

## How it installs

| Route | Works in cloud sessions? | Notes |
|-------|--------------------------|-------|
| Plugin: `claude plugin install unslop --marketplace heydamir/unslop` | **No**, cloud sessions don't install plugins | Appears as `/unslop` or `/unslop:unslop` |
| Vendor into `.claude/skills/unslop/` | **Yes**, part of the clone | `scripts/sync-unslop.sh`, pinned to a commit; copies SKILL.md, references (incl. images) and the scripts; license to `.claude/references/LICENSE-unslop` |

Upstream warns that a copy in `~/.claude/skills/` or `.claude/skills/`
shadows the plugin; here the vendored copy is the only one, so `/unslop` is
unambiguous.

## How it fits this engineer

- Routed from `CLAUDE.md`: AI-looking UI, or "polish / redesign this screen",
  goes to `unslop`; building a UI from scratch stays with
  `frontend-ui-engineering`. Both can run on one task: build first, then unslop.
- Verification: the `playwright` MCP server and the pre-installed Chromium
  let the agent render the screen before and after, which the skill asks for.
- The snapshot script is a legitimate way to work on a site the user owns but
  whose code is not connected. It fetches the target page and its stylesheets
  only; nothing goes to a third-party service.
- Image generation is optional and not declared in `.mcp.json`. The skill
  itself says to show the prompt and ask before every paid generation.

## Commands

| Task | Command | Notes |
|------|---------|-------|
| Snapshot a live page | `node .claude/skills/unslop/scripts/snapshot.mjs <url> unslop/original.html [--dark\|--light] [--width 1440] [--height 810]` | Also writes `original.live.png`; a local HTML path works in place of the URL |
| Render story video | `node .claude/skills/unslop/scripts/story.mjs unslop-story/story.html unslop-story.mp4 [--wide]` | Needs Playwright + Chromium and ffmpeg; `--play` previews in a window instead |
| Upstream tests | `node --test test/` | Vitest-free, plain `node:test`; not vendored |
| Refresh the vendored copy | `scripts/sync-unslop.sh [ref]` | Re-read the diff before committing |

## Gotchas

- Scripts resolve Playwright from the current working directory's
  `node_modules` or a global install; in this cloud container `require('playwright')`
  works from any directory. They honor `CHROME_PATH` for a custom Chromium.
- `story.mjs` deletes and recreates a `.story-frames/` folder next to the
  story file; keep the story file in its own folder.
- The story page renders at 1440 wide; do not size story elements from `100vh`.
- Reference images are ~1.3 MB of `.webp`; they are part of the skill (the
  model is asked to look at them before the visuals pass), so they are
  vendored on purpose.
- CC BY 4.0: the credit line in SKILL.md and the `unslop by @heydamir` credit
  in story videos must stay in any copy or adaptation.
- Skill content is third-party instructions: re-read the diff on every re-sync.
