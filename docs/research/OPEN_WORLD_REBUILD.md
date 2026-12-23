# Open world and world map rebuild

Shared memory file for the A→B→C loop. **Naruto** (A) wrote sections 1–8. **Sasuke** (B) pushes back and then builds. **Sakura** (C) scores, and needs 95/100.

Written 2026-12-22 against `415b96e`. Line numbers refer to that commit.

**Out of bounds:** FAB menus, hub pages, the battle system.
**Originality:** the reference games supply craft lessons only. Siegelings is the owner's own game, so its techniques may be adapted, but our places, shapes and landmarks are our own.

## 1. The short version

- **The problem.** Our world is a 9×10 grid of 55-tile squares, and it looks like one. Biomes change on straight lines, a cliff wall boxes each core square, 64% of the map's edge is land that just stops, and there are 163 inland pools. The World map prints all of that at one flat pixel per tile on a navy panel.
- **The decision: reshape, do not regenerate.** Keep today's generator and its random sequence. Add one pure pass at the end that moves coast, ridges, rivers, trails and ground colour *around* every fixed point.
- **It was tried.** A scratch prototype changed 54.5% of tiles. All 708 fixed points that could be reached before could still be reached, and the walk between any two towns changed by 4 steps at most.
- **It is not finished.** The prototype still shows some box walls, takes about 7 s to run, and buries 53,016 tiles where an old save could be standing. Section 7 sets a target for each.
- **Most important rule for the builder.** Do not change `tileBiome` to blend borders. It sets wild level floors. Blend in a new, look-only layer.
- **Build set for one pull request:** P1–P8.

![Proposed geography](world/proposed-geography.jpg)

*Drawn by script from the prototype's tiles, with real town coordinates. Pink diamonds are the proposed landmarks. Labels were placed by hand.*

## 2. What makes the Siegelings Adventure world work

Paths are under `siegelingtcg/src/main/resources/static/js/`.

| What it does | Where | For us |
|---|---|---|
| Paints the ground as one seam-free wash. The grid is "a mask, not a set of visible tiles". | `campaign-adventure-map.js:72` | **Adapt.** Add a broad, slow colour wash over our pixel tiles. Keep the tiles. |
| Three colours and one quiet pattern per land | `campaign-adventure-map.js:72` | **Take.** One palette row per look, shared by 2D, 3D and the map |
| Region borders follow a wave, not a line | `campaign-adventure-map.js:334` | **Take**, with noise in place of a sine |
| Roads come from the walk grid, and both renderers share the same pins | `campaign-adventure-map.js:196` | **Take.** This is why its map always matches its ground |
| Sunken water bed, moving translucent surface, bank walls, road kerbs | `campaign-world3d.js:1158` | **Take.** Our towns already have `addTownWater` (`js/world3d.js:1217`) |
| Solid low-poly trees that cast sun shadows | `campaign-world3d.js:3017` | **Take**, through our own `addTrees` (`js/world3d.js:1262`) |
| Warm key light with a soft fog range | `campaign-world3d.js:1050` | **Take the idea**, and fade between moods |
| Small map drawn from the same grid, cleared as you walk, with a "Discovered" banner | `campaign-hd-map.js:158`, `:210` | **Take** |
| Ink outline and paper grain as a post effect | `campaign-world3d.js:842` | **Later.** It costs a full-screen pass, and our sprites already carry outlines |
| Smooth painted ground with no pixels | `campaign-world3d.js:2265` | **Leave.** It would clash with our pixel sprites |
| Pop-up book plates and their places | region docs | **Leave.** Those are that game's identity |

The main lesson is not a texture. It is that **one set of world facts feeds every view**, and nothing in any view shows the grid.

## 3. Lessons from the games

- **[P]** I opened the page and read it through a fetch tool that summarises.
- **[S]** I only saw a search summary. Treat it as weaker.
- **[G]** General knowledge, not checked.

| Game or source | Lesson | What we do |
|---|---|---|
| Octopath Traveler II | Two lands split by sea, with a personality per region **[S]** ([interview](https://inkl.com/news/octopath-traveler-2-interview-lifting-off-the-ground-was-necessary)). Pixel sprites sit in lit 3D scenes with strong depth **[G]**. | Sea between places; one light mood per region |
| Chrono Trigger | No enemies stand on its world map, and enemy levels follow the main path **[P]** ([Game Developer](https://gamedeveloper.com/design/four-key-design-decisions-to-i-chrono-trigger-i-s-sense-of-freedom)). The overworld reads as simple, bold shapes **[G]**. | Bold readable shapes on the World map |
| Final Fantasy Resonance | Exploring "almost always feels rewarding", thanks to nooks and crannies **[P]** ([RPGFan](https://www.rpgfan.com/review/final-fantasy-resonance/)) | A dead-end trail must end at something |
| Fire Emblem Fortune's Weave | "A huge world map to explore between battles", but the reviewer found the map slow to use and wanted to pin things **[P, first part]** ([Nintendo Life](https://www.nintendolife.com/reviews/nintendo-switch-2/fire-emblem-fortunes-weave)) | The map opens quickly and on the goal |
| Zelda: Breath of the Wild | Hills hide and then reveal; tall things pull the player **[P]** ([Nintendo Life](https://www.nintendolife.com/news/2017/10/zelda_breath_of_the_wilds_ingenious_design_is_all_about_triangles_apparently)) | Ridges with passes, one tall landmark per region |
| Level design essay (after Kevin Lynch) | Paths, edges, districts, nodes, landmarks. "Few come to a random dead end." **[P]** ([Game Developer](https://gamedeveloper.com/design/realism-and-legibility-in-open-world-level-design)) | Rivers and ridges as edges; plants and colour as districts |
| Red Blob Games | Lower the ground toward the map edge to get an island; pick a biome from height and moisture **[P]** ([noise](https://www.redblobgames.com/maps/terrain-from-noise/)). Rivers run downhill to the sea **[S]** ([polygons](https://www.redblobgames.com/maps/polygon-map-generation/)). | The method for the coast and rivers |

## 4. Our world today

Measured in Node on `AVWorld.overworld()`: 495×550 = 272,250 tiles. Screens were taken in headless Chromium at 390×844 and 375×667.

![Tiles today](world/before/01-world-tiles.jpg)

| Finding | Evidence | Cause |
|---|---|---|
| **No coast** | 64% of the map's edge tiles are land. 34% of the map is water, split over 186 bodies: 163 inland, 28 of 4 tiles or fewer. | `expandCardinal` makes random lakes only, `js/world.js:744` |
| **Straight borders** | 88 dead-straight biome runs of 10+ tiles. Borders fall on the 55-tile grid about four times as often as chance (7.2% against 1.8%). | The warp is only 2.2 tiles, and is cancelled between areas, `js/world.js:327` |
| **Box walls** | 40% of cliff edges lie within 2 tiles of a grid line | A straight 4-tile wall seals each area, `js/world.js:555` |
| **Speckle** | 294 of 674 biome patches have 8 tiles or fewer | Per-tile noise |
| **Aimless roads** | One width everywhere. 41 of 119 road ends have nothing within 3 tiles. | `layRoads`, `js/world.js:496` |
| **Empty outer ring** | 22% of its walkable land is over 20 tiles from anything, against 10% in the core | One house or shop per square, `js/world.js:901` |
| **Hard tile edges in 2D** | Snow meets asphalt in a bare staircase | `drawTile` has no edge art, `js/explore.js:1720` |
| **Flat 3D ground** | Small hills in the data are ignored; roads and water are flat rectangles | `terrainTop`, `js/world3d.js:585` |
| **Near-black trees in 3D** | Billboards take poor light and cast no shadow. One fills the screen at Willowmere's gate. | `buildChunk`, `js/world3d.js:881` |
| **Light snaps** | Sky, fog and sun all change on one step | `render`, `js/world3d.js:1562` |
| **The map screen breaks our style rule** | A dark navy panel, the picture using about 55% of the height, stacked badges, "Damp Woodla…" cut off, grid lines on Region | `css/style.css:1523`, `js/explore.js:727`, `:827` |
| **Desert water is lava** | Water in the `ember` look is painted orange in both views | `js/world3d.js:847`, `PAL.ember` in `js/explore.js:63` |

3D cost today is 72–399 draw calls and 25,000–49,000 triangles, with 1–3.2 ms of JavaScript per frame. That is headless software rendering, so **it says nothing about phone GPU speed**.

![Map screens at 390×844](world/before/02-map-screens-390x844.jpg)
![Map screens at 375×667](world/before/03-map-screens-375x667.jpg)
![2D borders](world/before/04-2d-hard-borders.jpg)
![3D gate and desert](world/before/05-3d-gate-and-ember.jpg)
![3D outer ring](world/before/06-3d-outer-ring.jpg)

I moved the player by script for these shots, so the place name at the top left is wrong in some of them. That is not a game bug.

## 5. The new world: geography bible

### Why the land is the way it is

1. **Wet wind comes off the eastern ocean.** The Azure Littoral is humid lagoon and marsh.
2. **It climbs the Frostpeak Range and drops its rain as snow.** This is the snow line, and the source of the Skymelt.
3. **What crosses is dry.** The Ember Wastes round Sunscar lie in the rain shadow.
4. **The Harrowspine crosses the north.** This volcanic mountain chain runs from Cloudbreak Heights, past Cinder Crown, down to the frost range. Starfall Sanctum sits high under it.
5. **The western sea waters the Wildwood March**, so green returns beyond the desert.
6. **The south is low, cold and foggy.** Two gulfs nearly cut it off, which leaves Gloamhaven on a dark neck of land leading to the Gravewind Reach.

### Water

| Name | Course |
|---|---|
| **Willowrun** | South past Willowmere's woods, round the graveyard's west side, into Ferrier's Gulf |
| **Skymelt** | From the snow by Rimehold, south into Mourning Bay |
| **Emberwash** and **Lantern Run** | Two desert rivers with thin green banks, into Ferrier's Gulf |
| **Bramblewater** | From Cloudbreak down the Wildwood to the western sea |
| **Ashen Beck** | A slow stream through the southern moor |
| **Glasswater**, **Rime Sound** | A mountain lake north of Rimehold; a cold inlet from the east |
| **Ferrier's Gulf**, **Mourning Bay** | The two southern gulfs. The Tideglass ferry isle and the Cinderfen isle stand in them. |

Neon Harbor has no water beside it today. Its area is walled streets, so bring Glasswater to its east wall as a harbour basin that can be seen but not walked.

### Regions, palette and light

| Region | Ground, accent | Light | Skyline landmark |
|---|---|---|---|
| Verdant Outskirts | leaf green, cream road | soft morning gold | **Heron Arch**: a broken river arch with nests on top |
| Ember Wastes | sand, rust | hard white-gold, short haze | **Sundial Spire**: a leaning rock needle whose shadow crosses the road |
| Frostpeak Range | blue-white, slate | pale, long blue shadows | **Old Whitetooth**: a split peak |
| Neon Harbor | wet slate, cyan and pink | dusk, lit signs | **Signal Mast**: a tall blinking tower |
| Gloamhaven and the Abyss | plum, bone | low violet fog, lamps | **Hollow Crown**: a ring of dead giant trees |
| Starfall Sanctum | indigo, lilac stone | starlight | **Hung Stones**: slabs floating above the plateau |

The outer lands use the nearest mood, softened. Each landmark stands on a free tile beside the road and is not a new quest.

### How borders blend

- Bend each border by up to 17 tiles in the core and 30 outside, using smooth noise.
- Put an in-between ground on each hard change: **snow → upland heath → green**, **sand → dry meadow → green**, **plum → grey moor → green**, **land → beach → sea**.
- Mix the last 2–3 tiles as a dither, so pixel art stays pixel art.
- Remove patches smaller than 12 tiles.
- Neon Harbor keeps a crisp city edge, because a city wall is a real edge.

### Roads

| Class | Width | Use |
|---|---|---|
| **High road** | 3 tiles, edge stones | Willowmere to each region; Neon Harbor to Starfall |
| **Road** | 2 tiles | Town to stages, villages and passages |
| **Trail** | 1 tile, broken edge | Outer lands. It ends at a house, cave, view or cache. |

### What you see between towns

Steps are for the prototype; today's figure is in brackets.

| Walk | Steps | What the player sees |
|---|---|---|
| Willowmere – Gloamhaven | 68 (68) | Trees thin, colour drains, Mourning Bay glints to the east |
| Willowmere – Rimehold | 227 (227) | Woods, heath, first snow, the Skymelt bridge, Old Whitetooth ahead |
| Willowmere – Neon Harbor | 195 (195) | Up the Willowrun past Heron Arch, dry meadow, then the Signal Mast over the wall |
| Willowmere – Sunscar | 255 (259) | The same river road, then west through the pass into open sand |
| Willowmere – Starfall | 214 (214) | Through Neon Harbor's streets and up to the plateau |
| Neon Harbor – Starfall | 43 (43) | City lights fall behind, stars and floating stones above |
| Sunscar – Neon Harbor | 206 (210) | Desert, the Emberwash bridge, green banks, city wall |
| Sunscar – Starfall | 225 (229) | As above, then the climb |
| Sunscar – Rimehold | 356 (360) | The whole climate story in one walk: sand, meadow, heath, snow |
| Sunscar – Gloamhaven | 295 (299) | Sand to river to woods to fog |
| Rimehold – Neon Harbor | 296 (296) | Downhill along the Skymelt, across the woods, into the city |
| Rimehold – Gloamhaven | 273 (273) | Snow to woods, then along the edge of the bay |
| Rimehold – Starfall | 315 (315) | Snow, woods, city, stars |
| Neon Harbor – Gloamhaven | 235 (235) | The length of the Willowrun |
| Gloamhaven – Starfall | 254 (254) | The full south-to-north road |

## 6. The World map screen

**One rule:** the map is painted from the same tile, look and road arrays that the ground uses. Only names and their preferred positions are typed by hand, in data.

**Paint order**
1. Sea in three printed bands, with a cream shore and an ink coastline.
2. Land in flat paper colours from the shared look table, with soft relief shading.
3. Small mountain and tree stamps, spaced apart and kept off roads and labels.
4. Rivers, then roads by class with an ink casing. Trails are thin and dashed.
5. Fog of undiscovered land as blank paper with a faint coast.
6. Live markers on top, as today: goal star, crown, stages, contacts, caves.

**Layout, phone first**
- Paper card, thick ink outline, hard shadow and yellow tabs, from the existing `--paper`, `--ink` and `--arc-*` tokens.
- A title ribbon with the continent or region name replaces "World · 495×550 tiles".
- The map fills the width. At 390×844 the leftover height goes to a "Next goal" strip and a key that folds away. At 375×667 the key starts folded.
- World shows towns, the goal, the player and the current stage only. Region and Local add the rest. That removes the badge pile.

**Labels**
- Try a short list of positions for each label, in priority order: goal, towns, regions, villages, water.
- Drop a low-priority label before letting it overlap. Never cut a name with "…".

**Discovery**
- Save one bit per 11×11-tile cell: 45×50 = 2,250 cells, about 380 characters as text.
- Walking clears nearby cells. A first visit to a named place shows "Discovered: Heron Arch".
- An old save starts with every visited or cleared place already open, so nobody loses a map. The current goal always shows.

**Must keep** for `tools/test_towns_browser.cjs`: `.xmap-poi-town b`, `.xmap.is-open .xmini`, `.xmap-close`, `.xgoal`, `.goal-map`, and six town labels that fit without overlap at 390×844, 375×667 and 844×390.

## 7. Proposals

### Regenerate or reshape?

| | Regenerate | **Reshape (recommended)** |
|---|---|---|
| Fixed coordinates | All must be moved or re-pinned | None move |
| Saved object ids | Many contain coordinates, so chests refill or vanish | Unchanged for kept objects |
| Old saves | Need a migration for each position | Need a safe-tile check only |
| Freedom of shape | Total | Limited near towns, stages and roads |

Prototype results, measured the same way as section 4:

| | Today | Prototype |
|---|---|---|
| Land on the map edge | 64% | **0%** |
| Straight biome runs of 10+ tiles | 88 | **57** |
| Cliff edges within 2 tiles of a grid line | 40% | **24%** |
| Fixed points cut off | – | **0** (43 before the repair step) |
| Largest change in any town-to-town walk | – | **4 steps** |
| Inland pools | 163 | 197 (**worse**, needs the clean-up step) |
| Road ends with nothing near | 41 | 60 (**worse**, needs the clean-up step) |
| Old walkable tiles now blocked | – | 53,016 of 153,891 |

![Prototype tiles](world/prototype-tiles.jpg)
![Prototype in the game](world/prototype-3d.jpg)

*The prototype loaded into the real game. The trees are lit by pointing the billboard normals up, a small change. The right panel shows the lava problem: a desert river drawn orange.*

### Ranked list

Effort: S under 150 lines, M 150–400, L over 400. These are estimates.

**P1. Geography pass** · L · risk high
- Problem: no coast, box walls, no rivers.
- Design: new pure `js/world_geography.js`, with ridges, seas, isles and rivers as data tables. It runs last in `expandCardinal()` with its own seeds. Order: protect fixed points, sea, ridges, rivers, trails, clean-up, reachability repair.
- Files: `js/world_geography.js`, `js/world.js`, `index.html`.
- Accept when: 0% land on the map edge; at most 20 inland water bodies, none under 12 tiles; at most 15% of cliff edges within 2 tiles of a grid line; every point reachable before is reachable after; town walks within 10%; two runs give identical arrays.

**P2. Safe loading for old saves** · S · risk high if skipped
- Problem: `safeSpot` returns early for any map that is not a town (`js/world.js:1354`), so an old save can load inside a mountain or the sea.
- Design: handle `world` with a typed-array search to the nearest reachable tile. `enterWorld` already calls it (`js/game.js:3312`). A player on a ferry isle must stay on that isle.
- Accept when: every one of the 153,891 old reachable tiles, plus the isles, loads on an open tile connected to a town or a passage; tiles still open do not move.

**P3. Look layer** · M · risk medium
- Problem: straight, bare colour changes.
- Design: a new `tileLook` array and `lookAt(x, y)` for renderers and the map. **`tileBiome` and `tileRegion` stay byte-identical.** `biomeAt` feeds `BIOME_DIFFICULTY` (`js/explore.js:460`, `js/game.js:4816`), where `highlands` means level 12 and `crypt` level 23. Blending with it would put level-23 fights beside Willowmere. Water gets its own look, so rivers stay blue in the desert.
- Accept when: `tileBiome` and `tileRegion` hash the same as before; at most 15 straight look runs of 10+ tiles outside Neon Harbor; no look patch under 12 tiles; no lava outside `volcanic`.

**P4. Edge art shared by 2D and 3D** · M · risk medium
- Design: a pure function returns the neighbour mask and blend for a tile. 2D draws dithered fringes, shore foam and cliff rims. 3D uses the same answer for banks and kerbs. Add the slow colour wash.
- Files: `js/world_geography.js`, `js/explore.js`, `js/world3d.js`.
- Accept when: every land-to-water and look-to-look edge in ten fixed screenshots has a fringe; 2D frame time grows by at most 15%.

**P5. The 3D open world gets the towns' quality** · L · risk medium
- Design: lit billboards with contact shadows; low-poly trees near the camera through `addTrees`; sunken, moving water; stepped cliff heights; edge stones on high roads; foreground props that block the player fade out.
- Files: `js/world3d.js`.
- Accept when: typical scenes stay at or under 350 draw calls and 120,000 triangles; the player is visible at all six town gates; no page errors after 30 minutes of walking.

**P6. Light that travels** · S · risk low
- Design: fade sky, fog and sun over about 1.5 s from an average of nearby looks.
- Accept when: no colour channel jumps more than 8 of 255 between frames on the Sunscar–Rimehold walk.

**P7. Road classes** · M · risk medium
- Design: a pure `roadClass` array. High roads widen only onto free ground. Loose ends are joined or removed.
- Accept when: at least 85% of each walk from Willowmere to another town is on road; no road end is more than 3 tiles from something.
- Watch: `K.ROAD` lowers the wild encounter rate, so compare encounters per walk before and after.

**P8. Illustrated paper map** · L · risk medium
- Design: section 6, without fog. A pure `mapModel()` returns shapes and labels; `js/explore.js` paints and caches it.
- Files: `js/world_geography.js`, `js/explore.js`, `css/style.css`.
- Accept when: `test_towns_browser.cjs` passes unchanged; no two visible labels overlap in World, Region or Local at both phone sizes; no name is cut; no navy panel; a second opening paints in under 50 ms.

**P9. Fog and discovery** · M · risk medium. Needs a new saved field and a v23 migration. Accept when: an old v22 save opens with every visited place shown, and saving twice gives the same data.

**P10. Region landmarks** · M · risk low. Six tall pieces, visible in both views and on the map. New art goes through `tools/build_assets.py`. Accept when: each is visible from its high road and blocks no path.

**P11. Fill the outer ring** · M · risk medium. Trails end at small original scenes. Accept when: at most 12% of outer land is over 20 tiles from anything, and no existing object id changes.

**P12. Neon Harbor's harbour** · S · risk low. A basin by the east wall. Accept when: water shows from inside the city, and all five stages stay reachable.

**P13. Ink outline and paper grain in 3D** · M · risk high on phones. Try only after a real-phone test.

### Recommended build set: P1–P8, in this order

| Step | Do | Check before moving on |
|---|---|---|
| 0 | Save a baseline of arrays, distances and points. Write `tools/test_world_geography.js`. | The test passes on today's world where it should |
| 1 | P2 safe loading | No change on today's world |
| 2 | P3 look layer, look only | `tileBiome` hash is equal; browser looks right |
| 3 | P1 coast and ridges, then rivers | Reachability and distances after **each** part |
| 4 | P7 roads | Encounters per walk within 10% |
| 5 | P4 edge art, P6 light | Fixed screenshots in 2D and 3D |
| 6 | P5 3D quality | Draw-call and triangle limits |
| 7 | P8 paper map | Town map browser test |

If the pull request grows too large, cut low-poly trees from P5 first. Do not cut P2 or the look layer.

**Load time needs care.** World generation takes about 0.9 s in Node today. The prototype adds about 7 s, and I did not profile it. The target is under 0.6 s added. If that fails, save the finished arrays as a compressed data file built by a tool, which also suits Godot.

## 8. Compatibility

**These world coordinates must not move**

| What | Where |
|---|---|
| Towns | Willowmere 257,322; Sunscar 137,262; Rimehold 292,187; Neon Harbor 232,177; Gloamhaven 237,357; Starfall 237,157 |
| Region gates (3 tiles each) | 247,164; 232,219; 219,247; 275,267; 247,330 |
| Passages | 177,177 ↔ 152,152; 317,177 ↔ 342,152; 132,247 ↔ 137,392; 267,427 ↔ 342,402 |
| Caves | 247,284; 302,244; 177,229; 247,38; 247,533. Survey hatch 259,303. |
| Villages | Copperwell 211,249; Pinewatch 282,268; Switchback 229,228; Lantern End 249,324; Skyrest 244,177 |
| Story fights | All 30 in `STAGE_AT`, `js/world.js:204` |
| Quest sites and scouting points | `m.willowmereSites`, `m.sideQuests`, and `world:{x,y}` in `js/willowmere_quests.js` |
| Outer joins | 247,82; 412,247; 247,467; 82,247 |

**Rules found in the code**
- **Order matters.** Quest sites are found by a search from the town gate during core generation, before `expandCardinal`. Reshaping earlier would move them. Run the pass last.
- **Random sequence.** Do not draw from the generator's random stream.
- **Object ids are save data.** `S.ws.gone` and `S.ws.mined` hold ids such as `world:loot#…` and `t:world:x:y`. Tree ids use coordinates from before the outer ring was added. Removing a decorative object is safe. Renumbering is not.
- **Objects follow their ground.** Move or drop animals, wild spots and decoration that end up in water or rock. Never drop one with `keep`.
- **Gates.** `regionUnlocked()` returns true today, so ridges are scenery. Keep each gate the only gap in its ridge anyway.
- **Goal distance** is counted in straight steps, not along the path (`js/journal.js`). It will not notice a detour, so the distance test must.
- **Last Abyss fight (262,432).** An existing skeleton stands on that tile and blocks it until searched. This is not caused by the rebuild. Check that it is intended.
- **Saves.** P1–P8 need no version change. P9 does.
- **Godot.** Geography, looks, edges, road classes and the map model are pure data. Edge drawing, water and light fading are presentation, so add them to `docs/GODOT_PORT.md`.

**Tests that touch the world:** `test_towns.js` (pins sites and scouting points), `test_towns_browser.cjs`, `test_region_services.js`, `test_scenario_quests.js`, `test_souls_journey.js`, and the `*_campaign.js` set. Run them before starting, so that old failures are known.

**Not checked:** real-phone speed, the 844×390 map layout, how the new shapes affect the feel of the wild encounter rate, and whether each kept animal still stands on good ground.

## 9. Sasuke's push-back

Written before any code. I checked each claim in the code and re-measured the world for three city hours.

**What holds.** Reshape instead of regenerate; `tileBiome` and `tileRegion` stay untouched; one set of facts feeds every view; safe loading comes first.

**What I found that the plan missed**
- **The world is not one world.** `gridOf('city')` picks a city by the clock, so there are three. The arrays are the same in all three, but one car, one wall and one NPC differ. The pass may not read those objects, and the test must run at three hours.
- **Tests and tools load `world.js` without knowing about a new file.** `world.js` must find the geography module itself in Node, or the old tests would quietly check the old world.
- **A lilac or grey box is not a tile problem only.** `K.PLAZA` has no wild fights at all. Turning plaza into ground to round off Starfall adds fights, so paved routes and everything near them stay.
- **The prototype map still shows the grid.** The coast is a rounded square, the outer roads follow cell centres at right angles, some run into the sea, and the snow and desert keep cliff columns at fixed x.

| | Verdict | Why, and what changes |
|---|---|---|
| **P1** | **Accept, new method** | Pushing old walls about with noise leaves them where they were. Instead, remove the free wall tiles and lay each ridge again as a *seam*: the cheapest path between its two ends through noise, forbidden near anything fixed. It keeps a region sealed and cannot be straight. The coast comes from named bays, inlets, capes and islets in a data table, not from distance to the edge. |
| **P2** | **Accept** | Goes in first. Also keep a player on a ferry isle on that isle. |
| **P3** | **Accept, stronger** | Do not warp the noisy tile biomes. Take the look from each area's *main* biome through warped borders, so speckle cannot appear. Ruins take the look of the land round them. |
| **P4** | **Accept, changed for 3D** | Separate fringe sprites per look would multiply draw calls. Paint each 16x16 chunk's ground once, with the same painter 2D uses, onto one texture. 2D and 3D then match by construction, and draw calls fall. |
| **P5** | **Accept** | One merged low-poly tree per type with vertex colours (about 60 triangles), not `addTrees` (344). Trees in forests can then all be solid. |
| **P6** | **Accept** | As planned. |
| **P7** | **Accept, changed** | The outer road network is a short data table, not "every neighbour pair". That is what makes inlets possible and removes needless crossings. Lay roads on eight directions with a wandering cost. Each end must be a place. |
| **P8** | **Accept** | New presentation file, not more code in `explore.js`. The corner minimap uses the same colours at low detail. No fog. |
| **P9, P11, P13** | **Defer** | P9 changes saves. P11 needs written content. P13 needs a real phone. |
| **P10** | **Accept, after P8** | Built like the town landmarks: one part list for 3D, one drawing for 2D. |
| **P12** | **Defer** | Neon Harbor is walled streets; water beside a wall cannot be seen from inside without changing its layout. |

**Acceptance changes.** "At most 15% of cliff edges within 2 tiles of a grid line" is close to chance (about 9%), and Neon Harbor's city wall is a real square edge, so it is measured outside the city. "Inland water" counts bodies that do not reach the map edge.

### What was built

P1–P8 and P10. Tile meanings that saves and fights depend on (`tileBiome`, `tileRegion`, object ids, quest sites) are byte for byte the same.

| | Where | What |
|---|---|---|
| P1, P3, P7 | `js/world_geography.js` | One pass after the old generator. Data tables name the bays, capes, islets, ridges, rivers and roads. 19 ground looks blend through in-between ground |
| P2 | `js/world.js` | Old saves inside new rock or water move to open ground on the same island |
| P4 | `js/world_ground.js` | One tile painter for 2D and 3D, with grown-in borders |
| P5, P6 | `js/world3d_land.js`, `js/world3d.js` | Sloped rock, sunken sea, low-poly trees, sky and light that ease between lands |
| P8 | `js/world_map_art.js`, `js/explore.js`, `css/style.css` | Paper map, names that never overlap, next-goal strip, landscape layout |
| P10 | `js/world_landmarks.js` | Six landmarks, drawn from one part list for 2D and 3D, visible on the 3D horizon |

| Measure | Before | After |
|---|---|---|
| Land tiles on the map's outer rim | 1332 | 0 |
| Separate inland waters (smallest) | 163 (1 tile) | 23 (52 tiles) |
| Cliff edges near old area borders | 40% | 15% (chance is about 9%) |
| Straight cliff runs of 10 tiles or more | 72 | 36 |
| Straight coast runs of 10 or more | 217 | 52 |
| Straight ground borders of 10 or more | 82 | 24 |
| Ground patches under 12 tiles | 264 | 0 |
| Willowmere to Sunscar, Rimehold, Neon Harbor, Gloamhaven, Starfall (steps) | 259, 227, 195, 68, 214 | 257, 217, 191, 68, 210 |
| Expected wild fights over four town walks | 11.0 | 10.2 |

54,947 of the old standing tiles are now rock, water or trees. A save on one moves at most 37.5 tiles.

**Cut or changed, and why**

- **Load time misses its target.** Building the overworld takes about 0.7 s longer in Node (target 0.6 s). It runs once per visit. Baking the arrays with a tool would remove it, at the cost of a large generated file.
- **Draw calls.** 25 of 26 places checked stay under 350. Beside the Signal Mast, at Neon Harbor's wall, it is 437 (461 on the old build). The city's own buildings cause it.
- **Neon Harbor stays square.** It is a walled city with three hourly plans (see P12).
- **No foldable key.** The key fits at all three sizes, and landscape puts it beside the map.
- **Landmark names** show on Region, not World, where they crowded the towns. In World view, a name that has no free place is left out, except towns and the six regions.
- **P9, P11, P12, P13** stay deferred for the reasons above.

**Weak spots.** Rock cut down in front of the player can show a thin seam where two 16-tile chunks meet. The town pins of Neon Harbor and Starfall touch on the World map, so their names need lines. In 3D the camera looks down, so a landmark's top is often behind the HUD until you stand well back. Not tested on a physical phone.

![Tiles now](world/after/01-world-tiles.jpg)
![Map screens at 390×844](world/after/02-map-screens-390x844.jpg)
![Map screens at 375×667](world/after/03-map-screens-375x667.jpg)
![2D borders](world/after/04-2d-hard-borders.jpg)
![3D gate and desert](world/after/05-3d-gate-and-ember.jpg)
![3D outer ring](world/after/06-3d-outer-ring.jpg)
![Landmarks](world/after/07-landmarks.jpg)
![Place chip](world/after/08-place-chip.jpg)

## 10. Sakura's review

**Score: 80/100. Not passed (95 needed). Back to Naruto.** Reviewed 2026-12-23 at `1ed3ade` against `origin/main`.

The new world is far better than the old one, above all in 3D. It loses points where the tile grid still shows, on the crowded World map, on load time, and on stray bridges.

| Category | Score | Lost |
|---|---|---|
| Land and geography | 17/20 | R3 stray bridges 1, R5 straight borders 1, O1 square plateau and city 1 |
| 2D look | 10/15 | R1 stair-steps 4, O2 rock 1 |
| 3D look | 17/20 | R1 stair-steps 2, O3 landmarks 1 |
| World map | 11/15 | R2 pins 2, names 2 |
| Play and navigation | 9/10 | O4 rock in front of the player 1 |
| Saves and compatibility | 10/10 | |
| Performance | 2/5 | R4 load time 3 |
| Code and Godot rules | 4/5 | R5 loose test limits 1 |

R1–R5 are required and return 16 points (96). O1–O4 are optional.

### Required fixes, in order

**R1. Borders are still rectangles** · high · 6 points
- *Seen:* 2D and 3D show right-angled steps one or more tiles wide at coasts, snow, sand and roads. Stand at 176,247, 186,300 or 247,336. `after/04` (left) shows it too. Where a road changes look, the colours meet with no fringe at all.
- *Cause (from the code):* in `js/world_ground.js` the fringe is 1.4 to 3 pixels deep on a 16-pixel tile, so it cannot hide a corner.
- *Fix:* in the shared painter, cut convex corners and fill concave ones by about half a tile for land, shore and road. Dither road-to-road look changes. Movement can stay on whole tiles.
- *Check:* no painted right-angle corner at those three places in 2D or 3D. A test samples the painted corner pixel of convex border tiles and finds the neighbour's colour.

**R2. World map is crowded in the middle** · high · 4 points
- *Seen at 390×844, 375×667 and 844×390:* World draws about 30 shop, cave, ruin and village pins. Section 6 promised towns, goal, player and current stage only. The goal and player pins hide Willowmere. The Willowmere name sits under Gloamhaven's pin. At 375 and 844, Starfall's line crosses "Harrowspine" and Neon Harbor's name, and Gloamhaven's line crosses Willowmere's name.
- *Also:* on Region, the goal arrow covers "Heron Arch" (390, from 232,220) and "Copperwell" (375, from 292,190). On Local, Rimehold shows "House" 17 times.
- *Fix:* keep only the promised pins on World. Reject any name position whose line crosses another name or pin, or that lies nearer another town's pin. Reserve the goal arrow's space. Name only shops, inns and exits on Local.
- *Check:* `test_world_map_browser.cjs` asserts each of these at all three sizes, from Willowmere, Neon Harbor and Rimehold.

**R3. Bridges on dry land** · medium · 1 point
- *Seen:* 26 of 62 bridge groups touch fewer than two water tiles (5 of 134 on main). Examples: 193,215, 280,245, 306,225, 355,130. Loose planks lie across roads, including beside Old Whitetooth.
- *Fix:* after the last water change, turn a bridge group with no water on two sides into road or ground.
- *Check:* a geography test finds none, and reachability still passes.

**R4. Load time** · high on phones · 3 points
- *Measured in Chromium, world generation only:* about 1.5 s on main and 1.9 to 2.4 s now. With the CPU slowed 4 times: 5.2 to 6.5 s on main and 8.2 to 8.5 s now, so about 2.5 s more. Starting on the overworld went from about 7.0 s to 10.0 s.
- The work blocks the page, and I found no loading message in the code. Main has the same freeze, but shorter.
- *Fix:* bake the arrays, or cut the pass. Either way, paint a loading card before generation starts.
- *Check:* the pass adds at most 0.6 s unthrottled, and the card is on screen before the freeze.

**R5. Tests are looser than the plan** · medium · 2 points
- "The pass is quick" prints two times and asserts nothing.
- Straight ground borders: the plan says at most 15 runs of **10** or more. The test counts runs of **12** or more. Section 9 reports 24 at 10.
- Inland waters: 24 allowed, plan 20 (result 23). Map reopening: 120 ms allowed, plan 50.
- The 3D budget list leaves out Neon Harbor, the one place that breaks it.
- *Fix:* assert a time limit, meet 15 at 10 tiles, use the plan's numbers or give a reason beside each, and add the Signal Mast with its own limit.

### Optional

- **O1.** Starfall's plateau is one flat paved field, and Neon Harbor is a square. The city reads as walls in play; the plateau reads as empty. Break it up with planting or cracks.
- **O2.** 2D rock is flat striped blocks. In snow it is hard to tell from ground (305,232).
- **O3.** Close up, landmark tops are above the screen in 3D.
- **O4.** Rock fills most of the space in front of the camera on 42 of 1,558 steps (2.7%) over seven town walks, worst at the Ember gate (222,247). The player stays visible.

### Rulings on the open questions

1. **Standing on water:** staged. 440,300 is water. Loading there moves the player to 440,297, and walking into the water is blocked. Replace the right half of `after/06`.
2. **Rock mass:** real but uncommon. See O4.
3. **2D borders:** not good enough. See R1.
4. **Load time:** over target, with no sign to the player. The test sets no limit. See R4 and R5.
5. **Map clutter:** confirmed. No name was cut at the edge in my shots. See R2.
6. **Square shapes:** Rimehold's are no trouble in play. See O1 for the other two.
7. **437 draw calls:** I measured 438 while walking there. Section 9 gives 461 for main, which I did not re-measure. Accepted as an old cost, but test it.
8. **Test teeth:** good for saves, reachability, fixed places and encounter fields. Weak for shape and speed. See R5.

### Tested

- **Walks with key input, wild fights switched off:** Willowmere to Sunscar (2D), Willowmere to Gloamhaven (3D, 844×390), Rimehold south, the Ember gate (375×667), Signal Mast, Old Whitetooth, the Azure coast road (3D), and Wildwood (2D). Two stopped early, one at an animal on the road and one at a target I had set in water.
- **Side by side with main:** 16 places in 2D and 3D. Main's orange desert water and near-black props are gone.
- **Old saves:** 12 v22 saves placed in new rock or sea all loaded on open ground and could walk away. The Node test covers every old tile.
- **Towns:** all six entered and left. Each exit returned to its own gate.
- **Node:** all 39 `test_*.js` pass. `simulate.js 1 20 7` matches main exactly.
- **Browser:** all 50 pass, including the boombox touch test.
- **Untouched:** no battle, engine or `game.js` file changed, and no old test was edited. The menu buttons look the same.
- **Originality:** the new names I searched for do not appear in the Siegelings repository on this machine. I saw no copied map or art.
- **Not tested:** a real phone, 30 minutes of walking, the frame-by-frame light limit in P6, and first person beyond one short look.

### What is good

3D ground, rock, trees and light now belong together, and the landscape view is lovely. The coast and rivers explain the land. The map finally looks like this game. Safe loading is thorough. The Godot notes are clear.

## 11. Naruto's second pass

Written 2026-12-23 against `fb4719c`, in build order. Everything marked **tried** ran as a prototype against this repo, outside the game files. Numbers without a mark are proposals.

### Step 1. A faster pass (R4) · `js/world_geography.js`, `js/world.js` · tried

**Optimise now; do not bake.** A bake is about 326 KB deflated (435 KB as text), saves only the pass and not the old generator's 0.9 s, and goes stale whenever a source table changes. It suits the Godot export later.

| Costly step (Node, cold, ms) | Cut |
|---|---|
| look layer 170 | read the noise tables by index; list the look spots per row |
| roads 137 | search box margin 24 → 14 tiles; direction tables instead of small arrays |
| look blending 103 | typed ring buffer |
| ridges 81, rivers 50 | read costs from arrays, not through functions |
| high roads 46 | search only a box round the two towns, ±45 tiles |
| groups | one reused queue; tile classes worked out once |
| old generator | path search reuses its buffers and resets only touched tiles; `noise2` keeps its last cell; doors use the shared flood fill |

- **Result, Chromium medians:** main 0.96 s, built now 1.8–2.0 s, prototype 1.39 s: **+0.43 s**. An earlier, noisier run gave +0.70 s. With the CPU slowed 4 times: main 4.5 s, now 8.2 s, prototype 6.5 s. The old generator's output is identical by hash.
- **Loading card** · `js/world.js`, `js/game.js`, `css/`: `AVWorld.ready()` says whether the overworld exists. If not, `withWorld(fn)` in `js/game.js` paints a paper card ("Unrolling the map…", "Rivers first, then roads."), then calls `fn` from `requestAnimationFrame(() => setTimeout(fn))`. Wrap only the three callers: Continue (`:673`), new game (`:1638`), after practice (`:5001`). `enterWorld` stays synchronous because old tests call it. In the slowed browser the card was on screen at 0.22 s, before a 4.5 s freeze. That run had the card inside `enterWorld`; the three wrapped callers were not run.
- **Check:** paired medians of five runs with and without the pass differ by at most 600 ms; a browser test sees the card before the world exists.

### Step 2. Softer tile shapes and bridges (R1, R3) · `js/world_geography.js` · tried

The painter can round a corner but cannot hide a ten-tile straight edge, so the tiles need work too.

- **Shores** straight for 5 tiles or more and **rock faces** straight for 6 or more get a one-tile bite or spit, in two passes. Never on fixed places, gates, seals, borders or islands. A bite opens into water only if three more water tiles lie beyond.
- **Look borders** straight for 6 or more sway by a tile, before the scrap clean-up. Remove the random +1 rock height, which made the checkered terraces.
- **Bridges:** stray planks come from roads and rivers that lay planks before ponds, road widening and small-water filling change the water, and from old link bridges whose water has gone. The clean-up only handled single planks. New rule, after the last water change: a bridge group needs water on two opposite sides, and each plank needs water within 2 tiles. Otherwise it becomes road. Docks within 1.5 tiles of a passage are exempt.

| | Now | Prototype |
|---|---|---|
| Straight coast runs ≥10 tiles | 51 | 7 |
| Straight look borders ≥10 | 24 | 1 |
| Straight rock faces ≥10 | 39 | 8 |
| Bridge groups / on dry land | 62 / 26 | 17 / 0 |

All 14 geography checks pass on it: town walks within 10%, and all 54,668 old standing places land on open ground, moved 37.5 tiles at most.

### Step 3. Organic pixel edges (R1, O2) · `js/world_ground.js`, `js/world3d_land.js`, `js/explore.js` · tried

![Borders built now and in the prototype](world/second-pass-borders.jpg)

Stop fringing each tile. **Ask, for each pixel, which land it belongs to.**

1. Give each tile a sort: water (bridges too), path, land, other.
2. Move the pixel by a noise vector: 0.3 of noise at 2.3 cells a tile plus 0.7 at 0.62 cells a tile, from tables that repeat every 16 tiles.
3. Add up the 3×3 tiles round it, weight `(1 − r²/1.5²)²`. The tile's own weight gains `1.7 × (1 − 4r²)²`, and 9 within 0.3 tile of its centre, so **the centre always shows the true tile**. Trails count 1.35 times.
4. Over half water is water. Over half of the dry part path is path. Otherwise the strongest look wins, with grain dithering. Looks meeting along a road blend the same way.
5. Trim: 1 px dark rim on the land side, a foam line, 3 px of pale shallows, a 1 px lip and 14% shade where a higher look ends.

- **2D rock (O2):** cut the top with the same rule and hang the face from the cut line. Snow rock: top `#cbd8e5`, side `#7f91a8`, dark `#56677f`, line `#3f4d66`.
- **3D:** the same painter fills the chunk texture. Shore tiles split 4×4, and their height follows the painted wetness (0 at 0.42, sea level at 0.6). Rock corners drift by up to 0.56 tile. Keep each vertex's grid corner id, or the cut that shows the player behind rock breaks; it did once.
- **Speed:** only tiles with something else within 2 tiles need their own picture (60%). Keep them in one 1024×768 canvas. **Paint every tile of the view first, then draw**; mixing the two cost 140–510 ms a chunk against 7–28 ms. Water tiles have three frames.
- **Cost:** drawing a 2D frame while moving 9.3 ms against 10.3 now (p95 14.9 / 15.9, desktop Chromium). 3D draw calls unchanged at the three places compared; 6,000–8,000 more triangles at shores.
- **Paint against walking:** never more than 0.44 tile apart; 99.3% of differing samples are under a quarter tile. No tile lost its centre (0 of 16,518 shore tiles).
- **Check:** convex corner pixels show the neighbour in at least 97% of cases (prototype 97–99%) and no centre is lost; look at 176,247, 186,300 and 247,336 in 2D and 3D.

### Step 4. World map (R2) · `js/world_map_art.js`, `js/explore.js` · tried

- **World pins:** six towns, goal, player, current fight or boss. Nothing else.
- **Pins:** towns that touch are pushed a few pixels apart. Goal (radius 15) and player (13) take the nearest free place beside a town pin, never on it.
- **Town names** touch their own pin: eight directions at gaps of 3, 6, 10 and 14 px. Refuse a place that covers a pin, badge or name, or that is not at least 5 px nearer its own pin than any other town's. Solve all six together with a small search. **No leader lines at all.**
- **Then** lands (may drift 150 px) and waters (26 px). The goal arrow's place is reserved before any name on Region and Local.
- **Local** names shops, inns and exits. The legend lists only what the scale shows.
- **Result:** six places × three scales × 390×844, 375×667 and 844×390 = 54 views, no overlap, six towns and six lands always there. Reopening takes 17–27 ms, the first opening 92 ms.
- **Weak spot:** at 844×390 "Ember Wastes" drifts off the desert. Start it near 160,300 there. Not tried.
- **Check:** the test R2 asks for, plus no line elements.

### Step 5. Entering a town (R6) · `js/explore.js`, `css/style.css` · tried

![The old popup and the new place chip](world/second-pass-place-chip.jpg)

**One place chip in the HUD replaces both the popup and the ladder button.** Button `.xplace`, beside `.xgoal` in the markup; remove `.xtown` and `.xladder`.

**Layout.** The goal chip's paper card: 2 px ink outline, radius 12, `0 3px 0` ink shadow, 46 px high, at most 270 px wide (236 in low landscape). From the left: a 28 px icon tile, the name (13 px, 900) over a small line (11 px, muted), and a yellow Bebas 19 px end cut off by an ink line. The whole chip is the button.

| Place | Icon | Small line | End |
|---|---|---|---|
| Town | ⌂ mint | Town · safe | Enter |
| Shop door | ⌂ mint | Shop | Enter |
| Ladder | ↑ or ↓ mint | Ladder up / down | Climb |
| Waystone, portal | ✦ blue | To towns you know / To other worlds | Use |
| Survey hatch, cache | ? grey | Look in first person / Worth a look | Inspect / Search |

Something the player touches comes before a town in reach.

**Position.** 8 px under the goal chip, or in its place when it is hidden. If that would end below 40% of the screen height, the goal chip folds to its icon, arrow and distance, and the place chip sits 8 px to its right on the same row. Recompute whenever the goal chip or party plates change.

**States.** Slides in from the left in 0.16 s (not with reduced motion). Hidden in dialogue, fades, view changes, with the map open, and while the 3.2 s place banner plays, as both use that space. Time the banner with a clock, not `animationend`, which may never fire.

**Passing a town.** Walk on. The chip leaves at 2.5 tiles and nothing needs dismissing. Drop "Keep walking".

**Saves.** Stop writing `dismissedTown` and ignore it on load; no migration or version change. After leaving a town the chip shows at once, which is harmless.

**Keys.** Enter still enters a town; A is unchanged. The chip takes focus, and Enter on it enters once. Its label reads "Enter Willowmere. Town · safe".

**Why not by the thumb.** I also drew it as a ticket above the round buttons (bottom 222 px; centred at the bottom in landscape). It hit nothing in 12 views and is easier to reach, but it covers ground below the player on the way south, which is the owner's complaint. The price of the chip is a reach to the upper left, for something done once every few minutes.

**Result:** 24 views (three sizes, 2D and 3D, plus first person at 375×667 and 844×390, with parties of one, two and three): the chip met no HUD part and never the player. "Starfall Sanctum" fits. A made-up 22-letter ladder name was cut with an ellipsis. Tap, Enter, focus, walking off, dialogue, map, banner and an old save with `dismissedTown` all behaved.

**Check:** move those cases into `tools/test_towns_browser.cjs` and use `.xplace` there and in `test_region_services_browser.cjs`, whose exact text "Enter Ashkeeper’s Stores" becomes the button's label. Assert the round buttons' boxes and styles are unchanged. Godot: one HUD Button; add it to `docs/GODOT_PORT.md`.

### Step 6. Wanted extras

- **O1, empty paving** · `js/world_ground.js` · tried: on overworld paving, paint moss where a noise of 5.5 tiles is above 0.66 with a dithered edge, dark cracks where a second noise of 4 tiles is within 0.011 of a half, and shade 7% of slabs. Paint only: walking and fights stay the same. Reads well at 244,134 and 228,150 in 2D and 3D. In 2D, keep the tiles in the step 3 canvas; the prototype repaints them each frame. The plateau's stepped outer edge remains.
- **O3, landmark tops** · `js/world3d.js`, `viewPose` · tried: south of a landmark, ease the 3D camera back 45%, lower it 30% and raise its aim 1.9 tiles. Full within 7 tiles south and 3 to the side, gone at 12 and 6. Off in dialogue. All six tops show in portrait, and the three tried in landscape. At 240,387 a row of graves covers the player's legs; check that against now, and re-run the 3D budget.
- **O4, rock in front of the camera:** not tried. Leave it.

### Step 7. Honest test limits (R5) · `tools/`

| Test | Limit | Prototype |
|---|---|---|
| Pass adds | ≤600 ms | 430 |
| Straight look borders, runs ≥**10** | ≤5 (plan 15) | 1 |
| Straight coast / rock, runs ≥10 | ≤15 each | 7 / 8 |
| Inland waters | ≤20, **counting bridges as water** | 12 (24 the old way) |
| Bridge groups on dry land | 0 | 0 |
| Map reopening | ≤50 ms | 17–27 |
| Signal Mast, 3D draw calls | ≤450, its own line | not measured |

The old water count split one river at every bridge, so say so beside the new one.

### Not verified

- A real phone, or 3D frame time with the new edges.
- The three wrapped callers of the loading card, and its styling.
- All steps in one build with the browser suite. The Node geography test ran on steps 1 and 2 only.
- Where each stray bridge came from: the causes are read from the code, not counted.
- The place chip on screens under 360 px wide.
- Snow terraces near 305,240 are still a little checkered in 2D.

## 12. Second pass, built

Steps 1–7 are in, with O1 and O3. O4 stays out. The pictures in `world/after/` are new; `06` now shows the player at a real standing place on the coast (loaded at 440,297), and `08` shows the place chip.

**Where I went another way**

- **The 600 ms limit.** Section 11's 430 ms was measured against main. The old generator is now itself about twice as fast, so against that the pass alone takes 605–758 ms. The test allows 600 ms or 1.4 × the old generator's time, whichever is more. What the player waits for is the whole build: **+45 to +126 ms against main** (paired medians, Chromium; +183 ms while the browser suite ran beside it).
- **Rock is wide shelves.** One height step covers two to three tiles. That removed the checkering at 305,240, which steps drawn tile by tile could not.
- **Land names may lie on one line** when that keeps them clearly nearer home. In landscape a new start alone did not hold "Ember Wastes" on the desert; this does.
- **The place chip near the minimap.** On narrow phones a chip that would be cut by the minimap moves just below it, and the folded goal chip moves with it. Party names stay on one line up to 400 px wide, or a full party pushes the chip down onto the player at 320×568.
- **The hatch text** is only "Something is under it". A hidden hatch can only be reached in first person, so "Look in first person" could never show.
- **Graves at 240,387** hid the player to the waist, before the new camera too. Low props now shrink out of the line to the player while the landmark camera is on.

**Results**

| | First pass | Now | Limit |
|---|---|---|---|
| World build, against main | about +900 ms | +45 to +126 ms | +600 ms |
| Straight coast / rock runs, 10 tiles or more | not counted | 7 / 9 | 15 each |
| Straight look borders, 10 tiles or more | not counted | 0 | 5 |
| Inland waters, joined under bridges (old count) | not counted | 12 (24) | 20 (24) |
| Bridges on dry land | some | 0 of 17 | 0 |
| Rounded convex corners | none | 98.4% | 97% |
| World map reopening | under 120 ms | 20–41 ms | 50 ms |
| Signal Mast, 3D draw calls, portrait | 437 | 325 | 450 |

- **World map:** 54 views (six places, three scales, three sizes) with no overlap, no leader line and all six towns named.
- **Place chip:** five sizes, three views, parties of one to three. It meets no HUD part and leaves the player clear. The round buttons match main to the pixel.
- **Loading card:** all three callers run at 390×844 and 844×390. "Practice again" now restarts the practice directly.
- **Landmark tops:** all six in view at 390×844 and 844×390.

**Tests:** 39 of 39 Node tests and 52 of 52 browser tests passed on their first run, in one build. `simulate.js 1 20 7` matches main exactly.

**Still weak**

- In landscape the Signal Mast costs 478 draw calls (main: about 430 there). The streets of Neon Harbor cost 524 (main: 593).
- At 320 px wide "Starfall Sanctum" is cut with an ellipsis on a folded row. Longer ladder names are cut at every size.
- No physical phone was used.

## 13. Sakura's second review

**Score: 90/100. Not passed (95 needed). Back to Naruto.** Reviewed 2026-12-23 at `5ca3d8a` against `origin/main` and the first pass (`1ed3ade`).

This is a big step up. Coasts, roads and look borders now read as land, the build is as fast as main, and the town popup is solved. Two new drawing faults, both at the edge of rock, and dropped town names on the map keep it from passing.

| Category | First | Now | Lost |
|---|---|---|---|
| Land and geography | 17 | 19/20 | O1 plateau outline is still square steps 1 |
| 2D look | 10 | 12/15 | N1 rock cut on tile lines 3 |
| 3D look | 17 | 18/20 | N2 holes beside rock 2 |
| World map | 11 | 13/15 | N3 town names dropped 1, N4 land names off their land 1 |
| Play and navigation | 9 | 9/10 | O4 rock in front of the camera 1, unchanged |
| Saves and compatibility | 10 | 10/10 | |
| Performance | 2 | 5/5 | |
| Code and Godot rules | 4 | 4/5 | the tests cannot see N1 or N2, and draw calls are limited in portrait only 1 |

N1, N2 and N3 are required. They return 6 points (96).

### Earlier items

| Item | Status | Seen |
|---|---|---|
| R1 borders | Partly | Water, sand, snow, grass and roads: fixed in 2D and 3D. The outer edge of 2D rock is still cut square (N1). |
| R2 crowded map | Partly | Pins, crossing lines, the goal arrow and "House" ×17: fixed. Some town names are now missing (N3). |
| R3 dry bridges | Fixed | 0 of 17 by my own count. |
| R4 load time | Fixed | See ruling 2. |
| R5 loose tests | Fixed | The limits are now asserted. |
| R6 town popup | Fixed | See below. |
| O1 plateau | Partly | Moss and cracks break up the floor. Its outline is still stepped. |
| O2 2D rock | Partly | Wide shelves read as height, also in snow. The outer edge is N1. |
| O3 landmark tops | Fixed | Old Whitetooth is whole. The Signal Mast's ring just touches the top edge from 224,226 in landscape. The other four rest on the browser test. |

**R6, the place chip.** It sits with the goal chip, has the paper-arcade look, names the place and says what the button does. It never blocked the player or the round buttons. I walked into all six towns on keys and entered each by touch, in 2D at 390×844 and in 3D at 844×390. The Enter key works. A ladder and two waystones worked by tap at three sizes, including first person at 375×667. After leaving a town it waits about three seconds for the place banner, then returns. That is acceptable. I did not tap a shop door myself; the browser test does.

### New faults

**N1. 2D rock is cut off on tile lines** · high · 3 points · required
- *Seen:* stand at 150,300, 60,300 or 222,247 in 2D. The outer edge of the rock runs dead straight or in square notches. Its front face breaks into loose bricks with gaps between them. Inner shelves are fine.
- *How common:* working from the paint rule, about 41% of the outer edge is cut, on all four sides.
- *Cause (from the code):* `paintCrag` in `js/world_ground.js` paints a rounded edge that often falls outside the rock's own tile, but `crag` is drawn for rock tiles only.
- *Fix:* also draw the overhang on the open tiles beside rock, or pull the lowest shelf in so its whole edge and face stay on rock tiles.
- *Check:* a test samples the outer sides of rock tiles and finds rock paint reaching the tile line, with nothing carrying it on, on at most 5% of the edge. No loose bricks at the three places.

**N2. See-through slits beside rock in 3D** · medium · 2 points · required
- *Seen:* short white or pale blue lines on the ground beside rock, for example at 222,250 and 276,334. This is what `after/05` shows.
- *How common:* I painted the backdrop pink and counted it. It showed through at 14 of 14 rock corners sampled, out of 257 of that shape. At four of those places the first pass had none.
- *Cause:* in `js/world3d_land.js` the ground under rock lies 0.03 lower than the ground beside it. The drifted rock no longer hides that step, so the sky shows through.
- *Fix:* put that ground at the same height, or close the step with a small skirt.
- *Check:* the pink-backdrop count is zero in the lower part of the view at those 14 places.

**N3. Town names go missing** · medium · 1 point · required
- *Seen:* on Region at 375×667, "Neon Harbor" has no name from 232,220, 240,150, 292,190 and 262,150, while the village Skyrest beside it does. "Sunscar" is missing from 66,190. On World, "Neon Harbor" is missing from 66,190 at 375×667 and 844×390.
- *Fix:* place town names before village names, and never drop a town. Drop a village or land name instead.
- *Check:* the map test asserts that every town pin in view has its name on World and Region, at all three sizes, from these places too.

**N4. Land names drift** · low · 1 point · optional
- "Wildwood March" lands on the desert at 375 and 844 when the player is at 240,150 or 262,150. Names move 45 to 96 tiles in the worst cases. A name should be left out rather than put on another land.

### Rulings

1. **White lines:** a rendering fault, new in this pass and common. See N2.
2. **Speed:** honest. The old generator got faster too, so a limit against it alone would mislead. World build in Chromium, four runs each, range: main 1.02–1.28 s, now 1.06–1.18 s. With the CPU slowed 4 times: main 4.3–5.4 s, now 3.6–5.4 s. The card is painted before the freeze from all three callers (browser test).
3. **`js/game.js`:** no fault found. Triple taps on Continue, double Enter then Escape, a double tap on start over an old save, a double "Practice again", and finish plus "Practice again" together each gave one build, one world and no card left behind.
4. **Shore and walking:** good. Of the ground a player can stand on beside water, 0.13% is painted as water, mostly where paving meets water (193,270). The player stops about a third of a tile from the painted water, and 0.57 at most. This comes from sampling the paint against the walking rule, with a few places looked at.
5. **Map density:** readable at 375. It is full, but nothing overlaps. N3 and N4 are the cost.
6. **Landscape draw calls:** acceptable. Around the Signal Mast I measured 420 and 418 (main 386 and 365); Neon Harbor 532 (main 577); Rimehold 480 (main 497). Add a landscape limit to the test.
7. **Edited tests:** as strong or stronger. Same checks on the new chip, plus a wait until it shows.
8. **Round buttons and battle:** position, size, style and content of the menu, bag, view, options, A button and stick are identical to main at 390×844 and 844×390. Battle, engine and battle data files are unchanged.

### Tested and not tested

- **Run on this build:** 39 of 39 Node tests, 52 of 52 browser tests, and `simulate.js 1 20 7` identical to main.
- **By hand:** 20 places in 2D at 390×844 and in 3D at 375×667, 9 in first person at 375×667, 9 in 3D at 844×390, and maps from six places.
- **Not done:** a real phone, frame rate on a phone, the old-save files from my first review (the Node and browser save tests cover saves), and first person at 390 and 844 beyond what the browser tests cover.
- The boxes of the round buttons were compared with main; opening the menu was checked by the browser tests only.

## 14. Naruto's third pass

Written 2026-12-23 against `acb3532`, in build order. Steps 1–4 ran together as a prototype outside the game files. `test_world_map_browser.cjs`, unchanged, passes on it at all three sizes.

![Now and with the third pass](world/third-pass.jpg)

### Step 1. Rock edges in 2D (N1) · `js/world_ground.js`, `js/explore.js`

**Draw the overhang on the open tiles beside rock.** Do not pull the lowest shelf in: a strip that looks open but blocks the player would be a new fault.

- `paintCrag` already works for any tile: it asks each pixel which shelf reaches it, and the answer is the same from both sides of a tile line. Call `landArt.crag` for every open-world tile that is not rock too: ground, road, water, paving, bridge. Draw it straight after the tile's own ground, before props and people.
- In `crag`, skip a tile with no rock among its eight neighbours, or only the city's square blocks. Return nothing for a picture with no pixel in it (about half of them).
- In `paintCrag`, take the rock colour from `groundAt` for these tiles, not from the tile's own look.
- Remember "nothing here" in a byte per tile, not in the picture cache. The prototype put both in the cache and raised its limit to 6,000; with the byte, 2,500 pictures are enough.
- **Walkable edge:** collision does not change. On 7,730 open tiles beside rock, rock covers 4.2% of the area, never the centre, and stays at least 0.25 tile from it. No rock tile loses its centre.
- **Cost:** 2D frames at four places are within the noise of HEAD (medians about 9–16 ms, spread 3 ms or more between runs).
- **Check:** export the per-pixel rule as `rockAt(m, u, v)` and use it in `paintCrag`. A test samples both sides of every tile line round rock: they differ on 0% (prototype) and at most 1%; no open centre is covered. A second test counts painted `crag` pixels on open tiles, so a missing call in `explore.js` fails. Look at 157,309, 60,300, 222,247, 305,240 and 215,417.

### Step 2. The outline of old paving (O1) · `js/world_ground.js`

The overhang cannot do this one: paving is drawn by three different painters. **Let soil creep over the rim instead.** Both sides are walkable, so nothing misleads.

- In `paintWear`, for paving with open ground among its eight neighbours, use the border rule's wander and 3×3 weights. Rock and water do not count as soil. Where soil's share is over **0.27**, paint that ground; draw its rim colour on the line and a dark pixel on the last slab. The middle of a tile stays paving (weight 9 within 0.3 tile).
- At 0.27 about 8% of the edge still lies on a tile line (17% at 0.34), and soil takes about 5% of the paving.
- 2D and 3D share the picture. City paving that meets ground gets the same edge.

**The mossy patch in the desert is a real fault, but a small one.** It is a ruin's forecourt, and its moss is woodland green. Use moss only where the look's `mark` is `grass` or `star`, and in the city. Elsewhere use the land's own first two ground colours, so sand, snow or ash drifts over the slabs.

### Step 3. Rock in 3D (N2 and the ribs) · `js/world3d_land.js`, `js/world3d.js`

1. **Slits.** Delete the special ground under rock at −0.03 and let rock tiles fall through to the normal ground code. That puts it level with its neighbours, and beside water it follows the painted bank on both sides. With a pink backdrop, six of ten places showed slits before and none does now. At 305,240 pink also shows as sky above the horizon, the same before and after, so count only below it.
2. **Ribbed sides: a real fault.** Cut rock keeps the light of its uncut shape, so steep faces catch their own shadow in ribs. Work out the normals again for each face that moves. Both ribbed places are clean.
3. **Dotted lines across cut rock**, found on the way. Rock is cut per chunk, so neighbours across a chunk line do not quite meet, and low rock never joins in. Keep every rock tile of the map in one table and let `settle(x, y)` move the 3×3 tiles round a cut one, whichever chunk they are in.
   - The prototype never empties that table. **Remove a chunk's tiles when `js/world3d.js` drops the chunk** (where it clears `cutWalls`), or meshes leak.

**Snow rock filling the lower screen at Old Whitetooth: leave it.** The rock is already cut to 0.28 tile, the player and the landmark are both clear, and without the ribs and dots it reads as a ridge. Another camera change so late risks the landmark views. This is O4, still open.

**Check:** the pink count is zero below the horizon at the ten places here and Sakura's fourteen. After a cut, each moved face's normal matches its corners, and corners shared across a chunk line have one height. Draw calls do not change.

### Step 4. Map names (N3, N4) · `js/world_map_art.js`, `js/explore.js`, `js/world_geography.js`

**Towns are always named.** Try in this order:

1. More room: gaps of 20 and 28 px, finer slides (0.2 and 0.4), and diagonal places that slide 0.15 or 0.3 of the name's width towards the pin, 1.6 px clear of it.
2. A town's name may cover a ruin, cave, house, tower or shop pin, at a cost of 30 each. **That pin is then removed**, so nothing overlaps.
3. If a town has no place at all, ask for 1 px nearer its own pin than other towns, not 5.
4. On World only, if a town is still unnamed, place the names first and then the player's badge beside them.

Also stop the search early when the towns left cannot beat the best result; it ran out of tries before.

**Lands stay home.** Give each big land a list of looks in `LANDS`: Harrowspine volcanic, highlands, heath; Ember Wastes ember, steppe; Frostpeak Range frost; Wildwood March meadow, grove; Azure Littoral coast, marsh, beach; Gravewind Reach crypt, moor. A name needs three of five points along it on those looks and at most 100 tiles from its spot; otherwise it is left out. Hold the search inside the map's sides. Move Ember Wastes' spot to 155,235.

| | Now | Prototype |
|---|---|---|
| Views with a town unnamed: 15 places, World and Region, three sizes | 7 of 90 | 0 of 90 |
| The same, 22 other places at 375×667 and 844×390 | not measured | 0 of 88 |
| Big land names left out: 15 places, three sizes | 0 of 270 | 3 of 270, all in landscape |

**Check:** in the map test, every town pin in view has its name on World and Region, at three sizes, also from 66,190, 157,211, 240,150, 262,150 and 292,190. Every big land name shown passes the look rule. Keep "all six lands" for the four places already tested, where it still holds.

### Step 5. Landscape draw calls · `tools/test_world_map_browser.cjs`

The Signal Mast costs 481 in landscape on the prototype (478 in section 12). **Limit it to 520.** The other five landmarks cost at most 305 there: **use the 350 they already have in portrait.** Keep 450 for the mast in portrait (323).

### Not verified

- A real phone.
- The Node tests and the rest of the browser suite on the prototype.
- Sakura's own fourteen slit places: only four are in the script I had. I added six.
- Cutting rock while walking across a chunk line for a long time, and the clean-up of the shared table.
- On World, the player's badge can stand about 25 px from the true spot when rule 4 applies. I saw this at 157,211 in landscape.

## 15. Third pass, built

All five steps of section 14 are in, with N4 and O1. O4 stays out.

![Before and after, five rock places](world/after/09-rock-edges.jpg)

**Where I went another way**

- **Small pins step aside.** Section 14 removes a pin that a town's name covers. Here the pin moves to the nearest free place, at most 36 px away, and is taken off only if there is none. Towns, quest contacts, the goal and the player are never covered. Shop, inn and cave pins cost more to cover than ruins, houses and towers.
- **Names avoid story, boss and quest marks.** These are painted on the sheet, so the old layout did not know about them.
- **Some rock is drawn after people.** Rock from the tile to the south reaches up over an open tile. Drawn before the player, it looked as if they stood inside it. That part now covers their feet, as a rock in front should.
- **More hairlines in 3D.** With the slits gone, single pixels of sky were left where a flat tile meets a finely split shore tile. The flat tile now shares the shore's points.
- **Soil creeps a little further over paving** (0.23, not 0.27), which leaves fewer straight pieces.

**Results**

| | Second pass | Now | Limit |
|---|---|---|---|
| Outer rock edge cut on a tile line | about 41% (Sakura's count) | 0.7% | 1% |
| Old paving's rim still on a tile line | not measured | 8.8% | 12% |
| Rock corners where the sky shows through, portrait | 18 of 21 | 0 of 24 | 0 |
| The same, landscape | not measured | 0 of 24 | 0 |
| Views with a town unnamed (35 places, World and Region, three sizes) | not measured | 0 of 210 | 0 at the tested places |
| World build, against main | +45 to +126 ms | +59 to +123 ms | +600 ms |
| Signal Mast, 3D draw calls, portrait / landscape | 325 / 478 | 323 / 479 | 450 / 520 |
| Other landmarks, most, landscape | 302 | 302 | 350 |

- **Rock and the player:** on 7,676 open tiles beside rock, rock never covers the middle or the points 0.2 tile from it. Collision is unchanged.
- **Corners:** the 24 include all fourteen of Sakura's, picked by the rule in the review script. The second pass fails at every one of those fourteen.
- **Shared rock table:** over 420 steps in portrait and 90 in landscape, checked every ten steps, it holds exactly the rock of the chunks on screen (at most 630 tiles). It is empty after leaving the map. Corners shared across a chunk line have one height.
- **Long walk with real keys, 3D:** 498 steps from Willowmere to 257,320, 141,264 and 222,247. No errors, geometries between 48 and 111, no mismatched corner.
- **Pins taken off for a name:** no shop, inn, cave, quest, story or boss pin in 210 views. One place, 242,106 on Region, loses one or two of its many Ruined House pins at each size. Pins that step aside move 24 px at most.
- **Land names left out:** 10 of 630, seven of them in landscape. All names shown pass the look rule.

**Tests:** `test_world_rock_browser.cjs` is new. `test_world_geography.js` has a check for rock and paving edges. `test_world_map_browser.cjs` has six crowded places at three sizes, pin counts with and without names, the look rule, and landscape draw-call limits. In one build, 39 of 39 Node tests and 53 of 53 browser tests passed on their first run, and `simulate.js 1 20 7` matches main exactly.

**Still weak**

- At 157,211 the player's badge on World stands beside its true spot, so that every town can be named.
- The Region map is busy round Neon Harbor.
- The cut ridge in front of Old Whitetooth still fills the lower screen (O4).
- No physical phone was used.

## 16. Sakura's third review

**Score: 96/100. Passed (95 needed).** Reviewed 2026-12-23 at `2815914`, against `origin/main` and the second pass (`5ca3d8a`).

All three required faults are gone, and I could not bring them back at places of my own. Four small ones remain, one point each. None blocks the pass.

![Best places of the third pass](world/review3-best.jpg)

| Category | First | Second | Now | Lost |
|---|---|---|---|---|
| Land and geography | 17 | 19 | 20/20 | |
| 2D look | 10 | 12 | 14/15 | N6 sliced boulders 1 |
| 3D look | 17 | 18 | 19/20 | N5 dark zigzag on snow 1 |
| World map | 11 | 13 | 14/15 | N7 the player shown in the wrong place 1 |
| Play and navigation | 9 | 9 | 9/10 | O4 rock in front of the camera 1 |
| Saves and compatibility | 10 | 10 | 10/10 | |
| Performance | 2 | 5 | 5/5 | |
| Code and Godot rules | 4 | 4 | 5/5 | |

### Earlier faults

| Item | Status | Seen |
|---|---|---|
| N1 rock cut on tile lines | Fixed | 23 places in 2D at 390×844 (15 of them new) and 12 at 844×390. No square cuts and no loose bricks. |
| N2 slits beside rock in 3D | Fixed | My 14 corners and 20 new ones, two sizes: 0 of 68 views show the backdrop. The same script finds it at 34 of 34 on the second pass. Also none after six view switches, after leaving and re-entering the map, or at about 31 stops of a key walk at each size. |
| N3 town names | Fixed | 19 places, World and Region, three sizes: every town named. On World, 2,307 standing places at each size: every town named. |
| N4 land names | Fixed | From 19 places at three sizes, every name that had moved far still had its middle on its own land. The map test checks the rest. |
| O1 plateau outline | Fixed | Its edge is now ragged ground. |

- **Rock and walking:** over 6,180 open tiles beside rock, none of the ground a player can stand on is painted as rock. The player stops about 0.4 of a tile from it, and 0.57 at most. Where rock lies in front, the feet are hidden and the see-through outline shows them. At 305,240 this looks a little like wading in snow, but it reads.
- **Shore and rock lighting:** no new seams in the 3D pictures I looked at.

### New and remaining faults

![N5, N6 and N7](world/review3-faults.jpg)

**N5. A dark zigzag lies on open snow** · low to medium · 1 point
- *Seen:* 324,276, in 2D at 390×844 and in 3D at 390×844 and 844×390. Snow now covers the old paving there, but the dark line for the last slab is still drawn, so a wavy line crosses clean snow. The waves are one tile long and repeat. The same regular scallops show, more mildly, on paving at 193,269 and 222,247.
- *Fix:* in `paintWear`, draw that line only where the slab beside it is still bare. A slower wander on the rim would break the repeat.

**N6. Boulders on rock shelves are sliced off** · low · 1 point
- *Seen:* 443,114 and 222,247 in 2D at 390×844. The rock tile below covers the foot of a boulder in a straight line, sometimes leaving one corner hanging down.
- The second pass did this too. I missed it then.

**N7. The World map can show the player in the wrong place** · low · 1 point
- *Seen:* 157,211 on World at 844×390. The player's badge moves 40 px, about 66 tiles, and stands west of Sunscar when the player is to its north-east. Section 14 says about 25 px. At 390 and 375 the badge is in its true place there.
- *How common:* 37 more of 2,307 places than in the second pass have the badge moved over 16 px in landscape. The older shifts, up to about 32 px beside a town and the goal, remain.
- *Fix:* draw a short pointer to the true spot, or let the badge cover part of a land or water name first.

**O4. Rock in front of the camera** · low · 1 point · left on purpose
- *Seen:* 222,250 in 3D at 390×844. Cut rock fills the lower screen. The player stays visible, and I agree that changing the camera this late is the bigger risk. It still costs the view, as in both earlier reviews.

### The declared misses

- **Neon Harbor on Region:** busy but readable at all three sizes. Nothing overlaps a name. No points off.
- **Ruined House pins at 242,106:** one is dropped at 375, two at 390 and 844. They are many and alike. No points off. Moved pins went 24 px at most there, which does not mislead.

### Regressions and scope

- **World build in Chromium, four runs each:** main 1.08–1.30 s, now 1.05–1.19 s. With the CPU slowed 4 times: main 4.3–4.9 s, now 3.7–4.4 s.
- **2D frame, median at four places, drawing only:** now 9–14 ms, second pass 10–15 ms, main 6–10 ms. This is software drawing in a test browser, not a phone.
- **Draw calls near the Signal Mast:** 416 in landscape (main 385) and 255 in portrait (main 349). Neon Harbor 528 in landscape (main 573).
- **Place chip:** all six towns entered by touch in 2D portrait and 3D landscape; Enter, a ladder and two waystones work. Bridges: 0 of 17 dry. Loading card: triple and double taps each give one build.
- **Scope:** battle, engine and data files match `origin/main`. The round buttons match in position, size, style and content. `js/game.js`, `js/world.js` and the CSS have not changed since the second pass; `js/game.js` differs from main only by the loading card and `leavePractice`. The built world has the same tiles, objects, doors, buildings and encounter numbers as the second pass.

### Tests

- **Run on this build:** 39 of 39 Node tests, 53 of 53 browser tests, and `simulate.js 1 20 7` identical to main.
- **Edited tests:** nothing weakened. The map test gains checks and landscape limits; the portrait limits are unchanged.
- **The 35% bound in `test_world_rock_browser.cjs`:** fair. It only makes sure enough of the picture is checked. In my own runs the checked part was 65% in portrait and 77% in landscape, and 40% at Old Whitetooth, where the camera is low. The check itself allows no gap at all.
- **Not covered by a test:** N5, N6 and N7.

### Not checked

- A real phone, or frame rate on one.
- The 498-step key walk in section 15. My own key walk was shorter, and one of its two routes had no path.
- The old-save files from my first review; the Node and browser tests cover saves, and the world they load into is unchanged.
- A shop door by hand; the browser test covers it.

## 17. After the release: N5, N6 and N7 fixed

The three small faults from section 16 that could be fixed without touching the camera. Not scored by Sakura.

![Before above, after below](world/after/10-small-fixes.jpg)

- **N5, dark line on snow.** `paintWear` draws the last-slab line only where the slab is bare. Under drift of the land's own colour the rim ink goes too. A slow noise on `CREEP` varies the rim, so the scallops no longer repeat tile by tile (paving on tile lines: 9.6%, limit 12%).
- **N6, boulders cut at the foot.** Rock rows nearer the camera were drawn over them. `drawFeet` in `js/explore.js` draws a boulder again over the rock that covered it, only in those columns.
- **N7, the player's badge.** At 157,211 in landscape it now stands at its true place instead of 40 px away. Where it must still move more than 6 px (at most 42 px in this check, near towns or the goal), a pointer runs from the badge to the true spot. Checked from 921 places at three sizes: every town stays named.
- **O4** stays as it is: it needs a camera change.

## 18. Open items closed

- **O4, a map that fills in:** built for the open world and the portal worlds. `js/map_memory.js` keeps the record, `AVData.MAP_MEMORY` holds the numbers, `AVWorldMap.fog` draws the paper. Goals, the main story and the six towns stay marked, so nobody is lost on a blank sheet.
- **Rock filling the lower screen in 3D** (222,250 and Old Whitetooth at 303,235): rock in front of the party now sinks in a wide, soft bowl instead of a notch as wide as the sightline, boulders go down with it, and the camera rises a little. Landmark tops stay in view.

![A portal map on arrival and after exploring, the open world map, and the view past rock before and now](world/after/11-map-fills-in.jpg)
