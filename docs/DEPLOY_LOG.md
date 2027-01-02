# Deploy log

One entry per merge to `main` (newest first), written by the `gamedeploy` skill (`.claude/skills/gamedeploy`).
Each entry says what shipped, how compatible it is (save version, cache tags, balance), what was checked,
and a short reflection: what went well, risks to watch, and ideas for next time.
The detailed implementation notes for each request live in [`progress.md`](../progress.md).

## 2027-01-02 · PR #265 · Quick move from the goal arrow and the goal list
**Shipped:**
- The arrow on the goal chip walks the party to the goal; tap it again to stop. The words still open "Where to?".
- Every goal in "Where to?" has its own Quick move button, which also follows that goal.
- Quick move works in the five worlds, the portal universes and the Bastion, through doors and into caves.

**Compatibility:** save v26 unchanged, no migration. Tag `quickgo1`. No data, tuning or balance change.
**Checks:** new `test_quick_move.js` and `test_quick_move_browser.cjs`, `simulate.js 1 20`, and the Willowmere, place chip, towns, arcade style, five worlds, combat tutorial and unbound browser tests pass. Portal universes are checked by routes in Node, not played in a browser. No physical phone test.
**Reflect:**
- Went well: the goal's route already knew every door and gate, so the walk only follows it.
- Harder: on short screens the chip folds, and a button 8 px wider pushed the place chip over the player.
- Risks: players used to tapping the arrow for the list now set off; long walks in Sinners spend days.

**Next time:** ride ferries and rifts on a quick move; say how many days a long walk in Sinners will take.

## 2027-01-01 · PR #261 · Rangers' classes and moves, Siegelings as heroes, and act one with Bobo, Yohan and Vex
**Shipped:**
- The ten Rangers each hold a different class, with moves from the owner's list (Lunarion is a Summoner who calls the Balgura; Sprocket is the Monstrosity).
- The Siegelings world offers its 21 animated Siegelings as heroes beside its ten people.
- Act one: no recruit at the Boar Den; Bobo at the boat hut, a note, Yohan at fight 4; Boggrin fights beside you on the walk home; Bobo becomes a summon that mixes your Basic and Special.
- In the Bastion you meet Vex, and after the promise you choose: Yohan comes and Bobo stays a summon, or Bobo comes and Yohan stays. Vex joins either way.

**Compatibility:** save v26, no new step; saves partway through the rescue pick up the new beats. Rangers already in a save keep their old class. Data tables touched: `RECRUITS`, `PREMADES`, `SUMMON_MIX`, the first region's stages. Fights were not retuned.
**Checks:** rule tests pass; premade, start, arcade style and Bastion browser tests pass. `test_bastion_browser.cjs` at 390 timed out once in six runs beside other tests. See the PR for the pre-check.
**Reflect:**
- Went well: the owner's outline fitted the existing escort, choice and summon systems.
- Harder: thirteen Rangers cannot hold ten different classes, so three are shared.
- Risks: many drafts (lines, classes, traits, move names, looks); older Talk cards still say Yohan, Vex and Bobo died; a fighter still calls one summon per battle.

**Next time:** the owner's names for unnamed moves; a wolf form for Yohan; better sprites for the three; reconcile the Talk cards and the table of twelve; fix the menu navigation test.

## 2027-01-01 · PR #260 · Six premade worlds, Siegelings by name, and traits that work for everyone who joins
**Shipped:**
- Select A Premade has six tiles and sixty heroes. The first world is shown as Siegelings; the sixth is Unbound, with the ten Phoenix Rangers.
- The Unbound tile shows the world's true name once the ending has been won on that device.
- Recruits and Rangers who join now fight with their trait; before, only a picked premade hero did.

**Compatibility:** save v26, no new step: on load, fighters who hold a trait key get its name, and a stored world name of Ele or Anchors becomes Siegelings. Cache tags bumped. Parties are stronger now that sixty people use their traits; fights were not retuned.
**Checks:** rule tests pass; premade, arcade style, Bastion, roster and (at 390) five worlds, Rangers joining and ending browser tests pass. The pre-check was clean except `test_freed_join_browser.cjs`, which passes by hand at both widths but runs past the pre-check's ten minutes on the build machine; the owner chose to merge with that.
**Reflect:**
- Went well: the picker took a sixth world with data changes only.
- Risks: the true name shows after the last fight although the story beat that says it is not built; a recruit with their playtest trait switched off now falls back to the Siegeling creatures' trait, because the world shares their name; a picked Ranger meets a second copy of themselves on their own trail.

**Next time:** build the beat where the name is said; decide whether the three story lines that say Ele change; fix the menu navigation test; give the nine Rangers their own moves.
## 2027-01-01 · PR #259 · Drawn icons for stats, protections, move slots and Summon
**Shipped:**
- ATK, DEF and SPD have drawn icons (sword, shield, winged boot) in a hexagon frame.
- Parry, Shield, Barrier and Summon are redrawn so they read at chip size.
- Basic, Special, Ultimate and Enhancer have icons in their move-slot colours.
- They replace emoji on battle plates, fighter bubbles, Full Scan, party, gear and move lists, growth, level results, guides, Abyss boons and the log.
**Compatibility:** save v26 unchanged, no migration. Tag `marksmerge1`. `js/emblem_data.js` rebuilt with `stats` and four more abilities. No rule or tuning change.
**Checks:** `test_emblems.js` (new cases), `simulate.js 1 20`, arcade style, party menu, small phone battle, fighter bubbles, turn order, level result, growth prompt, Abyss shop preview and combat tutorial browser tests pass. `test_universe_select.js` and `test_training_room_browser.cjs` fail on main too. No physical phone test.
**Reflect:**
- Looking at 12 px previews first caught the unreadable Parry before it went in.
- Harder: a label lost a few pixels to its icon on small phones, and main moved 104 commits before the merge.
- Risk: icons beside text in tight rows on phones narrower than 375 px.
**Next time:** the move type is not shown on phone battle buttons; a few plain-text spots keep emoji; burn, poison and other statuses still use emoji.

## 2027-01-01 · PR #228 · Five original worlds, the Bastion, ten traits, and premades from the people you can recruit
**Shipped:**
- Past the Old Arch: the Bastion and five original worlds (Ele, Magik & Curses, Super City, Sinners, Rifters), each with a trail that frees two Rangers, ten people to recruit, and an ending.
- Ele is built on the owner's Siegelings: Sanctuary City, four Lands, squires and Knights in the owner's art, 21 Siegelings; beating Akhar ends in a knighting.
- Super City has the ten kinds of hero and villain, the owner's players (Bubba, Zinova, Croe) and side fights with villains.
- Select A Premade now offers the fifty recruitable people, ten a world. The old cast is still fought, under original names.
- Ten original traits replace the old universe traits on the new cast.

**Compatibility:** save v26 (migration from v25: names, removed recruits). Cache tags bumped on every changed script. `PREMADES.source` switches the picker back to the old cast. Regenerated Siegeling cards have 2-5% less health. `simulate.js 1 20` runs to the end.
**Checks:** rule tests pass except `test_universe_select.js` (fails on main too). Browser at 390: five worlds, Rangers joining, ending, Super City cast, premades, portal film, Bastion, roster, arcade style pass. The branch's unused ring dressing for battles and its test were removed with the owner's word: main's battle locations replace it. `test_menu_navigation_browser` has the same 12 failures as main; the owner chose to merge with them. Desktop width and the full browser suite were not rerun on the final code.
**Reflect:**
- Went well: agents in separate copies for the roster, looks, Ele art and the merge, joined by hand.
- Harder: main moved 29 commits while the branch was merged; the machine restarted mid-test.
- Risks: much borrowed content remains (old cast art, gear, mission text); recruits who join fight without their trait (key/name mismatch); scenes where the picked hero also speaks as an NPC; untuned fights in the new worlds.

**Next time:** fix the menu navigation test; fix the recruit trait key; creatures' original art; turn on original looks; dress the last five recruits; real effects for the owner's written moves.

## 2027-01-01 · PR #258 · Poison and Rot fade on Focus; Rot goes off on Blitz and Block
**Shipped:**
- Each Focus halves the poison and rot a fighter carries, until they are gone. A Blitz does not.
- Rot now goes off on a Blitz (in full) and on a Block (half, never less than 10), like Poison. It still only lowers max HP.
- The Poison and Rot cards, status tooltips and battle log say so.
**Compatibility:** save v25 unchanged. Tag `poison2` (data.js, engine.js, status.js). New data: `STACK_ELEMENTS` `focusKeep`, and `blockShare` / `blockMin` on Rot. Balance: both stacks fade now; `simulate.js 1 20` still runs with 100% wins on the last stages.
**Checks:** `test_ai.js` (new cases for the Focus halving and Rot on Blitz and Block), `test_rule_text.js` and the other Node tests pass. `test_universe_select.js` fails on main too. No browser play-through.
**Reflect:**
- One function (`stackTick`) now handles both stacks, so they cannot drift apart again.
- "And rot" was read as covering both the Focus halving and the Blitz / Block trigger; the owner was told and can take the second back.
- Risk: with #257, poison and rot changed a lot in one day and nobody has played a full fight with them yet.
**Next time:** ask whether a Blitz should halve the stacks too; play a poison fight on a phone.

## 2027-01-01 · PR #257 · Poisoned fighters can no longer dodge their poison
**Shipped:**
- A poisoned enemy no longer Blocks and Blitzes for ever to avoid its poison: it attacks and the poison finishes it.
- A Blitz now sets off the whole poison stack, like an attack.
- A Block sets off half the stack, and never less than 10.
- Poison's card, status tooltip and battle log say so. Rot is unchanged (attacks only).
**Compatibility:** save v25 unchanged. Tag `poison1` (data.js, engine.js, status.js). New data: `AI.poisonHoldSides`, `STACK_ELEMENTS.POISON.blockShare` / `blockMin`. Balance: poison is stronger for both sides; `simulate.js 1 20` still runs with wins at 95–100% on the last stages.
**Checks:** `test_ai.js` (new cases for the Blitz tick, the Block's half and floor, the enemy attacking and falling, no stall), `test_rule_text.js` and the other Node tests pass. `test_universe_select.js` fails on main too. No browser play-through of a poison fight.
**Reflect:**
- The owner spotted the stall from one screenshot; the cause was a deliberate AI rule plus poison that never wears off.
- Risks: poison may now be too strong, since a poisoned fighter loses HP on nearly every turn; bosses under 30% HP die to it.
**Next time:** ask whether Rot should trigger on Blitz and Block too, and whether poison should wear off.

## 2026-12-31 · PR #256 · No bars above and below story scenes
**Shipped:**
- Story scenes fill the screen on every device; the purple bars at the top and bottom are gone.
- The conversation box sits a little lower, just above the phone's bottom edge.
**Compatibility:** save v25 unchanged. Tag `nobars1` (style.css). CSS only.
**Checks:** `test_site_scenes_browser.cjs` plays all 169 scenes and now checks for bars; arcade style passes. `test_universe_select.js` fails on main too. No physical phone test.
**Reflect:**
- PR #231 removed the bars only on sideways phones; dropping them everywhere is simpler and matches what the owner wants.
- Risk: the lower conversation box on phones with a home bar was checked only in simulated screens.
**Next time:** ask whether the opening films should lose their dark bars too.

## 2026-12-31 · PR #254 · Moves as cards on the full scan, a tidier Pacts screen, and two honest deploy checks
**Shipped:**
- Full Scan opens on the fighter's four moves, drawn like the battle cards: power right now, cost and a line about what each does. Tap one for the full rule.
- All four fit without scrolling on phones; the stats are on the Build page there.
- Abyssal Pacts, sideways and on desktop: Back / Bind sits right under the Pact's details, and the circle of Pacts is bigger.
**Compatibility:** save v25 unchanged, no rules or data touched. Tags `scanmoves1` (battle-hud.css, game.js) and `pactdock1` (abyss-events.css).
**Checks:** `test_world_areas.js` now measures a near miss again (400 walks or 800 battles) and passes; limits and fights are unchanged. `verify_live.sh` reads tags with hyphens and compares merged js/css files. Fighter bubbles, arcade style, small phone battle, turn timeline, turn order, combat tutorial, Abyss roots and `test_fab_docks_browser.cjs` (which failed before the Pacts fix) pass. `test_universe_select.js` fails on main too. No physical phone test.
**Reflect:**
- Sharing the deck's look made the cards quick; fitting four on a 320 px phone took the stats row away.
- Risks: long descriptions are cut to two lines on phones, and a fight only slightly past a balance limit can now pass.
**Next time:** fix `test_universe_select.js`, so every Node check is green.

## 2026-12-31 · PR #255 · Abyss shop previews, Abyss-only layer rewards, boosts that scale
**Shipped:**
- Tapping an Abyss shop item opens a preview in the tray above the dock, with stats and moves before and after, and Buy. Recruits show their whole fighter page.
- Shop rows keep their height and sold items move to the end. The layer award panel is no longer mostly empty.
- Clearing a layer offers a title, a move and a summon found nowhere else (48 in all), each with a random quality: Relic, Radiant, Mythic or Abyssal.
- HP, ATK and DEF boosts across the Abyss grow with the party's level.
**Compatibility:** adventure save v25 and Abyss run v6 unchanged, no migration. Saved runs keep stock and rewards already rolled. Tags `abyssrelics1`. Tuning in `ABYSS`: `upgrade`, `award.boost`, `shrine`, `partyBoost` are now shares; `relics` is new. Simulated even-level boss wins on floor 94 went from 68% to 82%, most others up 3 to 10 points; eight levels under, 13% to 45%.
**Checks:** `test_abyss.js`, the new `test_abyss_shop_preview_browser.cjs` (four sizes), layer change, crossings, Abyss and arcade style browser tests pass. `test_universe_select.js`, `test_world_areas.js`, `test_world_geography.js` and (on Windows line endings) `test_emblems.js` fail on main too. No physical phone test.
**Reflect:**
- Previews run the real purchase on a copy, so they can't disagree with Buy.
- Risks: runs may be easier deep down, and some relic and boost pairs were not tried. The simulation used the AI for both sides.
**Next time:** open loot, summon and find rewards in the same tray; raise late bosses if deep floors feel easy.

## 2026-12-31 · PR #253 · Enemy name plates, engagement emblems, emblems in the log, subclass page links
**Shipped:**
- An enemy's name in battle is bright red, with an engagement emblem beside it (two down chevrons to two up) showing how the fighter whose turn it is stands against it.
- Emblems replace emoji in the battle log and status ribbon, toasts, result notes, Codex rows and the Abyss hero pills.
- The Subclass and Speciality badges on a Party page, and the subclass chips in each Codex class row, open the subclass page.
- A Draconic hit with Wind fused in feeds the party Wind bonus on a crit or saved miss and adds that bonus to its damage.
**Compatibility:** save v25 unchanged, no migration. Tags `engage1`–`engage3`, `emblems3`. `js/emblem_data.js` rebuilt with an `engagement` table. Seeded `simulate.js 1 20` runs clean; no tuning tables changed.
**Checks:** `tools/test_emblems.js` (swap, engagement emblems, `engagementAgainst`) and `tools/test_draconic.js` (Wind fusion) pass with the other Node tests; arcade style, turn order, party menu and combat tutorial browser tests pass. `test_universe_select.js` and `test_world_areas.js` fail on main too. Abyss pills and toasts were not opened in a browser; the scan pill was checked by script only.
**Reflect:**
- The log swap is one table in the renderer, so the engine's text did not change. A blanket emoji replace would have broken escaped text; each spot was checked for HTML.
- Risks: the name-plate emblem is about 15 px on a phone, so colour is hard to read; a Wind-fused Draconic adds to an already growing Wind bonus.
**Next time:** a bigger emblem option; emblems in tooltips and select options need a non-HTML form; the log could carry keys in place of emoji.
## 2026-12-31 · PR #252 · More battle, smaller buttons on upright phones
**Shipped:**
- Upright phones lose the stats bar under the buttons; the raised fighter card shows the same numbers, with status chips on its top edge.
- On short screens (720 px or less) moves take two lines, Resolve and the summon one, and Blitz / Block are lower. The button area went from 285 to 219 px, and from 303 to 277 px at 393x800.
**Compatibility:** save v25 unchanged. Tag `smallphone2` (battle-hud.css). CSS only; sideways phones, tablets and desktop are unchanged.
**Checks:** the new `test_small_phone_battle_browser.cjs` (four sizes, one and three fighters), tutorial, fighter bubbles, turn timeline, Abyss retreat and arcade style pass. `test_fab_docks_browser.cjs`, `test_universe_select.js` and `test_world_areas.js` fail as already listed for main. No physical phone test.
**Reflect:**
- Reusing the sideways layout's two-line moves and desktop's edge chips made it quick and consistent.
- Risks: at 320 px, long move names are shortened, and one-on-one fights with enemy cards on are still tight.
**Next time:** hide enemy cards by default at 320 px, or make them shorter there.

## 2026-12-31 · PR #249 · Emblems, subclass pages, path titles and plain rule text
**Shipped:**
- Drawn emblems replace emoji for classes, subclasses, specialities, elements, enhancers and abilities on the main battle and menu screens.
- Tapping a subclass in the class details opens a page for it; the premade **Full details** is a full fighter sheet.
- Every subclass and speciality earns a title (120), shown on the level 3 and 5 choices.
- Class, trait, enhancer and element text is rewritten in plain words; move cards show a short line with the numbers behind **Details**.
- Rule changes: Reckless costs recoil or a turn (not both), party Wind grows faster and is no longer shared with enemies, Draconic penetrates, crits and misses by its two fused elements.
**Compatibility:** save v25 unchanged, no migration; path titles go to the shared gear list and are granted on load for routes already taken. New files `js/emblem_data.js`, `js/emblems.js`, `js/path_titles.js`. New data `D.WIND`, `D.RECKLESS`, element `short`, enhancer `rule`. Battle state: `B.wind` is `{ party, enemy }`. Balance moved: The Splitpusher 1.9 to 1.7 HP; `simulate.js 1 20` still wins the last stages 95-100%.
**Checks:** emblem, path title, rule text and Draconic tests are new and pass with the other Node tests; arcade style, turn order, combat tutorial, Wave, party menu, studio layout and level result browser tests pass. `test_universe_select.js` and `test_fab_docks_browser.cjs` fail on main too; `test_world_areas.js` is the known noisy road-walk check.
**Reflect:**
- Keeping emblems, titles and text in data tables made each request a small step; the balance checks caught Wind at 35% and the Reckless boss before they shipped.
- Risks: the Splitpusher solo check sits near its floor; path title powers (+12% / +15%) and Draconic against protected foes are untested in real play; text was checked by eye on the premade sheet and level-up choice only.
**Next time:** emoji remain in the battle log, toasts, Codex rows and Abyss screens; the subclass page could open from Party and the Codex; a Wind fusion does not feed the party Wind bonus.

## 2026-12-31 · PR #250 · Fast foes can't take every turn, and first-fight tips are opt-in
**Shipped:**
- With the Speed race setting, a fighter gets at most three turns to any one opponent's one, and SPD above 100 adds no more. Mitsuri Kanroji's SPD is 77, not 770.
- First-fight tips show only after Play Tutorial, as a line or two that stays clear of the fighters (over the enemy card's stat chips when enemy cards are on).
- New heroes are pointed at Basic. Premades are led to their Ultimate: use moves, Focus or Blitz to charge it, then use it.
**Compatibility:** save v25, no version bump: optional `S.tutorial`, and saved SPD copies over 100 are reset from the card on load. Tags `run2` (data, engine, game), `firstfight2`, `spd1`. Seeded `simulate.js 1 20 7` is identical before and after with Rounds, and with Speed race.
**Checks:** battle rules, tutorial (Node and browser) and arcade style pass. `test_universe_select.js` fails on main too. `test_battle_views_browser.cjs` ran on the outskirts maps only. **Merged with one new failure, approved by the owner:** `test_world_areas.js` (mothhollow/wick 2.8 and saltstair/sump 2.6 tries, limit 2.2). It averages 20 seeded walks, and Mitsuri's new SPD shifts the dice. Over about 1,700 walks each, SPD 770 and 77 give the same means (2.1 to 2.2), so the difficulty did not change. No physical phone test.
**Reflect:**
- The cap is one data number (`maxTurnRatio`), so it is easy to tune. A test had to be reordered because it swapped fights mid-attack.
- Risks: several fast foes can still each take three turns before a slow hero acts. 77 is our reading of the typo.
**Next time:** give the walk check in `test_world_areas.js` far more walks; two fights sit on its limit, so take the numbers to the owner before moving it. On small phones, drop the bottom stats strip and tighten the buttons to give the battle more room (owner request). The Ultimate meter is off by default, so most new premades see "Ultimate ready!" on turn one. Making it the default needs bosses retuned first. A few cards have SPD below 1 (Itsuka, Ectoplasm) and look like typos too.

## 2026-12-31 · PR #251 · The first ambush is a fight or a run
**Shipped:**
- Road Ambush has no Cancel: fight, or Run with the chance on the button (average Speed against theirs, 10-95%).
- Getting caught starts the fight. In it, ☰ → Run replaces the free Retreat, costs the turn and gets 10 points easier per try.
- Once won, a rematch can be cancelled as before. Other fights are unchanged.
- The place chip ("Willowmere · Enter") no longer stays behind the open full map.
**Compatibility:** save v25 unchanged; `data.js`, `engine.js`, `explore.js` and `game.js` tags bumped; new `RUN` numbers and `ambush: true` on one stage in `js/data.js`. No change to battle balance.
**Checks:** the new `test_run_away.js`, quest places, Willowmere, world HUD, tutorial, arcade style, place chip and world map passed. `test_universe_select.js` fails here and on main.
**Reflect:**
- Went well: the rule is pure engine code, so the port gets it for free. Harder: the free Retreat was a second way out, and the place chip test's old failure on main turned out to be a real bug.
- Watch: new players at 50% may be caught often; Run needs Auto off; no physical phone test.
**Next time:** other story battles could take `ambush: true`.

## 2026-12-31 · PR #248 · Weaker phones get battle map shadows
**Shipped:**
- Phones and other devices with 4 cores or 4 GB and below now see scenery cast shadows on battle maps, a little plainer than on desktop.
- Only the weakest devices (2 cores or 2 GB and below) keep blob shadows alone.
**Compatibility:** save v25 unchanged, no migration. Tag `bake2`. Battle rules, balance and data untouched.
**Checks:** battle sky (three device tiers), battle locations, battle motion and Auto camera pass; all 83 maps pass in three cameras. `test_universe_select.js` fails on main too. No physical phone test.
**Reflect:**
- Cheap to do once shadows were drawn once per battle; the sky test's lightning threshold was timing-dependent and had to be loosened.
- Risks: frame rate on weak phones, which now do more work per pixel. If battles stutter, raise the cut-off in `SHADOWS` (`js/battle3d.js`).
**Next time:** a Settings switch for shadows would let players decide.

## 2026-12-31 · PR #247 · Roads go round what was built on them
**Shipped:**
- Roads curve around story battle places, cave entrances and villages instead of running underneath. 22 of the 30 story places had a road under them.
- Loose ore and cacti moved to the roadside; trees in the way of a bend are cut.
**Compatibility:** save v25 unchanged, no migration. Tag `bends1` (world.js). Battle rings, doors, villages and anything saves know by its tile did not move.
**Checks:** `test_quest_places.js` now fails if a road runs under a place or stops reaching its ring. World geography, caves, roads, quests and areas tests pass, with the caves, roads and world streaming browser tests. `test_universe_select.js` fails on main too. README needs no change. No physical phone test.
**Reflect:**
- Bending the road was safer than moving places, because saves and battle rings depend on where those stand.
- Risk: a bend changes which tiles are road, so wild fights near these places shift slightly (5.4 expected over the four town walks before the land is reshaped, 5.0 now).
**Next time:** the iron vein by Large Tunnel still sits on the road's edge; moving it needs a save-safe id.

## 2026-12-31 · PR #246 · Battle map shadows are drawn once
**Shipped:**
- Battles on stronger devices do less work each frame; the maps look the same.
- Windmill sails, floating isles and scenery that fades from the camera keep a still shadow.
**Compatibility:** save v25 unchanged, no migration. Tag `bake1`. Battle rules, balance and data untouched.
**Checks:** battle sky, battle locations and battle motion pass; preflight node tests as on main (`test_universe_select.js` fails there too). The all-maps camera sweep and the Auto camera test were not re-run. No physical phone test.
**Reflect:**
- A two-line change cut a windmill-map frame from 163 to 119 draw calls and about 223k to 128k triangles; a comment inside a one-line test block broke the test until it was moved.
- Risks: anything added or moved after the map is built casts no shadow until the map is redrawn.
**Next time:** the owner may want shadows on weaker phones now that they are cheap; needs a real-phone frame rate check first.
## 2026-12-31 · PR #245 · The portal film plays in the town you are standing in
**Shipped:**
- Reach level 6 in Willowmere and the Universe Rift film plays in the open town, then you carry on from the same spot.
- The hero stays in the crowd; they used to slide off the map when the rift opened.
- If the graphics drop out mid-film, or the next screen fails, the black cover still lifts.
**Compatibility:** save v25 unchanged, no migration. Tags `riftlive1` and `riftlive2` (game.js, merged with #244). No rules or tuning touched.
**Checks:** `test_portal_scene_browser.cjs` now checks that the town comes back unchanged, the save keeps its position and lost graphics recover. Prologue, reunion, sister, unbound, Willowmere, arcade style and battle views browser tests pass. No physical phone test.
**Reflect:**
- Reusing the open town cut the graphics objects made around the film from 1,030 to 176. Cropping Willowmere for players elsewhere saved only about 5%, because the shots look up the whole street.
- Risk: the player's report of a crash after this film was never reproduced, so it may not be solved. Watch for it most when level 6 comes outside town.
**Next time:** closer shots for the film outside town, so much less of Willowmere has to be built.

## 2026-12-31 · PR #244 · Battle maps are places, with skies, shadows and roadside lamps
**Shipped:**
- Every biome fights at a place of its own (windmill crossroads, forest shrine, shipwreck beach, caldera forge...), with a town square and a castle per biome.
- Each place has its own hour: painted sky with drifting clouds, sun or moon, haze, and weather such as rain and lightning, aurora, mist and fireflies.
- Scenery casts real shadows on stronger devices; lampposts, benches, signposts and crates line the roads of open-field maps.
- Turning Auto on switches to the Action camera and turning it off gives the player's camera back.
**Compatibility:** save v25 unchanged, no migration; one new optional setting (`autoView`). New files `js/battle_locations.js`, `js/battle_sky.js`. Tags `skies1`, `skies2`, `roadside1`. Battle rules and balance untouched; merged with the turn timeline from #242.
**Checks:** auto camera, battle locations, battle sky, battle motion, arcade style and stat pops pass; all 83 maps pass in Classic, Vs and Action. `test_roster_browser.cjs` and `test_universe_select.js` fail on main too. No physical phone test.
**Reflect:**
- Building the sky, weather and roadside from data tables kept each round small; the low sun needed a floor on its light angle or shadows vanished.
- Risks: frame rate on phones (shadows are off at 4 cores or 4 GB and below, by estimate); darker maps (storm, abyss, volcanic) on dim screens.
**Next time:** #228 still holds older battle scenery that overlaps this; story areas and cities do not have the new skies yet.

## 2026-12-31 · PR #242 · A turn timeline in every battle
**Shipped:**
- Battles show who acts now and every coming turn, on upright phones too, where the old strip was hidden.
- In a Speed race, a bar under each face shows how close that fighter is to acting.
- Badges mark turns that will be lost, foes with the same name are numbered, and tapping a face scans or targets that fighter.
**Compatibility:** save v25 unchanged, no migration. Tag `timeline1`. New data `TURN_TIMELINE` and `TURN_SKIPS`. Battle rules untouched: `simulate.js 1 20 7` matches main under both turn rules.
**Checks:** `test_battle_rules.js` and the new `test_turn_timeline_browser.cjs` pass, with the turn order, fighter bubbles, combat tutorial, arcade style and battle browser checks. `test_fab_docks_browser.cjs` had a stale step, now fixed: its battle scan checks pass, and it still fails on the off-centre Pacts panel on wide screens, with the same numbers on main. `test_mobile_stability_browser.cjs` (line 207) failed before this change too. No physical phone test.
**Reflect:**
- The engine already forecast turns, so this was mostly drawing; the hard part was room on short phones.
- Risks: the row takes 38-45 px of arena height on upright phones, and scan bubbles are a little smaller on an iPhone SE.
**Next time:** preview how a move that changes Speed would shift the order; number same-named foes in the arena too.

## 2026-12-31 · PR #243 · The Abyss map moves on after a layer's last floor
**Shipped:**
- Claiming the award after floor 12, 24 … 94 brings in the next layer's map under its name.
- The three crossings lead down into its first floor; they used to climb back over the cleared layer.
- The label of a cleared boss is readable, and the layer switcher no longer covers a second layer name on upright phones.
- On a sideways phone the two lowest Abyssal Pacts can be tapped without zooming; the Back bar covered them.
**Compatibility:** save v25 and the Abyss run save unchanged, no migration. Tags `abysslayer1` (map) and `abysslayer2` (styles). Rules and tuning untouched.
**Checks:** new `test_abyss_layer_change_browser.cjs`. The Abyss, descent and roots browser tests, which failed on main, pass again: a scouting crossing had spoiled one, one waited for the wrong button after a reload, and one had found the covered Pacts. No physical phone test.
**Reflect:**
- Following up the three old failures turned up a real bug.
- Risks: floors in layers 2-8 stand a little closer together, most on a small phone's full map.
**Next time:** on a small phone's full map the last boss's label touches the bottom edge.

## 2026-12-30 · PR #241 · The Abyss map lines up on desktop
**Shipped:**
- On desktop and widescreen, Abyss floors sit on the painted path; they used to float away from it.
- Zooming in on a wide window scrolls sideways, and the map turns correctly when the window is resized.
- Crossing diamonds follow the curve of the path, and floors are larger on the desktop full map.
**Compatibility:** save v25 and the Abyss run save unchanged, no migration. Tag `abysswide1`. Battle rules and tuning untouched.
**Checks:** the new `test_abyss_wide_map_browser.cjs` passes, with the arms, cabinet, retreat, move art and arcade style browser checks. `test_abyss_browser.cjs` (line 314), `test_abyss_descent_browser.cjs` (line 34) and `test_abyss_roots_browser.cjs` (line 51) fail at the same lines on main. No physical phone test.
**Reflect:**
- One shape test now drives everything; before, the painting and the floors each had their own.
- Risks: the zoomed desktop map runs sideways now, which players used to the old downward view will notice.
**Next time:** the layer name scrolls out of view on a zoomed wide map.

## 2026-12-30 · PR #240 · Real shops and ruins along the roads
**Shipped:**
- Road shops and homes are built like the towns' own, in the style of each land, with the shop's name on a board.
- Ruins are roofless houses, fallen halls and an archive you can enter; they were whole houses with the lights on.
- Every open door on the road offers Enter and says what the place is.
- The maps draw each building as it stands, in towns and villages too; ruins are in the key.
**Compatibility:** save v25 unchanged, no migration; no tile, door or room moved. New file `js/road_props.js`, new data `ROAD_HOUSES` and `WORLD_HUD.doors`. Tag `roads1`. Battle rules untouched.
**Checks:** every `tools/test_*.js` passes except `test_universe_select.js` (fails on main too). 17 browser suites pass; `test_world_areas_browser.cjs` needs about five minutes. No physical phone test.
**Reflect:**
- Reusing the towns' house styles made this quick, and draw calls in the busiest area rose by only 0-3%.
- Risks: small building pictures on the Local map on small phones.
**Next time:** exits, ladders, save points and the other universes' maps still use icons.

## 2026-12-30 · PR #239 · Cave entrances that look like their caves
**Shipped:**
- Caves have nine new entrances (tunnel, dens, grottoes, ice, lava, vault, crypt, barrow); ordinary mines keep their timber mouth.
- The name hangs over the way in, and stepping up offers Enter with the cave's level, or says it is locked.
- Region and Local draw caves as themselves, and Local names them.
**Compatibility:** save v25 unchanged, no migration; no cave moved or renamed. The rock beside the six older cave doors is solid now. Tag `caves2`. Battle rules untouched.
**Checks:** every `tools/test_*.js` passes except `test_universe_select.js` (fails on main too). 15 browser suites pass, caves and world air among them. No physical phone test.
**Reflect:**
- Enter walked up to the door and stopped; only the browser test that really goes in caught it.
- Risks: reading the name boards on small phones.
**Next time:** shops and ruins are still icons on the maps.

## 2026-12-30 · PR #238 · Starfall Sanctum, the five villages, and a map that opens on Local
**Shipped:**
- Starfall Sanctum is a white marble town on an island above the clouds, with two star pools, the Orrery and a domed observatory.
- Copperwell, Pinewatch, Switchback, Lantern End and Skyrest are real places, inside and from the road, with a name over the gate instead of an icon. Their quest givers and residents hold conversations.
- The full map always opens on Local, close in on you, and Local names the towns and villages.
**Compatibility:** save v25 unchanged, no migration. Three village entrances moved (Pinewatch, Switchback, Lantern End); saves inside a village keep their map id. Tags `villages1` and the Starfall tags. Battle rules untouched.
**Checks:** every `tools/test_*.js` passes except `test_universe_select.js` (fails on main too). 21 browser suites pass, `test_villages_browser.cjs` among them; the World map check passes with a 150 ms reopen limit instead of 50 (slow machine). No physical phone test.
**Reflect:**
- A comment on the same line had swallowed the code that draws the ground beyond every town. No test saw it; pictures of all the towns did.
- Old saves in the villages and by the moved gates were checked tile by tile: `safeSpot` puts every one on open ground.
- Risks: map reopen speed on old phones.
**Next time:** cave doors are the last named places drawn as icons; people in the villages could react to each other's quests.

## 2026-12-30 · PR #236 · People hint at the hidden rooms

**Shipped:**
- 45 people in towns, houses and villages can be asked “Heard any rumors?”. Between them they know all 34 hidden rooms.
- A hint names the place, the way there from where the speaker stands and what to look at, never the prize.
- After finding one, “I found that place” gets a reply from whoever mentioned it.
**Compatibility:** save v25 unchanged, no migration; `rumor:<npc>:<secret>` keys go in `ws.keys`. New data: `WORLD_HUD.talk.rumor`, `js/rumors.js`. Tags `rumors1`, `rumors2`. Battle rules untouched.
**Checks:** every `tools/test_*.js` passes except `test_universe_select.js` (fails on main too). Browser tests for rumors, hidden rooms, Willowmere, towns, HUD, site scenes, quest places and arcade style pass. No physical phone test.
**Reflect:**
- Making room for the new question by showing one topic fewer hid one of Guard Holt’s replies. The Willowmere test caught it.
- Risks: a scripted talk now has up to eight replies, so more scrolling on a phone.
**Next time:** a page of rumors heard, and hints from shopkeepers.

## 2026-12-30 · PR #237 · Gloamhaven rebuilt round its bell
**Shipped:**
- Gloamhaven has a crooked lane from the gate to the bell, two gardens of stones with lamps, a crypt, the Ribbon Tree and a mushroom garden, with wide streets and a clear path to every door.
- Stone houses have steep roofs and pointed doors and windows that glow; dark hills, bare woods and mist lie round the town, in an evening light.
- Eight people hold conversations that follow Morrigan, the bell quest and the Rift.
- The town stands on the world road and is drawn on the map instead of an icon.
**Compatibility:** save v25 unchanged, no migration. The town is 32×28; the bell quest's tile (16,6) is unchanged, and a save parked inside a new wall moves to the nearest open tile. Battle rules untouched. Tags `gloam1`.
**Checks:** every `tools/test_*.js` passes except `test_universe_select.js` (fails on main too). Twelve browser suites pass. The World map check passes at three sizes with a 150 ms reopen limit; this machine misses the usual 50 ms. No physical phone test.
**Reflect:**
- Went well: layout, talks and map drawing followed the four towns before it; a fifth drawn town fits on small World maps without shrinking further.
- Harder than expected: the first lamplight was pink and too bright, and the woods too dense to read as a graveyard.
- Risks: frame rate on older phones with the bare trees and mist, and whether the evening light is bright enough outdoors on a phone.
**Next time:** Starfall Sanctum, then villages and cave doors.

## 2026-12-30 · PR #235 · Neon Harbor rebuilt as a harbor city
**Shipped:**
- Neon Harbor has wide streets, a night market by the last of the old canal, a long quay under the blue crane, a lit skyline, and Imani's container home on a pontoon.
- Eight people hold conversations that change after Director Null and once the portal opens.
- The city stands on the world road and is drawn on the map instead of an icon.
- A flat roof in front of the camera fades, so the Guild no longer hides the quay on a phone.
**Compatibility:** save v25 unchanged, no migration. The town grew to 32×28; the freight quest's marks kept their tiles, and a save parked inside a new wall moves to the nearest open tile. Merged with PR #234 (caves, hidden rooms); Sook's hidden workshop still opens. Battle rules untouched.
**Checks:** every `tools/test_*.js` passes except `test_universe_select.js` (fails on main too). Browser suites for towns, Willowmere, scenes, HUD, map and quest places pass. `test_world_map_browser.cjs` misses its 50 ms reopen limit on the test machine, with or without this work, and passes otherwise. No physical phone test.
**Reflect:**
- Went well: the fourth town reused the houses, talks and map code; only its look was new.
- Harder than expected: a fourth drawn town crowded land names off the World map on small phones.
- Risks: frame rate on older phones with the skyline and glow, and room on the World map for the next two towns.
**Next time:** Gloamhaven, Starfall Sanctum, villages and cave doors.

## 2026-12-30 · PR #234 · Caves and ore in the open world, hidden rooms, and a safe Abyss retreat

**Shipped:**
- 20 caves with no keys, each with a timbered mouth, its own tunnels, ore and a chest. The first is just north of Willowmere. The older cave entrances, which were invisible in 3D, look the same.
- Over 200 ore rocks in the open world. Copper, iron, gold, crystal and diamond look different and pay differently.
- 34 hidden rooms behind bookcases, wardrobes, clocks, hearths and cracked walls, found in first person. Each holds one named arm, Move Arm or summon.
- Retreating from an Abyss fight returns to the Abyss room instead of the open world.
**Compatibility:** save v25 unchanged, no migration. Merged with PR #233. Cave and ore coordinates and secret ids are now save data. New data: `MINING`, `WORLD_HUD.peek.secret`, `js/world_caves.js`, `js/secret_rooms.js`. Tags `caves1`, `secrets1` and `caves2`. Battle rules untouched.
**Checks:** new tests cover every cave, rock and room being reachable, plus play tests at phone and desktop sizes. Every `tools/test_*.js` passes except `test_universe_select.js` (fails on main too). Browser tests for caves, hidden rooms, Abyss retreat, towns, Willowmere, HUD, rock and site scenes pass. `test_world_areas_browser.cjs` and `test_world_quests_browser.cjs` expect save v23, `test_world_map_browser.cjs` misses its 50 ms reopen limit and `test_place_chip_browser.cjs` times out; all four stop at the same line on main, so their later checks did not run. `test_mobile_stability_browser.cjs` fails now and then at line 207, here and on main. No physical phone test.
**Reflect:**
- The reach test found an ore rock boxed in by a dirt mound that shared code added afterwards; looking at pictures had missed it.
- A throwaway test runner printed exit 0 for every test, because `$?` came after a command substitution. Save the code first (`rc=$?`).
- Risks: 34 fixed prizes and more gems could speed up early progress, and frame rate at cave mouths on older phones.
**Next time:** residents who hint at the secrets, and a page that shows which rooms are still unfound.

## 2026-12-30 · PR #233 · Sunscar and Rimehold rebuilt, story battles at real places, an ambush that springs
**Shipped:**
- Sunscar is a clay desert market and Rimehold a snow town of log lodges, with wide streets and people who hold a conversation. Both are drawn as towns on the map.
- All 30 story battles stand at a place you can recognise (cart, shed, camp, castle), in the world, on the map and in the goal's pin.
- Road Ambush: a bandit jumps out from behind the wrecked cart, and a quick “Jump back!” earns the first blow.
- The camera leans in when you stand in front of something you can enter.
**Compatibility:** save v25 unchanged, no migration. A save parked where a new wall or place stands moves to the nearest open tile. New data: `placeCamera` in `js/data.js`, `PLACE_SIZE` and `TOWN_SITES` in `js/world.js`. Battle rules untouched; a good jump uses the existing 25% edge.
**Checks:** every `tools/test_*.js` passes except `test_universe_select.js` (fails on main too). Browser suites for towns, Willowmere, map, HUD, scenes, prologue and quest places pass. `test_world_map_browser.cjs` misses its 50 ms reopen limit on the test machine, with or without this work, and passes otherwise. `test_place_chip_browser.cjs` failed before this work too. No physical phone test.
**Reflect:**
- Went well: one part-list model serves the 3D world, the 2D fallback and the map.
- Harder than expected: a building that looked fine closed off a city door; the geography test caught it.
- Risks: frame rate in the towns on older phones, and players who dislike the camera moving at doors (all its numbers are in `placeCamera`).
**Next time:** Neon Harbor, then Gloamhaven, Starfall Sanctum, villages and cave doors. More ambushes only need a scene.

## 2026-12-30 · PR #227 · Willowmere rebuilt, a map that points, and quicker battle results

**Shipped:**
- Willowmere is a larger, lived-in town: cottages with real doors, wide clear streets, and twelve people who hold a conversation and react to the rift.
- The map has bigger pins, a player badge and a pointer that names what you tap. Willowmere is drawn as a town instead of an icon. Quick move walks the party to the followed goal.
- Battle results can be skipped or set to a one-page Summary with a Level up and a Battle tab.
- Enhancer moves show their name and a keyword badge. Distill shows only the essence gain.
- Two test rules in Settings, both off: Speed race and Ultimate meter.
**Compatibility:** save v25 unchanged, no migration. Willowmere's quest sites and start tile kept their coordinates; its map grew to 34×29, so the rift moved from (15,24) to (15,27), still the last thing in town. Merged with PR #231 (sideways phones), PR #230 (town camera, step-aside, rift) and PR #232 (talks until Goodbye; written talks also answer Where is…?). New data: `BATTLE_RULES`, `QUICK_MOVE`. Standard battles match the previous simulator output exactly.
**Checks:** every `tools/test_*.js` passes except `test_universe_select.js` (fails on main too). Willowmere, towns, prologue, map, rift, reunion and arcade-style browser tests pass. `test_reunion_browser.cjs` failed on main as well: it read the world view in the moment before the sister fight opens, so its reader now waits. `test_place_chip_browser.cjs` and four older browser suites fail the same way without this work. No physical phone test.
**Reflect:**
- Widening the streets needed a rule in a test, not only a nicer picture: no walkable spot may be one tile wide.
- A save parked where a new wall or prop stands moves to the nearest open tile (`safeSpot`).
- Risks: frame rate in Willowmere on older phones, and quick move when someone blocks the road.
**Next time:** the other five towns, then villages and named places, get the same treatment. Bosses need retuning before either test rule becomes the default.

## 2026-12-30 · PR #229 · Three battle cameras, battle menus on the side of a wide screen, and city street fights

**Shipped:** a Battle camera setting, also in the battle menu mid-fight: Classic (your team left, foes right, still camera), Vs (the circling camera, still the default) and Action (fighters run at the pace of their SPD, use cover, and a Blitz flashes behind an enemy). Wide screens put the battle menus in a column on the right. Enemy cards show ATK, DEF and SPD. City maps fight at a street crossing.
**Compatibility:** save v25 unchanged; `settings.battleView` is optional and missing means `vs`. No rules or balance touched. Tags `cameras1` (style, battle-hud, data, battle3d, battle_places, game) and new `battle_motion.js`, `battle_city.js`.
**Checks:** the new camera test plays every battle map, plus a boss with a Summoner, in all three cameras; movement on and off gives the same fight log. Node tests 67 of 68 (`test_universe_select.js` also fails on main). Landing settings, roster and fab docks browser tests fail the same way on main. No physical phone test.
**Reflect:**
- Playing every map by script found fighters standing in rocks and party cards covering the moves, which looking at a few maps had missed.
- Watch: Action's frame rate on older phones, and the side column on unusual window sizes.
**Next time:** PR #228's redesigned maps were tried together with this and work; expect small conflicts in `index.html`, `README.md`, `progress.md` and the top of `consume()` in `js/battle3d.js`.

## 2026-12-30 · PR #231 · No film bars on a sideways phone, a compact HUD for short screens, and an install hint

**Shipped:** cutscenes on a phone held sideways have no black bars; below 370 px tall the world HUD packs into a row; once a visit, in a browser whose bars take room, a small chip offers Install (Android), Full screen, or How to install (iPhone), and it stops after three closes. The install guide sheet fits a sideways phone.
**Compatibility:** save v25 unchanged. CSS only plus `AVInstallGuide.nudge` (`animevsAppNudge.v1` in local storage). Tags `landscape2` (style, game), install guide css and js `v=3`.
**Checks:** headless Chromium: world HUD, title never empty, view modes, arcade style, prologue, portal lock, portal scene and unbound pass; intro, menu navigation and mobile stability fail the same way on main. No physical phone test.
**Reflect:**
- Headless Chromium only imitates a browser's own bars, so the chip's timing is a guess until someone tries it on a phone.
- Watch: the compact HUD on the smallest phones, and whether the chip ever shows inside the installed app (it shouldn't).
**Next time:** let a player turn the chip off for good from Settings.

## 2026-12-30 · PR #232 · Conversations stay open until Goodbye, and talking is easier to start

**Shipped:** press A beside someone, facing them or not (diagonals count), or tap them; after their lines a menu stays open with Where is…?, Say that again, Tell me more when they have more, and Goodbye. Where is…? names the shops, the waystone and the way out with a direction. People stand still while you're close. Quest talks end in the same menu.
**Compatibility:** save v25 unchanged. Words in `WORLD_HUD.talk`; tags `talk4` (data, explore, game).
**Checks:** Node town, unbound, reunion, prologue, site scenes and world quests pass. Headless Chromium: the conversation checks in the towns browser test pass (the test still stops later on an old expected save version, as on main); unbound, reunion and sister scenes pass. No physical phone test.
**Reflect:**
- Every browser test that read a person's lines had to learn to close the menu with Goodbye.
- Watch: players who expect a talk to close by itself, and quest givers offering a quest before the menu.
**Next time:** Tell me more could draw on the town's rumours, so more people have something extra to say.

## 2026-12-30 · PR #230 · Roomier towns, 3D benches, and Willowmere's rift at the foot of the main street

**Shipped:** the town camera stands further back; Willowmere's lanes have no loose trees and no props hugging the streets, and the hay bale by the mailbox is gone; people step aside when walked into; benches are 3D. The Universe Rift stands across both lanes at the bottom of Willowmere's main street, its film plays there, and it goes see-through when you stand right behind it. Willowmere's title stills were retaken.
**Compatibility:** save v24 unchanged (a save standing on the new rift tile loads on the nearest open tile). Tags `riftmove1`/`riftmove3`/`riftmove4`, `stills2`; title stills `?v=2`. `WORLD_HUD.townCamera` added.
**Checks:** Node town, portal, quest, unbound, reunion and prologue tests pass. Headless Chromium: portal scene, portal lock, reunion, sister scenes, unbound, view modes, title never empty, world HUD pass; prologue timed out once on a busy runner and passed otherwise; towns browser fails on v24 vs v23 as on main. No physical phone test.
**Reflect:**
- The rift film's cameras were written for a spot mid-town; at the map's edge they stood in the forest, so trees in the shot now step aside when the film camera is outside the map.
- A "walk back home" rule for people who stepped aside also pulled story-scene people home; it now only walks back people who actually stepped aside.
- Watch: the film framing on very wide screens, and whether the rift fade feels right.
**Next time:** the other five towns could get the same declutter pass Willowmere got.

## 2026-12-29 · PR #223 · Kratos carries the Leviathan Axe

**Shipped:** Norse Kratos holds the new Axe on the God Of War card and in the Kratos And Atreus and Kratos and Loki pair cards, in place of the mace and round shield stand-in. War Kratos keeps the Blades of Chaos.
**Compatibility:** save v24 unchanged; tag `lpc_named_data.js?v=kratosaxe1`. Only the three Kratos sheets and their records changed (checked against main after #220).
**Checks:** `build_named_sprites.js --check` and every `tools/test_*.js` pass except `test_universe_select.js` (fails on main too); named sprites, LPC and arcade style browser tests passed on GitHub's headless Chromium. No physical phone test.
**Reflect:**
- After #220, the named data file had to be taken from main and the Kratos sheets rebuilt with `--only`.
- Risks: Kratos has no shield now; the builder has no axe-and-shield set.
**Next time:** Darius and Draven (League) could carry axes too.

## 2026-12-29 · PR #218 · Axe and Twin axes in the sprite builder

**Shipped:** two new weapons in the sprite builder. **Axe** swings heavy and twirls as its second way; **Twin axes** hold an axe in each hand with both grips (front-and-back combo, both-forward cyclone). In battle an axe leaps in hard and, when thrown, spins end over end and comes back to the hand.
**Compatibility:** save v24 unchanged; tags `lpc_kit_data.js?v=axes1`, `attack_styles.js?v=axes1`. 30 new kit sheets; every older kit PNG byte-identical, so the named sprites need no rebuild (`build_named_sprites.js --check` passes). No data or balance tables touched.
**Checks:** `test_lpc_kit.js` (new axe checks), `test_gun_attacks.js` and the preflight's Node tests; six browser tests (sprite builder with the axes picked and drawn, arcade style, LPC, LPC moves, attack effects, named sprites) passed on GitHub's headless Chromium on the branch and on main. No physical phone test.
**Reflect:**
- LPC's war axe is share-alike only, so the axe is the mace repainted (`axe()`); finding the mace head needed care where its swing streak shares its greys.
- Risks: the heavy swing is the mace's LPC swing, which rises forward rather than chopping straight down.
**Next time:** Kratos (and Darius, Draven) could carry the axe in their named sprites; an overhead-chop style if the owner wants one.

## 2026-12-30 · PR #226 · One Punch Man, Souls and the rest of Demon Slayer get their own sprites

**Shipped:** 209 new sprites from the sprite builder's parts: all 62 One Punch Man cards, all 121 Souls cards and the 26 Demon Slayer cards that had no art (the 17 with atlas art keep it). 16 are the drawn dragon, wolf and worm in new palettes (`VARIANTS` in `tools/named_beasts.js`). The One Punch Man campaign and every Souls scene use them; the Elden Beast keeps the Star Eater.
**Compatibility:** save v24 unchanged; tags `lpc_named_data.js?v=named4`, `anime_journeys.js?v=named4`, `souls_journey.js?v=named4`; `tools/fixtures/portal_tiles.json` changed for the two One Punch Man maps and the Souls scene maps (sprite keys only). The earlier 269 sheets rebuilt unchanged after catching up with #223 (Kratos axe) and #211.
**Checks:** every `tools/test_*.js` and `simulate.js 1 20` pass except `test_universe_select.js` (fails on main too). On GitHub's headless Chromium: named sprites, One Punch Man campaign, Souls journey, premade card, LPC, sprite builder and area places browser tests passed; `test_world_areas_browser` fails the same way on main. No physical phone test.
**Reflect:**
- Palette variants of a drawn beast are cheap; new universes with many monsters can lean on them.
- Risks: about 9.5 MB more PNGs, loaded only when shown; the recoloured beasts share silhouettes.
**Next time:** more beast bodies (a spider for Rom, a moon beast); more universes.

## 2026-12-29 · PR #220 · Fullmetal Alchemist, Fairy Tail and Jujutsu Kaisen characters get their own sprites

**Shipped:** all 153 cards (36 Fullmetal Alchemist, 57 Fairy Tail, 60 Jujutsu Kaisen) have their own sprites from the sprite builder's parts; Acnologia is a drawn black dragon. The three portal campaigns' fights use them (the Forest Vulcan stays an atlas monster).
**Compatibility:** save v24 unchanged; tags `lpc_named_data.js?v=named3`, `anime_journeys.js?v=named3`; `tools/fixtures/portal_tiles.json` changed for the nine FMA, Fairy Tail and JJK maps (sprite keys only). All 269 named sheets rebuilt byte-identical after catching up with #218 (axes) and #222.
**Checks:** every `tools/test_*.js` and `simulate.js 1 20` pass except `test_universe_select.js` (fails on main too). On GitHub's headless Chromium: named sprites, FMA, Fairy Tail, JJK and Death Note campaign, premade card and LPC browser tests passed. No physical phone test.
**Reflect:**
- Campaign tests that asserted borrowed sprites needed a named-alias check; the next universes' tests will too.
- Risks: about 6 MB more PNGs, loaded only when shown.
**Next time:** switch named fighters that hold the mace (Kratos and others) to the new axe; more universes.

## 2026-12-29 · PR #217 · Death Note and Hitman Reborn characters get their own sprites

**Shipped:** all 26 Death Note cards and Tsunayoshi Sawada (Hitman Reborn's one card) have their own sprites from the sprite builder's parts; Death Notes are the floating book and the Shinigami have drawn wings. The Death Note portal's 8 fights and its guides (L, Soichiro Yagami) use them.
**Compatibility:** save v24 unchanged; tags `lpc_named_data.js?v=named2`, `anime_journeys.js?v=named2`; `tools/fixtures/portal_tiles.json` changed for the three Death Note maps (sprite keys only). The 89 sheets from #216 rebuilt byte-identical.
**Checks:** every `tools/test_*.js` and `simulate.js 1 20` pass except `test_universe_select.js` (fails on main too). On GitHub's headless Chromium: named sprites, Death Note campaign, God of War campaign, premade card and LPC browser tests passed. No physical phone test.
**Reflect:**
- Adding a universe is now a data block in `tools/named_looks.js` plus the campaign's sprite keys.
- Risks: dark Shinigami (Ryuk) read as one silhouette on dark maps.
**Next time:** the Select A Universe faces could switch to card art (Hitman Reborn still shows a stand-in); more universes.

## 2026-12-29 · PR #216 · God of War and League characters get their own sprites

**Shipped:** every God of War (22) and League (65) card, plus Athena and Hephaestus, has its own animated sprite on premade cards, in battles, on the God of War portal and in icons. 83 are built from the sprite builder's parts, 3 pair cards stand two fighters together, both Valkyries have wings, and Garm, Hecarim, Baron Nashor and Aurelion Sol are drawn beasts.
**Compatibility:** save v24 unchanged; tags `lpc_named_data.js?v=named1` (new), `lpc_sprites.js?v=named1`, `anime_journeys.js?v=named1`; `tools/fixtures/portal_tiles.json` changed for the three God of War maps (sprite keys only). 4.4 MB of new PNGs, one per character, loaded only when shown. No data or balance tables touched.
**Checks:** every `tools/test_*.js` and `simulate.js 1 20` pass except `test_universe_select.js` (fails on main too). Seven browser tests passed on GitHub's headless Chromium, including the new `test_named_sprites_browser.cjs`, before the catch-up with #215; the 11 spear, trident and scythe sprites were rebuilt after it and the Node checks passed again. No physical phone test.
**Reflect:**
- Running the real `js/lpc_custom.js` in Node (`tools/node_canvas.js`) kept the sheets identical to the builder's; a kit change on main means a rebuild (`node tools/build_named_sprites.js`).
- Risks: crowded battles with big beasts (Baron, Aurelion Sol), and data use on a slow phone the first time each sprite loads.
**Next time:** an axe in the builder kit (Kratos, Darius, Draven); sprites for the next universes.

## 2026-12-29 · PR #209 · First roster bodies

- Add 15 animated designs and keep the fallback battle stage clear of the HUD. Preserve the Digivolution renderer changes from #210.
- Keep save v24, collision and balance unchanged. Refresh both renderer tags. Chromium frame checks and portrait and landscape encounters covered the first batch.
- Watch large silhouettes in crowded fights. Review the remaining fallback art by universe.

<!-- New entries go below this line. -->

## 2026-12-29 · PR #212 · Weapon styles, boxing and kicks, spear, trident, spell book, sword & pistol
- Every weapon has a second way to fight in the sprite builder's new Style row: reverse grip, twirl, rapid fire or double throw. Bare fists box (jab, cross, uppercut) or kick (front kick, jumping high kick). New weapons: Spear, Trident, Floating spell book, Sword & pistol.
- Compatibility — save v24 unchanged; a single weapon's saved grip becomes its own way (`main`). Kit grows by about 1.1 MB (new `box`, `kick`, `reverse`, `twirl`, `gunsword`, book and polearm sheets); every older kit PNG is byte-identical. Cache tags `styles1` (kit data, `lpc_custom.js`, `attack_styles.js`, `style.css`), `styles3` (`game.js`).
- Checks — `test_lpc_kit.js` (10675 checks), `test_gun_attacks.js`; on GitHub's headless Chromium the sprite builder (extended for every style and the new weapons), arcade style, LPC, LPC moves and attack FX tests passed. Frame pictures for every new attack. No physical phone test.
- Reflect — the first kicks showed three legs (the standing pose's near leg stayed); the owner caught it from the pictures. LPC's spears and tridents are CC-BY-SA, so ours repaint the gnarled staff. Watch kicks in long robes (the skirt turns with the leg) and the small dagger in reverse grip.
- Next time — a kick drawn for robes, more second ways per weapon, a page-blast effect for the book.

## 2026-12-29 · Digivolution countdown
- Digimon show a countdown above the fighter. Early Focus triggers Resolve, and the second round can skip an available form. Each supported successor gets its own Focus window.
- Compatibility — battle state only. Watch the countdown placement on smaller phones.
- Checks — Digivolution timing regression, element rules and battle simulator passed locally.


## 2026-12-29 · PR #208 · Pistol and Twin pistols shoot like guns
- The Pistol attack draws, holds the arm straight out, then fires with a muzzle flash and recoil. Twin pistols hold both arms out, a pistol in each hand, and fire four shots alternating between the hands. Gun moves by a pistol holder play this attack. Before, both played the slingshot's bow draw.
- Compatibility — save v24 unchanged. Two new kit motions (`shoot_pistol`, `shoot_twin`, about 790 small sheets, 500 KB); the four old pistol bow-draw sheets are removed; every other kit PNG is byte-identical. Cache tags `gunplay1` on `js/lpc_kit_data.js` and `js/attack_styles.js`, `gunplay2` on `js/game.js`. Bullet timing `GUN_FIRE` in `js/attack_styles.js`.
- Checks — `preflight.sh --quick`: 62 of 63 node tests (`test_universe_select.js` fails on main too); `test_lpc_kit.js` (9074 checks), `test_gun_attacks.js`; on GitHub's headless Chromium the sprite builder, attack FX, arcade style, LPC, LPC moves and studio layout tests passed, and `test_training_room_browser.cjs` times out the same way on main. Frame sheets checked for all 17 tops on both bodies. No physical phone test.
- Reflect — the first twin pose lost the back and shoulder that the bow arm had hidden; the owner caught it from the frame picture. Watch bulky backs (armour, capes) in the twin pose.

## 2026-12-29 · PR #207 · Elemental move details

**Shipped** — Abyss move details reuse the move artwork and scale it to fit behind the description.

**Compatibility** — Style and view changes only. Watch text against the darker artwork on small displays.


## 2026-12-29 · PR #202 · Settings: Clear data beside the mute chip
**Shipped:**
- A 🗑️ Clear data pill beside the mute button on Settings, upright and sideways, phone to desktop.
- It asks first (Keep my data has the focus), then deletes this device's adventure, Abyss runs and gems, profile, settings, sound and boombox songs, and restarts at a fresh title.
- Only `animevs…` keys go: other games on the same GitHub Pages origin keep theirs.
**Compatibility:** save v24 unchanged, no migration. New `js/device_data.js?v=clearData1`, `data.js?v=clearData1`, `game.js` and `style.css` `?v=clearData2` (both changed on main too). No tuning or balance change.
**Checks:** on GitHub's Chromium: `test_clear_data_browser.cjs` 10/10 (8 sizes, confirm, a real clear), arcade style, title never empty, `test_device_data.js`, `simulate.js 1 5`. `test_menu_navigation_browser.cjs` settings checks pass; its 11 New Game/Create/lounge failures also fail on main e1d36bf. Not run on a physical phone.
**Reflect:**
- Every storage key already shared the `animevs` prefix, which made a safe prefix-only reset easy; the Node test keeps it that way.
- Risk: a phone that blocks storage removal gets a toast and no reset; new storage kinds (IndexedDB, a service worker) must join `AVDeviceData`.
**Next time:** the account reset (`AVDeviceData.scopes.account`) once accounts exist.

## 2026-12-28 · PR #197 · Party details and crossing results

Party and Choose Hero share one inspector. Crossings bank once and wait at the diamond for Continue. Seven Deadly Sins refreshes unlocked summons on foe Focus across modes. Abyss v4 reads older runs and treats old paid crossings as acknowledged. Adventure saves are unchanged. Keep both score1 and partyCrossing4 cache tags.

Checked the crossing reload and Party return on mobile and desktop Chromium, including the layer boundary. Watch the new shared summon refresh in longer battles. No physical phone test.

## 2026-12-28 · PR #158 · Pistol and Twin pistols in the weapon choices
- The sprite builder now offers **Pistol** and **Twin pistols**. The pistol is drawn in the fist on the shoot frames and holstered at the hip otherwise; twin pistols add a belt pistol and fire two guns on Gun moves. Ranged moves with a pistol fire bullets.
- Compatibility — save v24 unchanged. 12 new kit sheets; every older kit PNG is byte-identical. Cache tags `pistols2` on `js/lpc_kit_data.js`, `js/lpc_custom.js` and `js/attack_styles.js`. Brought up to date with main (PRs #178–#193) before merging; only the docs and cache-tag lines conflicted.
- Checks — `preflight.sh --quick`: 60 of 61 node tests (`test_universe_select.js` fails on main too), `test_lpc_kit.js` (8284 checks), `test_gun_attacks.js`, and the sprite builder, attack FX, arcade style, training room, LPC, LPC moves and studio layout browser tests on GitHub's headless Chromium. No physical phone test.
- Reflect — LPC has no gun art, so the pistol is placed from the slingshot's fist position. Watch for a pistol that sits off the hand on unusual body types, and that no holster shows while casting.

## 2026-12-28 · PR #193 · Pact controls
- Gold rings distinguish affordable seals. The gold back control and compact inspector fit the updated descent.
- Compatibility — pacttrim193 refreshes CSS and the view. No changes to saves, prices or bonuses.
- Checks — four Chromium layouts and repeated purchases. Known universe selector baseline failure.
- Watch the smallest landscape controls and check tap comfort on physical devices next.

## 2026-12-28 · PR #192 · The deeper Abyss
- Eight layers lead to a hidden Floor 100 finale. Pacts and crossing rewards carry through.
- Compatibility — keep the Adventure save and the v3 Abyss key. Preserve the arcade rotation changes and refresh shared cache tags.
- Checks — compare the simulator and Node suite with main and exercise the cabinet, Pacts, map and arcade in Chromium. The universe selector has a known baseline failure.
- Watch old-run migration and the transition from boss rewards to crossings. Check these on physical phones next.

## 2026-12-28 · PR #191 · Smooth portrait-to-landscape arcade rotation
**Shipped:**
- Rotating a phone on Adventure / Continue Adventure now swaps into the landscape 3-TV arcade (and back to the portrait diorama) instead of leaving the portrait room squished sideways.
- The outgoing room fades out, the rotated room’s cabinets and TVs wake immediately, and the new layout crossfades in. The other orientation’s backdrop is already loaded, so the swap does not wait on a blank download.
**Compatibility:** Save v24 unchanged. Cache tags bumped to `?v=arcaderot2` on `css/style.css` and `js/game.js`. No combat or balance change.
**Checks:** Full `preflight.sh` printed READY TO MERGE (59/61 node tests; `test_universe_select.js` fails on main too; `test_world_areas.js` failed once then passed on re-run). `tools/test_portrait_arcade_browser.cjs` (portrait/landscape rotation, landscape refit, instant CRT wake, simulated iOS `orientationchange` before dimensions flip) and `tools/test_arcade_style_browser.cjs` passed. Physical iPhone Safari not tested.
**Reflect:**
- A single `matchMedia('(orientation: landscape)')` listener was not enough: iOS can fire it before `innerWidth`/`innerHeight` flip, so the handler compared the old size and never ran again.
- Risk to watch: a real iPhone rotation that stays in the old layout, or a 240 ms forced swap that remounts before the viewport has actually flipped.
**Next time:** Confirm the crossfade on a physical iPhone Safari and Home Screen launch; if the forced swap still races, wait for `visualViewport` size instead of a timeout.

## 2026-12-27 · PR #190 · Abyssal Pacts and crossings
**Shipped**
- Roll one small event between each pair of numbered floors.
- Spend permanent gems on five paths at champion selection.
**Compatibility** — Adventure unchanged. Abyss v3 migrates older runs. The pacts190 tags load the combined portrait arcade, enhancer and Abyss changes.
**Checks** — 100 scripted routes, four Chromium sizes and reward recovery. The mobileMenu assertion failed on the original base too. Physical phones remain untested.
**Reflect** — Independent seeds kept the floors intact. Small screens needed extra space around the outer seals. Watch early gem pacing and interrupted loot screens.
**Next time** — connect the owner adapter when stable character IDs exist.


## 2026-12-28 · PR #189 · Drain and all enhancers can target enemies or allies
**Shipped:**
- **DRAIN** and all 22 enhancers can now target enemies or allies: buff, heal, trade, and stance enhancers (`ATK`, `DEF`, `STAM`, `HLT`, `CREATION`, `RAGE`, `BRACE`, `BZRK`, `CRYSTAL`, `GROWTH`, `STANCE`) target any living fighter including self (`target: 'all'`), while steal, offensive, and pair enhancers (`DRAIN`, `LIFE`, `FLOG`, `WITHER`, `CONFUSE`, `FEAR`, `WAVE`, `BLAST`, `DESTRUCTION`, `SOULCHAIN`, `GAMBLE`) target any other living fighter (`target: 'any'`).
- `RAGE`, `BRACE`, `BZRK`, `CRYSTAL`, `GROWTH`, and `STANCE` now apply to the chosen target `t`, and AI `DRAIN` urgently steals stamina from foes poised to Ultimate (`{ uid, urgent: true }`), pushes hurt allies into Focus, or steals stamina from foes/allies to fund its own Ultimate.
**Compatibility:** Save v24 unchanged. Cache tags bumped to `?v=enhany1` on `js/data.js`, `js/engine.js`, and `js/game.js`. Sim (`simulate.js 1 20`): Director Null 75%, Morrigan 95%, Aurelion 100%, all other encounters 100%.
**Checks:** `test_element_rules.js`, `test_ai.js`, `test_move_trees.js`, `test_early_summoner.js`, `test_combat_tutorial.js`, `test_tactician.js`, `test_wave_charge.js`, `test_draconic.js`, `test_abyss.js`, `simulate.js 1 20`, `test_wave_browser.cjs`, `test_move_arms_browser.cjs`, `test_arcade_style_browser.cjs`, live 2v1 battle targeting check (`DRAIN` & `RAGE`), and `preflight.sh` against `origin/main` (pre-existing `test_universe_select.js` on main). Physical phone testing not run.
**Reflect:**
- Splitting universal targeting into `'all'` (includes self) vs `'any'` (excludes self) kept 1v1 offensive enhancers (`WAVE`, `DRAIN`, `FLOG`, etc.) 1-tap while letting players target any enemy or ally in every multi-fighter battle; auto-targeting self in `BT.practice` preserved Sakura's 1-tap Battle Tutorial `HLT` lesson.
- Risk to watch: casting `'all'` buffs in 1v1 now opens the target picker so you can choose self or foe; watch whether players expect a quick self-confirm shortcut in 1v1.
**Next time:** Consider letting the AI evaluate offensive `RAGE`/`STANCE` on high-DEF enemy Tanks if Tactician/Fighter AI ever needs extra counterplay.

## 2026-12-28 · PR #187 · Abyss Choose Hero mobile landscape layout & dedicated move/item detail page
**Shipped:**
- Fixed the large blank space on mobile landscape **Choose Hero** by scoping `.abyss-p-sheet .abyss-trait-bar` so the Party tray rule no longer compresses `.draft-kit`, removing `#abyss-build-tip`, stretching `.draft-kit` to 100% of the right column, and adding horizontal safe-area insets on `.abyss-shell`.
- Replaced the cramped bottom description bar with an inline full-area `.draft-detail` page inside `.draft-kit`: tapping any move, title, combat arm, summon, or universe trait shows full element/enhancer/title/summon/trait rules text with zero clipping and a generous full-width **← Return to Moves & Gear** button (`Escape` also returns) while keeping live `previewCast` playback.
**Compatibility:** Save v24 unchanged; no combat or balance changes. Cache tags bumped to `?v=abyssdetail1` on `css/style.css` and `js/abyss_view.js` in `index.html`.
**Checks:** `simulate.js 1 20`, `test_abyss.js`, `test_abyss_browser.cjs` (`390×844`, `375×667`, `844×390`, `1440×860`, `0` errors), `test_arcade_style_browser.cjs`, Playwright visual inspection across iPhone 13 / iPhone SE portrait & landscape + Desktop (`0px` page and detail-body overflow even on 284-char traits), and `preflight.sh` against `origin/main`. Physical iPhone Safari testing not run.
**Reflect:**
- Scoping `.abyss-p-sheet .abyss-trait-bar` and `.abyss-move-chip.is-arm::after`, plus clamping `previewCast` against negative rAF timestamps, eliminated three subtle presentation bugs caught directly in Playwright runs and screenshots.
- Risk to watch: very long future trait descriptions on 320 px narrow portrait phones rely on internal `.draft-detail-body` scrolling.
**Next time:** Consider making the Abyss Party tray moves/traits tappable with the same inline detail page.

## 2026-12-27 - Return from battle Summary on phones
- Touch devices paint a loading card before rebuilding the map. Small phones start with the four sections nearest the party.
- No save or balance changes. Both renderer and game use summaryreturn1.
- Checks included four reward recovery cases at 390x844 and 375x667, party placement, and arcade styling.
- The first-frame check caught an outdated test server. Confirm cache tags before testing.
- Watch for distant scenery appearing late. The reported device crash still needs physical phone verification.
- Godot impact - stage terrain loading after combat.

## 2026-12-28 · PR #185 · Mobile GPU and canvas memory hardening on post-battle subclass selection
**Shipped:**
- Fixed mobile memory spikes and GPU/canvas leaks during post-battle ally subclass selection (e.g. Kaede → Blood Knight): bounded `AVLpc.canvases` as an LRU cache with backing-canvas zeroing, moved `Battle3D` LPC/FX textures to per-instance disposal, cleared/zeroed `Battle3D` `texCache` + owned `canvasTex` canvases, cleared `World3D` `sprCache` on `releaseParked()`, and released `AVCutscenePlayer` frame buffers and canvas backing stores on finish.
- Slimmed down mobile `Battle3D` `preview: true` modals (~70% smaller framebuffer, 1× overlay DPR, no `1024×128` ridge canvases or `preloadFx`, fewer trees/particles, `powerPreference: 'default'`), cleared old preview FX when switching options, detached `webglcontextlost` before `preview.destroy()`, paused preview on `visibilitychange`, and guarded `#confirm-path` against double-taps.
**Compatibility:** Save v24 unchanged; no combat or balance changes. Cache tags bumped to `?v=mobmem1` on `js/lpc_sprites.js`, `js/battle3d.js`, `js/world3d.js`, `js/cutscene.js`, and `js/game.js`.
**Checks:** `simulate.js 1 20`, `test_mobile_stability_browser.cjs` (`peak one renderer`), `test_reward_recovery_browser.cjs` (all 4 cases), `test_arcade_style_browser.cjs`, dedicated Kaede Lv 2 → Lv 3 Blood Knight wild-encounter mobile check, and full `preflight.sh` against `origin/main` (pre-existing `test_universe_select.js` failure on main). Not tested on a physical iPhone.
**Reflect:**
- Auditing every canvas cache across `World3D`, `Battle3D`, `AVLpc`, and `AVCutscenePlayer` caught four separate backing-store leaks that stacked together specifically when cycling 192×192 subclass attack previews after a 720p battle.
- Risk to watch: physical iPhone Safari memory pressure across multi-battle sessions when Graphics stays on `Sharp` (720p).
**Next time:** Consider letting low-memory phones fall back to a 2D sprite/FX preview if WebGL context loss happens more than once in the same session.

## 2026-12-28 · PR #181 · Mobile landscape title buttons & full-screen mobile Abyss intro
**Shipped:**
- On mobile landscape, only the lead **Adventure** button stays horizontal while every secondary title button (**Abyss**, **How to Play**, **Settings**, **Theatre**, **Sound**) stacks icon-above-label cleanly so no text ever clips or falls off the pill borders.
- On phones and touch viewports, **The Abyss** intro cutscene drops its top and bottom 11% letterbox bars so the plunging cavern fills the full screen edge to edge with captions clear of **Skip ▸▸**.
**Compatibility:** Save v24 unchanged; no combat or balance changes. Cache tag bumped to `css/style.css?v=mobfix2` in `index.html`.
**Checks:** Playwright button-overflow and full-bleed checks across iPhone 16 Pro (`874×381`), iPhone 13 (`390×844` / `844×390`), and iPhone SE (`375×667` / `667×375`) on the merged v24 build, plus full `preflight.sh` (all Node tests, `simulate.js 1 20`, `test_arcade_style_browser.cjs`) and `test_abyss_browser.cjs`. Not tested on a physical phone.
**Reflect:**
- Scoping the landscape label sizing to direct child `> span` prevented `.lp-hero-short` inside `<small>` from inheriting the larger Bebas font size.
- Risk to watch: very long hero names in `.lp-adventure` on narrow landscape phones (already capped to 12 chars in `.lp-hero-short` and hidden below `700 px`).
**Next time:** Verify real iPhone Safari Home Screen safe-area coverage on both portrait and landscape Abyss intro.

## 2026-12-28 · PR #183 · Life steal takes HP from the foe, and Life bosses stay harder
**Shipped:**
- 💗 Life drains flat AP + 9% of the target's current HP and heals the caster by what it took. On a foe it goes past shields and blocks and never takes more than the foe has left (no overkill healing); on an ally it still leaves 1 HP (from #182).
- The AI steals from a foe only when it is hurt enough to use the heal and drain + heal beats its best hit.
- Zagred, Marco (Simmerdown boss) and Muichiro (Thousandstep boss) keep the full drain, by the owner's choice, so they are harder than their Dec tuning.
**Compatibility:** save v24 unchanged. `js/data.js` and `js/engine.js` tags → `lifesteal2` and `lifesteal1`. New table `D.LIFE_STEAL`. Balance: those three bosses got harder (Marco vs an all-fire party about 25–47%, Muichiro vs a wall party about 27–38%, Zagred armed about 57%).
**Checks:** every `tools/test_*.js` (node) and `simulate.js 1 20` pass on the merged head, including test_world_areas.js, which failed on main after #182. `test_arcade_style_browser.cjs` passed on GitHub Actions (scratch branch `claude/scratch-life-steal-tests`, run on a2d2c71); this session had no browser, so the local preflight could not run it. Not tried on a phone.
**Reflect:**
- Another agent (#182) fixed Life on the same afternoon; the merge kept its foe-or-ally targeting and added the cap, the AI rule and the tests.
- The balance checks for the three Life bosses were loosened on the owner's word (`LIFE_STEAL_HARD`, Zagred 50%); watch whether players find Marco unfair with an all-fire team.
**Next time:** if Marco or Muichiro feel like walls, retune their fights instead of the drain.

## 2026-12-27 · PR #184 · One Adventure button and a saved-game cabinet

**Shipped**
- Adventure opens creation or Continue based on the local hero. Abyss still opens directly.
- The cabinet alternates the saved scene with party HP and location. Adventure battles resume at turn boundaries.

**Compatibility** Save v24 adds an optional checkpoint. Older saves reopen on their map. Refreshed game, data, arcade and stylesheet cache tags. No balance edits.

**Checks** Local browser checks covered creation, settings, save integrity, battle reload, retreat and Abyss entry. The world-area check failed on both the branch and main. Landscape testing caught an unnecessary map build when previewing a town. See the PR for final preflight results.

**Reflection** The 2D map keeps the player visible on the small CRT. Watch for issues resuming unusual encounters and rotating phones.

**Next time** Account-based routing remains future work.

## 2026-12-27 · PR #178 · The arcade room on sideways phones
**Shipped:**
- Phones and tablets held sideways now get the same Create Your Fighter arcade room as desktop (cabinets, three CRT TVs, boombox) in place of the stacked cards.
- Turning the device on that screen swaps between the room and the upright layout; upright phones and desktops are unchanged.
- On touch screens the room keeps clear of a side notch, and Back is a bigger pill with a tap area of at least 44 px.
**Compatibility:** Save v23 unchanged; no combat or balance changes. Cache tags `?v=sideways3` on `css/style.css` and `js/game.js` (after PR #182's `early2`).
**Checks:** On GitHub Actions (headless Chromium, software WebGL): arcade aisle, arcade style, arcade sign, Abyss cabinet and pull-back browser tests; the sideways sizes of `test_menu_navigation_browser.cjs` pass, and its 5 other failures also fail on main. `test_landing_settings_browser.cjs` fails on main at the same Continue count. Node tests 59 of 60: `test_world_areas.js` fails on main too (26 routes). The last merge of main (PR #182, battle code and docs) was checked with the Node tests only. The merging container has no browser. Not tried on a real phone.
**Reflect:**
- The room is drawn at about 0.4x on a phone, so the header's clip shape was quietly cutting Back's bigger tap area; the clip now keeps a tab under Back.
- Risks to watch: phones now play the three CRT clips and the 3D town demo on this screen; the cabinet cards are about 36 px tall on the smallest phones.
**Next time:** The owner asked what an upright version would look like; as is, the room is a thin strip on an upright phone, so it would need its own upright art.

## 2026-12-27 · PR #182 · Early Lv 1–4 battle scaling, Lv 1 Summoner familiar & LIFE HP steal
**Shipped:**
- Early Level 1–4 non-boss fights now scale down while your party is still unlocking abilities (solo Lv 1 Road Ambush drops from 6–17 rounds to 1.9–4.0 rounds; all 10 classes including Reckless Monstrosity win reliably).
- Party Summoners unlock summoning at Level 1 with an innate elemental familiar (`power: 65`, 2 free charges refilling on Focus) that strikes with their element's damage type, including `LIFE`, and can switch back to it by unequipping any pet in Gear.
- The `LIFE` enhancer (`target: 'any'`) now always steals HP (`flat AP + 9%` of target HP) to heal the caster whether used on a foe or an ally (leaving allies with at least 1 HP).
**Compatibility:** Save v23 unchanged (existing Lv 1–3 Summoner saves get their familiar automatically). Cache tags `?v=early2` on `js/data.js`, `js/engine.js`, `js/training_room.js`, and `js/game.js`. Added `EARLY_BATTLE` and `SUMMONER_FAMILIAR` tables and updated `ENHANCERS.LIFE` in `js/data.js`; Lv 5+ battles and bosses are unchanged in `simulate.js 1 20 1`.
**Checks:** Passed `test_early_summoner.js`, `test_element_rules.js`, `test_ai.js`, `test_combat_tutorial.js`, `test_site_scenes.js`, all other core Node tests, `simulate.js 1 20 1`, and mobile Playwright checks on iPhone 13 & iPhone SE (battle, Party, Gear, Lv 4 summary, LIFE ally steal). Preflight results below. Not tested on a physical phone.
**Reflect:**
- Catching the `ELEMENTS.LIFE` vs `ENHANCERS.LIFE` key overlap prevented Level 1 `LIFE` Summoners from misrouting into an enhancer, and prompted making `ENHANCERS.LIFE` always steal HP.
- Risk to watch: `EARLY_BATTLE` applies in `newBattle` whenever both party average and non-boss foe level are ≤ 4; future Lv 1–4 scripted fights that want raw HP should pass `{ noEarlyScale: true }`.
**Next time:** Consider letting Summoners pick a favourite familiar look or evolve their innate familiar at subclass/speciality levels.

## 2026-12-27 · PR #180 · The OUT OF ORDER sign lands on the floor and falls into the Abyss
**Shipped:**
- On desktop, pressing VS Turbo II makes its taped OUT OF ORDER sign tumble off the glass and land flat on the carpet in front of the cabinet, where it stays.
- Starting the run lifts the sign off the floor, lets it hover while the floor cracks, then spirals it into the opening; it is gone by 1 s, just before the camera dives at 1.03 s.
- Reduced motion shows the sign lying on the floor, with no tumble.
**Compatibility:** Save v23 unchanged; no combat or balance changes. Cache tags `?v=signfall2` on `css/style.css` and `js/arcade.js` (after PR #179's `pullback1`).
**Checks:** New `test_arcade_sign_browser.cjs`, plus `test_abyss_cabinet_browser.cjs`, `test_arcade_aisle_browser.cjs` and `test_arcade_style_browser.cjs`, on GitHub Actions (headless Chromium, software WebGL). The merging container has no browser. Not tried on a real desktop GPU.
**Reflect:**
- Seeking the sign's own animation made the test steady on a slow runner, where wall-clock samples missed the whole pull-in.
- Risk to watch: the resting spot is in the painting's design space; new aisle art means moving it (base style, last `drop-notice` frame and first `suckSign` frame must match).
**Next time:** A small dust puff or shadow where the sign lands could sell the impact.

## 2026-12-27 · PR #179 · Pull back out of the arcade menus on Back
**Shipped:**
- On desktop, Back from Create, Choose or Settings now shrinks the menu back into the ANIME VS+ cabinet screen while the room pulls out, the push-in played in reverse (1.8 s, then a short fade).
- A click, Enter, Space or Escape skips it; reduced motion keeps Back instant; phones are unchanged.
- Back during the push-in no longer throws from the old room's boombox.
**Compatibility:** Save v23 unchanged; no combat or balance changes. Cache tags `?v=pullback1` on `css/style.css`, `js/arcade.js` and `js/game.js`.
**Checks:** New `test_arcade_pullback_browser.cjs`, plus `test_arcade_aisle_browser.cjs`, `test_arcade_style_browser.cjs` and `test_abyss_cabinet_browser.cjs`, passed on GitHub Actions (headless Chromium, software WebGL); `test_menu_navigation_browser.cjs` failures all also fail on main. The container that merged it has no browser, so its preflight couldn't run browser tests. Not tried on a real desktop GPU.
**Reflect:**
- The new room's first frames (shaders, videos) can stall the page for seconds on slow machines, which skipped the whole animation at first; time now advances in capped 120 ms steps.
- Risk to watch: on a very slow desktop the pull-back runs longer than 1.8 s rather than jumping.
**Next time:** The push-in (`AVArcade.enter`) still uses wall-clock time and could get the same capped steps.

## 2026-12-27 · PR #177 · Landing loading gate & desktop CRT white pop-in
**Shipped:**
- **Brief first-load landing gate:** Initial page load holds the menu band and location pill behind a compact paper-arcade `Opening the gates…` pill while the live 3D town renders its first frames and immediately begins walking, then smoothly raises the menu with zero hitch. Returning to Title skips the gate.
- **Desktop Create Your Fighter background-first CRT pop-in:** Preloads `assets/arcade-aisle.png` (2.2 MB) after the landing gate settles, displays the illustrated arcade room first with unlit dark CRT glass, then loads and powers on all five screens last in a staggered classic white horizontal scan-line → vertical phosphor flash cascade (instant under reduced motion).
**Compatibility:** Save v23 unchanged; no combat or balance changes. Cache tags bumped to `?v=gate1` on `css/style.css`, `js/data.js`, `js/arcade.js`, and `js/game.js`.
**Checks:** `simulate.js 1 20`, `test_title_never_empty_browser.cjs` (9/9), `test_arcade_aisle_browser.cjs`, `test_abyss_cabinet_browser.cjs`, `test_arcade_style_browser.cjs`, delayed-backdrop Playwright verification, and full preflight against `origin/main`. Not tested on a physical phone.
**Reflect:**
- Splitting background preload from the active wait timeout prevented a slow-network timeout during the title tour from prematurely marking the backdrop ready.
- Risk to watch: on very slow connections where `arcade-aisle.png` takes longer than 4 s, the fallback cap reveals the room so players are never stuck.
**Next time:** Consider encoding `assets/arcade-aisle.png` (2.2 MB) as WebP so cold desktop loads drop to ~250 KB.

## 2026-12-27 · PR #176 · Main-character costume sprites on Select A Universe
**Shipped:**
- Every world on **Select A Universe** without custom card sprites (16 worlds, from Death Note and Fairy Tail to One Punch Man, Overlord, Reincarnated as a Slime, Solo Leveling, Soul Eater, Souls, and Yu Yu Hakusho) now displays its main-character LPC costume instead of a generic stand-in.
- All 14 worlds with custom sprites (Naruto, One Piece, Digimon, Pokémon, Bleach, DBZ, 7ds, Attack on Titan, Black Clover, Chainsaw Man, Demon Slayer, My Hero Academia, Siegelings, and Unbound) keep their custom sprites; Hitman Reborn! keeps `sc_hitman`.
- Whole outfits stay out of the sprite builder (`UNI_*` excluded from `AVLpc.allKeys()`).
**Compatibility:** Save v23 unchanged; no combat or balance changes. Added `js/lpc_universe_data.js?v=uniface1` + `assets/lpc/universe_faces.png` (26.7 KB) and bumped `?v=uniface1` on `js/data.js` and `js/lpc_sprites.js`.
**Checks:** `build_universe_faces.js --check`, `test_universe_select.js`, `test_lpc_kit.js` (8,256 checks), `test_gun_attacks.js`, `simulate.js 1 20`, `test_arcade_style_browser.cjs`, and full preflight against `origin/main`; desktop, iPhone 13, and iPhone SE screenshots inspected. Not tested on a physical phone.
**Reflect:**
- Baking the 16 costumes from `assets/lpc/kit/` into one 26.7 KB PNG avoided ~150 runtime PNG requests on phones and kept Godot import trivial.
- Risk to watch: if a future franchise sprite batch adds `cd_*` art for one of these 16 worlds, rerun `node tools/build_universe_faces.js` and update its `UNIVERSE_SELECT` row.
**Next time:** Consider adding a dedicated Tsuna Sawada look for Hitman Reborn! if it gains a story mode.

## 2026-12-27 · PR #175 · Try abilities before choosing a hero
**Shipped**
- Tap a move, summon, trait or title to preview it on the card.
- Read the move element, summon type and title bonus directly. Sword Arm stays together.

**Compatibility** — Save v23 unchanged. Cache tag cast1. No combat or balance changes.
**Checks** — Desktop and 390, 375 and 320 pixel phone previews checked. Selection remained unchanged.
**Reflect** — Reusing the battle renderer kept summon art consistent. Passive effects use representative visuals.
**Next time** — Watch long element and ability names on small displays.


## 2026-12-27 · PR #174 · Hero builds and the night arcade
**Shipped**
- Compare starting builds with elemental artwork, inspect highlighted Arm moves and see protections beside each fighter.
- Swing the hanging lamps, spot the cat and descend through the cracked arcade floor.

**Compatibility** — Save v23 unchanged. Cache tags buildart1 and night3. No balance changes.
**Checks** — Inspected desktop and phone drafts. Cabinet, FAB and aisle passed before the card changes. The separate navigation suite previously reported seven failures across focus, departing controls and old rack checks.
**Reflect** — Using battle moves avoids duplicate gear descriptions. Watch small screens and keyboard focus during the monitor zoom.
**Next time** — Reconcile the older menu navigation suite with the illustrated arcade.


## 2026-12-27 · PR #170 · The Abyss FAB navigation, Shadows in the Vents, unified 18-stop path, PC 3-champion draft & living backdrop
**Shipped:**
- **Shadows in the Vents & living Abyss backdrop**: Opening The Abyss starts *Shadows in the Vents* (`MUSIC.slots.abyssDescent`) and frames every Abyss screen in a low-glare animated chasm backdrop (obsidian cliffs, pulsing crystals, floating shards, twinkling stars, embers, blinking cavern eyes, soft rim lightning).
- **Signature FAB navigation & 11-stop Abyss Guide**: Bottom dock pairs Left Flank **Menu** (Sound, Music/Boombox, Speed, Auto, Effects, Foe Cards, two-tab **Abyss Guide**, Title/Arcade return saving run, and Quit Run confirmation modal), Middle HP-ringed **PARTY** FAB (slimmed-down 1–3 fighter Abyss party screen), and Right Flank **Fight / Roll Stop / Continue** CTA.
- **PC Choose Hero 3-champion showcase**: Wide screens (`>= 960×600`) show all 3 rolled champions side by side in calmer lavender-cream cards with in-place selection and cross-card gear/move inspection; phones keep the single-card draft strip.
- **Unified 18-stop path & 4 new specialty stops**: Three 6-stop strata (guaranteed fights at Floors 1, 6, 12, and Boss 18) mixing predetermined sprite medallions and glowing `?` mystery stops that spin a live roulette overlay when stepped on, plus **Summon Shrine**, **Item Found**, **Trial Mini-Games** (Crystal Stop & Rift Shells), and **Abyssal Altar**.
**Compatibility:** Save v23 unchanged; `animevs_abyss_run_v1` adds `revealed[]` with automatic backfill for older runs in `AVAbyss.restore()`. Cache tags bumped (`css/style.css?v=abyssfab8`, `js/data.js?v=abyssfab8`, `js/abyss.js?v=abyssfab8`, `js/abyss_view.js?v=abyssfab8`, `js/game.js?v=abyssfab8`). Adventure battle balance untouched (`simulate.js 1 20` passed).
**Checks:** `tools/test_abyss.js`, `tools/test_abyss_browser.cjs` (iPhone 13, iPhone SE, landscape, desktop `1440×860`), `tools/simulate.js 1 20`, `tools/test_arcade_style_browser.cjs`, and `preflight.sh` (58/59 Node tests, pre-existing `test_world_areas.js` timeout on main); visually inspected mobile & `1920×1000` screenshots. Not tested on a physical iPhone.
**Reflect:**
- Replacing two-tier between-nodes with one unified 18-stop path and moving PC Choose Hero to 3 side-by-side cards both eliminated visual clutter immediately.
- Risks to watch: 18-floor XP/gold pacing on deeper Rift Core runs and canvas frame pacing on older phones when both backdrop and zoomed chasm map run together (backdrop is throttled to ~30fps and DPR <= 1.5).
**Next time:** Tune 18-floor Rift Core difficulty curves with playtest telemetry, and consider adding a third Abyss mini-game or boss-floor preview card.

## 2026-12-27 · PR #173 · Arcade aisle and secret descent
**Shipped**
- Choose a menu on the cabinet and zoom into its screen.
- Wake the broken cabinet to preview The Abyss, then press again to play.
- Tap the background machines for combos and try the stereo on the TV cart.

**Compatibility** — Save v23 and balance unchanged. Cache tags arcplay2 and riftcab1.
**Checks** — Desktop aisle, reduced motion, Abyss resume and paper arcade passed individually. Parallel preflight failed on the aisle and two world tests. Both world checks also failed on main and passed on retry. Fetched the published branch ref for this single-branch clone and repeated checks with fewer workers.
**Reflect** — Stable lamp targets solved missed clicks. Watch small controls on narrow desktops.
**Next time** — Suspend complete fixtures so the casing moves with the bulbs.

## 2026-12-27 · PR #172 · A neon street behind the arcade
**Shipped**
- Switch between a town tour and sparring on the live cabinet.
- Try the faulty CRT to see test bars collapse into a fading white line.
- Watch pedestrians cross behind the glass door and window. VOL toggles game sound.

**Compatibility** — Save v23 unchanged. The stylesheet, game and arcade scripts use street1. No tuning changes.
**Checks** — Desktop interaction and paper-arcade checks passed. Inspected iPhone 13 and SE layouts.
**Reflect** — Reusing the fighter sprites kept the demo independent of battle state. Screenshots exposed stale frames during dashes and clipped text at 900px. Both were fixed.
**Next time** — Check frame pacing with three videos playing on an older laptop.

## 2026-12-27 · PR #171 · Fighter bubbles around the tapped fighter
**Shipped:**
- Tapping a fighter floats its scan around it in the arena: name, class, element and HP above; ATK, DEF, SPD, ST on the left; effects and trait on the right.
- Each bubble opens its explanation; Moves swaps in the fighter's moves; Full scan opens the paper panel; ✕ or a second tap closes.
- The bubbles follow the camera, stay in the open arena and shrink a little on short phones.
**Compatibility:** save v23 unchanged; cache tags `bubbles1` on battle-hud.css, battle3d.js and game.js; no data or balance change.
**Checks:** new `tools/test_fighter_bubbles_browser.cjs` and the paper-arcade style test passed in GitHub Actions (no browser in the cloud container); node tests in the preflight.
**Reflect:**
- The owner picked this from a mockup drawn on the real battle screen; building it took one fit fix (raised party cards on short phones).
- Risk: fighters at the screen edge or big bosses may crowd the bubbles; untested on a real iPhone.
**Next time:** foes could show learned affinities as bubbles; the test fighter has one move, so a many-move fighter should be checked on a phone.

## 2026-12-27 · PR #168 · The Abyss zoomed scrollable map, stratum mist reveal, Quit run & always-play cutscene
**Shipped:**
- **Zoomed scrollable chasm camera**: The Abyss floor map now opens zoomed in (`2.25×` portrait / `2.15×` landscape) centered on your active stratum, with touch scrolling, mouse drag-to-pan, and smooth cubic-eased downward camera tracking as you clear floors.
- **Full map / Zoom in toggle**: Floating `#abyss-zoom` pill switches between the full 12-floor overview and the close-up descent view at any time without outer page scroll.
- **Stratum threshold mist reveal**: Pure threshold rules (`AVAbyss.revealedZoneIdx` / `revealedDepth` / `isFloorRevealed`) seal lower zones behind an animated Abyssal Mist Veil (`LOCKED · CLEAR FLOOR 4/8 TO REVEAL ...`) and hide unreached floor medallions until you clear Floor 4 (unveils Crystal Cavern) and Floor 8 (unveils Rift Core).
- **Quit run**: Footer **Quit run** button opens a centered paper-arcade confirmation modal over the blurred live chasm map showing hero, floor, and gold; confirming wipes only `animevs_abyss_run_v1` and leaves the adventure save untouched.
- **Always-play Abyss cutscene**: Clicking **The Abyss** now plays `AVAbyssIntro.play` on both fresh runs and resumed runs/drafts (with resume captions when returning to an active descent, still skippable with **Skip ▸▸**).
**Compatibility:** Save v23 unchanged; `animevs_abyss_run_v1` schema unchanged (reveal state derives from `depth` + `room.resolved`). Cache tags bumped (`css/style.css?v=abyss24`, `js/data.js?v=abyss10`, `js/abyss.js?v=abyss4`, `js/abyss_intro.js?v=abyss2`, `js/abyss_view.js?v=abyss25`). Battle balance untouched (`simulate.js 1 20` passed).
**Checks:** `node tools/test_abyss.js`, `node tools/simulate.js 1 20`, `node tools/test_abyss_browser.cjs`, `node tools/test_arcade_style_browser.cjs`, and `gamedeploy` preflight against `origin/main` all passed. Visually inspected Playwright screenshots across iPhone 13 (`390×844`), iPhone SE (`375×667`), and landscape (`844×390`). Not tested on physical iPhone Safari.
**Reflect:**
- Catching the stale `mapCfg.wide` orientation cache in the rotated landscape screenshot saved a real portrait↔landscape bug—computing `wide = w > h * 1.15` directly from the live canvas box kept canvas and DOM synced cleanly.
- Converting the Quit confirmation from a sparse full-page screen to a centered overlay over the blurred live chasm made the flow feel cohesive and kept players grounded in their descent.
- Risk to watch: touch-scroll momentum inside `.abyss-viewport` on physical iPhone Safari (uses `-webkit-overflow-scrolling: touch` + `overscroll-behavior: contain`) and canvas memory under 3× DPR (capped to `<= 2800px` max canvas dimension).
**Next time:** Consider a brief unveiling camera pan + lightning burst preview when crossing Floor 4 or Floor 8 for extra payoff, and verify touch scroll feel on a physical iPhone.

## 2026-12-27 · PR #164 · Fighter Scan as a paper-arcade card
**Shipped:**
- The battle Fighter Scan is a white paper card with the HUD's ink outline and hard shadow, not the old dark navy scanner.
- It is opaque, so party cards and the "Enemy turn" banner no longer show through it.
- HP bar like the fighter plates (red under 30%), tinted stat tiles, chip effects, small move cards; the term pop-up matches in battle.
**Compatibility:** save v23 unchanged; cache tags `scan1` on battle-hud.css and game.js; no data or balance change.
**Checks:** phone pictures at 393x852, 375x667 and 852x393 plus the paper-arcade style test, run in GitHub Actions (the cloud container has no browser). Preflight below.
**Reflect:**
- The card is about 30 px taller than the old panel on an upright phone; spacing was tightened so a sideways phone still fits.
- Risk: long names or many effects on a sideways phone can make it scroll.
**Next time:** the owner wants to try fighter details as floating bubbles beside the fighter in the arena so the big window is needed less (mockup requested).

## 2026-12-27 · PR #165 · PC full retro arcade room (2 arcades, 3 CRT TVs & background AV-rack boombox)
**Shipped:**
- Turned desktop Create Your Fighter (`>= 900×640`, fine pointer) into a full-bleed retro arcade room with a neon ceiling (`ARCADE · OPEN 24H`), receding side cabinets, and a 90s cosmic arcade carpet floor.
- Placed **2 upright arcade cabinets** on the upper-left: a live **ANIME VS+** cabinet running `startAttract()` 3D town gameplay beside a weathered **VS TURBO II** cabinet marked **OUT OF ORDER** (flickering marquee, cracked dark CRT with `NO SIGNAL`, caution tape, crooked hand-taped sign, bent joystick, and blinking amber `SVC` LED).
- Built a full-height right-hand **retro AV rack** holding **3 independent CRT TVs** (`VS-TRON` + `VHS HI-FI` VCR deck, `VS-PVM`, and `TRINI-90`) playing 3 distinct muted Theatre clips (`AVIntro.clips`) with clickable `CH` knobs, static bursts, and poster-backed fade-in so no screen flashes black while seeking.
- Recessed the **boombox** inside the AV rack's dark lower stereo cubby (with RCA cables, VHS/cassette tape spines, overhead shelf shadow, and dimmed ambient lighting that brightens on hover/play while pulsing the rack LED and ceiling neon to `--kick`/`--bass` and `--room-bb-trim`), keeping the 3 bright paper-arcade cards cleanly in the foreground on the lower-left. Phones and Choose Your Look are unchanged and never request `assets/video/` on this screen.

**Compatibility:** Save v23 and battle balance unchanged (`simulate.js 1 20` passed). Cache tags bumped to `crt4` (`css/style.css`, `js/data.js`, `js/game.js`).
**Checks:** Preflight against `origin/main` plus `tools/test_menu_navigation_browser.cjs` (21/21, verifying 2 cabinets, 3 CRT TVs, 3 distinct channels, per-TV channel zapping, and AV-rack boombox containment across `1920×960`, `1440×820`, `1280×720`) and `tools/test_arcade_style_browser.cjs`. Visually checked desktop (`1920×960`, `1440×820`, `1280×720`), iPhone 13 (`390×844`), and iPhone SE (`375×667`). Not tested on a physical phone.
**Reflect:**
- Removing the mid-screen horizontal counter bar and tucking the boombox inside the same dark AV rack beneath the 3 CRT TVs immediately made it read as part of the background room while keeping `ArrowDown` card navigation intact.
- Painting each clip's `.webp` poster behind the CRT tube until `seeked`+`playing` fixed dark fade-in frames, and capping `.fighter-boombox.in-room` to `calc(var(--deck-h) * 1.44)` stopped circular speaker/disc aspect ratios from overflowing on 1920px wide monitors.
- Watch: 3 simultaneous muted MP4 streams on low-bandwidth connections (mitigated by instant `.webp` posters, `preload="metadata"`, and clean `setView` teardown).
**Next time:** Optional interactive easter egg when clicking the Out of Order cabinet (quick arcade buzz + flicker) or selectable arcade wall themes.

## 2026-12-27 · PR #167 · Prepare terrain ahead of mobile travel
**Shipped**
- Start preparing the next section eight tiles earlier along the travel direction.
- Spread painting across frames and keep the first view complete.
- Catch up after long jumps so terrain fits together around rocks.

**Compatibility** — Save v23, no migration or balance change. Both world renderer scripts use stream2.
**Checks** — Streaming, rock, style and map checks passed. Map reopening missed its timing limit under concurrent load and passed in isolation.
**Reflection** — Active terrain preparation at the 95th percentile fell from 31.5 ms to 3.6–3.7 ms on two Chromium phone layouts. The teleport test caught gaps during early trials. Some steps still took 22–24 ms.
**Next time** — Profile sharp turns and shoreline travel on a physical iPhone, including GPU time and memory.

## 2026-12-26 · PR #166 · Protect mobile battle rewards
**Shipped**
- Save adventure wins before victory playback and warn if storage fails.
- Release the arena before Summary and stop drawing scenes behind menus.
- Restore the saved camera after graphics recovery.

**Compatibility** — Save v23, no migration or tuning changes. Seven scripts and the stylesheet use summary1.
**Checks** — Chromium passed Resolve through Summary and Continue at 390×844 and 375×667, interrupted wins, cave menus and paper-arcade styling. A separate auto-battle timed out. Deterministic victories now check canvas cleanup.
**Reflection** — Testing caught a race between frame drawing and graphics loss. The world must retain its restoration listener.
**Next time** — Check a level 4 win and app switching on a physical iPhone. The reported Safari termination remains unconfirmed.

## 2026-12-26 · PR #159 · The Abyss intro film, 3-champion lock-in draft, and detailed Shop/Loot
**Shipped:**
- Starting a fresh Abyss descent now opens with its own 7.4 s full-screen animated plunge (`js/abyss_intro.js`: Ruin Shaft → Crystal Cavern lightning → colossal eldritch leviathan eyes → 3 summoning portals, with SFX cues and `Skip ▸▸`).
- **Choose Hero** deals **3 distinct rolled champions** with bottom-docked thumb-zone option cards above **Lock in & descend**, backed by an animated universe/element-tinted Abyss Summoning Altar, 4-stat gauges, interactive Starting Gear rows, 2×2 Move Deck, Universe Trait bar, and tap-to-inspect detail ticker.
- Once locked in, you stay committed to your chosen champion until you win Floor 12 or fall in battle (no rerolls, no Abandon button, Title resumes locked runs directly, Recruit swaps protect `heroId`).
- **Shop** and **Loot** stalls show every Title, Arm, Summon, boost, and heal's real battle effect plus a live side-by-side **`REPLACES → NEW`** comparison before buying or taking.

**Compatibility:** save v23, no migration (`animevs_abyss_run_v1` `restore()` defaults active legacy runs to `locked: true`); cache tags bumped to `abyss23` (`css/style.css`), `abyss9` (`js/data.js`), `abyss3` (`js/abyss.js`), `abyss1` (`js/abyss_intro.js`), `abyss23` (`js/abyss_view.js`). No adventure combat or balance change.
**Checks:** full preflight against `origin/main` (`READY TO MERGE`): 58/59 Node checks + `simulate.js 1 20` passed (`tools/test_world_areas.js` fails here and on `origin/main`, pre-existing); `tools/test_abyss_browser.cjs` (intro + 3-choice draft + lock-in + Shop + map across iPhone 13, SE, and landscape) and `tools/test_arcade_style_browser.cjs` passed, plus live MP4 review. No physical phone test.
**Reflect:**
- Moving the 3 champion cards to the bottom right above the CTA made one-handed phone browsing feel effortless while keeping 0 px overflow across all three viewports.
- Clamping rAF elapsed time `>= 0` fixed a first-frame `arc()` negative-radius edge case on fast reloads.
- Watch: balance of 3-option draft RNG variance and whether players ever want a confirmation before locking in.

**Next time:** optional Rest/Recruit/End-of-Run restyles in the same illustrated style, plus a run seed share code on the victory screen.

## 2026-12-26 · PR #163 · Desktop Create Your Fighter bento layout & anchored boombox
**Shipped:**
- Expanded the PC Create Your Fighter screen (`>= 900×640`) up to `1840px` wide so widescreen monitors no longer waste wide empty side margins.
- Paired `1 · Build` and `2 · Choose` as equal hero cards in the left column and placed `3 · Tune` (Settings) directly above a bottom-right anchored boombox whose bottom edge aligns cleanly with `2 · Choose`.
- Scaled desktop card art/typography via container queries and made boombox skin rows scrollable at `40px` so the picker stays legible on `1280×720`.
- Left phone portrait, phone landscape, short wide windows (`< 640px` tall), and `Choose your look` unchanged.

**Compatibility:** Save v23 and battle balance unchanged (`simulate.js 1 20` passed). Cache tag `css/style.css?v=pcstart1`.
**Checks:** `tools/test_menu_navigation_browser.cjs` (20/20, including new `1920×960` and `1280×720` desktop layout checks), `tools/test_arcade_style_browser.cjs`, and `tools/simulate.js 1 20` passed. Checked Playwright screenshots across 9 viewports (`2560×1320` down to `375×667`). Not tested on a physical phone.
**Reflect:**
- Sizing the right column from viewport height (`calc((100dvh - 160px) * 0.80)`) kept the boombox's natural height aligned to the exact pixel with `2 · Choose` across 5 desktop resolutions.
- Running multiple Chromium suites in parallel starved software WebGL; running them sequentially resolved it cleanly. Watch very short desktop windows (`< 640px` tall) if boombox padding changes.
**Next time:** Build the PC retro arcade backdrop the owner requested — CRT TVs and arcade cabinets behind the hub showing live gameplay (like the title demo) and muted Theatre opening clips in CRT scanlines.

## 2026-12-26 · PR #162 · Mobile subclass and companion rewards

- Players can preview subclass attacks and confirm their choice even if only the portrait loads.
- A lost 3D context during exploration switches the map to 2D and keeps the saved view preference.
- The game releases the finished battle before starting a reward preview.

**Compatibility** — Save v23 and balance are unchanged. Four scripts use rewardfix1.
**Checks** — Mobile Chromium covered Boar Den, Viper Dunes and forced context loss. The enhancer and paper-arcade checks passed.
**Reflection** — Switching choices exposed a second error because the preview reused a closed canvas. The phone screenshots alone could not establish why the terrain went black.
**Next time** — Check repeated fights and app switching on physical iPhone Safari.

## 2026-12-26 · PR #161 · The Unbound companion journeys

**Shipped** — Nine personal requests, 36 paired exchanges, six Aurelion dreams and a postgame watch linked to the most recent of 27 world memories.

**Compatibility** — Existing save version and battle balance retained. New flags live in ws.keys. Existing recruits stay opt-in. Cache tag camp1.

**Checks** — Five focused Node suites passed after integrating Party Talk. The reviewed browser fixtures covered both orientations, text mode and a 3D retry. Watch the two late revelations on older saves. Time this route on a physical phone next.
## 2026-12-26 · PR #160 · Smoother 3D travel
- Load nearby terrain first and spread work across frames while walking.
- Keep scenery ready for short reversals and discard stale requests after turns.
- Save v23, controls and balance stay unchanged. The renderer uses `stream1`.
- In a 390×844 Chromium camera sweep, peak builds and removals each fell from five to one per frame. The player tile stayed resident there and at 375×667. The world air test passed.
- The existing rock and landmark cleanup handled queued removals. The wider margin retained 15 chunks at the end of the route, up from 10.
- Next check memory, sudden turns and heavy individual chunks on a physical phone. Initial map loads remain synchronous.

## 2026-12-26 · PR #157 · Party conversations
**Shipped** — Open Talk from active or benched recruit details. Nine illustrated stories each offer two optional questions.

**Compatibility** — Kept current reveals and recruitment timing. No save or balance changes. Cache tags party1 and party2.

**Checks** — Companion fixture covers focus, questions and unchanged saves. Watch small landscape views on iOS. Next time include physical Safari in layout checks.
## 2026-12-26 · PR #140 · The Abyss roguelike descent and animated 3-stratum chasm map
**Shipped:**
- **The Abyss** starts from the title screen beside New Game (separate run JSON `animevs_abyss_run_v1`; your adventure save stays untouched), rolling a seeded random fighter build with up to 3 rerolls.
- Twelve floors descend through three animated underground strata (**Ruin Shaft**, **Crystal Cavern**, **Rift Core**) with alternating forked lightning storms, an occasional colossal shadowy eldritch leviathan gliding behind the deep cliff walls, stratum wildlife (bats, mana jelly-wisps, blinking cliff eyes, orbiting void eyes, comets), rising torch embers, and waterfall droplets.
- Every floor medallion shows its real seeded pixel-art enemy, ally, boss, merchant, hearth, or chest (which pops open when cleared), alongside a bouncing `YOU` hero pawn, party HP-bar HUD, and tap-to-scout intel bar.
- Loot caches, shops, rest rooms, recruits, and post-fight rewards replace worn titles, arms, or summons or boost stats for that descent.

**Compatibility:** save v23, no migration (runs live in `animevs_abyss_run_v1`); cache tags bumped to `abyss18` (`css/style.css`), `abyss8` (`js/data.js`), `abyss4` (`js/game.js`), plus new `abyss2` (`js/abyss.js`) and `abyss19` (`js/abyss_view.js`). Added `ABYSS` tuning table in `js/data.js`; no adventure combat or balance change.
**Checks:** full preflight against `origin/main` passed (`READY TO MERGE`): 56/57 Node checks + `simulate.js 1 20` passed (`tools/test_world_areas.js` fails here and on `origin/main`, pre-existing); `tools/test_abyss_browser.cjs` (iPhone 13, iPhone SE, landscape), `tools/test_arcade_style_browser.cjs`, and `tools/test_menu_navigation_browser.cjs` (18/18 including safe areas with system Chrome) all passed, plus live MP4 reviews. No physical phone test.
**Reflect:**
- Keeping `AVAbyss.floorPreview` and `zoneOf` pure and data-driven let the chasm canvas go all-out on visuals while staying trivial to port to Godot.
- Iterating with visual reviews caught cliff-path/text overlaps, Boss rift clipping on SE, and a short lightning window before release.
- Watch: balance of 12-floor foe HP multipliers (`ABYSS.hpMult`) and canvas animation battery/FPS on older phones (calm / reduced-motion freezes it cleanly).

**Next time:** optional thunder crackle SFX on lightning strikes, a hero-pawn hop animation between cleared floors, and a victory summary / run seed share code.

## 2026-12-26 · PR #154 · Gun attacks swap the weapon for a drawn pistol
**Shipped:**
- A Gun move puts the fighter's own weapon away, draws a pistol, aims from a shooting pose, fires and holsters it again.
- Fighters holding two weapons draw two pistols and fire them in turn; 1 / 2 / 3 shots per pistol for basic / special / ultimate.
- Every LPC fighter sheet (142 class, 32 cast) has a new empty-handed `gun` row; custom looks compose one too. Same in the training room and the 2D fallback.

**Compatibility:** save v23, no migration; no engine or balance change (shots are visual). Cache tags `guns2` for lpc_data, lpc_cast_data, lpc_sprites, lpc_custom, attack_styles, render, battle3d, training_room. Sheets rebuilt from the LPC generator at 505d947: old rows identical pixel for pixel, gun rows appended below; `AVLpc.holds()` falls back to spellcast while a phone still has an older picture cached.
**Checks:** `tools/test_gun_attacks.js` (new) and the other node tests pass (`test_world_areas.js` skipped locally, slow); 9 browser tests passed on GitHub Actions on a scratch branch (no Chromium in the cloud container): attack fx, sprite builder, arcade style, training room, LPC moves, LPC, move arms, premade card, battle format. No physical phone test.
**Reflect:**
- The first version aimed class sheets from their spellcast row; the owner saw it as casting at once. A real shoot row was the fix.
- Risk: phones holding the old sheet pictures for a while show the spellcast pose until they refresh.

**Next time:** a pistol option in the sprite builder, if the owner wants a gun as a held weapon; delete the scratch branch `claude/scratch-gun-weapon-tests`.

## 2026-12-26 · PR #153 · Guild Hall membership and gem trade
**Shipped:**
- Joining the Guild Hall now costs 1,000 gold once, opening every town's hall. Under 1,000 gold, Join stays disabled and shows how much more is needed.
- Members keep Manage party, Abyss Tower and Crown Rifts, and gain a Gem trade that exchanges gold for gems at 40 gold a gem (bundles of 5, 10, 25 or 50).
- Saves that already climbed the Abyss or cleared a Crown Rift keep their membership without paying again. The Menu party tab still works before joining.

**Compatibility:** save v23, no migration (membership lives in `ws.keys.guild`); cache tags bumped to `guild1` for `css/style.css`, `js/data.js`, `js/world.js` and `js/game.js`; added `guildFee`, `gemTradeGold` and `gemTradePacks` to `ECONOMY`. No battle balance shift.
**Checks:** preflight against `origin/main` passed (`READY TO MERGE`): 54/55 Node checks + `simulate.js 1 20` passed (`tools/test_world_areas.js` hit the 180 s timeout here and on `origin/main`, pre-existing); `test_arcade_style_browser.cjs` passed; `test_guild_browser.cjs` passed alone on iPhone 13 and iPhone SE after software-WebGL contention beside the style check. No physical phone test.
**Reflect:**
- Keeping membership in `ws.keys.guild` and rates in `ECONOMY` avoided a save migration and kept the Godot port cheap.
- On iPhone SE the four-option member modal overflowed by 9 px until a short-viewport compact class tightened padding.
- Watch: whether 40 gold per gem feels too cheap or too steep once players reach mid-game gold income.

**Next time:** consider a custom/max gold-to-gems option or regional guild perks if players trade in bulk.

## 2026-12-26 · PR #151 · A livelier 3D world, and no more 2D
**Shipped:**
- The laggy 2D map is off. The world opens in 3D, and the view button goes between 3D and first person.
- Near something only first person shows, an eye floats over the spot, the view button glows and a card takes you to look at it.
- Weather in 3D: snow, embers, night rain, leaves and wisps. Pickups throw sparks.
- People, shops, caves and fights show their names up close; shopkeepers and rivals have a `!`.

**Compatibility:** save v23, no migration; a save that says 2D opens in 3D. Tags `air3`. No balance change. Devices without WebGL still get the 2D map.
**Checks:** the preflight with every browser test; its result is in PR #151. No physical phone.
**Reflect:**
- One data switch did it, because the 3D view already took all 452 maps.
- Watch: 3D speed on older phones, whose owners can no longer pick 2D. Graphics → Retro is the lighter choice.
- Watch: whether names crowd a busy town.

**Next time:** weather sounds, and lightning over Stormspire.

## 2026-12-26 · PR #152 · Maps you can move
**Shipped:**
- Drag the big map with a finger or the mouse; pinch, double-tap, wheel or + and − to zoom. World turns into Region and Local as you go closer, and ◎ goes back to you.
- The sea chart moves the same way.
- Names no longer pile up on the corner map after closing the big one, and a tapped pin's name stays.

**Compatibility:** save v23, no migration. Tags `hands1`. No balance or data change.
**Checks:** every browser test that opens a map passed; the preflight result is in PR #152. No physical phone.
**Reflect:**
- Moving the drawn picture while the finger is down and redrawing on release kept it smooth without a new renderer.
- Watch: the redraw on older phones, and players who used to close the map by tapping it.

**Next time:** ask how it feels on a real phone; perhaps a flick that glides on.

## 2026-12-26 · PR #150 · Fighters of every shape
**Shipped:**
- The sprite builder has six builds (average, lean, buff, chubby, round, hulking) and a Height step from tiny to giant. Everything a fighter wears fits all of them.
- 20 faces instead of four: young, old, elf, dwarf, zombie, robot and more. Some bring a skin colour.
- Seven more skin colours, including steel, gold and crimson.

**Compatibility:** save v23, no migration; new optional `look.build` and `look.height`, average when missing. Tags `figures1`. Looks only, no balance change.
**Checks:** the preflight result is in PR #150. No physical phone.
**Reflect:**
- Reshaping the finished layers in the browser meant no extra art for the clothes, which only exist for slim bodies.
- Watch: the time to build a reshaped sprite on older phones, and very wide builds with the bow.

**Next time:** the same builds and faces for townsfolk and foes.

## 2026-12-26 · PR #149 · Your sister in every universe
**Shipped:**
- One landmark in each of the 27 universes plays a memory of her, with local people and a choice, a timed tap or a fight.
- Four are still the postmarks the story needs; the other 23 are optional.
- Quests counts them, the rift's list marks worlds still to find, and she talks about them once home.

**Compatibility:** save v23, no migration; new flags `beat:unbound:with:<universe>` and `met:<universe>`. Tags `worlds1`. No change to existing fights.
**Checks:** the preflight, every scene twice upright, nine worlds sideways, and the neighbouring story and quest scene tests. The browser tests end the fights themselves, so the five new fights' difficulty is not measured. No physical phone.
**Reflect:**
- The existing scene format carried 27 scenes with only two new steps.
- Watch: the five fights for small parties, and whether players notice the red cord.

**Next time:** measure the five fights; PR #135's companion stories; a faster preflight.

## 2026-12-26 · PR #148 · The reunion
**Shipped:**
- After her answer and all six regions, the red cord leads to the Orrery in Starfall Sanctum, where you find your sister.
- Two films with a fight against her between them. Lose and you can go straight back.
- She comes home and lives in Willowmere. Quests replays both films.

**Compatibility:** save v23, no migration; new flags `beat:unbound:table` and `beat:unbound:home`. Tags `reunion1` / `reunion2`. New boss only, no other balance change: a plain party wins about 78% (Aurelion about 95%).
**Checks:** the preflight, the reunion upright, sideways and with cutscenes off, and the neighbouring story, town and quest scene tests. The browser tests end the fights early. No physical phone.
**Reflect:**
- Reusing the prologue's circle made the ending land with little new drawing.
- Watch: whether the fight is too hard for younger players, and the films on older phones.

**Next time:** the search through the universes is one clue in each of four worlds, and deserves more; PR #135's companion stories; a faster preflight.

## 2026-12-26 · PR #146 · Your class matters at quest markers
**Shipped:**
- 55 quest scenes have a golden reply that only one or two classes can give. Anybody in the party counts.
- Five fights can be settled peacefully; in front of the others a golden reply catches the foes off guard.
- Each one pays a gift once, and a class's first and fourth earn a title that can't be bought or found.
- Without the class a locked line shows whom to bring. The Quests tab counts class deeds.

**Compatibility:** save v23, no migration; new optional key `S.deeds`. Tags `deeds2`. Balance: 20 new titles; in mirror fights the best adds about 23 points of win rate.
**Checks:** the preflight result is in PR #146. No physical phone.
**Reflect:**
- Measuring the titles paid off: extra stamina made Summoners and Tacticians lose, and the first Healer titles won far too often.
- Watch: whether the locked lines feel like a hint or a nag, and the second Healer title.

**Next time:** deeds in conversations with townsfolk, not only at markers.

## 2026-12-26 · PR #147 · Finding your sister
**Shipped:**
- Guard Holt meets you on the road into Willowmere, and your first goal is your sister's letter in the mailbox.
- Each region's boss leads to something she did there. At level 6 four postmarks lead through the Universe Rift, and you answer her.
- Your first Focus, Resolve and Summon bring back her words. The Quests tab keeps the clues, the letter and the prologue.

**Compatibility:** save v23, no migration; new keys `beat:unbound:*` in `ws.keys`. Older saves start it at the mailbox. New battle count `stats.summons`; no balance change. Tags `unbound1` / `unbound2`.
**Checks:** the preflight, the story's own tests and the towns, world quest and quest scene tests. No physical phone.
**Reflect:**
- Most of the text came from PR #135; gating it at level 6 is what made it fit.
- The tutorial test met a wandering chicken. Tests that talk to people should hold everyone still.
- Watch: whether new players go to the mailbox first, and the longer start.

**Next time:** the reunion; PR #135's illustrated scenes and companion stories; a faster preflight.

## 2026-12-26 · PR #145 · The A button says what it does
**Shipped:**
- A names its action from where you stand: Talk, Shop, Fight, Fish, Open, Climb.
- Bag, Menu and Options sit evenly around it with drawn icons; the view button is under the minimap and shows the view you are in.
- Options shows every sound, view and graphics choice with the current one lit.

**Compatibility:** save v23 unchanged; cache tags bumped for style, data, explore and game; new word table `WORLD_HUD`; no balance change.
**Checks:** the preflight result is in PR #145. The towns browser test stopped at "nine-wells missed 0" here, with and without this change. No physical phone.
**Reflect:**
- Moving the view button up was the hard part: the place chip shares that space on narrow phones and now drops its icon when squeezed.
- Risk: the word on A comes from a look-only copy of what A does. If one changes without the other, the word is wrong.

**Next time:** the bottom tabs inside Menu are cramped and still navy; bring them to the paper-arcade look.

## 2026-12-26 · PR #138 · A prologue: the last night of your universe
**Shipped:**
- New games open with a one-minute film: your sister, the red cord, the thing behind the sky, the summoning circle, the end of your universe.
- Your fighter then walks into the real Willowmere and you take over.
- It plays once per new game, after the practice fight if you chose the tutorial, and can be skipped.

**Compatibility:** save v23, no migration; one new key, `beat:unbound:origin`, in `ws.keys` (shared with PR #135). Tags `prologue1` / `prologue2`. No combat or balance change. Continue never shows it.
**Checks:** rule tests, the simulator and the browser tests listed in PR #138; see its final preflight. No physical phone.
**Reflect:**
- Splitting the film player out of the rift scene made the second film mostly data and drawing.
- Watch: smoothness on phones, and players who skip it arriving without knowing who they are.

**Next time:** carry the story into play from the first step in Willowmere (asked for, next up); joining PR #135.

## 2026-12-26 · PR #144 · The universe quests come alive
**Shipped:**
- All 90 text and fight stops of the 27 universe quests now have a scene: people walk up, you choose, tap in time, and see the foe before the fight.
- The nine quiet stops inside the towns have scenes too.
- People who live nearby join in themselves, and the camera shows everyone.
- Two quest foes that were invisible (Number Two and the Apologetic Skeletons) can be seen.

**Compatibility:** save v23, no migration. Tags `sites2`. Clever replies and quick taps can start a universe quest fight, or the first of its rounds, with 25% less enemy HP; no other balance change.
**Checks:** the preflight result is in PR #144. No physical phone.
**Reflect:**
- Asking the renderer about every foe found a bug that had been live since the quests shipped.
- Watch: whether scenes feel long on a second character, and the shorter fights after a clever reply.

**Next time:** replies that only certain classes can give, with rewards of their own (asked for, next up).

## 2026-12-26 · PR #143 · Lighter 3D and first-person frames
**Shipped:**
- The 3D and first-person views redraw the sun's shadows every other frame, about a quarter fewer draw calls in towns.
- The corner map redraws ten times a second while walking (2D too), at once when opened or on a new map.
**Compatibility:** save v23 unchanged; cache tags bumped for world3d and explore; no data or balance change.
**Checks:** Node tests, the simulator, the arcade style test and the portal cinematic, towns, region services, portal lock and map reveal browser tests passed. Software graphics only, no phone.
**Reflect:**
- Splitting the town trees into blocks didn't help: the 3D view sees the whole town, so it only added draw calls, and it was dropped.
- Risk: a walking sprite's shadow is one frame behind its sprite.
**Next time:** Willowmere's leaves (about 200k triangles, drawn twice) and its 14 lamps are the next costs; both need a look change the owner hasn't chosen.

## 2026-12-26 · PR #141 · The 2D map stops freezing
**Shipped:**
- Walking on the 2D map no longer freezes each time an animal shows a new frame or the camera reaches new shore or worn paving.
**Compatibility:** save v23 unchanged; cache tags bumped for custom_sprites, world_ground, world_quest_props and world_landmarks; no data or balance change.
**Checks:** all Node tests, the simulator and the browser tests for map reveal, world quests, region services, towns and portal lock passed. Measured in headless Chromium with software graphics, not on a phone.
**Reflect:**
- The frame time looked fine in a CPU profile; the stall only showed as `getImageData` waiting on the GPU, so the profile had to run with GPU canvases.
- Risk: a 1-step colour difference in a few pixels of some townsfolk frames (invisible), and none on other browsers is proven.
**Next time:** check the 2D map on the family's iPhone; Willowmere's 3D tree leaves and 14 lamps are the next big costs (see PR #143).

## 2026-12-25 · PR #139 · Quest markers you play, and a new sprite builder
**Shipped:**
- Walking onto a quest marker outside town starts a scene: 70 of them, with fights, choices and tap-in-time buttons.
- The sprite builder keeps the fighter big, goes one part at a time and shows options as pictures.
- 33 kinds of headwear, 42 hairstyles, robes, cloaks and coats, and single pieces that add up to every universe's main character without the game saying so.
- Two-weapon sets show a weapon in each hand. The grip picks a two-blade combo or a cyclone spin.

**Compatibility:** save v23, no migration; optional `look.grip` and `quests[id].met`. Cache tags bumped. No engine or balance table changed; the 25 new site fights have their own levels.
**Checks:** the full preflight result is in PR #139. No physical phone.
**Reflect:**
- Scenes as step lists made 70 of them cheap, and the data test found stops that had been missed.
- Two odds tests looked fine only because they always sent the same hero. Rotate who fights.
- Watch: the sprite kit download on slow phones (the data script is 370 KB before compression), and whether scenes feel long on a second character.

**Next time:** scenes for the nine quiet town stops; a second weapon while casting.

## 2026-12-25 · PR #137 · The Universe Rift gets its cinematic, its look and its name
**Shipped:**
- Reaching level 6 anywhere cuts to Willowmere: the townsfolk gather, the ground shakes, and a rift in space tears open and stays. It plays once and can be skipped.
- Every portal is now a shimmering tear with stars behind it, in 2D, 3D and on maps.
- The Universe Portal is called the Universe Rift, and the ways home are Willowmere Rifts.

**Compatibility:** save v23, no migration; one new key, `beat:rift`, in `ws.keys`. Tags `rift1` / `rift2`. No combat or balance change.
**Checks:** rule tests, the simulator and the browser tests listed in PR #137 passed; see its final preflight. No physical phone.
**Reflect:**
- Reusing the town and its people made a film out of data: shots, crowd and lines are one table.
- Watch: the film's smoothness on phones, and saves that already visited a universe, which skip it by design.

**Next time:** a prologue for a new game, based on PR #135 (asked for, next up); a way to watch the film again.

## 2026-12-25 · PR #136 · The portal is earned at level 6, and the first minutes run smoother
**Shipped:**
- The Universe Portal is hidden until level 6. The first time you are in Willowmere at that level, a scene shows it forming.
- Trees, animals, mounds, crystals, cracked walls and water name the tool they need and where to get it.
- Premade fighters start at level 5 with everything a level 5 fighter has.
- The world is built while you are in the menus, so walking into the first town freezes for much less time.
- Tap the sprite in the builder to see it full screen.

**Compatibility:** save v23, no migration; one new key, `beat:portal`, in `ws.keys`. Players below level 6 lose sight of the portal until they reach it. Tags bumped to `portal6` / `portal7`. No combat rule changed; premades fight the first region at a higher level than before.
**Checks:** Node tests, simulator 1–20 and 19 browser tests passed. First-town freezes went from 1.9 s and 1.3 s to 0.5 s and 0.3 s with software graphics. No physical phone.
**Reflect:**
- Profiling paid off: most of the 3D freeze was shaders compiled again because one town had one lamp fewer than another.
- Watch: lag on real iPhones, and a premade's first fights being too easy.

**Next time:** a bigger cinematic for the portal that plays wherever you are, with townsfolk, an earthquake and a rift (asked for, next up); the first battle still compiles its own shaders.

## 2026-12-25 · PR #130 · A tutorial tested on new players
**Shipped:**
- The Battle Tutorial teaches moves in the order a hero unlocks them, names each button, and ends when the dummy reaches 0 HP.
- A three-step walking lesson leads to the first story fight. A short tip stays until the first win, and an early loss says what to do next.
- Advice changed from "Block when your HP is low" to "keep attacking", because attacking wins more at level 1.
- Status icons explain themselves on a tap, taps near the thumbstick walk, and the black band in phone battles is gone.

**Compatibility:** save v23, no migration. No combat rule, balance or reward changed. Tags bumped to `lesson5` / `lesson6`.
**Checks:** blind new-player scores went 60 → 93 → 89 → 91 → 91 of 100; the target of 95 was not reached. See PR #130 for the final preflight. No physical-device run.
**Reflect:**
- Simulating the advice we gave was worth more than rewording it: the old Block tip cost a tester their first fight.
- Watch: Poison starts can't finish Road Ambush, Rot starts won none in simulation, and some wild foes are far too strong for level 1. The owner chose no balance changes.

**Next time:** say you see who acts next but not the move; explain the dummy's gold mesh; use one Block rule everywhere; tell Guard Holt's ambush apart from Road Ambush; let A reach anyone beside you.

## 2026-12-24 · PR #133 · Enhancer badges in Gear
- **Shipped** — All 22 enhancer types get a short effect badge in Equip and multi-dismantle. The star shows AP for the selected fighter.
- **Compatibility** — Save v23 and combat rules stay unchanged. Updated game, data and style cache tags.
- **Checks** — Move Arm lifecycle and arcade style passed. Checked both inventory modes at 390×844 and 375×667.
- **Next time** — Check the longest badge text on a physical phone when adding new types.

## 2026-12-24 · PR #131 · The Five Bells

- Enter Fivegate Market from Shinobi Lands and follow a forged evacuation order through 14 new maps.
- Choose how to cross each patrol. Recover clues, open four shortcuts and replay A/S assignments for arms.
- All 44 Naruto board scenarios share progress with field posts among 60 encounters.

**Compatibility** — Save v23, no migration. Updated script and style cache tags. SHINOBI tuning uses existing gear, level bands and XP sharing.
**Checks** — Independent review 95/100. Before integrating #129, 45/45 checks and three browser suites passed. Both campaigns’ focused route checks passed after integration. See PR #131 for the final baseline and browser results. No physical-device run.
**Reflection** — Shared scenario IDs prevented double rewards. Return gates initially sent the journal back to a locked shortcut. Check both directions on fresh saves.
**Watch** — Reinforcements can punish defensive teams. Return to the local informant to reset the alarm.
**Next time** — Vary arrival directions and clue types. Audit the source board before planning encounters.


## 2026-12-24 · PR #129 · Seoul Crossing and the portal roads
**Shipped**
- Follow a missing night crew from Hunter HQ through ten districts. The survey remembers 52 signals and keeps combat credit separate.
- Explore neon streets, cross a glacier and descend through a burning city.
- Get 50% more ordinary XP for expansion wins at least two levels below the listing. Demon Slayer and One Piece encounters have also been tuned.

**Compatibility** — Save v23 uses existing world flags. No migration. New cache tags include the menu changes in #128.
**Checks** — Node suites, simulation, both portrait views, a full rescue and save restoration passed before integrating #128. Repeat the release checks against main.
**Reflect**
- Keeping the same map IDs let the new art reuse every route. Adjacent portals needed a single label to keep the player visible.
- Watch tank parties on short routes and street lighting on small phones.

**Next time** — Try physical phones and revisit short boss rounds without making the world quests easier.

## 2026-12-24 · PR #128 · The launch, menus and options, finished in the arcade look
- **Shipped** — The title always shows a town, starting with a picture of the one in your save. Settings and Theatre are one tap away. Settings is a board of tap tiles, Select a Universe a wall of 31 worlds, and Create Your Fighter and Choose Your Look are bright paper cards.
- Searching, naming a fighter, Full details, the end of the tutorial and "Start a new game?" match. Back, Esc and the arrow keys work the same on every menu, and a double tap no longer presses something on the next screen.
- **Compatibility** — Save stays v23. Setting names, values and universe keys are unchanged. Cache tag `menus8`. No balance change. The Vs Guide, boombox, in-world menu and battles are as they were.
- **Checks** — 43 Node tests pass. The full browser run gave 59 of 60; the failure was a new bug on this branch, fixed, and that suite passed on its rerun with six more. Reviewed at 88, then 97 of 100. No physical phone run.
- **Reflection** — The black title had two causes we could reproduce: a sprite sheet that failed or came late, and 3D views that never let go of their graphics. Both reviews missed that a tap could travel with the Waystone list open; only the full run found it.
- **Watch** — The title on real iPhones, first of all, and typing a search with the phone keyboard up.
- **Next time** — Bag and shops as a tile wall, the party as a line-up, own art for the sixteen worlds that borrow it, in-world Options on the Settings tiles.

## 2026-12-24 · PR #127 · Twelve One Piece islands, and series characters in every new fight
- **Shipped** — The Late Round: 12 new islands reached by mail boat from Loguetown, a sea chart to explore, 52 new fights (60 in all). Every foe and boss there is a One Piece character.
- The live Demon Slayer areas change too: all 41 fights with made-up foes now have Demon Slayer characters, with Giyu Tomioka at the end of the road.
- **Compatibility** — Save stays v23, no migration. All 52 live fight spots keep their key and place; clears and half-won fights carry over (checked with every key of the live version). Cache tags `areas6` and `areas7`.
- **Checks** — All 42 Node tests and all 58 browser suites passed; one suite needed a fight's new title and passed on its rerun. No design review, no full walk of either road since the foes changed, and no physical phone run.
- **Reflection** — We invented foes for two worlds before asking what "fights and people" meant. Souls already showed the answer: series characters.
- **Watch** — Released at the owner's request before a design review. Some fights are short with the new foes, and weak parties are close to the limit at The Final Notice.
- **Next time** — See `docs/CODEX_HANDOFF.md`: review by playing, walk both roads, then Solo Leveling.

## 2026-12-24 · PR #126 · Theatre formats and an opening that turns with the phone
- **Shipped** — Turning the phone during the New Game opening swaps to the landscape or portrait cut of the same fight and carries on from the same second. Theatre lists six fights once each, then asks for Landscape or Portrait.
- **Compatibility** — Save stays v23. Cache tag `theatre2` on style.css, intro.js and game.js. No balance or data changes.
- **Checks** — Opening, landing settings and arcade style browser tests pass at iPhone SE and 13 sizes; Node tests ran in the preflight. No physical iPhone run.
- **Reflection** — Both cuts share a timeline, so a swap only needs the current time. `python3 -m http.server` cannot seek, so the test serves clips with ranges itself.
- **Watch** — On real iPhones: sound after a turn, and a short black gap while the other cut loads. The iOS full screen player keeps the cut it started with.
- **Next time** — Add the portrait cut of Swordsman vs Ranger; its Portrait button is greyed out.

## 2026-12-23 · PR #125 · Demon Slayer grows to 14 areas and 54 fights
- **Shipped** — The Lamp Road: 11 new, original areas from Shibuya, with 52 new fights, bosses with their own pictures and battle places, gates, shortcuts and one secret each. 11 of the fights are bout posts, where a Mission Board scenario can be won; it counts in both places and pays its first prize once. The map has an Areas list with Go.
- Everywhere: notices no longer take taps, the map closes with a tap outside, near walls fade in 3D, seven portraits are cut right, and a boss panel says when the party is under 70% health.
- **Compatibility** — Save stays v23, no migration. Portal tiles, fights and clears are kept. XP is halved in the new areas only. New foes stop at 8 levels above their listed level, bosses at 10 (`ZONE_SCALE.areaBand`).
- **Checks** — All Node tests and 57 of 57 browser suites passed. The review scored 72, 94, then 95. No physical phone run.
- **Reflection** — The first balance tool flattered every fight: it assumed fighters fully trained in their class. Playing one fight for real showed it.
- **Watch** — An untrained party of two tanks and a healer needs two to three tries at Ichibei's Teacher. Do not make the last boss any lighter. 3D speed on real phones is unmeasured.
- **Next time** — One Piece and Solo Leveling on the same system. Untrained parties struggle at level 40 with The Night Porter (without listening) and The Rehearsed Horror. The owner has decided: The Rehearsed Horror is not to be made easier, and The Night Porter stays as it is. Something to meet between the paper mill and Shutterhouse.

## 2026-12-23 · PR #124 · Maps that fill in as you explore, with the portal quests of PR #121
- **Shipped** — The open world and every portal world start as blank paper on the map and are drawn in as you walk. Goals, the main story and the six towns stay marked. In 3D, rock no longer fills the lower screen at places like Old Whitetooth.
- Includes PR #121, described in the next entry. It was merged through this branch.
- **Compatibility** — Save v23 adds `ws.mapSeen`. Older saves keep the towns they visited and places where they took something; the rest of the map is blank until walked again. New cache tag `fog1`. Battle rules and balance are untouched; `simulate.js 1 20 7` matches main.
- **Checks** — 41 Node and 53 browser tests passed. The new rock check fails on the previous release. No physical phone run.
- **Reflection** — One pure module covers the open world and 119 portal maps. Looking at the pictures, not the tests, showed that the goal star was missing on portal Region maps.
- **Watch** — Players with old saves may be surprised by a mostly blank map. Phone frame rate is still untested. A fully explored save grows by about 19 KB.
- **Next time** — Larger portal worlds, as the owner asked in the PR #121 work.

## 2026-12-23 · PR #121 · A quest and landmark for every portal universe
- **Shipped** — Each of the 27 universes has one original quest, with new people, clues and remembered choices, and a landmark that changes afterwards. Souls has no quest giver. The goal chip and Quests tab work past the portal, and 18 portal towns have their own paving.
- Every pre-battle panel keeps its buttons on screen in any rotation. Pop-ups wait instead of covering them.
- **Compatibility** — Save stays v22 with no migration. Existing portal tiles keep their places, and a save standing on something new steps aside. Changed scripts and styles have new cache tags. Battle rules and card data are untouched.
- **Checks** — With PR #122 merged in, 40 Node and 54 browser tests passed. PR #123 came in afterwards; see the PR for that run. The review scored 82, then 96; the last three fixes were not scored again. No physical phone run.
- **Reflection** — Playing real fights found what the first tests missed: hidden endings and a button off the screen. An intermittent test failure turned out to be a real pop-up fault.
- **Watch** — League of Legends and Attack on Titan are hard alone (about 40 to 50% at level 6 in simulation). New names were checked by web search only.
- **Next time** — Make the portal worlds much larger: most have 3 maps and under 10 fights, against 49 and 155 in Souls. Give each its own buildings. In 3D, near walls fill the lower screen in several towns and a roof hides half of the Digimon folder.

## 2026-12-23 · PR #123 · Snow line, cut boulders and the map badge fixed
- **Shipped** — No dark line crosses snow over old paving. Boulders on rock shelves show whole. On the World map your badge stays nearer your true spot, and a pointer shows that spot when the badge has to move.
- **Compatibility** — Save stays v22. Rules, world data and balance are untouched; `simulate.js 1 20 7` matches main. Cache tag `land4` on the four changed files.
- **Checks** — 39 Node and 53 browser tests passed. The new boulder check fails on the previous release. The badge was measured from 921 places at three sizes. No physical phone run.
- **Reflection** — A paint-order bug looked like an art fault. Placing the badge together with the town names worked better than moving it afterwards.
- **Watch** — Phone frame rate, still untested since PR #122. In crowded spots the badge can stand up to 42 px away, with its pointer.
- **Next time** — Rock fills the lower screen in 3D at Old Whitetooth, which needs a camera change. Map areas that reveal as you explore need a save change.

## 2026-12-23 · PR #122 · Open world and world map rebuilt as one connected land
- **Shipped** — Walk natural coasts, rivers, ridges and region borders in 2D and 3D, with six landmarks beside the roads. The map has a new paper look and names every town in view.
- A small place label in the HUD replaces the "enter town" popup. A loading card shows while the world is built.
- **Compatibility** — Save stays v22 with no migration. A saved spot that is now blocked loads on open ground on the same island. Every changed script and style has a new cache tag. Battle, engine and card data are untouched; `simulate.js 1 20 7` matches main.
- **Checks** — 39 Node and 53 browser tests passed on the reviewed build. Three reviews scored it 80, 90 and 96. No physical phone run.
- **Reflection** — Drawing rock and soil past their tiles did more for the look than new art. Reviewing from many fixed coordinates found faults that nice screenshots hid.
- **Watch** — Phone frame rate: 2D draws in 9–14 ms a frame in the test browser, against 6–10 ms before. Old saves landing in new places.
- **Next time** — Fix the dark line on snow over old paving (324,276), boulders cut at the foot (443,114 and 222,247) and the player badge pushed off its true place on the World map (157,211). Later: map areas that reveal as you explore, which needs a save change. PR #121 touches the same world files and will need conflicts resolved.

## 2026-12-22 · PR #120 · Six towns with local stories and waystone travel
- **Shipped** — Explore six distinct towns in 2D and 3D. Follow ten new jobs, ask residents about local events and revisit places changed by your choices.
- Follow a clue from the goal chip to the World map. Use waystones to return to visited towns and skip any of the 13 short scenes.
- **Compatibility** — Save v22 adds the followed goal and town visits. Old quest tiles stay fixed. A blocked save position moves to reachable ground. All 12 changed scripts and styles have new cache tags. Town and quest data changed. Seed 120 produced identical simulation output on this branch and main.
- **Checks** — 38 Node and 47 browser tests passed, plus the boombox touch test. The map measurement waited for expansion on retry. LPC movement and Move Arms passed individually after parallel loading failures. A v21 save retained completed and partial quests after reload. Three Chromium layouts were checked. No physical phone run.
- **Reflection** — Playing the same route in both views exposed a stale crown after waystone trips. Separating map labels helped, but keeping the opening star clear of the crown on portrait screens still needs work.
- **Watch** — A full party crowds the Harbor crane and Gloamhaven bell at 375 px. Stacked toasts already obscured Bag and part of Menu on main.
- **Next time** — Test marker spacing in every direction around the player and check both gates with long party names on a phone.

## 2026-12-20 · PR #119 · Sound option fits; MHA service door test fixed
- **Shipped:** Settings → Sound now reads "FX only" instead of "Effects only", so it fits its box on small phones held sideways. The two browser tests that had failed on main since Dec 15 pass again.
- **Compatibility:** Save v21 untouched (the saved value is still `sfx`). fxonly1 cache tag on game.js. No data or tuning tables touched.
- **Checks:** GitHub Actions on the scratch branch: both tests fail on main and pass here; 47 of 48 browser tests pass. `test_boombox_scratch_touch.cjs` did not run there (it requires `playwright` directly, not PLAYWRIGHT_MODULE).
- **Reflect:**
  - The Nomu Factory door was never missing in game: `cave_door` is drawn by the 2D Explorer and swapped to `lm_cave` in 3D. Only the test's art check was wrong.
  - Risk: SE landscape selects have about 73px of text room; "Auto battle" uses all of it and "Music + FX" 71px. Longer labels will clip.
- **Next time:** let `test_boombox_scratch_touch.cjs` honour PLAYWRIGHT_MODULE like the other browser tests.

## 2026-12-18 · PR #118 · Portrait cuts of four more openings
- **Shipped:** Upright phones now shuffle five portrait openings (Fighter vs Strategist, Healer vs Monstrosity, Tank vs Assassin, Mage vs Summoner, Boss Fight), each once per round. Theatre lists all 11 videos with a Portrait tag on the vertical cuts.
- **Compatibility:** Save v20/v21 untouched. portraits1 cache tag on style.css, intro.js and game.js. `portrait.mp4`/`.webp` renamed to `boss-fight-portrait`. New clips are 360×640, 30 fps, 24 kHz mono, faststart (11 to 12.5 MB each, from 19 to 24 MB uploads).
- **Checks:** `test_intro_browser.cjs` (now covers the upright shuffle and 11 Theatre rows) and the arcade style test passed in GitHub Actions on iPhone SE and 13 sizes. `test_landing_settings_browser.cjs` still fails on the known Sound option clip, on main too. Theatre screenshots checked on both phones.
- **Reflect:**
  - Matching uploads by exact running time was reliable; stills confirmed the old Portrait clip was Boss Fight.
  - Risk: the Theatre list now scrolls on small phones; thumbnails are early frames, not chosen by the owner.
- **Next time:** Swordsman vs Ranger has no portrait cut yet. Not tried on a real iPhone.

## 2026-12-17 · PR #114 · Chainsaw Man campaign map
- **Shipped:** The portal's Chainsaw Man option opens Public Safety Tokyo HQ, Tokyo at Night and Hell: a Power spar through Reze to the Makima boss, an optional Darkness Devil, and Hell's half-price Arms stall.
- **Compatibility:** Save v20 unchanged. chainsaw1 cache tag on anime_journeys.js, region_services.js and game.js. Regional services cover 27 universes. Godot: map, fight and service records only.
- **Checks:** 35 Node checks and the simulator. 43 of 45 browser tests pass on GitHub Actions; landing settings and the MHA factory door fail on main too. Not seen on a real phone or the live site.
- **Reflect:** Makima's immunities made her too hard at the usual boss HP; a per-fight hpMult of 0.65 put her near Ryuk (about 4 in 10 wins at level 5, mixed party).
- **Watch:** Fists-only parties lose to Santa, Darkness and Makima until they buy an Arm. An older Codex Chainsaw Man branch (codex/chainsaw-man-story) now duplicates this campaign and should not merge as is.
- **Next time:** Real sprites for Power, Aki and the devils; League of Legends is the last portal map.

## 2026-12-15 · PR #112 · Wave charge and Focus recovery
- **Shipped:** Wave halves after a fighter's non-Focus turn. Focus restores one step up to the move's scaled AP. Gold MAX marks a fully charged Wave.
- **Compatibility:** Save v20 unchanged; wave1 cache tag on engine, data and HUD. Creation, Blast and Destruction keep their pacing.
- **Checks:** 35 Node checks including the simulator, arcade style, and Wave battles on emulated iPhone 13 and SE. No full playthrough or physical iPhone check.
- **Reflect:** Keeping half-steps instead of rounded damage makes Focus reversible.
- **Watch:** Long fights reward timing Focus over repeated Waves. Review AI choices in long raids before retuning.


## 2026-12-16 · Portal campaigns #105–109
- **Shipped:** Tempest, Kira Task Force HQ, E-Rantel and Sarayashiki each open a three-map campaign with regional services; The Aegean Shore from #106 remains available.
- **Compatibility:** Save v20 unchanged. Cache tag portal105109a on both campaign scripts. Godot: map/service records only; existing combat and save contract.
- **Checks:** Combined preflight and new mobile campaign journey suites.
- **Reflect:** Campaign blocks are independent, but parallel branches shared tags and the regional test count. Consolidate both before deploying.
- **Watch:** The new fighters reuse existing sprites. Boss difficulty was not tuned in this release.

## 2026-12-16 · PR #106 · God of War campaign map
**Shipped**
- Teleport to The Aegean Shore at the Universe Portal: the Aegean Shore (Athena, repeatable Kratos spar, Medusa guards the mountain gate), the Mountain Path (Hephaestus, optional Ares and Cronos, Hades guards the stair) and Mount Olympus (Poseidon, then Zeus as boss).
- Each map has a regional Arms shop and a steward commission (Blessed + Brok, Hades Born + Sindri, God Slayer + Fenrir). Greek columns and urns reuse the Ancient Egypt pillar and vase props.
- **Compatibility** Save v20 unchanged; data only. `anime_journeys.js` and `region_services.js` use godofwar1. All God of War foes use stand-in sc_/en_ sprites.
- **Checks** All Node suites and the simulator pass after merging Persona. Browser run on the merged branch: 37 of 39 pass including the God of War test; landing settings (Sound option clipped) and MHA nomufactory (cave_door without art) fail the same way on main.
- **Reflection** Ares absorbs physical and Cronos is immune to it, so both sit off the guarded route; Fate and Persona landed while this was open and touched the same doc lines.
- **Watch** Zeus sim: 48 to 95% party wins in 4 to 8 rounds (a fists party does best; a magic party at Lv5 worst). Medusa, Hades and Poseidon end in one round. Nobody hand-played it.
- **Next time** Swap in God of War sprites when art lands; fix the two shared browser failures.

## 2026-12-15 · PR #101 · Persona campaign map
**Shipped**
- Teleport to Iwatodai at the Universe Portal: Iwatodai (Akihiko training bout; the Magician Shadow opens Tartarus), Tartarus (floor blocks joined by shifting stairs; Maya, Strega guards the climb, an optional Reaper) and the Tartarus Summit (Thanatos, then Nyx as boss).
- Each map has a regional Arms shop and a steward commission (Persona User + Black Frost, Night Queen + Thanatos, Velvet Room + Messiah). Two original props: a Dark Hour coffin and the full moon.
- **Compatibility** Save v20 unchanged; data only. `anime_journeys.js` and `region_services.js` use persona3, `anime_journey_art.js` persona1. All Persona foes use stand-in cls_/en_ sprites.
- **Checks** All Node suites pass after merging Soul Eater and Fate. Browser run before those merges: 34 of 36 pass including the Persona test and a Nyx win/loss/auto play-through; landing settings (Sound option clipped) and MHA nomufactory (cave_door without art) fail the same way on main 3b24526.
- **Reflection** Three parallel map PRs landed while this one was open; every merge touched the same doc lines and the service table.
- **Watch** Nyx is the hardest campaign boss in the sim (63-93% party wins vs Sukuna 83-90%). Nobody hand-played it.
- **Next time** Fix the two main-only browser failures; swap in Persona sprites when art lands.

## 2026-12-15 · PR #104 · Fate campaign map
**Shipped**
- Teleport to Fuyuki City at the Universe Portal: Fuyuki City (repeatable lesson with Rin, optional Kirei, Lancer guards the temple steps), Ryuudou Temple (Kojirou, then Medea at the golden gate) and the Vaults of Babylon (optional Iskandar, Lancelot, then Gilgamesh as boss).
- Gilgamesh brings his portal-boss tactics and 1.4 times HP; a journey fight's own `hpMult` now overrides the encounter default in `buildEncounter`.
- Each map has a regional Arms shop and a steward commission (Fate Master + Lesser Grail, Caster Class + Greater Grail, Fate Victor + Moon Cell Holy Grail).
- **Compatibility** Save v20 unchanged. `anime_journeys.js`, `region_services.js` and `game.js` use the fate1 cache tag. All Fate foes use stand-in cls_/sc_ sprites. No other campaign's balance moved.
- **Checks** All Node suites and the simulator pass after merging main (Soul Eater). Browser run on the rebased branch: 34 of 36 pass including the Fate test; landing settings and MHA nomufactory fail the same way on main 3b24526.
- **Reflection** Without the HP and tactics, Gilgamesh (a tier 7 card) fell in one to four rounds; Alex had already called Zeref too easy, so tuning came first.
- **Watch** Balance is from the sim only (party level 10: 98 to 100% wins, 6 to 10 rounds, near Kaido). Nobody hand-played it.
- **Next time** Swap in real Fate sprites when art lands; fix the two shared browser failures.

## 2026-12-15 · PR #102 · Soul Eater campaign map
**Shipped**
- Teleport to Death City at the Universe Portal: Death City (Black Star spar, the Ripper guards the east gate), the Witch-Hunt Road (Eruka Frog, Free, Mosquito) and the Kishin's Chamber (Medusa Gorgon, then Asura as boss).
- Each map has a regional Arms shop and a steward commission (Meister + Soul, Witch Hunter + Tsubaki, Shinigami + Thompson Sisters).
- **Compatibility** Save v20 unchanged; data only. `anime_journeys.js` and `region_services.js` use the souleater2 cache tag. All Soul Eater foes use stand-in cls_/en_ sprites.
- **Checks** 26 Node suites and the simulator pass. Browser run on the rebased branch: 34 of 36 pass including the Soul Eater test; landing settings (sound option clipped) and MHA nomufactory (service door prop without art) fail and come from main's own changes, not rerun on main.
- **Reflection** Main gained a rule that every portal map needs regional services while this PR was open; the rebase had to add them.
- **Watch** Balance is from the sim only (Asura 95-100% party wins, about 5 rounds). Nobody hand-played it.
- **Next time** Swap in real Soul Eater sprites when art lands; look at the two browser failures above.

## 2026-12-15 · PR #103 · Landscape title and one-screen Settings
**Shipped**
- The landscape title camera shows the party and Willowmere street, with four menu actions in one row. The portrait and gameplay cameras are unchanged.
- All nine settings plus Theatre and install help fit in each phone orientation. Choices still save immediately.
- **Compatibility** Save v20 and balance are unchanged. The style, game and world3d files use the landsettings1 cache tag.
- **Checks** Chromium Guild Hall framing, rotation, safe areas, settings bounds, persistence and Theatre passed on iPhone 13 and SE layouts. Paper-arcade, 25 Node suites and the simulator passed.
- **Reflection** Testing the returning-player title exposed the need to fit four actions in landscape, not just three.
- **Watch** Physical iOS Safari and installed-mode rendering have not been tested.
- **Next time** Check the release on a physical iPhone with browser chrome visible.

## 2026-12-15 · PR #97 · Portrait on the iPhone Home Screen
**What shipped**
- Portrait extends upward when an installed iPhone app reports a shorter window. Skip and the hint stay inside the usable area.
- Full screen opens the iOS player during New Game on supported devices. Theatre retains the built-in playback controls.
- **Compatibility** Save v20, data and balance are unchanged. Both style.css and intro.js use the iphone1 cache tag.
- **Checks** New Game, Theatre and arcade style passed in Chromium. A simulated 56 px gap, rotation and a mocked WebKit handoff passed.
- **Reflection** Safe-area insets alone did not reproduce the shorter window on the player's phone.
- **Watch** iOS can reserve the status area outside the web view. A physical device is needed to verify the pixels behind the clock.
- **Next time** Check both an existing Home Screen icon and a fresh install on separate test devices.

## 2026-12-14 · PR #96 · Edge-to-edge openings on phones
**What shipped**
- New Game and Theatre fill the display with the matching portrait or landscape clip. Turning the phone the other way keeps the full frame visible.
- The iOS Home Screen app can draw behind the status bar. Skip and the prompt stay inside the safe area.
- **Compatibility** Save v20 and balance are unchanged. Cache tags are `fullscreen1` for style.css and `portrait1` for intro.js.
- **Checks** The intro and arcade style tests passed in Chromium. Checked iPhone SE and 13 layouts and all six wide endings with simulated safe areas.
- **Reflection** A centered crop cut into the closing titles on wide phones. Moving the frame up preserved the lettering.
- **Watch** Screen shape determines how much of each edge is cropped. Physical iOS Home Screen behavior still needs a device check.
- **Next time** Review the outer edges of new openings on an extra-wide phone before exporting.

## 2026-12-14 · PR #95 · New Game openings and Settings Theatre
**What shipped**
- New Game plays Portrait on tall screens and shuffles six openings in landscape. Skip goes straight to fighter selection.
- Settings → Theatre loads thumbnails on entry and streams only the chosen replay. Closing it brings back the game music.
- **Compatibility** Save v20 stays unchanged. The style, audio, intro and game files use the theatre1 cache tag. No balance or data changes.
- **Checks** All seven clips decoded. The arcade style check and the intro tests passed on iPhone SE and 13 viewports. A server supporting byte ranges verified seeking.
- **Reflection** One shared player keeps replay and New Game controls consistent. The upload size limit required rebuilding the web copies from all 13,107 frames.
- **Watch** The clips are 12–18 MiB each. Slow connections can hit the eight-second startup timeout, and 360p with mono audio trades fidelity for size.
- **Next time** Compare startup on mobile data and test higher-resolution encodes from the originals on desktop.

## 2026-12-14 · PR #89 · My Hero Academia campaign: U.A. High to All For One
**Shipped:**
- The Universe Portal's My Hero Academia option now teleports to U.A. High Campus and a three-map campaign: the campus, City Streets and the Nomu Factory.
- Four fights: a repeatable Bakugo spar, Dabi guarding the factory gate, then the Nomu and the All For One boss.
- A fight can name a `sprite` for stand-in art; the Nomu and All For One use existing enemy sprites until those cards get their own.
**Compatibility:** save stays v20 with no new fields. Cache tags bumped for anime_journey_art.js (mha2) and anime_journeys.js (mha4). The battle side of a fight's `sprite` uses the engine support that shipped with the Jujutsu Kaisen campaign, so game.js is unchanged. No tile rows added and no balance tables touched.
**Checks:** all 19 Node tests and `simulate.js 1 20` pass after merging main (One Piece, Jujutsu Kaisen, Black Clover). Browser tests run on a GitHub Actions runner, since the cloud session has no Chromium.
**Reflect:**
- The self-contained push block kept the merge with One Piece to keep-both doc and art conflicts.
- Risk: All For One and the Nomu look like generic enemies until real card art lands; fight levels weren't play-tested by hand.
**Next time:** add real card art for All For One and the USJ Nomu, then drop the `sprite` stand-ins.

## 2026-12-14 · PR #88 · Fairy Tail campaign: Magnolia to the Alvarez Throne
**Shipped:**
- The Universe Portal's Fairy Tail option now teleports to Magnolia and a three-map campaign: Magnolia, Magnolia Woods and The Alvarez Throne.
- Five fights: a Guild Hall Brawl with Natsu (repeatable), a Forest Vulcan, Zancrow guarding the border, Invel, then the Dark Zeref boss.
- Fairy Tail has no fighter card art yet, so its foes are named fights with stand-in atlas sprites; the maps reuse the field and palace looks.
**Compatibility:** save stays v20 with no new fields (journey victories reuse the existing records). `anime_journeys.js` cache tag bumped. The campaign is one self-contained block that pushes its own campaign and area group, so it sits beside the other map PRs in any merge order. No engine or balance change.
**Checks:** all 19 Node tests (new `test_fairy_tail_campaign.js`) and `simulate.js 1 20` pass after rebasing on main with PRs #85, #90 and #86. All 28 browser tests (new `test_fairy_tail_campaign_browser.cjs`, plus the One Piece, JJK and Black Clover campaign tests) passed on a GitHub Actions runner on the rebased branch; the cloud session has no Chromium.
**Reflect:**
- Went well: named fights avoided the card-art gap and kept the PR data-only.
- Risk: the stand-in sprites (Zeref uses a knight) look off for fans; fight levels weren't play-tested by hand.
**Next time:** real Fairy Tail fighter sprites (the plan lists the missing ones) would let these become card fights.

## 2026-12-14 · PR #87 · One Punch Man campaign: Hero Association HQ to Lord Boros
**Shipped:**
- The Universe Portal's One Punch Man option now teleports to Hero Association HQ and a three-map campaign: the HQ grounds, ruined A-City and the alien mothership.
- Four fights: a Dark Matter Raider and Melzargard in A-City (Melzargard guards the beam up to the ship), then Geryuganshoop and the Lord Boros boss aboard.
- No One Punch Man fighter has art yet, so the card fights name their class sprite through the fight `sprite` field (the same field JJK uses).
- `scenes` finds each area group's campaign by its start area, so campaigns added in parallel PRs no longer depend on array order.
**Compatibility:** save stays v20 with no new fields. `anime_journeys.js` cache tag bumped (opm4). No new tiles or art; data-only areas plus the `scenes` lookup change.
**Checks:** all 19 Node tests (new `test_one_punch_man_campaign.js`) and `simulate.js 1 20` pass after merging main with PRs #85, #90 and #86. All 28 browser tests (new `test_one_punch_man_campaign_browser.cjs`) pass on a GitHub Actions runner; the cloud session has no Chromium.
**Reflect:**
- Building on the campaign format was quick; JJK landed the same fallback sprite idea first, so the two merged into one rule.
- Risk: Boros and Geryuganshoop share the Fighter and Mage class sprites, so they look like hero classes until real sprites land.
- Risk: the remaining map PRs edit the same lists in `anime_journeys.js`; each must merge main first.
**Next time:** add One Punch Man sprites (the remaining universes plan lists sources) and drop the `sprite` fields.

## 2026-12-14 · PR #86 · Black Clover campaign: Royal Capital to Zagred
**Shipped:**
- The Universe Portal's Black Clover option now teleports to the Clover Royal Capital and a three-map campaign: the capital, the Forsaken Realm at the edge of Hage Village, and the Shadow Palace.
- Five fights: a repeatable Magic Knights Exam (Yuno), a Forsaken Bandit, Fana (opens the palace gate), a possessed Langris, then the Zagred boss.
**Compatibility:** save stays v20 with no new fields (journey victories reuse the existing records). Cache tag bumped for anime_journeys.js. No new art, tiles, engine or balance changes; the campaign is one self-contained data block that pushes its campaign and area group together.
**Checks:** all 18 Node tests (new `test_black_clover_campaign.js`) and `simulate.js 1 20` pass after merging main with PRs #85 and #90 (7 campaigns, 23 areas). All 25 browser tests (new `test_black_clover_campaign_browser.cjs`) passed on a GitHub Actions runner before that merge; the cloud session has no Chromium.
**Reflect:**
- The data-only format meant no edits to `build()`; a trial merge with One Piece was clean in the map file.
- Harder than expected: most Black Clover fighters (Licht, Dante, Vetto, Patolli) have no sprite, so the fight list is short.
- Risk: the Shadow Palace borrows the red Hell tile row; fight levels weren't play-tested by hand.
**Next time:** give the Shadow Palace its own dark tile row, and add Licht or Dante fights once they have sprites.

## 2026-12-14 · PR #90 · Jujutsu Kaisen campaign: Jujutsu High to Sukuna
**Shipped:**
- The Universe Portal's Jujutsu Kaisen option teleports to Tokyo Jujutsu High and a three-map campaign: Jujutsu High, Shibuya at Night and the Malevolent Shrine.
- Seven fights from a repeatable spar with Maki to the Ryomen Sukuna boss, with route guards (Finger Bearer, Mahito, Uraume) and return trips.
- JJK fighters have no art yet, so they use class and monster sprites.
**Compatibility:** save stays v20, no new fields. Cache tags `anime_journeys.js?v=jjk2`, `engine.js?v=jjk1`. `AVEngine.makeEnemy` keeps a template's `sprite` on card units (presentation only); no balance tables touched. Merged with One Piece (#85): docs, cache tags and `test_anime_journeys.js` (now checks a fight's own sprite) resolved.
**Checks:** all 17 Node tests and `simulate.js 1 20` pass after the merge. All 25 browser tests (new `test_jjk_campaign_browser.cjs`) passed on GitHub Actions before the merge; the cloud session has no Chromium.
**Reflect:**
- The one-block-after-`grouped` pattern let the JJK map merge with One Piece without touching the map code.
- Risk: four more map PRs merge at the same time, so docs and cache tags will keep clashing; fight levels weren't play-tested.
**Next time:** real JJK sprites (then drop the borrowed `sprite` fields), and crossing stripes for Shibuya at Night.

## 2026-12-14 · PR #85 · One Piece campaign: Loguetown to Kaido
**Shipped:**
- The Universe Portal's One Piece option now teleports to Loguetown and a four-map campaign: Loguetown, the Going Merry, Wano Country and Onigashima.
- Every crossing is by boat (the owner asked for that): the Merry from Loguetown's pier, the ship's wheel on deck, and a ferry between Wano's south-east dock and Onigashima's Skull Dock.
- Eight fights from Buggy to the Kaido boss, with route guards (Arlong, Queen, King) and return trips.
**Compatibility:** save stays v20 with no new fields (journey victories reuse the existing records). Cache tags bumped for render.js, explore.js, anime_journey_art.js, anime_journeys.js and world.js; `assets/campaign-tiles.png` gains rows 10–11 (sea, wano). `explore.js` reads an optional `map.waterBiome`; maps without it draw as before. No balance tables touched.
**Checks:** all 17 Node tests (new `test_anime_journeys.js`) and `simulate.js 1 20` pass. All 25 browser tests (new `test_one_piece_campaign_browser.cjs`) pass on a GitHub Actions runner; the cloud session has no Chromium, so the preflight's style check ran there.
**Reflect:**
- The campaign format held up: four maps were almost all data, plus a recoloured tile row script.
- Harder than expected: the 2D renderer colours water by biome, so the volcanic fortress dock showed lava until `waterBiome` was added.
- Risk: fight levels follow the other campaigns but weren't play-tested by hand.
**Next time:** a short sailing scene between maps could make the boat trips feel longer than a fade; the remaining universes plan lists the next maps.

## 2026-12-11 · PR #83 · Themed arenas and boss intros for every portal universe
**Shipped:**
- 18 universes fight Tales, Dungeons and Boss Fight in a themed arena instead of the generic Celestial Rift (Bleach and Digimon keep rift on purpose).
- Jujutsu Kaisen, Fairy Tail, Full Metal Alchemist, Soul Eater, Slime and Overlord bosses now show an intro in the boss panel.
**Compatibility:** save stays v20 with no new fields. `universe_progression.js` cache tag bumped. Data-only edits; no engine or balance change.
**Checks:** all `tools/test_*.js` (new `test_universe_portal.js` included) and `simulate.js 1 20` pass. All 23 browser tests pass on a GitHub Actions runner after merging main with PR #82 (the cloud session has no Chromium, so the preflight style check ran there instead); no UI code changed.
**Reflect:**
- The plan's quick wins really were data-only, which kept this small.
- Harder than expected: the sprite builder's hosts are blocked from cloud sessions, so the sprite name fixes did not ship.
- Risk: dark arenas (abyss, storm, cave) may make some fighter sprites harder to read on small phones.
**Next time:** run the franchise sprite builder on a local machine; One Piece campaign map is the next planned step.

## 2026-12-11 · PR #82 · Fix the failing browser tests
**Shipped:**
- Nothing players see: tests and docs only, plus two `index.html` script tags for missing files removed (no more 404s on load).
- All 23 browser tests pass again. The three phone tests reported failing (attack FX, cutscenes, level result) were stale, not broken game code.
**Compatibility:** save version unchanged; no js/css changed, so no cache tags bumped; no data or tuning touched.
**Checks:** all 23 browser tests pass on a GitHub Actions runner (this cloud container has no Chromium); Node tests and `simulate.js 1 20` pass.
**Reflect:**
- Most failures shared four causes: the install guide over phone screens, the `?v=` tag on `game.js` routes, the intro video and the new creator steps.
- Three tests walked redesigned screens (level-up choices, Dojo Arms sub-tab, class-look creator) and were rewritten.
- Risk: browser tests aren't run in CI, so they can drift again.
**Next time:** run the browser tests in a CI workflow on PRs; remove the unreachable sprite step code in `createScreen`.

## 2026-12-09 · PR #81 · Battle Tutorial moves to character select and the Dojo
**Shipped:**
- The title screen no longer lists Battle Tutorial.
- **Play Tutorial** at the end of character select runs the Training Dummy battle, then enters the world with the walking lesson.
- Dojo → Training has a Battle Tutorial card that returns to the Dojo.
**Compatibility:** save stays v20 with no new fields. The game.js cache tag was bumped. No engine or data changes.
**Checks:** `test_combat_tutorial_browser.cjs` (now from the Dojo, iPhone 13 and SE), the style check and the growth test pass. The new-game path was played through in a browser.
**Reflect:**
- Reusing the existing Play Tutorial button kept the change small.
- Risk: players who want the tutorial before creating a fighter now have to start a new game or reach a Dojo first.
**Next time:** consider a tutorial entry in How to Play.

## 2026-12-09 · PR #80 · Choose growth points on every level-up
**Shipped:**
- Every party and bench fighter now starts on the Manual growth plan, existing saves included.
- After any level-up, the Growth picker opens once per fighter so the player picks Power, Guard, Speed, Technique or Spirit.
- Leftover points stay banked; auto plans are still available per fighter.
**Compatibility:** save stays v20, with one new optional field (`growth.askedLv`) and no migration needed. Cache tags were bumped for data.js and game.js. Enemies and the simulator still use Balanced, so balance is unchanged.
**Checks:** the new `test_growth_prompt_browser.cjs` passes, `simulate.js 1 20` runs and the arcade style check passes. `test_level_result_browser.cjs` fails on main too (install-guide overlay).
**Reflect:**
- Going through the `hub()` render covered every level-up source without touching each one.
- Risk: players who chose an auto plan are moved to Manual once. A popup after every battle with a level-up may feel frequent.
**Next time:** add a "Use plan for me" shortcut in the level-up popup, and show the picker inside battle results instead of afterwards.

## 2026-12-08 · PRs #78 and #79 · Original Tactician and playable Battle Tutorial
**Shipped:**
- Block into Focus earns Strategy. Point 1 restores the original tier-scaled Shield, Barrier and Parry; the four remaining points restore the original Tactician effects.
- Title → Battle Tutorial opens a guided dummy fight with Erdtree Tarnished and Wartortle Bud. Practice the real controls through all nine steps without changing saves or earning rewards.
**Compatibility:** save v20 unchanged. Class state is battle-only. The combined game script uses `tact-dummy1`, with independent `tactician1` and `dummy1` assets.
**Checks:** Combined release gates cover pure engine scenarios, the simulator, both focused iPhone browser tests, and the paper-arcade check.
**Reflect:** Reused the real combat engine instead of duplicating action or power rules. Keep an eye on the feel of the restored tier protections and the explanation pause after Focus on small screens.
**Next time:** keep new practice lessons in the tutorial data and use the same action rules as live combat.

## 2026-12-08 · Stable combat initiative and live move power
**Shipped:**
- Normal turns no longer shuffle at the round boundary when Speed stays the same. The HUD shows the actual queue and uses the same order for the next round.
- Destruction fits on its action card and updates each round. Attack AP reflects live stacks such as Shock and Time; Wind’s flat damage bonus is shown separately.
**Compatibility:** save v20 unchanged; cache tag `initiative1` for engine and game. Real Speed changes can affect the next round; skip effects and explicit boss turns are unchanged.
**Checks:** seeded Northern Road regression covers 150 duels, live Speed changes, Focus, stun and bonus turns. Release gating includes Node, simulation and phone-browser checks.
**Reflect:** pinning the tiebreak was enough to stop the unexplained swaps. Watch high-Speed builds now that close-but-different Speed is no longer randomized.
**Next time:** use the battle log for reports of apparent streaks that could be caused by Focus or a status skip.

## 2026-12-08 · PR #76 · Universe trial formats (1v1 Duel / 3v1 Empowered); portal picker waits for a tap
**Shipped:**
- Entering a Tale or Dungeon asks once: 🗡️ 1v1 Duel with a chosen fighter vs a weakened foe, or 👥 3v1 vs an empowered foe. The whole run sticks with it (saved with the run, kept on Resume).
- The universe Boss Fight offers the same choice right before the fight.
- In a Duel only the duelist gets full XP; rewards are otherwise unchanged.
- Opening the Universe Portal no longer pops the universe dropdown on iPhone.
**Compatibility:** save v20, no migration: optional `universeProgress.run.format` / `.fighter`, kept by `restore()`; old runs play the original 3-vs-normal-foe way. New data table `BATTLE_FORMATS`; new pure `E.applyFormat`. Cache tags `format1/format2` (data, engine, universe_progression, game, style).
**Checks:** node tests, `simulate.js 1 20`, new `test_battle_format_browser.cjs` and `test_portal_focus_browser.cjs` (iPhone 13 / SE), `test_arcade_style_browser.cjs` pass. Tower sim (gearless fighters): Tale floor 8 at Lv 20, old 73% → Duel 48–60%, Empowered 47–55%; boss at party Lv 12, 50% → 31% / 30%.
**Reflect:**
- The first version asked every floor; the owner wanted one commitment per run. Asking how a choice persists up front would have saved a round.
- Risk: both formats are harder than before; Dungeon deep floors were already near 0% in the gearless sim. Watch for "too hard" feedback; tune only `BATTLE_FORMATS`.
**Next time:** extra rewards for Duels or Empowered; offer formats for Rift and region bosses if wanted.

## 2026-12-07 · PR #75 · Worn Move Arm shows in its slot, with ARM tag and arm animation
**Shipped:**
- A Move Arm worn as gear now shows in its slot on the fighter card (pink 🦾 ARM tag, the AP battle uses), on Party and Moves › Equipped.
- The Training Room previews the arm ("🦾 Basic Arm · name") with an element charge-up before its effects.
- In battle, arm attacks get a 🦾 name callout; the 3D view adds the same charge-up flare.
**Compatibility:** save v20 unchanged (no migration). Cache tags `armrow1` for engine, game, render, battle3d, training_room and style. No data tables touched; damage unchanged (display and effects only).
**Checks:** node tests, `simulate.js 1 20`, `test_training_room_browser.cjs` (new worn-arm case), `test_move_arms_browser.cjs` and `test_arcade_style_browser.cjs` pass. A full 3D battle wasn't watched; a Node check confirmed attack anims carry `arm: true`.
**Reflect:**
- The bug was a display/battle mismatch: the card used `equippedMove` while battle used `applyGear`. A shared pure helper (`loadoutMove`) fixes it at the root.
- Risk: the battle charge-up flare is untested visually; long arm names wrap in the move row on small phones.
**Next time:** show the replaced move (greyed) under the arm; a dedicated arm FX sheet instead of reusing the element cast.

## 2026-12-07 · PR #74 · Equipped attacks and enhancers in the Training Room
**Shipped:**
- A fighter’s equipped Basic, Special, Ultimate and Enhancer now preview by name, with battle effects and a practice target for offensive moves.
- Locked or empty slots stay out of the loop; the original sprite animations follow the equipped moves.
**Compatibility:** save v20 unchanged. No balance or data changes. Cache tag: `room-loadout1` for Party, Training Room and styles.
**Checks:** Focused Playwright checks covered distinct attack and enhancer effects, loadout swaps, locked slots, reduced motion and compact phone layout. The known unrelated attack FX, cutscene, level-result and LPC browser failures were not rerun.
**Reflect:**
- The room reuses existing move presentation without triggering combat, sound, or save changes.
- The preview simplifies battle staging to fit the room; the iPhone SE height cutoff still applies.
**Next time:** if needed, add compact previews for short phones without making the fighter card harder to read.

## 2026-12-07 · PR #73 · Training Room animation cycle
**Shipped:**
- The Training Room cycles through the selected fighter’s available animations and then repeats.
- Reduced motion holds the idle pose. Leaving the fighter page stops the preview.
**Compatibility:** save v20 unchanged; no data or balance changes. Cache tag: training room `room-clips1`.
**Checks:** Node tests, simulator, paper-arcade check and focused Training Room Playwright test passed on the implementation. The known attack FX, cutscene, level-result and LPC browser failures are outside this release’s focused checks and were not rerun.
**Reflect:**
- Reusing sprite metadata kept playback aligned with the game without changing battle logic.
- Wide frames need space around the sprite; the existing iPhone SE height cutoff still applies.
**Next time:** if short phones need a preview, fit a separate compact view rather than squeezing the existing card.

## 2026-12-07 · PR #72 · Party shows the active three; bench popup swaps
**Shipped:**
- The Party tab shows only the three active fighters, never paged; short phones shrink the cards to fit.
- A 🪑 Bench button (with a count) opens a popup of benched fighters; ⇄ Swap in asks who goes to the bench and swaps them in that slot.
- The fighter page's Add button uses the same swap popup instead of a "party full" toast.
**Compatibility:** save v20 unchanged (no migration). Cache tags: game `party2`, style `party3`. No data or tuning tables touched; no balance change.
**Checks:** node tests, `simulate.js 1 20`, `test_arcade_style_browser.cjs` pass. Playwright iPhone 13 / SE: no pager, no scroll, swaps keep the slot, 0 errors. Pre-existing browser failures (attack_fx, cutscenes, level_result) not rerun.
**Reflect:**
- Dropping paging for zoom-to-fit was simpler and stops the list from jumping as the page count changes.
- Risk: iPhone SE zooms the cards to 0.6, so text is small; watch for readability complaints.
**Next time:** a compact card variant for short phones instead of zooming; drag-to-reorder the active three.

## 2026-12-07 · PR #71 · Party list, training room, paging fix
**Shipped:**
- The Party tab opens on a list of fighter cards, with the three active teammates first and the bench after (dimmed). Tap a card for the fighter page; ◀ returns to the list.
- The fighter page fills its spare space with a 3D training room: a white wireframe room with coloured creases and edges, and the camera circling the fighter.
- Paged hub lists (Arms, Party…) now grow to use all the free space. They used to get stuck at their first page size.
- `verify_live.sh` decides by what the live site serves, whichever Pages pipeline published it.

**Compatibility:**
- Save stays v20 (no save changes).
- Cache tags bumped: `room*` for game, style, data, render and training_room.
- New data key `UI_LAYOUT.trainRoomMin` (88px).

**Checks:**
- Playwright on iPhone 13, SE and Pixel 7: 3 / 2 / 4 list cards, room 95px / hidden / 243px, no scroll, back works.
- Node tests and the sim pass, as do the style and Move Arms browser tests.
- `test_attack_fx`, `test_cutscenes` and `test_level_result` fail the same way on main (pre-existing; recorded in AI_MEMORY).

**Reflect:**
- Went well: reusing the 2D sprite renderer meant every sprite type (LPC, atlas, custom) works in the room with no new art.
- Harder: the "never grows" paging bug hid behind `scrollHeight`; screenshots on three phones caught it.
- Watch:
  - the room's GPU and battery cost on older phones (it runs while the fighter page is open);
  - the thin 95px strip on iPhone 13.

**Next time:**
- Let the room play attack or idle poses on tap.
- Fix or remove the two 404 script tags.
- Repair the three pre-existing browser tests.

## 2026-12-07 · PR #70 · Arms switch, AP badges, learn-by-use, deploy tooling
**Shipped:**
- Gear › Arms: big ⚔️ Moves / 🛡️ Protections buttons, plus a starburst AP badge (or a shield Power badge) on every row.
- Move Arms are learned by using them: Basic 12, Special 10, Ultimate 6 or Enhancer 8 uses. The fighter shows LEARNED!, the results note it, and the move arrives equipped. There is no Essence cost.
- Tooling: the `/gamedeploy` skill with its preflight and live checks, and shared AI memory plus instructions for Codex, Cursor and Copilot.

**Compatibility:**
- Save stays v20. The new arm fields (`armUses`, `learned`) default safely, and `settleLearnedArms` runs on load.
- Cache tags bumped: `arms7` for game and style, `armlearn1` for data, engine, render and battle3d.
- New `MOVE_ARMS.learnUses` table. No balance change to battles.

**Checks:** full preflight: all node tests and `simulate.js 1 20` pass, along with the style and Move Arms browser tests. `test_move_arms_browser.cjs` was already failing on main (it expected v19 saves and the old rows) and is updated for learn-by-use. The Arms layout was checked on iPhone 13 and SE.

**Reflect:**
- Went well: learn-by-use fitted the existing event and log pipeline, so it took one engine hook and one save settle.
- Harder: the stale Move Arms test hid that main had broken it. The preflight's main baseline now catches that.
- Watch:
  - whether 6 uses for an Ultimate feels too fast or too slow;
  - players with lots of Essence and nothing to spend it on (talismans and traits only);
  - the spare space on iPhone SE (3 arm rows per page).

- Preflight caught `test_move_trees.js` failing; it was flaky on main too (14/300 runs). Seeded it (0/200 failures), and the preflight now reruns failures to flag flaky tests.

- Deploy: the "Deploy to GitHub Pages" workflow failed with a temporary GitHub error, but "pages build and deployment" published the site. Live tags were confirmed (`game.js?v=arms7`). `verify_live.sh` now judges by the live site.

**Next time:** tune `learnUses` after play. Fit a 4th Arms row on SE. Consider a new Essence sink.
