# Codex handoff: towns, quests and world

Paste everything below the line into Codex, with branch `codex/rpg-world-towns-quests` checked out.

---

You are taking over a task on `SiegelingsGame/AnimeVsPlus2`, branch `codex/rpg-world-towns-quests`. Work on this branch; do not start again from `main`.

## The owner's request

Run a three-role loop:

- **Naruto (A)** researches turn-based pixel RPGs (Octopath Traveler II, Chrono Trigger, Final Fantasy Resonance, Fire Emblem: Fortune's Weave and 10–15 more), looking at world design, quests and towns. He reviews our game and writes suggestions in a shared memory file.
- **Sasuke (B)** reviews the suggestions, pushes back, and builds.
- **Sakura (C)** reviews the build. It must score **95/100**. Below that it goes back to Naruto to iterate, then Sasuke, then Sakura again.

These are only role names for the workflow. They are not characters to add to the game.

**Do not change the FAB menu system or the battle system.** That covers the world thumb cluster (`.xcluster`), the hub dock and hub pages, the battle dock and its fab, `js/engine.js`, `js/traits.js`, and the battle renderers and UI.

## Read first

1. `CLAUDE.md` (rules) and `docs/AI_MEMORY.md` (shared memory)
2. `docs/research/TURN_BASED_RPG_STUDY.md`: research, game review, proposals P1–P13 with "Accept when" criteria, Sasuke's push-back (section 7), and an empty section 8 for Sakura

## Where the loop stands

- **Naruto: done.** 18 games, 13 proposals; P1–P6 chosen for this build.
- **Sasuke: built, but stopped by a usage limit before writing his closing report.**
- **Sakura: not started.** There is no score yet.

Built so far:

| | What | Where |
|---|---|---|
| P1 | Goal chip and "Where to?" picker, ★ on the map | `js/journal.js`, `js/explore.js`, `js/game.js` |
| P2 | Townsfolk and house residents react to bosses and quests | `js/town_life.js` |
| P3 | Six different towns with landmarks, in 2D and 3D | `js/town_layouts.js`, `js/town_props.js`, `js/world.js`, `js/world3d.js` |
| P4 | Ten town quests, with ordered steps and `talk` questions | `js/town_quests.js` |
| P5 | 13 short story beats, skippable | `js/town_life.js` |
| P6 | Waystones and readable signs | `js/town_life.js`, `js/game.js` |
| Save | v21 to v22 (`follow`, `ws.visited`), `AVWorld.safeSpot` for old positions | `js/game.js`, `js/world.js` |

Checked so far:

- All 38 `tools/test_*.js` pass. `simulate.js 1 20` runs, and no battle file differs from `main`.
- The older browser suite ran once on a snapshot of this work: 45 of 47 passed. `test_move_arms_browser.cjs` expected save v21 and now expects 22; it passes. `test_move_tree_browser.cjs` timed out once, then passed on this branch and on `main`, so treat it as flaky.
- `test_towns_browser.cjs` passes at 390×844, 375×667 and 844×390. It takes nearly three minutes.
- The full browser suite has not been rerun on the final files. Nothing was tried on a real phone.

## Do this next

1. **Finish Sasuke's part.** Read the whole diff against `main`. Rerun the Node tests and every `tools/*_browser.cjs` test. Add "7.4 What was built" to the study, with any cuts and the reasons.
2. **Be Sakura.** Use a separate agent or a fresh context, so the builder does not grade their own work. Play it at 390×844, 375×667 and 844×390, in 2D and 3D. Score it in section 8:

   | Area | Points |
   |---|---|
   | Towns look and feel different | 20 |
   | Quests and writing | 20 |
   | Finding your way (chip, map, waystones) | 15 |
   | Reactions and story beats | 15 |
   | Mobile layout and paper-arcade look | 10 |
   | Correctness, old saves, tests | 15 |
   | `CLAUDE.md` portability rules | 5 |

   Any change to the FAB menus or battle system, any lost save progress, or any quest that cannot be finished fails the review whatever the score. Every lost point needs a reason and a file or screenshot. Do not raise a score just to end the loop.
3. **Iterate below 95.** Naruto turns the findings into a short ranked fix list, Sasuke pushes back and fixes, Sakura scores again. Keep each round in the study.

Look hard at these, seen in the screenshots but not investigated:

- Town names overlap on the World map (Starfall Sanctum, Neon Harbor, Rimehold).
- Neon Harbor in 3D is very dark at the gate, and a tree hides the crane and quay.
- In 3D, Gloamhaven's bell is hard to make out from the gate.
- Toasts cover the Menu and Bag buttons. Check whether `main` does this too. If it does, report it and leave it alone.

## Rules that are easy to break

- New characters, quests, dialogue and art must be original to this world. The reference games give design lessons only; copy no names, text, maps or art.
- Rules and content stay in pure modules that run in Node. Game logic uses the engine's RNG, never `Math.random()`.
- Every existing Willowmere quest site and older world site keeps its coordinates (`tools/test_towns.js` checks).
- Regions can be played in any order. Never write that a pass "opens".
- Change the `?v=` tag in `index.html` for every edited JS or CSS file.
- Never weaken or skip a test to make it pass. Compare failures with `main` before calling them old.
- P7–P13 are deferred. Do not start them before the build scores 95.

## Commands

```bash
python3 -m http.server 8765 &
for t in tools/test_*.js; do node "$t" || echo "FAIL $t"; done
node tools/simulate.js 1 20
node tools/test_towns_browser.cjs          # TOWN_SCREENSHOTS=dir saves screenshots
node tools/test_arcade_style_browser.cjs
```

If Playwright has no bundled browser, set `CHROMIUM_PATH` and `PLAYWRIGHT_MODULE`.

## Finish

Commit to this branch with notes in the `change-notes` format, including the **Godot impact** line. Update the draft pull request, `docs/AI_MEMORY.md` and `progress.md`. Do **not** merge or deploy until the owner says "merge and deploy".

Report the final score, what each round changed, exact test results and anything still weak.
