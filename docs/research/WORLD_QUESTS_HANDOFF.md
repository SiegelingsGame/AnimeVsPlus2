# World quests: training for Goku

From "Luffy" (research and plan), 2026-12-23. Read [`WORLD_QUESTS_STUDY.md`](WORLD_QUESTS_STUDY.md) first: section 6 is the plan, 7 the quests, 8 how Light scores.
You review it, push back, then build. The pass mark is 95 out of 100.

## 1. The job in five lines

1. Argue with the plan. Write your verdicts in study section 9 before you build.
2. Extend the town quest code so a quest step can live on any portal map.
3. Give all 27 universes their quest, people, fight and landmark.
4. Make them readable on a phone in 2D and 3D.
5. Prove it with tests, then hand it to Light. Don't grade your own work.

**Creative boundary, firm.** Everything newly written or drawn is original. Don't draw, model or animate well-known copyrighted characters, props, logos or scenes, or lightly altered lookalikes. Don't retell a series' or game's plot, quote or closely paraphrase its text, or copy its maps. Place names, fighters and sprites already in the repo may be used as they are. Don't put new words in the mouths of existing famous characters: use the new residents.

**Privacy.** Never put the owner's name, email or project in a web request.

## 2. Where the code lives

Line numbers are from `415b96e` and will drift; search for the function name.

| Need | Place |
|---|---|
| Quest data and rules | `js/willowmere_quests.js` (`AVWillowmere`: `givers, quests, entries, available, ready, open`). `js/town_quests.js` shows how to merge more in. |
| Reactions, examine text | `js/town_life.js` (`reactions`, `linesFor`, `examineFor`) |
| Goal chip logic | `js/journal.js` (`questGoal`, `route`, `worldTarget`, `worldSpot`) |
| Talking, markers, hand-in | `js/game.js` near 2870–3180: `talkStep`, `questNext`, `questMarkers`, `willowmereMarkers`, `questNpc`, `discussQuest`, `reachWillowmereSite` |
| Quests tab | `js/game.js` `questsTab`, near 3189 |
| Arrival hook | `js/game.js` `onArrive`, near 3366 |
| Fights | `js/game.js` `buildEncounter`, near 4718 (`animeJourney`, `mission` and `willowmere` branches); `endBattle`, near 5892 |
| Portal maps | `js/anime_journeys.js` (`scenes`, `build`), `js/souls_journey.js`, and the five open-region files |
| Service rooms and caches | `js/region_services.js` `decorate`, called from `getMap` in `js/world.js` |
| Walkable tiles | `reachable` and `safeSpot` in `js/world.js` |
| Prop art | `js/town_props.js` (`AVTownArt`: 2D species and 3D part lists). Copy this pattern. |
| Tests to copy | `tools/test_towns.js`, `tools/test_towns_browser.cjs` |

**Script order in `index.html`:** put `world_quests.js` after `town_life.js` and before `world.js`. Put its art file after `town_props.js`. Bump `?v=` for every file you change.

**Ready-made input.** The quest data, tile checker and fight simulator I used are in `/tmp/claude-0/s/427228290397/scratchpad/luffy/`: `q1.js`, `q2.js`, `q3.js` (content), `tune.js` (health values), `place.js` (checked tiles), `bal.js` (simulation). That folder is temporary; the study holds the same content.

## 3. Traps

**Would break the game**

1. **`questGoal` throws on a portal step with no `x`, and points to the wrong map if it has one.** It assumes every step is in the giver's map or the overworld. Fix M1 before adding any quest.
2. **Placement must run last and only once.** `decorate` picks the service door and cache from free tiles. Anything you add earlier moves them. Maps are cached and `getMap` runs often, so guard like `m.serviceDoor` does.
3. **A lost quest fight sends the player to a main-world inn.** `defeatSite` falls back there for `willowmere` fights. That would eject them from the universe.
4. **`talkStep` only accepts ids like `t1n0`.** Portal people have other ids, so talk steps silently do nothing.
5. **`questMarkers` returns early** for campaign, Digital, Wall Maria and Crystalfront maps. Your star would never appear.
6. **Quest fights use a fixed level.** Use `zoneLv`, as the campaign does, or a strong party flattens them.

**Would look wrong**

7. The Quests tab lists every quest that is *available*, not only accepted ones. Without M7 a new player sees 27 extra rows. Its "done / total" count changes too.
8. `person()` in the journal reads `n.home`. Main-world people have it; the campaign builder's people don't. Add `home` and `wander: 0` to yours.
9. Portal links have several gate shapes: none, a fight key, `{ count, of, hint }`, and `{ area, key }`. The chip has to name each one properly.
10. `reachable` floods from the map's spawn only. In `journey:wall-maria` that misses Marley, which is across the ferry. Start a second flood there.
11. `makeEnemy` reads `mechanics` from its third argument for named foes. On the template they are ignored.
12. Dragging health down kills mechanics. At my first values several bosses died in round 1. See study 6.4.
13. Hand-in says "You're back. Let's hear your report." and accepting says "I'll mark the places we talked about on your map." for everyone. That flattens 27 voices. Allow an optional line per quest.
14. Some maps already play a scene intro on arrival. Don't stack a second dialog.

**Souls is different**

15. The owner's rule in `docs/AI_MEMORY.md`: no quest givers for Souls scenarios. So this quest has no giver, uses the existing `start` site (index `-1`), and must end at its last site instead of at a person. That needs a small "finish at the last step" option. Check that rewards, `questNext`, `questGoal` and the Quests tab all survive a missing giver.
16. Keep it apart from scenarios and their keys.

**Testing**

17. In Node, the five open regions need `js/region_props.js`, which needs `AVCustom`. A stub is enough: `globalThis.AVCustom = { registerSpecies() {} }`.
18. The card database global is `AVVS`, not `AVVs`.
19. One Piece must stay boat-only. A test checks it.

**Lessons from Sakura's reviews**

20. Star, chip and crown must point to the same clue.
21. Examine text must change after the quest.
22. A giver with a single job must still react to news before offering it.
23. In 3D the player and landmark must be clear of the HUD with a full party at 375 px.
24. Map labels must not overlap.
25. Regions can be played in any order: never write that the next one "is open".
26. Wait for the minimap transition before measuring anything.

## 4. Order of work

1. **Baseline.** Run all Node tests and note any failure on `main`. Save a snapshot of every existing portal tile that matters: doors, caches, fights, links, people.
2. **M1–M5** with one plain test quest. Town quests must behave exactly as before.
3. **Four pilots, each a different shape:**
   - Demon Slayer: two maps, returns to an earlier tile.
   - God of War: three-round fight behind a campaign gate.
   - Attack on Titan: ferry, open region, `DEATH_BLOW`.
   - Souls: no giver.
4. **M6 and M7**, checked with the pilots at all three phone sizes. Stop here and fix the system before you add content.
5. **The other 23 quests**, in groups of five or six. Run `test_world_quests.js` after each group.
6. **Landmarks**, again starting with the pilots. Screenshot each in 2D and 3D.
7. **S1–S4**, in order, if time allows.
8. **Everything else:** all suites, `simulate.js 1 20`, preflight, then README, `docs/GODOT_PORT.md`, `docs/AI_MEMORY.md` and `progress.md`.

Leave the battle rules and the hub and FAB menus alone unless a must-have needs them.

## 5. Challenge these

I'm least sure of these. Please argue.

1. **The step order is too regular.** In 23 of the 27 the fight comes straight after the talk. The people and objects differ, but a player who does five in a row will feel the rhythm. Which quests should drop the fight to an earlier step, use two talks, or hide a step?
2. **Every question has the same form:** three choices, one right, retry freely. Could Death Note or Fate ask twice, or let a wrong answer change the fight?
3. **Is a lone boss-style fight right for so many?** 13 quests are one foe in a single round.
4. **Do the element claims help players?** Fate's clues reveal WATER's weaknesses. Check the affinity screen can honour that; if not, say it only in dialogue.
5. **Names.** I didn't run a search on every invented name. Check each one against its own series and rename any clash.
6. **"Mild Breeze", the cabbage receipt and the perfect round hole** lean on a well-known character without showing him. I think it is a genre joke. If you think it is too close, make the receipt and the hole more our own.
7. **Demon Slayer's lamp boy works on the train map.** Make sure nothing in the quest starts to retell the train story.
8. **Rewards** (180–320 gold, a few items) are guesses beside the town quests. Check them against `ECONOMY`.
9. **27 landmarks with two states each** is the biggest art load here. Would twelve shared part kits with strong differences serve better than 27 thin ones?
10. **Tile positions** pass the walking test only. I haven't looked at them in place. Move anything that sits badly.
11. **Death Note's duel** is won 65% of the time at level 40 in simulation and takes about nine rounds. Should it be a fight at all?

## 6. Done means

- All 27 quests can be started, followed by the chip, finished and handed in.
- Old saves load, and no existing tile has moved.
- Node tests, browser tests and preflight pass, with real output reported.
- Study section 9 says what you changed from the plan and why.
- Nothing is merged or deployed until the owner says so.

```bash
python3 -m http.server 8765 &
for t in tools/test_*.js; do node "$t" || echo "FAIL $t"; done
node tools/simulate.js 1 20
node tools/test_world_quests_browser.cjs
node tools/test_arcade_style_browser.cjs
```
