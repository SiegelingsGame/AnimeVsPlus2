# Portal review · Lamp Road and Late Round

Independent review against [section 9 of the expansion plan](WORLD_EXPANSION_PLAN.md#9-rubric-for-light-100-points-pass-95). The passing mark is 95. No automatic failure surfaced in the reviewed content.

| Rubric | Maximum | Lamp Road before → revised | Late Round before → revised |
| --- | ---: | ---: | ---: |
| Honest size | 12 | 12 → 12 | 12 → 12 |
| Variety of place | 14 | 14 → 14 | 14 → 14 |
| Fights | 14 | 10 → 13 | 12 → 13 |
| Pacing | 12 | 9 → 10 | 10 → 10 |
| No filler | 10 | 10 → 10 | 10 → 10 |
| World feel | 10 | 9 → 9 | 10 → 10 |
| Secrets and shortcuts | 8 | 8 → 8 | 8 → 8 |
| Boards and saves | 8 | 8 → 8 | 8 → 8 |
| Finding your way | 6 | 6 → 6 | 6 → 6 |
| Looks and speed | 6 | 5 → 5 | 4 → 5 |
| **Total** | **100** | **91 → 95** | **94 → 96** |

## What changed the scores

- **Fights.** In the original Lamp Road run the mill's first phase lasted two rounds, the ridge three, Snowhorn two and the Saltstair eight. On the Late Round the first waves of sleepers, watch and touts lasted only one round each. After tuning, every boss phase on the full route has a median of four to seven rounds. Hitchmarket takes four rounds per wave and the Final Notice takes five then six. A solo fighter still won only 17 of 36 at the Final Notice in the listed-level probe. On the Lamp Road, crackglaze lasts two rounds, tolls takes two per wave and ichibei one. The shorter route remains uneven for an untrained party, with 44 losses at Kilnbreath and 25 at the Saltstair across 11 runs. The panels distinguish early and later tactics. The mill and Final Notice both change opponents for the second phase.
- **Pacing.** The shorter Lamp Road run, taking main encounters and goal-chip stops, reached the Saltstair at level 22 with catch-up XP. It still needed eight rounds there, against seven for the full route. Both roads still have quiet stretches. On the paths traced by the road test, I counted consecutive steps with no resident or active object within three tiles, using Manhattan distance. The mill approach had 45 such steps and the last island had 51. The Shutterhouse leg also repeats 52 steps. This is a proximity check, not a claim that every visible object is usable.
- **World feel.** The candle trail in Moth Hollow and the changing light give the road an identity. The sea chart, mail boat, drifting island and two bearings give sailing its own purpose. Lamp Road loses a point because 26 opposing cards use fallback art, including both members of the first mill wave. See the plain list in `js/areas_demon_slayer.js`.
- **Looks and speed.** The Going Merry wheel hid the entire leader at the original 3D spawn. The revised arrival at (10, 26) puts the leader visibly to its right and preserves the service door at (13, 28). In both worlds unlock notices can cover the first moments of battle. I could not verify subsecond loads on a physical midrange phone. Software-rendered Chromium under concurrent test load often took multiple seconds to settle in 3D.

## Follow-up on shorter routes

The scores above cover the first review. A second trial raised catch-up XP from 100% to 150% of normal XP. Across seeds 5–15 the fire fighter, ice mage and life healer now lost 79 times instead of 128 on the shorter Lamp Road and 20 instead of 32 on the shorter Late Round. Saltstair took seven rounds, Moth Hollow three. All full-route boss medians stayed unchanged. The plain, fire-and-healer and two-tank parties finished both short routes. At 200% the tank party hit the retry limit at Moth Hollow on seed 5. The handoff table uses the 150% results.

## Evidence and limits

- Chromium with touch enabled at 390 × 844. I inspected all 30 arrivals in 2D and centered 3D, opened the 11 expansion bosses plus Akaza and Kaido through the encounter UI, and inspected each battle view, including saved second phases. The browser fixture starts a fresh level-40 party at each map and advances introductory text. It tests presentation separately from combat balance. It does not simulate an uninterrupted playthrough or a physical device.
- To reproduce the portrait captures, set `PORTAL_REVIEW=1` and `PLACE_SCREENSHOTS` to a folder before running `node tools/test_area_places_browser.cjs` against the local server. Inspect `390x844-map-3d-merry.png` and the two numbered boss images for each of `papermill` and `finalnotice`. The existing map, battle-place and bout-post checks still run.
- `tools/test_world_areas.js` checks reachable doors and fights, save keys, board rewards, goal paths and layouts. The Lamp Road counts 14 areas and 54 fights, with 11 expansion shapes. The most similar pair scored 0.82. The Late Round counts 16 areas and 60 fights, with 12 expansion shapes. Its closest pair scored 0.67. Both stay below 0.88. Six encounter kinds appear in each world. Every new area has a secret or, for the White Square, is itself the hidden destination.
- Combat evidence comes from `node tools/area_walk.js 11` and its main-only variant. These seeded AI battles carry progression across fights. They exclude Mission Board posts, walking and shopping. The goal-chip-only subset can omit intervening fights, so its results are a stress test. See [the handoff](../CODEX_HANDOFF.md) for boss levels and durations. The visual fixtures do not measure fight length.
