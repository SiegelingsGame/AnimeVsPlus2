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
| Demon Slayer, the Lamp Road | 14 (11 new) | 54 (52 new) | 95 with the current encounters. |
| One Piece, the Late Round | 16 (12 new) | 60 (52 new) | 96 with the current encounters. |
| Solo Leveling | 3 | 6 | Ten original maps compiled offline. No new live encounters. |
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

## Combat review on codex/portal-road-review

See the [independent portrait review](research/PORTAL_REVIEW.md). The fresh party starts at level 6 with a fire fighter, ice mage and life healer, all at class tier 1. Run `node tools/area_walk.js 11` for all 79 non-board encounters or `node tools/area_walk.js 11 fire+healer 5 main` for the main fights plus chip stops. The tool runs engine AI on both sides, carries XP and weaknesses and rests between fights. It skips travel, board rewards and shopping. It does not check pathfinding. Seeds 5–15 give the following medians for entry level and winning rounds per phase. Losses are totals over the eleven short runs.

| Boss | Old full rounds | Full level | Full rounds | Short level | Short rounds | Short losses |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `kilnbreath/bellows` | 6 | 11 | 5 | 8 | 6 | 16 |
| `papermill/foreman` | 2+6 | 13 | 5+5 | 12 | 5+5 | 0 |
| `thousandstep/teacher` | 3 | 18 | 5 | 16 | 4 | 3 |
| `mothhollow/wick` | 4 | 20 | 4 | 17 | 3 | 3 |
| `snowhorn/note` | 2 | 22 | 4 | 18 | 7 | 12 |
| `saltstair/below` | 8 | 25 | 7 | 22 | 7 | 19 |
| `simmerdown/lid` | 7 | 10 | 7 | 9 | 6 | 0 |
| `ribhollow/heron` | 6 | 12 | 6 | 10 | 7 | 1 |
| `sayagain/snap` | 6 | 19 | 5 | 14 | 6 | 1 |
| `finalnotice/arrears` | 5+6 | 22 | 5+6 | 17 | 6+6 | 2 |
| `standstill/unclaimed` | 5 | 24 | 5 | 19 | 6 | 1 |

The long route meets the 4–7 target for all 13 boss phases. The shorter route had 16 losses at Kilnbreath and 19 at Saltstair, down from 44 and 25 with the first catch-up rule. Moth Hollow took only three rounds. Only use `chip` to probe extreme underlevelling. It skips intervening fights even when the player needs them.

After tuning, the untrained two-tank healer team won 36/45 at Final Notice level 18 and 31/45 at level 24. At Hitchmarket it won 31/45 at level 12 and 35/45 at level 15. Solo fighters won 19/36 at Moth Hollow level 18 with half training. These are isolated fights with seed 11, as in `test_world_areas.js`.

## Batch 2 progress

The optional Courier Practice entrance leads to twelve training locations inspired by section 8. Its progress is separate from the ranked Five Bells campaign shipped in #131. Bleach follows Naruto in the exploration order, then Dragon Ball Z. The earlier survey and the relay are separate from campaign clears.

## Next steps, in order

The blue rift at Hunter HQ now opens onto Seoul Crossing. The ten districts are a rescue story created for this game. The station, missing commuters, ghost voices and evacuation route are original. Tokyo appears in the field reports, with the [S-rank gate from volume 9](https://yenpress.com/titles/9798400901942-solo-leveling-vol-9-comic) providing context for the giants. The glacier follows a cleared [Red Gate](https://www.crunchyroll.com/news/features/2025/1/6/solo-leveling-episode-13-recap) to keep return travel safe. The burning city and ant nest draw on the [second season](https://www.crunchyroll.com/id/news/guides/2025/4/15/solo-leveling-season-2-anime-recap). The new districts and their layout are original interpretations. The optional survey saves 52 marks independently of combat. The [offline survey](../gatewatch.html) remains a separate preview. Combat integration is pending.

1. Check the remaining short fights and test on a physical phone. Preserve the small-party and weakness checks. Longer versions of `crackglaze` and `ichibei` locked out some tank teams. Their full-route medians are still two and one. The two parts of `tolls` now last two rounds each.
2. **Gatewatch terrain and travel.** Run `node tools/gatewatch.js gatewatch` for one map or omit the key for all ten layouts with framed coordinates. `node tools/test_gatewatch.js` checks the routes. The draft keeps the original terrain masks, adds independent arrival tiles, and requires the Tower clear before entering the Barracks from either side trail. The reverse routes respect the same locks. The survey checks combined requirements and district totals in js/gatewatch.js. Run node tools/test_gatewatch_native.js to check parity and journal navigation. Keep future battle requirements separate from survey marks.
3. **Then Solo Leveling:** section 7 of the plan has maps, people and fights. Its foes are made up, so replace them with Solo Leveling cards (47 in `js/vs_data.js`) before building.
4. Then batches 2 to 7 (section 6). Some rosters are small (God Of War 22, Overlord 25, Death Note 26): cut fights rather than repeat characters.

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
- New foes stop rising at 8 levels above their listed level, bosses at 10 (`ZONE_SCALE.areaBand`). Area fights pay half XP except for a win at least two levels below the listed level, which pays 150% of ordinary XP. See `xpRate` and `ZONE_SCALE.areaCatchUpGap`.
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

## The Five Bells handoff

Naruto uses its original arrival plus 14 maps, 16 local fights and 44 existing scenarios (60 placements). Neither board entry with Raid in its title has the export’s raid flag. The two shops and five secrets are separate from the 13 operations. See [graph and roster](research/SHINOBI.md). Preserve the dedicated old map ID and the existing Three Sealed Notes quest. Check both the old-save and fresh-save paths with node tools/test_shinobi_operations.js and run the browser test with AREA_ALL=1. Next, audit Solo Leveling cards and board assignments before replacing the invented foes in the old plan. Give that world its own mechanic.

Light’s [independent review](research/SHINOBI_QA.md) reached 95/100 after the entry collision, defensive balance, patrol recovery, corrected rewards and landscape controls were fixed. The weakest listed-level untrained sample was 52/60. Browser emulation covered four viewport sizes, with a full 14-area sweep on upright phone and separate boss panels. No physical-device or uninterrupted campaign run.

Final verification on 9575eed used CHROMIUM_PATH=/tmp/chromium and the repository preflight with --quick. READY TO MERGE, 45/45 including the simulator, with the arcade-style, area-places and Shinobi browser suites passing. Quick mode skips the separate main baseline. The 37 battle places and 69 bout posts span all expanded worlds. No deployment was performed.
