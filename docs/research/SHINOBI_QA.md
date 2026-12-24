# The Five Bells • Light’s independent review

## Reproduction

Serve the checkout with `python3 -m http.server 8765`. Use Chromium with WebGL2, Playwright and index.html. Set CHROMIUM_PATH if Chromium is installed elsewhere.

```sh
node tools/shinobi_audit.js 60
node tools/test_shinobi_operations.js
node tools/test_shinobi_areas_browser.cjs
AREA_ALL=1 AREA_SIZES=390x844 AREA_SCREENSHOTS=/tmp/areas node tools/test_shinobi_areas_browser.cjs
AREA_BOSSES=1 AREA_SIZES=390x844 AREA_SCREENSHOTS=/tmp/bosses node tools/test_shinobi_areas_browser.cjs
```

The browser fixture loads a migrated v22 save, then puts an untrained level 8 trio at Shinobi Lands. It uses the actual pathfinder to approach the post from arrival. Open the map, inspect Areas, close it, talk to the first runner at Hollow Log, cross the flags and choose two bells. On fresh visits withdraw south and walk around the right edge, then deliberately engage. The full visual sweep starts each map separately. The boss pass stages the team beside each target after a flank and checks the encounter and tactic on the pre-battle panel. Combat measurements use the seeded engine in Node.

## Review history

- Design review accepted five ranked routes with early instruction, gates on both ends of the return paths, a second source of intelligence and a distinct finale.
- First build failed. At (48,36) the post shared the Small Jobs Post tile. Walking to it never transferred the team. At listed levels in 30 untrained trials the ordinary party won only 13% at Inkwell and the defensive trio lost all 30 at Watchbell. The identical watch and informant positions made the branches feel interchangeable.
- Second pass confirmed the move to (50,37), the chart and accessible map close control. Saw all 14 new areas in both views at 390×844. Inkwell, Watchbell and Echo Vault shared too much empty flooring near arrival. Walking sideways after withdrawal brought back the patrol dialogue. The team varied watch positions, added props and extra clues, made missed signals recoverable and gave residents a way to call off backup.
- On the landscape pass, acquiring intel and entering the first patrol showed only a sliver of Withdraw below Engage. Scrolling the reply list worked. The fix uses three columns for signals. Another exploit let players use the ordinary signal and collect a correction later for an arm. Verified that this now gives zero guaranteed arms in all five cases.

## Combat evidence

The ordinary trio uses fighter, swordsman and tank. The wall uses two tanks and a healer. Both are class tier 1. These are listed-level win percentages across 60 seeded trials per composition, without alarm. Road figures are the median level and rounds from four XP and affinity simulations starting at level 8, resting before fights, omitting board XP.

| Boss site | Plain / wall wins | Road level | Plain rounds | Wall rounds |
|---|---|---|---|---|
| Lowmoss | 100 / 100 | 8 | 5 | 7 |
| Bellcourt | 97 / 87 | 9 | 7 + 7 | 8 + 7 |
| Inkwell | 98 / 95 | 12 | 6 | 8 |
| Watchbell | 100 / 100 | 13 | 7 | 7 |
| Quiet Proving Ground | 98 / 95 | 14 | 8 | 7 |
| Echo Vault | 93 / 93 | 15 | 6 | 7 |

The isolated check covers all 16 non-board placements. The road model caps retries and models a full party, so it is an estimate. Alert 2 adds a roster opponent at all 13 watches. Reinforced fights can be much harder, particularly at Inkwell. Returning to the informant before retrying matters. A separate no-luck check verifies the revised 2, 2, 3, 2, 3 signals from Frostreed through Echo Vault and that the guaranteed arm is paid only once per site.

## Final independent score • 95/100

| Category | Score | Observation and recommendation |
|---|---:|---|
| World identity and visual story | 14/15 | The two opposing evacuation orders give the bell towers and ferry a purpose. The indoor floor kit repeats. Give the vault a distinctive threshold. |
| Maps and exploration | 14/15 | The return passages are useful. Most runs still start from the south. Try a sideways approach on the next branch. |
| Shinobi Operations | 14/15 | Reading corrected orders pays off and the flags offer a meaningful choice. Add another type of clue beyond bell arithmetic. |
| Encounters and balance | 14/15 | The untrained parties can finish, but Bellcourt and Inkwell can stretch to eight rounds per part. Keep watching defensive teams. |
| Story, quests and rewards | 14/15 | The residents remember successful missions. Some optional posts could use more local context. |
| Usability and presentation | 15/15 | All five signal choices fit after the landscape fix. The map closes in each tested viewport. |
| Reliability | 10/10 | Fresh and legacy gate checks, 44 two-way mission keys, alarm reset and one-time arm checks passed. |

Verified the revised signal layout at 844×390, with both Engage and Withdraw fully visible. Reviewed all six boss panels in both views on a 390×844 viewport, including the announced later tactic at Bellcourt. The wider matrix sampled the hub and patrol interactions at 375×667, 390×844, 844×390 and 1280×800. The 14-map visual sweep preceded the final decoration changes. Browser testing used Playwright and Chromium 158 with software WebGL. No physical phone, native GPU benchmark, or uninterrupted browser playthrough from New Game to the optional boss. The two-way reward check drives shared mission rules for all 44 posts. It does not manually complete 88 UI battles.

### Captured views

[Landscape signals](expansion/shinobi/844x390-signal.jpg) · [Orders](expansion/shinobi/844x390-orders.jpg) · [Lowmoss in 2D](expansion/shinobi/390x844-lowmoss-boss-2d.jpg) · [Inkwell in 3D](expansion/shinobi/390x844-inkwell-boss-centered.jpg)

### Final journal regression • Node

Score remains 95/100. All 60 fresh Shinobi Lands targets led to the entry post. From Fivegate, all 60 produced a waypoint and none directed the player through a locked return entrance. I tracked an uncleared board post in each destination with AVJournal.follow and followed, progressed through the road via winRound, then serialized and reloaded the world state. Before the local clear, each path used its ordinary gate. Afterward the same post used the shorter route.

| Destination | Before clear | After clear |
|---|---|---|
| Lowmoss | (9,8) | (6,17) |
| Bellcourt | (15,8) | (6,23) |
| Inkwell | (21,8) | (36,17) |
| Watchbell | (27,8) | (36,23) |

The fresh and legacy operation suite passed again. This last check used the shared navigation rules in Node only.
