#!/usr/bin/env bash
# Vendor greensock/gsap-skills (MIT), the official GSAP skills, into
# .claude/skills/ so every session, including cloud sessions that cannot
# install plugins, gets them.
#
# Copies Markdown only and leaves it unmodified so a re-sync is a clean diff:
#   skills/<name>/SKILL.md -> .claude/skills/<name>/SKILL.md
#   LICENSE                -> .claude/skills/<name>/LICENSE
# Our rules for when to use them live in CLAUDE.md, not in the skills.
#
# Usage: scripts/sync-gsap-skills.sh [git-ref]   (default: pinned REF below)
set -euo pipefail

REPO="https://github.com/greensock/gsap-skills"
REF="${1:-aed9cfd}"   # 2026-04-21
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

git clone -q --filter=blob:none "$REPO" "$TMP/src"
git -C "$TMP/src" checkout -q "$REF"
SHA="$(git -C "$TMP/src" rev-parse --short HEAD)"
DATE="$(git -C "$TMP/src" log -1 --format=%cs)"

# Remove what the previous sync vendored (listed in the manifest), then copy.
MANIFEST="$ROOT/.claude/gsap-skills.manifest"
if [ -f "$MANIFEST" ]; then
  grep -v '^#' "$MANIFEST" | while read -r path; do
    [ -n "$path" ] && rm -rf "$ROOT/$path"
  done
fi
{
  echo "# Vendored by scripts/sync-gsap-skills.sh from $REPO @ $SHA ($DATE)"
  echo "# Do not edit these paths by hand; re-run the script."
} > "$MANIFEST"

for dir in "$TMP/src/skills"/*/; do
  name="$(basename "$dir")"
  dest="$ROOT/.claude/skills/$name"
  mkdir -p "$dest"
  (cd "$dir" && find . -name '*.md' -print0 | while IFS= read -r -d '' f; do
    mkdir -p "$dest/$(dirname "$f")"
    cp "$f" "$dest/$f"
  done)
  cp "$TMP/src/LICENSE" "$dest/LICENSE"
  echo ".claude/skills/$name" >> "$MANIFEST"
done

echo "Vendored gsap-skills @ $SHA ($DATE); see $MANIFEST"
