#!/usr/bin/env bash
# Compatibility checks before merging the current branch into main.
# Usage: bash .claude/skills/gamedeploy/scripts/preflight.sh [--quick] [--all-browser]
#   --quick        skip the main-branch baseline run (only report failures, don't classify them)
#   --all-browser  run every tools/*_browser.cjs test, not just the style check + the ones this branch touched
# Exit code: 0 = ready to merge, 1 = blocking problems (listed under BLOCKERS).
set -uo pipefail
cd "$(git rev-parse --show-toplevel)"
QUICK=0; ALLB=0
for a in "$@"; do case "$a" in --quick) QUICK=1;; --all-browser) ALLB=1;; esac; done

BLOCK=(); WARN=(); OK=()
block() { BLOCK+=("$1"); }; warn() { WARN+=("$1"); }; ok() { OK+=("$1"); }
BR=$(git rev-parse --abbrev-ref HEAD)
SCR="${TMPDIR:-/tmp}/gamedeploy.$$"; mkdir -p "$SCR"
trap 'kill $SRV 2>/dev/null; git worktree remove --force "$SCR/main" 2>/dev/null; rm -rf "$SCR"' EXIT
SRV=

echo "== gamedeploy preflight on $BR"
git fetch -q origin main || block "could not fetch origin/main"
BASE=$(git merge-base HEAD origin/main)
CHANGED=$(git diff --name-only "$BASE"...HEAD; git diff --name-only HEAD)
CHANGED=$(echo "$CHANGED" | sort -u | sed '/^$/d')

# 1. Working tree
if [ -n "$(git status --porcelain)" ]; then warn "uncommitted changes: commit them before merging"; else ok "working tree clean"; fi
[ "$(git rev-list --count origin/"$BR"..HEAD 2>/dev/null || echo 1)" = 0 ] || warn "local commits not pushed to origin/$BR"

# 2. Trial merge with main (no files touched)
if out=$(git merge-tree --write-tree --name-only HEAD origin/main 2>&1); then ok "merges cleanly with origin/main ($(git rev-list --count HEAD..origin/main) new main commits)"
else block "merge conflicts with origin/main: $(echo "$out" | sed -n '2,20p' | tr '\n' ' ')  -> git merge origin/main, resolve, re-run"; fi

# 3. JS syntax
bad=0; for f in js/*.js tools/*.js tools/*.cjs; do node --check "$f" 2>"$SCR/err" || { bad=1; block "syntax error in $f: $(head -3 "$SCR/err" | tr '\n' ' ')"; }; done
[ $bad = 0 ] && ok "all js/ and tools/ scripts parse"

# 4. Cache tags: every changed js/css file loaded by index.html needs a new ?v= tag
node - "$BASE" <<'JS' >"$SCR/tags" 2>&1
const { execSync } = require('child_process'); const base = process.argv[2];
const now = require('fs').readFileSync('index.html', 'utf8');
let old = ''; try { old = execSync(`git show ${base}:index.html`).toString(); } catch {}
const changed = execSync(`git diff --name-only ${base} -- js css`).toString().split('\n').filter(Boolean);
const tag = (html, f) => (html.match(new RegExp(f.replace(/[.]/g, '\\.') + '\\?v=([\\w.-]+)')) || [])[1];
for (const f of changed) { const t = tag(now, f); if (t === undefined) continue; if (t === tag(old, f)) console.log(f); }
JS
if [ -s "$SCR/tags" ]; then block "cache tag not bumped in index.html for: $(tr '\n' ' ' <"$SCR/tags")"; else ok "index.html ?v= tags bumped for changed js/css"; fi

# 5. Save version: newGame's v must equal the last migrate() step
NEWV=$(grep -oE "^\s+v: [0-9]+," js/game.js | head -1 | grep -oE "[0-9]+")
MIGV=$(grep -oE "st\.v = [0-9]+" js/game.js | grep -oE "[0-9]+" | sort -n | tail -1)
if [ "$NEWV" = "$MIGV" ]; then ok "save version v$NEWV matches migrate()"; else block "new save is v$NEWV but migrate() ends at v$MIGV"; fi
MAINV=$(git show origin/main:js/game.js | grep -oE "st\.v = [0-9]+" | grep -oE "[0-9]+" | sort -n | tail -1)
[ "${MAINV:-0}" -gt "${MIGV:-0}" ] && block "main's save version v$MAINV is ahead of this branch (v$MIGV): merge main and renumber migrations"

# 6. Docs touched when the code says they should be
has() { echo "$CHANGED" | grep -qE "$1"; }
if has '^js/(engine|data|traits|world|game)\.js$' && ! has '^README\.md$'; then warn "gameplay code changed but README.md didn't: check behaviour/controls docs"; fi
if has '^js/(engine|data|traits|world)\.js$' && ! has '^docs/GODOT_PORT\.md$'; then warn "engine/data changed but docs/GODOT_PORT.md didn't: confirm the port gains no new work"; fi
has '^progress\.md$' || warn "progress.md has no entry for this branch yet"
has '^docs/DEPLOY_LOG\.md$' || warn "docs/DEPLOY_LOG.md has no entry for this deploy yet"
# 6b. Shared AI memory + other agents' instruction files (Codex, Cursor/Grok, Copilot)
has '^docs/AI_MEMORY\.md$' || warn "docs/AI_MEMORY.md not updated for this deploy (Phase 3b)"
MEMV=$(grep -oE 'current version is \*\*v[0-9]+' docs/AI_MEMORY.md 2>/dev/null | grep -oE '[0-9]+')
[ "${MEMV:-x}" = "$MIGV" ] && ok "AI memory save version v$MEMV matches the game" || block "docs/AI_MEMORY.md says save v${MEMV:-?} but the game is v$MIGV"
for f in AGENTS.md .cursor/rules/animevs.mdc .cursor/commands/gamedeploy.md .github/copilot-instructions.md; do
  if [ ! -f "$f" ]; then block "missing agent instructions: $f"
  elif ! grep -q 'AI_MEMORY' "$f" && [ "$f" != .cursor/commands/gamedeploy.md ]; then warn "$f doesn't point at docs/AI_MEMORY.md"; fi
done
if git diff "$BASE"...HEAD -- js/engine.js js/data.js js/traits.js | grep -E '^\+' | grep -q 'Math\.random()'; then block "Math.random() added to a pure module (use the engine RNG)"; fi
if git diff "$BASE"...HEAD -- js/engine.js js/data.js js/traits.js | grep -E '^\+' | grep -qE '\b(document|window\.|localStorage)\b'; then block "DOM/localStorage reference added to a pure module"; fi

# 7. Node tests + simulator, classified against main
run_node() { # dir -> writes "name status" lines
  ( cd "$1" && ls tools/test_*.js | xargs -P "$(nproc)" -I{} sh -c 'timeout 180 node {} >/dev/null 2>&1 && echo "{} pass" || echo "{} FAIL"' | sort
    timeout 300 node tools/simulate.js 1 20 >/dev/null 2>&1 && echo "tools/simulate.js pass" || echo "tools/simulate.js FAIL" )
}
echo "-- node tests (branch)"; run_node . >"$SCR/here"
if [ $QUICK = 0 ]; then
  echo "-- node tests (origin/main baseline)"
  git worktree add -q --detach "$SCR/main" origin/main && run_node "$SCR/main" >"$SCR/main.txt"
fi
while read -r t s; do
  [ "$s" = pass ] && continue
  # Re-run twice: a test that passes on a re-run is flaky (usually an unseeded RNG), not broken by this branch.
  if timeout 180 node "$t" >/dev/null 2>&1 || timeout 180 node "$t" >/dev/null 2>&1; then
    warn "$t is flaky (failed once, passed on re-run): seed it with E.seed(n) and note it in docs/AI_MEMORY.md"; continue; fi
  if [ -f "$SCR/main.txt" ] && grep -q "^$t FAIL" "$SCR/main.txt"; then warn "$t fails here and on main (pre-existing)"
  else block "$t fails (new on this branch)"; fi
done <"$SCR/here"
ok "node tests: $(grep -c pass "$SCR/here") passed of $(wc -l <"$SCR/here")"

# 8. Browser tests (need python3 -m http.server 8765)
if ! curl -s -o /dev/null http://127.0.0.1:8765/index.html; then python3 -m http.server 8765 >/dev/null 2>&1 & SRV=$!; sleep 1; fi
if [ $ALLB = 1 ]; then BT=$(ls tools/*_browser.cjs)
else BT=$( (echo tools/test_arcade_style_browser.cjs; echo "$CHANGED" | grep -E '^tools/.*_browser\.cjs$') | sort -u); fi
# Half the cores: each one also drives a browser that draws in software. What fails in company is run again by itself.
BT=$(for t in $BT; do [ -f "$t" ] && echo "$t"; done); P=$(( $(nproc) / 2 )); mkdir -p "$SCR/b"
echo "$BT" | SCR="$SCR" xargs -P "$(( P > 0 ? P : 1 ))" -I{} sh -c 'timeout 300 node {} >"$SCR/b/$(basename {}).log" 2>&1 && touch "$SCR/b/$(basename {}).ok"; [ -f "$SCR/b/$(basename {}).ok" ] && echo "-- {} pass" || echo "-- {} FAIL"'
for t in $BT; do
  L="$SCR/b/$(basename "$t")"
  if [ -f "$L.ok" ]; then ok "$t passed"
  elif timeout 600 node "$t" >"$L.log" 2>&1; then warn "$t failed beside another test and passed alone"
  else block "$t failed: $(tail -3 "$L.log" | tr '\n' ' ')"; fi
done

echo; echo "== RESULT"
for m in "${OK[@]}"; do echo "  ok    $m"; done
for m in "${WARN[@]}"; do echo "  WARN  $m"; done
for m in "${BLOCK[@]}"; do echo "  BLOCK $m"; done
[ ${#BLOCK[@]} = 0 ] && { echo "READY TO MERGE"; exit 0; } || { echo "NOT READY: fix the BLOCK lines"; exit 1; }
