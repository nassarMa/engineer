# Engineer

A Claude Code agent configured to design and build solutions to software
problems: it frames the problem, designs options, implements in the target
repo, tests, reviews, and ships.

## Layout

| Path | What it is |
|------|------------|
| `CLAUDE.md` | The agent's operating manual: process and engineering standards |
| `.claude/agents/` | Specialists: `architect`, `implementer`, `researcher`, plus `code-reviewer`, `test-engineer`, `security-auditor`, `web-performance-auditor` from agent-skills |
| `.claude/skills/` | Our workflows (`design-solution`, `implement-task`, `onboard-repo`, `research`, `codebase-graph`, `deploy-vercel`, `skill-retro`) plus the 25 engineering-process skills vendored from [agent-skills](https://github.com/addyosmani/agent-skills), `claude-automation-recommender` from Anthropic's [claude-code-setup](https://github.com/anthropics/claude-plugins-official/tree/main/plugins/claude-code-setup) plugin, and `unslop` from [heydamir/unslop](https://github.com/heydamir/unslop) to turn AI-looking UI into a designed one |
| `.claude/commands/` | Lifecycle commands from agent-skills: `/spec` `/plan` `/build` `/test` `/constraints` `/review` `/webperf` `/code-simplify` `/ship` |
| `.claude/references/` | Shared checklists (definition of done, testing, security, performance, accessibility, observability, orchestration) |
| `.claude/settings.json` | Permission allow/deny rules |
| `.mcp.json` | External tools (MCP servers): Exa search, Playwright browser, graphify graph |
| `scripts/` | Helper scripts: Vercel CLI wrapper, Playwright and graphify MCP launchers, graphify build, video watcher, Headroom launcher, skill syncs (agent-skills, unslop) |
| `templates/` | Design doc and repo-notes templates |
| `docs/designs/` | Designs the agent has produced |
| `docs/repos/` | What the agent knows about each connected repo |
| `docs/skill-observations/` | What `skill-retro` learned from sessions, pending or applied |
| `docs/connecting-tools.md` | How to add tools and repos |
| `apps/brain-dashboard/` | Live dashboard of this repo (contents, route, map of links, health): https://engineer-brain-chi.vercel.app |

## Using it

Open a Claude Code session in this repo and describe the problem, e.g.:

- "Design a rate limiter for the API in `owner/service`." → `design-solution`
- "Implement the agreed design." → `implement-task`
- "Onboard `owner/repo`." → `onboard-repo`
- "How does library X handle retries? What are people saying about Y?" → `research`
- "This dashboard looks AI-generated, make it look designed." → `unslop`

## Internet access

The `research` skill gives the agent free, keyless access to web search
(Exa), page reading (Jina Reader), GitHub, YouTube transcripts, RSS, and
developer communities, with fallback chains per source. The routing idea is
adapted from [Agent Reach](https://github.com/Panniantong/agent-reach);
see `docs/repos/panniantong-agent-reach.md` for the full project and how
to install it on a desktop for login-backed platforms.
