# Merge readiness: the rebuild branch into main

Checked 2026-12-31 at commit `432ac83` of `claude/sharp-feynman-98fn81`, against `origin/main` at `70bdfc1` (fetched the same day).
Nothing was fixed, pushed, merged or deployed for this report.

**Verdict: not ready.** The branch conflicts with main in 11 files and 5 browser tests are broken by the branch itself.

The branch has moved since: 14 later commits (the original-roster names and looks, three worktree merges) are **not** covered here.
Some of them change browser tests, so rerun the tables below on the new tip before acting on them.

## Where the branch stands

| Measure | Value |
|---|---|
| Commits on the branch that main lacks | 61 |
| Commits on main that the branch lacks | 91 |
| Merge base | `0878ed8` |
| Local commits not on `origin/claude/sharp-feynman-98fn81` | 137 (the remote branch is stale: 184 behind main) |
| Branch diff from the merge base | 71 files, +7,625 / −418 (37 in `js/`, 21 in `tools/`, 10 in `docs/`) |
| Main diff from the merge base | 113 files, +5,583 / −788 |
| Art in the branch diff | none: no file under `assets/` changed at `432ac83` |

## Blockers

### 1. The trial merge conflicts in 11 files

`git merge --no-commit --no-ff origin/main`, then aborted. `preflight.sh` would BLOCK on this.

| File | Hunks | What collides |
|---|---|---|
| `js/game.js` | 3 | Branch's `watchDoor` / `freeBoggrin` / `arriveInFive` flow against main's `watchPortal`; the pre-battle footer (branch's forced fights against main's Run button). The largest hunk is 69 lines. |
| `js/portal_cinematic.js` | 4 | Both sides rewrote the portal film: branch adds `guests` and the cord to the hero, main borrows the live Explorer (`view`) and rebuilds the rift per scene. |
| `js/world3d.js` | 7 | Branch's Bastion and five-worlds models, islands and south road against main's `seen()` film culling, `skyline` / `clouds` / `gloom` surrounds, see-through cutouts and road ruins. |
| `js/explore.js` | 1 | Both changed how an object reappears after `isGone` flips (21 lines). |
| `js/data.js` | 2 | Branch's `NEW_TRAITS` table lands where main added data; the interaction verb row (branch adds `bastion: 'Look'`, main changes `village` to `Enter`). |
| `js/battle3d.js` | 1 | One render line: branch's `dressing.look` against main's `location.look` plus `sky.tick`. |
| `index.html` | 6 | Script tags: different `?v=` values on the same files, and each side added scripts the other lacks. |
| `tools/test_portal_scene_browser.cjs` | 2 | Both rewrote the test for their own version of the portal film (88-line hunk). |
| `docs/AI_MEMORY.md` | 2 | "Last updated" line and the portal-cinematic notes. |
| `docs/GODOT_PORT.md` | 1 | Both appended port notes at the same place. |
| `progress.md` | 1 | Both added newest-first entries (223 lines on the branch side). |

`js/engine.js`, `js/traits.js`, `js/world.js`, `js/town_life.js`, `js/town_talk.js` and `README.md` were changed on both sides and merged without conflict. They still need a read, since nothing tested the merged result.

### 2. Five browser tests are broken by the branch

They pass at the merge base and on main, and fail on the branch twice (once alone). Neither the branch nor (except one) main touched the test files.

| Test | First error on the branch |
|---|---|
| `test_battle_format_browser.cjs` | `locator.click: Timeout 30000ms` waiting for `[data-start-tower="tale"]` |
| `test_companion_stories_browser.cjs` | `12 !== 9`: the test expects 9 companion stories, the branch has 12 |
| `test_move_tree_browser.cjs` | `Error: Brawler subclass is missing` |
| `test_reward_recovery_browser.cjs` | `locator.click: Timeout 30000ms` |
| `test_souls_journey_browser.cjs` | `locator.selectOption: Timeout 30000ms` (main also edited this test) |

The companion count looks like intended new content with a stale expectation; the other four need someone to look.

### 3. Cache tags after the merge

At `432ac83` every changed js/css file has a new `?v=` tag, against both the merge base and main. That stops being true once main is merged:

- These 11 files changed on both sides, so the merged file matches neither tag and needs a fresh one: `js/battle3d.js`, `js/data.js`, `js/engine.js`, `js/explore.js`, `js/game.js`, `js/portal_cinematic.js`, `js/town_life.js`, `js/town_talk.js`, `js/traits.js`, `js/world.js`, `js/world3d.js`.
- Main added 13 files the branch's `index.html` does not load; the `index.html` resolution must keep their tags: `js/battle_locations.js`, `js/battle_sky.js`, `js/emblem_data.js`, `js/emblems.js`, `js/gloam_props.js`, `js/harbor_props.js`, `js/path_titles.js`, `js/road_props.js`, `js/rumors.js`, `js/star_props.js`, `js/village_props.js`, `js/village_talk.js`, `js/vs_data.js`.

## Non-blockers

### Failures that merging main should clear (7)

These fail on the branch and at the merge base, and pass on main: main fixed them after the branch was cut.

| Test | First error on the branch |
|---|---|
| `test_abyss_browser.cjs` | `right flank prompts Roll Stop for mystery floor` |
| `test_abyss_descent_browser.cjs` | `waitForSelector: Timeout 45000ms` for `#abyss-act` |
| `test_abyss_roots_browser.cjs` | `page.click: Timeout 30000ms` on `[data-upgrade=eternal]` |
| `test_one_piece_areas_browser.cjs` | `an old save stands where it stood` |
| `test_place_chip_browser.cjs` | `waitForFunction: Timeout 15000ms` |
| `test_world_areas_browser.cjs` | `it is brought up to v23 (main added ws.mapSeen in PR #124)` |
| `test_world_map_browser.cjs` | `390x844: the map reopens at once` |

`test_place_chip`, `test_world_areas_browser` and `test_world_map_browser` were reported as failing on main. They pass on main now.

### Failures already on main (13 browser, 1 Node)

| Test | First error (branch) |
|---|---|
| `test_universe_select.js` (Node) | deep-equal fails: an unexpected `battleView: ['classic','vs','action']` setting. Fails at the merge base too. |
| `test_arcade_aisle_browser.cjs` | `page.click: Timeout 30000ms` |
| `test_campaign_browser.cjs` | `page.click: Timeout 45000ms` |
| `test_card_discovery_browser.cjs` | `page.click: Timeout 30000ms` (main: `null.textContent`) |
| `test_fab_docks_browser.cjs` | `page.click: Timeout 60000ms` (main: a deep-equal assertion) |
| `test_intro_browser.cjs` | `locator.waitFor: Timeout 30000ms` |
| `test_landing_settings_browser.cjs` | `without a save there is no Continue` |
| `test_menu_navigation_browser.cjs` | Escape test: `.uni-tile` never visible |
| `test_mobile_stability_browser.cjs` | `TypeError: Cannot read properties of null (reading 'map')` |
| `test_region_services_browser.cjs` | assertion: falsy value |
| `test_roster_browser.cjs` | `Roster needs review` |
| `test_scenario_missions_browser.cjs` | `locator.selectOption: Timeout 30000ms` |
| `test_training_room_browser.cjs` | `locator.waitFor: Timeout 30000ms` |
| `test_world_quests_browser.cjs` | deep-equal assertion |

Confirmed from the earlier reports: `test_universe_select` and `test_world_quests_browser` do fail on main.

### A main-side failure that arrives with the merge

`tools/test_world_areas.js` (Node) passes on the branch and at the merge base, and fails on main twice: `3 !== 0` at line 271, after "finalnotice/arrears at level 24 is won 49% of the time by the party wall, untrained". It is a balance check, so expect it to fail on the merged branch.

### Slow or load-sensitive browser tests

These failed or timed out while two tests shared a busy 4-core machine, and passed when run alone:

| Test | Time alone |
|---|---|
| `test_freed_join_browser.cjs` at 1280 | 488 s: over the 6-minute limit twice, passed with a longer one |
| `test_ending_browser.cjs` at 1280 | 312 s |
| `test_world_rock_browser.cjs` | 314 s |
| `test_freed_join_browser.cjs` at 390 | 255 s |
| `test_prologue_browser.cjs` at 390 | 239 s |
| `test_combat_tutorial_browser.cjs` | 198 s |
| `test_portrait_arcade_browser.cjs` | 96 s |

`preflight.sh` gives a browser test 300 s beside others and 600 s alone, so the first three will be reported as "failed beside another test and passed alone".

### Other checks

- **Save version:** v25 on the branch, on main and at the merge base. `migrate()` ends at `st.v = 25` and still carries the v23 → v24 → v25 steps. Neither side added a step, so there is nothing to renumber. The branch's new save fields have no version step; I confirmed only that `ws.keys` has a default in `migrate()`.
- **AI memory:** `docs/AI_MEMORY.md` says v25, matching the game.
- **Pure modules:** `js/data.js`, `js/ending.js` and `js/five_worlds_data.js` have no `document`, `localStorage` or `Math.random`. `js/engine.js` has two `Math.random` calls (the default seed and the id generator); main has the same two and the branch added none. The one hit in `js/traits.js` is a comment. `preflight.sh` checks only engine, data and traits, not the two new pure files.
- **Remote branch:** the 137 unpushed commits mean `preflight.sh` will warn until the branch is pushed, and there is no open PR to merge.

## Test results at `432ac83`

| Suite | Result |
|---|---|
| Node tests (`tools/test_*.js`, 75 files) | 74 pass, 1 fails (`test_universe_select.js`, already on main) |
| `node tools/simulate.js 1 20` | exit 0 |
| `node tools/build_original_roster.js --check` | exit 0 |
| Browser tests (115 files, 123 runs) | 98 pass, 25 fail: 5 new, 7 cleared by main, 13 already on main |

The four named tests:

| Test | 390 | 1280 |
|---|---|---|
| `test_ending_browser.cjs` | pass (189 s) | pass alone (312 s); timed out at 360 s under load |
| `test_freed_join_browser.cjs` | pass alone (255 s); timed out under load | pass at 488 s; over the 6-minute limit twice |
| `test_five_worlds_browser.cjs` | pass | pass |
| `test_arcade_style_browser.cjs` | pass (no WIDTH option) | — |

`test_bastion`, `test_reunion`, `test_sister_scenes` and `test_unbound` pass at both widths. `test_prologue` passes at 1280, and at 390 when alone.

Main has 76 Node tests. Five are only on the branch (`test_bastion`, `test_ending`, `test_five_worlds`, `test_new_traits`, `test_outskirts`) and six only on main (`test_emblems`, `test_path_titles`, `test_roads`, `test_rule_text`, `test_rumors`, `test_run_away`).

## What was not run, and why

- **The merged result.** The trial merge conflicts, so no test ran on branch-plus-main. Every result above is for the branch alone.
- **The 14 commits after `432ac83`.** The task fixed the commit.
- **`preflight.sh` and the gamedeploy skill.** Read only, as instructed. The checks above repeat its steps by hand.
- **Port 8765 for the main run.** Another agent's server held it, serving a different worktree. I served this branch on 8812 and 8813 through `GAME_URL`. `test_sky_browser.cjs` and `test_willowmere_browser.cjs` hard-code 8765, so they ran once at the end when it was free (both pass).
- **A solo rerun of main's 13 failures.** They ran once on main, beside one other test. A slow one could be load rather than a real failure.
- **Phone screenshots** (iPhone 13 / SE) of changed screens.

## Suggested order for landing

Staged, in three steps. One large merge is not possible today: it conflicts, and the two sides rewrote the same portal film.

1. **Bring main into the branch first, with no new features.**
   - Resolve the 11 conflicts. Start with `js/portal_cinematic.js`, `js/game.js` and `tools/test_portal_scene_browser.cjs`, which must be decided together: `watchDoor` and `watchPortal` are two designs for one scene.
   - Give the 11 both-sides files fresh `?v=` tags and keep main's 13 new script tags.
   - Rerun everything. The 7 "cleared by main" failures should pass; `tools/test_world_areas.js` will likely start failing.
2. **Fix the 5 branch-made failures** (or update the expectation where the content change is intended, as with the 12 companion stories). Then push the branch and open the PR, so preflight can run.
3. **Land the rebuild as one merge.** Its parts (Bastion, five worlds, ending, new traits) share `js/game.js`, `js/data.js` and `js/world3d.js`, so splitting them would mean re-cutting the same files.
4. **Land sprites, names and moves as a second merge.** At `432ac83` the branch changes no art, so that work is separable. It starts in the 14 later commits and rewrites test expectations, which is easier to review alone.

## Since this report (2026-12-31)

- The five browser tests listed as broken by the branch now pass. In each case the test was out of date, not the game: the rift opens at the Old Arch, not at a level; three stories and 57 recruits were added; fighters show original names. `test_move_tree_browser` was flaky at the merge base too (it read a random toast) and now reads the Subclass badge.
- The branch has moved on: original names and moves are on (save v26), original looks are built behind a switch, and the audit and its gate were added. None of that is covered above.
