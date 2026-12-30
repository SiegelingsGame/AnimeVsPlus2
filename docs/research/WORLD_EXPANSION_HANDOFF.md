# World expansion: training for Goku

Read `WORLD_EXPANSION_PLAN.md` sections 1–5 first. Push back on anything below before you build it.

## 1. The job in five lines
1. Build the shared machinery, then Demon Slayer only (11 new areas, 52 new fights). Stop for Light.
2. Then One Piece and Solo Leveling.
3. Existing maps, fight keys, tiles and scenario ids never change.
4. Everything new is original. Places, residents, foes and buildings are ours. No famous character is drawn, modelled or given new lines; they appear only where the repo already has them.
5. Count honestly with the plan's rule and print both numbers.

## 2. Files here
| File | What it is |
| --- | --- |
| `batch1.js` | Content for batch 1, one row per fight |
| `shapes.js` | Twelve pure layout generators |
| `check.js` | Builds and checks batch 1, writes the two files below |
| `expansion/batch1_layouts.json`, `expansion/batch1_maps.txt` | Baked tiles, and drawings of every area |
| `outlines.js`, `styles.js`, `check2.js` | Batches 2–7, building kits, and their check |
| `bal1.js` | Light balance run: `node bal1.js <boss hp> <duel hp>` |
| `load.js` | Loads the game's pure modules in Node. **It changes directory to the repo**, so write with absolute paths |

## 3. Order of work
1. `js/area_shapes.js` and `js/world_areas.js` as pure modules, with script tags, `?v=` tags and the module lists the tests load.
2. Extend `build` in `js/anime_journeys.js` to accept a shape and baked tiles.
3. Multi-foe journey fights in `buildEncounter`, with rewards for each foe.
4. `board` fights: rounds, one derived "cleared" helper, both directions. Change `journeyCleared` once; do not patch each caller.
5. Level band, if the owner agrees.
6. Exit graph for the goal chip, map cache cap, area list.
7. Building kits and the two near-wall fixes.
8. Demon Slayer content. Tests. Light.
9. README, `docs/GODOT_PORT.md`, `docs/AI_MEMORY.md`.

## 4. Starting numbers
Health multipliers that gave sensible lengths at the fight's level and near the same at level 40: duel 2.4 (4.3 rounds), boss 2.6 (5.2), pack 0.48 each (3.5), guard 0.6 each for two (2.6), roam 0.75 alone (1.7). All won 98–100% of the time with a full, healthy party of three, so difficulty has to come from mechanics and from fighting on without a rest. Give each boss one existing engine mechanic; the draft does not assign them yet.

## 5. Traps
- `AVMissions.winRound` pays nothing itself: the caller pays. `clearedScenario` in `js/game.js` also pays for scenes. Keep one paying path.
- Do not list a universe in `AVScenarioQuests.universes`; it reorders and locks its board.
- `clearedScenario` treats a map with `mission` as done when all its fights are done. New areas use `mission` on the fight, not the map.
- `region_services` places a room and cache on every map with a record, on free tiles. A record on a new area can take a baked tile, so place services first or give fixed tiles.
- World quests are placed last and must not move. Existing quest maps get one new exit each: choose its tile after quest placement.
- `AVWorld.reachable` floods from the spawn only. Use `check.js`'s flood, which follows jumps.
- Two exits can share a landing point in `check.js`; it then moves the second a step or two. Look at Mirrorcalm and Moonless Barracks and spread them by hand.
- Return trips land on the target area's spawn in the draft. Real links need a landing tile beside the matching exit.
- Secrets are written as ideas. Each needs a small rule in data; build six reusable kinds (ordered switches, hidden door, timed run, count in the world, carry and place, loop walked), not 36 one-offs.

## 6. Challenge these
- Is 54–68 fights too many for one sitting-sized batch? I would sooner cut fights than areas.
- Two mazes per world would be one too many. Three mazes in batch 1 are the most alike pair by pair (0.82–0.85).
- Does a boat chart feel like travel, or like a menu? If a menu, put one short sailing deck between far islands.
- Are local foes readable with the existing foe sheet, at 11 types per world? They share 18 or so sprites today.

## 7. Done means
All seven tests in plan section 5 pass, `node tools/simulate.js 1 20` and the existing campaign, scenario, world quest and region service tests pass, the browser checks pass on a phone-sized screen, and Light gives 95 or more with no automatic fail.
