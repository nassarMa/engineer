# anthropics/claude-plugins-official

- **Purpose:** Anthropic's official Claude Code plugin marketplace: one folder
  per plugin under `plugins/`, each with a `.claude-plugin/plugin.json` and
  usually `skills/<name>/SKILL.md`, sometimes agents, commands and hooks.
- **Language / framework:** Markdown skills and JSON manifests; some plugins
  ship scripts. Apache-2.0 at the repo level; individual plugins may carry
  their own LICENSE (frontend-design points to a `LICENSE.txt`).
- **Default branch:** main (vendored from `fa4eb54`, 2026-11-03; upstream was at `9555ab2`, 2026-12-01 when last checked)
- **Last onboarded:** 2026-12-02 (static read; two plugins' skills vendored via `scripts/sync-official-plugin-skills.sh`)

## What we take from it

| Plugin | Skill | Why |
|--------|-------|-----|
| `claude-code-setup` | `claude-automation-recommender` | Recommends hooks, subagents, skills and MCP servers for a repo; run by `onboard-repo` |
| `frontend-design` | `frontend-design` | Distinctive visual identity: aesthetic direction, typography, palette, composition that does not read as a template. The "look" step for storefront and landing-page work |

The sync copies Markdown and the plugin LICENSE only, never scripts or hooks,
and leaves files unmodified. Add a plugin by appending its folder name to
`PLUGINS=(...)` in the script and re-running it at the pinned ref.

## frontend-design in one paragraph

Act as the design lead who gives each client an identity nobody mistakes for
another's: ground choices in the subject matter, make opinionated decisions
about palette, type and layout, take justified aesthetic risk, and avoid the
defaults every template shares. It is about direction and taste, not
implementation; `frontend-ui-engineering` builds it, `unslop` repairs a screen
that already went wrong, and `ux-interaction-design` decides the flow
underneath.

## How it installs

| Route | Works in cloud sessions? | Notes |
|-------|--------------------------|-------|
| `/plugin install frontend-design@claude-plugins-official` | No, cloud sessions don't install plugins | Fine on a desktop |
| `scripts/sync-official-plugin-skills.sh` (ours) | **Yes** | Pinned commit, manifest `.claude/official-plugin-skills.manifest` |

## Gotchas

- The marketplace moves quickly; a ref bump can change
  `claude-automation-recommender` as well as `frontend-design`. Read both
  diffs before committing a re-sync.
- Plugin skills sometimes assume plugin-only features (hooks, bundled
  commands). The two vendored here are plain skills and work as files.
- `frontend-design` and `unslop` both reject "AI-looking" defaults; they are
  not duplicates. One starts from nothing, the other from a screen that exists.
