# Turn-based pixel RPG study: world, quests and towns

Shared memory file for the A→B→C loop. **Naruto** (A) wrote the research, the game review and the proposals. **Sasuke** (B) pushes back in section 7, then builds. **Sakura** (C) scores in section 8 and needs 95/100.

Written 2026-12-22 against `main` at `2603e55`. Line numbers refer to that commit.

**Out of bounds (owner's rule):** the FAB menu system (the world thumb cluster `.xcluster`, the hub dock and the battle dock's fab) and the battle system, rules and UI.

**Originality:** the games below supply general design lessons only. Every name, line, quest and piece of art we add must be our own.

## 1. The short version

- The game has a big world, good prose and 24 linked Willowmere quests. It is weak after Willowmere.
- The other five main towns share one identical floor plan, and each offers one scouting quest (Neon Harbor adds one more).
- Nobody in a town ever notices what you did. Beating a region boss changes no one's dialogue.
- The main quest is a list of fight names. A new player who opens the map can't tell where the next one is.
- **Build now:** follow a quest, towns that react, a different layout per town, a story in each town, story beats, and waystones with readable signs. The theme is *every town has a face, a problem and a road to it*.

## 2. Games studied (18)

How each source was used:

- **[P]** I opened this page and read it through a fetch tool that summarises.
- **[S]** I only saw a search-engine summary of this page. Several of these sites returned 403 when opened. Treat these facts as weaker.
- **[G]** General knowledge, not checked in this session.

### The owner's four

| Game | World, quests, towns | Lesson for us | Source |
|---|---|---|---|
| **Octopath Traveler II** | Towns and their people change between day and night, and each traveler has different ways to deal with townsfolk by time of day [P]. Side stories are short: use an action, bring an item or beat a foe [S]. Fast travel goes to towns already visited [S] | A town gains value when its people have more than one state. Let players return to places they have been | [Steam](https://store.steampowered.com/app/1971650/OCTOPATH_TRAVELER_II/) [P], [Destructoid](https://www.destructoid.com/differences-between-octopath-traveler-and-2-guide/) [S], [Siliconera](https://www.siliconera.com/how-to-fast-travel-in-octopath-traveler-2/) [S] |
| **Chrono Trigger** | A linear first half opens into free roaming. Optional parts are modular character arcs, and foes stay off the world map [P]. An early trial recalls how you behaved at the fair [S] | Small actions should be remembered. Start guided, then open up | [Steam](https://store.steampowered.com/app/613830/CHRONO_TRIGGER/) [P], [Game Developer](https://gamedeveloper.com/design/-i-chrono-trigger-i-s-design-secrets) [P], [Giant Bomb forum](https://www.giantbomb.com/chrono-trigger/3030-9249/forums/chrono-triggers-clockwork-precision-1495369/) [S] |
| **Final Fantasy Resonance** (released 2026-10-22) | A reviewer praised the world map, the hidden areas and towns as hubs for quests, gear and lore, and found many dungeons "painfully short" [P]. Each chapter centres on one town [S] | One region, one hub town, one local problem | [Steam](https://store.steampowered.com/app/3259780/FINAL_FANTASY_RESONANCE/) [P], [Windows Central](https://www.windowscentral.com/gaming/final-fantasy-resonance-review) [P] |
| **Fire Emblem: Fortune's Weave** (released 2026-09-17) | A capital city is the base between matches, with recruits, temples, training and inns, plus a world map with quests and dungeons [P]. A review praised the lively crowd and disliked slow map travel, asking for auto-travel and pinned items [P] | A busy hub is worth the effort. Slow travel and untracked goals cost goodwill | [Nintendo](https://www.nintendo.com/us/store/products/fire-emblem-fortunes-weave-switch-2/) [P], [Nintendo Life](https://www.nintendolife.com/reviews/nintendo-switch-2/fire-emblem-fortunes-weave) [P, first part of page] |

### Fourteen more

| Game | World, quests, towns | Lesson for us | Source |
|---|---|---|---|
| **Trails in the Sky** | A review calls it a "living, breathing world" where NPC dialogue "shifts based on the story's events" [P] | The cheapest way to make a town feel alive is new lines after events | [Nintendo Life](https://www.nintendolife.com/reviews/nintendo-switch-2/trails-in-the-sky-1st-chapter-nintendo-switch-2-edition) [P] |
| **Dragon Quest XI** | Shopkeepers react to current events, and small errands carry family stories [P] | Give an errand a person with something at stake | [Kotaku](https://kotaku.com/dragon-quest-xi-has-some-of-the-best-npc-stories-ever-1832445016) [P] |
| **Dragon Quest VII Reimagined** | Almost 20 islands, each its own story of helping people. The remake cut backtracking [P] | Self-contained town stories can carry an RPG. Trim the walking | [RPGFan](https://www.rpgfan.com/review/dragon-quest-vii-reimagined/) [P] |
| **Final Fantasy VI** | The second half is mostly optional and in any order, built on finding party members again [S] | Tie side quests to recruits | [TV Tropes](https://tvtropes.org/pmwiki/review_comments.php?id=19760) [S] |
| **Sea of Stars** | The settlement of Mirth is populated and expanded with plans found around the world [S] | Exploration can feed one place that visibly grows | [TechRaptor](https://techraptor.net/gaming/guides/sea-of-stars-mirth-guide-how-to-make-every-building) [S] |
| **Chained Echoes** | A board of area goals. Adjacent finished tiles chain into bigger rewards [P] | Show what is left in a region and reward finishing it | [TheGamer](https://www.thegamer.com/chained-echoes-reward-board-guide/) [P] |
| **Suikoden II** | The headquarters gains shops and services as recruits join [S] | Recruits should change a place, not only a list | [Game8](https://game8.co/games/Suikoden-2/archives/497281) [S] |
| **Eiyuden Chronicle** | A review rates base building among its best features and finds the pacing uneven [P] | As above. Keep the rules simple | [RPGFan](https://www.rpgfan.com/review/eiyuden-chronicle-hundred-heroes) [P] |
| **Bravely Default** | A ruined village is rebuilt on real-time timers and unlocks items and moves [S] | Restoring a place is a strong reward. Skip the timers | [Gamer Guides](https://www.gamerguides.com/bravely-default/guide/norende-reconstruction/information/rebuilding-the-village) [S] |
| **EarthBound** | Each town is built to feel distinct, and one-line NPCs reveal the town's humour [S] | A town needs one strong idea and people who share its voice | [Prima guide](https://primagames.com/eguides/playing-with-super-power-nintendo-snes-classics-eguide/earthbound/places-of-interest) [S], [BFI](https://www.bfi.org.uk/features/earthbound-30th-anniversary) [S] |
| **Golden Sun** | Powers used in the field solve puzzles, and players return to earlier places with new ones [P]. Reading minds gives most NPCs a second line [S] | Reuse tools as keys. Give NPCs a second layer | [Wikipedia](https://en.wikipedia.org/wiki/Golden_Sun_(video_game)) [P], [GDC essay](https://media.gdcvault.com/gdc2010/GNR/Taylor%20Kerr_2010.pdf) [S] |
| **Pokémon HeartGold/SoulSilver** | Trainers phone for rematches, and some events happen on set days. The number of calls drew complaints [S] | Small reasons to come back work. Nagging does not | [Bulbapedia](https://bulbapedia.bulbagarden.net/wiki/HeartGold) [S], [RPGFan](https://www.rpgfan.com/review/pokemon-heartgold-soulsilver) [S] |
| **Radiant Historia** | Choices can lead down a failed timeline without punishing the player, and seen scenes can be skipped [S] | Let players skip what they have read. Make choices safe to try | [RPGamer](https://rpgamer.com/review/radiant-historia-perfect-chronology-review/) [S] |
| **Eastward** (action RPG, studied for its towns) | Strong sense of place, with a warning about "glacial pacing" and long unskippable scenes [P] | Dress places well and keep scenes to a few lines | [Nintendo Life](https://www.nintendolife.com/reviews/switch-eshop/eastward) [P] |

## 3. Review of the current game

I played it at 390×844 in Chromium: title, Willowmere in 3D and 2D, the other five towns, Copperwell, an inn, a house, the overworld in 2D and 3D, both map scales, the place panel, a Guard Holt quest offer and the Quests page. I jumped between places with a test hook, so I did not walk whole routes or test on a real iPhone.

### What already works (don't rebuild it)

- **Prose.** NPC lines, clues and field notes are specific and grounded (`js/world.js:51`, `js/willowmere_quests.js`).
- **Quest graph.** 24 linked quests with prerequisites, clues, fights, caches, hidden shops and a recruit. Briefings, reminders and thanks are data (`js/willowmere_quests.js`).
- **Quest log.** Ready quests come first, with status and field notes (`js/game.js:3128`).
- **Place panel.** Tapping the location plate lists shops, people and the nearest town with a compass direction (`js/explore.js:413`).
- **Dialogue.** Portraits, replies with reward details, camera cuts and beeps (`js/explore.js:1182`).
- **Biome mood.** The six palettes, lights and weather look distinct in screenshots.
- **Five villages** with a landmark, named residents and their own house lines (`js/world.js:1346-1398`).
- **Scenario scenes and regional services** already give portal universes arrival lines, shops and commissions (`js/scenario_quests.js`, `js/region_services.js`).

### Weaknesses, most important first

| # | What the player meets | Evidence |
|---|---|---|
| W1 | **Five towns are the same town.** Building type, name, position and size are identical in Sunscar, Rimehold, Gloamhaven and Starfall Sanctum. Neon Harbor only adds a club. Willowmere's shop is moved | One `BUILDINGS` table (`js/world.js:1249`) and one street plan (`js/world.js:1272`). Measured: 0 tiles differ between those four, 1 in Neon Harbor, 19 in Willowmere |
| W2 | **Towns never react.** A townsperson repeats the same two lines for the whole game | `this.say(n.name, n.lines.slice())` (`js/explore.js:1165`). With the Outskirts boss beaten, Farmer Bram still warns about Gorran, and Guard Holt still keeps his tally |
| W3 | **Quests stop after Willowmere.** 21 of the 24 chain quests start there. The other five towns have one Gatekeeper scouting quest each, and Neon Harbor has Vela's follow-up | Givers in `js/willowmere_quests.js`; site placement is limited to region 0 (`js/world.js:1059`) |
| W4 | **The next goal is hard to find.** Markers appear only within 13 tiles, and no quest can be followed. The first story fight is 18 steps from the gate, the second 28 and the boss 100. On the World map the marker is covered by place badges. The map key leaves out ◆ next fight and ♛ boss | `js/explore.js:996`, key built at `js/explore.js:971`, screenshots |
| W5 | **The main story has no story.** A region is five fight names. Winning the boss gives one result note, and the last region says "You have conquered the multiverse!" | `D.REGIONS` (`js/data.js:731`), `js/game.js:3133`, notes in `endBattle()` (`js/game.js:5892`) |
| W6 | **Some guidance is wrong.** The victory note says a pass "is open" and the guide says sealed passes open after a boss, but every region is open from the start | `regionUnlocked()` returns `true` (`js/game.js:617`), guide text in `js/data.js:682`. The guide also says Willowmere has 20 quests; the data has 21 |
| W7 | **No way back but walking.** Willowmere to the other main towns is 69 to 259 steps each way, with random fights | Measured with a path search from the gate; there is no fast travel in `js/` (the Universe Portal only serves other universes and Willowmere) |
| W8 | **Every town house is the same two rooms.** "Resident" says the same lines in all six towns | `HOUSE_LINES` (`js/world.js:1495`), used at `js/world.js:1567` |
| W9 | **Town props ignore you.** Pressing A at a signpost, mailbox, stall or fountain does nothing | `interact()` needs an `act`, water, a building or a site (`js/explore.js:1141`); town props have none (`js/world.js:1297`) |
| W10 | **Recruits arrive as a line in the results.** They have no scene, no lines in the world and no quest. Tessa is the exception | `grantRecruit()` (`js/game.js:5618`), `RECRUITS` (`js/data.js:643`) |

Two smaller things to check:

- **3D view at Willowmere's gate.** Arriving at (257, 320) with the 3D camera, a dark graveyard tree filled most of the screen and hid the player. It happened in both runs. 2D is the default outdoors, so this affects only players who chose 3D.
- **Unseeded loot.** `interactObject()` uses `Math.random()` for chest and forage loot (from `js/game.js:3343`), against CLAUDE.md rule 6. New code should use the engine's RNG. Fixing old rolls is a separate change.

## 4. Proposals, ranked

Effort: S is up to about 150 lines, M about 150 to 400, L more than that, counting content.

### P1. Follow a quest (S/M, low risk)
- **Problem:** W4.
- **Design:** one followed goal, the main story by default. A paper chip under the party card shows its icon, name, distance and direction, such as "◆ Road Ambush · 18 NW". Tapping it opens the map at Region scale. The Quests page gets a "Follow" button in each open quest. The followed marker draws above the map badges, and the key gains ◆ and ♛. Indoors and in towns, the chip points to the exit or to the giver when the quest is ready.
- **From:** Fortune's Weave (players asked for pins), Chained Echoes.
- **Files:** new pure `js/journal.js` (`goals(state, world)`, `followed(state, world)`), `questMarkers` and `questsTab` in `js/game.js`, `updateHud` and `drawMinimap` in `js/explore.js`, `css/style.css`.
- **Risk:** crowding on iPhone SE. The chip must stay clear of the minimap, the dialogue box and the thumb cluster.
- **Accept when:**
  - A new save shows Road Ambush with a distance that falls as you walk toward it.
  - Following another quest changes the chip, survives a reload, and falls back to the main story when that quest is done.
  - The chip overlaps nothing at 390×844 and 375×667.

### P2. Towns that react (S/M, low risk)
- **Problem:** W2, W8.
- **Design:** a table of `{ npc, when, lines }` rows. The most specific matching row wins, and the current lines are the fallback. `when` is plain data: `{ cleared: 'outskirts' }`, `{ quest: 'road-watch' }`, `{ finished: true }`. Cover every named townsperson after their own region's boss, plus at least two Willowmere quest reactions. Give each town house a named resident with their own lines.
- **From:** Trails in the Sky, Dragon Quest XI, EarthBound.
- **Files:** new pure `js/town_life.js` (table and `linesFor(npcId, state)`), a `linesFor` option used at `js/explore.js:1165`, `questNpc` in `js/game.js:2989` (it reads `npc.lines` directly), `HOUSE_LINES` in `js/world.js`.
- **Risk:** battle tips in second lines get lost. Keep a tip where it still helps.
- **Accept when:**
  - A Node test shows all 30 named townspeople have a different line after their region's boss.
  - Every `when` names a real region or quest, and every `npc` id exists.
  - No two towns share a house resident or house line.

### P3. Six towns, six shapes (M/L, medium risk)
- **Problem:** W1.
- **Design:** move building positions, streets and props into a `TOWN_LAYOUTS` table with one entry per town. Willowmere stays as it is, because it holds the portal, the quest sites and the tutorial. Suggested shapes, each with one landmark by the centre built from existing atlas art:
  - **Sunscar:** a market ring around a shaded well court.
  - **Rimehold:** a tight cluster around one big hearth, with a frozen pond at its edge.
  - **Neon Harbor:** a quay with water along one side and the club facing it.
  - **Gloamhaven:** a crooked lane climbing past a small graveyard to a bell.
  - **Starfall Sanctum:** a symmetrical avenue rising to an observatory court.
- **From:** EarthBound, Eastward, Final Fantasy Resonance.
- **Files:** `town(ri)` and `BUILDINGS` in `js/world.js:1249-1343`; both renderers already read map data.
- **Risk:** old saves may load inside a wall, and Vela's quest marks sit at fixed Neon Harbor tiles (20,13) and (26,10). Add a pure `AVWorld.safeSpot(map, x, y)` for loads.
- **Accept when:**
  - A Node test shows no two towns share more than two building positions.
  - Every door, NPC, quest site and exit is reachable from the spawn in all six towns.
  - A save at any old walkable town tile loads on a walkable tile.
  - Screenshots of the six towns can be told apart with the names covered.

### P4. A story in every town (M, medium risk)
- **Problem:** W3.
- **Design:** two linked quests in each of the five other towns (10 in all), in the existing quest format with offer, reminder and thanks. Each grows from a line someone there already says, and ends with a fact the town then talks about through P2. Starting points, all original:
  - **Sunscar:** travelers count nine wells on a road that has eight.
  - **Rimehold:** a lamp moves on the lake ice each night, and Old Brynja keeps setting out one bowl too many.
  - **Neon Harbor:** the blue crane works a shift nobody is on.
  - **Gloamhaven:** Ashling is right about the bell. Someone below is ringing it.
  - **Starfall Sanctum:** Sage Orin's two clocks disagree by the same hour every day.
- **From:** Dragon Quest VII, Final Fantasy Resonance, Dragon Quest XI.
- **Files:** new data file `js/town_quests.js` merged into the same quest lookup, `willowmereWorldSites` (`js/world.js:1059`) made to work for any region, and `ri: 0` in `reachWillowmereSite` (`js/game.js:3073`) taken from the quest.
- **Risk:** existing Willowmere sites must not move, or players mid-quest lose their markers. Place the new sites after them. Foe levels must fit each region.
- **Accept when:**
  - Each town offers at least three quests, counting scouting.
  - All 24 existing quest sites keep their exact coordinates.
  - A Node test accepts, completes and turns in all 10 quests, and every site is reachable.
  - Each quest includes at least one step that isn't a fight.

### P5. Story beats (S/M, low risk)
- **Problem:** W5, W6.
- **Design:** short skippable scenes of two to four lines, played once each: the first visit to each main town, and the first return to it after the region boss. The second beat thanks the player and names the next place. A final beat in Starfall Sanctum closes the main story. The Quests page shows one sentence on why the current region matters. Correct the "pass is open" note and the two stale guide lines.
- **From:** Chrono Trigger, Final Fantasy Resonance. Eastward warns to keep it short.
- **Files:** a `STORY_BEATS` table in `js/town_life.js`, `onArrive` in `js/game.js:3222` (the same pattern as `sceneIntro`), `questsTab`, guide text in `js/data.js`.
- **Risk:** clashing with the tutorial in Willowmere. Skip that town's arrival beat while the tutorial runs.
- **Accept when:**
  - Each beat plays once, can be skipped, and does not replay after a reload.
  - There are 12 town beats and one ending, each four lines or fewer.
  - No text claims a pass opens.

### P6. Waystones and signs that read (S/M, low risk)
- **Problem:** W7, W9.
- **Design:** a waystone in each main town. Using one lists the towns you have visited, and travel is free. It is an object in the world, so no menu or FAB changes. Signposts point to real places. Fountains, stalls and mailboxes get one short line per town.
- **From:** Octopath Traveler II, Dragon Quest VII Reimagined.
- **Files:** `S.ws.visited` in the save, waystone props in `js/world.js`, `case 'waystone'` and `case 'examine'` in `interactObject`, lines in `js/town_life.js`.
- **Risk:** skipping content. Only visited towns are listed, so the first walk always happens.
- **Accept when:**
  - A new save lists no other town, and entering a second town adds it.
  - Travel lands on a walkable tile beside the waystone, and a reload keeps it.
  - Pressing A at every signpost, fountain, stall and mailbox in the six towns shows text.

### P7. Region notebook (M, low risk)
- **Problem:** nothing shows what is left in a region or rewards finishing it.
- **Design:** 8 to 10 goals per region (find the village, beat the boss, finish the town story, search a cave) with rewards at 4, 7 and all. Goals are read from the existing save wherever possible.
- **From:** Chained Echoes. **Files:** `js/journal.js`, `questsTab`.
- **Risk:** it lengthens the Quests page. Put it in the place panel instead.
- **Accept when:** each reward is paid once, and an old save gets credit for past progress.

### P8. Recruits with a life (M, medium risk)
- **Problem:** W10.
- **Design:** benched recruits stand in their home town's Guild Hall with lines that change over time, and each has one personal quest.
- **From:** Final Fantasy VI, Suikoden II, Fortune's Weave. **Files:** `interior()` in `js/world.js`, `js/town_life.js`, quest data.
- **Risk:** maps are cached, so NPCs that come and go must be added at load time.
- **Accept when:** a benched recruit appears, one in the party does not, and all nine have at least three lines.

### P9. Towns that visibly change (M, medium risk)
- **Problem:** help leaves no mark on the place.
- **Design:** a table of prop swaps on the same `when` conditions as P2: a mended fence, a lit lamp, a new stall.
- **From:** Sea of Stars, Suikoden II, Bravely Default. **Files:** `js/town_life.js`, the object filter in `Explorer.load` (`js/explore.js:507`).
- **Risk:** both renderers need checking. **Accept when:** each town has one change after its story, seen in 2D and 3D.

### P10. A choice that is remembered (M, medium risk)
- **Problem:** every quest has one ending.
- **Design:** one quest per region ends in two fair choices. The outcome is stored and people mention it later.
- **From:** Chrono Trigger, Radiant Historia. **Files:** `outcomes` in quest data, `discussQuest`, `S.quests[id].outcome`.
- **Risk:** unequal rewards make one choice wrong. **Accept when:** both outcomes pay equal value and change at least two people's lines.

### P11. Day and night in towns (L, high risk)
- **Problem:** a town has only one state.
- **Design:** choose morning or evening when resting at an inn. Evening moves people, lights windows and opens one evening-only conversation per town.
- **From:** Octopath Traveler II. **Files:** town NPC data, `darkFor` in `js/explore.js:1735`, `LOOK` in `js/world3d.js`, the save.
- **Risk:** two renderers, several towns that are already dark, and quest givers who may move. **Accept when:** every quest can be finished at either time.

### P12. A hidden collectible with a keeper (M, low risk)
- **Problem:** forage loot is random, so searching a corner has no fixed reward.
- **Design:** 30 hand-placed tokens and a collector in Willowmere with rewards at set counts.
- **From:** Dragon Quest XI's medals (general idea only). **Files:** a data table, `placeMarkers`, `interactObject`.
- **Risk:** needs hand placement and a hint system. **Accept when:** every token is reachable and rewards pay once.

### P13. Willowmere grows (L, high risk)
- **Problem:** there is no long-term home to invest in.
- **Design:** recruits and quests add stalls and services to Willowmere in four stages.
- **From:** Suikoden II, Eiyuden Chronicle, Sea of Stars, Bravely Default. **Files:** most of P2, P8 and P9.
- **Risk:** it moves the town that holds the tutorial, the portal and 21 quests. **Accept when:** the earlier proposals have shipped and it is designed on its own.

## 5. Recommended build set for one PR

Build **P1, P2, P3, P4, P5 and P6**, in this order so each step can be checked:

1. **Base:** save v22, `js/journal.js`, `js/town_life.js` and their Node tests.
2. **P2 and P5:** reactions and story beats. This is mostly writing.
3. **P1:** the follow chip and map fixes.
4. **P3 and P6:** layouts with waystones, signs and `safeSpot`.
5. **P4:** the 10 town quests, placed on the finished layouts.

If time runs short, cut P4 to one quest per town before cutting P3. The matching towns are what a player notices first.

**Save (v21 → v22):** add `S.follow` (a goal id, or `null` for the main story) and `S.ws.visited` (town ids). Migration marks Willowmere, `S.lastInn`, the current town and any region with story progress as visited. Story beats can use `S.ws.keys['beat:…']`, as `scene-intro:` does. Players past a region boss should not get old arrival scenes, so mark those as seen.

**Defer:** P7 to P10 fit a second PR and reuse the same tables. P11 and P13 each need their own design. P12 can come at any time.

**Checks:**

- `node tools/simulate.js 1 20` gives the same results as before, since no battle code changes.
- `node tools/test_arcade_style_browser.cjs`, `tools/test_landing_settings_browser.cjs` and the region service tests pass.
- New Node tests cover P2 to P6, and a new browser test covers P1, P5 and P6 at 390×844 and 375×667.
- Every changed script has a new `?v=` tag, and `docs/GODOT_PORT.md` lists the new modules.

## 6. Open questions

- **"FAB menu system":** I read this as the round world buttons, the hub dock and the battle dock. P1 adds a Follow button inside the existing Quests page and changes no navigation. If the owner means the hub pages too, keep only the chip and the map changes.
- **Free fast travel:** free is simplest. A small fee is possible, but inns already charge.
- **3D checks:** headless Chromium renders 3D in software, so new layouts need a look on a real phone.

## 7. Sasuke's push-back

### 7.1 Claims checked against the code

W1 to W9 hold up. Four things in the proposals do not:

- **P3 says "both renderers already read map data". Only the 2D one does.** The town branch of `build()` in `js/world3d.js` draws ground for road, plaza, grass and tall grass only, so water and piers would be holes. It also gives every building the map's theme and hard-codes fences to rows below 18. The 3D view needs real work, not just data.
- **P5 says the Rift boss closes the story. It may not.** `regionUnlocked()` is always true, so regions can be beaten in any order. The ending must wait for all six bosses, and "go to the next town" must not be said about a region already cleared.
- **P4's "one step that isn't a fight" is already met by every existing quest**, mostly by walking to a marker and reading a line. As a bar it asks for nothing new.
- **P2's "most specific row wins" is not defined** when two rows match on different things.

One bug the study missed: after a quest fight the results screen always says "Report to … in Willowmere", also for givers in Copperwell, Pinewatch and Neon Harbor. Quest fights also always run as region 0.

### 7.2 Verdict per proposal

| | Verdict | What changes, and why |
|---|---|---|
| **P1** | Accept, changed | No Follow button in the Quests page: the owner ruled the hub pages out. The chip opens its own small paper picker (main story, open quests, "Show on map"). The chip hides during dialogue and on the open map instead of fighting them for space. |
| **P2** | Accept, changed | Rows are an ordered list and the first match wins, which a person can predict and a Node test can check. Quest reactions rank above boss reactions, because they are the rarer news. Battle tips stay until the boss they help with is beaten. |
| **P3** | Accept, changed | Each layout is a drawn grid in its own data file (`js/town_layouts.js`), which becomes a Godot TileMap directly. The test is stricter: the five new towns share no building position with each other or with Willowmere, instead of "at most two". Position alone doesn't make a place, so each also gets its own architecture, paving and one large landmark. New landmark art is drawn in code, because the atlas has only 16px props and one fountain. |
| **P4** | Accept, changed | Steps can now wait for earlier steps, and a new `talk` step sends you to a named person, who may ask you what you worked out. A wrong answer gets a hint, never a penalty. Every new quest has at least two steps that aren't fights and no more than one that is. |
| **P5** | Accept, changed | Ending needs all six bosses. The "onward" line is left out if the next region is already cleared. Willowmere's arrival waits for the tutorial to end. The "why it matters" sentence goes in the picker, not the Quests page. |
| **P6** | Accept | Willowmere's waystone is placed on a tile no quest site, giver or route uses. |
| **P7–P13** | Defer | Agreed. P9 and P10 are the best next step: they reuse the `when` table and the `talk` step. |

### 7.3 Risks I am taking on

- Five towns change under existing saves. `AVWorld.safeSpot` moves a saved position to the nearest tile that can still reach the exit.
- Neon Harbor's Freight Routes quest keeps its three tiles, so a player halfway through it loses nothing.
- Fights in the new quests use each region's own level and foes. No battle code changes.

### 7.4 What was built

P1–P6 are in this draft. The chip follows the main story or an open job. It shows grid distance and direction to a target or the nearest exit. Its own paper picker includes the regional stakes and **Show on map**. The star appears on the full World map so a distant objective is visible. The hub, its Quests page, the thumb controls and the battle interface keep their existing layouts.

Willowmere keeps its gate, tutorial, portal and quest tiles. The other five towns have new street plans, paving, architecture and landmarks in both views. A waystone in each town remembers visits. Signs, stalls, mailboxes and landmarks can be examined. The 30 townspeople, six gatekeepers and twelve house residents have new lines. Reactions use ordered conditions. For example, Bram stops warning about Gorran after the boss falls, even if the player also finished the boar job.

Each new pair of quests follows a local mystery, from the ninth well to the repeated hour. All ten use ordered steps and a question with a hint on a wrong answer. Five include a fight using the existing encounter system. The first visit and first return after a boss have short skippable scenes. The ending checks all six regions because any boss can be beaten first. The old pass text and fixed Willowmere hand-in message are gone.

Save v22 adds the followed goal and town visits. The migration infers visits from Willowmere, the last inn, current town or town interior, regional progress and scouting jobs. A displaced player moves to reachable ground. The site lists in `tools/test_towns.js` protect existing saves, including the freight tags in Neon Harbor.

**Cuts and checks.** No quests were cut. The hub changes proposed in P1 and P5 were dropped to respect the menu boundary. P7–P13 remain separate work. The landmarks use original drawing instructions and 3D parts because the existing small props could not show those silhouettes. The port will need textures and matching scenes. The browser check jumps between sites and simulates wins, then checks actual dialogue, rewards and saved completion for all ten jobs. It covers all six towns in both views at 390×844, 375×667 and 844×390. This is Chromium emulation, with no physical-phone run.


## 8. Sakura's review

### Round 1 · 2026-12-22 · `463fdfa` · 89/100

**Return to Naruto and Sasuke.** The six towns are easy to distinguish with their names covered. The repeated hour and Brynja’s spare bowl gave me a reason to go back. My biggest problem was knowing where to go. The map sometimes disagreed with both the chip and the town I was standing in.

| Area | Score | Evidence and deductions |
|---|---:|---|
| Towns look and feel different | 17/20 | **−2** At Neon Harbor’s 3D gate the player blends into the dark street and the buildings and trees hide the quay and crane. **−1** At Gloamhaven’s 3D gate I could pick out the mailbox more easily than the bell, which all but disappears behind the HUD and roofs. Compare `390x844-town3-centered.png`, `375x667-town4-centered.png` and `844x390-town4-centered.png` in `output/check1h/shots/` with the 2D views. |
| Quests and writing | 19/20 | **−1** Examining landmarks contradicts the endings. After *Still Here* the bell says nobody touched the rope I just rang. After *The Hour Between* the east clock still claims to be an hour ahead. See `js/town_quests.js`, `js/town_life.js` entries `4:landmark` and `5:clockEast`, and `375x667-bell-after.png`. The wrong-answer hints and second chances worked well. |
| Finding your way (chip, map, waystones) | 11/15 | **−2** The star can mark a different clue. At the quay *The Empty Shift* points to the crane log (21,8), but Show on map marks the power line (236,171). At the second *Nine Wells* site (152,261) the star still marks the first (146,262). See `js/journal.js` functions `route` and `worldTarget` and `output/probe1.log`. **−2** Walk into Sunscar from the world, then take its waystone to Neon Harbor. The player arrives beside the right stone, but the map crown stays at Sunscar (137,262) instead of Neon Harbor (232,177) on all three sizes. See `js/explore.js` function `worldMapPosition` and `375x667-waystone-map.png`. |
| Reactions and story beats | 13/15 | **−2** A single quest skips the greeting and offers no way to chat. With Ember cleared and no local jobs taken, both the Gatekeeper and Qasim give only their offers. After hand-in Qasim’s quest line outranks his boss line, so the latter never reaches the player. See `questNpc` in `js/game.js`, `js/town_life.js` and `375x667-after-TraderQasim.png`. The 13 beats are short, skippable and tied to the right milestones. |
| Mobile layout and paper-arcade look | 9/10 | **−1** World labels collide at every size. In landscape Starfall Sanctum, Neon Harbor and Rimehold cover one another. See `844x390-2d-map.png` and `output/probe1.log`. The chip and paper picker stay usable with a full party. |
| Correctness, old saves, tests | 15/15 | The v21 migration preserved the completed Road Watch and partial freight job across reload (`output/migration.log`). The coordinate checks, ten saved hand-ins and regression runs passed. Navigation defects are counted above. |
| `CLAUDE.md` portability rules | 5/5 | Journal, layouts, quest and reaction logic run in Node. Rendering stays separate. Cache tags and the module mapping in `docs/GODOT_PORT.md` cover the new files. |

**Checks and hard gates.** I played in touch-enabled Chromium at 390×844, 375×667 and 844×390 in 2D and centered 3D. At each size and view I walked from the gate, accepted Raz’s job, followed it, opened the map, used A on the crane log and traveled to Willowmere. At each size I also took the Sunscar–Harbor route and tried a wrong answer, a retry and Brynja’s hand-in. I used the browser fixture to set progress and move between sites. I inspected all 36 gate views. My screenshots above are local under `output/sakura1/` unless otherwise specified. No physical phone was used.

I checked the branch diff and Sasuke’s results for 38/38 Node tests, 47/47 browser tests after retries and the separate touch test. The ten-job run simulated battle wins. I found no broken quest, lost progress or change to FAB controls, hub pages, combat mechanics or battle controls. The result notes report quest and story progress. The existing Menu and Bag toast overlap matches main (`output/toasts.log`, `output/baseline/toast-375.png`). No deduction or control change for that.

**Next round.** Make the star follow the chip and the crown follow travel. Check both with multiple open clues and a prior overworld position. Separate the northern labels, improve the two dark gate views, let single-job NPCs react, and make the examined text agree with completed jobs.

### Round 2 · Naruto’s ranked fixes for Sasuke · 2026-12-22

Repeat Sakura’s routes at 390×844, 375×667 and 844×390 in both views. Compare the same gate shots in centered 3D.

1. **Match the star to the chip.** Use the same clue selection in `route` and `worldTarget`. With both clues open at the quay, the chip points to the crane log (21,8) and the World star marks Neon Harbor (232,177). After reading the log, the star moves to the power line (236,171). At the second *Nine Wells* site, the star marks (152,261) even while the first remains open.
2. **Move the crown with the player.** Walk into Sunscar from the world, then take the waystone to Neon Harbor. The crown must move from (137,262) to (232,177) and stay there after reload.
3. **Clear the 3D gate views.** Before moving, the player should stand out against the Harbor road, with the crane and quay visible. At Gloamhaven, the bell silhouette must clear the roofs and HUD.
4. **Let single-job givers react.** Clear Ember before taking local jobs. Both the Gatekeeper and Qasim should acknowledge the win and still offer their jobs. Verify Qasim’s quest reaction after hand-in.
5. **Separate World labels.** Check that the full names of Starfall Sanctum, Neon Harbor and Rimehold fit on screen with no overlapping text bounds.
6. **Keep landmark text current.** Examine the bell and east clock before and after *Still Here* and *The Hour Between*, then reload. The finished lines must reflect the rung bell and synchronized clocks.

### Round 2 · Sasuke’s response · 2026-12-22

I accepted all six findings. Three choices kept the fixes small.

- **Navigation.** Keep every pin on its original tile. The World map now projects the clue selected by the journal and labels the six towns with short leader lines. When a waystone bypasses the overworld, discard the previous road position so the crown uses the destination town. Offset the crown beside a nearby star so both remain visible. None of these display choices need save fields.
- **Town entrances.** Keep the night palette and the normal camera elsewhere. In centered 3D the view lifts at the two gates and eases back on the walk into town. Neon Harbor has working streetlights in place of the tree models, brighter pavement, lower roof details and a lit crane. Gloamhaven’s bell has a brighter rim. No collision tiles or quest sites moved.
- **Conversation.** Adding a chat menu would cost a tap every time someone asks for help. Single-job speakers give their reaction as the first lines of their existing offer, reminder or report. The bell, crane and clocks read the existing completion flags on examination.

The Node checks cover the two competing clue cases and post-quest descriptions. The mobile checks measure all six World labels after the minimap finishes expanding, try Ember dialogue before and after a hand-in, and use a waystone with a prior road position. The pre-existing toast overlap is recorded above and left alone.

### Round 2 · Sakura’s review · 2026-12-22 · `ba166da` · 97/100

**Pass.** The directions now agreed on both routes that led me astray in round 1. I could see the crane from the Harbor gate and hear Qasim acknowledge the win before offering me work. Two presentation issues remain.

| Area | Score | Evidence and deductions |
|---|---:|---|
| Towns look and feel different | 19/20 | The brighter Harbor street separates the player from the pavement. The quay, crane and glowing Gloamhaven bell read clearly in the single-fighter gate views. **−1** At 375×667 with three long party labels, the HUD covers part of the crane and leaves the bell squeezed between the party and goal chip. See `375x667-centered-gate-fullparty.png` and `375x667-bell-fullparty.png`. |
| Quests and writing | 20/20 | I examined the bell and east clock before completion, after completion and after reloading. The rope now shows use and the hands agree. The new lines in `js/town_life.js` match both endings. |
| Finding your way (chip, map, waystones) | 13/15 | The World star marked Neon Harbor (232,177) for the crane log, then the power line (236,171). It marked the second open *Nine Wells* clue at (152,261). The crown moved from Sunscar to Neon Harbor and stayed there after a page reload. **−2** With Road Ambush selected in Willowmere, the fixed upper-left offset puts the crown over much of the star on both portrait sizes. See `390x844-main-goal.png`, `375x667-main-goal.png` and `.xmap-player.beside-goal` in `css/style.css`. |
| Reactions and story beats | 15/15 | After I cleared Ember in the fixture, the Gatekeeper and Qasim both acknowledged the win and offered their jobs. After I reported back, Qasim told me to stop counting at eight. The single-job path in `js/game.js` now delivers the lines. The 13 beat checks still pass. |
| Mobile layout and paper-arcade look | 10/10 | All six names are legible and separate on the World map at every size, including `844x390-centered-map.png`. The full-party chip, paper picker, dialogue replies and waystone controls remained usable. The two overlaps are scored above. |
| Correctness, old saves, tests | 15/15 | The 38 Node checks and three-size towns run passed. The ten jobs paid and saved, and the v21 reload retained completed and partial jobs. See `output/node2/migration.log` and `output/retry2/test_towns_browser.cjs.log`. |
| `CLAUDE.md` portability rules | 5/5 | The journal and reaction lookups remain pure. The camera, lighting and label placement are renderer work, with port notes in `docs/GODOT_PORT.md`. |

**Play and hard gates.** I replayed 390×844, 375×667 and 844×390 in 2D and centered 3D using touch-enabled Chromium. In each combination I walked from the gate, accepted and followed Raz’s job, opened the map, used A on the log and traveled to Willowmere. I separately tested the Sunscar–Harbor waystone with a prior overworld position, reloaded the saved game and checked the second well with both clues open. I inspected all 36 gate images in `output/retry2/shots/`. My screenshot filenames above are under `output/sakura2/`.

The fixture supplied positions and quest progress. The ten-job regression simulated battle wins. I found no blocked quest or lost progress and no changes to the FAB controls, hub pages or combat system. The pre-existing toast overlap remains as documented in round 1. This review used browser emulation, with no physical-phone run.

**Review screenshots.** Compare the [World map](towns/map.jpg), [Rimehold](towns/town2.jpg), [Neon Harbor](towns/town3.jpg) and [Gloamhaven](towns/town4.jpg) with the three remaining 375×667 cases. See the [opening goal](towns/375x667-main-goal.png), [crane with three party members](towns/375x667-centered-gate-fullparty.png) and [bell with three party members](towns/375x667-bell-fullparty.png).

**Final verification.** All 38 Node tests, all 47 browser tests and the separate touch test passed. The towns test initially measured the map during its opening transition. It now waits for that transition and checks the same bounds. The LPC movement and Move Arms tests passed in isolation after parallel loading failures. The unseeded simulation completed. A second run with seed 120 matched main at `2603e55` byte for byte.
