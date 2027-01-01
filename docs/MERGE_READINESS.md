# Merge readiness: the rebuild branch into main

Checked 2026-12-31 at commit `432ac83` of `claude/sharp-feynman-98fn81`, against `origin/main` at `70bdfc1` (fetched the same day).
Nothing was fixed, pushed, merged or deployed for this report.

**Verdict then: not ready.** The branch conflicted with main in 11 files and 5 browser tests were broken by the branch itself.
Both are dealt with since: see the 2027-01-01 section, which is the current state.

The branch has moved since: 14 later commits (the original-roster names and looks, three worktree merges) are **not** covered here.
Some of them change browser tests, so rerun the tables below on the new tip before acting on them.

## 2027-01-01: main is merged into the branch, locally

Done on the local branch `merge-main-into-rebuild`, cut from `62c9ae4` (the tip of `claude/sharp-feynman-98fn81`).
`origin/main` had moved to `957d37b` (21 commits past the `70bdfc1` this report used), and that is what was merged.
Nothing was pushed or deployed. The sections below this one are the older report and describe the branch before the merge.

| Commit | What |
|---|---|
| `f9454c9` | The merge, with both parents (`62c9ae4`, `957d37b`) |
| `2b65a40` | Two of main's area tests expect save v26 |
| `254a0ba` | One Boggrin in the Old Arch film |
| the next commit | These notes |

**Verdict: the conflicts are gone and no test is broken by the merge, apart from one that needs the owner's word (battle dressing, below).** Main's own 11 failing browser tests and 1 failing Node test still fail.

### How each conflict was resolved

Thirteen files conflicted: the 11 listed below, plus `js/engine.js` and `README.md`, which main's 21 newer commits brought in.

| File | Resolution |
|---|---|
| `js/portal_cinematic.js` | The branch's story: the cord to the hero, the guests, the people who step aside. Around it, main's changes: the film takes an open town (`view`), a town of its own is cropped to the shots (`crop`), the tear is rebuilt if the graphics were lost, followers start on the hero's spot. New in the merge: guests are added to a borrowed town's people for the length of the film. |
| `js/game.js` (portal) | The branch's `watchDoor`, `freeBoggrin`, `boggrinStops`, `openDoor` and `arriveInFive` unchanged. `portalCinematic(exp)` plays the film in the open Willowmere, as main does, and afterwards runs `watchDoor` (Boggrin's next scene) and main's `cordSoon`. |
| `js/game.js` (other) | `migrate()`: the v26 step, then main's Mitsuri speed repair, which has no version. Pre-battle footer: a forced fight has no button, an ambush has main's Run, anything else Cancel. Guide and Codex recruit lists: the branch's "no rangers" filter and text with main's emblems. Main's new premade page shows `cardName(c)` and `D.universeName(c.u)`, by the rule in `docs/ORIGINAL_ROSTER_SWITCH.md`. |
| `tools/test_portal_scene_browser.cjs` | The branch's test of its story, plus main's checks moved onto it: the film plays in the town that was there and leaves it as it was (same town, sky, sun, people, one 3D canvas), the save keeps the hero's place, and losing the graphics mid-film leaves no black screen. |
| `js/world3d.js` | Both in all seven places: Bastion and five-worlds models, modelled islands and the south road, beside `seen()` culling, the skyline, cloud and gloom surrounds, road ruins and see-through cutouts (for cutouts only; a model fills its arch). |
| `js/explore.js` | `syncObj` handles every object of a `uid` (main), knows any rift, also the Old Arch's (branch), and returns the mesh (both). `portalSide` is gone: the branch's rift is one wide object. |
| `js/data.js` | Both tables (`NEW_TRAITS`, `WIND`, `RECKLESS`). Verbs: `village: 'Enter'` and `bastion: 'Look'`. |
| `js/engine.js` | The branch's name helpers and main's `abyssRelic`; exports hold both lists. |
| `js/battle3d.js` | The render line calls the location, the dressing and the sky. See "Battle dressing" below. |
| `index.html` | Every script of both sides. Tags: see below. |
| `README.md`, `docs/AI_MEMORY.md`, `docs/GODOT_PORT.md`, `progress.md` | Both sides' text. The portal notes were rewritten to describe the merged film. |

`docs/original_roster.csv` was regenerated: main corrected one card's speed (770 to 77) and the roster check reads it.

### What of main's was dropped

- **The level-6 trigger (`watchPortal`)**, and with it the film played from the open world and the "It stands open in Willowmere" banner. In the branch's story the arch opens only when Boggrin is walked to it, so the hero is always in Willowmere.
- **Main's "the hero can walk on" check after the film.** In the branch's story Boggrin speaks at once, so the test checks that instead.
- Nothing else. The code that builds a cropped town for a film with no `view` is kept, though no caller uses it now.

### Battle dressing: the owner's decision

The branch fills the ring round a 3D battle with `js/battle_dressing.js`. Main builds every ordinary battle map as a composed place (`js/battle_locations.js`) and returns before the dressing is built.
Both are in the merged tree. The dressing is loaded and never used, and `tools/test_battle_dressing_browser.cjs` fails (`arena.dressing` is undefined).
Main's notes in `docs/AI_MEMORY.md` said to drop the dressing file and its hooks when this branch merged. That removes a file and a test, so it was left for the owner.

### Cache tags

Each script and stylesheet in `index.html` was compared with both parents. A file identical to one parent keeps that parent's tag. These 12 differ from both and have a fresh one:

`js/abyss.js`, `js/battle3d.js`, `js/data.js`, `js/engine.js`, `js/explore.js`, `js/game.js`, `js/town_life.js`, `js/town_talk.js`, `js/traits.js`, `js/world.js`, `js/world3d.js` (`mergemain1`) and `js/portal_cinematic.js` (`mergemain2`).

Main's 13 new scripts are all loaded. No script of either side is missing.

### Save version

v26. Main added no step after v25, so nothing was renumbered. `migrate()` runs v3 to v26 in order; `newState()` writes 26; `docs/AI_MEMORY.md` says v26.
Two of main's tests checked for 25 and now check for 26 (`test_one_piece_areas_browser.cjs`, `test_world_areas_browser.cjs`).

### Test results on the merged tree

The Node tests, the simulator and the roster checks ran on `f9454c9` and again on the final tree, with the same results.

| Suite | Result |
|---|---|
| Node tests (`tools/test_*.js`, 83 files) | 82 pass. `test_universe_select.js` fails, as on main |
| `tools/test_world_areas.js` | Passes, on main too. Main fixed it in `6e0be64`, after the older report |
| `node tools/simulate.js 1 20` | exit 0 |
| `node tools/build_original_roster.js --check` | exit 0 (after the regenerated CSV) |
| `node tools/build_original_looks.js --check` | exit 0 |
| `node tools/test_original_ip.js` | passes |
| Browser tests (128 files, one at a time) | 115 pass, 13 fail |

The tests the task named:

| Test | Result |
|---|---|
| `test_portal_scene_browser.cjs` | pass (247 s) |
| `test_ending_browser.cjs` at 390 | pass (142 s) |
| `test_freed_join_browser.cjs` at 390 | pass (218 s) |
| `test_five_worlds_browser.cjs` at 390 | pass (97 s) |
| `test_bastion_browser.cjs` | pass (144 s) |
| `test_original_roster_browser.cjs` | pass |
| `test_original_looks_browser.cjs` | pass |
| `test_arcade_style_browser.cjs` | pass |
| The seven that failed only because the branch was behind main: `abyss`, `abyss_descent`, `abyss_roots`, `one_piece_areas`, `place_chip`, `world_areas`, `world_map` | all pass (`one_piece_areas` and `world_areas` after the v26 fix) |

The 13 failures:

| Test | First error on the merged tree | Why |
|---|---|---|
| `test_battle_dressing_browser.cjs` | `Cannot read properties of undefined (reading 'pieces')` | **The merge.** See "Battle dressing" |
| `test_wave_browser.cjs` | `waitFor` the line "Wave charge: 500 → 250 AP" | Timing, not the merge. The line shows for about 185 ms on main, on the branch and merged alike. Main: 1 pass in 3 runs. Merged: 0 in 5 |
| `test_arcade_aisle_browser.cjs` | `page.click: Timeout 30000ms` | Same error on main |
| `test_campaign_browser.cjs` | `page.click: Timeout 45000ms` | Same error on main |
| `test_intro_browser.cjs` | `locator.waitFor: Timeout 30000ms` | Same error on main |
| `test_landing_settings_browser.cjs` | `without a save there is no Continue` | Same error on main |
| `test_menu_navigation_browser.cjs` | Escape test: `.uni-tile` never visible | Same error on main |
| `test_mobile_stability_browser.cjs` | `Cannot read properties of null (reading 'map')` | Same error on main |
| `test_roster_browser.cjs` | `Roster needs review` | Same error on main |
| `test_training_room_browser.cjs` | `locator.waitFor: Timeout 30000ms` | Same error on main |
| `test_world_quests_browser.cjs` | expects save v23, gets 26 | Fails on main too (it gets 25 there) |
| `test_region_services_browser.cjs` | expects "Arms from Demon Slayer", reads "Arms from Longshade" (line 68) | Fails on main at line 97 (`v===23`). The branch's original names make it fail earlier, at `62c9ae4` as well |
| `test_scenario_missions_browser.cjs` | `selectOption('Jujutsu Kaisen')` times out (line 70) | Fails on main at line 199. The branch fails earlier, at `62c9ae4` as well: the rift moved into the Bastion |

`test_card_discovery_browser.cjs` and `test_fab_docks_browser.cjs`, which the older report lists as failing on main, pass on the merged tree.

Slowest when alone on a 4-core machine: `battle_sky` 398 s, `prologue` 328 s, `abyss_layer_change` 304 s, `world_rock` 302 s, `loading_card` 284 s, `world_areas` 278 s, `willowmere` 267 s.
`preflight.sh` gives a test 300 s beside others, so expect "failed beside another test and passed alone" for the first four.

### Not done

- The 1280-wide runs of the ending, freed-join and five-worlds tests.
- Phone screenshots. Five stills of the merged film were compared by eye with the same stills on the branch, at 844x390.
- `preflight.sh`. It needs the branch pushed.

### What still blocks a merge to main

1. **Battle dressing**: drop it, as main's notes say, or keep it some other way. Until then its test fails.
2. **Push and open the PR.** `merge-main-into-rebuild` is local, and `origin/claude/sharp-feynman-98fn81` is far behind. `preflight.sh` cannot run before that.
3. **The two tests the branch breaks earlier than main does** (`test_region_services_browser.cjs`, `test_scenario_missions_browser.cjs`). They fail on main anyway, so preflight's main baseline will not count them, but each hides a stale expectation from the branch's own changes.
4. **Main keeps moving.** It gained 21 commits in a day. A later merge will touch the same files (`js/game.js`, `js/world3d.js`, `index.html`) again.
5. **Main's own failures** (11 browser tests, 1 Node test, and the flaky Wave test) are not from this branch, but they will show in any run.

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
