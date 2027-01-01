#!/usr/bin/env bash
# After merging: wait for the GitHub Pages deploy and confirm the live site serves main's cache tags and
# the js/css files the last merge changed, byte for byte.
# Usage: bash .claude/skills/gamedeploy/scripts/verify_live.sh [max_seconds=600]
set -uo pipefail
cd "$(git rev-parse --show-toplevel)"
REPO=SiegelingsGame/AnimeVsPlus2; SITE=${SITE:-https://siegelingsgame.github.io/AnimeVsPlus2}
MAX=${1:-600}; git fetch -q origin main
tags() { grep -oE '(js|css)/[A-Za-z0-9_./-]+\.(js|css)\?v=[A-Za-z0-9_.-]+' | sort; }   # hyphens too: css/battle-hud.css
WANT=$(git show origin/main:index.html | tags)
[ -n "$WANT" ] || { echo "ERROR: no cache tags found in main's index.html"; exit 1; }
CHANGED=$(git diff --name-only --diff-filter=d origin/main^1 origin/main -- js css)
stale() { local f; for f in $CHANGED; do   # tags alone can match while an untagged file is still old
  [ "$(curl -s "$SITE/$f?nc=$RANDOM" | git hash-object --no-filters --stdin)" = "$(git rev-parse "origin/main:$f")" ] || echo "$f"; done; }
SHA=$(git rev-parse origin/main)
echo "waiting for Pages deploy of ${SHA:0:7}"
for ((t = 0; t <= MAX; t += 20)); do
  # Two pipelines can publish: the repo workflow "Deploy to GitHub Pages" and GitHub's own "pages build and deployment".
  # Either one succeeding is enough, so judge by what the live site serves and fail only when every run finished.
  run=$(gh api "repos/$REPO/actions/runs?head_sha=$SHA&per_page=10" --jq '[.workflow_runs[] | select(.name|test("[Pp]ages")) | "\(.name): \(.status) \(.conclusion)"] | join("; ")' 2>/dev/null)
  LIVE=$(curl -s "$SITE/index.html?nc=$RANDOM" | tags); OLD='cache tags'
  [ "$LIVE" = "$WANT" ] && OLD=$(stale | tr '\n' ' ')
  if [ -z "$OLD" ]; then echo "LIVE: $SITE matches main (${SHA:0:7}); workflow: ${run:-unknown}"; exit 0; fi
  if [ -n "$run" ] && ! echo "$run" | grep -qE 'queued|in_progress|waiting|pending|success'; then echo "DEPLOY FAILED: $run"; exit 1; fi
  # all runs done (some success) but the CDN may still serve the old index.html for a minute: keep polling until MAX
  echo "  ${t}s: workflow ${run:-not started}; still old: $OLD"; sleep 20
done
echo "TIMEOUT: live site still differs from main after ${MAX}s: $OLD"; diff <(echo "$WANT") <(echo "$LIVE") | head; exit 1
