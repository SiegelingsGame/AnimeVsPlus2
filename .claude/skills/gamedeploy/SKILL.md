---
name: gamedeploy
description: Merge and deploy ANIME VS+ to GitHub Pages safely. Writes reflective push notes (docs/DEPLOY_LOG.md), updates the .md docs (README, GODOT_PORT, progress.md), refreshes code comments and hand-off notes for future local changes, keeps the shared AI memory (docs/AI_MEMORY.md) and the other agents' instructions (AGENTS.md for Codex, .cursor/rules + .cursor/commands for Cursor/Grok, .github/copilot-instructions.md) current, runs compatibility checks (trial merge with main, cache tags, save version, pure-module rules, tests against a main baseline) and only then merges, deploys and verifies the live site. Use when the user says "merge and deploy", "ship it", "deploy", or types /gamedeploy.
---

# gamedeploy: notes → docs → checks → merge → verify

Run the phases in order. **Stop before Phase 4 if the preflight reports any BLOCK line** and tell the user what blocks it.
Never skip, disable or loosen a test to get a green preflight.

Repo facts:
- Repo: `SiegelingsGame/AnimeVsPlus2`.
- Working branch: the current `claude/*` branch.
- Live site: https://siegelingsgame.github.io/AnimeVsPlus2/
- Pages deploys on every push to `main` (`.github/workflows`).
- Only `gh api` REST works (no `gh pr`).

## Phase 0: Gather the facts

```bash
git fetch origin main
bash .claude/skills/change-notes/scripts/changes.sh main   # commits, files by area, diff stat vs main
git diff origin/main...HEAD                                # read it; don't write notes from memory
gh api "repos/SiegelingsGame/AnimeVsPlus2/pulls?head=SiegelingsGame:$(git branch --show-current)&state=open" --jq '.[0] | {number, title, draft, head: .head.sha}'
```

If there's no open PR for the branch, push and open a draft PR first. Write its notes with the `change-notes` skill.

## Phase 1: Push notes to reflect on (`docs/DEPLOY_LOG.md`)

Add a new entry at the **top** of `docs/DEPLOY_LOG.md`, under the file's intro. Create the file if it's missing, using the intro in the template below. The entry is a short look back, not a copy of the PR:

```markdown
## YYYY-MM-DD · PR #N · <one-line title>
**Shipped:** 2–5 bullets in player terms (what someone playing will notice).
**Compatibility:** save version (vN, migration?), cache tags bumped, data/tuning tables touched, balance shift (sim numbers if they moved).
**Checks:** what passed; what failed and why it's pre-existing; what wasn't run.
**Reflect:**
- What went well / what was harder than expected (one line each, honest).
- Risks to watch after release (e.g. balance, old saves, small phones).
**Next time:** concrete follow-ups or ideas the user mentioned but didn't ask for yet.
```

Keep it to about 15 lines. Use dates from `date +%F`. Include sim numbers only if you ran the sim.

## Phase 2: Update the .md files

Check each file and edit only what this branch makes stale:

| File | Update when |
|---|---|
| `README.md` | Behaviour, controls, UI layout, tuning numbers or currencies changed. Fix any sentence the branch made wrong; grep for removed feature words. |
| `docs/GODOT_PORT.md` | Engine, data, save fields or events changed, or new web-only work appeared (e.g. a CSS trick the port must redo). |
| `progress.md` | Always. Add a newest-first entry in its existing format: `Latest request (date, topic): …`, then `Implementation:` and `Verification:` bullets. |
| `CLAUDE.md` / `AGENTS.md` | Only if a project rule or workflow changed. Never casually. |

Then grep for leftovers that point at removed or renamed things:

```bash
git diff origin/main...HEAD | grep -E '^-' | grep -oE '\b[a-zA-Z_]{6,}\b' | sort -u > /tmp/removed_words   # skim, then:
grep -rn "<old name or phrase>" js css README.md docs progress.md
```

## Phase 3: Comments and notes for future local changes

Review the diff as the next person who edits it locally.

1. **Stale comments:** comments above changed code that now describe old behaviour get fixed or deleted.
2. **Missing why-comments:** add one short comment where the code isn't self-explanatory, such as:
   - a tuning hook;
   - an ordering dependency;
   - a save field's meaning;
   - a number that lives in data.
   Say *why*, not what.
3. **`// Godot:` comments:** any web-only trick in a presentation file (CSS hacks, canvas/three.js tricks, DOM measuring) gets one saying what it maps to in Godot (CLAUDE.md rule 8).
4. **Data tables:** new keys in `js/data.js` get a one-line comment with units and what reads them.
5. **Tests:** if a test changed expectations, its comment says why (e.g. "already equipped on learning").
6. **Hand-off notes:** add any non-obvious gotchas for local work to the progress.md entry under a `Notes for next change:` line, for example:
   - "the arms list sizes itself from `[data-fit]`; changing row padding changes rows per page";
   - "test X times out on main too".

## Phase 3b: Shared AI memory and other agents' instructions

Other AIs work on this repo locally: Codex, Cursor (Grok, GPT or Claude), and Copilot. They learn the project from these files, so every deploy keeps them true.

| File | Read by | Keep current |
|---|---|---|
| `docs/AI_MEMORY.md` | everyone | See the list below. |
| `AGENTS.md` | Codex (and Cursor, Copilot agents) | Reading order, musts, deploy pointer. Edit only when a rule or workflow changed. |
| `.cursor/rules/animevs.mdc` (`alwaysApply`) | Cursor, any model | Short reminders. They must match CLAUDE.md and AGENTS.md. |
| `.cursor/commands/gamedeploy.md` | Cursor `/gamedeploy` | Phase list. Update it if this skill's phases change. |
| `.github/copilot-instructions.md` | Copilot | The same reminders, shortened. |
| `CLAUDE.md` | Claude Code (and everyone, via AGENTS.md) | The rules. Change only with a real rule change. |

In `docs/AI_MEMORY.md`:
- bump **Last updated**;
- add one line to the **Session log**, and trim it to about 10 lines;
- update **Current systems** for what shipped;
- update **Where things live** if files moved or were added;
- update **Conventions that bite** if a new trap appeared;
- update **Known pre-existing issues**: add the preflight's pre-existing failures and remove fixed ones;
- keep the **save version** equal to the game's (preflight checks it);
- record any new owner preference you learned.

Keep every file short and consistent. If one rule changes, change it in all of them in the same commit.
Never put secrets, emails or session URLs in these files.

Commit Phases 1–3b together in the `change-notes` format. Include the **Godot impact** line and the session's attribution trailers. Push.

## Phase 4: Compatibility preflight

```bash
bash .claude/skills/gamedeploy/scripts/preflight.sh            # full: trial merge, tags, save version, rules, node tests vs main baseline, style check
bash .claude/skills/gamedeploy/scripts/preflight.sh --all-browser   # add when UI/rendering changed broadly
```

It checks:
- clean, pushed tree;
- a trial merge with `origin/main` (conflicts block);
- `node --check` on every script;
- a new `?v=` tag in `index.html` for every changed js/css file;
- the new-save `v` matching the last `migrate()` step and not behind main;
- no `Math.random()`, DOM or `localStorage` added to pure modules;
- docs touched;
- the shared memory updated, its save version matching the game's, and every agent instruction file present and pointing at the memory;
- every `tools/test_*.js` and `simulate.js 1 20`, with each failure marked **pre-existing** (it also fails on main) or **new**;
- the paper-arcade style test, plus any browser tests the branch touched.

Handle the result:
- **BLOCK:** fix it, commit, push and rerun. For a merge conflict, run `git merge origin/main`, resolve the conflict and keep both sides' intent. Save migrations get renumbered after main's. Then rerun.
- **WARN:** fix it, or explain it in the deploy log's **Checks** line.
- UI changed: also take Playwright screenshots of the changed screens on iPhone 13 and iPhone SE and look at them.

## Phase 5: Merge and deploy

```bash
N=<pr number>; SHA=$(git rev-parse HEAD)
gh api -X POST repos/SiegelingsGame/AnimeVsPlus2/pulls/$N/ccr/ready_for_review
gh api -X PUT repos/SiegelingsGame/AnimeVsPlus2/pulls/$N/merge -f merge_method=merge -f sha=$SHA --jq .merged
bash .claude/skills/gamedeploy/scripts/verify_live.sh          # waits for the Pages workflow, compares live ?v= tags to main
git fetch origin main && git checkout -B "$(git branch --show-current)" origin/main && git push --force-with-lease origin HEAD
```

- If the merge is refused because the head moved, rerun Phase 4 on the new head. Never force it.
- If `verify_live.sh` fails, read the workflow run's logs (`gh api repos/…/actions/runs/<id>/jobs`) and report. Don't push fixes to `main` directly.

## Phase 6: Report

Tell the user in a few lines:
- the PR number and that it's merged;
- that the live site serves the new tags;
- the headline of the deploy-log entry: what shipped, the risks to watch, and the next-time ideas;
- any pre-existing test failures still around.
