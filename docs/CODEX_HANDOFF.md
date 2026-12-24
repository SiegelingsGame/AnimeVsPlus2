# Handoff: expanding the portal worlds

For Codex, or whoever continues. Written 2026-12-24 with the release that added the One Piece islands and moved both expanded worlds to series foes. Read `AGENTS.md`, `CLAUDE.md` and `docs/AI_MEMORY.md` first. Start a new branch from the latest `main`.

## What the owner wants

- Every portal world except Souls was far too small (3 or 4 maps, 2 to 10 fights, against 49 maps and 155 fights in Souls). Make them much bigger. Souls stays the largest.
- **Every fight, boss included, uses characters of that series**, as Souls does. No made-up foes. This holds for all universes.
- A fan should feel joy on entering: recognizable fights and people, good places, a quest.
- One Piece is travelled by boat only.
- The Rehearsed Horror and The Night Porter (world quests) are not to be made easier.
- The owner says "deploy" or "merge and deploy" for each release. Merging needs that word.

The working loop so far was Luffy (research and plan), Goku (push back and build), Light (review, 95 of 100 to pass). It is a way of working, not files or tools.

## Where things stand

| World | Areas | Fights on the map | Review |
| --- | --- | --- | --- |
| Demon Slayer, the Lamp Road | 14 (11 new) | 54 (52 new) | 95 **with the earlier made-up foes**. The series foes are not reviewed. |
| One Piece, the Late Round | 16 (12 new) | 60 (52 new) | **Never reviewed.** |
| Solo Leveling | 3 | 6 | Planned in full, not started |
| Other portal worlds | mostly 3 | 2 to 10 | Outlines only |

### Bosses now

**Demon Slayer**

| Area | Boss | Tier | Level | Tactics |
| --- | --- | --- | --- | --- |
| Kilnbreath | Kyojuro Rengoku | 7 | 12 | Fire Absorption |
| The Old Paper Mill | Mukago + Wakuraba, then Enmu | 7 | 14 | Intimidation |
| Thousandstep Ridge | Muichiro Tokito | 8 | 16 | Intimidation |
| Moth Hollow | Nezuko Kamado | 9 | 18 | Regeneration, Damage Check |
| Snowhorn Pass | Doma + Wakuraba | 9 | 20 | Intimidation, Damage Check |
| The Long Saltstair | Giyu Tomioka | 10 | 24 | Intimidation, Damage Check |

**One Piece**

| Area | Boss | Tier | Level | Tactics |
| --- | --- | --- | --- | --- |
| Simmerdown | Marco | 6 | 10 | Regeneration |
| Ribhollow | Gecko Moria | 6 | 12 | Bloodlust |
| The Say-Again Caves | Issho Fujitora | 8 | 16 | Intimidation |
| The Final Notice | Charlotte Katakuri + Charlotte Cracker, then Big Mom | 9 | 18 | Intimidation |
| The Standstill | Gol D. Roger | 10 | 20 | Almighty Will |


Muzan is not in the new areas: as last boss, weak parties won at most about half their fights at any setting that lasted long enough. The Mission Board still has its own fights.

## Next steps, in order

1. **Review both worlds with the new foes**, by playing them. Look at every area and boss in 2D and 3D on an upright phone. The rubric is section 9 of `docs/research/WORLD_EXPANSION_PLAN.md`.
2. **Walk both roads with real automatic battles.** This has not been done since the foes changed. Record level and rounds at each boss. Goal: bosses last 4 to 7 rounds a part for an ordinary party.
3. **Lengthen fights that end in one or two rounds.** Known: `crackglaze`, `eaves`, `ichibei`, `tolls`, `elder`, and the first part of several two-part fights.
4. **Weakest numbers to watch:** `finalnotice/arrears` (about 62% for untrained tanks), `hitchmarket/touts` (67%), `mothhollow/wick` (31% alone).
5. **Then Solo Leveling:** section 7 of the plan has maps, people and fights. Its foes are made up, so replace them with Solo Leveling cards (47 in `js/vs_data.js`) before building.
6. Then batches 2 to 7 (section 6). Some rosters are small (God Of War 22, Overlord 25, Death Note 26): cut fights rather than repeat characters.

Not done by anyone: a run on a physical phone.

## Creative rules

- Use series characters as they are in the repo: name, card stats, moves, existing sprites. No new or altered drawings of them.
- Places, residents, buildings, props, plots and text are our own. No copied maps, landmarks, emblems, scenes or quotes.
- Narrate neutrally around famous characters. No new spoken lines for them, and no retelling of the series.
- Check every new resident or place name against the series.

## How the system works

| Part | File |
| --- | --- |
| Places, people, fights, gates, secrets | `js/areas_demon_slayer.js`, `js/areas_one_piece.js` (plain data) |
| Rules: gates, clears, rounds, secrets, goal chip | `js/world_areas.js` (pure) |
| Map drawings | `tools/draw_areas.js` writes `js/area_layouts.js` |
| Sea chart | `js/sea_chart.js` (pure), `js/sea_chart_view.js` |
| Props and battle places | `js/area_props*.js`, `js/battle_places*.js` |
| Our residents' pictures | `tools/build_area_people.py` writes `assets/people/` and `js/area_people_*.js` |

- A foe is a card name of that universe. A fight has `foes` or `rounds`, `lv`, `hp` (one number, or one a round), `mechanics` (announced before round one), `opens` and `won`.
- **Never rename or drop a fight key** (`area/key`), and do not move it. Saves store clears by it.
- A `board` fight is a Mission Board scenario at a bout post. A win counts in both places and pays its first prize once.
- New foes stop rising at 8 levels above their listed level, bosses at 10 (`ZONE_SCALE.areaBand`). These areas pay half XP (`xpShare`).
- A new world: follow "Adding the next world" in the plan. A way in needs a door within five steps of arrival with a resident beside it.

## Balance

```bash
node tools/area_try.js papermill/foreman - - 1.4+0.4   # try foes, tactics or health without editing the data
node tools/area_balance.js                              # every fight, six parties, three training levels (long)
node tools/test_world_areas.js                          # the limits; must pass (about a minute)
```

Measure at the class tier players really have (`E.classTier`). Most have not paid to train, and a tool that assumes trained fighters flatters every fight. A party of two tanks and a healer is the usual weak spot. Do not loosen the limits to pass.

## Tests

```bash
python3 -m http.server 8765 &
for t in tools/test_*.js; do node "$t" || echo "FAIL $t"; done
node tools/test_world_areas_browser.cjs
node tools/test_area_places_browser.cjs        # PLACE_SCREENSHOTS=dir saves every battle place
node tools/test_one_piece_areas_browser.cjs    # several minutes
bash .claude/skills/gamedeploy/scripts/preflight.sh
```

Edit a save from the title screen in a browser test: a running game can save over the edit.

`docs/research/CODEX_HANDOFF.md` is the older handoff for the six towns. It is finished work.
