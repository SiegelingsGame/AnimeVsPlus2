#!/usr/bin/env bash
# Summarise a change set for writing commit/PR notes.
# Usage: changes.sh            -> working tree (staged + unstaged) vs HEAD
#        changes.sh <base>     -> this branch vs <base> (e.g. main), for PR descriptions
set -euo pipefail

base="${1:-}"
if [[ -n "$base" ]]; then
  if ! git rev-parse --verify --quiet "$base" >/dev/null; then
    git fetch --quiet origin "$base" 2>/dev/null || true
    base="origin/$base"
  fi
  range="$base...HEAD"
  echo "== Commits on this branch ($range)"
  git log --no-merges --format='- %s (%h)' "$range"
  diff_cmd=(git diff --stat=100 "$range")
  files_cmd=(git diff --name-status "$range")
else
  echo "== Working tree vs HEAD"
  git status --short
  diff_cmd=(git diff --stat=100 HEAD)
  files_cmd=(git diff --name-status HEAD)
fi

echo
echo "== Files by area (A=added M=modified D=deleted R=renamed)"
"${files_cmd[@]}" | awk -F'\t' '{
  path = $NF; split(path, parts, "/");
  area = (length(parts) > 1) ? parts[1] : "(root)";
  if (area ~ /^\./ && length(parts) > 2) area = parts[1] "/" parts[2];
  groups[area] = groups[area] "  " substr($1,1,1) " " path "\n"
} END { for (a in groups) printf "%s/\n%s", a, groups[a] }'
if [[ -z "$base" ]]; then
  untracked=$(git ls-files --others --exclude-standard)
  [[ -n "$untracked" ]] && { echo "untracked (new, not yet added):"; echo "$untracked" | sed 's/^/  ? /'; }
fi

echo
echo "== Diff stat"
"${diff_cmd[@]}" | tail -n 40
