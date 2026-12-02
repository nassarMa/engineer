#!/usr/bin/env bash
# Vendor heydamir/unslop (CC BY 4.0) into this repo so every session,
# including cloud sessions that cannot install plugins, gets the skill.
#
# Copies the skill folder as a whole:
#   skills/unslop/SKILL.md       -> .claude/skills/unslop/SKILL.md
#   skills/unslop/references/**  -> .claude/skills/unslop/references/   (Markdown + reference images)
#   skills/unslop/scripts/*.mjs  -> .claude/skills/unslop/scripts/      (snapshot a live page, render the story video)
#   LICENSE                      -> .claude/references/LICENSE-unslop
# The Codex-only agents/openai.yaml is not vendored.
#
# The scripts are third-party code that runs a headless browser (Playwright)
# and ffmpeg. Read the diff of every re-sync before committing it.
#
# Usage: scripts/sync-unslop.sh [git-ref]   (default: pinned REF below)
set -euo pipefail

REPO="https://github.com/heydamir/unslop"
REF="${1:-620163e}"   # 2026-11-15
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

git clone -q --filter=blob:none "$REPO" "$TMP/src"
git -C "$TMP/src" checkout -q "$REF"
SHA="$(git -C "$TMP/src" rev-parse --short HEAD)"
DATE="$(git -C "$TMP/src" log -1 --format=%cs)"

# Remove what the previous sync vendored (listed in the manifest), then copy.
MANIFEST="$ROOT/.claude/unslop.manifest"
if [ -f "$MANIFEST" ]; then
  grep -v '^#' "$MANIFEST" | while read -r path; do
    [ -n "$path" ] && rm -rf "$ROOT/$path"
  done
fi
: > "$MANIFEST"

DEST="$ROOT/.claude/skills/unslop"
mkdir -p "$DEST/references" "$DEST/scripts" "$ROOT/.claude/references"

cp "$TMP/src/skills/unslop/SKILL.md" "$DEST/SKILL.md"
cp -R "$TMP/src/skills/unslop/references/." "$DEST/references/"
cp "$TMP/src/skills/unslop/scripts/"*.mjs "$DEST/scripts/"
echo ".claude/skills/unslop" >> "$MANIFEST"

cp "$TMP/src/LICENSE" "$ROOT/.claude/references/LICENSE-unslop"
echo ".claude/references/LICENSE-unslop" >> "$MANIFEST"
printf '# heydamir/unslop @ %s (%s) - vendored by scripts/sync-unslop.sh\n' "$SHA" "$DATE" >> "$MANIFEST"

echo "Vendored unslop ($SHA, $DATE)"
