#!/usr/bin/env bash
# Vendor selected skills from vercel-labs/agent-skills (MIT) into
# .claude/skills/ so every session, including cloud sessions that cannot
# install plugins, gets them.
#
# Only the skills listed in SKILLS are copied, Markdown only, unmodified, so a
# re-sync is a clean diff. Skills with runtime scripts (vercel-optimize) are
# deliberately not vendored. Each skill lands in a folder named after the
# `name` in its front matter (upstream folder names differ, e.g.
# react-best-practices -> vercel-react-best-practices).
#
#   skills/<folder>/**.md -> .claude/skills/<name>/
#   (repo license, MIT)   -> .claude/skills/<name>/LICENSE
#
# Usage: scripts/sync-vercel-skills.sh [git-ref]   (default: pinned REF below)
set -euo pipefail

REPO="https://github.com/vercel-labs/agent-skills"
REF="${1:-5a37a63}"   # 2026-11-20
SKILLS=(react-best-practices composition-patterns web-design-guidelines)
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

git clone -q --filter=blob:none "$REPO" "$TMP/src"
git -C "$TMP/src" checkout -q "$REF"
SHA="$(git -C "$TMP/src" rev-parse --short HEAD)"
DATE="$(git -C "$TMP/src" log -1 --format=%cs)"

# The repo declares MIT in README.md and package.json but ships no LICENSE
# file; write the standard MIT text with the upstream copyright holder.
LICENSE_TEXT="MIT License

Copyright (c) $(date +%Y) Vercel, Inc.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the \"Software\"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED \"AS IS\", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

(Source: https://github.com/vercel-labs/agent-skills, which states MIT in its
README and package.json. Vendored at $SHA.)"

# Remove what the previous sync vendored (listed in the manifest), then copy.
MANIFEST="$ROOT/.claude/vercel-skills.manifest"
if [ -f "$MANIFEST" ]; then
  grep -v '^#' "$MANIFEST" | while read -r path; do
    [ -n "$path" ] && rm -rf "$ROOT/$path"
  done
fi
{
  echo "# Vendored by scripts/sync-vercel-skills.sh from $REPO @ $SHA ($DATE)"
  echo "# Skills: ${SKILLS[*]}. Do not edit these paths by hand; re-run the script."
} > "$MANIFEST"

for folder in "${SKILLS[@]}"; do
  src="$TMP/src/skills/$folder"
  [ -f "$src/SKILL.md" ] || { echo "sync: skills/$folder/SKILL.md missing at $SHA" >&2; exit 1; }
  name="$(sed -n 's/^name:[[:space:]]*//p' "$src/SKILL.md" | head -1)"
  [ -n "$name" ] || { echo "sync: $folder has no name in its front matter" >&2; exit 1; }
  dest="$ROOT/.claude/skills/$name"
  mkdir -p "$dest"
  (cd "$src" && find . -name '*.md' -print0 | while IFS= read -r -d '' f; do
    mkdir -p "$dest/$(dirname "$f")"
    cp "$f" "$dest/$f"
  done)
  printf '%s\n' "$LICENSE_TEXT" > "$dest/LICENSE"
  echo ".claude/skills/$name" >> "$MANIFEST"
done

echo "Vendored ${SKILLS[*]} @ $SHA ($DATE); see $MANIFEST"
