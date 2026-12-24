# World expansion plan (Luffy)

Plan only; nothing is built. Tree read: `claude/sweet-archimedes-65dwtr` at 74b5095. Everything new here is original: places, layouts, residents, local foes, rivals, secrets and building kits. Fighters already in the repo appear only where the repo already puts them: on the existing maps and in the existing board scenarios, by id. New areas must not retell a series, copy a map, draw or model a famous character, building or prop, or give a famous character new lines.

## 1. Targets

**A fight** is one placed encounter with its own save key that can be won once. A fight with three foes, or a board scenario with three rounds, counts as one. Rematches, spars that repeat, and scenarios that exist only on the board do not count. Always show "fights" and "board only" as separate numbers.

By that rule Souls has 134 fight stations plus field ambushes (169 with ambushes and repeats; the 155 in the request sits between, so agree one rule before quoting it). The other worlds have 2 to 9.

| Tier | Areas | Fights | Worlds |
| --- | --- | --- | --- |
| Large | 13–16 | 54–68 | One Piece 68, Bleach 63, My Hero Academia 62, Naruto 60, Pokémon 60, Solo Leveling 57, Demon Slayer 54 |
| Medium | 11–14 | 44–52 | 7ds, Black Clover, Jujutsu Kaisen, Dragon Ball Z, One Punch Man, YuYu Hakusho, Attack On Titan, League, Fairy Tail, Persona |
| Small | 11–12 | 36–42 | Digimon, FMA, Soul Eater, God Of War, Slime, Overlord, Fate, Death Note, Chainsawman |

The suggested 40–70 is right for the top two tiers. I argue for a **floor of 36**, not 40: the small worlds have 22–42 cards, and Digimon, Fate and God Of War have no board scenarios at all, so four more fights each would be repeats. A hard ceiling of 70 fights and 16 areas keeps every world under half of Souls. All 26 worlds together come to about 1,264 fights and 325 areas.

Quality rules:
- No line-up appears twice in a world. A local foe type leads at most 7 fights, and never two in a row on the main route.
- Every area has at least three of: a fight worth stopping for, a resident, a secret, a shortcut, a view, a service.
- At least a quarter of an area's walkable floor is off the main route.
- At most 40% of fights stand on the main route. The rest are optional and say so.

## 2. Structure

The Souls machinery is reusable for progress, completion and gates. Its shared scene layout is not: one 29×28 spine with fixed foe stations is why those scenes feel alike. New areas name a **shape** and its parameters instead.

Twelve shapes, drafted in `shapes.js`: court, streets, field, ring, switchback, rooms, maze, isles, shaft, fork, chain, spiral. Each places its fights, residents and items by walking distance, so levels rise as you go in.

For every world:
- One hub with rest, shop, board and three to five exits.
- Three to five wild areas with visible roaming foes you can walk round.
- Two or three dungeons, each a different shape, each with a named local boss.
- A way back from every dungeon (a jump, a lift or a second exit).
- One secret per area, each with a different trick.
- One graph no other world uses (section 5).

**Existing maps stay as they are.** New areas hang off them. No route that is open today gets a new lock.

**Travel fits the world.** One Piece stays boat-only: every exit is a dock and opens a sea chart. Solo Leveling's gates open by wins. Elsewhere it is roads, a rail line, lifts, ferries or nested doors.

**Level curve.** Today `zoneLevel` lifts every portal foe to the party's top level minus one, so authored levels stop mattering and there is no curve. Give new fights a band: `min(max(base, top - 1), base + 8)`, bosses `+ 10`. Early areas can then be outgrown. Existing fights keep today's rule. **This is a design change, so the owner should confirm it.**

## 3. Mission Boards and walkable fights

- A `board` fight stores a scenario id, not a copy of its foes. It plays that scenario's own rounds, level and reward.
- Its cleared state is worked out, not stored twice: cleared if the world key **or** `mission-done:<id>` is set. So a player who finished it on the board finds it already cleared, and its gates open.
- Winning in either place goes through `AVMissions.winRound`, so half-finished rounds carry over. The first clear pays once. Later wins pay `repeatShare`.
- Do **not** add these universes to `AVScenarioQuests.universes`. That switches their boards to chapters in sequence and changes levels and locks.
- The board marks each such scenario "Also in the world: <area>", with a route.
- A locked board chapter does not lock the walkable fight; its level band protects the player. Clearing it still counts toward the chapter.

**Saves.** No version bump: new keys only join `ws.gone`, which older code ignores. Existing map, fight and scenario ids never change. The one conflict: an old save may hold clears on an existing map that opens a new gate early, which is fine.

## 4. A building style for each world

3D already has the hook: `theme.form` in `js/world.js`, drawn by `addStyledBuilding` in `js/world3d.js`. The grey timber look comes from themes with no `form`, which fall to the default body. So: give every theme used in a portal world a `form`, extend the kit, and keep one table that both renderers read.

New roof kinds needed: lowhip, canvas, saw, stacked, parapet, sail, wedge, thatch, mansard, irimoya, awning, crenel, gambrel, gable, butterfly, bevel, barrel, cone, shingle, leaf, hip, shed. Several share geometry (hip family, gable family, shed family, round family), so this is about eight builders with parameters.

| World | Walls | Roof | Base | Massing | Openings | Signature | Colours |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Demon Slayer (`nightlantern`) | darkplank | lowhip | stone skirt | long and low, 1 floor | paper slats | hanging lantern rail, drying racks | #2b2f3f #7a8ea6 #ffb765 |
| One Piece (`saltbright`) | limewash | canvas | driftwood piles | tall and thin, 2-3 floors | round windows | rope balconies, bright door | #fff3d9 #ff7a59 #28b5b8 |
| Solo Leveling (`gatefront`) | panel | saw | steel plinth | wide sheds beside slabs | strip windows | roller shutters, status lamp | #39424f #8fa3b5 #3fd0ff |
| Naruto (`layered`) | plaster | stacked | timber stilts | round-cornered blocks piled up | small square windows | outside stairs, rain barrels | #efd9b0 #b5533a #4f7a5a |
| Bleach (`whitehall`) | ashlar | parapet | white steps | long walls, courtyards | black grid doors | corner ink-stripe, bell post | #f3f1ea #22242a #c8b27a |
| Dragon Ball Z (`sailhouse`) | ribpanel | sail | ring foot | fan-shaped halls round a mast | tall shutters | wind streamers, landing mat | #f4efe2 #e2873a #3f8f8a |
| My Hero Academia (`glasscivic`) | glass | wedge | wide steps | tall with a cut corner | full glazing | rooftop beacon, banner frame | #dfeaf5 #3b6fd4 #ffd23f |
| 7ds (`thatchkeep`) | rubble | thatch | mossy boulders | squat, leaning | deep small windows | ale bench, chimney smoke | #a79a86 #c9a14e #6d8a4a |
| Black Clover (`gildedarch`) | stone | mansard | arcade | tall terraces | pointed arches | broom rail, brass trim | #ece4d2 #2f5d4a #d6a63c |
| Jujutsu Kaisen (`talismanwood`) | board | irimoya | gravel court | wide hall and gallery | sliding screens | paper strips, rope line | #4b3b30 #5f6b57 #e9e2cf |
| One Punch Man (`patchconcrete`) | concrete | flat | cracked slab | plain blocks, one bitten corner | mixed windows | plywood patches, washing line | #a9adb0 #6e7a86 #f2d34b |
| YuYu Hakusho (`tiledarcade`) | tile | awning | kerb | narrow shopfronts | shutter and sign box | bicycle rack, vending glow | #6fa39a #e0564a #f4e6c8 |
| Attack On Titan (`rampartbrick`) | brick | pitched | buttresses | tight rows against a wall | shutters | roof ladders, iron hooks | #b27a56 #7f4135 #d8c9a8 |
| League Of Legends (`crystalhold`) | stone | crenel | crystal seam | drum towers | arrow slits | glowing seams, standards | #7f8aa6 #2f4f86 #7ef0ff |
| Pokemon (`cottagebright`) | plaster | gambrel | flower bed | small and square | big four-pane windows | mailbox, weathercock | #fdf3df #e8604c #5fb65a |
| Fairy Tail (`timberguild`) | halftimber | gable | canal steps | tall fronts, jettied floors | leaded bays | hanging signs, mooring rings | #f0dfba #a8452f #3f6fa5 |
| Persona (`velvetmodern`) | render | butterfly | tiled step | split-level boxes | one big window | blue neon line, planter | #e9ecf4 #2f3fae #ff5a7a |
| Digimon (`terminalblock`) | glass | bevel | circuit pad | stacked cubes with gaps | glowing slots | floating tab, cable run | #18303f #4ae3f0 #ffb45a |
| Full Metal Alchemist (`ironbrick`) | brick | barrel | iron girder | long sheds, clock end | tall arched panes | steam pipes, gauge dial | #8b5a48 #4a5560 #d9b26a |
| Soul Eater (`crookspire`) | stone | cone | crooked steps | leaning, wider at the top | odd-shaped windows | bell hooks, bent vane | #57506a #e07b2c #1d1a24 |
| God Of War (`columnlodge`) | log | shingle | cut stone | post-and-lintel halls | open porch | carved posts, fire bowls | #c9b79a #6b4a32 #b8412f |
| That Time I Got Reincarnated as a Slime (`stiltgreen`) | wattle | leaf | stilts | round huts and long hall | woven shutters | rope bridges, garden roof | #cdb98b #5a8f4d #4fb7d6 |
| Overlord (`ossuary`) | marble | dome | black plinth | heavy, symmetrical | tall slits | cold braziers, chained doors | #3a3744 #8d87a0 #c9a44a |
| Fate (`duskmanor`) | render | hip | iron fence | manor with one wing | bay windows | gas lamps, ivy | #cfc4b4 #394a5e #a83246 |
| Death Note (`officeglass`) | panel | flat | granite lobby | slim slabs | ribbon windows | lit stairwell, roof clock | #8e98a3 #20262e #f3e27a |
| Chainsawman (`signstack`) | concrete | shed | sunken entry | thin stacks, no two level | barred windows | stacked signs, outside pipes | #5a5f66 #c9402f #efe6d2 |

Each kit needs three building sizes and a different door side or yard, so a street is not one house repeated. These are our own kits; do not copy a recognizable building or emblem.

**Near walls filling the lower screen in 3D** (7ds, One Piece, Death Note, Chainsaw Man). `render` fades a building only when the camera's line to the leader crosses its box, so a building just below that line stays solid. Two steps, in order:
1. Layout rule: no building over 1.6 high within 4 tiles south of a main lane, or it sets its height down.
2. Render rule: also fade a building whose near face is within 5 tiles south of the leader and overlaps the middle half of the view. Ease to 0.25, not 0.08, so the street still reads.

**Digimon's Open Folder** (net, 13,26) is hidden by a roof. Buildings in front of a landmark fade by the same rule, with the landmark as a second target while the player is within 10 tiles. If that is not enough, lower that building; do not move the landmark, because its tile is saved in the quest data.

I found these causes by reading the code. I have not looked at them in a browser in this job.

## 5. Data and engine

- `js/world_areas.js`: data only. One entry per area: name, role, look, shape, params, level, exits, residents, fights, items, secret. `batch1.js` is the draft.
- `js/area_shapes.js`: pure generators using a string-seeded generator from the engine, not `Math.random`.
- `js/anime_journeys.js` `build` takes an area with a `shape` and gets floor, spawn, links and jumps from it. The rest of `build` stays.
- **Bake positions.** Ship tiles from the layout step as data (`expansion/batch1_layouts.json` shows the form), so a later generator change can never move a saved item or a quest target.
- Journey fights hold one foe today. Extend them to a `foes` list and rounds, using what world quests already do.
- **Phones.** Building all 114 current journey maps took 146 ms in Node here (slowest 11.5 ms), so building is not the problem; a phone may be 5–10 times slower and is unmeasured. The map cache never empties. Cap it at 12 maps, dropping the oldest that is not current or adjacent. Check first that nothing holds a map object across a warp.
- **Goal chip.** `AVWorldQuests.waypoints` already searches across maps and names a blocking fight. It builds every map it visits, so with 16 areas a far goal could build them all in one frame. Give it a precomputed exit graph from the area data. It also stops after 6 nested gates; raise that to the area count. Count gates (`guardSet`) need to point at the nearest unbeaten counted fight.
- **Area list.** A paper-arcade sheet from the map button: areas as cards on the world's graph, with fights won, bosses, secrets found, and "You are here". Unvisited areas show as a name only when a neighbour is visited.
- **Services.** Every current map gets a service room. For new areas, only hubs and towns do; the rest get a rest spot at most.

Tests that must exist:
1. Every area's exits, fights, residents, items and secret reachable with all fight tiles solid.
2. Gates solved from an empty save; every area reached; no exit is one-way unless marked.
3. Every fight builds and is won at least 60% of the time by three mixed parties at its level.
4. No two areas in a world correlate above 0.88 on a 12×12 floor map.
5. Board and world clears mirror both ways, and pay once.
6. A save from today loads with the same clears, tiles and open routes.
7. Counts printed by the rule in section 1.

## 6. Batches

1. Demon Slayer, One Piece, Solo Leveling, plus all shared machinery. Build Demon Slayer alone first and stop for review.
2. Naruto, Bleach, Dragon Ball Z
3. My Hero Academia, 7ds, Black Clover, Jujutsu Kaisen
4. One Punch Man, YuYu Hakusho, Attack On Titan, League Of Legends
5. Pokémon, Fairy Tail, Persona, Digimon
6. FMA, Soul Eater, God Of War, Slime
7. Overlord, Fate, Death Note, Chainsawman

Dragon Ball Z has 3 scenarios and League 10, so most of their fights must be local foes and original rivals.
The five one-map worlds use their own modules, so each needs an adapter that adds exits to the existing map; plan that work into batches 2, 4 and 5.

## 7. Batch 1, in full

Tiles are from `expansion/batch1_layouts.json`; drawings are in `expansion/batch1_maps.txt`. Kinds: guard and duel stand still, pack is several foes at once, roam triggers when walked into and can be avoided, board is a scenario already in the repo, boss is the area boss. The 164 new fights below (31 of them board scenarios) sit beside 15 existing ones.

### Demon Slayer: ring road with a railway chord

**shibuya** (kept as it is). Exits: train, lanternfold.

**train** (kept as it is). Exits: shibuya, infinity (after `enmu`).

**infinity** (kept as it is). Exits: train.

#### Lanternfold (`lanternfold`)
hub · court · 41×31, 451 walkable, longest walk 48 · look `field` · arrive at 1,18

- **Exits:** shibuya at 1,18; ricebell at 18,29; cedarhush at 39,18; shutterhouse at 18,2
- **Residents:** Osen, lantern mender: “Blue wick means the road’s been walked tonight. Red means wait for me.” at 3,17 · Tobe, night cook: “Eat first. Nobody ever ran well on pride.” at 8,17 · Mame, bell child: “I ring it when somebody comes back. I like ringing it.” at 11,16
- **Items:** herb 13,20; potion 17,10; wood 31,14
- **Secret** at 26,24: Light all five street lanterns in the order the bell child hums: the well cover slides open on an orb.

| Fight | Kind | Foes | Lv | Tile |
| --- | --- | --- | --- | --- |
| spar_lane | duel | **Wen the Gate Porter** (Toll Ronin) | 4 | 11,6 |
| gatecrash | pack | Hollow Lantern, Toll Ronin | 5 | 30,22 |
| urokodaki | board | board scenario `s020b8812` “Training with Urokodaki”, 2 rounds | 7 | 26,8 |

#### Ricebell Terraces (`ricebell`)
wild · switchback · 38×34, 624 walkable, longest walk 135 · look `field` · arrive at 3,29

- **Exits:** lanternfold at 3,29; mistwater at 32,5
- **Residents:** Goro, terrace farmer: “The bells keep birds off. Lately they’ve been keeping quiet, and I don’t like it.” at 10,28
- **Items:** herb 18,25; fish 13,16; acorn 17,12
- **Secret** at 10,5: One terrace has no bell. Dig there: a trap door drops to a store of three potions.

| Fight | Kind | Foes | Lv | Tile |
| --- | --- | --- | --- | --- |
| boar1 | roam | Thorn-Coat Boar | 5 | 25,31 |
| boar2 | roam | Thorn-Coat Boar, Hollow Lantern | 6 | 10,25 |
| temple | board | board scenario `s020b87de` “The Temple Demon Encounter”, 2 rounds | 6 | 19,16 |
| ronin | guard | Toll Ronin, Toll Ronin | 7 | 14,13 |

#### Cedarhush Wood (`cedarhush`)
wild · field · 46×36, 721 walkable, longest walk 72 · look `field` · arrive at 6,28

- **Exits:** lanternfold at 6,28; kilnbreath at 38,8; silkmill at 39,28
- **Residents:** Orie, resin tapper: “Walk where the needles are flat. The tall needles are somebody’s ceiling.” at 10,28
- **Items:** honey 14,14; acorn 17,7; potion 33,12; tent 37,5
- **Secret** at 39,24: A hollow cedar is a one-way slide back to the Lanternfold road, and holds a chest on the way.

| Fight | Kind | Foes | Lv | Tile |
| --- | --- | --- | --- | --- |
| hush1 | roam | Reed Walker | 6 | 13,22 |
| hush2 | roam | Loom Shade, Hollow Lantern | 7 | 12,15 |
| hush3 | roam | Thorn-Coat Boar, Thorn-Coat Boar | 7 | 10,6 |
| tapper | duel | **Needlefoot** (Reed Walker) | 8 | 32,10 |
| handchallenge | board | board scenario `s020b8805` “Hand Demon Challenge”, 2 rounds | 9 | 39,19 |

#### Mistwater Tarn (`mistwater`)
wild · ring · 40×32, 557 walkable, longest walk 51 · look `sea` · arrive at 20,28

- **Exits:** ricebell at 20,28; snowdrum at 20,4
- **Residents:** Old Fumi, ferrykeeper: “The middle of the lake is the only place it can’t hear you.” at 17,28
- **Items:** fish 10,23; fish 33,15; orb 11,9
- **Secret** at 12,4: Wait on the spit until the mist thins: a stepping-stone path shows a small shrine with an elixir.

| Fight | Kind | Foes | Lv | Tile |
| --- | --- | --- | --- | --- |
| reed1 | roam | Reed Walker, Reed Walker | 8 | 11,28 |
| swamp | board | board scenario `s020b87eb` “Swamp Domain Battle”, 2 rounds | 9 | 31,21 |
| tarnkeep | duel | **Tarn Mother’s Nephew** (Bath Lurker) | 9 | 3,17 |
| lakelurk | guard | Bath Lurker, Reed Walker | 10 | 10,7 |

#### Kilnbreath (`kilnbreath`)
town · streets · 42×32, 585 walkable, longest walk 61 · look `field` · arrive at 1,26

- **Exits:** cedarhush at 1,26; thousandstep at 40,5
- **Residents:** Kiku, potter: “Cracked ones go on the wall. They’re the only honest ones.” at 3,24 · Danpei, bellows hand: “If the kiln breathes twice, step back once.” at 11,26
- **Items:** shard 14,21; shard 16,11; potion 23,5
- **Secret** at 30,5: Three cracked pots on the wall ring in tune; the fourth hides the key to the cold kiln.

| Fight | Kind | Foes | Lv | Tile |
| --- | --- | --- | --- | --- |
| husk1 | roam | Kiln Husk | 9 | 10,28 |
| husk2 | guard | Kiln Husk, Hollow Lantern | 10 | 10,15 |
| glazier | duel | **Crackglaze** (Kiln Husk) | 10 | 14,10 |
| bellows | duel | **Bellows Jin** (Hollow Lantern) | 11 | 10,6 |
| flame | board | board scenario `s020b881f` “The Rengoku Flame”, 3 rounds | 12 | 1,6 |

#### The Old Silk Mill (`silkmill`)
dungeon · rooms · 44×36, 577 walkable, longest walk 50 · look `wood` · arrive at 6,30

- **Exits:** cedarhush at 6,30
- **Residents:** Nui, last weaver: “I left the looms running so it wouldn’t be lonely.” at 3,30
- **Items:** potion 18,27; orb 23,22; pelt 15,18
- **Secret** at 10,17: Follow the one red thread through three walls: each is a curtain, and the last room holds a move scroll.

| Fight | Kind | Foes | Lv | Tile |
| --- | --- | --- | --- | --- |
| loom1 | guard | Loom Shade, Loom Shade | 11 | 14,31 |
| loom2 | guard | Moth Widow | 11 | 19,25 |
| loom3 | pack | Loom Shade, Moth Widow, Loom Shade | 12 | 21,20 |
| spiders | board | board scenario `s020b87f8` “Spider Demon Confrontation”, 2 rounds | 13 | 13,19 |
| millboss | boss | **The Weaver Nobody Hired** (Moth Widow) | 14 | 15,4 |

#### Thousandstep Ridge (`thousandstep`)
wild · spiral · 40×34, 760 walkable, longest walk 205 · look `dunes` · arrive at 4,30

- **Exits:** kilnbreath at 4,30; mothhollow at 19,13
- **Residents:** Yasu, step counter: “Nine hundred and ninety-eight. I’ve asked it to stop doing that.” at 15,29
- **Items:** feather 30,4; arrowhead 2,16; potion 30,14
- **Secret** at 11,9: The missing two steps are on the outside of the cliff, and lead to a ledge with a training post that raises one fighter a level.

| Fight | Kind | Foes | Lv | Tile |
| --- | --- | --- | --- | --- |
| step1 | guard | Toll Ronin, Toll Ronin, Toll Ronin | 13 | 35,24 |
| stepduel | duel | **Ichibei of the Lower Steps** (Toll Ronin) | 14 | 18,4 |
| step2 | roam | Hollow Lantern, Kiln Husk | 14 | 2,25 |
| stepduel2 | duel | **Ichibei’s Teacher** (Toll Ronin) | 16 | 30,10 |

#### Moth Hollow (`mothhollow`)
dungeon · maze · 43×35, 966 walkable, longest walk 100 · look `menos` · arrive at 2,31

- **Exits:** thousandstep at 2,31; snowdrum at 38,3 (after `wick`)
- **Residents:** A candle with a note: “Leave me lit. I’ve nearly finished counting.” at 1,26
- **Items:** honey 1,8; orb 19,2; fern 29,8
- **Secret** at 17,20: Moths always fly toward the shortest way out. Follow them backwards to reach the sealed end.

| Fight | Kind | Foes | Lv | Tile |
| --- | --- | --- | --- | --- |
| moth1 | roam | Moth Widow | 15 | 11,22 |
| moth2 | roam | Moth Widow, Hollow Lantern | 15 | 10,7 |
| moth3 | guard | Loom Shade, Moth Widow | 16 | 23,2 |
| web | board | board scenario `s72815371` “Whispers of the Moonlit Web”, 1 round | 17 | 27,20 |
| wick | boss | **Wick-Eater** (Hollow Lantern) | 18 | 13,11 |

#### Snowdrum Pass (`snowdrum`)
wild · fork · 46×36, 581 walkable, longest walk 63 · look `dunes` · arrive at 6,30

- **Exits:** mistwater at 6,30; mothhollow at 38,30; bathhouse at 39,6
- **Residents:** Ume, sled driver: “Left is short, right is safe, middle is loud. I always go loud.” at 10,30
- **Items:** pelt 18,23; tent 14,7; ammonite 28,8
- **Secret** at 34,6: Answer the drum giant’s rhythm on the frozen drum: the ice bridge between left and middle stays up for good.

| Fight | Kind | Foes | Lv | Tile |
| --- | --- | --- | --- | --- |
| howl1 | roam | Snow Howler | 16 | 13,26 |
| howl2 | roam | Snow Howler, Snow Howler | 17 | 11,16 |
| drum | guard | Drum Giant | 17 | 13,11 |
| sledduel | duel | **Lead Dog** (Snow Howler) | 18 | 16,6 |
| pillars | board | board scenario `s72815370` “Dual Pillar Showdown”, 1 round | 19 | 25,7 |
| passduel | duel | **The Second Drummer** (Drum Giant) | 20 | 31,6 |

#### Shutterhouse Row (`shutterhouse`)
town · chain · 44×30, 412 walkable, longest walk 68 · look `city` · arrive at 7,23

- **Exits:** lanternfold at 7,23; bathhouse at 38,14 (after 16 wins in lanternfold, ricebell, cedarhush, mistwater, kilnbreath, silkmill, shutterhouse)
- **Residents:** Madam Koto, house owner: “Every shutter shut by the third bell. The one that isn’t, isn’t mine.” at 10,22 · Shichi, shutter boy: “I can tell you who’s home by the creak.” at 14,19
- **Items:** potion 10,12; herb 23,13; orb 23,19
- **Secret** at 33,15: One upstairs shutter is painted on. The room behind it exists, and its trader sells one talisman a day.

| Fight | Kind | Foes | Lv | Tile |
| --- | --- | --- | --- | --- |
| row1 | guard | Toll Ronin, Hollow Lantern | 12 | 13,17 |
| row2 | roam | Loom Shade | 13 | 17,11 |
| tengen | board | board scenario `s020b882c` “Tengen Uzui's Mission”, 3 rounds | 14 | 20,4 |
| shutter1 | duel | **Lady of the Ninth Shutter** (Loom Shade) | 15 | 27,17 |
| shutter2 | duel | **The Ninth Shutter’s Doorman** (Toll Ronin) | 16 | 23,22 |

#### The Sunken Bathhouse (`bathhouse`)
finale · shaft · 40×40, 666 walkable, longest walk 115 · look `palace` · arrive at 11,4

- **Exits:** snowdrum at 11,4; shutterhouse at 12,4
- **Residents:** Sute, stoker: “It isn’t sinking. It’s being asked down.” at 14,8
- **Items:** elixir 9,13; orb 32,20; potion 20,23; skull 17,28
- **Secret** at 29,33: Drain the third floor from the fifth: the empty pool is a stair to a room with the world’s best charm.

| Fight | Kind | Foes | Lv | Tile |
| --- | --- | --- | --- | --- |
| bath1 | guard | Bath Lurker, Bath Lurker | 20 | 25,10 |
| bath2 | guard | Bath Lurker, Drum Giant | 20 | 13,13 |
| strategy | board | board scenario `s020b883f` “Shinobu's Strategy”, 2 rounds | 21 | 28,20 |
| steamduel | duel | **Steam-Reader Aya** (Moth Widow) | 22 | 28,27 |
| hashira | board | board scenario `s025a9f05` “Battle of Hashira”, 3 rounds | 23 | 9,31 |
| bathboss | boss | **The Guest Who Stayed** (Bath Lurker) | 24 | 12,36 |

### One Piece: archipelago on a sea chart; boats only

**loguetown** (kept as it is). Exits: merry.

**merry** (kept as it is). Exits: loguetown, wano (after `arlong`), bellwether.

**wano** (kept as it is). Exits: merry, onigashima (after `queen`).

**onigashima** (kept as it is). Exits: wano.

#### Bellwether Harbor (`bellwether`)
hub · court · 44×32, 508 walkable, longest walk 52 · look `sea` · arrive at 1,15

- **Exits:** merry at 1,15; cinderpearl at 42,15; parasol at 26,30; kettle at 26,2; saltcourt at 2,15
- **Residents:** Harbormaster Quill: “Sign the chart, take a bell. When it rings by itself, come home.” at 4,14 · Dot, chart painter: “I leave the edges blank. It’s politer.” at 8,14 · Uncle Pilchard, rope seller: “All knots are the same knot, told badly.” at 10,10
- **Items:** fish 10,22; herb 15,27; potion 25,27
- **Secret** at 34,21: Ring the harbor bell once from each pier: a rowing boat comes for you with nobody in it, and a chest.

| Fight | Kind | Foes | Lv | Tile |
| --- | --- | --- | --- | --- |
| dockrow | pack | Reef Cutthroat, Reef Cutthroat | 5 | 12,27 |
| ropeduel | duel | **Hitch Mullen** (Reef Cutthroat) | 5 | 36,14 |
| help | board | board scenario `s024a4159` “Help Me Luffy!”, 3 rounds | 6 | 32,24 |

#### Cinderpearl Atoll (`cinderpearl`)
island · isles · 46×34, 558 walkable, longest walk 49 · look `sea` · arrive at 6,27

- **Exits:** bellwether at 6,27; drumfish at 39,20
- **Residents:** Pearl-diver Oona: “The black ones are warm. Put them back, they’re busy.” at 3,27
- **Items:** fish 20,28; ammonite 14,14; orb 10,9
- **Secret** at 12,5: At the far islet, five warm pearls in the right shells raise a sandbar shortcut to the first beach.

| Fight | Kind | Foes | Lv | Tile |
| --- | --- | --- | --- | --- |
| reef1 | roam | Coral Brute | 6 | 10,22 |
| reef2 | roam | Reef Cutthroat, Wreck Diver | 7 | 16,21 |
| tideduel | duel | **Big Shallow** (Coral Brute) | 7 | 13,17 |
| pearlduel | duel | **Lungs Laverty** (Wreck Diver) | 8 | 10,13 |
| alab | board | board scenario `s024a41b5` “Save Alabasta!”, 3 rounds | 9 | 10,6 |

#### Parasol Jungle (`parasol`)
island · field · 48×38, 792 walkable, longest walk 81 · look `wood` · arrive at 7,31

- **Exits:** bellwether at 7,31; windmill at 40,31
- **Residents:** Bramble, leaf-roofer: “Trees here only rain on people they like.” at 10,29
- **Items:** honey 12,12; feather 24,16; fern 18,9; tent 39,20
- **Secret** at 37,27: Shelter under the leaf that never drips: its trunk is a door.

| Fight | Kind | Foes | Lv | Tile |
| --- | --- | --- | --- | --- |
| vine1 | roam | Vine Prowler | 7 | 10,19 |
| vine2 | roam | Vine Prowler, Vine Prowler | 8 | 10,10 |
| vine3 | roam | Vine Prowler, Gale Harrier | 8 | 21,29 |
| canopyduel | duel | **Dripless** (Vine Prowler) | 9 | 19,7 |
| carrot | board | board scenario `s9ca6e7b3` “Defeat Carrot in battle!”, 1 round | 10 | 37,22 |

#### Kettle Cay (`kettle`)
island · ring · 42×36, 744 walkable, longest walk 60 · look `hell` · arrive at 21,32

- **Exits:** bellwether at 21,32; thunderhead at 21,4
- **Residents:** Marl, steam baker: “Eleven minutes to the next boil. Bread takes ten. It’s a good island.” at 17,32
- **Items:** potion 10,25; wood 11,16; trilobite 14,7
- **Secret** at 17,3: Between boils the crater floor is safe for one minute: run the spit, take the ember, run back.

| Fight | Kind | Foes | Lv | Tile |
| --- | --- | --- | --- | --- |
| kettle1 | roam | Kettle Hound | 8 | 11,31 |
| kettle2 | roam | Kettle Hound, Kettle Hound | 9 | 5,26 |
| kettle3 | guard | Coral Brute, Kettle Hound | 9 | 10,13 |
| steamer | duel | **Scald** (Kettle Hound) | 10 | 13,5 |
| oldboil | boss | **Old Boil** (Kettle Hound) | 11 | 26,2 |

#### Drumfish Wrecks (`drumfish`)
dungeon · chain · 48×36, 630 walkable, longest walk 81 · look `sea` · arrive at 7,29

- **Exits:** cinderpearl at 7,29; tidelock at 40,29 (after `bosun`)
- **Residents:** Halyard, salvage cook: “Third mast on the left is a door. Don’t ask it twice.” at 10,27
- **Items:** orb 10,18; arrowhead 19,5; potion 30,23
- **Secret** at 37,9: The captain’s cabin is upside down. So is its lock.

| Fight | Kind | Foes | Lv | Tile |
| --- | --- | --- | --- | --- |
| wreck1 | guard | Wreck Diver, Wreck Diver | 10 | 15,22 |
| wreck2 | roam | Coral Brute | 10 | 10,13 |
| wreck3 | pack | Deck Gunner, Reef Cutthroat, Wreck Diver | 11 | 23,5 |
| zombie | board | board scenario `s024a4431` “Zombie Shadow Land”, 1 round | 12 | 29,25 |
| bosun | boss | **The Bosun Who Went Down Saluting** (Brass Bosun) | 13 | 44,32 |

#### Windmill Stairs (`windmill`)
island · switchback · 42×38, 695 walkable, longest walk 135 · look `field` · arrive at 3,33

- **Exits:** parasol at 3,33; frostfin at 13,8
- **Residents:** Gust, miller: “Third sail’s a bit proud. Grab it as it passes and it’ll take you up.” at 10,32
- **Items:** feather 19,30; feather 19,22; honey 11,20
- **Secret** at 21,12: Stop all three mills facing the same way: the stairs line up into one straight run home.

| Fight | Kind | Foes | Lv | Tile |
| --- | --- | --- | --- | --- |
| gale1 | roam | Gale Harrier | 10 | 25,35 |
| gale2 | guard | Gale Harrier, Deck Gunner | 11 | 16,30 |
| sailduel | duel | **Third-Sail Sal** (Gale Harrier) | 11 | 15,22 |
| sniper | board | board scenario `s72815395` “Sniper vs. Spinosaurus”, 1 round | 12 | 23,20 |
| gale3 | pack | Gale Harrier, Gale Harrier, Gale Harrier | 12 | 10,14 |

#### Salt Court (`saltcourt`)
town · streets · 46×34, 599 walkable, longest walk 68 · look `city` · arrive at 1,29

- **Exits:** bellwether at 1,29; flotilla at 44,4 (after 18 wins in bellwether, cinderpearl, parasol, kettle, drumfish, windmill, saltcourt)
- **Residents:** Judge Barnacle, market judge: “Two prices is haggling. Three is a story. Four is a fine.” at 4,28 · Tansy, salt carver: “It melts. That’s why I’m never out of work.” at 11,30
- **Items:** potion 13,21; herb 19,13; tooth 24,4
- **Secret** at 32,4: Buy the same thing three times at three stalls and the fourth stall appears.

| Fight | Kind | Foes | Lv | Tile |
| --- | --- | --- | --- | --- |
| court1 | guard | Toll Captain, Reef Cutthroat | 11 | 12,28 |
| court2 | guard | Deck Gunner, Deck Gunner | 12 | 12,18 |
| stallduel | duel | **Two-Price Tomas** (Toll Captain) | 12 | 12,8 |
| supernova | board | board scenario `s02cc015e` “Supernova Scuffle”, 3 rounds | 13 | 18,4 |
| saltduel | duel | **The Fourth Stall** (Toll Captain) | 15 | 26,3 |

#### Tidelock Caverns (`tidelock`)
dungeon · maze · 47×39, 1194 walkable, longest walk 114 · look `menos` · arrive at 2,35

- **Exits:** drumfish at 2,35; mirror at 42,3 (after `tideboss`)
- **Residents:** Limpet, cave guide: “When the floor’s wet, it’s a different cave. Learn both.” at 1,29
- **Items:** ammonite 10,15; trilobite 10,6; orb 23,4
- **Secret** at 24,34: High tide floats one crate up to a ledge you cannot climb; ride it.

| Fight | Kind | Foes | Lv | Tile |
| --- | --- | --- | --- | --- |
| tide1 | roam | Wreck Diver | 13 | 14,26 |
| tide2 | roam | Coral Brute, Wreck Diver | 13 | 22,18 |
| tide3 | guard | Coral Brute, Coral Brute | 14 | 10,10 |
| caveduel | duel | **Ebb** (Wreck Diver) | 14 | 18,15 |
| race | board | board scenario `s026d7d33` “Impel Down Race to Save Ace!”, 3 rounds | 15 | 29,4 |
| tideboss | boss | **Grandmother Barnacle** (Coral Brute) | 16 | 10,36 |

#### Thunderhead Light (`thunderhead`)
dungeon · shaft · 38×42, 688 walkable, longest walk 110 · look `sky` · arrive at 17,4

- **Exits:** kettle at 17,4; frostfin at 25,37 (after `lamp`)
- **Residents:** Wick Ames, lamp keeper: “It isn’t lightning. It’s the lamp, trying to remember blue.” at 10,4
- **Items:** orb 18,13; potion 28,20; feather 10,27
- **Secret** at 28,29: Turn the lens on the top floor and every ladder shows the hatch behind it.

| Fight | Kind | Foes | Lv | Tile |
| --- | --- | --- | --- | --- |
| light1 | guard | Storm Keeper | 13 | 25,11 |
| light2 | guard | Storm Keeper, Gale Harrier | 13 | 12,14 |
| lensduel | duel | **Second Keeper Ames** (Storm Keeper) | 14 | 24,20 |
| sky | board | board scenario `s024a43ff` “Lightning Man In The Sky”, 2 rounds | 14 | 25,29 |
| lamp | boss | **The Lamp That Learned to Aim** (Storm Keeper) | 16 | 17,37 |

#### Frostfin Floe (`frostfin`)
island · fork · 48×36, 572 walkable, longest walk 50 · look `dunes` · arrive at 6,18

- **Exits:** windmill at 6,18; thunderhead at 25,31; mirror at 41,17
- **Residents:** Sleet, net mender: “The floe turns once a week. Tuesday, usually. Mind the hut.” at 3,18
- **Items:** pelt 14,25; fish 15,4; dinobone 25,34
- **Secret** at 30,11: A hut has frozen shut from the inside. The stove still works if you feed it from the chimney.

| Fight | Kind | Foes | Lv | Tile |
| --- | --- | --- | --- | --- |
| ice1 | roam | Ice Trapper | 14 | 10,13 |
| ice2 | roam | Ice Trapper, Kettle Hound | 14 | 13,27 |
| ice3 | guard | Ice Trapper, Brass Bosun | 15 | 14,7 |
| floeduel | duel | **Hush Winterborn** (Ice Trapper) | 15 | 24,5 |
| logias | board | board scenario `s0285258b` “Opps! All Logias!”, 3 rounds | 16 | 29,3 |

#### The Ironclad Flotilla (`flotilla`)
dungeon · rooms · 48×38, 707 walkable, longest walk 60 · look `palace` · arrive at 7,19

- **Exits:** saltcourt at 7,19; mirror at 39,18 (after `commodore`)
- **Residents:** Cabin hand Rivet: “I joined for the hats. We don’t get hats.” at 10,18
- **Items:** potion 15,9; orb 21,17; elixir 34,34
- **Secret** at 38,15: Raise the right three signal flags and the guard change walks out of the vault for you.

| Fight | Kind | Foes | Lv | Tile |
| --- | --- | --- | --- | --- |
| iron1 | guard | Deck Gunner, Deck Gunner, Brass Bosun | 16 | 14,15 |
| iron2 | guard | Brass Bosun, Brass Bosun | 16 | 15,30 |
| hullduel | duel | **Unit Without a Hat** (Brass Bosun) | 17 | 20,34 |
| wardduel | duel | **Rear Admiral Biscuit** (Toll Captain) | 18 | 32,29 |
| marine | board | board scenario `s025153c9` “Marine Mayhem!”, 3 rounds | 18 | 37,34 |
| commodore | boss | **Commodore of the Empty Hat** (Toll Captain) | 19 | 45,19 |

#### Mirrorcalm (`mirror`)
finale · spiral · 44×38, 832 walkable, longest walk 229 · look `sea` · arrive at 4,34

- **Exits:** tidelock at 4,34; frostfin at 5,34; flotilla at 3,34
- **Residents:** Nobody. A second set of footprints beside yours. at 17,33
- **Items:** elixir 35,4; skull 2,16; orb 33,19
- **Secret** at 14,10: Walk the last turn backwards: your reflection opens the other door.

| Fight | Kind | Foes | Lv | Tile |
| --- | --- | --- | --- | --- |
| calm1 | guard | Storm Keeper, Coral Brute | 19 | 39,28 |
| calm2 | guard | Toll Captain, Ice Trapper | 19 | 22,4 |
| swordsmen | board | board scenario `s02515438` “Swordsman of the Seas”, 3 rounds | 20 | 2,26 |
| mirrorduel | duel | **Your Own Reflection** (Toll Captain) | 21 | 33,14 |
| calmboss | boss | **The Second Sea** (Storm Keeper) | 23 | 26,14 |

### Solo Leveling: hub and spokes: gates open by wins

**hunterhq** (kept as it is). Exits: doubledungeon (after `dongsuk`), gatewatch.

**doubledungeon** (kept as it is). Exits: hunterhq, cartenon (after `kang`).

**cartenon** (kept as it is). Exits: doubledungeon.

#### Gatewatch Plaza (`gatewatch`)
hub · court · 46×34, 684 walkable, longest walk 55 · look `city` · arrive at 1,18

- **Exits:** hunterhq at 1,18; fernlight at 44,18; rustyard at 23,32; coldwell at 23,2 (after 5 wins in gatewatch, fernlight, rustyard); pipeworks at 43,18 (after 5 wins in gatewatch, fernlight, rustyard); emberworks at 24,32 (after 16 wins in any new area); sandglass at 24,2 (after 16 wins in any new area); tower at 2,18 (after 24 wins in any new area)
- **Residents:** Clerk Baek-ha, gate desk: “Name, rank, next of kin. Snacks are to your left.” at 4,17 · Dori, potion cart: “Red’s for bleeding. Blue’s for regret.” at 10,18 · Mister Pyo, retired porter: “Count the exits going in. Count them again. They change.” at 13,16
- **Items:** potion 10,10; herb 20,10; orb 37,20
- **Secret** at 34,24: A ninth gate flickers behind the vending machines for whoever has walked the plaza edge in one lap.

| Fight | Kind | Foes | Lv | Tile |
| --- | --- | --- | --- | --- |
| deskduel | duel | **Trainee Dal** (Rogue Hunter) | 4 | 12,4 |
| plazaduel | duel | **Old Blade Pyo** (Moonless Guard) | 5 | 37,16 |
| breach | pack | Gate Goblin, Gate Goblin, Rift Hound | 6 | 33,29 |

#### Rust Yard (`rustyard`)
wild · streets · 42×36, 786 walkable, longest walk 67 · look `city` · arrive at 1,31

- **Exits:** gatewatch at 1,31
- **Residents:** Granny Nam, scrap dealer: “Everything’s a weapon by weight.” at 3,29
- **Items:** arrowhead 12,22; wood 11,8; potion 22,5
- **Secret** at 30,5: The crane still moves: lift the red container and there is a stairwell under it.

| Fight | Kind | Foes | Lv | Tile |
| --- | --- | --- | --- | --- |
| yard1 | roam | Rogue Hunter | 5 | 1,23 |
| yard2 | roam | Rift Hound, Gate Goblin | 5 | 16,22 |
| yard3 | guard | Rogue Hunter, Rogue Hunter | 6 | 10,6 |
| explore | board | board scenario `s029be28a` “Dungeon Exploration”, 2 rounds | 7 | 21,3 |
| yardboss | boss | **The Yardmaster** (Rogue Hunter) | 8 | 38,2 |

#### Fernlight Gate (`fernlight`)
gate · field · 46×38, 694 walkable, longest walk 78 · look `wood` · arrive at 7,30

- **Exits:** gatewatch at 7,30
- **Residents:** Sol, plant surveyor: “If it glows, sketch it. If it hums, sketch it from further away.” at 10,28
- **Items:** honey 26,34; herb 33,17; fern 21,13
- **Secret** at 13,14: Glowing ferns fold as you pass; walk a full ring round the big one and it opens.

| Fight | Kind | Foes | Lv | Tile |
| --- | --- | --- | --- | --- |
| fern1 | roam | Gate Goblin, Gate Goblin | 5 | 15,24 |
| fern2 | roam | Fern Stalker | 6 | 29,36 |
| fern3 | roam | Fern Stalker, Gate Goblin | 6 | 30,17 |
| echoes | board | board scenario `s029be297` “Forest of Echoes”, 2 rounds | 7 | 19,14 |
| fernboss | boss | **The Undergrowth** (Fern Stalker) | 8 | 4,9 |

#### Coldwell Gate (`coldwell`)
gate · ring · 44×34, 582 walkable, longest walk 44 · look `dunes` · arrive at 22,30

- **Exits:** gatewatch at 22,30; hive at 23,30
- **Residents:** Ito, ice cutter: “It’s frozen from the bottom. Think about that, then don’t.” at 19,30
- **Items:** fish 11,28; pelt 13,17; orb 12,9
- **Secret** at 10,6: Cut five holes and the light underneath draws a map of the hive.

| Fight | Kind | Foes | Lv | Tile |
| --- | --- | --- | --- | --- |
| cold1 | roam | Lake Wight | 8 | 14,30 |
| cold2 | roam | Rift Hound, Rift Hound | 9 | 10,26 |
| cold3 | guard | Lake Wight, Lake Wight | 10 | 10,18 |
| training | board | board scenario `s029be27d` “Shadow Soldier Training”, 2 rounds | 10 | 10,10 |
| coldboss | boss | **What the Lake Kept** (Lake Wight) | 12 | 28,3 |

#### Pipeworks Gate (`pipeworks`)
gate · maze · 43×39, 1083 walkable, longest walk 118 · look `alien` · arrive at 2,35

- **Exits:** gatewatch at 2,35; hive at 38,3 (after `pipeboss`)
- **Residents:** Voice in the pipe: “Left. No, my left.” at 8,34
- **Items:** potion 1,19; shard 10,6; orb 29,3
- **Secret** at 16,6: Shut four valves in the order the pipes knock: the drained main is a straight road to the hive.

| Fight | Kind | Foes | Lv | Tile |
| --- | --- | --- | --- | --- |
| pipe1 | roam | Pipe Crawler | 8 | 17,29 |
| pipe2 | roam | Pipe Crawler, Pipe Crawler | 9 | 1,12 |
| pipe3 | guard | Pipe Crawler, Rogue Hunter | 10 | 29,10 |
| valveduel | duel | **Inspector Gwan** (Rogue Hunter) | 10 | 26,4 |
| pipeboss | boss | **Mainline** (Pipe Crawler) | 12 | 18,36 |

#### The Glasswing Hive (`hive`)
dungeon · rooms · 46×38, 697 walkable, longest walk 49 · look `menos` · arrive at 22,32

- **Exits:** coldwell at 22,32; pipeworks at 8,27
- **Residents:** Hollow comb: it repeats your last footstep, slightly early. at 19,32
- **Items:** honey 11,28; elixir 21,19; trilobite 10,12
- **Secret** at 16,10: Break no glass on the way in and the side hall wakes nobody: an unguarded larder.

| Fight | Kind | Foes | Lv | Tile |
| --- | --- | --- | --- | --- |
| hive1 | guard | Glasswing Drone, Glasswing Drone | 12 | 15,30 |
| hive2 | guard | Glasswing Drone, Glasswing Drone, Glasswing Drone | 13 | 15,23 |
| hive3 | guard | Glasswing Matron | 13 | 19,18 |
| combduel | duel | **Firstwing** (Glasswing Drone) | 14 | 10,16 |
| trials | board | board scenario `s029be2dd` “Awakening Trials”, 2 rounds | 14 | 11,10 |
| hiveboss | boss | **The Glass Matron** (Glasswing Matron) | 16 | 29,3 |

#### Emberworks Gate (`emberworks`)
gate · fork · 46×38, 534 walkable, longest walk 42 · look `hell` · arrive at 23,33

- **Exits:** gatewatch at 23,33; barracks at 23,5 (after `emberboss`)
- **Residents:** Cinder Jo, shift boss: “We never lit it. We just keep the hours.” at 20,33
- **Items:** wood 15,28; potion 23,12; dinobone 19,8
- **Secret** at 16,6: Clock in at all three branches and the foreman pays you: once.

| Fight | Kind | Foes | Lv | Tile |
| --- | --- | --- | --- | --- |
| ember1 | guard | Ember Knight | 14 | 16,32 |
| ember2 | guard | Ember Knight, Rift Hound | 15 | 21,21 |
| ember3 | pack | Ember Knight, Ember Knight | 15 | 10,26 |
| forgeduel | duel | **Overtime** (Ember Knight) | 16 | 39,23 |
| titans | board | board scenario `s72815365` “Triumph Over Titans”, 2 rounds | 17 | 29,7 |
| emberboss | boss | **The Night Shift** (Ember Knight) | 18 | 14,12 |

#### Sandglass Gate (`sandglass`)
gate · isles · 46×38, 533 walkable, longest walk 45 · look `sky` · arrive at 23,33

- **Exits:** gatewatch at 23,33; barracks at 36,9
- **Residents:** Hae, timekeeper: “It turns over at noon. Hold on to something that isn’t me.” at 20,33
- **Items:** ammonite 16,26; orb 10,23; tooth 31,10
- **Secret** at 10,11: Turn the great glass: the high isles become the low ones and a sixth islet surfaces.

| Fight | Kind | Foes | Lv | Tile |
| --- | --- | --- | --- | --- |
| sand1 | roam | Rift Hound, Lake Wight | 14 | 16,32 |
| sand2 | guard | Sand Colossus | 15 | 13,27 |
| duneduel | duel | **Quarter Past** (Sand Colossus) | 16 | 21,19 |
| monsters | board | board scenario `s029be2ea` “Battle of Monsters”, 3 rounds | 17 | 10,16 |
| sandboss | boss | **Half Past Forever** (Sand Colossus) | 18 | 5,7 |

#### The Tower of Weights (`tower`)
dungeon · shaft · 42×44, 808 walkable, longest walk 135 · look `palace` · arrive at 20,4

- **Exits:** gatewatch at 20,4; barracks at 12,40 (after `towerboss`)
- **Residents:** Scale-keeper Min: “Put down what you brought. Pick up what you need. Most people never notice the difference.” at 12,4
- **Items:** potion 4,14; orb 26,20; elixir 17,27
- **Secret** at 22,29: Leave an item on each scale on the way up; on the way down every one has doubled.

| Fight | Kind | Foes | Lv | Tile |
| --- | --- | --- | --- | --- |
| tower1 | guard | Weight Warden | 17 | 29,10 |
| tower2 | guard | Weight Warden, Moonless Guard | 18 | 12,11 |
| tower3 | pack | Weight Warden, Weight Warden | 18 | 30,20 |
| scaleduel | duel | **Thumb on the Scale** (Weight Warden) | 19 | 13,22 |
| guilds | board | board scenario `s029be326` “Guild Wars”, 3 rounds | 20 | 29,29 |
| towerboss | boss | **The Even Hand** (Weight Warden) | 21 | 18,37 |

#### Moonless Barracks (`barracks`)
finale · rooms · 46×40, 791 walkable, longest walk 60 · look `palace` · arrive at 23,35

- **Exits:** emberworks at 23,35; sandglass at 24,35; tower at 22,35
- **Residents:** The roll book: every name crossed out but the last, which is blank. at 19,35
- **Items:** elixir 36,30; skull 13,21; orb 11,9
- **Secret** at 16,7: Answer “here” when the roll is called: the last bunk is yours, and so is its locker.

| Fight | Kind | Foes | Lv | Tile |
| --- | --- | --- | --- | --- |
| moon1 | guard | Moonless Guard, Moonless Guard | 20 | 13,34 |
| moon2 | guard | Moonless Guard, Ember Knight, Moonless Guard | 20 | 10,29 |
| bunkduel | duel | **Corporal Almost** (Moonless Guard) | 22 | 10,20 |
| srank | board | board scenario `s044f8a1b` “S Rank Hunters”, 3 rounds | 22 | 10,13 |
| army | board | board scenario `s029be2f7` “Shadow Army Unleashed”, 3 rounds | 23 | 16,11 |
| moonboss | boss | **Captain Nobody** (Moonless Guard) | 25 | 24,4 |

## 8. Outlines for batches 2–7

Each entry is: area (shape, role, new fights). Existing maps are added to the totals.

**Naruto** (batch 2, L): 13 areas, 60 fights (0 today). Graph: five gates round one village (hub, with gate-to-gate side trails).
Fivegate Market (court, hub, 3); Rainhook Gorge (switchback, wild, 5); Glassdune Flats (field, wild, 5); Kitefall Cliffs (spiral, wild, 5); Lowmoss Ferry (isles, wild, 5); Inkwell Library (rooms, dungeon, 6); Hollow Log Trail (chain, wild, 4); Emberleaf Bathtown (streets, town, 4); Paper Lantern Caves (maze, dungeon, 6); Frostreed Lake (ring, wild, 5); Watchbell Tower (shaft, dungeon, 6); The Quiet Proving Ground (fork, finale, 6).

**Bleach** (batch 2, L): 15 areas, 63 fights (4 today). Graph: two rings, one above the other, joined by three stairs.
Threadgate Crossing (court, hub, 3); Paperwall Ward (streets, town, 5); Bonewhite Steppe (field, wild, 5); Nightglass Canal (chain, wild, 4); The Listening Stair (shaft, dungeon, 6); Saltmarrow Sink (maze, dungeon, 6); Bellrope Heights (switchback, wild, 5); The Drowned Courtyard (ring, wild, 5); Ash Orchard (fork, wild, 5); Hall of Loose Pages (rooms, dungeon, 6); Moonchip Isles (isles, wild, 4); The Last Lit Window (spiral, finale, 5).

**Dragon Ball Z** (batch 2, M): 14 areas, 48 fights (2 today). Graph: constellation: a landing pad with short flights to each world.
Skylark Landing (court, hub, 3); Tumblerock Mesa (field, wild, 5); Mirage Causeway (chain, wild, 4); Bluegrass Shelves (isles, wild, 5); Gravity Foundry (shaft, dungeon, 5); Crater Nine (ring, wild, 4); Sugarglass Desert (fork, wild, 5); The Tournament of Tents (streets, town, 5); Hollow Comet (maze, dungeon, 5); The Long Horizon (spiral, finale, 5).

**My Hero Academia** (batch 3, L): 15 areas, 62 fights (3 today). Graph: city metro: a loop line with two branch lines.
Beacon Interchange (court, hub, 3); Harborlight Block (streets, town, 5); Raincoat Park (field, wild, 5); Overpass Nine (chain, wild, 4); Cold Storage (rooms, dungeon, 6); Quarry of Practice (switchback, wild, 5); Ferris Pier (isles, wild, 4); Subway Zero (maze, dungeon, 6); Siren Hill (spiral, wild, 5); The Unfinished Tower (shaft, dungeon, 6); Floodgate Row (fork, wild, 5); Long Night Avenue (streets, finale, 5).

**7ds** (batch 3, M): 13 areas, 47 fights (2 today). Graph: pilgrim fair: a tent town that camps in one of three parishes, whichever road you opened last.
Pilgrim Fairground (court, hub, 3); Barleycrown Vale (field, wild, 5); Mosslit Barrow (maze, dungeon, 5); Swanbridge (streets, town, 4); Giant’s Washing Line (chain, wild, 4); Thornring Lake (ring, wild, 5); Chapel of Nine Doors (rooms, dungeon, 5); Cloudpasture (isles, wild, 4); The Red Staircase (switchback, wild, 5); The Unlit Throne Road (fork, finale, 5).

**Black Clover** (batch 3, M): 13 areas, 49 fights (4 today). Graph: wheel: a lift town with spokes that also join at the rim.
Broomlift Square (court, hub, 3); Candlefoot Quarter (streets, town, 4); Lampblack Fen (field, wild, 5); Weathervane Ridge (switchback, wild, 5); The Shelved City (rooms, dungeon, 5); Dustmantle Dungeon (maze, dungeon, 5); Tidebook Coast (isles, wild, 4); Bramblewheel (ring, wild, 5); Spellforge Pits (fork, wild, 4); The Unwritten Tower (shaft, finale, 5).

**Jujutsu Kaisen** (batch 3, M): 13 areas, 52 fights (6 today). Graph: nested: each sealed place opens inside the last.
Quietgate Slope (court, hub, 3); Vending Row (streets, town, 4); Schoolbus Graveyard (chain, wild, 5); Rainwell Reservoir (ring, wild, 4); The Folded House (rooms, dungeon, 6); Cedar of Nails (field, wild, 5); Platform Minus Two (maze, dungeon, 5); Eyelid Bridge (fork, wild, 4); The Swallowed Theatre (shaft, dungeon, 5); The Room That Agrees (spiral, finale, 5).

**One Punch Man** (batch 4, M): 13 areas, 49 fights (4 today). Graph: grid of ruined lettered blocks with a tunnel network beneath.
Discount Plaza (court, hub, 3); Block Quarter (streets, town, 5); Toppled Expressway (chain, wild, 5); The Bargain Sewers (maze, dungeon, 5); Crater Garden (ring, wild, 4); Gym With No Roof (rooms, dungeon, 5); Antenna Hill (switchback, wild, 4); Leftover Zoo (field, wild, 5); Meteor Pocket (isles, wild, 4); The Very Tall Problem (shaft, finale, 5).

**YuYu Hakusho** (batch 4, M): 12 areas, 44 fights (9 today). Graph: bracket: two halves meet at a final island.
Arcade Corner (court, hub, 3); Umbrella Street (streets, town, 4); Lanternless Wood (field, wild, 4); Ferry of Coins (chain, wild, 4); The Gate Below Gates (maze, dungeon, 4); Glass Bamboo (fork, wild, 4); Ringside Village (rooms, town, 4); Whistling Stairs (switchback, wild, 4); The Late Bout (spiral, finale, 4).

**Attack On Titan** (batch 4, M): 11 areas, 48 fights (3 today). Graph: three concentric rings crossed on radial roads.
Millgate Garrison (court, hub, 3); Tallpine Reach (field, wild, 5); Rooftop Mile (streets, town, 5); Chainlift Quarry (shaft, dungeon, 5); Horsebell Plain (ring, wild, 4); Old Rampart Rooms (rooms, dungeon, 5); River of Carts (chain, wild, 4); Smokesignal Hills (switchback, wild, 5); Salt Border Isles (isles, wild, 4); The Outer Dark (fork, finale, 5).

**League Of Legends** (batch 4, M): 11 areas, 52 fights (7 today). Graph: three lanes with camps between, folding into one fortress.
Lanternlane Camp (court, hub, 3); Upper Brassway (chain, wild, 4); Lower Reedway (field, wild, 5); Gearwick City (streets, town, 5); Sandglass Vault (rooms, dungeon, 5); Frostbell Climb (switchback, wild, 4); Harpoon Isles (isles, wild, 5); Violet Undercroft (maze, dungeon, 5); Windshrine Loop (ring, wild, 4); The Broken Pedestal (spiral, finale, 5).

**Pokemon** (batch 5, L): 13 areas, 60 fights (3 today). Graph: route map: towns joined by routes, routes joined by caves.
Clovercross Town (court, hub, 3); Buttercup Route (field, wild, 5); Pebblebrook Cave (maze, dungeon, 5); Driftwood Pier (chain, wild, 4); Sunpatch City (streets, town, 5); Tallgrass Crescent (ring, wild, 5); Snowcone Slope (switchback, wild, 5); Coral Steps (isles, wild, 5); Old Windworks (rooms, dungeon, 5); Thunderberry Fork (fork, wild, 5); Lighthouse of Moths (shaft, dungeon, 5); Champion’s Orchard (spiral, finale, 5).

**Fairy Tail** (batch 5, M): 13 areas, 48 fights (4 today). Graph: canal town whose boats reach every quarter; wilds loop back in.
Copperkettle Quay (court, hub, 3); Job Board Alley (streets, town, 4); Fireweed Downs (field, wild, 5); Trainless Station (chain, wild, 4); Starwell Caverns (maze, dungeon, 5); Icebreaker Bay (isles, wild, 4); The Borrowed Castle (rooms, dungeon, 5); Dragonless Peak (spiral, wild, 5); Orchestra Falls (switchback, wild, 4); The Last Request (ring, finale, 5).

**Persona** (batch 5, M): 13 areas, 49 fights (6 today). Graph: calendar: the same town by day, and a tower of odd rooms by night.
Umbrella Crossing (court, hub, 3); After-School Arcade (streets, town, 4); The Clockless Lobby (rooms, dungeon, 5); Rainy Channel Studio (maze, dungeon, 5); Mirror Aquarium (ring, wild, 4); Escalator Garden (switchback, wild, 4); Night Bus Line (chain, wild, 4); The Borrowed Museum (shaft, dungeon, 5); Tideless Beach (isles, wild, 4); Thirteenth Floor (spiral, finale, 5).

**Digimon** (batch 5, S): 11 areas, 40 fights (4 today). Graph: network tree: a root node with folders inside folders.
Root Node Plaza (court, hub, 3); Spam Meadow (field, wild, 4); Defrag Yard (streets, town, 4); Broken Link Bridge (isles, wild, 4); The Recycle Bin (shaft, dungeon, 5); Cache Caverns (maze, dungeon, 4); Loading Loop (ring, wild, 4); Update Station (chain, wild, 3); The Unsaved File (rooms, finale, 5).

**Full Metal Alchemist** (batch 6, S): 11 areas, 39 fights (7 today). Graph: railway star: five lines out of one terminus.
Fiveplatform Terminus (court, hub, 3); Boilerhouse Row (streets, town, 4); Goldgrass Halt (field, wild, 4); The Sorting Sheds (chain, wild, 4); Quicksilver Mine (maze, dungeon, 4); Snowplough Fort (rooms, dungeon, 4); Chalkcliff Line (switchback, wild, 4); The Empty Reactor (shaft, finale, 5).

**Soul Eater** (batch 6, S): 11 areas, 38 fights (6 today). Graph: crooked town on a hill, wilds spiralling down from it.
Crooked Kettle Square (court, hub, 3); Gravel Moon Road (chain, wild, 4); Stitchwork Alleys (streets, town, 4); Pumpkin Barrens (field, wild, 4); The Humming Crypt (maze, dungeon, 4); Spindle Staircase (spiral, wild, 4); Teacup Marsh (isles, wild, 4); The Unwound Clock (shaft, finale, 5).

**God Of War** (batch 6, S): 12 areas, 42 fights (6 today). Graph: world river: a boat loop with climbs off every landing.
Oarsong Landing (court, hub, 3); Goat Stair (switchback, wild, 4); Olive Shelf (field, wild, 4); Split Oak Forge (rooms, dungeon, 4); Whalebone Narrows (isles, wild, 4); Snowblind Mere (ring, wild, 4); The Sleeping Aqueduct (chain, dungeon, 4); Under the Roots (maze, dungeon, 4); The Quarrel Summit (spiral, finale, 5).

**That Time I Got Reincarnated as a Slime** (batch 6, S): 11 areas, 39 fights (6 today). Graph: growing nation: areas join the hub’s road as you clear them.
Newtown Crossroads (court, hub, 3); Honeyfern Wood (field, wild, 4); Lizardreed Marsh (isles, wild, 4); Dwarfbell Tunnels (maze, dungeon, 4); Orcfield Terraces (switchback, wild, 4); The Ninety Rooms (rooms, dungeon, 5); Caravan Road (chain, wild, 4); The Festival Ground (ring, finale, 5).

**Overlord** (batch 7, S): 11 areas, 41 fights (8 today). Graph: one descent with a surface kingdom above it.
Toll Bridge Town (court, hub, 3); Wheatghost Fields (field, wild, 4); Adventurers’ Row (streets, town, 4); Lizardlake Steps (switchback, wild, 4); The Forgotten Elevator (shaft, dungeon, 5); Garden Without Sun (ring, wild, 4); The Butler’s Corridors (rooms, dungeon, 4); The Treasury That Counts Back (maze, finale, 5).

**Fate** (batch 7, S): 11 areas, 39 fights (7 today). Graph: seven-pointed star: seven ley lines through a night city.
Nightferry Quarter (court, hub, 3); Leyline Park (field, wild, 4); Clocktower Lanes (streets, town, 4); Shipwright Bridge (chain, wild, 4); Manor of Closed Shutters (rooms, dungeon, 4); Cistern of Seven (ring, dungeon, 4); Rose Stair Hill (switchback, wild, 4); The Cold Cistern Stair (shaft, finale, 5).

**Death Note** (batch 7, S): 11 areas, 36 fights (7 today). Graph: case board: leads open rooms; few fights, more to look into.
Railway Kiosk Square (court, hub, 3); Broadcast Tower (shaft, dungeon, 4); Rainlit Avenues (streets, town, 4); The Archive of Alibis (maze, dungeon, 4); Rooftop Gardens (isles, wild, 3); Quiet Hotel (rooms, dungeon, 4); Rust Orchard (field, wild, 3); The Unclaimed Parcel Depot (fork, finale, 4).

**Chainsawman** (batch 7, S): 11 areas, 40 fights (8 today). Graph: door maze: every door in the hub opens somewhere else.
Convenience Corner (court, hub, 3); Stairwell District (streets, town, 4); Slaughterless Market (maze, dungeon, 4); Coin Laundry Coast (isles, wild, 4); The Hotel With One Floor (ring, dungeon, 4); Snowed-In Highway (chain, wild, 4); Doors, Outdoors (field, wild, 4); The Basement’s Basement (shaft, finale, 5).

## 9. Rubric for Light (100 points, pass 95)

| Points | What | Full marks |
| --- | --- | --- |
| 12 | Honest size | Counts match section 1's rule; within the tier; below Souls |
| 14 | Variety of place | At least 8 shapes; own graph; no pair above 0.88; you can tell areas apart from a map with no labels |
| 14 | Fights | No repeated line-up; at least 5 kinds; bosses last 4–7 rounds and differ in play, not only health |
| 12 | Pacing | Something to do every 20–40 steps; optional fights avoidable; no main route with three fights in a row |
| 10 | No filler | Remove any area or fight in your head: something is lost |
| 10 | World feel | Kit, travel and residents suit the genre, and are clearly our own |
| 8 | Secrets and shortcuts | One per area, different tricks, all findable from a hint in the world |
| 8 | Boards and saves | Mirroring both ways, paid once, old save unchanged |
| 6 | Finding your way | Goal chip right across the whole world; area list clear on a phone |
| 6 | Looks and speed | 2D and 3D match; leader never hidden; area opens in under 1 s on a mid-range phone |

**Automatic fail, whatever the score:** an unreachable area or unwinnable fight; a lost clear or double reward; anything that copies a series' plot, text, map, character art or recognizable building; a count that does not follow the rule.

## Goku's push back and what was built (Demon Slayer, batch 1)

Built: the shared system and all of Demon Slayer. Sections above are Luffy's plan as written; where this section disagrees, this section is what the code does. Numbers come from `node tools/test_world_areas.js`: **14 areas (11 new), 52 fights (50 new, 11 of them at bout posts, 72 battle rounds), 28 scenarios on the Mission Board only.**

| Plan | Verdict | What the code does, and why |
| --- | --- | --- |
| 52 new fights | **Cut to 50** | 39 fights of our own and 11 bout posts. Nothing was added only to reach the number, and 40% or fewer stand on the main road. A world is walked, not cleared station by station. |
| Layout shapes generated in the game from baked seeds | **No** | `tools/draw_areas.js` draws each map once with a design-time brush and writes plain text grids to `js/area_layouts.js`. The game and Godot read letters; no generator is shipped, and a map can be fixed by hand. |
| Old campaign tiles and building kit | **No** | Outdoor areas use the open world's land renderer (soft borders, sloped rock, 3D trees, paper map). Only the paper mill keeps the campaign floor. |
| No rim | **Added** | Every map has a visible rim of 6 by 8 tiles you cannot walk on. Without it a phone showed open sea round every wood. |
| Tap signs as exits | **No** | You walk off the edge along the road. Gates are bars in front of the exit. |
| Drum giant, silk mill with spiders, sunken bathhouse | **Changed** | Too close to scenes from the series. They are a horn (Snowhorn Pass), blank pages (The Old Paper Mill) and a salt mine (The Long Saltstair). |
| A house madam, “Ume”, “Hisa” | **Changed** | Ume and Hisa are series names, and a madam in a lantern street is the series' own idea. Now Koto, a shutter-maker, and Orie. A bellows hand called Jinbei became Sakuzo. |
| A board scenario placed where its story happens | **No** | It would stage the scene. Each stands at a plain bout post, and the area round it never mentions it. |
| Losing sends you to the first map | **No** | You wake at the way into the same area. The first map can be nine areas back. |
| Shops and stewards in every town | **Three places** | Lanternfold, Kilnbreath and Shutterhouse. Other areas have rest embers. |
| Always night | **Added** | Each area has its own hour, from dusk to deep night, and morning comes to all of them when the last boss falls. That is the ending. |
| Level band | **As decided** | `D.ZONE_SCALE.areaBand` (`{ foe: 8, boss: 10 }`); `null` switches it off. Bout posts keep the Mission Board's own levels, so one scenario is never two difficulties. |

Known limits: bosses use the game's generic creature sprites, so the Foreman looks like a large ink slime. Two gates can be met from behind (Moth Hollow from Snowhorn, Shutterhouse from the Saltstair): the way stays shut until its win, but nobody is ever trapped. Names were checked against one long character list and a web search, which proves little when it finds nothing.

### Adding the next world

1. Draw the maps in `tools/draw_areas.js`, run it, and look at them with `node tools/draw_areas.js <area>`.
2. Write one data file like `js/areas_demon_slayer.js` and add its world to `AVAreaData.worlds`. `js/world_areas.js` needs no change.
3. Add its props to `js/area_props.js` (one part list gives the 2D sprite and the 3D model) and its building themes to `AVWorld.THEMES`.
4. Run `node tools/area_balance.js`, `node tools/test_world_areas.js`, then open every area in both views.


## Light's review (Demon Slayer, batch 1)

**Score: 72 / 100. Not passed (95 needed). No automatic fail.**

The writing, the counts and the save rules are good enough to copy. Three things are not, and copying them 25 times would be expensive: a player is not shown the way in or the way on, the fights leave the place they stand in, and the bosses do not look or play like bosses.

How it was judged: played with real automatic battles from the Shibuya portal (one party of 3 from level 10 won all 39 of the area's own fights, sunrise included; a second start at level 6 went as far as the tarn), solved all eleven secrets, and looked at in 2D and 3D at 390x844, 375x667 and 844x390. Node tests: 42 of 42 pass.

| Line | Score | Why |
| --- | --- | --- |
| Honest size | 10 / 12 | The counts follow the rule and the words on the area list are honest. 52 is under the plan's own range for a Large world (54–68). |
| Variety of place | 11 / 14 | The 2D shapes really differ. In 3D, Thousandstep, Moth Hollow and the Saltstair arrive as the same blue-grey or purple-grey rock, and the paper mill is planks floating over black: no walls, so nothing says “mill”. |
| Fights | 7 / 14 | No repeated line-up and six kinds. But no boss lasts the 4–7 rounds the rubric asks for at its own level (8 to 11 in `area_balance.js`), the last boss falls in one round per phase to a party that did everything, tactics are hidden before round one, the pictures are a smiling slime, a sheet ghost and a flame drop, and Wick-Eater punishes an ordinary party (below). |
| Pacing | 9 / 12 | Good inside an area. The road has two very long legs, 271 steps from the tarn to Needlefoot and 325 from Shutterhouse to Ichibei's Teacher, of which about 145 and 95 go back over ground already walked. It also sends you to a level 9 fight before the level 8 one. |
| No filler | 8 / 10 | See the list below. |
| World feel | 6 / 10 | Names, residents and jokes are the best part, and morning arriving everywhere is a real ending. But nearly every battle happens in daylight on a lawn (only the Saltstair and Snowhorn have a fitting place), and a Demon Slayer fan gets very little that says “this is that world” before the bout posts, which nothing points out. |
| Secrets and shortcuts | 7 / 8 | All eleven solve and pay in play. One per area, each hinted by somebody who lives there. Three are “touch in order” and two are “count”. A lifted Ferry Lamp still hangs on its post, and nothing on screen says you are carrying it. |
| Boards and saves | 8 / 8 | All of it held, see “What works”. |
| Finding your way | 2 / 6 | The entrance cannot be seen, the goal chip points backwards in every new area, and the map cannot be closed on a sideways phone. |
| Looks and speed | 4 / 6 | 2D and 3D match and the leader was never lost. In 3D bare rock fills up to 40% of an upright phone. |

### Automatic fails

None. Every area can be reached, every fight can be won, no clear was lost, nothing paid twice, and the counts follow the rule. Originality: places, people, foes, props and text read as our own. Mizunoe, Kanoto, Hinoto, Kasugai Crow and Nezuko Companion were already in `js/vs_data.js`; the bout posts use scenario titles that were already there. The closest call is the ending (night until the last boss, then sunrise). It is a common idea told with our own image, a line of light round a lift shaft, so it stands. Do not move it any closer. I checked names against what I know of the series and against the repo, not against a full cast list.

### Required fixes, in order

1. **Fights must happen where they stand.** Beat Nui's mill as far as the Foreman and start the fight: you are in a daylight forest clearing. Wick-Eater, deep in a cave, is fought on a sunny lawn, and so are the Lady of the Ninth Shutter and the Second Breath. Cause: `preBattle` passes only the area's `look` as `biome`. Give each area a battle place and its hour as data (inside, cave, town, night, dawn), and let both battle views read it. Picture: `docs/research/expansion/light-r1-battle-daylight.jpg`.
2. **The map must close on a sideways phone.** At 844x390, in any Lamp Road area, open the small map. The new Areas button pushes × to x = 857–875, off the 844-wide screen, and a tap outside does not close the map. The only way out is Areas, then Close. At 375x667 the × is squeezed to a sliver. Picture: `light-r1-map-close-button.jpg`. Add it to the browser test at all three sizes.
3. **The goal chip must not point backwards.** With a new save, walk into any of the 11 areas: the chip says “Omasa, Road to Lanternfold, ← 3”. Until Omasa's quest is taken, that arrow is in every area and always means “leave”. Inside an expansion area the road should come first, unless the player chose to follow something else. The same change is needed in `goals()` for a quest that is open but has nothing in this area.
4. **Show the way in from Shibuya.** You arrive at (13, 24). The lamp is at (2, 17), 18 steps away, off screen at every size, behind a house, and under fog on the small map. Nobody mentions it, and the words “Lamp Road” only appear when you stand next to it. Put a sign or a person beside the portal, mark the exit on Shibuya's small map from the first visit, and light the lane from the square.
5. **Announce a boss before you commit.** The Foreman and the One Below the Stair show no tactics on the round 1 panel. Regeneration, Death Blow and Enrage appear only on round 2, when the party is already hurt. Show them on round 1 as “Later in this fight”. `encounter()` in `js/world_areas.js` sets `mechanics` only on the last round.
6. **Do not let the ending melt.** Winning the 39 fights took the party from level 10 to 45. The level band stops ten levels above a boss's own level, so the One Below the Stair (level 34) met a party of level 43 and lost both of its rounds in one round each. The Lamp That Looks Back, Still Digging, Lead Dog and seven others also fell in one. Cut the XP of area fights, or let the band rise with the party for bosses and for the last three areas. Bosses should last 4–7 rounds for someone who did everything, not only for someone at the listed level.
7. **Give the bosses bodies.** The six bosses need their own picture, drawn larger than ordinary foes in the world and in battle. The Foreman is the small purple slime, Wick-Eater is the Hollow Lantern you have fought since Lanternfold, and the One Below, “there is a lot of it”, is a man-sized knight. Named foes that contradict their text come next: the Extra Scarecrow is a mushroom, and the boar has two legs and a belt. Picture: `light-r1-foe-pictures.jpg`.
8. **Balance the road's bosses with a healer and a fire fighter in the party.** `area_balance.js` uses three fixed parties and hides this. With FIRE Fighter, ICE Mage and LIFE Healer (60 battles each), Wick-Eater is won 30% of the time at its level and only 63% at ten levels above; Ichibei's Teacher 48%, Needlefoot 55%. A Tank, Healer, Tank party wins 22% against the Teacher. In play at level 7–8 the Elder Tarnback took 21 to 23 rounds and still won, twice. Aim for 65% or more at level for any sensible party and 4–7 rounds, and add these parties to the tool. The 44% for one fighter alone is acceptable once this is done, because the panel already says when a party is short.
9. **Straighten the road.** Go Ricebell, Cedarhush, then Mistwater later on the way from Snowhorn, or open a way from the tarn to the wood. Put Shutterhouse where the road passes it or open a lane from it to the ridge. No leg should cross more than about 60 steps of cleared ground.
10. **Break up the rock and build the mill.** Ricebell, Thousandstep, Moth Hollow and the Saltstair need moss, cracks, ledges, roots or props on the south-side slabs, and one colour of their own each. The mill needs walls or beams at the edge of the floor. Turn down the Snowhorn stone lamps and the salt lamps in 3D: they burn out to flat white. Picture: `light-r1-finding-the-way.jpg`.
11. **Let the fan find the famous part.** The bout posts are the only fights with the series in them, but the chip and the area list just say “Bout Post”. Use the scenario's own title there, and say on the area card that the post is a story fight.
12. **Small faults.** Hide the Ferry Lamp and the Hot Stone once lifted and show what is carried. In battle, the “is acting” picture for Reed Walker, Toll Ronin and the Teacher shows torn pieces of another sprite (foes with an `en_` key; probably older than this work). The place title is printed under the goal chip on arrival. In the 2D dawn on Thousandstep, one black line runs down the whole screen (seen once at 390x844). On the area list, Mugen Train and Infinity Castle have fights left but no Go button, and sideways the chart's names are too small to read.

Judged and fine: Shutterhouse fading to a ghost building when it would cover the party. It is the right trade.

### Is it fun to walk, or 50 stations?

It is a place for about two thirds of the way. Lanternfold, Cedarhush, Mistwater, the mill, Shutterhouse and Snowhorn have a reason to exist and a thing to remember. The fights that I would not miss:

- **Reeds, Walking** (Mistwater) and **The Quiet One** (Cedarhush): the same foe, the same joke about not moving.
- **Two Boars, One Bale**, a few steps from **A Boar in the Beans**. Keep the bale, drop the first boar.
- **Under the Eaves** (Shutterhouse): two moths on a wall, no result, nothing opened.
- **What the Sump Kept** (Saltstair): three foes from earlier areas, late, with no effect on the area.

They do not need to be deleted. Give each a result: something opens, someone reacts, or something is left behind. By then the party is also far ahead of the road (fix 6): 19 of the 51 battles I fought ended in their first round, 16 of them from the mill onwards.

### What works, and should be copied

- Counting rule, area list, gate messages, and “🔓 Open now” on the results. A win always says what it changed.
- Rounds stay won through Rest first, a loss and a full reload. A loss wakes you at the way into the same area. A burning candle survives a reload.
- A bout post begun in the world and finished from the Mission Board was cleared in both, once. The save from before the areas loads at v23 with its clears and its place.
- The new map fog works here: areas start blank, fill as you walk, and show won places on the first visit. Go and the goal mark work over blank paper, through locked gates and across several areas.
- The rules in `CLAUDE.md`: the area modules are pure, content is data, no `Math.random()` in rules, and the paper look is kept. The changed tests were not loosened; they follow renamed buttons and the new save version.

### What must change in the pattern before One Piece and Solo Leveling

1. **An area is not finished until its battle looks like it.** Add a battle place and hour to the area format now, before 25 worlds are written without it.
2. **A world needs a visible door and a chip that leads in.** Test: a new save, no reading, and the first new area found within a minute.
3. **Budget boss art per world**: one own picture per boss, one per local foe type that no existing sprite fits.
4. **Make the rubric's boss length a test**: 4–7 rounds, 65% or more, across at least six parties (healers and one-element parties included), both at the listed level and at the level a party really has after winning everything before it.
5. **Test the road as a walk**: levels never fall along it, and no leg crosses more than about 60 steps of cleared ground. `area_balance.js` and `test_world_areas.js` check neither.
6. **Name what the fan came for.** Decide per world which existing names, scenarios and cards stand in the world and make sure the chip, the list and the residents point to them. Everything else stays original.
7. **Limit a secret kind to twice per world**, and judge 3D at an upright phone size before a map is accepted.

### Optional ideas

- Let Mame's bell ring when you come back to Lanternfold after a boss. The line is already written.
- Let beaten foes turn up afterwards: the Bell Boys on the fourth bell, the Doorman a little taller.
- A lamp in Lanternfold for each boss beaten, so the hub shows how far the night has gone.

### Not checked

A real phone: opening an area took 1.1 to 1.5 seconds in 3D and under 0.3 seconds in 2D, but on a server with software drawing, so the 1 second limit is neither met nor failed. First-person view, controller and keyboard play, sound, the full browser suite (run by the coordinator), and every bout post beyond the one in Ricebell. The full run was in 2D at 390x844; the 3D view and the other sizes were looked at place by place, not played end to end. In that run a party member who fainted was healed by the test, not at an inn.


## Goku's answer, round 2 (Demon Slayer, batch 1)

Counts now, by the section 1 rule: **14 areas (11 new), 54 fights (52 new, 11 of them at bout posts, 74 battle rounds), 28 scenarios on the Mission Board only.** 54 is the bottom of the plan's range for a Large world. The two new fights are optional ones beside the road, and each leaves something behind.

| Fix | State | What changed |
| --- | --- | --- |
| 1 Battles where they stand | Done | Each area names a battle place (`stages`) and is fought at its own hour; a fight can name another. `js/battle_places.js` builds the wall round the arena, the floor and the props for the 3D view and paints the same place in 2D. Eleven areas, eleven places, checked in both views in the browser. |
| 2 Map closes | Done | × is pinned to the panel's corner, 44 x 44, and a tap beside the map closes it. The check measures it at all three sizes in three areas. It also found that a notice lying over the map swallowed the tap: notices no longer take taps. |
| 3 Chip points on | Done | “Walk the Lamp Road” leads when nothing was accepted or followed, from Shibuya on. An accepted or followed quest still wins. |
| 4 Door in view | Done | A lit signpost stands two tiles in front of the arrival, with Hatsu, a tram conductor of our own, beside it. It is on screen in 2D and 3D. Nothing that was in Shibuya moved. |
| 5 Tactics first | Done | Round one shows “Later in this fight”. |
| 6 The ending | Done | Cause: about 90 foes paid half a level each. Fights in these areas now pay half XP (`xpShare`); XP elsewhere and the band (+8, bosses +10) are as they were. |
| | | *Replaced on 2026-12-24: every foe is now a series character, see `docs/CODEX_HANDOFF.md`.* |
| 7 Bodies | Done | Nine pictures of our own from `tools/build_area_foes.py`: six bosses, the Extra Scarecrow, the Straw Hand and the boar. Bosses are drawn about one and a half times larger, in the world and in battle. |
| 8 Balance | Done | `tools/area_balance.js` plays six parties, three of them awkward (fire fighter with healer, wall, all fire), at the listed level and at the real one. |
| 9 Road | Done | The order follows the levels, and short cuts open from the tarn to the wood, and from Shutterhouse to the ridge. They are gates you walk through. |
| 10 Rock and mill | Done | Ricebell, Thousandstep, Moth Hollow and the Saltstair have a ground and rock colour of their own in both views; rock has a ledge, cracks and growth on top; the mill has plaster and timber walls; lamps on snow and salt burn at half strength. |
| 11 Famous part | Done | Chip, map, area card and panel carry the scenario's own title, and the card says it is a story fight. No scene is staged and no famous character says a new line. |
| 12 Small faults | Done | See below. |

**Small faults.** Torn portraits: several cast records share one sheet, but its width was read from one record only. Seven sprites were cut from the wrong place, in old fights too. The black line in the 2D dawn was not the dawn: an eased camera can stop a hair beside half a pixel (12.499999999999986), and then two neighbour tiles round one pixel apart. The camera is now read in 64ths of a pixel. This follows from the numbers and from the line's place; I could not make it appear again in 48 tries, so the proof is a calculation, not a picture. What you carry leaves the ground, shows under the party with its steps, and comes back when it is lost. Mugen Train and Infinity Castle have Go. The place title no longer lies under the chip, and the chart's names are readable sideways.

**Numbers.**

| | Before | Now |
| --- | --- | --- |
| Longest leg, steps | 325 | 190 |
| Most ground walked again in one leg | 145 | 52 |
| Worst boss result, sensible party of three at the listed level | 10% (Teacher) | 80% (at the listed level: fire fighter with healer, the Second Breath; at the real level: wall, Teacher) |
| Last boss, rounds in each part, usual party that did everything | 1 and 1 | 5 and 9 in the walk below; its second part was then cut by an eighth, about 5 and 6 in the tool |
| Level at the end, everything won | 45 | 27 from level 6 |

**The whole road, played.** One party (fire fighter, ice mage, life healer) from level 6, real automatic battles, all 41 of our own fights in 1,626 steps, sunrise included, three losses, none to a boss. The level on arrival and the rounds each boss lasted: Second Breath 11, 9; Foreman 14, 4 and 4; Ichibei's Teacher 19, 4; Wick-Eater 21, 5; The Long Note 23, 6; the One Below the Stair 26, 5 and 9.

An earlier walk with the same party lost to Needlefoot eight times running, although the tool said 80%. The reason is a rule of the game that no tool here had: critical hits can leave a fighter weak to an element for good, and this one had become weak to water. The tool now also plays every fight with a fighter marked that way, and walks whole parties down the road (`node tools/area_balance.js road`). Needlefoot and the Teacher were made lighter after that. The test asks for 60% from the worst fresh party, 50% from the worst marked one, and at most 2.2 tries at any fight for a party that walks from level 6.

**Weak fights.** Each has a result now: Reeds, Walking; The Quiet One; Two Boars, One Bale; Under the Eaves; and What the Sump Kept leave something behind or are spoken of by somebody who lives there. A test refuses a fight without one.

**Pushed back.**

- *Aim for 60 steps of cleared ground at most, but not for short legs.* Three legs are 130 to 190 steps because the areas they cross are large and new to the player. Shorter would mean a teleport past them.
- *The band does not rise with the party.* The owner was told +8 and +10. With half XP it is not needed.
- *One fighter alone wins the hardest fights about half the time.* Left as it is: the panel says when a party is short.
- *Night, then sunrise* is as it was. The one addition: a battle fought after it is in morning light, like the area round it.

**The pattern.** Points 1, 2, 4, 5 and 7 of “What must change in the pattern” are tests now: battle place per area, door within five steps with somebody beside it, six parties at two levels, boss length, no falling levels, limits on legs and on walking back, two secrets of a kind at most. Point 3 is a tool and point 6 is data plus a browser check.

**Still weak.** No real phone was used. Difficulty is measured with automatic play, and foes' moves are drawn anew for each fight, so a bad draw can still beat a party that wins most of the time. The wall of a battle place is cut away where the camera backs into it, and at some angles its edge can be seen.

## Light's review, round 2 (Demon Slayer, batch 1)

**94 out of 100. Not passed, by one point and for one reason:** the balance tool measures fighters who are fully trained in their class, and a player's fighters often are not. Fix the two items under “Required” and this passes; nothing else has to change. No automatic fail.

| Line | Score | Round 1 | Why |
| --- | --- | --- | --- |
| Honest size | 12 / 12 | 10 | 54 fights and 28 board-only scenarios, counted by the rule and shown as such. |
| Variety of place | 13 / 14 | 11 | The areas now differ in 3D as well, and so do their battles. |
| Fights | 12 / 14 | 7 | Bosses last 4 to 8 rounds in the middle case and differ in play. One point for the Teacher (below), one because 10 of the usual party's 53 battle rounds end in one round. |
| Pacing | 11 / 12 | 9 | Levels and road agree to the end. One stretch, mill to Shutterhouse, was 176 steps without a fight, 52 of them walked before. |
| No filler | 9 / 10 | 8 | Every fight now leaves, opens or changes something, or is spoken of. |
| World feel | 9 / 10 | 6 | Battles stand in the area, in its hour. Small foes still share older pictures. |
| Secrets and shortcuts | 8 / 8 | 7 | All eleven solved at 375x667 and paid. Both new shortcuts open. |
| Boards and saves | 8 / 8 | 8 | Rest, reload, loss, old save, and post and board sharing one mission all held. |
| Finding your way | 6 / 6 | 2 | The door is three steps from arrival and in view at all three sizes. |
| Looks and speed | 6 / 6 | 4 | 2D 16 to 19 ms a frame; 3D areas open in 1.1 to 1.4 s. Own boss pictures. |

### The road, walked with real automatic battles

Party level at the start of the fight, then rounds. My script healed the party by hand after a faint or a loss and never used a rest spot.

| Boss | Usual party (fire fighter, ice mage, life healer), from level 6, own fights only, 390x844 2D | Wall party (two tanks, healer), from level 8, with bout posts, 3D |
| --- | --- | --- |
| Extra Scarecrow | 8 / 4 | 13 / 8 |
| Elder Tarnback | 9 / 6 | 15 / 23 |
| Needlefoot | 10 / 8 | 18 / 5 |
| Second Breath | 11 / 8 | 21 / 8 |
| Foreman | 13 / 4 + 5 | 23 / 5 + 7 |
| Lady of the Ninth Shutter | 17 / 6 | 30 / 4 |
| Ichibei's Teacher | 19 / 8 | 33 / 8 |
| Wick-Eater | 21 / 8 | 37 / 3 |
| Long Note | 23 / 7 | 39 / 4 |
| One Below | 26 / 5 + 13 | 41 / 3 + 7 |

- Usual party: 1,658 steps, level 27 at the end, two losses (Reeds, Walking; What the Sump Kept), none to a boss.
- Wall party: walked at 844x390 as far as Moth Hollow and at 375x667 from there to sunrise. The posts pay full mission XP, which is why it is so far ahead; bosses stayed fights. It lost Muichiro's Mist, part 3, six times. That is an older board scenario and optional, so I went on without it.
- The last boss's 13 rounds were a long draw. Over 200 fights at that level its second part takes 5 rounds in the middle case, and nine in ten take 9 or fewer. The final cut is right.
- Needlefoot is beatable and still a fight: about 90% for the usual party when rested, about half when it arrives at 60% health.

### The twelve old fixes

| Fix | Result |
| --- | --- |
| 1 Battles where they stand | Confirmed in all 11 areas, 3D and 2D |
| 2 Closing the map | Confirmed at three sizes: a 44x44 button inside the screen, and a tap beside the map |
| 3 Goal chip | Confirmed in Shibuya and all 11 areas |
| 4 Entrance | Confirmed |
| 5 Later tactics shown | Confirmed for the Foreman and the One Below |
| 6 Ending | Confirmed |
| 7 Boss pictures | Confirmed |
| 8 Balance for awkward parties | **Partly.** True for trained fighters only, see below |
| 9 Road order and legs | Confirmed |
| 10 Rock, mill, snow | Confirmed. The ridge is banded and coloured at each of its five fights |
| 11 Post names | Confirmed |
| 12 Small faults | Confirmed: held-item sign, portraits, dawn line, honest list entries |

### Required, in order

1. **`tools/area_balance.js` must give fighters the class tier a player really has.** The game calls `E.makeUnit(c, 'party', { tier: E.classTier(c), … })`. The tool calls `E.makeUnit(c, 'party')`, which falls back to the tier that fits the level. A fighter who never visited the Specialist is tier 1, training costs gems (40, 80, 150, 250 …), and the road's own fights pay none: both my parties ended with 0 gems. Measure untrained and half trained as well as trained. *My figures, 60 battles per pair:* trained, nothing below 80%; half trained, two results below 60%, both the wall party against the Teacher; untrained, 3 of 492 below 60% and 16 below 80%.
2. **Ichibei's Teacher is too hard for that wall party, and stands on the road everybody must take.** 22% to 35% untrained, 48% to 58% half trained. In the real game, untrained at level 18, it won 5 of 20. *Steps:* new save, TANK EARTH, HEALER LIFE and TANK WATER at level 18, class tier 1, full health, auto battle. *Passes when* every party wins at least 60% half trained at both levels, with the usual party still taking 4 or more rounds. Then look again at the One Below (55% to 62%) and the Wick-Eater (60% to 65%), the next hardest untrained.

### Judgements asked for

- **Legs of 132 to 190 steps: accepted.** They cross new ground and are about half a minute of walking. Only mill to Shutterhouse feels long, and visited areas can be reached with “Go”.
- **Half XP: accepted.** The usual party gained about two levels an area. Real payouts before and after are equal for a stage (52), a boss stage (1,396) and a mission (632); the Elder Tarnback went from 316 to 158.
- **The nine foe pictures: original.** They are built from the place (kiln, ledger, horn, wicks, salt), readable at phone size, and I know of no series character or creature they resemble. The new text is original too.
- **Game-wide changes: no harm found.** Four older fights in 3D, three in flat 2D, two Souls areas, the world map and Mugen Train look the same as the commit before. Seven older portraits were torn or blank and are now whole. Notices let taps through.
- **Changed tests: fair.** The Omasa change is limited to Demon Slayer and still checks that the quest is listed and can be chosen. The fingerprint skips only people who belong to an area door. The area tests are much stricter than before.
- **Battle walls:** no cut edge drew the eye in the views I saw.

### Optional

- Something small to meet between the mill and Shutterhouse.
- Fewer one-round fights in the first third of the road.
- A word at a boss's panel when the party is hurt: at 60% health the Wick-Eater falls from about 91% to 73%.
- Notices can cover the map's legend for a moment.

### The pattern for the next worlds

**Owner's rule, later than the text below and above it: every fight, bosses included, uses that universe's own cards, by name, with no exceptions.** Tables above that name foes of our own are history; the data files are the truth.

Keep: battle places by area and hour; bosses with the card's own sprite, drawn larger; a door within five steps with somebody beside it; the goal chip on the road; levels measured from the real walk; six parties; a result for every fight; one secret an area. Add: **measure trained, half trained and untrained**, and run any boss under 70% in the real game before calling it done.

### Not checked

A real phone; sound; the full browser set; first-person view; a one- or two-fighter party in play; bout posts at Lanternfold and Ricebell outside the wall walk. Of the nine others, seven were won and two honestly lost without marking anything done. Difficulty is automatic play, so a person who blocks will do better.

![Battles](expansion/light-r2-battles.jpg)
![The ridge in 3D](expansion/light-r2-ridge-3d.jpg)
![Older portraits, before and after](expansion/light-r2-portraits-before-after.jpg)

## Goku's answer, round 3 (Demon Slayer, batch 1)

Both required items are done. Light's round 2 figures were right: the corrected tool gives the same picture for the old fights.

### 1. The tools use the real class tier

- `tools/area_balance.js` gives each fighter a class tier and passes `E.classTier(c)` to `makeUnit()`, as the game does. The table shows every fight at the listed and the real level for untrained (tier 1), half trained (half of the tiers the level allows, rounded up) and trained parties. `road` plays all three as well.
- `tools/test_world_areas.js` checks all three. Trained keeps every earlier limit. Half trained must reach 60%, untrained 55%. Trained and half trained also need 50% when weak to their foes, but duels are only held to that when trained, because the player can send somebody else.
- `tools/world_quest_balance.js` had the same flaw. It is corrected, and no quest fight was changed. See below.

### 2. Ichibei's Teacher

**Why it was a wall.** The Teacher is a Swordsman, whose Resolve gives guaranteed critical hits, and Stagger turned each of them into a lost turn. A fast party won before that. Two tanks and a healer spent the fight unable to act.

**What changed.** Stagger became Intimidation: the party's attack and defence are halved for three turns, then the fight is even. The panel says so, because it reads the tactic from the same data. Health went from 0.73 to 0.68. Fast parties now need more rounds than before (all fire 3 to 6), slow ones no longer lose their turns.

So that two fights in a row don't open the same way, the Lady of the Ninth Shutter, a duel, took Stagger in exchange. Her duel is won 99% or more by every party.

The other changes are health only: Wick-Eater 0.75 to 0.68, the One Below 1.4 and 0.6 to 1.25 and 0.55, Ichibei 1 to 0.9.

Wins of the wall party (TANK EARTH, HEALER LIFE, TANK WATER), 200 battles each, at the listed / real level:

| Fight | | Untrained | Half trained | Trained |
|---|---|---|---|---|
| Ichibei's Teacher, 16 / 20 | before | 37 / 29% | 50 / 67% | 82 / 86% |
| | after | **81 / 82%** | **87 / 93%** | 99 / 99% |
| The One Below, 24 / 28 | before | 57 / 48% | 90 / 91% | 100 / 98% |
| | after | **69 / 70%** | 89 / 95% | 100 / 100% |
| Wick-Eater, 18 / 23 | before | 64 / 66% | 88 / 83% | 93 / 94% |
| | after | **73 / 69%** | 89 / 87% | 99 / 99% |

All 492 results (41 fights, six parties, two levels):

| | Untrained | Half trained | Trained |
|---|---|---|---|
| Under 60%, before / after | 4 / **0** | 1 / **0** | 0 / 0 |
| Under 80%, before / after | 15 / **8** | 3 / **1** | 0 / 0 |
| Lowest, before | 29%, Teacher | 50%, Teacher | 82%, Teacher |
| Lowest, after | 69%, the One Below and Wick-Eater | 79%, the Second Breath (fire fighter with healer) | 86%, the Second Breath |

The usual party (fire fighter, ice mage, life healer) takes 6 rounds with the Teacher at every level and training, and wins 84 to 97%.

**In the real game**, level 18, class tier 1, full health, automatic battle, started from the fight's own panel: the wall party won **18 of 24** (it was 5 of 20), in 7 to 16 rounds. The usual party won **11 of 12**, in 5 to 12 rounds.

### World quests that are already live

Only measured. The owner decides whether to change them. At level 6, where the portal opens, untrained parties of three win 92% or more of every quest fight, so a new player sees what the study says. Later the gap grows, because the foes keep up with the party's level and an untrained fighter does not. Three fighters, 300 battles, untrained / half trained / trained:

| Fight | Level 6 | Level 15 | Level 40 |
|---|---|---|---|
| The Night Porter, without listening first | 94 / 94 / 93% | 72 / 74 / 92% | **20 / 49 / 85%** |
| The Night Porter, after listening | 100 / 100 / 100% | 96 / 98 / 99% | 77 / 95 / 100% |
| The Rehearsed Horror | 99 / 99 / 99% | 91 / 94 / 99% | **51 / 80 / 94%** |
| The crew bout in Tempest (optional) | 92 / 92 / 95% | 81 / 86 / 87% | 65 / 73 / 91% |
| Mean of all quest fights | 99 / 99 / 99% | 97 / 98 / 99% | 89 / 96 / 99% |

`tools/test_world_quests.js` keeps its old limits for trained parties, now also asks 85% of untrained ones at level 6, and prints the lowest untrained results at level 15.

### Optional items

- **Done:** the panel before a boss or a fight with tactics says so when the party is under 70% health.
- **Not done:** something to meet between the mill and Shutterhouse, fewer one-round fights early on, and notices over the map's legend.

### Still weak

- An untrained wall party that walks the whole road collects lasting weaknesses, and then needs 2.5 tries at the Teacher on average. Half trained it needs 1.5.
- Alone, an untrained fighter wins the Wick-Eater 40% of the time and the One Below 45%.
- The fastest party (assassin, electric mage, fighter) still beats the Teacher in 3 rounds.
- `tools/simulate.js` and the mission measurements still assume trained fighters.
- `tools/test_move_tree_browser.cjs` fails about every other run, also on the commit before this round. Not caused here, not fixed.

## Light's review, round 3 (Demon Slayer, batch 1)

**95 out of 100. Passed.** Nothing is still required, and no automatic fail. One line moves:

| Line | Round 2 | Round 3 | Why |
| --- | --- | --- | --- |
| Fights | 12 / 14 | 13 / 14 | The point taken for Ichibei's Teacher comes back: both required items are met. The other stays lost, because the one-round fights early on are unchanged. |

All other lines stand. The health hint is useful but earns nothing: “Finding your way” was already full, and the gaps behind the other lost points were not touched.

### Checked with my own battle runner, not the tool

It makes each fighter as `js/game.js` does, with the tier from `E.classTier()`. In the real game the fighters I looked at were tier 1 as well. All 41 fights, six parties, listed and real level, 60 battles each:

| Training | Results | Under 60% | Under 80% | Lowest |
| --- | --- | --- | --- | --- |
| Untrained | 492 | 0 | 12 | 60%, wall, One Below at 24 |
| Half trained | 492 | 0 | 2 | 75%, wall, Ichibei at 14 |
| Trained | 492 | 0 | 0 | 85%, usual, Needlefoot at 10 |

Goku counted 8, 1 and 0 under 80% with more battles each. The picture is the same.

### Ichibei's Teacher in the real game

Level 18, class tier 1, full health, automatic battle, a new page for each fight. The wall party won **21 of 24** in 9 to 15 rounds (5 of 20 before). The usual party won **11 of 12** in 4 to 11 rounds.

### The five changed fights

At the real level, half trained, 200 battles: wins, then the middle number of rounds.

| Fight | Usual, before | Usual, after | Wall, before | Wall, after |
| --- | --- | --- | --- | --- |
| Lady of the Ninth Shutter, 19 | 100%, 5 | 100%, 4 | 100%, 6 | 100%, 6 |
| Ichibei, 20 | 81%, 5 | 93%, 5 | 84%, 9 | 87%, 8 |
| Teacher, 20 | 95%, 5 | 93%, 6 | 56%, 12 | 91%, 10 |
| Wick-Eater, 23 | 93%, 5 | 95%, 5 | 84%, 9 | 85%, 8 |
| One Below, 28 | 91%, 4 + 5 | 93%, 3 + 4 | 90%, 7 + 8 | 90%, 6 + 8 |

- None became dull. The One Below is now at the short end for the usual party: **do not cut it again.** The quickest party still beats the Teacher in 3 rounds.
- Tactics match the panel. Intimidation came in 100 of 100 Teacher fights and halves attack and defence. Stagger needs a critical hit, as the panel says, so it shows in only 23% to 47% of the Lady's fights.

### Parties worn by the road

- Walking from level 6, 30 times: the untrained wall party needs **2.9 tries** at the Teacher on average, half trained 1.3. Every other fight takes 1.6 or fewer for the three parties I walked.
- The fighters saved from my round 2 walk are an extreme case, with up to five weaknesses on one tank. Untrained, that wall party wins 37% at the Teacher (10% before) and 23% at the One Below (16% before). Half trained: 54% and 71%.
- So no new wall, and every changed fight is easier for worn parties than it was. This is the weakest spot left. Losing costs a little gold, and rest, training or another fighter all help.

### Hint and tests

- The hint shows at 50% and 30% health and not at 70% or 100%, nor before a fight without tactics. At 390x844, 375x667 and 844x390 the text and the button are both inside the screen.
- The limits were not loosened. Every old limit is still applied to trained parties, and half trained and untrained limits are new. Leaving duels out of the new worn-party check is fair: the player chooses who fights. Both Node tests pass.

### Live world quests (for the owner, not in this score)

My own run, 300 battles, three fighters. Untrained / half trained / trained:

| Fight | Level 6 | Level 15 | Level 40 |
| --- | --- | --- | --- |
| The Night Porter, without listening | 94 / 94 / 95% | 68 / 77 / 91% | **19 / 49 / 83%** |
| The Night Porter, after listening | 100 / 100 / 100% | 96 / 99 / 100% | 77 / 93 / 100% |
| The Rehearsed Horror | 100 / 100 / 99% | 93 / 95 / 99% | **53 / 80 / 93%** |

Goku's figures are confirmed.

### Not checked

The whole road again in play, the other four changed fights in the browser as real battles, one or two fighters, a real phone, and the full browser set, which the coordinator was running.

## Goku's push back and what was built (One Piece, batch 1)

Built on the shared system from Demon Slayer. Luffy's One Piece draft in section 7 was written before the three reviews; where it disagrees with this section, this section is what the code does. Counted by `node tools/test_world_areas.js`: **16 areas (12 new), 60 fights (52 new, 14 of them at bout posts, 81 battle rounds), 29 scenarios on the Mission Board only.**

The idea: Dilly Wren carries the letters nobody else would, on a mail boat called the Tuesday. A firm called the Final Notice buys other people's debts and collects them. The last letter is addressed to whatever has kept all the undelivered ones.

| Plan | Verdict | What the code does, and why |
| --- | --- | --- |
| 60 new fights (68 with the old 8) | **Cut to 52** | 38 of our own and 14 bout posts. Demon Slayer passed with the same number. Most islands have three or four fights of their own with different jobs (a pack, a guard, a one-on-one, a boss); more would have repeated one of them. The chart gives the trip between two fights something of its own instead. |
| Harbor, atoll, jungle, wrecks, court, lighthouse and so on, each with an exit menu | **Reworked** | Every island needs a shape you can name on the chart and one reason to land: a horseshoe harbour, seven sandbanks, a hill of dandelion clocks, a crater, ribs of old hulls, a market of lashed ships, five ledges, a drifting ice ring, a cave that repeats you, a ship's hold, a salt spiral, a painter's islet. |
| Parasol Jungle, Salt Court, Thunderhead Light, Drumfish, Ironclad Flotilla | **Dropped** | Too near to places, peoples or fleets in the series. Nothing here is an iron fleet, a sky, desert or fish kingdom, a drum island or a sea king. |
| Exits as signs on the shore | **No** | The only way off an island is its boat, which opens the sea chart. |
| Chart as a plain list of stops | **Made a place** | Islands appear in their own outline once you have stood on them. The rest is fog. There is something afloat on every lane the first time. Wandering Nell moves after every three wins. The White Square is found by crossing two bearings that people give you and tapping where the lines meet. |
| A way in from the Merry | **Moved** | From Loguetown's own quay, two steps from arrival, with Dilly beside it and the goal chip on it. |
| Board scenarios placed where their story happens | **No** | Each stands at a plain bout post (two crossed oars). The area round it never mentions it. Pennywharf, the first island, has two, so what a fan comes for is there within a minute. |
| One dock an island | **Two where it saves a walk** | Six islands have a second dock or a jump down, so no leg is over 144 steps and at most 14 are walked twice. |
| Four secrets of the lamp-lighting kind | **Six kinds, two of each at most** | Count, carry, run, order, find and loop, plus the chart's own. |
| Levels 5 to 28, set for a party that fights everything | **Lowered from the fifth island on** | A real voyage that only followed the chip was short of levels by the middle and lost there again and again. The road now has 20 stops in place of 17, and islands from Ribhollow on are one or two levels lower (last boss 20). |
| Morning when the last boss falls | **Its own ending** | A world can now set the ending's line, light and places. |

Names were checked against the series' wiki by search. One hit was close enough to change (Edda to Hettie). Four foe pictures were redrawn because their hair read as hats, and the gull lost its cap, because the series has a famous gull with one.

### Changes to the shared system

Each is optional. A world that does not set it, like Demon Slayer, behaves as before.

1. `js/world_areas.js`: exits and doors by boat, a landing when you come from further than the next island, per-world legend, lights, trees, flowers, post, jump and area music, `ending`, `openSea`, and a hidden area stays unnamed in the list until it is found.
2. `js/world_quests.js`: a boat counts as an exit for the goal chip.
3. `js/area_props.js`: `add()` and `tools`, so a second file can bring props.
4. `js/battle_places.js`: `tools` for a second file of walls. A place counts as daylight when its hour is not dark, not only when the hour is called `dawn`.
5. `js/world.js`, `js/explore.js`, `js/world3d.js`: the limewash wall, canvas roof, rope gallery and pennants.
6. `js/explore.js`: an hour may lift the colours (`clear`), and the sea runs on past an island's map.
7. `js/game.js`: the chart, what is told after a voyage, and the area list without its circle chart for a world that has a sea.
8. Tools: `draw_areas.js`, `area_balance.js`, `build_area_foes.py`, `portal_tiles.js`, and `test_world_areas.js`, whose sections on the chip, the road, the way in and the ending now run for every world.

## Naruto implementation update

[The Five Bells](SHINOBI.md) supersedes the batch 2 outline. Shinobi Lands plus 14 new maps gives 15 areas and 60 placements, including all 44 board IDs. Twelve rank objectives open the five routes and four return shortcuts. Echo Vault is the thirteenth, optional operation. Five A/S red sheets revise the ordinary signals. For subsequent worlds, audit the source board flags and existing portal ID first. Keep Souls largest and design a different traversal or exploration rule.

[Independent review and screenshots](SHINOBI_QA.md) record the initial failed build, fixes and 95/100 re-review. Test local renderer changes again when extending the shared battle places.
