Latest request (2027-01-02, Sinners: the Dark Lands, the Outlands and Badlands outings)
- **Implementation** — Owner: "Add the dark lands as an area in Sinners where you can either go up the spire or out to the outlands and then from there quest out to rng badlands areas". Built as optional content, off the trail. **The Dark Lands** are a tenth place on the Sinners map: the south-west corner outside the spiral (`dark` in `js/five_worlds_data.js`), on a new unlit road west out of Last Lamp, with a waystone and two people. It is a fork: in is the road that was already there, winding up to the spire; out is a gate (`The Out Road`) to **The Outlands**, a new map of open country (`outer`, built by the cave builder with `open`: no ward, lever or step). There Ketch keeps the Lode Scale and gives out **Badlands** outings (`level.badlands`): `AVFiveWorlds.outing(world, seed)` makes one area from a seed (size, ground, name, two or three fights, the item) and the cave builder builds it as `five:sinners:cave:bad-<seed>`; the nth outing of a save gets its seed from `badlands.seed` and n through the map hash, never `Math.random`. Fights are people standing in the area (a made scene, battle type `'five'`), the last one by the lode; the lode can be taken when all are won, is carried to the scale and paid there. Walk out and the same area waits; give it up and the next is new. The save keeps five numbers, not one key per outing. Goal `five:sinners:badlands` is `optional`, listed after the portals and never followed unasked (`js/journal.js`). Glue: `fiveBoard`, `fiveRun`, `fiveScene` in `js/game.js`.
- **Checks** — Node: new `tools/test_dark_lands.js` (the fork and both ways on, same seed same area in two processes, twelve seeds twelve areas, every area walked from the way in to each fight, the lode and the way out, an outing played through the rules, thirteen in a row, optional in the tracker), `test_five_worlds` (67 maps: the Outlands are one of them), `test_main_quest`, `test_bastion`, `test_ending`, `test_original_ip`, every other `tools/test_*.js` (only `test_universe_select` fails, as on main), `simulate.js 1 20`. Browser: new `tools/test_dark_lands_browser.cjs` (on foot from Last Lamp to the Dark Lands and through the gate, an outing taken, left, gone back to, won, paid, a second one given up; 390 and 1280), `test_five_worlds_browser`, `test_arcade_style_browser`; see the commit for results.
- **Open** — Every name, line and number is a draft (list in `docs/SINNERS_LORE.md`). The brand's ten days keep running out there. Inside an outing the tracker still shows the trail unless the player picks the outing in the picker. Outings have no chests and no random encounters on purpose. No new art: the areas use Sinners' props and existing enemy sprites. Not pushed.
- **Godot impact** — Keeps the rules: places, tuning, names, lines and enemy tables are data; generation and rules are pure, seeded and Node-tested; state is five numbers in the existing flags (no save version change); tile coordinates; props by key. Web glue to rebuild is two small handlers (`docs/GODOT_PORT.md`).

Latest request (2027-01-02, the main quest is the portals; the older universes are optional)
- **Implementation** — Owner: "The quest wants me to go to Naruto? For now all that should be optional content; the main quest should be the portals." What sent them there: when the rift opened, `cordPulls` in `js/game.js` made the search for the sister the followed goal by itself, and `AVUnbound.goal` was a `kind: 'main'` goal whose first postmark is Naruto, so the chip and the picker read "Main story · Naruto". Now, once the rift is open, `js/journal.js` puts `AVBastion.portals` first (the next of the five worlds not finished, then the table) and returns the six regions and the search as optional side goals; the cord still pulls but follows nothing. Labels are `AVData.GOAL_TIERS`, the goal's words `AVBastion.PORTALS`. The Quests tab has the five worlds as its main quest (one line per world) and an "Optional stories" section; the stale "Catch Pokémon in Verdant Reach…" row is gone. Map markers: the Old Arch and the next arch in the Bastion are the 'main' marks, the next region fight is a side mark. Save v27 un-follows the search once where the old pull had set it.
- **Checks** — Node: new `test_main_quest`, `test_bastion`, `test_five_worlds`, `test_ending`, `test_original_ip`, `test_unbound`, `test_towns`, `test_world_quests`, every other `tools/test_*.js` (only `test_universe_select` fails, as on main), `simulate.js 1 20`. Browser: `test_arcade_style_browser`, `test_bastion_browser`, `test_unbound_browser` (its pull step now expects the chip to stay on the story, and picks the search from the picker), `test_towns_browser`, `test_world_hud_browser`, `test_five_worlds_browser`, `test_ending_browser`, plus a Playwright run of the goal chip, picker, Quests tab, Bastion markers and the v26→v27 migration at 390 and 1280.
- **Open** — The reunion with the sister still needs the six regions and the four postmarks in the older universes, so it is optional too for now; the letter and Holt still speak of four postmarks. After the ending nothing is filed as the main story. A world counts as finished when its trail is walked and both its Rangers are in the roster.
- **Godot impact** — Rules and text are pure data and functions (`AVJournal.tier`, `AVBastion.portals`, `portalsJournal`, `PORTALS`, `AVData.GOAL_TIERS`); the Quests tab section and the picker label are web UI that only read them. Save v27 is one migrate step.

Latest request (2027-01-01, act one: Bobo, the note, Yohan; Boggrin fights on the way home; who leaves with you)
- **Implementation** — Owner: "The first time a party member should join is after you free Boggrin he is a temporary party member", then, the same day: keep Domminus, and "you have to pick" who leaves. Built in `js/bastion.js` (pure) with glue in `js/game.js`: nobody joins at the Boar Den; Bobo stands at a new boat hut by the lake after fight 2 and walks along; a note after fight 3 points at fight 4, where Yohan stands and then walks along; beating Gorran puts Boggrin in the party as a fighter until he is home and unlocks Bobo as a Draconic summon that fuses the caller's Basic and Special (`SUMMON_MIX`, 0.4). In the Bastion Boggrin introduces Vex after Domminus. At the promise the player decides once: Yohan comes and Bobo stays a summon, or Bobo comes as a fighter and Yohan stays; Vex joins either way. Vex, Yohan and Bobo are `RECRUITS` rows and on the Unbound premade tile (thirteen, on two pages).
- **Checks** — Node: `test_bastion` (road, decision, premade cases), new `test_bobo_summon`, `test_premade_recruits`, `test_ending`, `test_five_worlds`, `test_original_ip`, `test_new_traits`, `simulate.js 1 20`. Browser: `test_bastion_browser` (act one played through, both answers), `test_premade_recruits_browser`, `test_premade_start_browser`, `test_arcade_style_browser`, `test_reward_recovery_browser`; see the commit for results.
- **Open** — Every line is a draft. The three Talk cards about Lootas Bae still say Yohan, Vex and Bobo were killed. Thirteen Rangers cannot hold ten different classes (Yohan and Sprocket are both the Monstrosity). The table still has twelve places. A fighter carries one summon at a time. Kaede is not handed out anywhere in a new game. Wolf Form is a move, not a change of shape. Not pushed.
- **Godot impact** — Rules and lines are pure data and functions; the engine change is seeded and has reference numbers. New glue to rebuild: several non-fighting followers, a temporary party member, one two-answer choice (`docs/GODOT_PORT.md`).

Latest request (2027-01-01, the animated Siegelings can be picked as the hero)
- **Implementation** — Owner: "In siegelings make the siegelings with animations selectable". The Siegelings tile of Select A Premade now offers, after its ten people, every Siegeling card whose sprite sheet is animated (21 now: the 17 with pose strips and the 4 Legendaries with a walk sheet). The hero screen gets two pills, People and Siegelings, over the same ten chips, with a pager (1 / 3). `AVData.PREMADES.creatures`, `AVEngine.premadeCreatures` / `premadeHeroCount` / `heroFromCard`, `AVSiegelings.animated`. The list is read from the sheet data, so the 68 one-picture stills are never offered and a creature that gains frames appears by itself. The card, the lead and the tile count 81 heroes (Siegelings 31).
- **Checks** — Node: `test_premade_recruits` (new block), `test_siegelings`, `test_five_worlds`, `test_ending`, `test_bastion`, `test_original_ip`, `simulate.js 1 20`. Browser: `test_premade_recruits_browser` (picks Frostag, starts, walks, Party, Gear, a battle with its attack frames), `test_premade_start_browser`, `test_arcade_style_browser`; see the commit for results.
- **Open** — A creature hero is treated as a person everywhere else: scenes address it as one, Party > Sprite offers Class and Design sprite, it levels with arms and titles like anybody. The four Legendaries' idle, attack, hurt and pose frames are made from their walk strip. Below 600px tall the blurb is hidden on this tile to make room for the pills. Not pushed.
- **Godot impact** — Data and three pure functions; the pills and pager are web UI to rebuild in the picker scene.

Latest request (2027-01-01, Rangers' classes): "Lunarion should be a summoner with Coil Blast a dark black as a basic, he summons his Balgura ... each of the rangers should be a different class ... sprocket ... the monstrosity".
Implementation:
- `RECRUITS` (js/data.js): Lunarion SUMMONER / DARK with basic Coil Blast (DARK) and his own summon, the Balgura; Sprocket MONSTROSITY / RECKLESS. So no two share a class: Mace FIGHTER, York MAGE, Gog TACTICIAN (drafts, not the owner's).
- js/engine.js: a Summoner with a summon of their own calls it instead of the class familiar. A `moves` row may name only some slots.
Verification:
- `test_premade_recruits.js` (new checks: ten classes, Coil Blast, Balgura), five_worlds, ending, bastion, original_ip, new_traits, original_roster, `simulate.js 1 20` pass.
- Follow-up the same day (owner's move list): Gog is the Fighter (fire, water, earth), so Mace is the Tactician (draft). Eralos Dagger / Bow / Shadow Dagger; York blood, sword, blood + Wither; Amnus physical, earth, Core Hammer (spirit, stored as ENERGY); Raiz psychic and life; Telani sword, wind, electric; Mace life and nature + Growth; Sprocket's ultimate Shadow Fury (dark). A move row with a null name is generated in that element.
Notes for next change: Rangers who already joined in a save keep their old class; only new joins and premades use the new one.

Latest request (2027-01-01, a sixth tile: Unbound, with the Phoenix Rangers)
- **Implementation** — Owner: the sixth world is shown as "Unbound and once revealed it shows" its own name; "The Phoenix rangers are the recruits". Select A Premade has six tiles and sixty heroes. The sixth lists the ten Rangers (`ranger` rows of `RECRUITS`) with "The Phoenix Rangers" where the others show two traits. `D.premadeWorldIds(key)` gives a tile's ten; `D.unboundName(revealed)` gives 'Unbound' or the world's own name, which is stored as a number code and written in clear nowhere. Revealed is `AVEnding.named(save)` (the ending won), remembered on the device as `unboundNamed` in the profile record. A Ranger hero is in `S.recruited`, so their own step says one line in place of a join.
- **Checks** — Node: `test_premade_recruits` (sixty, the name by hash), `test_bastion` (unchanged), `test_five_worlds`, `test_ending`, `test_original_ip`, `simulate.js 1 20`. Browser: see the commit.
- **Open** — Beat 6 (the sister says the name) is not built, so the tile changes after the third fight of the ending without the story having said the name; move `AVEnding.named` when it is built. Scenes that free or seat the Ranger you are play as written, with a second one of you in them. Rangers without `moves` get generated moves, some with old names. Not pushed.
- **Godot impact** — Data and two pure helpers; one device-level bool is web glue (`docs/GODOT_PORT.md`).

Earlier (2027-01-01, the first world is shown as Siegelings)
Latest request (2027-01-01, the first world is shown as Siegelings)
- **Implementation** — Owner: "Worlds should be Siegelings, Magik & Curses, Super City, Sinners, Rifters and …". Only the rename is done here: the world keyed `anchors` is shown as **Siegelings** (was Ele) on the Select A World tile, the HUD world tag, the map title, the Bastion arch, recruits' world label, the roster's world column and the ending's note about the arch. Its ten recruits hold `universe: 'Siegelings'`; `migrate()` turns a fighter's stored 'Ele' or 'Anchors' into 'Siegelings' (no save version change). The sixth world is not added here.
- **Checks** — Node: `test_five_worlds`, `test_ending`, `test_bastion`, `test_original_ip`, `test_original_roster`, `test_premade_recruits`, `test_siegelings`, `build_original_roster.js --check`, `simulate.js 1 20`. Browser: see the commit.
- **Open** — "Ele" stays as the land's name in story text ("SiegeKnight of Ele", "the trail goes in Ele") until the owner says. `universe: 'Siegelings'` is also the Siegeling cards' universe, whose trait a recruit now falls back to if their playtest trait is switched off. Not pushed.
- **Godot impact** — Data only (a display name and a label); same save shape.

Earlier (2027-01-01, Select A Premade offers the people who can be recruited)
Latest request (2027-01-01, icons for Basic, Special, Ultimate, Enhancer and Summon)
- **Implementation** — four new emblems in the slot colours and a redrawn Summon paw (`ABILITIES` in `tools/emblem_source.js`), reached with `AVEmblems.mark`. Shown on slot tags in every move list, scan and battle move cards (where the slot line shows), the Ultimate charge, the guides, move filters, the gear tiles and arms. Title and Arm use their existing emblems beside Summon.
- **Verification** — `test_emblems.js` and browser tests (see the PR). Checked by eye at 320x568, iPhone SE, iPhone 13 and 844x390. No physical phone test.
- **Godot impact** — plain data in `js/emblem_data.js`; nothing new that is web-only.
- **Notes for next change** — phone battle buttons hide the slot line, so the slot icon does not show there. The Moves sub-tabs hide their icon below 600px because the names need the room.

Latest request (2027-01-01, icons for attack, defense, speed, parry, shield and barrier)
- **Implementation** — new `STATS` art (atk, def, spd) with its own hexagon frame and redrawn Parry, Shield and Barrier in `tools/emblem_source.js`. `AVEmblems.stat`, `.mark` and `.marks` in `js/emblems.js`. They replace emoji on battle plates, fighter bubbles, scan effects, party cards, growth, level results, arms, the battle guide, the practice hint, Abyss boons and stat changes in the log.
- **Verification** — `test_emblems.js` (new cases), `simulate.js 1 20`, and the arcade style, small phone battle, fighter bubbles, combat tutorial, party menu, turn order, level result and growth prompt browser tests. Checked by eye on iPhone SE and 13 sizes and 844x390. No physical phone test.
- **Godot impact** — shapes are plain data in `js/emblem_data.js` (`stats`, `frames.stat`); the emoji swap stays in the renderer.
- **Notes for next change** — a party card with four effects plus the Ultimate charge clips its first chip on small phones; it did so with emoji too.

Latest request (2027-01-01, Select A Premade offers the people who can be recruited)
- **Implementation** — `AVData.PREMADES` (`source: 'recruits' | 'cards'`) decides who Select A Premade lists. Now: five world tiles with their two traits, then a world's ten in their own looks (Siegeling people sprites or their `dressed` clothes), with class, element, trait, kind, blurb, moves and the 3D preview. `AVEngine.heroFromRecruit` builds the hero at level 5; the id goes into `S.recruited` so they and their partner do not stand in their world. The start card, title chips, How to Play tiles and the guide count five worlds and fifty heroes. The old cast and its picker are untouched behind `'cards'`.
- **Checks** — New `tools/test_premade_recruits.js` and `tools/test_premade_recruits_browser.cjs` (Squire Bob, Bubba Hogweed). The tests about the old universe wall switch to `'cards'`; `test_premade_start_browser` and `test_arcade_style_browser` cover the new list.
- **Open** — Scenes where the hero is also the speaker play as written. Recruits who join still store the trait key, which the battle does not know (see `docs/AI_MEMORY.md`). Five people have no clothes of their own yet. Not pushed.
- **Godot impact** — Data and one pure engine function; the two picker screens are web UI to rebuild as scenes.

Earlier (2027-01-01, Super City's cast)
Latest request (2027-01-01, Super City's cast: kinds, players and villains)
- **Implementation** — The owner's ten kinds are a data table and a label on every Super City recruit and villain, shown when somebody asks to join, when they join, in the guide, on register screens in the villains' scenes and on the Accord screen. Bubba Hogweed, Zinova Yazara and Croe can be recruited in place of Dot, Gus and Stoker Uri. Bubba's film references have new names. New side fights off the trail (`level.foes`): the Rougarou, Jenny Toxic and John Order (only with Croe). General Gaslighter has his uniform and bowl helmet. Six townsfolk say there are more villains than heroes. Dressed foes wear their look in battle.
- **Checks** — Node: `test_five_worlds` (new Super City block), `test_ending`, `test_bastion`, `test_original_ip`, `test_lpc_kit`, `simulate.js 1 20`. Browser: five-worlds, freed-join and ending at 390 and 1280, arcade style.
- **Open** — Nearly everything is a draft, listed with the questions in `docs/SUPERCITY_LORE.md`. The moves are names only; their written effects are not rules. Fights are not tuned. Not pushed.
- **Godot impact** — Data, scenes and pure rules; one small web glue function (`fiveFoe`).

Earlier (2027-01-01, Ele replaces Anchors)
Latest request (2027-01-01, Ele replaces Anchors)
- **Ele art (2027-01-01)** — Ele's Knights, Squires, Raiders, Medic Maddi and nine townsfolk now use the owner's Siegelings sprites (`sgp_*`); four Legendaries fight and stand at their temples, eight more are still figures in Sanctuary City; the Ele map names all 13 places.
- **Implementation** — The first world is now **Ele**, built on the owner's Siegelings (`docs/SIEGELINGS_LORE.md`, `docs/ELE_LORE.md`). Sanctuary City with the Arena, the fountain and three shops; the Wildlands with Crossgate Stop, Cinder Rest, Frostpine, Windrow, Tinker Wagons and Mirror Lake; the Lands Emberfall, Frostveil, Zephyr Reach and Rootwild. Six scenes with five fights: Lady Pyla, Sir Airek, Akhar's raiders in the Frozen Gullet (Amnus joins), Tweeg, and Raidlord Akhar at the Toll Camp (Raiz joins). Ten new recruits `el_*`; five have a partner Siegeling beside them in the world and in battle. Everything of Anchors a player could see is gone. The code key stays `anchors`.
- **Checks** — Node: `test_five_worlds` (new Ele block), `test_ending`, `test_bastion`, `test_original_ip`, `test_lpc_kit`, `test_siegelings`, `test_original_roster`, `simulate.js 1 20`. Browser: five-worlds, freed-join, ending, arcade style.
- **Open** — Everything not in the Siegelings digest is a draft, listed in `docs/ELE_LORE.md` with ten questions for the owner. Fights are not tuned. Five Siegelings are not placed. The old cast's three chapters were renamed (names only). Not pushed.
- **Godot impact** — Data, scenes and a pure seeded map builder; about 20 new prop models to export.

Earlier (2026-12-31, the owner's Rifters heroes and places)
Latest request (2027-01-01, main merged into the rebuild branch, locally)
- **Implementation** — `origin/main` (`957d37b`) is merged into the rebuild branch on the local branch `merge-main-into-rebuild`; 13 files conflicted and both sides are kept. The Old Arch film keeps the branch's story (Boggrin, the cord, `watchDoor`) and takes main's way of playing it: in the open Willowmere, with Boggrin added as a guest, instead of a second town. Save stays v26. Every file that differs from both parents has a new cache tag (`mergemain1`, `portal_cinematic.js` `mergemain2`).
- **Checks** — Node tests 82 of 83 (`test_universe_select.js` fails on main too), `simulate.js 1 20`, both roster `--check` tools, `test_original_ip.js`. All 128 browser tests ran one at a time: 115 pass, 13 fail. Eleven of the 13 fail on main as well, `test_wave_browser.cjs` is a timing test that fails on main 2 runs in 3, and `test_battle_dressing_browser.cjs` fails because of the merge (next line). Details in `docs/MERGE_READINESS.md`.
- **Open** — main's battle locations build every ordinary battle map, so the branch's `js/battle_dressing.js` is loaded but never used and its test fails. Main's notes say to drop it; it was left in for the owner to decide. Nothing is pushed or deployed.
- **Godot impact** — no rule or save change. The film borrowing the open town is presentation (`docs/GODOT_PORT.md`).
- **Notes for next change** — main's level-6 trigger (`watchPortal`) is gone; the film starts only from `openDoor`. `syncObj` handles every object of a `uid` and returns the last mesh.

Latest request (2026-12-31, the owner's Rifters heroes and places)
- **Implementation** — Gale City gains the Hero Association (square and lobby) and the Exam Grounds. Quick Step, Toyo, Soyo, Ivey Oak and Bonnet Man can be recruited, in place of Lilo, Hero Fan, Lorenzo, Senior and Mr. Hayes, who stay as townsfolk. Astra Vorren, Dana Rollins, Candace Clark and Luke Parsons can be talked to. Bailey wears her sheet's look and wakes her neon rift with Zahra's amplifier at the Dock Gate.
- **Checks** — `test_five_worlds`, `test_ending`, `simulate.js 1 20`, ending and five-worlds browser tests at 390.
- **Open** — every new line is a draft; the van and training robots are not built; not pushed.

Latest request (2026-12-31, Rifters from the owner's scripts)
- **Implementation** — Rifters is rebuilt as the owner's Gale City, where a rift is a person's power: Sue Avenue with Van Lilo's, Gale High, Gatefield, Hayes Row, Dr. Gir's Facility, the New Site and the Dock Gate, on a bay with road bridges in place of floating islands. Five trail scenes with four fights; Eralos joins in the Storm Drains and Telani at the Dock Gate. `docs/RIFTERS_LORE.md` is the digest.
- **Checks** — test_five_worlds, freed-join browser test at 390 and 1280.
- **Remaining issues** — Kept local at the owner's request. Buildings reuse older house styles. Fights are not tuned.
- **Godot impact** — Data and scenes; the map generator turns the old void into water.

Earlier (2026-12-31, Super City from the owner's lore)
- **Implementation** — Super City is rebuilt as the owner's world: everybody has a power and there aren't enough heroes. Districts are Haven, Pinnacle, Fringe, Lower Districts, Nexus and Forge. Five trail scenes with four fights: Mira Vox, General Gaslighter, Mace at the Pit (joins), the Cold Room, York as the hero Vigil on floor 120 (joins). `docs/SUPERCITY_LORE.md` is the digest.
- **Checks** — test_five_worlds, freed-join browser test at 390 and 1280.
- **Remaining issues** — Kept local at the owner's request. Fights are not tuned. Rangers' looks are guesses.
- **Godot impact** — Data and scenes only.

Earlier (2026-12-31, Magik & Curses from the owner's lore)
- **Implementation** — Magik & Curses is rebuilt as the owner's world: Londra in Albrynn with the Aeternum Chronolock and Chronos Spire Academy, Veris, Lucrocose, the Crown Coliseum, Blackscale, Fangspire, Thirtyfield and the Scar. Six trail scenes with five fights; Sprocket joins at the Coliseum and Cora at the Scar. `docs/MAGIK_LORE.md` is the digest.
- **Checks** — test_five_worlds, freed-join browser test at 390 and 1280 (Sprocket, then Cora).
- **Remaining issues** — Kept local at the owner's request. Fights are not tuned. Rangers' looks are guesses.
- **Godot impact** — Data and scenes only, plus three props as part lists.

Earlier (2026-12-31, the ten days count down; Shabach can be met)
- **Implementation** — In Sinners the brand's ten days are a real countdown: a day is 220 tiles walked in Celesto or a night's rest, the day shows under the party and on the Day Wheel, and after the last day judgment comes as a fight that grows each time and buys one more day. Shabach wanders Gloria in his own clothes and strolls through the last scene.
- **Checks** — test_five_worlds (clock rules), freed-join browser test at 390 and 1280 (day chip, judgment, Shabach).
- **Remaining issues** — Kept local at the owner's request. The pace (220) and judgment's strength are first guesses.
- **Godot impact** — The clock is data plus three pure functions; the day chip is presentation.

Earlier (2026-12-30, Sinners becomes the owner's world Celesto)
- **Implementation** — Sinners is rebuilt as the owner's world Celesto (`docs/SINNERS_LORE.md`): dark lands at the rim, the spire of Gloria and the Day Wheel in the middle, nine renamed places, three underways, six scenes with four fights. You are branded on arrival; Lunarion joins in the Quiet Rows and Gog at the Day Wheel. The seven Sinners chapters are renamed to match.
- **Checks** — test_five_worlds, test_bastion, build_original_roster --check, freed-join browser test at 390 and 1280 (now plays both worlds).
- **Remaining issues** — Kept local at the owner's request. The ten days don't count down. Rangers' looks are guesses. Three trails have no scenes. Fight difficulty not tuned.
- **Godot impact** — Places, people, steps, scenes and the two Rangers are data; the spire, the Tenets stone and two pavings are web-only models and pictures.

Earlier (2026-12-30, the five worlds as levels; Anchors first)
- **Implementation** — Whoever is freed joins the party, one at a time (Amnus, then Raiz), in their own clothes and with Anchors' two traits. Every world has a trail of five or six steps with barred caves, walled places, a lever and a ward in each cave, and a paid ending. Anchors' steps are scenes with five fights and its two Rangers at the end; its villages got gates, stalls and benches. New lands have their own weather.
- **Verification** — `tools/test_five_worlds.js` plays all 28 steps by flood fill; `tools/test_five_worlds_browser.cjs` plays the mark, the lever and the Mother Gorun fight on phone and desktop.
- **Remaining issues** — Kept local at the owner's request. The other four trails have no scenes or fights. Fight difficulty not tuned.
- **The ending, first pass** — `js/ending.js`: with all ten Rangers home, the empty chair in the Bastion starts the council, the five doors go dark for good, and three fights follow. Not yet: each world's own recruits being saved or lost, the wider roster, the sister's part.
- **Notes for next change** — Add a world's scenes to `js/five_scenes.js` under `<world>:<step>`; nothing else is needed for them to play.
- **Godot impact** — Steps, scenes and rules are data and pure functions; only the new prop models are web-only.

Earlier (2026-12-30, maps for the five worlds)
- **Implementation** — A large map for each original world with its own caves and rooms: 64 maps. Super City is a night city of skyscrapers with a metro, lifts, traffic and a train. The Bastion's arches lead there after the promise at the empty chair.
- **Verification** — `tools/test_five_worlds.js`, `tools/test_five_worlds_browser.cjs` (phone and desktop) and pictures of places in every world. No physical phone test.
- **Remaining issues** — Kept local at the owner's request. No Rangers, chapters or fights in these worlds yet.
- **Notes for next change** — Every chapter has a place in `js/five_worlds_data.js` (`chapter`), so its fights and quests can be put there.
- **Godot impact** — Data and generator carry over; paving, buildings, skyline and traffic must be redone.

Earlier request (2026-12-30, countryside and sky)
- **Implementation** — A sky over every town and the open world, and farmland, a brook, a windmill, animals and wooded hills south of Willowmere's Old Arch. Scenery only.
- **Verification** — `tools/test_outskirts.js`, `tools/test_sky_browser.cjs` and pictures of six towns and views. No physical phone test.
- **Remaining issues** — Kept local at the owner's request. Portal journey maps still have a plain sky colour.
- **Notes for next change** — Add a town's land in `AVOutskirts.LAND`.
- **Godot impact** — The dome shader and scenery drawing must be redone; the layout data and its rule carry over.

Earlier request (2026-12-30, onto the new Willowmere)
- **Implementation** — Merged `main` (rebuilt Willowmere, battle cameras, caves, town talk) into the story branch. The Old Arch, its towers and walls replace the middle of the hedge below the back lane. The arrival, the portal film, the reunion walk and Gorran's cage moved to fit. The overworld and towns are `main`'s.
- **Verification** — All Node tests except `test_universe_select.js`, which fails on `main` too, and the simulator. Browser results are with the owner. No physical phone test.
- **Remaining issues** — Kept local at the owner's request: not pushed.
- **Notes for next change** — `PORTAL` is (15,28); its neighbours follow from it.
- **Godot impact** — None beyond both branches' own notes.

Earlier request (2026-12-30, the cord is the key)
- **Implementation** — Boggrin's key, his sister's bangle, was stolen, so he can't open the Old Arch. The hero's red cord glows, a thread of light reaches the arch, the ground shakes, the villagers gather and the portal opens. Boggrin knows the cord and stops, troubled, then takes the hero in to Domminus, the newest Ranger. The film no longer lets the hero drift off to the right.
- **Verification** — `test_portal_scene_browser.cjs` has a new part, `ONLY=meet`. Other results are in the pull request. No physical phone test.
- **Remaining issues** — Who has the bangle isn't decided. The branch conflicts with the rebuilt Willowmere on `main`.
- **Notes for next change** — Lines are in `rescue` in `js/bastion.js`, film times in `PORTAL_SCENE`.
- **Godot impact** — Lines and times are data; the port draws the cord's glow and thread. See [the port notes](docs/GODOT_PORT.md).

Earlier request (2026-12-30, the opening film and act one)
- **Implementation** — Players were confused by the opening. The film now says what is coming, and the sister jumps into the portal to stop it. The fight, Focus, Resolve and the summoning circle happen inside, in a new set. Outside, the child feels three tugs, the cord breaks, and the monster comes through. The hero walks into Willowmere under the Old Arch, which has two ruined towers now. Gorran holds Boggrin in a cage beside his camp; once freed he walks with the party and opens the Old Arch. That replaces level 6 as the way to the Bastion.
- **Verification** — `test_prologue`, `test_bastion`, `test_unbound`, `test_universe_portal` and their browser tests were updated for this; `test_portal_scene_browser.cjs` now plays the cage, the walk and the door. Results are in the pull request. No physical phone test.
- **Remaining issues** — The owner left the captive open between Boggrin and Domminus; Boggrin is built. People are still sprites.
- **Notes for next change** — Rules and words are in `js/bastion.js` (`held`, `freeable`, `escort`, `rescue`). Changing `SCENE.inside` moves both camera cuts of the film.
- **Godot impact** — Rules are pure. The port rebuilds the inside of the portal, the cage and the towers as scenes. See [the port notes](docs/GODOT_PORT.md).

Earlier request (2026-12-30, the portal opens in the Bastion's arch)
- **Implementation** — The owner asked for the portal to appear at the Bastion's door, which is how you enter, with the door at the end of Willowmere's long south street and looking like a regular arch until then. Willowmere is 4 rows longer (32×30). The street runs through the Old Arch in the last row and on out of sight; nobody can get behind it. At level 6 the film plays around the arch and the portal opens inside it. Walking through leads to the Bastion, and the picker for the 27 current universes moved in there. All seven portals of the new places now look like the film's tear: a ragged glowing edge, star layers with depth, motes, small bolts and floating stones. Also restored Willowmere's cobblestones in 3D, which the realistic Bastion change had switched off by mistake.
- **Verification** — `test_bastion.js`, the towns, unbound, world quests, reunion, prologue, campaign beats, map memory, region services, geography, areas and universe portal rules tests, the simulator, and browser tests for the Bastion, the portal film, the portal lock and the arcade style. `test_map_reveal`, `test_towns` and `test_world_quests_browser.cjs` (they expect save v23) and `test_place_chip_browser.cjs` (times out) fail the same way on the previous commit.
- **Godot impact** — position, crowd and warps are data; the tear and the fade of the arch are listed in `docs/GODOT_PORT.md`. No save bump: old positions are moved to open ground when needed.
- **Notes for next change** — the Bastion now opens with the portal (level 6), not with the letter. Reaching an old universe takes one more step than before.

Latest request (2026-12-30, realistic 3D Bastion)
- **Implementation** — The owner asked to stop designing 2D views and make the Bastion's 3D assets more realistic, like the table and chairs. `js/bastion_models.js` replaces every flat picture in the hall with a detailed model, and adds a flagstone floor on a rock island, animated rifts, flames and softer light. Willowmere's Old Arch is an ivy-covered stone arch.
- **Verification** — `test_bastion.js`, `test_bastion_browser.cjs` (now fails if anything in the hall is a flat picture), the reunion and arcade style browser tests.
- **Godot impact** — new presentation work, listed in `docs/GODOT_PORT.md`.
- **Notes for next change** — people and animals are still pixel sprites. A frame draws in 115 ms in the software browser, against 142 ms for Willowmere; not measured on a real phone. Only metal, glass and pottery use the reflective material, because it doubled the cost elsewhere.

Latest request (2026-12-30, build the Bastion)
- **Implementation** — The owner approved building the Bastion beside the current universes. An Old Arch in Willowmere opens after the sister's letter and leads to a new map with Xia, Boggrin's protections, Domminus's ability arms, the empty chair and five closed rifts. Words, goods and rules are in `js/bastion.js`; the regional arms shop and the Bastion share one counter (`armsCounter`).
- **Verification** — `test_bastion.js` and `test_bastion_browser.cjs` (new: phone, desktop, 2D), the Unbound, reunion, prologue, towns, geography, areas and region services rules tests, the simulator, and the Unbound, arcade style and shop arms browser tests. `test_region_services_browser.cjs` fails here and on the previous commit because it expects save v23; it passes without that check.
- **Godot impact** — pure rules and data; the people's dressing is listed in `docs/GODOT_PORT.md`. No save bump.
- **Notes for next change** — next is Shadowfoot in Anchors with Amnus and Raiz, once the owner says so. Stock should grow with each pair brought home.

Latest request (2026-12-30, the Rangers and the forgotten sister)
- **Implementation** — The owner put the Phoenix Rangers in the Unbound story with their backstories, and made the hero's sister the Ranger they forgot. Two Rangers guard the Bastion and ten are missing in the five worlds, two in each. Xia, who greets the hero, died long ago and nobody else ever reacts to her. Outline: `docs/UNBOUND_STORY.md`. No game changes.

Latest request (2026-12-30, plan for five original worlds)
- **Implementation** — The owner chose five original worlds plus Unbound and approved the trait pairs. They want the whole foundation kept, so each of the 27 rift universes becomes a chapter and each fighter is reworked in place. `tools/build_original_roster.js` writes the new identity of all 1,655 borrowed fighters to `docs/original_roster.csv`. The owner rejected the first names and chose Anchors, Magik & Curses, Super City, Sinners and Rifters, so the chapters were regrouped and every fighter renamed to match. Plan: `docs/ORIGINAL_WORLDS.md`. The game does not load any of it yet.

Latest request (2026-12-30, ten original traits to playtest)
- **Implementation** — The owner is replacing the universe traits with ten original ones and wants to play them first. Crescendo, Counterguard, Bonded, Reservoir, Phases, Rival, Zero Point, Last Stand, Final Hour and Link Chain are equipped in Gear and replace the universe trait in battle only. Zero Point's Resolve moves its stamina into a 1 HP copy at 50% damage, a temporary fourth fighter.
- **Verification** — `test_new_traits.js` and `test_new_traits_browser.cjs` (new), the simulator, all rules tests (only `test_universe_select.js` fails, as before), and the arcade style, battle format, dressing, reward recovery, tactician, stat pops, turn order and combat tutorial browser tests.
- **Godot impact** — pure rules and data; units can now join mid-battle (`join` anim), listed in `docs/GODOT_PORT.md`.
- **Notes for next change** — two auto-playing Healers can fight forever when one wears Zero Point. Reservoir has no cap (`cap: 0`). Trait effects borrow existing sheets.

Latest request (2026-12-30, fuller battle scenes)
- **Implementation** — The owner found the 3D battle scenes empty and wants scenery, not a larger party. `js/battle_dressing.js` adds worn ground, ground cover, set pieces and animals to all 15 biomes plus towns and castles. Pieces across the camera's line fade.
- **Verification** — `test_battle_dressing_browser.cjs` (new, 17 scenes), arcade style, battle format, reward recovery and the simulator pass. `test_mobile_stability_browser.cjs` fails at line 207 here and on the unchanged base.
- **Godot impact** — new presentation work, listed in `docs/GODOT_PORT.md`.
- **Notes for next change** — not yet measured on a real phone; low-end devices already get 45% of the ground cover.

Earlier request (2026-12-30, hidden rooms found in first person)
Latest request (2027-01-01, poison and rot fade on Focus, rot goes off on Blitz and Block)
- **Implementation** — `stackHarm` and `stackTick` in `js/engine.js` handle Poison and Rot together: full on an attack or Blitz, `blockShare` (at least `blockMin`) on a Block. `focus()` leaves `focusKeep` of each stack, rounded down; the Blitz path returns before that. Numbers in `STACK_ELEMENTS` (`js/data.js`).
- **Verification** — new cases in `tools/test_ai.js`; `test_rule_text.js`; `simulate.js 1 20`. No browser play-through.
- **Godot impact** — rules in the pure engine, numbers in data; nothing web-only.
- **Notes for next change** — a test triggers a real Focus with stamina 0 and `E.nextTurn(B)`; `E.act(B, u, 'focus')` only works at the Unbound threshold.

Latest request (2027-01-01, poisoned fighters can no longer dodge their poison)
- **Implementation** — `poisonHarm` and `poisonTick` in `js/engine.js`: poison goes off in full on an attack or Blitz and at `STACK_ELEMENTS.POISON.blockShare` (half, at least `blockMin` 10) on a Block. In `aiChoose`, enemies attack through a fatal stack; only sides in `AI.poisonHoldSides` (the party) block instead, and no AI Blocks or Blitzes into a fatal tick. Card text, status tooltip and log updated.
- **Verification** — new cases in `tools/test_ai.js`; `test_rule_text.js`; `simulate.js 1 20`. No browser play-through.
- **Godot impact** — rules in the pure engine, numbers in data; nothing web-only.
- **Notes for next change** — poison never wears off, so any action that avoids it is a way to stall. Rot still triggers on attacks only. An element's `short` line must stay within 60 characters with no numbers (`test_rule_text.js`).

Latest request (2026-12-31, no bars above and below story scenes)
- **Implementation** — the purple film bars of `.xw.is-scene` are gone on every screen, and the dialog sits lower, clear of the phone's bottom edge (`css/style.css`).
- **Verification** — `test_site_scenes_browser.cjs` plays all scenes and checks there are no bars. Checked by eye at 440x894, 844x390 and 1280x720. No physical phone test.
- **Godot impact** — less to port: scenes need no CanvasLayer bars.
- **Notes for next change** — the owner does not want film bars on story scenes. The opening films keep theirs on upright phones and desktop (`.cine-bar`).

Latest request (2026-12-31, moves on the full scan, the chance-based world test and the live checker)
- **Implementation** — Full Scan opens on Moves, drawn by `scanMoveCard` in `js/game.js` as battle-style cards with a line about what each does; phones hide the stats row there so all four fit. `tooManyTries` and `winCheck` (`tools/area_balance.js`) measure a near miss again before failing. `verify_live.sh` reads every tag, hyphens included, and compares the merged js/css files byte for byte. In landscape the Pacts dock sits under the Pact details and the circle takes the full height (`css/abyss-events.css`).
- **Verification** — `test_fab_docks_browser.cjs` and `test_abyss_roots_browser.cjs` pass at all four sizes. `test_fighter_bubbles_browser.cjs` checks four whole cards on three phone sizes. `test_world_areas.js` passes; making one fight's foes 20% healthier still fails it. The old live checker called a copy of the previous version live; the new one does not.
- **Godot impact** — presentation and tools only.
- **Notes for next change** — limits in `test_world_areas.js` are unchanged; a fight must be past one by more than two standard errors to fail.

Latest request (2026-12-31, better layer rewards and boosts that scale)
- **Implementation** — `ABYSS.relics` (48 titles, moves and summons, four qualities) in `js/data.js`; `abyssRelic` in `js/engine.js`; `rollRelic`, `buildLayerOffers` and `boostAmount` in `js/abyss.js`. The two midpoint boons roll relics too. Award rows show the quality; the detail panel is only as tall as its text.
- **Verification** — `tools/test_abyss.js` (scaling, relic table, luck, save and reload), Abyss browser tests, automated boss fights with old and new rewards.
- **Godot impact** — rules and data only, plus row colours by quality. Save version unchanged; rewards already rolled in a saved run keep their old numbers.
- **Notes for next change** — boost numbers in `ABYSS` are shares of the party's level stats.

Latest request (2026-12-31, preview shop purchases in the Abyss tray)
- **Implementation** — tapping a shop item opens a preview in the dock tray (`shopTrayHtml`, `changeHtml` in `js/abyss_view.js`). `fighterSheetHtml` and `bindSheet` are shared with the Party tray. `previewBuy` in `js/abyss.js` runs the purchase on a copy. The panel under the list is gone and rows keep their height.
- **Verification** — `tools/test_abyss_shop_preview_browser.cjs` (new) at four sizes, `tools/test_abyss.js`, arcade style.
- **Godot impact** — the preview rule is pure and portable; the tray page and its sticky Buy bar are presentation.
- **Notes for next change** — loot, summon and find screens still use `compareBoxHtml` under the list.


Latest request (2026-12-31, enemy name plates, engagement emblems, emblems in the log, subclass page links, Wind in Draconic)
- **Implementation** — `ENGAGEMENT` art in `tools/emblem_source.js` builds to `js/emblem_data.js`; `AVEmblems.engagement`, `AVEmblems.url` and `AVEmblems.swap` in `js/emblems.js`. `AVEngine.engagementAgainst(B, foe)` picks the band; `drawOverlay` / `engagementMark` in `js/battle3d.js` draw the red name and emblem. `openSubclass` in `js/game.js` serves the Party badges and Codex chips. The Draconic branch of `strike` feeds and adds side Wind power when Wind is fused.
- **Verification** — `tools/test_emblems.js`, `tools/test_draconic.js`, the other Node tests, `simulate.js 1 20`, arcade style, turn order, party menu and combat tutorial browser tests; phone and desktop screenshots of the name plate.
- **Godot impact** — the band and art are engine and data; the canvas name plate and the log swap are web-only (rows in `docs/GODOT_PORT.md`).
- **Notes for next change** — after editing emblem art run `node tools/build_emblems.js` (the test fails on a stale table). Use `elEm` / `clsEm` only where the string is drawn as HTML; scene deed details and Abyss move pills are escaped.

Latest request (2026-12-31, more battle, smaller buttons on phones)
- **Implementation** — on upright phones the stat strip under the dock is gone and status chips sit on the card's top edge. At 720 px of height or less, moves take two lines, Resolve and the summon one, and the dock is lower. CSS only (`css/battle-hud.css`).
- **Verification** — `tools/test_small_phone_battle_browser.cjs` (new) checks four sizes with one and three fighters. The buttons went from 285 to 219 px on small phones and from 303 to 277 px at 393x800. Tutorial, fighter bubbles, turn timeline, Abyss retreat and arcade style browser tests pass. No physical phone test.
- **Godot impact** — presentation only: a compact deck variant picked by viewport height.
- **Notes for next change** — tests that tapped `.ah-statline` on a phone must use the card's `.bp-stats` instead.

Latest request (2026-12-31, emblems, subclass pages, path titles, plain rule text, Wind, Reckless and Draconic rules)
- **Implementation** — emblems are drawn in `tools/emblem_source.js`, built to `js/emblem_data.js` by `tools/build_emblems.js` and rendered by `js/emblems.js` (`AVEmblems`). `subclassPage` and `premadePage` in `js/game.js` share `.subclass-page` and `.spec-card`. Path titles live in `js/path_titles.js` and are granted by `grantPathTitles`. Class, trait, enhancer and element text is one idea per line; elements have `short` and enhancers `rule`; `elRule` draws the short line with a Details toggle. Engine: `recklessCost` (recoil or a lost turn), `windOf` with `B.wind = { party, enemy }` and `D.WIND.share`, `throughProtections`, and Draconic penetration, crit and miss from its two source elements.
- **Verification** — `tools/test_emblems.js`, `tools/test_path_titles.js`, `tools/test_rule_text.js`, `tools/test_draconic.js`, the other Node tests, `simulate.js 1 20`, and the arcade style, turn order, combat tutorial, Wave, party menu, studio layout and level result browser tests. No physical phone test.
- **Godot impact** — rules and text are data and pure engine code; emblem shapes are plain data a Godot drawer can read (see `docs/GODOT_PORT.md`).
- **Notes for next change** — `test_draconic.js` seeds the engine because Draconic now rolls. An enemy Wind share of 0.35 or more, or a stronger Splitpusher, fails `tools/test_world_quests.js`. Screens that show rule text need `white-space: pre-line`. `test_universe_select.js` fails on main too, and `test_world_areas.js` is noisy there (see the shared memory).
Latest request (2026-12-31, turns against fast foes and the first-fight tip)
- **Implementation** — `trackSpeed` in `js/engine.js` holds the Speed race to `BATTLE_RULES.track.maxTurnRatio` turns per opponent's turn and SPD to `maxSpeed`. Mitsuri Kanroji's SPD is 77 (`SPD_FIX` in `tools/build_vs_data.py`; `migrate()` corrects saved copies). First-fight tips need `S.tutorial`, and `AVCombatTutorial.firstFight` picks the words from what the fighter can do.
- **Verification** — `tools/test_battle_rules.js` checks nobody is locked out at any SPD; `tools/test_combat_tutorial.js` plays a premade from the first tip to the Ultimate; the browser test checks every wording and the outlined button. No physical phone test.
- **Godot impact** — the turn limit and tip choice are pure code with data wording; the tip is one Label.
- **Notes for next change** — in tests, start a new battle only while the last one waits for input: a pending attack timer carries over. The tip redraws in `renderFirstTip`, called from `drawDeck`.

Latest request (2026-12-31, the first ambush cannot be cancelled)
- **Implementation** — Road Ambush has `ambush: true` in `js/data.js`. Its panel offers Battle or Run with the chance on the button, and a tap outside no longer closes it. A failed run starts the fight. In that fight ☰ → Run replaces the free Retreat and costs the turn. Numbers are in `RUN`; the rule is `runChance` / `rollRun` / `tryRun` in `js/engine.js`.
- **Verification** — `tools/test_run_away.js` (chances and the spent turn), quest places, Willowmere, world HUD, tutorial and arcade style browser tests pass, and `simulate.js 1 20` runs. `test_place_chip_browser.cjs` failed on main because the chip stayed behind the open full map; `toggleMap` in `js/explore.js` now refreshes it, and the test passes on all five sizes.
- **Godot impact** — pure engine functions, data numbers and plain battle state.
- **Notes for next change** — any stage can get `ambush: true`. Browser tests that need to leave the panel set `AVEngine.rollRun = () => true` and press `#run`. With Auto on, Run needs Auto switched off first.

Latest request (2026-12-31, shadows on weaker phones)
- **Implementation** — `SHADOWS` in `js/battle3d.js` now returns 0 only at 2 cores or 2 GB and below; phones and devices at 4 cores or 4 GB and below get a 1024 px map with plain filtering, stronger desktops 2048 px soft.
- **Verification** — `tools/test_battle_sky_browser.cjs` checks all three tiers; the locations, motion, Auto camera and all-maps camera tests pass with shadows on. No physical phone test.
- **Godot impact** — presentation only; a quality tier for the port to mirror.
- **Notes for next change** — headless test machines have 4 cores, so browser tests now run with shadows on.

Latest request (2026-12-31, roads that ran under caves and places)
- **Implementation** — `bendRoads` in `js/world.js` takes the road out from under story battle places, cave entrances and villages and lays a two-tile bend round them. Loose ore and cacti step off the road, and trees under a bend are cut. Battle rings, doors and villages did not move.
- **Verification** — `tools/test_quest_places.js` now fails if a road runs under one of them, or if a road behind a place no longer reaches its ring. World geography, caves, roads, quests and areas tests pass; before and after pictures of ten spots were compared. No physical phone test.
- **Godot impact** — world data only: the same tile arrays, finished before any view reads them.
- **Notes for next change** — skeletons and rivals on Starfall's floors are boss rooms and stay. The street wrecks in the ruined city stay too.

Latest request (2026-12-31, bake battle map shadows)
- **Implementation** — the sun's shadow map is drawn once at the end of `Battle3D.build()` (`shadowMap.autoUpdate = false`, one render while every piece is solid) and again after a restored graphics context. Lighting stays live for lightning and lamp glow.
- **Verification** — `tools/test_battle_sky_browser.cjs` checks the shadows are reused, not redrawn. Windmill map: 163 to 119 draw calls a frame. No physical phone test.
- **Godot impact** — presentation only; baked shadows in Godot (see `docs/GODOT_PORT.md`).
- **Notes for next change** — set `renderer.shadowMap.needsUpdate = true` after adding or moving anything that should cast a shadow. `renderer.info.render.calls` only includes the shadow pass with `info.autoReset = false`.
Latest request (2026-12-31, the portal film without rebuilding Willowmere)
- **Implementation** — in Willowmere the film now borrows the open town and only moves the camera and the crowd (`borrow` in `js/film.js`). Elsewhere it builds only what its shots show (`sight`). The hero no longer slides off the map when the rift opens. Losing the graphics mid-film, or an error after a film, no longer leaves a black screen.
- **Verification** — `tools/test_portal_scene_browser.cjs` checks that the same town comes back unchanged, the save keeps its position, and lost graphics recover. The prologue, reunion, sister, unbound and Willowmere browser tests pass. The reported crash was never reproduced, and no physical phone was tested.
- **Godot impact** — presentation only; rules and saves are unchanged (see `docs/GODOT_PORT.md`).
- **Notes for next change** — the shots look up the whole street, so cropping saves little (about 5% of graphics objects). Outside Willowmere the world is still closed and built again.

Latest request (2026-12-31, battle maps as places, skies, roadsides, Auto camera)
- **Implementation** — ordinary battle maps are composed places (`LOCATIONS`, `town()`, `castle()` in `js/battle_locations.js`) with two or three cover pieces, low undergrowth (`FILL`) and roadside lamps and things (`ROADSIDE`, `roadside()`). Each has an hour in `js/battle_sky.js` (`MOODS`): painted sky, clouds, sun with cast shadows, haze and weather. Auto battle uses its own saved camera (`autoView`, starts on Action; `viewKey`, `BT.syncView` in `js/game.js`).
- **Verification** — `tools/test_battle_locations_browser.cjs`, `tools/test_battle_sky_browser.cjs`, `tools/test_auto_camera_browser.cjs`, `tools/test_battle_motion_browser.cjs`, and `tools/test_battle_views_browser.cjs` (83 maps, three cameras). No physical phone test.
- **Godot impact** — presentation only; layouts, moods and roadside kits are data tables (see `docs/GODOT_PORT.md`).
- **Notes for next change** — only cover may stand within 8.6 tiles of the middle. Headless machines have 4 cores, so shadows are off unless a test overrides `navigator.hardwareConcurrency`. Previews, story areas and cities skip the sky and must keep their own lights.

Latest request (2026-12-31, battle turn timeline)
- **Implementation** — a row of faces shows who acts now and every coming turn, in every layout. Rows come from the new read-only `E.turnTimeline` in `js/engine.js`; `renderTurns` in `js/game.js` draws them. In a Speed race a bar shows how far each fighter is along the track. Badges mark lost turns (`D.TURN_SKIPS`). A tap scans or targets.
- **Verification** — `tools/test_battle_rules.js` plays the forecast out turn by turn under both rules; `tools/test_turn_timeline_browser.cjs` covers six screen sizes. `simulate.js 1 20 7` matches main. No physical phone test.
- **Godot impact** — plain rows from the engine; only the row is redrawn (see `docs/GODOT_PORT.md`).
- **Notes for next change** — the row takes arena height on upright phones. Check the scan bubbles at 375x667 after changing its size.

Latest request (2026-12-31, the Abyss map after a layer's last floor)
- **Implementation** — the three crossings after floors 12, 24 … 94 stayed on the cleared layer and climbed back over its path. `layerNow()` in `js/abyss_view.js` now moves the map to the next layer as soon as the award is claimed. The crossings sit on a painted path from `layerEntry` to the first floor, and the map rises in under the layer's name once. Floors in layers 2-8 start a little further in to make room. The label of a cleared boss is readable again.
- **Verification** — `tools/test_abyss_layer_change_browser.cjs`: floors 12, 24 and 94 at four window sizes, both zooms. The Abyss, descent and roots browser tests failed on main and pass again. No physical phone test.
- **Also** — in landscape the Pact map ran under the dock, hiding its two lowest pacts; it now ends above it.
- **Notes for next change** — crossing events are seeded and some scout the next floor, so a test that needs a mystery floor must pick a seed without one.
- **Godot impact** — presentation only; rules and saves are unchanged (see `docs/GODOT_PORT.md`).

Latest request (2026-12-30, Abyss map on desktop)
- **Implementation** — on desktop the chasm was painted left to right while the floors kept the phone's top-to-bottom places. `fitMap` in `js/abyss_view.js` now decides the direction once from the map's shape, and the painting, floors, crossings and camera follow it. A zoomed wide map scrolls sideways and stops at 2800 px. Crossing diamonds follow the path's curve.
- **Verification** — `tools/test_abyss_wide_map_browser.cjs`: seven window sizes, both zooms, in layer 1, a crossing, layer 2 and the finale. No physical phone test.
- **Godot impact** — presentation only (see `docs/GODOT_PORT.md`).
- **Notes for next change** — never choose the map's direction with a media query, or the floors leave the path again.

Latest request (2026-12-30, shops and ruins)
- **Implementation** — road shops and homes use the towns' house styles (`ROAD_HOUSES`, `buildRoads` in `js/world.js`); ruins are new models (`js/road_props.js`) in four stones; an Enter prompt at every open door (`nearbyDoor`); the maps draw every building (`buildingPicture`), in towns too.
- **Verification** — `tools/test_roads.js`, `tools/test_roads_browser.cjs`. Draw calls in the busiest area rose by 0-3%. No physical phone test.
- **Godot impact** — looks are data; three ruin scenes (see `docs/GODOT_PORT.md`).

Latest request (2026-12-30, cave entrances)
- **Implementation** — nine new entrances in `js/cave_props.js` (`LOOKS`), chosen by `look` in the cave tables; ordinary mines keep their timbered mouth. Names on boards, an Enter prompt with the level (`nearbyCave` in `js/explore.js`), drawn pictures and names on the maps.
- **Verification** — `tools/test_caves.js` and `tools/test_caves_browser.cjs` cover looks, doorsteps, the locked vault and entering by the prompt. No physical phone test.
- **Godot impact** — `look` is data; one scene per look (see `docs/GODOT_PORT.md`).

Latest request (2026-12-30, the villages)
- **Implementation** — Copperwell, Pinewatch, Switchback, Lantern End and Skyrest each got a drawn layout (`layouts.villages` in `js/town_layouts.js`), houses in their own colours, a landmark, a model by the road, a map picture, and conversations for the giver and both residents (`js/village_talk.js`). Three entrances moved: Pinewatch and Switchback stood on their road, Lantern End against Willowmere's houses. All five now let you out in front of the gate instead of behind it. The missing ground beyond every town's edge (a comment had swallowed the line in the Starfall change) is back.
- **Map** — the owner asked for the full map to open zoomed in: `toggleMap` starts on Local everywhere, and Local now shows and names towns and villages. “Show goal on map” still opens World.
- **Verification** — `tools/test_willowmere.js` holds villages to the towns' rules; `tools/test_villages_browser.cjs` walks into and out of all five. No physical phone test.
- **Godot impact** — layouts, props and talk are data; new light and hill colours are in `js/world3d.js` (see `docs/GODOT_PORT.md`).
- **Notes for next change** — an interior's id (`int:<region>:house0:village:<id>`) is used by hidden rooms and saves: keep `kind` as it is.

Latest request (2026-12-30, Starfall Sanctum)
- **Implementation** — Starfall Sanctum got the same treatment as the other five towns: layout in `js/town_layouts.js` (32 by 28), props and map model in `js/star_props.js`, marble houses through `cottage.marble` and `porch: 'temple'`, an island above a sea of clouds (`surround: 'clouds'`, `addCloudSea`), its own light (`STARLIT`), a drawn place on the map and conversations for its eight people.
- **Verification** — `tools/test_willowmere.js`, `tools/test_towns.js` and `tools/test_reunion.js` cover it. No physical phone test.
- **Notes for next change** — the clocks’ quest tiles (9,9 and 22,9) and the Orrery (15,9) must stay where they are: two quests and the reunion use them. `bakeParts` brightens near-white cool colours, so marble is kept under that threshold.

Latest request (2026-12-30, people hint at the hidden rooms)
- **Implementation** — The owner wanted dialogue hints about places people have heard of. `js/rumors.js` holds 66 rumors from 45 people, at least one for each of the 34 rooms. “Heard any rumors?” joins scripted talks, everyday talks and job offers through `rumorReply` in `js/explore.js`. Directions are worked out from where the speaker stands. Save version unchanged.
- **Verification** — `tools/test_rumors.js` (everybody is there to ask, every room covered, place and furniture named, prize never named) and `tools/test_rumors_browser.cjs` (phone and desktop sizes in headless Chromium). No physical phone test.
- **Godot impact** — pure data and lookups; one row in `docs/GODOT_PORT.md`.
Notes for next change: a phone shows about four replies before scrolling, so a new rumor is placed second in a scripted talk.

Latest request (2026-12-30, Gloamhaven)
- **Implementation** — Gloamhaven got the same treatment as the four towns before it: layout in `js/town_layouts.js` (32 by 28; the bell quest's tile 16,6 is unchanged), props and map model in `js/gloam_props.js`, stone houses through `cottage.gothic`, dark hills, bare woods and mist round the town (`surround: 'gloom'`, `addOldStones`, `bareCrown`), an evening light (`GLOAM`), a drawn place on the map and conversations for its eight people.
- **Verification** — `tools/test_willowmere.js` and `tools/test_towns.js` cover it. No physical phone test.
- **Notes for next change** — a prop with an `examine` id needs a neighbour tile one can stand on. Topics after the bell quest use `when: { quest: 'still-here' }`.

Latest request (2026-12-30, Neon Harbor)
- **Implementation** — Neon Harbor got the same treatment as Willowmere, Sunscar and Rimehold: layout in `js/town_layouts.js` (32 by 28; the freight quest's marks stay at 20,13 and 26,10), props and map model in `js/harbor_props.js`, flat-roofed houses through `cottage.neon` (`neonRoof`), a city round the town (`surround: 'skyline'`, `addSkyline`), a drawn place on the map and conversations for its eight people. Its own follow camera is gone; it follows like every rebuilt town.
- **Fix** — a flat roof between the party and the camera fades by its back edge (`flat` in `fillsView`), so the Guild no longer covers the quay on a phone.
- **Verification** — `tools/test_willowmere.js` now holds Neon Harbor to the street rules (nowhere one tile wide, nothing before a door). No physical phone test.
- **Notes for next change** — every tile a person can stand on needs an open 2 by 2 square, and a house's `x, y, w, d` must differ from every other town's (`test_towns.js`).

Latest request (2026-12-30, hidden rooms found in first person)
- **Implementation** — The owner wanted secrets behind bookcases and special walls, in Willowmere and across the map. `js/secret_rooms.js` holds 34 with one named prize each, `js/secret_props.js` the furniture that opens. They reuse the survey hatch's eye and `ws.discovered`, so the save version is unchanged.
- **Verification** — `tools/test_secrets.js` (every one reachable, real prizes, ways out) and `tools/test_secrets_browser.cjs` (eye to prize; phone and desktop sizes in headless Chromium). No physical phone test.
- **Godot impact** — table and rooms are pure; the opening furniture and the first-person light are listed in `docs/GODOT_PORT.md`.
Notes for next change: never rename a secret's id; saves know them by it.

Earlier request (2026-12-30, caves and ore in the open world)
- **Implementation** — A player bought a pickaxe and found nothing to mine: the open world had six ore rocks, and cave doors had no picture in 3D. `js/world_caves.js` adds 20 keyless caves and the ore spots, `js/cave_props.js` the looks, `MINING` in `js/data.js` the yields. Old caves and rocks use the same looks. Save version unchanged.
- **Verification** — `tools/test_caves.js` (doors, ore and exits all reachable, no path closed) and `tools/test_caves_browser.cjs` (enter, mine, rest, map; phone and desktop sizes in headless Chromium). No physical phone test.
- **Godot impact** — rules and tables are pure; the `rock` shape and glow parts need a mesh builder, in `docs/GODOT_PORT.md`.
Notes for next change: cave and ore coordinates are save data; add new ones, never move old ones.

Earlier request (2026-12-30, retreating from an Abyss fight)
- **Implementation** — Retreat always called `enterWorld()`, so an Abyss party landed in the open world with saving still off. `retreatAbyss()` in `js/game.js` now puts the adventure state back and `AVAbyssView.retreat()` saves the run and shows its room. Wounds and a spent revive Pact carry over; a fight already lost can't be escaped.
- **Verification** — `tools/test_abyss_retreat_browser.cjs` (room and crossing fights; fails on the old code).
- **Godot impact** — none.
Notes for next change: during an Abyss fight `S` is a borrowed party; every exit must restore `abyssHold.adventure`.

Earlier request (2026-12-30, story-battle places and the Road Ambush)
- **Implementation** — The 30 story battles stand at built places instead of icons (`js/quest_places.js`, placed by `standSites` in `js/world.js`, sizes in `PLACE_SIZE`): in the 3D world, the 2D fallback, on the map sheet and in the goal's pin. The Road Ambush springs three tiles out (`springAmbush` in `js/game.js`, `spring` step in `js/scene_player.js`, scene `stage:0:0`). Plants in front of a place step aside. "You are here" no longer covers the goal. In front of anything to enter, the 3D camera leans in (`entranceAhead`, `leanIn`, `WORLD_HUD.placeCamera`).
- **Verification** — `tools/test_quest_places.js` (every ring reachable, no icons left) and `tools/test_quest_places_browser.cjs` (the ambush on a phone and a desktop size, pictures). No physical phone test.
- **Notes for next change** — placing them must stay fast: `test_world_geography.js` has a time limit, so look objects up by tile. Cave doors and villages still use icons.

Earlier request (2026-12-30, Rimehold)
- **Implementation** — Rimehold got the same treatment as Willowmere and Sunscar: layout in `js/town_layouts.js` (32 by 28, lake kept under the lamp quest's marks), props and map model in `js/rimehold_props.js`, log lodges through `cottage.log`, firs and drifts round the town (`surround: 'drifts'`), `TOWN_SITES[2]` (its `built` block also clears tall grass), a drawn place on the map, examine texts, and talks for eight people. Old Sefu's goat from Sunscar lives here.
- **Fix for every town** — the ground sheet under a town showed through the streets as thin stripes; it is now pushed back with a polygon offset.
- **Notes for next change** — title stills of a town come from `tools/capture_title_still.cjs <0-5>`; bump `?v=` in `css/style.css`.

Earlier request (2026-12-30, Sunscar)
- **Implementation** — The owner asked for Willowmere's treatment in the other named places, Sunscar next. Layout in `js/town_layouts.js` (32 by 28), props and map model in `js/sunscar_props.js`, clay houses through `cottage.adobe` (`adobeRoof`), dunes and palms round the town (`surround`, `addDunes`), `TOWN_SITES[1]`, a drawn place on the map, and talks for eight people. `questNpc` now opens a written talk for people without a quest too.
- **Verification** — `tools/test_willowmere.js` holds both towns to the same rules; `tools/test_willowmere_browser.cjs` talks to Old Sefu. No physical phone test.
- **Notes for next change** — Take title stills again with `node tools/capture_title_still.cjs <town>` after changing a town. The checklist for the next town is in `docs/AI_MEMORY.md` under Named places.

Earlier request (2026-12-30, battle cameras: Classic, Vs and Action)
- **Implementation** — The owner wanted fighters to move around the 3D map without changing the rules, then a toggle of three cameras that works on every battle map, with Vs as the default. `js/battle_motion.js` wraps `Battle3D` and reads `view`; changing it mid-fight rebuilds the scene (`cycleView` in `js/game.js`). `js/battle_city.js` is the street for `look: 'city'` maps. Wide screens use the sideways-phone HUD column with larger cards. Enemy cards show ATK, DEF and SPD.
- **Verification** — `tools/test_battle_views_browser.cjs` (every map, three cameras, a boss and a Summoner) and `tools/test_battle_motion_browser.cjs` (same log with and without movement, SPD pace, Blitz, HUD at seven sizes), on headless Chromium. No physical phone test.
- **Godot impact** — display only; three camera rigs and two HUD layouts to redo, in `docs/GODOT_PORT.md`.
Notes for next change: in `js/battle3d.js` use `clock()`, not `performance.now()`; `SIDEWAYS` in `js/game.js` must match the side-column media query in `css/battle-hud.css`; run the views test after adding a battle map.

Earlier request (2026-12-30, Willowmere, the map and battle results)
- **Implementation** — The owner asked for battle prototypes, then a lived-in Willowmere, a clearer map and a quick move. Rules are in `js/engine.js` with numbers in `BATTLE_RULES`; the town is `town(0)` in `js/world.js` with `js/willow_props.js` and `addCottage`; talks are `js/town_talk.js`; the pointer and `march` are in `js/explore.js`.
- **Verification** — `tools/test_battle_rules.js`, `tools/test_willowmere.js`, their browser tests, every `tools/test_*.js` and `simulate.js 1 20`. No physical phone test.
- **Notes for next change** — Quest sites in Willowmere are fixed points: move houses round them. `test_world_map_browser.cjs` times the map opening, so run it alone. `test_place_chip_browser.cjs` times out without this work too.

Earlier request (2026-12-29, player feedback: landscape, browser bars, cutscene bars)
- **Implementation** — A player found black bars odd in the first cutscene on a phone held sideways, lost much of the screen to Chrome's bars, and was never asked to add the game as an app. Films (`.cine-bar`) and story scenes drop their bars on landscape screens up to 600 px tall. Up to 370 px tall the HUD packs tighter: party plates in a row, a smaller map, smaller thumb buttons. `AVInstallGuide.nudge()` shows a chip on entering the world while the browser's bars take 40 px or more: Install app (Android's prompt), Full screen (Fullscreen API) or How (the sheet), until closed three times. The install sheet gets a sideways layout.
- **Verification** — before/after pictures at 844×390, 740×320 and 390×844, with Android and iPhone browser agents and a screen bigger than the page, on GitHub's headless Chromium; the landing, menu and arcade browser tests. No physical phone test, and iOS can't run the install prompt by code.
- **Godot impact** — web only; noted in `docs/GODOT_PORT.md`.

Earlier request (2026-12-29, player feedback: talking to people)
- **Implementation** — Players asked for easier talks that keep going until they leave. A conversation now ends in a reply menu (`WORLD_HUD.talk`: Tell me more, Where is…?, Say that again, Goodbye) and returns to it after every answer (`converse` in `js/explore.js`); quest givers' plain replies end there too. **A** talks to the nearest person within 1.6 tiles even when the hero faces away, people hold still while the hero is near, and a tapped person who moves is followed.
- **Verification** — `tools/test_towns_browser.cjs` checks the menu, a direction answer and Goodbye; the browser tests that read people to the end close the menu. Run on GitHub's headless Chromium. No physical phone test.
- **Godot impact** — a reply-menu loop in the dialogue box; noted in `docs/GODOT_PORT.md`.

Earlier request (2026-12-29, player feedback: cramped towns and getting stuck)
- **Implementation** — A player found the towns cramped, bumped into things and got shut in. The 3D camera stands 1.3 times further back and a little higher in towns (`WORLD_HUD.townCamera`). Willowmere's random scatter no longer adds trees inside town and keeps clear of streets, doors and other props (one pocket by the west wall opens up). People who are walked into step aside, or let the player squeeze past if boxed in (`makeWay`); wandering people never stop in one-tile lanes or on doorsteps (`narrowAt`); tap-to-walk routes can go through people. Benches are a 3D model (`models.t_bench`), in towns, portal maps and the overworld.
- **Universe Rift moved** — The owner asked for Willowmere's rift to be the last thing in town: it now stands across both lanes at the foot of the main street (row 24), its cutscene crowd gathers north of it, the party comes back just north of it, and it goes see-through while the party stands behind it. The hay bale by the mailbox, a spot players got stuck in, is gone.
- **Verification** — `tools/test_towns.js` and the other Node tests; browser tests and before/after pictures on GitHub's headless Chromium. No physical phone test.
- **Godot impact** — camera offset factor and NPC push rules, noted in `docs/GODOT_PORT.md`.

Earlier request (2026-12-30, named sprites: One Punch Man, Souls and Demon Slayer)
- **Implementation** — The owner asked for One Punch Man, Souls and Demon Slayer next. `tools/named_looks.js` adds all 62 One Punch Man and 121 Souls cards and the 26 Demon Slayer cards without art; 16 beasts reuse the drawn dragon, wolf and worm in new palettes (`VARIANTS` in `tools/named_beasts.js`). The One Punch Man campaign and every Souls scene use the cards' own sprites (the Elden Beast keeps the Star Eater).
- **Verification** — `build_named_sprites.js --check`, the earlier 269 sheets unchanged, the One Punch Man and Souls tests (updated to expect card sprites), `test_world_quests.js` (fixture regenerated for the One Punch Man and Souls maps only), every `tools/test_*.js` and `simulate.js 1 20`; browser tests on GitHub's headless Chromium. No physical phone test.
## 2026-12-29 — Abyss progression and FAB checkout

Restored the Abyss patch on main after Souls Phase 2. Added Protection Arms, shop training and recruits, optional crossing encounters, Auto-Cross, and move-by-move Arm checkout. Godot impact: port the v6 rules and saves as data, and reimplement FAB trays in the presentation layer.

Souls · Second Phase
- Resolve copies equipped attacks at destination costs, preserves the original Ultimate and adds one free original Basic per attack. Almighty Will restores the loadout.
- Checked tools/test_souls.js, Draconic, simulation and Chromium Continue → seeded encounter → Resolve at 390×844. The unrelated test_universe_select.js settings fixture omits mobileMenu.

Latest request (2026-12-29, named sprites: Fullmetal Alchemist, Fairy Tail and Jujutsu Kaisen)
- **Implementation** — The owner asked for Fullmetal Alchemist, Fairy Tail and JJK next. `tools/named_looks.js` adds all 36 FMA, 57 Fairy Tail and 60 JJK cards; Acnologia is a drawn black dragon (`tools/named_beasts.js`). The FMA, Fairy Tail and JJK campaign fights use their cards' own sprites (`cd_<card>`).
- **Verification** — `build_named_sprites.js --check`, earlier sheets unchanged, the three campaign tests (updated to accept named sprites), `test_world_quests.js` (fixture regenerated for those campaign maps only), every `tools/test_*.js` and `simulate.js 1 20`; browser tests on GitHub's headless Chromium. No physical phone test.

Latest request (2026-12-29, named sprites: Death Note and Hitman Reborn)
- **Implementation** — The owner asked to carry the named sprites on to Death Note and Hitman Reborn. `tools/named_looks.js` adds all 26 Death Note cards and Hitman Reborn's one card (Tsunayoshi Sawada); Death Notes are the floating book, and Ryuk, Rem, Sidoh and the Shinigami King get drawn wings (black and white ramps). The Death Note campaign's 8 fights and its guides (L, Soichiro Yagami) use their own sprites.
- **Verification** — `build_named_sprites.js --check`, the earlier 89 sheets rebuilt byte-identical, `test_death_note_campaign.js`, `test_gun_attacks.js`, `test_world_quests.js` (fixture regenerated for the three Death Note maps only), every `tools/test_*.js` and `simulate.js 1 20`; browser tests on GitHub's headless Chromium. No physical phone test.
- **Godot impact** — more baked LPC sheets, nothing new to port.

Latest request (2026-12-29, named character sprites: God of War and League of Legends)
- **Implementation** — The owner asked for sprites for every named character in each universe, built from the create-a-character parts where possible and drawn from lore where not, starting with God of War and League. `tools/named_looks.js` holds 89 looks (87 cards plus Athena and Hephaestus); `tools/build_named_sprites.js` bakes them with `js/lpc_custom.js` on `tools/node_canvas.js` into `assets/lpc/named/` + `js/lpc_named_data.js` (`cd_<card>`). Pair cards share a frame, the Valkyries get drawn wings, and `tools/named_beasts.js` draws Garm, Hecarim, Baron Nashor and Aurelion Sol. God of War portal fights and guides now use them.
- **Verification** — `node tools/build_named_sprites.js --check`, `test_god_of_war_campaign.js`, `test_anime_journeys.js`, `test_gun_attacks.js` (263 fighter sheets), `test_world_quests.js` (fixture regenerated for the three God of War maps only), all other `tools/test_*.js` and `simulate.js 1 20`; `test_universe_select.js` fails here and on main. New `tools/test_named_sprites_browser.cjs` plus browser tests on GitHub's headless Chromium. No physical phone test.
- **Godot impact** — baked LPC sheets like the others (`docs/GODOT_PORT.md`).
- **Notes for next change** — no axe in the kit, so Kratos uses the mace & round shield.

Abyss Arms and crossings
- Miasma replaces the Special in party and combat. Crossings use themed weighted events with independent draws and preserve receipts.

Abyss descent
- Three minor stops per floor link, linked receipts, stronger new-run Pacts, and artwork for finds, recruits, and fight previews.

Sprite families · first pass
- Increase battle scale and detail. Check all 420 frames for clipping in both directions.
- Add original creature frames, Scout Tessa and three dedicated animal summons. Track unresolved roster art separately. Keep the 2D battle clear of the action panel.
- Godot impact — import side clips with foot anchors and visual scale. No combat or save format change.
Digivolution countdown and chains
- Show the remaining Focus window above Digimon. A round-two Focus skips one form where the roster has a second link, and each new form with a successor gets its own window.

Latest request (2026-12-29, Kratos carries the axe)
- **Implementation** — The owner said yes to switching Kratos to the new Axe. `tools/named_looks.js` KRATOS (the God Of War card and the Kratos And Atreus / Kratos and Loki pairs) now uses `weapon=axe` in place of the mace & round shield stand-in; the Guardian Shield is left out because the builder has no axe-and-shield set. War Kratos keeps the Blades of Chaos. Three sheets rebuilt with `node tools/build_named_sprites.js --only=<card>`.
- **Verification** — `build_named_sprites.js --check`, every `tools/test_*.js` (only `test_universe_select.js` fails, on main too), contact sheet and frame pictures in `shots/kratos-axe/`.
- **Godot impact** — none: baked sheets only.

Latest request (2026-12-29, Axe and Twin axes)
- **Implementation** — The owner asked for an Axe and a Twin axes weapon. LPC's war axe is share-alike only, so `tools/lpc_kit.js` adds `axe` (heavy swing, Twirl as its second way) and `dualaxe` (both grips) on the mace, and `axe()` in `tools/build_lpc_kit.js` repaints every mace frame as an axe (wooden haft, bearded steel head, edge forward). `js/attack_styles.js`: axe family blunt, heavy, leaps in, thrown end over end and recalled.
- **Verification** — `test_lpc_kit.js` (new axe checks: no mace head left, edges drawn), `test_gun_attacks.js`, older kit PNGs byte-identical, frame pictures via `tools/kit_frames.js`.
- **Godot impact** — baked kit rows only, like the spear and trident.

Latest request (2026-12-29, weapon styles, boxing and kicks, polearms, spell book, sword & pistol)
- **Implementation** — The owner asked for a gun-and-sword weapon, an alternate wielding style for every weapon, a boxing first attack with a kung fu kicking alternate, spears and tridents with animations, and a floating book. Weapons carry `alt` (tools/lpc_kit.js `styles`), built into `AVLpcKit.styles[weapon]` and picked by `look.grip` in a Style row. `tools/build_lpc_kit.js` adds `FIGHT.box`, `KICK`, `HOLD.reverse`/`HOLD.twirl` (single weapon drawn on the `dual` body frames), `GUNSWORD`, `polearm()` and `tomeArt()`. `js/attack_styles.js` has the spear/trident/gunsword/tome families, javelin missiles and `record.fire` for firing styles.
- **Verification** — `test_lpc_kit.js` (10675 checks), `test_gun_attacks.js`, older kit PNGs byte-identical, five browser tests on GitHub's Chromium, frame pictures via `tools/kit_frames.js`. No physical phone test.
- **Godot impact** — baked attack rows plus style data (`docs/GODOT_PORT.md`).
- **Notes for next change** — a style with `body` borrows that motion's sheets (lpc_custom `stack`); `walk: true` hides the weapon's `own` layers in walk. Kicks start from walk 5-7 (walk 1-3 leave the hips bare).

Latest request (2026-12-29, pistol attacks that read as shooting)
- **Implementation** — The owner said the Pistol and Twin pistols attacks did not look like shooting (they played the slingshot's bow draw). `GUNPLAY` in `tools/build_lpc_kit.js` builds two new kit attack motions from poses every outfit has: `shoot_pistol` (holstered, draw, arm held straight out, a shot with a muzzle flash and the arm and pistol kicking back, then lowered) and `shoot_twin` (both arms out, a pistol in each hand, four shots alternating far and near). `js/attack_styles.js` fires the bullet on the shot frame (`GUN_FIRE`), and a GUN move by a pistol holder plays this attack instead of drawing a prop. Sprite builder names: Aim and fire, Alternating fire.
- **Verification** — `test_lpc_kit.js` (9074 checks), `test_gun_attacks.js`, every older kit PNG byte-identical; frame sheets checked for all 17 tops on both bodies; browser tests on GitHub's headless Chromium. No physical phone test.
- **Godot impact** — Baked attack rows like the others; only `GUN_FIRE` timing is new (in `docs/GODOT_PORT.md`).

Party, Map and quick controls
- Keep the map inside pause. Open Gear from the fighter card and edit Style inside Sprite. Godot should retain the fighter ID across subviews and reuse map rendering while paused.
- Open learned moves from a fighter’s equipped rows. The old Moves tab gives way to Map beside World. Quick Options writes the same AutoBattle setting as combat.
- Render the merchant wallet from current values and refresh mounted currency counters on save. Keep prices and save format unchanged.
- Chromium checks cover Party navigation, move progression, merchants, Map, AutoBattle and the arcade style.
- Godot impact — use the existing map and party scenes and update balance labels on a currency change signal.

Settings → Clear data (2026-12-28)
- A 🗑️ Clear data pill beside the mute chip on Settings asks first (Keep my data has the focus), then removes every `animevs…` key on this device and reloads to a fresh title. Other keys on the origin stay. Account reset has a slot in `AVDeviceData.scopes`.
- Checked `tools/test_device_data.js`, `tools/test_clear_data_browser.cjs` (eight sizes plus the clear itself), menu navigation, arcade style and title tests on GitHub's Chromium. No physical phone.
- Godot impact — deleting the user:// files after a ConfirmationDialog. No rules or save-shape changes.

Move readability
- Raise Arm grid labels above the art and wrap long names. Separate power and stamina in Moves and shops. Preserve vector proportions with responsive right-side artwork.
- Checked Gear, Protections, Equipped and Learned in Chromium at 320×568, 375×667, 390×844 and 844×390. Checked Dojo, Arcana, Choose Hero and battle using test fixtures.
- Godot impact — keep label controls above aspect-preserving textures and size pages from the wrapped rows.

Original arcade controls
- The main glass opens the existing fighter choices or resumes the saved adventure in either orientation.
- Keep both picker lists inside the deck footprint. At 390×844 the stage stays 267 px tall after opening skins and returning.
- Godot impact — overlay scrollable lists on the player without changing its minimum size.

Enhancer artwork
- Show enhancer mechanics with gauges, transfers and swaps on dark instrument panels. Brace trades attack for move power and Rage trades defense for move power.
- Godot impact — cache one scene per enhancer type. No gameplay, card or save changes.

Element artwork
- Distinguish all 25 move elements by shape across draft, Party, shops and combat. Preserve enhancer art and existing state colors.
- Godot impact — stretch one layered illustration across each move button. No changes to rules or saves.

Connected FAB trays (2026-12-28)
- Fit Full Scan between the top of the hand and the dock. Check card restoration, Build and Moves, and horizontal overflow.
- Align Abyss Menu, Guide, Party, move details, Pacts and the shared full Fighter Scan with both flanks. Preserve the raised FAB, scroll room, fighter bubbles and standalone menus.
- Checked the title-to-Abyss battle route at 390×844, 844×390, 375×667 and 1366×768. Also ran the Adventure fighter bubbles fixture and arcade style tests. Simulated insets only, no physical phone.
- Godot impact — attach panels to the top edge of the dock buttons. No state or rules changes.

Abyss Party, crossings and Seven Deadly Sins (2026-12-28)
- Party uses Choose Hero details and preserves the fighter and map. A banked crossing stays at its diamond through reload until Continue. Foe Focus refreshes unlocked 7ds summons. Corrected Haki, Scheduled Death and Equivalent Exchange text.
- Checked Party, saved crossings, layer transition, foe and ally Focus, arcade style, simulation and Node tests. test_universe_select.js also fails on untouched main over mobileMenu. No physical phone.
- Godot impact — share the inspector, migrate Abyss runs to v4, and reuse summon refresh.

Arcade rotation (2026-12-28)
- Follow the fixed layout viewport and cancel obsolete room swaps. Restore focused buttons and avoid restarting music.
- WebKit reproduced a wrong-room switch on main with a stale viewport event. Check Continue and Create in one session. Physical iPhone verification remains open.

Pacts dock (2026-12-28)
- Choose Hero → Pacts now shares the Abyss dock. Inspect shows requirements and Bind uses the existing purchase handler.
- Checked the arcade style, pure Pact suite and Chromium at 390×844, 844×390, 375×667 and 1366×768. No physical device test.
- Godot impact — reuse the navigation dock with a gem badge. No rules or save changes.

Latest request (2026-12-26, guns in the weapon selection): the owner did not see guns among the sprite builder's weapons.
- **Implementation** — `Pistol` and `Twin pistols` in `tools/lpc_kit.js`; `pistolArt()` in `tools/build_lpc_kit.js` draws a pixel pistol in the fist on the shoot frames and holstered on the hip elsewhere (twin: a second one in the belt), placed by the slingshot's frames. Family `gun` in `js/attack_styles.js`: ranged moves fire bullets; Gun moves draw one or two pistols as before.
- **Verification** — `test_lpc_kit.js`; `test_sprite_builder_browser.cjs` checks both choices and their styles. Kit rebuilt: every existing kit PNG came out byte for byte. No physical phone test.
- **Godot impact** — Two more kit options with ordinary layer sheets; nothing new to port.

Latest request (Abyssal Pacts visual polish)
- Added the gold gem badge, arcade back button, dashed locks, gold affordable seals and mint bound action. No rule or save changes.
- Verification — 100 scripted routes and purchase checks. Godot impact — mirror button styles and seal states on existing controls.
Latest request (2026-12-28, merge Abyssal Pacts into the 8-layer 100-floor Abyss)
- **Implementation** — Merged main's Abyssal Pacts, crossings, gem wallet and v3 run save into the 8-layer descent. Layer 1 still shows 12 floors. Crossings sit between every non-final floor, including after layer awards, so claiming Floor 12 or Floor 94 stays on that boss until the diamond is rolled. Final Layer bosses remain on 95, 96, 98 and 100, with full-heal boons on 97 and 99. An older 18-floor run cannot resume on the new map; the gem wallet is kept.
- **Godot impact** — Pact, crossing and gem rules stay in pure `js/abyss.js` and `ABYSS` data. Run save is `v: 3` on `animevs_abyss_run_v1`. Adventure save v24 unchanged.

Latest request (2026-12-28, 8-Layer 94-stop Abyss, growing eldritch horrors, progressive token-centered darkness, Floor 12 & Floor 94 twist cutscenes, and 6-floor Final Layer Boss Gauntlet 95–100)
- **Implementation** — Expanded The Abyss (`js/data.js`, pure `js/abyss.js`, `js/abyss_intro.js`, `js/abyss_view.js`, `js/game.js`, `css/style.css`, `index.html?v=abyss8layers1`) from 18 stops into a 100-floor multi-layer descent while keeping the twists spoiler-free until reached (`AVAbyss.visibleTotal`: `12 → 94 → 100`):
  - **Layer 1 (Floors 1–12) & Floor 12 Twist**: Layer 1 presents as 12 floors across Ruin Shaft (1–4), Crystal Cavern (5–8), and Rift Core (9–12). Defeating the Floor 12 Boss opens the **Completion Awards** screen (`layerClearScreen`: trophy, gold bounty, full party heal, permanent party ATK/DEF/HP surge, and 4-choice bonus cache), then launches the new **`playLayerReveal`** cutscene revealing that was only Layer 1 of **8 layers (94 numbered stops)**.
  - **8 Layers (94 stops) with Distinct Art, Growing Eldritch Monsters & Progressive Darkness**: Defined all 8 layers in `ABYSS.layers` (*Upper Chasm*, *Sunken Ossuary*, *Crimson Crucible*, *Astral Frost-Sea*, *Whispering Mire*, *Eclipse Clockwork*, *The Drowned Horizon*, *The Unseeing Maw*), each with unique color palettes, animated chasm props, per-stop landmarks (`paintStopLandmark`), species-distinct eldritch monsters scaling from `1.0×` to `2.88×` (`paintEldritchHorror`), and progressive token-centered darkness (`darknessAt`/`lightRadiusAt`, `paintDarknessOverlay`, `.is-in-dark`) culminating in Layer 8 pitch-blackness where nothing outside your token location is visible. Added a compact cleared-layer switcher pill (`.abyss-layer-pill`) and layer-tinted backdrop once Layer 1 is cleared.
  - **Boss Fight Mechanics on Every 12th Floor + 94, 95, 98 & 100**: Defined `ABYSS.bossFloors` & `ABYSS.bossProfiles` across all 12 boss floors (`12, 24, 36, 48, 60, 72, 84, 94, 95, 96, 98, 100`) using non-repeating database boss cards, rolled boss gear, scaling `hpMult`, and real `D.MECHANICS` tactics wired through `buildEncounter` in `js/game.js` so `preBattle` displays full Boss Tactics.
  - **Floor 94 Fake-Out Ending & Hidden Final Layer (Floors 95–100)**: Defeating Floor 94 awards grand "Abyss Conquered!" completion rewards, then plays **`playFinaleReveal`** unveiling the hidden **Final Layer (`The True Core`, Floors 95–100)** — a boss gauntlet on Floors `95, 96, 98`, and the 6-mechanic True Final Boss (**The Abyssal Singularity**) on **Floor 100**, with midpoint **Full Heal & Distinct Random Mythic Boon Sanctuaries** (`ABYSS.boons`, `rollBoon`/`claimBoon`, `boonScreen`) on **Floors 97 & 99**.
- **Verification** — Passed `node tools/test_abyss.js`, `node tools/simulate.js 1 20`, `tools/test_abyss_browser.cjs` (including Layer 1 12-stop veil, Floor 12 Boss tactics, Floor 12 Awards → 8-Layer cutscene → Layer 2, Layer 8 pitch-black darkness check, Floor 94 Awards → Final Layer cutscene → 6-stop Final Layer, Floor 99 Heal & Boon → Floor 100 6-tactic True Final Boss, iPhone SE, Landscape, and Desktop 1440×860 with `0px` scroll overflow and `0` errors), `tools/test_abyss_cabinet_browser.cjs` (added `CHROMIUM_PATH` support), and `tools/test_arcade_style_browser.cjs`. Visually inspected mobile Playwright screenshots across Floor 12 Awards, Layer 2, Layer 5, Layer 8 darkness, Final Layer, and Floor 99 Boon. Physical phone testing remains open.
- **Godot impact** — Pure & data-driven (`ABYSS.layers`, `finaleLayer`, `bossProfiles`, `boons` in `js/data.js`; 100-floor planning, darkness/light curves, layer rewards, and boons in pure `js/abyss.js`); chasm art, growing eldritch monsters, radial darkness mask, and two new cutscenes are web presentation (`js/abyss_intro.js`, `js/abyss_view.js`, `css/style.css`; updated `docs/GODOT_PORT.md`). Abyss run save bumped to `v: 2` (restores v1 cleanly); adventure save v24 unchanged.
Latest request (2026-12-27, smooth portrait-to-landscape arcade rotation on phones)
- **Implementation** — Fixed iOS Safari / Home Screen PWA rotation getting stuck in `.portrait-lounge` and made rotation between the portrait diorama and landscape arcade seamless (`js/game.js`, `css/style.css`, `index.html?v=arcaderot2`):
  - **Multi-signal rotation detection (`js/game.js`):** Replaced the single `matchMedia('(orientation: landscape)')` listener with a unified watcher across `matchMedia`, `window resize`, `orientationchange`, `visualViewport.resize`, and `screen.orientation` (cleaned up on view exit via `setView({ destroy })`), using `isLandscapeViewport()` plus short rAF/timeout settle polling so iOS Safari firing `matchMedia`/`orientationchange` ahead of `innerWidth` never drops the rotation.
  - **Smooth crossfade & background preload (`js/game.js`, `css/style.css`):** Quietly preloads the opposite orientation's backdrop once the current room paints, dims the outgoing room (`.is-rotating`), powers on the rotated room's cabinet and CRT screens immediately (`instantPower: true`, no 560ms dark reboot or white power-on flash), and crossfades in over 260ms (`.rotate-in`, disabled under reduced motion / calm FX).
- **Verification** — Updated and passed `tools/test_portrait_arcade_browser.cjs` (including simulated iOS delayed-`innerWidth` `orientationchange` race and landscape stage refit checks), `tools/test_arcade_style_browser.cjs`, and `node tools/simulate.js 1 20`. Visually inspected the post-rotation iPhone 13 landscape screenshot. Physical iPhone Safari verification remains open for the owner.
- **Godot impact** — Presentation-only (`js/game.js`, `css/style.css`; updated `docs/GODOT_PORT.md`). Save v24 unchanged.
- **Notes for next change** — Keep rotation teardown in `setView({ destroy })`. iOS can report orientation before the viewport size flips, so remount with the watcher’s chosen `opts.mode`, not a fresh `innerWidth` read. `tools/test_portrait_arcade_browser.cjs` covers the delayed `orientationchange` case.

Latest request (2026-12-27, merge and deploy Abyssal Pacts)
- Implementation — preserved the portrait arcade and enhancer targeting while merging the crossings and 25 pacts.
- Verification — four Chromium sizes, migration and 100 scripted routes. No physical phone testing.
- Notes for next change — keep the v1 storage key when loading Abyss v3.

Latest request (Abyssal Pacts)
- Replaced the draft perk grid with a zoomable five-path seal, 25 upgrades and explicit binding. Preserved six earlier purchase IDs and the midpoint rolls.
- Verified the four Chromium layouts, one-use lethal-hit recovery, 100 routes, migration, simulator and Node suite except the known mobileMenu assertion. No physical phone.
- Godot impact — port radial controls, v3 snapshot and the Deathless hook.

Latest request (Abyss crossings and permanent Roots)
- Added 17 seeded quick events between 18 floors, a six-perk tree at draft, separate versioned local gems and a battle result checkpoint. V1 saves retain the intended next stop.
- Tested 100 scripted routes, four Chromium sizes, cabinet resume, arcade styling and reward recovery. Mobile stability passed with a temporary null-safe wait at line 207. The universe settings test also fails on unchanged main over mobileMenu. No physical device check.
- Godot impact — pure seeded rules and JSON, with a modal and smaller map markers to port.

Latest request (2026-12-27, portrait vertical arcade diorama + Settings Simple swap-back)
- **Implementation** — Built the vertical **Portrait Arcade Diorama** (Layout 2) for upright phones (`assets/arcade-aisle-portrait.webp`, `1152×864`, `js/arcade.js`, `js/game.js`, `js/data.js`, `css/style.css`, `?v=portraitarcade3`):
  - **Portrait diorama stage (`ROOMS.portrait` in `js/arcade.js`, `.portrait-lounge` in `css/style.css`):** Full-viewport no-scroll vertical stack with safe-area-aware header, upper living `1152×864` illustrated arcade diorama (angled live `ANIME VS+` town/saved-game cabinet with the `Ⅱ PAUSED` screen & party members projected into its lower `.cab-party-panel` bay, weathered `VS TURBO II` Out-of-Order Abyss cabinet with falling sign & floor drop, 4 tappable swaying hanging lamps, night skyline street, `OPEN` sign, back-row pixel-pop screens, running/peeking alley cat, and 2 stacked Theatre CRT TVs with channel zapping & `Theatre ▸`), 3 crisp full-width paper-arcade menu cards (`CONTINUE` / `NEW GAME` / `SETTINGS` or `CREATE YOUR VS FIGHTER` / `SELECT A PREMADE` / `SETTINGS`) with CRT push-in (`AVArcade.enter`) and Back pull-back (`AVArcade.leave`), and a full-width directly-playable `ANIME VS+ BOOMBOX` in `.portrait-av-bay` (no side bars).
  - **Settings swap-back (`mobileMenu` in `js/data.js`, `arcadeRoomMode()` in `js/game.js`):** Updated the existing 2-option `Menu style` setting (`Arcade` = arcade room in both landscape and portrait; `Simple` = classic card-and-boombox menu in both orientations). Rotating a phone swaps cleanly between the 2-TV portrait diorama and 3-TV landscape aisle.
  - **Tests:** Added `tools/test_portrait_arcade_browser.cjs` and updated portrait assertions in `tools/test_arcade_pullback_browser.cjs` and `tools/test_continue_arcade_browser.cjs`.
- **Verification** — Passed `node tools/simulate.js 1 20`, `tools/test_portrait_arcade_browser.cjs` (`390×844`, `402×817` with 59px/21px safe areas, `375×667`, `320×568`, TV zapping, direct boombox, Abyss cabinet, rotation, and `Arcade` ⇄ `Simple` swap-back), `tools/test_arcade_style_browser.cjs`, `tools/test_arcade_pullback_browser.cjs`, `tools/test_arcade_sign_browser.cjs`, `tools/test_continue_arcade_browser.cjs`, and `tools/test_abyss_cabinet_browser.cjs`. `tools/test_arcade_aisle_browser.cjs` passed all desktop aisle/lamp/back-row checks and timed out on pre-existing landscape `box.inert = true` at `.bb-skin-key`. Visually inspected live Playwright screenshots on iPhone 13, iPhone SE, `320×568`, and landscape. Not tested on a physical phone.
- **Godot impact** — Presentation-only (`assets/arcade-aisle-portrait.webp`, `js/arcade.js`, `js/game.js`, `css/style.css`, backdrop key & copy in `js/data.js`; updated `docs/GODOT_PORT.md`). Save v24 unchanged.

Latest request (2026-12-28, Drain and all enhancers can target enemies or allies)
- **Implementation** — Updated all 22 enhancers in `js/data.js`, `js/engine.js`, and `js/game.js` (`?v=enhany1` in `index.html`) so `DRAIN` and every other enhancer can target enemies or allies:
  - **Pure data (`js/data.js`):** Switched `ATK`, `DEF`, `STAM`, `HLT`, `CREATION`, `RAGE`, `BRACE`, `BZRK`, `CRYSTAL`, `GROWTH`, and `STANCE` to `target: 'all'` (any living fighter: self, ally, or foe) and `DRAIN`, `FLOG`, `WITHER`, `CONFUSE`, `FEAR`, `WAVE`, `BLAST`, `DESTRUCTION`, `SOULCHAIN`, and `GAMBLE` (alongside `LIFE`) to `target: 'any'` (any other living fighter: foe or ally). Updated `DRAIN` (`armLabel: 'Steal Stamina'`), `CONFUSE`, `FEAR`, and target-neutral descriptions.
  - **Pure engine & AI (`js/engine.js`):** Supported `target: 'all'` in `actInner()` and `doSummon()` with dynamic `anim.side` based on the actual target's side; updated `RAGE`, `BRACE`, `BZRK`, `CRYSTAL`, `GROWTH`, and `STANCE` to affect the chosen target `t`; updated `DRAIN` to steal stamina from foes or allies; and expanded `enhancerPlan` `DRAIN` to urgently deny a foe's incoming Ultimate (`{ uid, urgent: true }`), push hurt allies into Focus, or steal stamina from foes/allies to reach Ultimate.
  - **Battle UI & guide (`js/game.js`):** Updated `chooseAction`, `unitHtml`, `promptHtml`, `targetUids`, Studio preview targeting, and Codex/Guide/Glossary labels for `'all'` and `'any'` (keeping `BT.practice` auto-targeting self on `'all'` so Sakura's Battle Tutorial `HLT` lesson stays 1-tap).
- **Verification** — Passed `tools/test_element_rules.js` (all 22 enhancers target `'all'`/`'any'`, `DRAIN` on ally & foe, `RAGE`/`STANCE` on ally & foe, `FLOG` on ally), `tools/test_ai.js` (5 `DRAIN` cases including urgent foe Ultimate denial), `tools/test_move_trees.js`, `tools/test_early_summoner.js`, `tools/test_combat_tutorial.js`, `tools/test_tactician.js`, `tools/test_wave_charge.js`, `tools/test_draconic.js`, `tools/test_abyss.js`, `tools/simulate.js 1 20`, `tools/test_wave_browser.cjs`, `tools/test_move_arms_browser.cjs`, `tools/test_arcade_style_browser.cjs`, and live 2v1 battle targeting check.
- **Godot impact** — Rules and data in `js/data.js` and `js/engine.js` (documented in `docs/GODOT_PORT.md`); UI targeting is presentation-only (`js/game.js`). Save v24 unchanged.

Latest request (2026-12-28, mobile Abyss Choose Hero landscape space & dedicated move/item detail page)
- **Implementation** — Reworked Abyss Choose Hero (`js/abyss_view.js`, `css/style.css`, `index.html?v=abyssdetail1`) to eliminate wasted landscape space and make long trait/move/item rules completely readable on mobile and desktop:
  - **Landscape layout fix (`css/style.css`):** Scoped `.abyss-p-sheet .abyss-trait-bar` in the `@media (orientation: landscape) and (max-height: 520px)` party-sheet rule so it no longer forces `.draft-kit` into a cramped 2-column grid, removed `#abyss-build-tip`, stretched `.draft-kit` to fill 100% of `.abyss-build-panels`, added horizontal `safe-area-inset` padding on `.abyss-shell`, and scoped the Arm sheen to `.abyss-move-chip.is-arm::after`.
  - **Dedicated Move/Item Detail Page (`js/abyss_view.js`, `css/style.css`):** Clicking any move, title, arm (including `.draft-effect`), summon, or trait plays `previewCast` and opens `.draft-detail` filling the exact `.draft-kit` move area space (`position: absolute; inset: 0`, zero layout shift) showing full element/enhancer/title/summon/trait descriptions and a generous full-width `← Return to Moves & Gear` button (`40–44px` tall; Escape also returns). Guarded `previewCast` against negative rAF delta / negative ellipse radii.
- **Verification** — Updated and passed `node tools/test_abyss_browser.cjs` (portrait `390×844`, SE portrait `375×667`, landscape `844×390`, desktop `1440×860`, zero page errors), `node tools/test_abyss.js`, `node tools/simulate.js 1 20`, and `node tools/test_arcade_style_browser.cjs`. Visually inspected Playwright screenshots across iPhone 13 portrait/landscape, iPhone SE portrait/landscape, and Desktop 1440×860 (`0px` page overflow and `0px` detail-body scroll overflow even on the 284-char One Punch Man trait and Siegelings `Notch Link · Reaction Chain`). Physical phone testing remains open.
- **Godot impact** — Presentation-only (`js/abyss_view.js`, `css/style.css`; updated `docs/GODOT_PORT.md`). Pure modules and save v24 unchanged.

Latest request (2026-12-27, Summary return) - Merge, deploy and check mobile compatibility.
- Implementation - Paint the loading card and stream distant terrain after battle on phones.
- Verification - Four reward recovery cases and arcade styling passed in Chromium. Physical crash unconfirmed.

Latest request (2026-12-28, mobile crash investigation & memory hardening on post-battle subclass selection)
- **Implementation** — Investigated mobile crashes after winning a random encounter and picking an ally's Lv 3 subclass (e.g. Kaede → Blood Knight) and fixed the GPU/canvas backing-store leaks and preview memory spikes along `Overworld → Battle3D → Cutscene → Level-up Battle3D preview → Overworld`:
  - **Bounded LPC frame-canvas cache (`js/lpc_sprites.js`):** Converted `canvases` into a bounded LRU cache (`96` on small touch screens, `256` on desktop) and added `AVLpc.trimCache(limit)` that zeroes evicted `<canvas>` backing stores (`width = height = 0`) so 192×192 subclass attack frames cannot accumulate unbounded iOS IOSurface memory.
  - **Battle3D resource disposal & lightweight mobile preview (`js/battle3d.js`):** Moved `lpcTexCache` onto each `Battle3D` instance (`this._lpcTex`) so every uploaded LPC/FX frame texture disposes on teardown; cleared `texCache` and zeroed owned `canvasTex` backing canvases in `releaseResources()`; added `clearFx()`; called `AVLpc.trimCache()` on `destroy()`; and made `preview: true` genuinely lightweight on mobile (skip `preloadFx()` and 3× `1024×128` ridge canvases, trim trees/particles/sky segments, cap preview `renderHeight` to `<= 220` and overlay DPR to `1`, and use `powerPreference: 'default'` on low-end mobile).
  - **World3D & Cutscene canvas cleanup (`js/world3d.js`, `js/cutscene.js`):** Zeroed evicted `sprCache` canvases in `rememberSprite()` and cleared `sprCache` inside `World3D.releaseParked()`; released `PixelForge` frame buffers (`res = null`) and zeroed the cutscene `<canvas>` on teardown.
  - **Level-up choice hardening (`js/game.js`):** Removed the `webglcontextlost` fallback listener before intentional `preview.destroy()`, cleared active FX/motion when switching options, paused preview on `visibilitychange`, and guarded `#confirm-path` against touch double-taps. Bumped `?v=mobmem1` in `index.html`.
- **Verification** — Passed `node tools/simulate.js 1 20`, `tools/test_mobile_stability_browser.cjs` (`peak one renderer`), `tools/test_reward_recovery_browser.cjs` (all 4 mobile cases including subclass preview + context loss + recovery), `tools/test_arcade_style_browser.cjs`, and a dedicated Kaede Lv 2 → Lv 3 Blood Knight wild-encounter mobile test (preview framebuffer `215×219`, 1× DPR overlay, rapid cycling, double-tap guard, `peakGL: 1`, 0 errors). Physical iPhone Safari testing remains open.
- **Godot impact** — Presentation/web memory management only (`js/lpc_sprites.js`, `js/battle3d.js`, `js/world3d.js`, `js/cutscene.js`, `js/game.js`; updated `docs/GODOT_PORT.md`). No save, data, or engine rule changes.

Latest request (2026-12-28, mobile landscape title buttons & full-screen mobile Abyss intro)
- **Implementation** — Updated mobile landscape `.lp-menu` rules (`@media (orientation: landscape) and (max-height: 520px)` in `css/style.css`) so only the `.lead` button (`ADVENTURE`) stays horizontal (`1.55fr`) while all secondary buttons (`ABYSS`, `HOW TO PLAY`, `SETTINGS`, `THEATRE`, `SOUND`) stack icon-above-label cleanly in equal `1fr` columns using direct-child `> span` sizing. Hid `.cine.abyss-intro .cine-bar` on mobile/touch viewports (`@media (max-width: 900px), (pointer: coarse)`) so the Abyss intro canvas fills 100% of the phone screen edge to edge with captions positioned clear of `Skip ▸▸`. Integrated with `origin/main` (PR #184 `.lp-adventure`, save v24) and bumped `css/style.css?v=mobfix2` in `index.html`.
- **Verification** — Passed Playwright overflow and full-screen checks across iPhone 16 Pro landscape (`874×381`, 59 px safe areas), iPhone 13 landscape (`844×390`, 47 px safe areas), iPhone SE landscape (`667×375`) with and without a save, plus Abyss intro full-bleed checks on iPhone 13 portrait (`390×844`), iPhone SE portrait (`375×667`), and iPhone 13 landscape (`844×390`). Passed full `gamedeploy` preflight (all Node tests, `simulate.js 1 20`, `tools/test_arcade_style_browser.cjs`) and `tools/test_abyss_browser.cjs`. Visually inspected screenshots; not tested on a physical phone.
- **Godot impact** — Presentation-only (`css/style.css`); landscape mobile title menu keeps only the lead button horizontal and mobile Abyss intro runs without letterbox bars (updated `docs/GODOT_PORT.md`). No save or engine changes.

Latest request (2026-12-28, life steal should take life straight from the opponent)
- Implementation: `ENHANCERS.LIFE` (target 'any', from #182) steals flat AP + 9% of the target's current HP, tuned in `D.LIFE_STEAL`; a foe loses it through `dealRaw` and never more than it has left, an ally keeps 1 HP. `enhancerPlan` LIFE steals from a foe only when the caster is missing at least the heal and drain + heal beats its best hit. The owner chose to keep the Life bosses harder: `LIFE_STEAL_HARD` in `tools/test_world_areas.js` (simmerdown/lid, thousandstep/teacher) and a 50% floor for an armed party against Zagred in `tools/test_black_clover_campaign.js`.
- Verification: `tools/test_element_rules.js` (foe drain past shields, crit, full-HP cap, finishing drain, ally keeps 1 HP, LIFE hits and Double Strike heal 40% each), `tools/test_ai.js` (three LIFE cases), every other node test and `simulate.js 1 20`.
- Godot impact: rules and data only.
- Notes for next change: stealing whenever hurt (the #182 AI rule) made Marco and Muichiro much harder; the heal-aware rule is what keeps the looser checks passing.

Latest request (2026-12-27, the desktop arcade room on sideways phones)
- Implementation: `arcadeRoomFits()` in `js/game.js` replaces `isDesktopLounge()`: a coarse pointer gets the room when the window is wider than tall; otherwise the old `>= 900×640` rule holds. It also decides the backdrop preload and the Back pull-back. A `matchMedia('(orientation: landscape)')` listener re-renders Create Your Fighter when the device turns. CSS under `@media (pointer: coarse)` insets the room by the side safe areas and gives Back a bigger pill plus an `::after` tap area; the header clip keeps a tab under Back so the tap area isn't cut.
- Verification: scratch-branch workflow pictures on 667×375, 844×390 (with and without a notch), 932×430, 800×360 and 1180×820, upright 390×844 and desktop 1366×768; tap Create zoom and Back; rotation. Arcade aisle, style, sign, Abyss cabinet and pull-back browser tests on GitHub Actions; menu navigation sideways checks updated (Back tap rows, the three cards, wait for the zoom).
- Godot impact: presentation only. Pick the ArcadeRoom scene for landscape windows too.
- Notes for next change: the room's toys are tiny on phones on purpose; the menu-navigation test checks only Back and the three cards there. Two live rooms on software WebGL starve each other, so phone checks in the pull-back test run after the desktop page closes.
Latest request (2026-12-27, early-battle scaling & Level 1 Summoner elemental familiar)
- **Implementation** — Added pure data tables `EARLY_BATTLE` and `SUMMONER_FAMILIAR` in `js/data.js` and pure engine rules `earlyBattleScale`/`applyEarlyScale`, `starterSummon`, and `summonLevelUnlocked` in `js/engine.js`:
  - **Early-battle scaling (`EARLY_BATTLE`)**: in `newBattle` (right after `applyLevelGap`), non-boss foes at levels 1–4 scale down in HP (`0.45→0.78`), ATK/DEF (`0.80→0.95`), AP (`0.85→0.97`), opening Shield (`0.25→0.85`), and opening Parry/Barrier caps (`0/1/1/2`) while the party averages ≤ 4, plus `-16%` HP per extra foe when outnumbered (`perExtraFoeHp`). Bosses, Lv 5+ fights, and `meta.noEarlyScale` are untouched. Solo Lv 1 Road Ambush dropped from 6–17 rounds (0% win on Reckless Monstrosity) to 1.9–4.0 rounds (100% win across all 10 classes).
  - **Level 1 Summoner elemental summon (`SUMMONER_FAMILIAR`)**: Summoners unlock summoning from Level 1 (`summonLevelUnlocked`) and receive an innate elemental familiar in `makeUnit` whenever no pet is equipped (`power: 65`, `attack: true`, matching `u.element`). `summonTarget`, `doSummon`, and `petDesc` honor `attack: true` so `LIFE` (which overlaps `ELEMENTS` and `ENHANCERS`) and every other element strike as elemental damage with full affinities and element effects. Updated `js/game.js` (`activePet`, Party/Gear cards, summon Unequip, `unlockChick` keeping a Summoner's familiar active while adding Chick to owned summons, battle HUD damage-type label + targeting affinity preview, Studio preview element) and bumped `?v=early1` in `index.html`. Added `tools/test_early_summoner.js`.
  - **LIFE enhancer always steals HP (`ENHANCERS.LIFE`)**: switched `ENHANCERS.LIFE` from giving HP to an ally (`target: 'ally'`) to `target: 'any'` ("Steal HP"), always stealing `flat AP + 9%` of the target's current HP to heal the caster — whether used on a foe (`dealRaw`) or an ally (leaving allies with at least 1 HP). Updated `enhancerPlan`, targeting UI/previews (`js/game.js`, `js/training_room.js`), `tools/test_element_rules.js`, and `tools/test_ai.js`. Bumped `?v=early2` in `index.html`.
- **Verification** — Passed `node tools/test_early_summoner.js`, `tools/test_class_timing.js`, `tools/test_combat_tutorial.js`, `tools/test_affinity.js`, `tools/test_ai.js`, `tools/test_tactician.js`, `tools/test_turn_order.js`, `tools/test_move_trees.js`, `tools/test_element_rules.js`, `tools/test_draconic.js`, `tools/test_wave_charge.js`, `tools/test_abyss.js`, `tools/test_site_scenes.js`, and `node tools/simulate.js 1 20 1`. Verified in headless Chrome (Playwright) on iPhone 13 (`390×844`) and iPhone SE (`375×667`) with screenshots for Level 1 LIFE and PSYCHIC Summoners in Road Ambush (scaled 473 HP, 0 Parries, live 3D familiar spawn, elemental hit/drain/weakness, free turn kept, 0px scroll in Party & Gear), plus Lv 4 reward summary, premade Chick, and Gear equip/unequip checks. `test_arcade_style_browser.cjs` and `test_premade_start_browser.cjs` timed out clicking the landing page under CPU-only SwiftShader WebGL load on this VM (0 page errors). Not tested on a physical phone.
- **Notes for next change** — `applyEarlyScale` runs in `newBattle` right after `applyLevelGap` for non-boss foes ≤ Lv 4 while party average ≤ 4; pass `{ noEarlyScale: true }` in `meta` for raw-HP Lv 1–4 fixtures. `ELEMENTS.LIFE` and `ENHANCERS.LIFE` share the `'LIFE'` key: elemental attack summons set `attack: true` so `summonTarget`/`doSummon`/`petDesc` route them to `strike()`, while `ENHANCERS.LIFE` uses `target: 'any'` and always steals HP.
- **Godot impact** — Pure & data-driven (`EARLY_BATTLE` and `SUMMONER_FAMILIAR` in `js/data.js`, `applyEarlyScale`/`starterSummon`/`summonLevelUnlocked` in `js/engine.js`); UI changes are presentation-only (documented in `docs/GODOT_PORT.md`). Save v23 unchanged.

Latest request (2026-12-27, out-of-order sign falls flat and goes into the Abyss)
- Implementation: The VS Turbo II sign now tumbles off the glass and lies flat on the carpet in front of the cabinet (`drop-notice` ends on the resting transform, which is also the base style), and it stays there. The second press calls `suckSign` from `floorDrop`: the sign lifts, hovers while the floor cracks, then spirals into the opening and is gone by 1 s, before the camera falls at 1.03 s.
- Verification: `tools/test_arcade_sign_browser.cjs` (resting spot and flatness, staying put, pull-in seeked frame by frame, reduced motion) plus the Abyss cabinet, aisle and paper-arcade browser tests, run on GitHub Actions.
- Godot impact: presentation only. A Tween on the sign sprite.

Latest request (2026-12-27, pull back out on Back)
- Implementation: Back from Create, Choose and Settings on desktop plays the CRT push-in in reverse (`AVArcade.leave`). The old menu shrinks onto the cabinet glass over 1.8 s, then fades into the attract picture; the room is live in `#app` from the start. `AVArcade.freeze` keeps canvas pictures before the old view is torn down.
- Verification: `tools/test_arcade_pullback_browser.cjs` (frame sizes shrink, room returns to its fitted transform, click, Enter and resize skips, Back during the push-in, reduced motion, phones) plus the aisle, paper-arcade and menu-navigation browser tests, run on GitHub Actions.
- Godot impact: presentation only. Play the viewport camera tween backwards.

Latest request (2026-12-27, landing loading gate & desktop CRT white pop-in screen loading)
- **Implementation** — Added a brief first-load paper-arcade loading gate (`.boot-gating` / `.lp-gate`, timings in `TITLE_SCREEN.gate` in `js/data.js`) on the landing page that holds the menu band and location pill while the live 3D town preview builds its first frames, starts the party's walk immediately on live frame 2 (`immediateWalk`), and defers `warmWorld()` until the gate opens (skipped on subsequent returns to Title). On desktop Create Your Fighter (`fighterStartScreen`, `mountArcadeLounge`, `js/arcade.js`, `css/style.css`), preloaded `assets/arcade-aisle.png` after the title gate clears, gated the room container (`data-aisle-bg="loading" -> "ready"`) until the backdrop image decodes and paints first, and deferred all 5 CRT screens (live `ANIME VS+` town attract, 3 Theatre CRT TVs, and `VS TURBO II` Out-of-Order glass) to load in last with a staggered classic white CRT horizontal scan-line → vertical phosphor flash pop-in (`data-crt-power="off" -> "on"`, `.crt-power-beam`, `START_CARDS.lounge.powerOnMs`; instant under reduced motion). Bumped `?v=gate1` on `css/style.css`, `js/data.js`, `js/arcade.js`, and `js/game.js`.
- **Verification** — Passed `node tools/simulate.js 1 20`, `tools/test_title_never_empty_browser.cjs` (all 9 cases), `tools/test_arcade_aisle_browser.cjs` (with new `data-aisle-bg` and `data-crt-power` checks), `tools/test_abyss_cabinet_browser.cjs`, `tools/test_arcade_style_browser.cjs`, and a custom Playwright check verifying zero CRT screens/videos/WebGL load while `arcade-aisle.png` is delayed. Visually inspected landing gate screenshots (iPhone 13 & desktop) and desktop CRT off / white beam / lit screenshots. Not tested on a physical phone.
- **Godot impact** — Timings and labels live in `js/data.js` (`TITLE_SCREEN.gate`, `START_CARDS.lounge.powerOnMs`); the loading gate and white CRT beam are presentation-only (`js/game.js`, `js/arcade.js`, `css/style.css`; updated `docs/GODOT_PORT.md`). No save version change.

Latest request (2026-12-27, Select A Universe main-character costume sprites)
- **Implementation** — Baked the 16 main-character LPC costumes from `tools/lpc_kit.js` (`sets`) for universes without custom card sprites (`Death Note`, `Fairy Tail`, `Fate`, `Full Metal Alchemist`, `God Of War`, `Jujutsu Kaisen`, `League Of Legends`, `One Punch Man`, `Overlord`, `Persona`, `Solo Leveling`, `Soul Eater`, `Souls`, `That Time I Got Reincarnated as a Slime`, `The Eminence in Shadow`, `YuYu Hakusho`) into `assets/lpc/universe_faces.png` (128×2688, 26.7 KB) + `js/lpc_universe_data.js` via `tools/build_universe_faces.js`. Updated `UNIVERSE_SELECT` in `js/data.js` to use `uni_*` for those 16 worlds while keeping existing custom sprites (`cd_*`, `pk_Pikachu`, `sg_draco`, `rec_kaede`) for all 14 worlds that have them (`7ds`, `Attack On Titan`, `Black Clover`, `Bleach`, `Chainsawman`, `Demon Slayer`, `Digimon`, `Dragon Ball Z`, `My Hero Academia`, `Naruto`, `One Piece`, `Pokemon`, `Siegelings`, `Unbound`) and `sc_hitman` for `Katekyo Hitman Reborn` (no `sets` entry). Excluded `UNI_` from `AVLpc.allKeys()` in `js/lpc_sprites.js`, loaded `js/lpc_universe_data.js?v=uniface1` in `index.html`, and bumped `?v=uniface1` on `js/data.js` and `js/lpc_sprites.js`.
- **Verification** — Passed `node tools/build_universe_faces.js --check`, `node tools/test_universe_select.js`, `node tools/test_lpc_kit.js` (8256 checks), `node tools/test_gun_attacks.js`, `node tools/simulate.js 1 20`, and `node tools/test_arcade_style_browser.cjs`. Visually inspected Select A Universe screenshots on desktop (`1280×1080`), iPhone 13 (`390×844`), and iPhone SE (`375×667`). Mobile checks in `test_menu_navigation_browser.cjs` passed; desktop lounge checks in that test have pre-existing failures from PR #173's arcade aisle redesign. Not tested on a physical phone.
- **Godot impact** — `UNIVERSE_SELECT` remains plain data (`js/data.js`); `assets/lpc/universe_faces.png` imports directly as an `AtlasTexture` / `SpriteFrames` under the same `uni_*` keys with no runtime composition needed (documented in `docs/GODOT_PORT.md`). No save version change.

Latest request (2026-12-27, ability previews)
- Implementation: Replayable casts and summon art on the card. Element and Arm labels read together.
- Verification: Desktop non-selected card, 390, 375 and 320 pixel phone layouts inspected.

Latest request (2026-12-27, hero build cards)
- Implementation: One colored panel with combat AP, highlighted Arm slots, summon and trait. Defensive Arms add a shield to the sprite.
- Verification: Inspected 1366, 390, 375 and 320 pixel layouts and added a browser assertion for the Arm indicator.

Latest request (2026-12-27, Unified 18-stop Abyss path with predetermined & "?" mystery stops, 4 new specialty stops, PC 3-champion Choose Hero, living chasm backdrop & FAB dock)
- **Implementation** — Reworked The Abyss (`js/data.js`, pure `js/abyss.js`, `js/abyss_view.js`, `css/style.css`, `js/game.js`) into a clean **18-stop unified path** (6 equal stops per stratum) integrated with PR #168's zoomed scrollable map, stratum mist veil, Quit Run confirmation modal, always-play intro cutscene, and PR #173's hidden arcade cabinet entry (`previewSeed`, `← Arcade` header return):
  - **Music & Living Abyss backdrop**: added `MUSIC.slots.abyssDescent` (`assets/music/shadows_in_the_vents.mp3`) started on Abyss open and resumed after Abyss battles; added `paintAbyssBackdrop`/`startAbyssBackdrop` painting a low-glare animated Abyss chasm backdrop behind every `.abyss-shell` screen (obsidian cliffs, pulsing cyan/pink crystals, floating shards, drifting nebula plumes, twinkling stars, rising embers, blinking cavern eyes, soft rim lightning; ~30fps, calm-safe).
  - **Signature FAB dock & 11-stop Guide**: Left Flank **Menu** tray (Sound, Music/Boombox, Speed, Auto, Effects, Foe Cards, two-tab **Abyss Guide** covering all 11 stops and rules, Title/Arcade return saving run, and Quit Run confirmation modal), Middle HP-ringed **PARTY** FAB (slimmed-down 1–3 fighter Abyss party sheet), and Right Flank **Fight / Roll Stop / Continue** CTA.
  - **PC Choose Hero 3-champion showcase (`>= 960×600`)**: shows all 3 rolled champions side by side in calm lavender-cream cards (`max-width: 1420px`) with in-place selection and cross-card gear/move inspection; mobile keeps the single-card + bottom 3-option draft strip.
  - **18-stop unified path & 4 new specialty stops**: Floors 1, 6, 12, and 18 Boss are guaranteed predetermined combat stops; remaining 14 stops mix ~40% predetermined medallions and ~60% glowing `?` mystery medallions that spin a live arcade roulette overlay (`rollMysteryFloor`) when stepped on. Added **Summon Shrine (`summon`)**, **Item Found (`find`)**, **Trial Mini-Game (`minigame`: Crystal Stop & Rift Shells)**, and **Abyssal Altar (`shrine`)**. Bumped `?v=abyssfab8` across `index.html`.
- **Verification** — Updated and passed `node tools/test_abyss.js`, `node tools/test_abyss_browser.cjs`, `node tools/simulate.js 1 20`, `node tools/test_arcade_style_browser.cjs`, and `gamedeploy` preflight against `origin/main` (58/59 Node tests, pre-existing `test_world_areas.js` timeout on main). Visually inspected iPhone 13, iPhone SE, `1440×860`, and `1920×1000` screenshots. Not tested on a physical phone.
- **Notes for next change** — `ABYSS.level.perRoom` is `0.75` (rounded in `foeLevel`) for smooth 18-floor scaling (Lv 4–19). `floorSpot()` bands each stratum's 6 stops cleanly inside `0–34%`, `34–68%`, and `68–100%`. Keep `.abyss-shell` without `position: relative` so it inherits `.setup-shell`'s `position: fixed; inset: 0;`.
- **Godot impact** — All stop tables, weights, mini-game rewards, `MUSIC.slots.abyssDescent`, and guide copy live in `js/data.js`; unified 18-stop generation, `planRevealed`/`revealFloor`, threshold reveal, and stop settlement stay pure in `js/abyss.js`; living backdrop, desktop 3-column draft, FAB dock/trays, roulette overlay, and mini-game widgets are presentation-only (`js/abyss_view.js`, `css/style.css`; updated `docs/GODOT_PORT.md`).

Latest request (2026-12-27, arcade night and floor drop)
- Implementation: Animated the skyline and pedestrians, revised the running paws, added five cat perches and a floor opening before the Abyss intro.
- Verification: Inspected street and perch frames and exercised the cabinet launch and reduced-motion resume.

Latest request (2026-12-27, suspended fixtures)
- Implementation: Replaced moving glow overlays with four complete suspended lights and a ceiling insert. Independent brackets anchor the idle swing and tap impulse.
- Verification: Checked both swing extremes in Chromium and measured zero movement at all four pivots.

Latest request (2026-12-27, arcade controls and back row)
- Verification: Desktop aisle, reduced motion, stereo, Abyss and paper arcade browser checks passed.
- Implementation: Added individual Abyss controls, recessed the stereo into the cart and added repeatable screen combos, lamp swings and a wall neon ripple. Kept lamp targets stationary while their tubes move.

Latest request (2026-12-27, hidden Abyss cabinet)
- First press drops the sign, relights the marquee and previews the floor map and descent. The next press starts or resumes The Abyss. Back returns to fighter selection.
- The preview draws anonymous floor markers without generating a party or writing a save. Use the same seed when starting a fresh descent.
- Godot impact — reuse the map texture and cutscene in the second cabinet viewport.

Latest request (2026-12-27, CRT menu zoom and animated arcade)
- Show the selected menu in the tube for 570 ms before a 1.8 s push in. Added animated fixtures, neon and CRT glows, the crossing cat, and hidden reactions.
- Verified the three routes, back navigation and reduced motion. Keep both projected layers tied to the same corners so the bezel stays aligned.
- Godot impact — viewport camera tween and ambient animation tracks only.

Latest request (2026-12-27, illustrated desktop arcade aisle)
- Placed the town, combat, failed CRT, three video screens, menu and boombox on the illustrated cabinets and cart. The phone layout stays separate.
- Verified desktop interactions at 1366×768 and inspected 900×640. Keep panel coordinates in the artwork’s design space.
- Godot impact — project interactive viewport textures onto the painted surfaces.

Latest request (2026-12-27, desktop arcade storefront)
- Implementation: Added a neon street, glass door, passing silhouettes, town and sparring controls, a failed CRT boot and a master sound dial. Kept channel tuning intact.
- Verification: Checked at 1366×768 and 900×640, including return to town, color bars, white shutdown line, channel change and navigation. Paper-arcade browser tests passed.
- Notes for next change: Skip the intro before testing the deck. The sparring canvas needs clearing between frames.
- Godot impact — presentation only. See docs/GODOT_PORT.md.

Latest request (2026-12-27, Abyss zoomed scrollable chasm map, stratum threshold reveal, Full map toggle & Quit Run)
- **Implementation** — Turned The Abyss floor map (`js/abyss_view.js`, `css/style.css`, `js/abyss.js`, `js/data.js`) into a dynamic, scrollable descent camera with gated stratum reveals and a safe Quit Run flow:
  - **Pure threshold rules** (`js/abyss.js`): added `revealedZoneIdx(run)`, `revealedDepth(run)`, and `isFloorRevealed(run, depth)`. Clearing Floor 4 unveils Crystal Cavern (Floors 5–8); clearing Floor 8 unveils Rift Core (Floors 9–12). Added `ABYSS.mapView` (`zoomTall: 2.25`, `zoomWide: 2.15`) and quit/zoom strings in `js/data.js`.
  - **Zoomed scrollable chasm + dynamic descent** (`js/abyss_view.js`, `css/style.css`): map opens zoomed in (`.is-zoomed`) on the active stratum inside `.abyss-viewport` (touch scroll + mouse drag-to-pan with click suppression; horizontal scroll in landscape) with cubic-eased `scrollCameraTo` panning downward as you advance floors, DPR capping (`<= 2800px` max canvas edge) to keep zoomed art crisp without mobile GPU bloat, and a floating **Full map** / **Zoom in** toggle (`#abyss-zoom`). Live `w > h * 1.15` orientation detection keeps canvas and DOM paths synced across device rotations.
  - **Abyssal Mist Veil**: Layer 13 in `paintAbyssCanvas` drapes rolling dark shadow clouds, wisp ribbons, and a locked-threshold plaque (`LOCKED · CLEAR FLOOR 4/8 TO REVEAL ...`) over unrevealed strata, dissolving smoothly when a threshold is crossed, while unrevealed medallions stay hidden and non-interactive (`.is-veiled`).
  - **Quit Run & always-play cutscene**: added **Quit run** (`#abyss-quit`) in the map footer opening a centered paper-arcade confirmation modal (`.abyss-quit-modal`) right over the blurred chasm map showing champion, floor, gold, **Keep going**, and **Quit run** (clears `animevs_abyss_run_v1` only; adventure save untouched). Updated `AVAbyssView.open` so clicking **The Abyss** always plays `AVAbyssIntro.play` (with resume captions when returning to an active run). Bumped `css/style.css?v=abyss24`, `js/data.js?v=abyss10`, `js/abyss.js?v=abyss4`, `js/abyss_intro.js?v=abyss2`, `js/abyss_view.js?v=abyss25`.
- **Verification** — Visually inspected Playwright screenshots across Floor 1 zoomed, Floor 1 Full map, Floor 5 post-threshold Crystal Cavern reveal, landscape rotated view, and centered Quit Run modal (`0px` page overflow, `0` page errors). Ran `node tools/test_abyss.js`, `node tools/simulate.js 1 20`, `node tools/test_abyss_browser.cjs`, and `node tools/test_arcade_style_browser.cjs`. Not tested on a physical phone.
- **Notes for next change** — `paintAbyssCanvas` computes `wide = w > h * 1.15` directly from the live canvas box so portrait↔landscape rotation never leaves a stale orientation cached; `scrollCameraTo` re-centers on window resize.
- **Godot impact** — Threshold rules (`revealedZoneIdx`, `revealedDepth`, `isFloorRevealed`) and `ABYSS.mapView` stay pure/data-driven; zoom camera, mist-veil curtain, toggle, and quit modal are web presentation (documented in `docs/GODOT_PORT.md`). No save version change.

Latest request (2026-12-27, PC full retro arcade room with 2 arcades — one Out of Order — 3 CRT TVs & background AV-rack boombox)
- **Implementation** — Reworked the desktop (`>= 900×640`, non-coarse pointer) Create Your Fighter retro arcade room (`arcade-room`, `arcade-av-rack`, and `mountArcadeLounge` in `js/game.js`, labels in `START_CARDS.lounge` in `js/data.js`, styling in `css/style.css`) so the boombox lives naturally inside the background arcade scenery rather than beside the foreground buttons:
  - **Left column**: **2 upright arcade cabinets** (`.arcade-pair`: live **ANIME VS+** running `startAttract()` 3D town gameplay beside a weathered **VS TURBO II** cabinet marked **OUT OF ORDER** with flickering marquee, cracked dark CRT `NO SIGNAL`, caution tape, crooked hand-taped sign, bent joystick, dead coin slot, and blinking amber `SVC` LED) above the 3 bright foreground paper-arcade cards (`1 · Build`, `2 · Choose`, `3 · Tune`).
  - **Right column (`.arcade-av-rack`)**: one continuous full-height dark arcade AV rack from ceiling to cosmic carpet holding **3 independent retro CRT TVs** (`VS-TRON` + `VHS HI-FI` VCR deck, `VS-PVM`, and `TRINI-90` cycling 3 distinct muted `AVIntro.clips` Theatre videos with staggered offsets, per-TV channel zapping, static bursts, and poster-backed fade-in), an RCA-wired `.av-shelf` with beat-reactive LED strip, and the `.fighter-boombox.in-room` recessed inside the dark lower `.av-stereo-bay` cubby alongside retro VHS/cassette tape spines (`ARCADE MIX`, `BOSS VHS`, `OST 94`), wearing ambient dark-room lighting at rest that brightens smoothly on hover/focus/play while `--room-bb-trim`, `--kick`, and `--bass` tint and pulse the rack LED and ceiling neon. Phones never mount `.arcade-room` or request `assets/video/`; leaving tears down WebGL and all 3 video streams via `setView`. Bumped `css/style.css?v=crt4`, `js/data.js?v=crt4`, and `js/game.js?v=crt4`.
- **Verification** — Visually inspected Playwright screenshots across `1920×960`, `1440×820`, `1280×720`, iPhone 13 (`390×844`), and iPhone SE (`375×667`). Ran `gamedeploy` preflight against `origin/main`, `node tools/simulate.js 1 20`, `node tools/test_menu_navigation_browser.cjs` (21/21, verifying 2 cabinets, 3 CRT TVs, 3 distinct channels, per-TV channel zapping, and AV-rack boombox containment), and `node tools/test_arcade_style_browser.cjs`. Not tested on a physical phone.
- **Notes for next change** — `.fighter-boombox.in-room` caps its width to `calc(var(--deck-h) * 1.44)` inside `.av-stereo-bay` so the circular discs and speaker cones never overflow the shelf on 1920px+ monitors. `mountArcadeLounge` skips clips already shown on the other two TVs (`pickDistinct`) and paints `.webp` posters behind each `.crt-tube` until `seeked`+`playing`.
- **Godot impact** — Presentation-only (`js/game.js`, `css/style.css`) plus static strings (`START_CARDS.lounge` in `js/data.js`); maps to a desktop-only full-rect `ArcadeRoom` scene (1 live `SubViewport` cabinet + 1 out-of-order cabinet prop + 3 `VideoStreamPlayer` CRTs sharing a scanline `CanvasItem` shader over the recessed Boombox bay). Pure engine rules and saves untouched.

Latest request (2026-12-27, PR #167) — Merge and deploy terrain streaming.
- Implementation — Release the directional loading and incremental painting changes together.
- Verification — Compare both live renderer scripts with the merge and check their stream2 cache tags.

Original prompt: Review the load between sections it still stutters on mobile load more sections around or research gaming techniques

2026-12-27 · Stream terrain ahead of the camera
- Implementation — Extend the six-tile margin by eight tiles along the dominant movement axis. Give terrain painting a 3 ms target per travel frame. Keep unfinished meshes private and use the original catch-up rate after long jumps.
- Verification — Compared 635378c with this branch using test_world_streaming_browser.cjs. On the same 256-tile route at 390×844 and 375×667, p95 CPU time for active terrain preparation fell from 31.5 ms on both to 3.6 and 3.7 ms. Steps over 5 ms fell from 48 to 12 each. Peak resident sections changed from 15 to 18 and 19 to 19. The player tile stayed loaded. The rock test passed both orientations and the arcade style check passed. The landscape map reopen timing check failed under concurrent load. The unchanged world map suite passed all three layouts in isolation.
- Limits — This measures syncChunks in Chromium, excluding GPU time. Worst steps were 23.9 and 21.7 ms. Profile sharp turns and shoreline travel on physical iPhone Safari. Initial views still load synchronously.
- Godot impact — Prepare batches before publishing terrain and rock data together. No changes to saves or game balance.

Latest request (2026-12-26, PR #166) — Merge and deploy mobile battle stability.
- Implementation — Integrated #159 and #163 and preserved the updated stylesheet cache tag.
- Verification — Check saved wins, level 4 Summary, cave recovery and live script tags. Physical iPhone testing remains open.

Original prompt: I unlocked resolved and the game crashed at the summary screen are these necessary branches to fix the recent crashes?

2026-12-26 · Consolidate mobile stability changes from #155 and #156 after #162
- Save adventure rewards before victory playback, release finished canvases and suspend covered scenes. Keep the world available during graphics recovery. Fix the Options keyboard issue from review.
- Chromium checks at 390×844 and 375×667 covered level 3 → 4, Summary, one saved win, Chick, Summoning, Resolve and return to the world. The paper-arcade and mobile stability checks passed. A separate auto-battle script timed out waiting for results. Its canvas checks now run with deterministic victories.
- Physical iPhone Safari remains unverified. Test a real level 4 win, switch apps and return during Summary.
- Godot impact — Save before films and suspend covered viewports. No save migration.

Latest request (2026-12-26, Abyss intro animation, 3 starter choices, and run lock-in)
- **Implementation** — Added `js/abyss_intro.js` (`AVAbyssIntro.play`): a 7.4 s full-screen `.cine` animated descent intro plunging through Ruin Shaft (sunbeams & scattering bats), Crystal Cavern (forked cyan lightning), Rift Core (colossal eldritch leviathan eyes snapping open under twin lightning), and the Abyss Rift summoning 3 glowing champion portals, complete with `AVAudio` cues, `Skip ▸▸`, and calm/reduced-motion support. Updated pure `js/abyss.js` and `js/data.js` (`ABYSS.choices = 3`) with `rollChoices(seed, 3)` (3 distinct starter builds), `selectChoice(run, index)`, lock-in on `begin(run)` (`locked: true`, `choices: null`), and `heroId` protection inside `takeRecruit`. Updated `js/abyss_view.js` & `css/style.css` with a bottom-docked 3-champion draft strip right above **Lock in & descend** (no rerolls), direct resume of active/draft runs (no reset loophole), and no Abandon button on the floor map. Bumped cache tags (`css/style.css?v=abyss22`, `js/data.js?v=abyss9`, `js/abyss.js?v=abyss3`, `js/abyss_intro.js?v=abyss1`, `js/abyss_view.js?v=abyss23`).
- **Verification** — Recorded a full 15.1 s MP4 covering the intro animation → 3-champion draft → switching options → Lock In & Descend into Floor 1 (verified with `videoReview` and screenshots on iPhone 13, iPhone SE, and landscape, `0px` overflow, `0` page errors). Ran `node tools/test_abyss.js`, `node tools/simulate.js 1 20`, `tools/test_abyss_browser.cjs`, and `tools/test_arcade_style_browser.cjs`. No physical phone test.
- **Notes for next change** — `AVAbyssIntro.play` honors `window.AVIntro === null` so browser tests skip it unless `{ force: true }` is passed. Saved runs without `locked` default to `phase !== 'build'` in `AVAbyss.restore`.
- **Godot impact** — `rollChoices`, `selectChoice`, `ABYSS.choices`, and `heroId` lock-in stay pure and data-driven; `js/abyss_intro.js` is presentation-only (updated `docs/GODOT_PORT.md`).

Latest request (2026-12-26, upgrade The Abyss Your Build and Shop screens)
- **Implementation** — Replaced the minimal `buildScreen()`, `shopScreen()`, and `lootScreen()` in `js/abyss_view.js` with full paper-arcade layouts that eliminate empty screen space and show full item mechanics. **Your Build** adds an animated Abyss summoning altar canvas (`paintBuildCanvas`, tinted to the hero's universe & element colors with rotating rune circle, crystal arcs, summon shockwave on reroll, and 84 px floating sprite), a 4-stat (`HP/ATK/DEF/SPD`) gauge strip, interactive Starting Gear rows (Title/Arm/Summon with real summaries), a 2×2 Move Deck + Universe Trait bar, and an interactive inspect ticker (`#abyss-build-tip`). **Shop** and **Loot** add an illustrated merchant/cache banner with striped awning, pixel gold badge, active fighter selector, real effect lines on every row (`itemDetails`), a live full-description + `REPLACES → NEW` comparison panel (`#abyss-compare`), and a dedicated `Buy · Ng` / `Take` footer CTA. Clamped `Math.max(0, ...)` on animation timers to prevent negative-radius `arc()` errors on the first rAF frame.
- **Verification** — Captured and visually verified iPhone 13 (`390×844`), iPhone SE (`375×667`), and 2-column landscape (`844×390`) screenshots of both Choose Hero and Shop (`0px` overflow, `0` page errors). Ran `node tools/test_abyss.js`, `tools/test_abyss_browser.cjs` (extended with build + shop assertions), and `tools/test_arcade_style_browser.cjs`. No physical phone test.
- **Notes for next change** — `.abyss-stage-card.abyss-fighter` keeps a single `<b>` for the hero name (stat values use `<strong>`) so `.abyss-fighter b` stays unique. `.abyss-shell .arc-head` reserves `padding-right: 56px` so header pills clear `#mute-chip` in both portrait and landscape.
- **Godot impact** — Presentation-only (`js/abyss_view.js`, `css/style.css`); pure rules (`js/abyss.js`) and `js/data.js` untouched. Updated `docs/GODOT_PORT.md`.

Latest request (2026-12-26, PC Create Your Fighter screen margins and boombox placement)
- **Implementation** — Reworked the desktop (`>= 900×640`) `.fighter-start:not(.look-choice)` grid in `css/style.css` so it expands up to `1840px` wide (replacing the `1180px` cap that left ~370px empty side margins on 1920px monitors) and pairs `1 · BUILD` and `2 · CHOOSE` as equal full-height hero cards on the left with `3 · TUNE` (Settings) above a bottom-anchored `.fighter-boombox` on the right (`bb-skin-list` scrolls cleanly at `>= 40px` rows). Scaled large desktop `.path-card` typography and art panels via container queries scoped to `.fighter-start:not(.look-choice)`. Mobile portrait, mobile landscape, and `Choose your look` are unchanged. Bumped `css/style.css?v=pcstart1`.
- **Verification** — Verified with Playwright screenshots and layout metrics across `2560×1320`, `1920×960`, `1440×820`, `1280×720`, `1000×700`, `1440×620`, `390×844`, `375×667`, and `874×381`, plus boombox song-picker and skin-picker views. Ran `node tools/test_menu_navigation_browser.cjs` (20/20, including new `1920×960` and `1280×720` desktop layout checks), `node tools/test_arcade_style_browser.cjs`, and `node tools/simulate.js 1 20`.
- **Notes for next change** — On desktop (`>= 900×640`), `#settings-path` sits in column 2 row 2 above `.fighter-boombox` in column 2 row 3, so keyboard arrow order from `#premade-path` to `#settings-path` is `ArrowUp` then `ArrowRight`.
- **Godot impact** — Presentation-only (`css/style.css`); maps to a 2-column `GridContainer` on desktop viewports with the boombox anchored in the bottom-right cell. Pure rules, data and saves untouched.

Latest request (2026-12-27, PR #171) — Show the fighter scan as floating bubbles near the fighter, with a Full scan option (owner approved the mockup).
- Implementation — `Battle3D.screenAnchor(uid)` projects the fighter; `orbitHtml` / `renderOrbit` / `placeOrbit` build and move `#ah-orbit` every frame; `BT.scanFull` opens the panel, `BT.orbitMoves` swaps stats for moves; `quietUid` hides the canvas name tag under the bubbles. The 2D fallback keeps the panel.
- Verification — `tools/test_fighter_bubbles_browser.cjs` at 393x852, 375x667, 852x393 and the paper-arcade style test, in GitHub Actions.
- Notes for next change — The ring's band is `.ah-spacer` minus any party card raised into it (both in `placeOrbit` and the test). Bubble taps go through the shared `[data-scan-key]` tooltip handler.

Latest request (2026-12-27, PR #164) — Fighter Scan feels out of place in battle; restyle it to match the HUD.
- Implementation — `css/battle-hud.css` fighter-scan block: opaque paper card, ink outline and shadow, ink kicker pill, Bebas name, plate-style HP bar (`.inspect-meter.low` set in `renderBattleInspection`), tinted stat tiles, chip effects, outlined move cards. The scan's term pop-up takes the same look only while a battle is open (`body:has(.battle.full.ahud) .scan-tooltip`).
- Verification — GitHub Actions pictures at 393x852, 375x667, 852x393 (no scrolling, no page errors) and `tools/test_arcade_style_browser.cjs` passed.
- Notes for next change — The guide and Codex still use the dark tooltip from style.css. Sideways, the scan starts at 56px under the title chips.

Latest request (2026-12-26, PR #162) — Merge and deploy mobile reward recovery.
- Implementation — Integrated the new campaign introductions and terrain streaming. The phone test now checks each recruit’s introduction.
- Verification — Run the deployment preflight and compare live script tags with the merge.
- Notes for next change — Test app switching during a preview on a physical iPhone.

Original prompt: Game crashed on the scene where I got my second companion it also crashed when my son picked his subclass check those

2026-12-26 · Mobile battle rewards and world recovery
- Reproduced a missing previewStrike in subclass rewards followed by a second preview on an invalid canvas. Shared the studio helper, saved before cleanup, and released finished battle graphics before the report.
- Verified Kaede and a level 3 subclass at Boar Den, Brakk at Viper Dunes, and the portrait and map fallbacks under forced WebGL loss in Chromium at 390x844 and 375x667. The enhancer and paper-arcade checks passed.
- Godot impact — Free finished battle viewports before previews. No progression or save changes.
- Follow up on physical iPhone Safari. The original device crash and partial black terrain were not reproduced directly.

The Unbound campaign • companion and memory pass
- **Implementation** — Nine interactive recruit cards, personal requests and council decisions. Six Aurelion memories, four milestones, class and trait reactions, world-specific door and mailbox callbacks. Keeps the existing campaigns, battle math and save shape.
- **Verification** — Five Node suites. Chromium mobile emulation for Party, first viewing, both postmark layouts, loss and retry, reunion and text mode. Browser fixtures seed progress and settle battles. See docs/UNBOUND_CAMPAIGN.md for commands.
- **Next check** — Time the late-save Orrery path on physical phones. A player arriving with both reveals unread can still see fourteen pages before the council. Both scenes have Skip and an exit before continuing.
- **Godot impact** — Story Resources, battle settlement facts and a paused CanvasLayer. Preserve the world and recruit string keys alongside boolean flags. See docs/GODOT_PORT.md.
Latest request (2026-12-26, PR #160) — Smooth pauses while moving through the 3D world.
- **Implementation** — Queue terrain nearest first. Build and retire at most one chunk each per travel frame. Preserve the full initial view and existing rock and landmark cleanup.
- **Verification** — An 80-tile camera sweep and return kept the player tile resident at 390×844 and 375×667. At 390×844 peak builds fell from five to one. Checked both screenshots and the world air browser suite.
- **Notes for next change** — Profile a physical phone for memory and frame times during sharp turns. A single heavy chunk can still stall a frame.

Optional Party conversations from #135
- Optional Party conversations for nine recruits. No automatic scenes or save changes. Run tools/test_companion_stories_browser.cjs for phone layouts.
Latest request (2026-12-26, deep-chasm colossal eldritch creature shadow)
- **Implementation** — Added Layer 3b in `paintAbyssCanvas` (`js/abyss_view.js`) behind the chasm cliff walls: every ~10.5s, a colossal shadowy eldritch leviathan (horned/crowned breathing mantle, 7 undulating sinuous tentacles, 5 glowing vertical-slit eyes that open, glance and blink, plus a star-dimming abyssal shadow veil) glides smoothly across the deep Crystal Cavern / Rift Core from alternating sides and gets dramatically rim-lit whenever a chasm lightning storm flashes. Disabled under `prefers-reduced-motion` / `[data-fx="calm"]`. Bumped `js/abyss_view.js?v=abyss19`.
- **Verification** — Recorded an 8.4s live MP4 on iPhone 13 (`390×844`, 0 errors, 0px overflow), inspected 4 keyframes and verified with `videoReview`. Ran `node tools/test_abyss.js` and `node tools/test_abyss_browser.cjs`.
- **Notes for next change** — `stormEnv` / `stormRift` is computed once at the top of `paintAbyssCanvas` so deep-chasm layers and foreground lightning stay synchronized.
- **Godot impact** — Presentation-only (`js/abyss_view.js`, maps to a deep `Parallax2D` shadowy `AnimatedSprite2D` + rim-light shader); pure rules and data untouched.

Latest request (2026-12-26, lightning, background animations, creatures & particles on The Abyss map)
- **Implementation** — Expanded `paintAbyssCanvas` in `js/abyss_view.js` with deterministic living-chasm animation layers behind the medallions: alternating forked chasm lightning storms (cyan spire-to-spire Crystal Cavern arcs and twin magenta-and-gold Boss Rift strikes with double-flicker flash and impact sparks), stratum wildlife (swooping cave bats with glowing eyes in Ruin Shaft, pulsing cyan/pink mana jelly-wisps and blinking cliff-crevice eyes in Crystal Cavern, orbiting Rift Core phantom eyes and 4-point star comets in Rift Core), rising torch embers, tumbling cliff pebbles, flowing mana waterfall droplets/mist, crystal resonance ripples, Boss Rift gravity shockwaves + inward-spiraling void motes, and an interactive cyan scout radar ping. All flashes and motion freeze cleanly under `prefers-reduced-motion` / `[data-fx="calm"]`. Bumped `js/abyss_view.js?v=abyss18`.
- **Verification** — Recorded a 9.8s live Playwright MP4 on iPhone 13 (`390×844`) with 0 page errors and 0px overflow, inspected peak Crystal and Rift lightning frames and reviewed the clip with `videoReview`. Ran `node tools/test_abyss.js` and `node tools/test_abyss_browser.cjs`.
- **Notes for next change** — `paintAbyssCanvas` takes `(canvas, cfg, timeSec, calm)` and reads mutable `cfg.scout` so scouting triggers the cyan canvas ping without restarting the animation loop.
- **Godot impact** — Presentation-only (`js/abyss_view.js`); pure rules and data untouched. Maps to `Line2D` lightning + `GPUParticles2D` + `AnimatedSprite2D` wildlife in Godot.

Latest request (2026-12-26, go crazy with visuals on The Abyss map)
- **Implementation** — Replaced the plain clip-path backdrop and system emojis with an animated 3-stratum illustrated chasm canvas (`Ruin Shaft` with sunbeams, hanging vines and flame torches; `Crystal Cavern` with multi-spire glowing cyan/pink crystals and mana waterfall; `Rift Core` with starfield, floating obsidian shards and a crackling cosmic Abyss Rift behind the Boss), a curved stepping-stone trail that lights up mint-gold as floors are cleared and pulses pink toward the next floor, real pixel-art sprite medallions (actual seeded enemy/boss/recruit sprites via pure `AVAbyss.floorPreview`, striped-awning merchant shop, hearth fireplace, opening treasure chests), a bouncing hero pawn (`YOU`), party HP-bar HUD, and tap-to-scout intel ticker.
- **Verification** — Second-grader visual grader loop improved the redesign from 8.5/10 to 9.5/10 on visuals and 10/10 on tapping clarity across iPhone 13, iPhone SE, landscape, mid-descent and Boss-scout views. Ran `node tools/simulate.js 1 20`, `node tools/test_abyss.js`, `node tools/test_abyss_browser.cjs`, and `node tools/test_arcade_style_browser.cjs`. No physical phone test.
- **Notes for next change** — `paintAbyssCanvas` honors `prefers-reduced-motion` and `[data-fx="calm"]` and cancels its animation loop in `shell()` / `leave()`. Pure `AVAbyss.floorPreview(run, depth)` does not mutate `run`.
- **Godot impact** — `floorPreview`, `zoneOf`, and `ABYSS.zones`/`ABYSS.sprites` are pure and data-driven; the chasm canvas and medallions are presentation (updated `docs/GODOT_PORT.md`).

Latest request (2026-12-25, Abyss map a second grader would play)
- **Implementation** — The floor list is now a winding cave path of points. Floor 1 starts at the top and the Boss is at the bottom. Each point shows its room picture and name. The current point glows and says who is there. A hit floor is checked, and the header moves to the next floor.
- **Verification** — A second-grader grader scored the map across four rounds: fun 4, 6, 7, then 8, and tapping 6, 8, 8, then 9. Abyss rule and browser checks passed on iPhone 13, iPhone SE and landscape. No physical phone test.
- **Notes for next change** — On iPhone SE the "you are here" tag is hidden, because it covered the next floor. Room names stay. Recruit uses 🙋 so the point is easier to read than a handshake.
- **Godot impact** — The zigzag point map is presentation. Run rules are unchanged.

Latest request (2026-12-25, Abyss floor map as points)
- **Implementation** — Each floor is a point on the Abyss map. Hit the current point to play that floor. A hit floor is marked, and the next point opens. The tile room is no longer walked.
- **Verification** — Abyss browser check and phone screenshots of the point map. No physical phone test.
- **Godot impact** — The map is a list of floor points. Room tile generation remains in the rules and is unused by the screen.

Latest request (2026-12-25, The Abyss as an alternative to New Game)
- **Implementation** — The Abyss is a title start, beside New Game, and is no longer opened from a Guild Hall. With no saved descent, the title goes straight to the random build. A saved descent offers Continue or a new run. New Game still starts the adventure.
- **Verification** — Abyss rule and browser checks, plus title screenshots on phone portrait and landscape. No physical phone test.
- **Notes for next change** — The adventure save is still separate. Starting The Abyss does not replace it.
- **Godot impact** — Title choice only. The Abyss rules are unchanged.

Latest request (2026-12-25, start The Abyss roguelike)
- **Implementation** — The Abyss is a separate descent from the title and the Guild Hall. A seed rolls a card build. Twelve small rooms follow: fights, shops, rest, recruits and caches, with a boss last. Loot replaces the worn title, arm or summon, or upgrades a stat. The adventure save is not used. Abyss Tower is unchanged.
- **Verification** — `node tools/test_abyss.js`, `node tools/test_abyss_browser.cjs`, the simulator (1–20) and the arcade style check passed. A first fight was played through to loot. Shop, rest, recruit, cache and the next room were opened from a saved run. Menu arrow order was updated. The menu safe-area checks failed in this Playwright build (`setSafeAreaInsetsOverride` missing), including checks unrelated to this change. No physical phone test.
- **Notes for next change** — The run lives in `animevs_abyss_run_v1`. `abyssActive` stops that party being written into the adventure save. Room maps are rebuilt from the seed. Balance is a first pass: start level 5, foe HP multipliers in `ABYSS`.
- **Godot impact** — Rules and `ABYSS` data port as they are. The room canvas and paper screens need a scene. See the Abyss line in [the port notes](docs/GODOT_PORT.md).

Latest request (2026-12-26, gun attacks swap the weapon): whenever a character uses a gun attack it changes its weapon sprite briefly and plays the gun animation, for single and dual wielding.
- **Implementation** — `js/attack_styles.js`: every weapon (bows and crossbows too) is put away for a GUN move; `guns` (2 with a two-weapon set), `shots` (1/2/3 per pistol), `gunPose()` with the frame table `GUN_POSE`. `js/battle3d.js` `gunDraw`/`gunShots`: the pistols come out, kick on each shot, fire in turn and go back; the sprite aims from empty hands meanwhile. Every LPC fighter sheet got a `gun` row (the shoot motion without weapon or shield): `tools/build_lpc.js` and `tools/build_lpc_cast.py` append it below the older rows, and `js/lpc_custom.js` composes it for custom looks. The training room and the 2D fallback do the same.
- **Verification** — New `tools/test_gun_attacks.js` (every LPC sheet); `test_attack_fx_browser.cjs` and `test_sprite_builder_browser.cjs` extended. No physical phone test.
- **Notes for next change** — The first version aimed class sheets from their spellcast row, which the owner saw as casting; the `gun` row replaced it. Sheets were rebuilt from the LPC generator at 505d947 (Dec 23); the older rows came out pixel for pixel.
- **Godot impact** — Presentation only, see [the port notes](docs/GODOT_PORT.md).

Latest request (2026-12-26, pay to join the guild)
- **Implementation** — The Guild Hall stays closed until the player pays 1000 gold, once, for every town. Members keep the party, Abyss Tower and Crown Rifts, and can trade gold for gems at 40 gold a gem. A save that already climbed the Abyss or cleared a Crown Rift keeps its membership. The Menu party tab is unchanged.
- **Verification** — `tools/test_guild.js`, `tools/test_guild_browser.cjs` on iPhone 13 and iPhone SE, and the paper-arcade style check. No physical phone test.
- **Notes for next change** — Membership is `ws.keys.guild`. The fee, rate and bundles are in `ECONOMY`.
- **Godot impact** — Prices are data and membership is a save flag. The hall screens are part of the existing Guild menu work.

Latest request (2026-12-26, weather, sparkles and names in 3D): what only the 2D map drew.
- **Implementation** — `js/world3d_air.js` draws weather and pickup sparks in the shader; `WORLD_WEATHER` (`js/data.js`) tunes it. `nameTags()` in `js/explore.js` puts names and marks over people, shops, rivals, caves and fights.
- **Verification** — New `test_world_air_browser.cjs`: weather by region, none indoors or with reduced motion, sparks, names that stay on screen. No physical phone test.
- **Notes for next change** — A new land look needs a `WORLD_WEATHER` entry to have weather.
- **Godot impact** — Particles and labels to rebuild, see [the port notes](docs/GODOT_PORT.md).

Latest request (2026-12-26, turn the 2D view off): it lags too much. Everything is 3D by default, with first person.
- **Implementation** — One switch, `flatView: false` in `WORLD_HUD` (`js/data.js`). The view button, `V` and Options offer 3D and first person. Saves that say 2D open in 3D and are not rewritten. The 2D painter stays as the fallback without WebGL.
- **First-person hint** — Near the survey hatch an eye floats over the spot, the view button glows, and the place card switches the view and looks at it (`WORLD_HUD.peek`, `hiddenNearby`, `peekAt`). It works for any ladder with a `discovery`.
- **Verification** — New `test_view_modes_browser.cjs`: old and new saves, every way to switch, 3D takes all 452 maps, and no WebGL. Tests of the 2D painter turn the switch on themselves. No physical phone test.
- **Godot impact** — One view less to port, see [the port notes](docs/GODOT_PORT.md).

Latest request (2026-12-26, move the maps by hand): pinch to zoom and drag, because players always try to.
- **Implementation** — `js/map_hand.js` reads one or two fingers, double-taps and the wheel. The big map (`js/explore.js`) has a camera, `mapCam`; zooming passes from World to Region to Local, and + − ◎ do the same without gestures. The sea chart (`js/sea_chart_view.js`) uses the same hands. Two old bugs went with it: names of the open map stayed on the corner map after closing it, and the name of a tapped pin was wiped at once.
- **Verification** — New `test_map_hand.js` (the sums) and `test_map_hand_browser.cjs` (real touches upright and sideways, and a mouse). No physical phone test.
- **Notes for next change** — a tap on the open map no longer closes it: × or a tap beside it does. `MAP_ZOOM` holds the widths where the map changes scale.
- **Godot impact** — A Camera2D with limits, see [the port notes](docs/GODOT_PORT.md).

Latest request (2026-12-26, more builds and faces)
- **Implementation** — The sprite builder has six builds, five heights (a new step) and 20 faces, up from four. `bend()` in `js/lpc_custom.js` reshapes every layer from the tables in `tools/lpc_kit.js`. The zombie, robot, half-machine and young faces are drawn by `tools/build_lpc_kit.js`; the others are openly licensed LPC heads. Faces can bring a skin colour.
- **Verification** — See the pull request. No physical phone test.
- **Notes for next change** — Rows in the tables are rows of the 64 px frame. Check a new build in the bow, spear and cyclone attacks and when falling over.
- **Godot impact** — Tables are data; the reshaping is presentation, see [the port notes](docs/GODOT_PORT.md).

Latest request (2026-12-26, something of the sister in every universe)
- **Implementation** — `js/sister_scenes.js` has a scene for each of the 27 universes. `js/unbound.js` says which are open and points the goal at the one in the world you're in. `js/scene_player.js` gained `wake` and `fade` for a memory, drawn see-through. The reunion still needs only the four postmarks.
- **Verification** — New `test_sister_scenes.js` (rules) and `test_sister_scenes_browser.cjs` (every scene twice, with lost and won fights). No physical phone test.
- **Notes for next change** — A fight must be the last step of its branch, so the memory fades before it. The old four postmark texts became scenes.
- **Godot impact** — Scenes are data; the see-through look is presentation, see [the port notes](docs/GODOT_PORT.md).

Latest request (2026-12-26, the reunion): finish the sister's story, after the offer to build it next.
- **Implementation** — `js/reunion.js` holds both films, the fight, her lines and the island as data; `js/reunion_cinematic.js` draws them with the prologue's circle. `js/unbound.js` says when it is due and leads there. `js/game.js` adds the Orrery's door, the fight, the walk home and her place in Willowmere.
- **Verification** — New `test_reunion.js` (rules, reading time, win rate) and `test_reunion_browser.cjs` (upright, sideways, cutscenes off; a loss, a win, afterwards). No physical phone test.
- **Notes for next change** — the win is saved before the last film, so a reload there skips it; Quests can play it. Captions must stay up at least 1.2 s plus 26 ms a letter.
Latest request (2026-12-26, class deeds)
- **Implementation** — 55 quest scenes gained a reply that only one or two classes can give (`js/class_deeds.js`). Anybody in the party counts. A deed pays a gift once, catches foes off guard or settles the matter without a fight (five scenes), and earns the class a title at its first and fourth deed. Without the class the reply shows locked, so the player knows whom to bring. The Quests tab lists the deeds.
- **Verification** — See the pull request. No physical phone test.
- **Notes for next change** — A deed joins the first question of its scene. Every class needs at least five. `S.deeds` is optional, so the save version is unchanged.
- **Godot impact** — Deeds and titles are data and pure functions, see [the port notes](docs/GODOT_PORT.md).

Latest request (2026-12-25, bring the story into play from the entrance into Willowmere)
- **Implementation** — `js/unbound.js` is the search for the hero's sister as data and rules, taken from PR #135 and changed to fit level 6 and the prologue. `js/game.js` adds Holt's meeting, the mailbox, the letter card, the cord, the postmarks, the answer, battle memories and the Quests row. The walking lesson now waits for Holt, and its last step can name the mailbox.
- **Verification** — New `test_unbound.js` and `test_unbound_browser.cjs` (new game, tutorial order, level 6 to the answer both ways up, older saves). Other results are in the pull request. No physical phone test.
- **Notes for next change:** `playPrologue(next)` is the film alone; `beginAdventure` adds the walk in. `UB.marker` puts the sign over the mailbox and landmarks.

Latest request (2026-12-26, grade and improve the buttons over the world)
- **Implementation** — The pink A button names what it will do (`verbHere()` in `js/explore.js`, words in `AVData.WORLD_HUD`). Bag, Menu and Options stand on an even arc with drawn icons; the view button moved under the minimap. Options shows every choice for sound, view and graphics with the current one lit, and any view can be picked from any other.
- **Verification** — New `test_world_hud_browser.cjs` on five screens, the place chip, style, settings, menu, region and shop browser tests, and the simulator. `test_towns_browser.cjs` stops at "nine-wells missed 0", on unchanged main too. No physical phone test.
- **Notes for next change** — `verbHere()` copies the order of `interact()`; change both together. On narrow screens the place chip drops its icon to keep its name whole beside the view button.
- **Godot impact** — Words are data. The cluster and the Options panel need redoing, see [the port notes](docs/GODOT_PORT.md).

Latest request (2026-12-25, a prologue for new games)
- **Implementation** — A new game now opens with "The last night", a one-minute film from PR #135's story: the red cord, the sky tearing open, the sister finding her Focus and Resolve, the summoning circle, the end of the universe. The hero then walks into the real Willowmere and the player takes over. The film player moved out of the rift cinematic into `js/film.js`, so both share it.
- **Verification** — New `test_prologue.js` (story order, reading time, clear road) and `test_prologue_browser.cjs` (phone both ways up, new game to first step, skipping, tutorial order, reduced motion). Other results are in the pull request. No physical phone test.
- **Notes for next change** — PR #135 marks its own opening with the same key, `beat:unbound:origin`, so its picture version is skipped after this film, but its first goal and Guard Holt's lines still need joining up. Without WebGL the siblings and words show in 2D, without the sky. The save version is unchanged.
- **Godot impact** — Story, times and rules are pure data. The drawing needs redoing, see [the port notes](docs/GODOT_PORT.md).

Latest request (2026-12-26, the quiet town stops and the universe quests)
- **Review** — The 27 universe quests have 122 steps. The 32 conversations were already interactive; 59 stops only showed a text, and 31 fights opened on a menu without a lead-in.
- **Implementation** — 90 scenes in the new `js/rift_scenes.js` and nine for the town stops in `js/site_scenes.js`. A stop that asks a question asks it after its scene. People who live on the map play themselves and go home afterwards. The camera stays wide when the hero isn't alone, and people stand where a wall doesn't hide them. Clever replies and quick taps start the first round of a fight with 25% less enemy HP.
- **Fix** — Number Two and the Apologetic Skeletons were invisible, because their sprites didn't exist.
- **Verification** — See the pull request. No physical phone test.
- **Notes for next change** — In `js/rift_scenes.js` f0, f1 and f2 are the foes of the fight. Their lines must suit every version the player's answers can make. Later rounds follow without a scene.
- **Godot impact** — Scenes are data. The player is the same presentation file as before, see [the port notes](docs/GODOT_PORT.md).

Latest request (2026-12-25, faster 3D and first-person views)
- **Implementation** — The sun's shadow map is drawn every other frame (`SHADOW_EVERY` in `js/world3d.js`) instead of every frame, and at once after a new map, a resize, a scripted shot or a view change. Static shadows don't move because the map is read with the matrix it was drawn with; a walking sprite's shadow is one frame behind. The corner map redraws ten times a second while walking (`tickMinimap`, `MINIMAP_MS` in `js/explore.js`), and at once when it is opened, on a new map or in another mode. This also helps the 2D view.
- **Verification** — Headless Chromium, software graphics, Willowmere at 390×844: draw calls per frame 250 → about 180 in 3D and 220 → about 155 in first person; frames 25–40% faster in 3D and 10–20% in first person; script time per frame about 12 ms → 8 ms. Portal cinematic, towns (six towns in 2D and 3D), region services, portal lock and map reveal browser tests passed. No phone test.
- **Found, not changed** — Willowmere's tree leaves are about 200,000 triangles, drawn twice a frame (picture and shadow) wherever the camera looks; Willowmere has 14 lamps, each lighting every pixel. Fewer leaf faces or a cap on lamps would be faster but change the look.
- **Godot impact** — Presentation only. Godot updates shadows and the minimap its own way; nothing to port.

Latest request (2026-12-25, the 2D map is very laggy)
- **Cause** — Animal sprites (and landmark props) got their ink outline by reading their pixels back from a canvas the GPU draws, and the overworld's shore and wear tiles read their ground pictures back the same way. Each read made the browser finish every queued frame first, so the 2D map froze each time an animal showed a new frame or the camera reached new ground.
- **Implementation** — `js/custom_sprites.js` paints and outlines on a scratch canvas kept in memory (`willReadFrequently`) and copies the result; `js/world_ground.js` gets a picture's pixels by painting it again into such a canvas; the scratch canvases in `js/world_landmarks.js` and `js/world_quest_props.js` say `willReadFrequently`. Pictures are the same (at most 2 pixels of a 16×16 frame differ by 1 colour step).
- **Verification** — A headless Chromium profile at 390×844 (3x): in Willowmere the frame's script time fell from about 150–210 ms to 9–13 ms, and freezes of 0.7–2 s are gone; on the overworld at 1x it fell from 20–50 ms (worst frames 230–500 ms) to 12–14 ms (worst about 85 ms). All 46 Node tests, the map reveal, world quests, region services, towns and portal lock browser tests passed. Software graphics only, no phone.
- **Notes for next change** — Never call `getImageData` on a canvas that is drawn to the screen or on one made without `willReadFrequently`.
- **Godot impact** — Presentation only; Godot bakes these frames once. Nothing to port.

Latest request (2026-12-25, quest markers that do something, and a better sprite builder)
- **Implementation** — Quest stops outside town play a scene from `js/site_scenes.js` through `js/scene_player.js`. A won fight ticks the stop off in `endBattle` and `siteAftermath` plays the rest of the scene; a lost or cancelled one is kept in `quests[id].met`. The sprite builder has ten steps with picture options (`AVLpcCustom.still`). The kit gained headwear, hair, clothes, ready-coloured `pieces`, two-weapon sets and `grips` (combo or cyclone).
- **Verification** — New `test_site_scenes.js`, `test_site_scenes_browser.cjs` and `test_sprite_builder_browser.cjs`, plus the style, menu, LPC, place chip, town and world quest tests and the simulator. The preflight result is in PR #139. No physical phone test.
- **Notes for next change** — A new stop out in the world needs a scene or the data test fails. Gifts are paid at the end of a scene, so a scene that can fight cannot give one. After changing `tools/lpc_kit.js`, rebuild with `tools/build_lpc_kit.js` and an LPC checkout. Never name the characters behind the matching pieces in the game.
- **Godot impact** — Scenes, parts and grips are data. The scene player, letterbox bars, shake and timed button need redoing, see [the port notes](docs/GODOT_PORT.md).

Latest request (2026-12-25, a cinematic for the portal that plays wherever you are)
- **Implementation** — Reaching level 6 anywhere cuts to Willowmere: the townsfolk walk up to a light, the ground shakes and cracks, a rift in space tears open and the Universe Portal is left behind. Six camera shots, five captions, 19 seconds, once per save (`beat:rift`). It replaces the short in-town scene from PR #136.
- **Name** — The Universe Portal is now called the Universe Rift, and the ways home Willowmere Rifts, everywhere players read it. Internal names and saves are unchanged.
- **Portal picture** — The owner liked the rift, so it is now the look of every portal (`lm_portal`) in 2D, 3D, icons and map pins. The Universe Portal is also larger.
- **Verification** — The new `test_portal_scene_browser.cjs` (phone and landscape, in town and in the wild, skipping, cutscenes off), the campaign and town browser tests, the rule tests and the simulator. Results are in the pull request. No physical phone test.
- **Notes for next change** — The crowd's tiles in `PORTAL_SCENE.crowd` must be open ground in `town:0`. Without WebGL it falls back to the 2D town, with sparks and shaking but no rift. The save version is unchanged.
- **Godot impact** — Times, shots and lines are data, `riftAt` is pure. The drawing needs redoing, see [the port notes](docs/GODOT_PORT.md).

Latest request (2026-12-25, a scene when the portal forms)
- **Implementation** — The first time the hero is in Willowmere at level 6, the camera goes to the spot, light gathers, the portal tears open and Guard Holt speaks. It is in the town itself, in 2D, 3D and first person. Skippable, plays once (`beat:portal` in `ws.keys`).
- **Verification** — The new `test_portal_scene_browser.cjs` (2D, 3D, first person, three ways to skip, cutscenes off), 12 other browser tests, the portal, towns and world quest rule tests and the simulator passed. No physical phone test.
- **Notes for next change** — Saves that have already visited a universe, and players with cutscenes off, get the portal without the scene. The save version is unchanged.
- **Godot impact** — Times, lines and shape are data and a pure function. See the portal scene line in [the port notes](docs/GODOT_PORT.md).

Latest request (2026-12-25, portal at level 6, tool hints, premade start, first-play lag)
- **Implementation** — The Universe Portal is hidden and closed until the main fighter is level 6 (`portalOpen`). Trees, animals, mounds, crystals, cracked walls and water name the tool they need (`toolNeed`). Premades start at level 5 (`PREMADE_LEVEL`). The overworld is built in slices during the menus, and 3D views share one renderer and its shaders.
- **Verification** — All Node tests, the simulator (1–20) and 18 browser tests passed, with two new ones for the portal lock and the premade start. `test_loading_card_browser.cjs` now holds the early build back for the card and checks there is no wait after the tutorial.
- **Notes for next change** — The sliced build gives the same world as before, tile for tile. Battles still make their own renderer, about 0.4 s on this machine at the first fight. Loading was measured with software graphics; no iPhone was tested.
- **Godot impact** — Rules and data port as they are. Loading notes are in [the port notes](docs/GODOT_PORT.md). Saves are unchanged.

Latest request (2026-12-25, sprite full screen)
- **Implementation** — Tapping the stage or 🔍 in the sprite builder shows the sprite full screen, animated and drawn in whole pixels. Back or Escape returns to the same tab and choices. The small preview no longer stretches on tall desktop windows.
- **Verification** — Menu navigation, arcade style and studio layout browser tests, plus screenshots at 390×844, 320×568, 667×375 and 1440×900. No physical phone test.
- **Notes for next change** — The builder is hidden with `visibility`, not redrawn, while `.zoomed` is on. On phones a long weapon swing still runs past the screen edge, as it does in the small preview.
- **Godot impact** — Presentation only. See the sprite builder line in [the port notes](docs/GODOT_PORT.md).

Latest request (2026-12-25, new-player tutorial loop, PR #130)
- **Implementation** — Five rounds of a designer agent and a blind new-player agent. Rebuilt the Battle Tutorial and walking lesson, corrected the Block advice, added help after an early loss, tappable status icons, better ground taps and the phone arena fix. Words are in `AVData.TUTORIAL`.
- **Verification** — Last blind score 91/100 (first 60, target 95). The simulator, 200 seeded lessons and the lesson, loading card, studio, menu, towns and place chip browser tests passed. Win rates cover all 60 class and element starts at level 1.
- **Notes for next change** — The owner paused the loop at 91 and wants no balance changes. Remaining points are in the deploy log. `test_loading_card_browser.cjs` takes about 5 minutes and `test_world_areas.js` about 4, so short time limits report false failures.
- **Godot impact** — Rebuild the walking lesson and first-fight tip from the same data. Rules and saves are unchanged.

Latest request (2026-12-24, short enhancer badges)
- **Implementation** — Replaced the long effect line and generic Enhancer tag with one green badge, such as Flog: Steal Attack. Kept the AP star.
- **Verification** — Checked all 22 arm labels, Move Arm browser tests, phone screenshots in both modes and the arcade style suite.
- **Godot impact** — Render the type and armLabel together in the slot badge.

Latest request (2026-12-24, enhancer Move Arm details)
- **Implementation** — Show type, target and effect before equipping or dismantling. Use the selected fighter's enhancer AP for the badge and effect.
- **Verification** — Move Arm lifecycle and paper-arcade tests passed. Checked Copy Technique and Crew Morale at 390×844 and 375×667 in Chromium.
- **Godot impact** — Use the same wrapping effect label in both inventory modes. No combat or save changes.

Latest request (2026-12-24, The Five Bells, PR #131)
- **Implementation** — Added 14 Naruto maps to the existing Shinobi Lands, 60 placed encounters, 13 operations and five secrets. The 44 scenarios retain their original IDs. No new save fields.
- **Verification** — Fresh and legacy rule checks passed, including two-way board rewards. See docs/research/SHINOBI.md for the route and roster. Light’s independent review reached 95/100. The final clean --quick preflight on 9575eed passed 45/45 and all three browser suites. Checks used emulation, including phone portrait, landscape and desktop. No physical-device or uninterrupted New Game run.
- **Notes for next change** — When a gate unlocks from its far end, exclude that shortcut from prerequisite routing. Preserve the separate survey gate rules from #129.

Release — PR #129 combines the Seoul survey and portal tuning with the menu and Waystone fixes from #128. Save v23 is unchanged. Check the new tags and both phone views after integration.

Follow-up — Give Solo Leveling an urban hub and contrasting rifts.

- Reworked the native hub as Seoul Crossing. Added a metro district, neon city blocks, lighted rifts, lava, colossal statues and castle spires. First visits and field reports follow a missing night crew.
- Kept survey IDs, travel requirements and routes. The standalone prototype remains available with the original labels. Browser coverage now includes the central crossing in both views.
- Verified all 44 Node tests including isolated geography timing, the 1–20 simulator, arcade styling and the full 52-mark rescue in 2D. Checked all ten maps in 3D and both phone sizes in Playwright. Physical hardware remains untested.
- Godot impact — Reuse the original grid with separate city and dungeon art, street lighting, portal colors and first-visit flags.

Follow-up — Connect the Gatewatch survey to Hunter HQ.

- The gate near the HQ desk leads to ten districts with 52 signals, field notes, multi-floor routing, return gates and a closing conversation. Shared gates display one label above the player. Save version unchanged.
- Verified the generated terrain, all 44 Node tests, simulation (1, 20), arcade style and portrait browser runs. The 2D run collected all signals and reloaded a save. Check on physical hardware before release.
- Combat remains separate. No survey activity grants battle rewards or clears.
- Godot impact — Reuse the framed grids and arrival positions, persist survey flags and check locks in both directions.

Follow-up — Make Gatewatch routes playable for review.

- **Implementation** — The standalone field survey covers ten original maps, 52 beacons, field notes, compound gate conditions and directed jump pads. Tap destinations or use arrows, WASD and Space. Reload resets the session. No changes to adventure saves, live encounters or the hub.
- **Verification** — Map tests and the arcade style test passed. The browser test completed all ten maps and 52 beacons at 390×844. Controls and layout passed at 375×667 and 1366×768 too. Standalone offline launch checked with touch input. No physical phone run.
- **Remaining issues** — Beacons simulate progress. The survey does not include combat or travel into Hunter HQ.
- **Godot impact** — Reuse the framed coordinates and route requirements. The browser survey itself is a review tool.

Follow-up — Continue the short-route balance pass and prepare Gatewatch.

- **Implementation** — Wins at least two levels below the listing now earn 150% of ordinary XP. At 200% a tank party hit the retry limit. The offline Gatewatch tool converts ten original planning grids to terrain and routes, separates arrivals from exits and closes the path around the Tower requirement.
- **Verification** — All 43 Node tests and the simulator passed. The 11-seed shorter run dropped from 128 losses to 79 on Lamp Road and 32 to 20 on Late Round. Full-route boss medians stayed unchanged. See [the handoff](docs/CODEX_HANDOFF.md).
- **Remaining issues** — The shorter route still has a three-round Moth Hollow fight. Gatewatch is an offline draft, with no live content or new opponents. No physical device test or deployment.
- **Godot impact** — Use the area catch-up multiplier in data. Gatewatch coordinates already include the map rim.

Latest request — Continue the portal handoff in research, build and independent evaluation roles.

- **Implementation** — Added seeded automatic road runs and portrait review captures. Rebalanced both roads by phase, restored full area XP on wins two or more levels below the listing and moved the ship arrival clear of the wheel. No encounter keys, board rewards, save fields or controls changed.
- **Review** — [Lamp Road 95, Late Round 96](docs/research/PORTAL_REVIEW.md). All 13 full-route boss phases had medians of four to seven rounds. See [levels and short route](docs/CODEX_HANDOFF.md).
- **Verification** — Both area browser suites passed at 390×844, 375×667 and 844×390. Area places passed in both views with 25 posts. All 42 Node tests and the simulator passed across runs. Fixed the Windows module cache reset in the geography test and verified the ship fingerprint changes only for the spawn. The final tile was checked again in both views.
- **Remaining issues** — The short route still produced repeated losses at Kilnbreath and Saltstair. Three early-ending fights remain in the handoff. No physical phone test. No new world, merge or deployment.
- **Godot impact** — Import the optional phase attack scale and area XP rule. See the port notes.
Latest request (2026-12-24, opening and menus) — Review the launch, title, menus and options, and build a better version. Keep the Vs Guide design, the arcade retro style and the boombox. Released in PR #128.
- **Implementation** — The title is never empty: a still of the town covers loading and lost graphics, and sprite sheets try again. Settings and Theatre are on the title. A second pass brought the typing screen, Full details, the tutorial's end card and menu notices into the paper look, asks before a save is replaced, keeps the keyboard inside panels, drops the second half of a double tap, and gives every town its own still. Settings is a board of tap tiles. Select a Universe is a wall of 31 worlds. The start, look, builder, studio and fighter screens share one arcade backdrop. Arrow keys, Esc and Back work the same everywhere. Section 8 of [the plan](docs/research/MENU_VISION.md) lists the push-back, extras, measures and weak spots.
- **Saves** — No change. Setting names, values and universe keys are the same.
- **Verification** — New: `tools/test_title_never_empty_browser.cjs`, `tools/test_menu_navigation_browser.cjs`, `tools/test_universe_select.js`. The first two fail on the released version. No physical phone run.
- **Notes for next change** — Labels on `<html>` or `<body>` must not reuse a `data-` name that a list listens to: `data-town` there made every tap travel. If the title camera moves, capture the stills of all six towns again. A new playable universe needs a row in `UNIVERSE_SELECT`.
- **Godot impact** — The words and choices are data tables. The screens need one Theme, one backdrop and one card scene; see [the port notes](docs/GODOT_PORT.md).

Latest request (2026-12-24, One Piece islands) — Expand One Piece next, with travel by boat only.

- **Implementation** — The Late Round: 12 new islands and 52 new fights (60 with the 8 that were there), a sea chart to sail by, a building kit, props, and battle places. Then the owner asked for series characters in every fight and boss: all made-up foes are gone from One Piece and from the live Demon Slayer areas. Verdicts on the plan are in [its One Piece section](docs/research/WORLD_EXPANSION_PLAN.md).
- **Saves** — No new save fields. Existing maps, fights, quests, routes and board clears are as they were. Every live Demon Slayer fight keeps its key and place.
- **Verification** — `node tools/test_world_areas.js`, `node tools/test_one_piece_areas_browser.cjs`, `node tools/test_world_areas_browser.cjs` and `node tools/test_area_places_browser.cjs`.
- **Remaining issues** — The owner asked to deploy before a design review and to continue in Codex. No road walk since the foes changed. No physical phone test. The list is in [the handoff](docs/CODEX_HANDOFF.md).
- **Notes for next change** — `node tools/area_try.js` tries foes, tactics or health without editing the data. Keep fight keys: saves store clears by them.
- **Godot impact** — Data and rules port as they are; the chart, props, walls and house kit need rebuilding. See [the port notes](docs/GODOT_PORT.md).

Latest request (2026-12-24, Theatre formats): "You should select the video then the format. Also in the opening screen if you rotate horizontal it should swap to the horizontal version and vice versa." Released in PR #126.
- **Implementation** — `js/intro.js` lists each fight once; `openTheatre` in `js/game.js` has a format step. New Game swaps cuts on rotation at the same second. New 216×384 portrait stills. Cache tag `theatre2`.
- **Verification** — `test_intro_browser.cjs` (rotation both ways, quick turns, every format), landing settings and arcade style tests pass in Chromium. No physical iPhone run.
- **Remaining issues** — Swordsman vs Ranger has no portrait file, so Portrait is greyed out there.
- **Notes for next change** — To add that cut, drop `swordsman-vs-ranger-portrait.mp4` and `.webp` in `assets/video/`, set `portrait: true`, and change the five-clip upright count in `test_intro_browser.cjs`.
- **Godot impact** — Presentation only; see [the port notes](docs/GODOT_PORT.md).

Latest request (2026-12-23, open items) — Fix the open items, add a map that reveals itself in the portal worlds, and sort out the conflict with PR #121. Released in PR #124.
- **Implementation** — `js/map_memory.js` (pure) records what has been seen; `AVWorldMap.fog` paints blank paper over the rest, in the open world and all portal maps. In 3D, rock between the party and the camera sinks out of the view (222,250 and Old Whitetooth). PR #121 is merged into this branch; only notes and cache tags clashed.
- **Saves** — v23 adds `ws.mapSeen`. Older saves keep the towns they visited and places where they already took something.
- **Verification** — `tools/test_map_memory.js` and `tools/test_map_reveal_browser.cjs` are new; `tools/test_world_rock_browser.cjs` checks the view past rock and fails on the released version. All 41 Node and 53 browser tests pass. No physical phone run.
- **Notes for next change** — New map pins must pass `visible` or `shown` in `drawMinimap`, or they give away unseen places.
- **Godot impact** — Rules and save data port as they are. The paper cover and the rock bowl are web-only; see [the port notes](docs/GODOT_PORT.md).

Latest request (2026-12-23, open world small fixes) — Fix the three faults left by PR #122: the dark line on snow, boulders cut at the foot, and the player badge shown in the wrong place on the World map. Released in PR #123.
- **Implementation** — `paintWear` and `soilOver` (`js/world_ground.js`), `drawFeet` and `placeMapNames` (`js/explore.js`), `nudge` (`js/world_map_art.js`), pointer in `css/style.css`. Cache tag `land4` on those files.
- **Verification** — New checks in `tools/test_world_rock_browser.cjs` and `tools/test_world_map_browser.cjs`; the boulder check fails on the released version. All 39 Node and 53 browser tests passed. No physical phone run.
- **Notes for next change** — A boulder in front of the player is see-through, so skip it when comparing pixels.
- **Godot impact** — Presentation only. Y-sorted sprites replace `drawFeet`; the pointer is a Polygon2D.

Latest request (2026-12-23, world quests) — Give every universe behind the portal a quest that a fan of it would enjoy, at the quality of the towns work.

- **Implementation** — 27 quests, one per universe, with new people, clues, remembered answers, fights in rounds, duels and a landmark that changes. The goal chip, map and Quests tab work inside portal worlds. Eighteen portal towns have their own paving. Content is `js/world_quest_data.js`; rules are `js/world_quests.js`.
- **Saves** — Still v22. All 128 portal maps keep every tile, door, cache, fight and person they had. A save standing where a landmark or person now is loads one step aside.
- **Verification** — Light scored it 82, then 96 of 100 ([review](docs/research/WORLD_QUESTS_STUDY.md), sections 10 and 12), and played all 27 quests in a browser. After merging the open world rebuild, 40/40 Node tests pass. `test_move_tree_browser.cjs` is flaky on main too.
- **Remaining issues** — Quest fights ease off for one or two fighters, but League’s and Attack on Titan’s are still hard alone. No physical phone test. Names were checked only by web search, which proves little when it finds nothing.
- **Notes for next change** — Read section 9 of the [study](docs/research/WORLD_QUESTS_STUDY.md) before adding people or names. Rerun `node tools/world_quest_balance.js` after changing a fight.
- **Godot impact** — The data and rules port as they are. The landmarks need baking (2D) and rebuilding (3D); see [the port notes](docs/GODOT_PORT.md).

Latest request (2026-12-23, open world rebuild) — Rebuild the open world and World map so they feel realistic, cohesive and beautiful in 2D and 3D, keeping the sprite look. FAB menus and the battle system unchanged. Released in PR #122.
- **Implementation** — P1–P8 and P10 of [the plan](docs/research/OPEN_WORLD_REBUILD.md): new land pass, ground painter, 3D land, paper map, six landmarks. Section 9 lists the push-back, measures and cuts.
- **Second pass** — Organic ground borders, shelved rock, a faster build behind a loading card, a World map without leader lines, the place chip instead of the town popup and ladder button, and a 3D camera that shows landmark tops. See section 12.
- **Third pass** — Whole rock edges in 2D, no sky showing beside rock in 3D, every town in view named without losing useful pins, and land names that stay on their land. See section 15.
- **Verification** — `tools/test_world_geography.js` (17 checks), `tools/test_world_map_browser.cjs`, `tools/test_world_rock_browser.cjs`, `tools/test_loading_card_browser.cjs` and `tools/test_place_chip_browser.cjs` are new. The seeded simulation matches main exactly. Sakura passed the third build at 96/100 (section 16). No physical phone run.
- **Notes for next change** — Three small faults are open: see the deploy log entry for PR #122. Edit the tables in `js/world_geography.js`, never tiles. The whole overworld build is within about 0.13 s of main in Chromium; baking the arrays is the way out if phones feel it.
- **Godot impact** — Geography, names and landmark parts are plain data. The painters and 3D chunks are listed in [the port notes](docs/GODOT_PORT.md).

Latest request (2026-12-22, PR #120 release) — Merge and deploy the reviewed towns branch.
- **Implementation** — Add the deploy log and correct the old sealed-pass claim in the map guide. The reviewed game files are unchanged.
- **Verification** — Sakura passed the build at 97/100. The full test results and device limitations are recorded below. Run the release preflight against main and verify the live Pages tags against the merge commit.
- **Notes for next change** — Check the opening map and both 3D gates with three long party names on a small phone. Keep the map bounds assertion after the opening transition.

Latest request (2026-12-22, PR #120) — Continue the towns branch through the independent 95/100 review gate. Keep the FAB menus and battle system unchanged.

- **Round 1 · 89/100.** Sasuke checked P1–P6, corrected revisited-site directions and out-of-order dialogue, and exercised all ten jobs and all six towns in both views. Sakura found inconsistent map markers, colliding labels, two obscured gate views, missed reactions and stale landmark text.
- **Round 2 · 97/100.** Naruto ranked the six issues. Sasuke aligned the star and chip, refreshed the crown after waystone trips, separated town labels, lit the crane and bell, adjusted the entrance camera, restored single-job greetings and updated completed landmarks. Sakura replayed the routes on `ba166da`. [Study and review evidence](docs/research/TURN_BASED_RPG_STUDY.md#8-sakuras-review). P7–P13 remain deferred.
- **Saves.** A v21 save generated on main at `2603e55` kept its party, items, gold, progress, completed Road Watch and partial Harbor freight job on v22. The blocked position moved to reachable ground. Following the freight job survived another reload.
- **Verification.** 38/38 Node tests, 47/47 browser tests after retries and the separate boombox touch test passed. The towns fixture now measures the expanded map after its CSS transition. LPC movement and Move Arms failed during parallel loading and passed in isolation. The unseeded simulation completed. `node tools/simulate.js 1 20 120` matched main byte for byte. All 12 changed JS and CSS files have updated cache tags.
- **Coverage.** Touch-enabled Chromium at 390×844, 375×667 and 844×390, including all 36 town and view combinations. The quest fixture jumps between sites and simulates five wins, then checks dialogue, choices, rewards and saved completion. No physical phone test.
- **Remaining issues.** On portrait layouts the crown can cover part of the opening Road Ambush star. At 375 px the full-party HUD crowds the Harbor crane and Gloamhaven bell. Three stacked toasts obscure Bag and part of Menu on both portrait layouts on main and the branch. That existing behavior was left alone.
- **Godot impact** — Reuse the four pure modules. Rebuild the town art, map labels, lighting and entrance camera as described in [the port notes](docs/GODOT_PORT.md).

Latest request (2026-12-19, two failing browser tests): fix the Settings sound option and the My Hero Academia factory door that the browser tests have flagged since Dec 15.
Implementation:
- Sound: in iPhone SE landscape the Settings grid has 4 columns and each select has about 73px for its text; "Effects only" needed 79px. Renamed it "FX only" (matches "Music + FX"); `js/game.js`, cache tag fxonly1. Saved value is still `sfx`.
- Factory door: the door did have a picture. `cave_door` (the regional service door) is drawn by the 2D Explorer itself and shown as `lm_cave` in 3D on maps with map sites, so `AVRender.has('cave_door')` is false by design. `test_mha_campaign_browser.cjs` now checks it that way and takes 2D/3D shots in front of the Nomu Factory service door.
- Godot impact: none; one label and a test.
Verification:
- GitHub Actions (scratch branch): on main both tests still fail; on this branch 47 of 48 browser tests pass, including landing settings and MHA. `test_boombox_scratch_touch.cjs` could not run there (it requires `playwright` directly and ignores PLAYWRIGHT_MODULE). `test_anime_journeys.js` and `test_region_services.js` pass locally.

Latest request (2026-12-18, portrait openings): "Add these portrait versions to the new game video selection and the theatre" (four vertical MP4s).
Implementation:
- Matched each upload to its wide opening by exact running time; re-encoded to the existing portrait spec (360×640, 30 fps, 24 kHz mono, faststart) with 192×108 WebP stills. Renamed `portrait.*` to `boss-fight-portrait.*`.
- `js/intro.js`: a `portrait` list of five clips (`portrait: true`) with its own shuffle queue; upright screens draw from it without replacement. `js/game.js` Theatre shows a Portrait tag. Cache tag portraits1.
- Godot impact: two clip lists by orientation; no save or gameplay change.
Verification:
- `test_intro_browser.cjs` (11 Theatre rows, five-clip upright shuffle) and the arcade style test passed in Actions on iPhone SE and 13; `test_landing_settings_browser.cjs` fails on the pre-existing Sound clip (also on main).
Notes for next change: a new portrait cut is a new row in `portrait` in `js/intro.js` plus `<id>.mp4`/`.webp`; update the 11-row counts in `test_intro_browser.cjs` and `test_landing_settings_browser.cjs`.

Latest request (2026-12-17, Ashkeeper’s Stores): Alex could not open the Ashkeeper’s Stores in Souls · Cemetery of Ash on iPhone.
- Cause: field service doors (`cave_door`, `act: 'region_service_door'`) are passable so they never block a route, but they only opened from the next tile while facing them. Walking onto the door with the stick left the player standing on it, and then A, a tap on the door and the prompt all did nothing. Not caused by the Souls quests; the door was in the same place before PR #115.
- `js/explore.js`: `nearbyService()` finds a service door or survey cache under or beside the player; the `.xladder` prompt shows **Enter {shop}** / **Search the Survey Cache**; A while standing on one uses it; tapping the door you stand on uses it.
- Test: `tools/test_region_services_browser.cjs` walks onto the Cemetery of Ash door with the arrow key, checks the prompt and opens the shop by the prompt, the A button and a tap.
- Godot impact: the interact prompt should also check the player's own tile for passable service objects.
Follow-up (2026-12-17, owner): "Yeah the boss waits until the others are gone, kiln should be two scenes first Gwen then come back for soul. Try to follow the dark souls order and souls game order as much as possible for reused or revisited areas".
Latest request (2026-12-17, Souls scenes): "I want the entire design to be the scenario you pop into the world and you are in it. Defeat everybody on the map and progress to the next scene" (no givers offering fights).
Implementation:
- `js/souls_journey.js` builds one scene map per Souls scenario (47 scenes incl. Firelink and the two atlases; places with several scenarios get `area_2`, `area_3`…). Every foe of the scenario is on the map; the last (`boss`) requires every other foe; the onward link is a `guardSet` over every fight ("Defeat every foe in X to open this road (N left)"). The Kiln comes twice in Dark Souls order: `kiln` is Gwyn (Dawn of Sunlight) after Archdragon Peak, then Ariandel and the Ringed City, then `cinder` returns to the Kiln for the Soul of Cinder, which opens the Lands Between. Revisited places follow game order: Farum Azula is Placidusax then Maliketh (`farum_2` opens the Erdtree); Yharnam ends on the Hunter's Dream after the Hunter's Nightmare. Yharnam is seven scenes. Raid scenes keep rematch bosses and the atlas return; rune gates now name a scene's `boss`.
- `js/scenario_quests.js` drops givers, sprites and tiles: rows are `[id, area, voice, line, level]` and `at(area)` gives the scene key. `js/missions.js` points each quest at its scene.
- `js/game.js`: arrival line once per scene (`onArrive`, new hook in `js/explore.js`), boss-waits message, clearing a scene marks the scenario done and pays its first-clear reward, quest log shows 📍 scene · region; `questGiver` removed. Save v21 migrates old Souls clears (`AVSoulsJourney.migrate`).
- Godot impact: Souls scenes become data-built maps (same builder); one new map hook (`on_arrive`); save v21 migration for Souls clears.
Verification:
- All tools/test_*.js and simulate.js pass; test_souls_journey.js rewritten (every scenario a scene, boss last, clear-to-advance, rune gates, raid returns, migration); test_anime_journeys.js checks every foe and road is reachable on every scene. Browser tests updated for arrival, boss-last and road opening (run on GitHub Actions).
Notes for next change: PR 116 was rebased on this (explore.js tag `servicedoor2` carries both changes). Grand Archives has no scenario and keeps its own foes.

Latest request (2026-12-17, Souls quests): "Truly when you enter a universe there should be a point the point is the scenarios you go through them as quest in the universe. Use souls as a starting point. Reference dark souls, bloodborne and Elden ring lore to build out a mini verse based on that scenario mapping"

- Added `js/scenario_quests.js`: all 45 Souls scenarios placed as quests in four story arcs (Dark Souls III Lothric 17, Bloodborne Yharnam 7, Elden Ring Lands Between 15, Shadow of the Erdtree 6), each with a giver from the games' lore in the area where it happens, a story line and a level.
- `js/missions.js`: a universe with quests gets a quest-log board (`questBoard`): arcs are chapters, open side by side, each quest needs the previous one in its arc, `nextQuest` names what follows. Export misspellings fixed for the log (Byrgenwerth, Hoarah Loux, Remembrance).
- `js/anime_journeys.js` `build()` places the givers (NPC `act: 'scenario_quest'`, map marker); `js/game.js` `questGiver` shows the giver's story, foes, tactics and the 🛡️ tip with Begin / Resume / Replay; the board shows 📍 place · giver instead of Start; results name the next giver.
- Tests: new `tools/test_scenario_quests.js`; `test_anime_journeys.js` loads the quests so every giver must be reachable; the mission browser test talks to the Hollow Pilgrim, clears Cemetery of Ash, reads the quest log and visits Yharnam's hunters.
- Godot impact: one more JSON Resource; `Missions.gd` reads arcs, the journey builder adds one NPC per quest. No save change (same `mission:` keys).

Latest request (2026-12-17, Mission Boards): Use the Scenario/Raid export as storyboards for mini quests and raid fights in each universe.
Implementation:
- `tools/build_scenario_missions.py` turns `data/scenarios/PCGPROD_SCENARIO_HOUSE_HALL.json` into `js/scenario_data.js`: 775 missions and 24 raids in 24 portal universes, with enemies matched to cards, tactics mapped to boss mechanics, drops matched to arms, titles and summons, and no image URLs.
- `js/missions.js` (pure) builds chapters, rounds, unlocks, levels and rewards. The Universe Portal has a Mission Board row and each service room has a Mission Captain. Mission rounds reuse preBattle/endBattle; a raid boss fights alone with a level, attack and defense boost.
- Godot impact: one pure module, generated data and one board scene. Progress uses namespaced `ws.keys`; save version unchanged.
Verification:
- tools/test_scenario_missions.js (data, unlocks, every enemy builds, optional `--sim`), the other tools/test_*.js and simulate.js. tools/test_scenario_missions_browser.cjs covers the board, a two-round mission, a raid boss briefing and the service room NPC.
- AI sim at mission level (40 runs): ordinary missions near 100%; raid bosses 20–100% (Ryuk 20%, Veldora 60%, the rest higher).
Notes for next change: Houses/Halls, Crown Rift scenarios and the DEVASTATING BLOW and PROVOKED tactics are unused. Seven enemy names have no card and are skipped. codex/chainsaw-world-operations was not merged; its hand-written scenarios overlap with these boards.

Latest request (2026-12-17, Chainsaw Man campaign): Build the Chainsaw Man portal campaign map as a draft PR.
Implementation:
- Three areas in one self-contained block in js/anime_journeys.js: Public Safety Tokyo HQ (portal, recovery, Denji, Power spar, Zombie Devil guards the van), Tokyo at Night (recovery, Aki, Eternity Devil, Katana Devil, Reze guards Hell’s door) and Hell (Power, Santa Claus, optional Darkness Devil, Gun Devil, Makima boss). Layouts reuse the Death Note maps; no new art.
- Hell’s Contract Stall sells half-price Chainsaw Man Arms in elements Makima does not block, and the Gun Devil drops an ultimate Arm, per the owner’s rule that physical-proof bosses need Arms or other moves.
- Regional services for all three maps in js/region_services.js (Pochita, Kobenis Car, Cosmo summons). The portal list shows “Chainsaw Man” for the `Chainsawman` card universe.
- Godot impact: authored TileMaps, fight records and service rows only; no save migration.
Verification:
- All Node checks incl. test_chainsaw_man_campaign.js; AI-vs-AI boss sim against recent bosses (in the PR). Browser test run on GitHub Actions.
Notes for next change: League of Legends is the last portal universe without a map.

Latest request (2026-12-15, Wave): Ship per-fighter Wave decay and Focus recharge with the move's scaled AP as its cap.
Implementation:
- Halve Wave with each non-Focus owner turn; Focus restores one step. Use the same power for AI, preview and damage. The card shows gold MAX at full charge.
- Godot impact: serializable battle-local state and pure preview. Save version unchanged.
Verification:
- 35 Node checks including simulator, arcade style, and Wave HUD on both emulated iPhone layouts.
Notes for next change: Wave no longer resets on round ten; Creation still does. Keep the half-step counter separate from rounded AP.

Latest request (2026-12-15, portal release #105–109): Merge and deploy the five requested campaigns.
Implementation:
- Keep God of War and integrate Slime, Death Note, Overlord and YuYu Hakusho, each with three maps, regional Arms and commissions. Consolidate the cache tags and regional coverage assertions.
- Godot impact: authored TileMaps and service records only, with no save migration.
Verification:
- See the combined release entry in docs/DEPLOY_LOG.md.

Latest request (2026-12-15, God of War campaign): Build the God of War portal campaign map as a draft PR.
Implementation:
- Three areas in one self-contained block in js/anime_journeys.js: The Aegean Shore (portal, recovery, Athena, Kratos spar, Medusa guards the mountain gate), The Mountain Path (recovery, Hephaestus, optional Ares and Cronos, Hades guards the stair) and Mount Olympus (Poseidon, then the Zeus boss). No new art: card fights borrow sc_ and en_ sprites; Greek columns and urns reuse the Ancient Egypt pillar and vase props.
- Ares absorbs physical and Cronos is immune to it, so both sit off the guarded route; a fists-only party never needs them. Zeus resists physical but does not absorb it.
- Each map gets a regional Arms shop and steward commission in js/region_services.js (Blessed/Brok for Medusa, Hades Born/Sindri for Hades, God Slayer/Fenrir for Zeus).
- Godot impact: data only, same area/fight records as the other campaigns. No save or engine changes.
Verification:
- tools/test_god_of_war_campaign.js, tools/test_region_services.js (22 universes), the other tools/test_*.js and simulate.js pass. tools/test_god_of_war_campaign_browser.cjs covers the portal, 2D/3D drawing, the guarded stair and the Zeus battle.
- AI sim (scratch, party Lv5/Lv10, 40 runs, mixed/fists/magic parties): Zeus 65/95/48% at Lv5 and 93/93/70% at Lv10 in 4-8 rounds. Ares 98-100% for mixed and magic parties, 8% for fists; Cronos 0% for fists (immune). Other fights end in one round, like the other campaigns.
Notes for next change: God of War has 22 cards and no cd_ art yet; swap the stand-in sprites when art lands.

Latest request (2026-12-15, Fate campaign): Build the Fate campaign map from the remaining universes plan.
Implementation:
- A self-contained block in `js/anime_journeys.js` (placed after the Solo Leveling block so it merges beside other campaign branches) adds the campaign, its three areas and its group: Fuyuki City (portal, medic, Shirou as guide, repeatable lesson with Rin, optional Kirei, Lancer opens the temple steps), Ryuudou Temple (Kojirou, then Medea opens the golden gate) and The Vaults of Babylon (optional Iskandar, Lancelot guards the throne, Gilgamesh boss).
- Gilgamesh uses his portal-boss tactics (`mechanics`) and a per-fight `hpMult` of 1.4. `buildEncounter` in `js/game.js` now reads a journey fight's `hpMult` before the 0.8 / 0.55 defaults. Without it, the tier 7 card fell in one to four rounds in AI-vs-AI runs.
- No Fate card has art yet, so every fight names a stand-in `sprite` (class or monster sprites). Ground art reuses the city, field and wano rows; no tile sheet change.
- Each Fate map has a regional service room in `js/region_services.js` (Arms shop, title and Grail summon commission for Lancer, Medea and Gilgamesh); `test_region_services.js` now expects 20 universes (with Soul Eater).
- Cache tags bumped for anime_journeys.js, region_services.js and game.js.
- Godot impact: import the three TileMaps and links like the other campaigns; the encounter builder should take a fight's own `mechanics` and `hpMult` before the defaults.
Verification:
- New `tools/test_fate_campaign.js` (reachability, links, guards, real cards, drawable sprites, boss tactics and HP) and `tools/test_fate_campaign_browser.cjs`. All `tools/test_*.js` and `simulate.js 1 20` pass. An AI-vs-AI sim at party level 10 puts Gilgamesh near Kaido (8 to 10 rounds, 98 to 100% party wins); fights were not hand-played.
Notes for next change: Gilgamesh's `hpMult` is the one tuning knob if he plays too easy or too hard.
Latest request (2026-12-15, Soul Eater campaign): Build the Soul Eater portal campaign map as a draft PR.
Implementation:
- Three areas in one self-contained block in js/anime_journeys.js: Death City (portal, recovery, Black Star spar, the Ripper guards the east gate), The Witch-Hunt Road (recovery, Eruka Frog, Free, Mosquito guards the way down) and The Kishin's Chamber (Medusa Gorgon, then the Asura boss). No new art: card fights borrow cls_ and en_ sprites, Death City borrows the Hueco moon prop.
- Each map gets a regional Arms shop and steward commission in js/region_services.js (Meister/Soul for the Ripper, Witch Hunter/Tsubaki for Free, Shinigami/Thompson Sisters for Asura), as main now requires for every portal map.
- Godot impact: data only, same area/fight records as the other campaigns. No save or engine changes.
Verification:
- tools/test_soul_eater_campaign.js, tools/test_anime_journeys.js, the other tools/test_*.js and simulate.js pass. tools/test_soul_eater_campaign_browser.cjs covers the portal, 2D/3D drawing, the guarded gate and the Asura battle.
- AI sim (scratch, party Lv5/Lv10, 40 runs): Asura 95-100% wins in about 5 rounds (Sukuna 68-95%, Dark Zeref 100% in 2). Mid fights end in one round, like the other campaigns.
Notes for next change: Soul Eater has 29 cards and no cd_ art yet; swap the stand-in sprites when art lands.

Latest request (2026-12-15, landing camera and Settings): Fix roof-heavy landscape framing and fit Settings on one screen in both orientations.
Implementation:
- Pull the landscape-only title camera higher and farther back. Follow the party or villager, keeping foreground occlusion centered on the actor. Preserve the portrait and gameplay poses.
- Keep the landscape title menu in one row, and fit all nine settings plus Theatre and install help in a responsive grid. Save each selection in place.
- Godot impact: separate title Camera3D framing and a responsive OptionButton grid; no save version or game rules change.
Verification:
- Tested iPhone 13 and SE layouts with simulated safe areas: Guild Hall shot, portrait framing on rotation, one-row landscape menu, all settings visible without scrolling, no clipped values, save writes and Theatre. All 25 Node checks and the battle simulator passed.

Latest request (2026-12-15, campaign release): Merge Souls, boss tuning, Solo Leveling, and Fullmetal Alchemist.
Implementation:
- Retained the latest iPhone opening and Theatre changes while integrating both shop types and all campaign maps.
- Added regional commissions to the six new Solo Leveling and Fullmetal Alchemist maps. Fullmetal rewards use the existing saved card-summon format because the imported catalog lacks Fullmetal summons.
- Godot impact: reuse regional shop data, existing card summons and unchanged save v20.

Latest request (2026-12-15, new maps): Build the Solo Leveling campaign map.
Implementation:
- Three areas in one self-contained block in `js/anime_journeys.js`: Hunter Association (repeatable rank check, Hwang Dongsuk at the gate), Double Dungeon (Cerberus, Kang Tae Shik) and Cartenon Temple (the Architect, then the Statue of God boss). Card fights use stand-in sprites because Solo Leveling has no card art.
- The Statue repels physical, fire, ice, ranged and wind and is immune to death and life, so a fists-only party stalls. The Double Dungeon has an `armory` (half-price non-physical Move Arms) and the Architect has `armDrop: 'ultimate'`; both are read by PR #98's code and do nothing until it merges.
- Godot impact: data only. Import the three areas like the other campaign maps; the armory and arm drop follow PR #98's port notes.
Verification:
- `tools/test_solo_leveling_campaign.js` (reachability, links, guards, cards, sprites, boss, armory elements), all Node tests and `node tools/simulate.js 1 20` pass. Browser test `tools/test_solo_leveling_campaign_browser.cjs` runs in GitHub Actions.
- AI sim at party level 10: a mixed party beats the Statue every time, a magic party about half the time, a fists-only party never (before PR #98). Fights were not hand-played.
Notes for next change: retune the Statue once PR #98 is in and fist parties can buy arms.

Latest request (2026-12-15, Zagred and Dark Zeref boss tuning): Give sword and fist parties a way past Zagred's physical absorb with arms or new moves, and make Dark Zeref fight as his own card.
Implementation:
- Shadow Palace has a Black Bull Armory (Finral) selling Move Arms at half price in elements Zagred can't absorb, block or repel. Langris always drops his Ultimate as a Move Arm. Zagred's own card is unchanged.
- Dark Zeref uses his card's stats, moves, enhancer and affinities behind the knight stand-in sprite.
- Godot impact: two new optional journey fields (`armory` on an area, `armDrop` on a fight) and one NPC act; port them as data plus one shop screen. `S.journeyArmory` is an optional save field, no version bump.
Verification:
- Node tests and `tools/simulate.js` pass. Seeded sim: level-10 fist party 0% bare vs Zagred, 100% with one fire Ultimate arm each. Zeref now lasts 3 to 6 rounds like Akaza or Frieza. Browser tests for both campaigns ran through GitHub Actions.
Notes for next change: balance is from the simulator only; nobody hand-played these fights.

Latest request (2026-12-15, iPhone Home Screen, PR #97): Address the strip above Portrait when launching from the Home Screen icon.
Implementation:
- Extend Portrait up by the reported height difference while keeping controls accessible. Clear the adjustment on rotation. New Game offers the iOS full-screen player, and Theatre keeps native controls.
- Godot impact: size the image to the display and inset only controls. The WebKit workaround stays on the web.
Verification:
- Chromium passed the simulated 393 × 796 window on a 393 × 852 screen, rotation, full-height safe areas and simulated iOS player exit. New Game, Theatre and arcade style checks passed on mobile layouts.
Notes for next change: verify the status bar on a physical iPhone with an existing Home Screen icon. Chromium cannot reproduce iOS window clipping.

Latest request (2026-12-14, full-screen landscape openings): Fill landscape screens too and deploy both orientations in PR #96.
Implementation:
- The six wide clips fill New Game and Theatre in landscape. The crop favors the title lettering near the top. Mismatched orientations still show the full frame.
- Godot impact: use the same landscape crop and keep playback controls in the safe area.
Verification:
- Checked both phone sizes, the arcade style test and all six landscape endings with 59 px side insets and a 21 px bottom inset in Chromium.
Notes for next change: keep the upper framing when changing the crop so wide phones show the title lettering.

Latest request (2026-12-14, full-screen portrait opening): Fill the top and bottom bars on mobile.
Implementation:
- Portrait fills upright phone screens in New Game and Theatre. The iOS Home Screen app can draw behind the status bar. Keep controls inside the safe area.
- Godot impact: center-crop only the portrait clip on upright phones. No save or gameplay changes.
Verification:
- The intro browser test checked iPhone SE and 13 dimensions, rotation and replays. A separate 393 × 852 check used simulated 59 px top and 34 px bottom insets.

Latest request (2026-12-14, New Game openings and Settings Theatre): Merge and deploy PR #95.
Implementation:
- Replaced the old intro with seven on-demand clips. New Game uses Portrait on tall screens and a shuffled six-clip queue elsewhere. Theatre loads WebP thumbnails on open and streams the chosen MP4 on selection.
- The uploads exceeded the 32 MiB transfer cap. Web copies use all 13,107 frames at 30 fps with a 360 px short side and 24 kHz mono audio. Each MP4 has its index at the front for streaming.
Verification:
- Verified with FFmpeg, the arcade style check and tools/test_intro_browser.cjs on iPhone 13 and SE viewports. Checked seeking separately with a byte-range server.
- Godot impact: use a VideoStreamPlayer with an on-demand stream. No gameplay or save changes.
Notes for next change: the replay completion test uses faster playback because the local Python server does not support byte ranges.

Latest request (2026-12-14, nested Souls worlds): Add Hollow/Phantom ambushes, make Elden Ring a regional map inside Souls, and add a Bloodborne level.
Implementation:
- 14 optional walk-triggered encounters (10 Hollows, four red phantoms), independent of the 50 scenario fights. Wins use the existing journey clear flag. No encounter can block an authored fight or gate.
- Lands Between is a walkable nested atlas, from Limgrave through Liurnia or Caelid into Altus, the capital and the snowfields. The 12 previous raids are reached via geographic entrances and return to the front of the same entrance. The Atlas button works inside raids. Leyndell takes two Great Runes; both Radahn and Mohg unlock the Realm of Shadow nested atlas.
- Bloodborne is an independent Firelink branch: Hunter’s Dream lamp, optional Cleric Beast, a Gascoigne→Amelia→Shadows→Rom→Wet Nurse→Gehrman→Moon Presence hunt, and a Souls Arms shop/commission.
- Layouts are original maps informed by the [published Elden Ring route guide](https://www.bandainamcoent.com/es_mx/news/elden-ring-introduction-part-3-gameplay-overview), [Realm of Shadow guide](https://www.bandainamcoent.com/news/elden-ring-shadow-of-the-erdtree-available-now), and [PlayStation’s Bloodborne guide](https://blog.playstation.com/archive/2014/11/20/new-bloodborne-environments-characters-weapons-unveiled/), limited to the encounters represented in the current game.
- Godot impact: TileMap entry triggers, map/parent atlas references, and compound route conditions against the existing save; no version bump.
Verification:
- Node tests cover map reachability, raid entrances and returns, both multi-boss gates, Yharnam, and alternate paths around all ambushes.

Latest request (2026-12-14, Souls world): Follow CLAUDE.md and turn the Discord-era Souls scenarios and Elden Ring raids into a playable Anime VS world.
Implementation:
- 28 explorable maps: 15 Dark Souls III scenario maps, Firelink Shrine, and 12 Elden Ring raid destinations. The 50 scenario fights retain the imported legacy Tales order, including Ariandel and The Ringed City. The [Discord scenario source](https://github.com/partychatgaming/animevs/blob/a9dd6752d68d2a5514b4f3aeefda41fd20670936/cogs/scenarios.py) sorts database scenarios by enemy level and distinguishes raids by level; the DB scenario rows are not included. The [legacy Cemetery map](https://github.com/partychatgaming/animevs/blob/a9dd6752d68d2a5514b4f3aeefda41fd20670936/cogs/classes/maps/souls_maps.py) informs the start. The [published Elden Ring guide](https://www.bandainamcoent.com/es_mx/news/elden-ring-introduction-part-3-gameplay-overview) informed early raid routing.
- Score a victory over the Soul of Cinder to open Firelink’s raid gate. Each raid opens its own branches and leaves its final boss available for rematches. Bonfires/graces heal; defeat spawns at the current location’s checkpoint. All 28 maps have a Souls stock room and title/summon commission on the regional services branch.
- Godot impact: existing tile data, encounters, atlas keys, and saved flags; no schema change. The Elden Beast finale uses the exported Greater Will card’s move kit. Stand-in sprites use the existing atlas.
Verification:
- All 23 Node suites and the battle simulator passed; dedicated suites check encounter order, gates, reward/shop access, route reachability, rematches and actual battle unit construction.
- iPhone 13 and SE browser tests passed portal entry, scenario ordering, raid gates, local defeat spawns, persisted wins, boss rematches and the centered 3D Cemetery.
Notes for next change: use a Scenario/Raid DB export if exact legacy titles and drop tables become available; do not confuse the proven Tales order with an exact Scenario catalog restoration. Full playthrough balance and dedicated Souls sprite art are still open.

Latest request (2026-12-14, regional Arms shops and commissions): Make sure Anime VS exploration regions have interiors, Arms from their own universe, and quests that earn titles and summons.
Implementation:
- 46 maps across all 15 explorable portal universes get an enterable service room with a merchant and steward. Existing storefronts gain access where safe; otherwise a passable supply door opens on interaction. Existing gates, travel and battle paths stay intact.
- Shops carry strictly same-universe Move Arms and a protection Arm where available. Commissions use local fights, authored regional milestones, or survey caches. Claim the listed title and summon once; owned gear is not duplicated. State remains save v20.
- Godot impact: use the existing tile/warp/NPC and save records, with service/quest Resources from the new tables.
Verification:
- `tools/test_region_services.js`: map access, return doors, shops, inventories, same-universe rewards, route reachability and objective state across 46 maps.
- Existing Node tests and the battle simulator passed. The browser test covers the purchase, survey, claim, reload, 3D field service entrance, and a repeatable sparring victory.
Notes for next change: register a commission when adding a new portal campaign map; the test catches omissions. Do not use unavailable catalog entries as rewards.

Latest request (2026-12-13, My Hero Academia campaign): Build the My Hero Academia campaign map from the remaining universes plan.
Implementation:
- A self-contained block in `js/anime_journeys.js` (after `grouped`, before `scenes`) adds the campaign, its three areas and its group in one place: U.A. High Campus (portal, medic, Homeroom Mentor, repeatable spar with Bakugo, train downtown), City Streets (Deku as guide; Dabi in the warehouse block opens the factory gate) and Nomu Factory (USJ Nomu, then the All For One boss).
- A journey fight may name a `sprite`: the map prop and the battle unit use it. USJ Nomu uses `en_Bone Colossus` and All For One `en_Plague Doctor` until they get card art.
- New original 24px `mha_tank` specimen tank in `js/anime_journey_art.js`. Ground art reuses the field (campus), city (streets) and hell (factory) rows; no tile sheet change.
- Cache tags bumped for anime_journey_art.js and anime_journeys.js. The battle unit takes the stand-in from `makeEnemy` in `js/engine.js` (added with the Jujutsu Kaisen campaign), so game.js is unchanged.
Verification:
- New `tools/test_mha_campaign.js` (spawn walkable; every fight, guide, medic, portal and link reachable; link targets and arrival tiles valid; cards real; map art present). All `tools/test_*.js` and `simulate.js 1 20` pass.
- New `tools/test_mha_campaign_browser.cjs` (portal teleport, three maps in 2D and 3D, gate and boss spots, four fights, All For One battle).

Latest request (2026-12-13, One Punch Man campaign map): Build the One Punch Man portal campaign, one of five maps built side by side.
Implementation:
- Three areas in `js/anime_journeys.js`: Hero Association HQ (start, portal, recovery), ruined A-City (Dark Matter Raider, Melzargard guards the beam up), alien mothership (Geryuganshoop, then Lord Boros as boss). Campaign text is original.
- Card fights name their class sprite through the fight `sprite` field (shared with the Jujutsu Kaisen campaign) until cd_ art exists.
- `scenes` now finds each area group's campaign by its start area instead of by array position, so campaigns added in parallel can merge in any order.
Verification:
- New `tools/test_one_punch_man_campaign.js` (reachability, links, guards, cards, sprites) and `tools/test_one_punch_man_campaign_browser.cjs` (portal teleport, 3 maps in 2D and 3D, 4 fights, Lord Boros battle).
Notes for next change: when One Punch Man sprites land, remove the `sprite` fields from the card fights in `herohq`/`acity`/`mothership`.

Latest request (2026-12-13, Black Clover campaign): Build the Black Clover campaign map from the remaining universes plan (one of several maps built in parallel).
Implementation:
- One self-contained block in `js/anime_journeys.js` (after `grouped`) pushes the Black Clover campaign and its three areas together, so `campaigns[i]` and `grouped[i]` stay paired whatever order other campaign blocks merge in: Clover Royal Capital (Britannia-style layout; portal, medic, Black Bull Captain guide, repeatable Magic Knights Exam vs Yuno), Forsaken Realm · Village Edge (Hage Village medic and guide, Forsaken Bandit, Fana mid-boss opens the palace gate) and The Shadow Palace (possessed Langris, then the Zagred boss).
- No new art: uses the existing field and hell tile rows, existing scenery and house themes. Cache tag bumped for anime_journeys.js.
Verification:
- New `tools/test_black_clover_campaign.js` (spawns walkable, every fight, guide, medic, portal and link reachable, links stay in the campaign and land on walkable tiles, no prop stands on another prop or a building, card fights have sprites, Zagred is the boss after Langris, every campaign still pairs with its own start area). All `tools/test_*.js` and `simulate.js 1 20` pass.
- New `tools/test_black_clover_campaign_browser.cjs` (portal teleport, all three maps in 2D and 3D, every fight builds, Zagred battle).
Notes for next change: other campaign PRs edit the same file; if one also appends after `grouped`, keep both blocks. Black Clover cards without a `cd_` sprite (Licht, Dante, Vetto, Patolli and others) can't be used as map fights yet.

Latest request (2026-12-13, Jujutsu Kaisen campaign map): Build the Jujutsu Kaisen campaign from the remaining universes plan.
Implementation:
- `js/anime_journeys.js`: three areas in one self-contained block after `grouped` (`Object.assign(areas, …)`, `campaigns.push`, `grouped.push`), so other campaigns can be added beside it. Tokyo Jujutsu High (start, portal, recovery, Maki spar, Finger Bearer guards the train), Shibuya at Night (the Demon Slayer Shibuya floor and buildings reused, storm biome night and rain; Hanami, Jogo, Mahito mid-boss guards the shrine), Malevolent Shrine (blood pool on the hell row; Uraume, then Ryomen Sukuna (Heian) as the boss). Existing tile rows and props only; no new art.
- JJK has no `cd_` sprites: a fight can now give both `card` and `sprite`. The map marker uses `sprite`, and `AVEngine.makeEnemy` keeps `tpl.sprite` on card units too (curses use en_ monster sprites, sorcerers and Sukuna LPC class sprites).
- Cache tags: `anime_journeys.js?v=jjk2` (after merging One Piece), `engine.js?v=jjk1`.
- `tools/test_anime_journeys.js` (from One Piece) now checks a fight's own `sprite` when it names one, instead of `cd_<card>`.
Verification:
- New `tools/test_jjk_campaign.js` (reach, links, guards, real JJK cards, drawable sprites, campaign/area pairing, Sukuna boss); all Node tests and `simulate.js 1 20` pass.
- New `tools/test_jjk_campaign_browser.cjs` (portal teleport, 3 maps in 2D and 3D, 7 foes, Sukuna battle), run on GitHub Actions with the other browser tests.
Notes for next change: once real JJK art lands, drop the `sprite` fields (or keep them for the curses). The Shibuya crossing stripes are keyed to `a.key === 'shibuya'`, so Shibuya at Night has none.

Latest request (2026-12-13, One Piece campaign): Build the One Piece campaign map from the remaining universes plan.
Implementation:
- Four new `areas` in `js/anime_journeys.js`, grouped as the One Piece campaign: Loguetown (port town, portal, medic, Buggy), Going Merry · Open Sea (ship deck; Don Krieg, then Arlong opens the route), Wano Country (Orochi, then Queen opens Onigashima) and Onigashima (Jack, King, then the Kaido boss). Every crossing is by boat: the Merry at Loguetown's pier and Ebisu Landing, the ship's helm on deck, and a ferry between Wano's south-east dock and Onigashima's Skull Dock.
- `tools/build_campaign_rows.py` appends two recoloured rows to `assets/campaign-tiles.png` (sea at 120, wano at 132) from the existing rows; rows 0–9 are untouched and the script is idempotent.
- New original 24px scenery in `js/anime_journey_art.js` (`anime_ship`, `anime_helm`, `wano_ferry`, `anime_torii`, `wano_blossom`) and a `wanoHouse` building theme in `js/world.js`.
- Cache tags bumped for render.js (and the tile sheet), anime_journey_art.js, anime_journeys.js and world.js.
Verification:
- New `tools/test_anime_journeys.js` (every campaign map: spawn walkable, every fight, guide and link reachable, link targets valid, fight cards have sprites, One Piece ends at Kaido). All 17 `tools/test_*.js` and `simulate.js 1 20` pass.
- New `tools/test_one_piece_campaign_browser.cjs` (portal teleport, all four maps and six boat crossings in 2D and 3D, eight fights, Kaido battle). All 25 browser tests pass in GitHub Actions.
- Areas can set `waterLook` / `waterBiome` to draw water from another tile row or 2D palette; Onigashima uses sea so its dock isn't lava. `js/explore.js` reads `map.waterBiome`.
Notes for next change: the reachability test follows same-map stair warps, so Infinity Castle style stairs count as walkable routes. Pedro and Perospero are the only One Piece cards still without sprites.

Latest request (2026-12-11, remaining universes quick wins): Start the remaining universes plan with the changes that need no new art.
Implementation:
- `BIOMES` in `js/universe_progression.js` gives 18 more universes a themed Tale, Dungeon and boss arena (crypt, abyss, storm, ruins, cave, ember, grove, highlands, meadow). Bleach and Digimon keep `rift` on purpose; no universe falls back to it now.
- `EXTRA_BOSSES` rows take an intro as a fourth field; Jujutsu Kaisen, Fairy Tail, Full Metal Alchemist, Soul Eater, Slime and Overlord now show boss intro text (original lines).
- `tools/build_franchise_sprites.py`: removed a duplicated ALIASES line (Starrk, Ulquiorra); behaviour unchanged since the later line already won.
Verification:
- New `tools/test_universe_portal.js`; all 15 `tools/test_*.js` and `simulate.js 1 20` pass.
Notes for next change: the sprite builder could not run from a cloud session (Sprite Database and One Piece Sprites DB hosts are blocked there), so no new aliases were added. Several cards that already have aliases (Yamamoto, Ukitake, Starrk, Ulquiorra, Neliel, Killer B, Toneri, Raikage) still have no sprite, so spelling is not the main gap.

Latest request (2026-12-11, browser tests): Fix the failing phone browser tests.
Implementation:
- Phone tests dismiss the install-as-app guide first (it covered the buttons): level result, speciality, move tree, shop arms, mobile text overlay, cutscenes.
- Cutscene and both LPC tests route `**/js/game.js*`; without the `*` the `?v=` cache tag stopped their test hooks loading.
- Attack FX test checks the GUN pistol's own bullet, which replaced the generic GUN streak on 2026-11-29, and fails if both fire.
- New Game tests skip the intro video and pick `#look-class`; the creator step loop no longer assumes 4 steps.
- LPC moves test steps the motion at fixed points; LPC battle test samples long enough to cover the 1 s attack-name hold.
- Removed the `js/sprite_atlas.js` and `js/sprite_look.js` script tags from `index.html` (the files don't exist; each load logged two 404s, which failed the LPC test).
- Rewrote three tests for redesigned screens: move tree (enhancer choice at Lv 2, then subclass and specialty through the `#hub-level-choice` panel), shop arms (Dojo's Arms sub-tab) and mobile text overlay (class-look creator; dropped the unreachable sprite search check).
Verification:
- Ran every browser test in a GitHub Actions runner (this container has no Chromium): all 23 pass. The three originally reported fail on main. Node tests and `simulate.js 1 20` pass.
Notes for next change: browser tests that level a fighter set `AVEngine.growthOf(c).askedLv = c.level` to skip the growth popup; the Dojo opens on Training, so tests click `[data-sub="dojo|arms"]` for arms.

Latest request (2026-12-09, Battle Tutorial placement): Remove Battle Tutorial from the title screen; offer it at the end of character select and in-game at the training gym.
Implementation:
- Title menu no longer lists Battle Tutorial.
- Character select's **Play Tutorial** now saves the new hero, runs the Training Dummy battle, then enters the world with the walking lesson ("Enter the world →").
- Dojo → Training tab has a **Battle Tutorial** card ("Train with the dummy"); finishing returns to the Dojo.
- `startPractice(after)` takes 'world' | 'dojo' | 'title'; `leavePractice()` routes by it.
Verification:
- `tools/test_combat_tutorial_browser.cjs` now starts from the Dojo (iPhone 13 and SE), checks the title has no tutorial button and the save is untouched. Checked the new-game path by hand: premade → Play Tutorial → nine lessons → world walking lesson.

Latest request (2026-12-09, growth choice): Make sure growth points are active and a choice can be made each level up for all characters.
Implementation:
- `D.GROWTH.playerPlan = 'manual'`; `promptGrowth()` (run from `hub()`) moves new roster fighters to Manual and opens the Growth modal once per new level for any fighter with free points.
- Done refreshes the hub, which chains to the next fighter waiting.
Verification:
- `tools/test_growth_prompt_browser.cjs`, `simulate.js 1 20`, arcade style check.
Notes for next change: `growth.askedLv` is the last level prompted. Closing the modal by tapping the backdrop skips the chain until the next hub render.

Latest request (2026-12-08, Training Dummy): Make a hands-on battle tutorial based on the original Anime VS+ lesson.
Implementation:
- Title → Battle Tutorial launches real combat with Erdtree Tarnished and a Training Dummy. A guided objective highlights the next move; no campaign unlocks needed.
- Use all four moves, Block into automatic Focus, Blitz, Resolve into the Souls trait's Second Phase, and summon Wartortle Bud. The Focus turn pauses for a brief explanation.
- Finish, exit or retry without saving the borrowed fighter, collecting rewards, or altering the adventure.
Verification:
- Node test plays all nine lessons through the real engine across 25 seeds; phone-browser check covers the title entry, wrong-order input, completion and return without save changes.

Latest request (2026-12-08, restore original Tactician): Apply the supplied original five-point design instead of the old simplified Block counter.
Implementation:
- Only Block-triggered Focus grants a point. Restore tier-scaled protections, talisman seal, Tactician Talisman, guaranteed crit plus protection break, then summon seal and weakness to the Tactician.
- Update the AI, previews, strategy counter, status chips and summon button. Opposing fighters receive the seals in group combat; gear and saves are not mutated.
Verification:
- Original tier values and all five milestones are covered by `tools/test_tactician.js`; the phone browser check uses the real Block button and waits for the actual Focus.
Notes for next change: 5 is a battle-local cap, not a cycle; Blitz does not award a point.

Latest request (2026-12-08, Northern Road Ambush turns and Enhancer label): Normal turns should not repeat at the round boundary; shorten the battle card to Destruction and display live move power.
Implementation:
- Normal rounds sort by live Speed. The engine rolls ties once per battle; the HUD uses the same order for its next-round forecast. Focus, stuns and the boss's explicit opener still work.
- The action grid shows Destruction once and uses the same power math as combat for scaling enhancers and attack stacks. Wind’s damage bonus is shown separately from AP. Scorched Earth remains the authored move name.
Verification:
- Node regression reproduces the old round-order flip and checks 150 seeded duels, Focus, stun, real Speed changes and intentional boss turns. The release preflight runs the simulator, Node suite and focused mobile and paper-arcade checks.
Notes for next change: initiative is battle-local, not save data.

Latest request (2026-12-08, format once per run): Choose 1v1 or 3v1 when entering Tales (and Dungeons), not before every fight; stick with the choice.
Implementation:
- `P.startRun(..., format, fighter)` (universe_progression.js) stores `run.format` and `run.fighter`; `restore` keeps them (unknown formats dropped); `completeFloor` carries them to the next floor. No save-version bump: optional fields, old runs fight the normal 3-vs-foe way.
- Enter Tales/Dungeon opens the floor-1 panel with the format cards ("Your choice lasts the whole run."); picking one starts the run. `towerSpec` copies the run's format, so Next floor and Resume go straight into battle. The portal's run row shows "🗡️ Duel: name" or "👥 3v1 Empowered". Resuming a duel run with the duelist knocked out asks to rest first.
- The Boss Fight still asks right before its single fight.
Verification:
- `test_battle_format_browser.cjs` now checks the saved run format, floor 2 with no prompt and the same duelist, and Resume from the portal. Node restore/completeFloor round-trip checked. Node tests, `simulate.js 1 20`, portal and paper-arcade tests pass.

Latest request (2026-12-08, battle formats): In Tales, Dungeons and the Boss Fight, offer a 1v1 with one character or a 3v1 vs an empowered opponent.
Implementation:
- `D.BATTLE_FORMATS` (data.js): duel (1 fighter; foe HP/ATK/DEF ×0.4/0.75/0.85 on floors, ×0.3/0.6/0.8 for bosses) and team (3 fighters; foe ×1.4/1.12/1.1). Pure `E.applyFormat(u, mods)` scales the built enemy.
- game.js: `preBattle` shows two paper cards (`formatChoice`) for `FORMAT_FIGHTS` (`universeTower`, `traitBoss`), with duelist chips. The choice sets `spec.format` / `spec.fighter`; `buildEncounter` applies it via `formatFoe`; `startBattle` uses `battlers(spec)`. Entering a tower and "Next floor" now open `preBattle` (the cancel button reads Pause run). In a Duel only the duelist gets full XP; the rest get the bench half share.
- Rewards are unchanged for both formats.
Verification:
- Scratch tower sim (gearless fighters, 6 universes): Tale floor 8 at Lv 20: old 3v1 73%, Duel 48–60%, 3v1 Empowered 47–55%; Lv 60: 95% / 67–70% / 68–77%. Boss at party Lv 12: old 50%, Duel 31%, Empowered 30%. Real fighters with gear and growth do better.
- New `tools/test_battle_format_browser.cjs` (iPhone 13 and SE): Tale Duel puts only the chosen fighter in vs a weaker foe, winning brings the choice back on Floor 2 with the duelist remembered, 3v1 sends the team vs a stronger foe, Boss Fight Duel works, 0 errors. Node tests, `simulate.js 1 20`, portal and paper-arcade browser tests pass.
Notes for next change: tune formats only in `BATTLE_FORMATS`; region stages, Abyss and Rifts don't use formats.

Latest request (2026-12-08, portal picker): Entering the Universe Portal automatically opened the universe dropdown; it should need a tap first.
Implementation:
- `universePortal` (game.js) focused the `<select>` on open (and after ending a tower run); on iOS that opens the native picker. It now focuses the dialog title (`tabindex="-1"`, no focus ring), so keyboard users still land in the dialog.
Verification:
- New `tools/test_portal_focus_browser.cjs` (iPhone 13): focus is on the title after opening, a tap focuses the picker, changing universe works, 0 errors. It fails on the old code. Node tests and `test_arcade_style_browser.cjs` pass.
Notes for next change: don't focus a `<select>` when any modal opens.

Latest request (2026-12-07, worn arm display): The equipped arm should change the displayed attack if it updates it, show that the move is an arm, and adjust the animation.
Implementation:
- In battle, a Move Arm worn as gear already replaced its slot's move (`applyGear`), but the Party card and Training Room still showed the fighter's own move. New pure `E.loadoutMove(ch, slot, armMove)` returns the move a slot really uses.
- `moveRow` (game.js) shows the worn arm in its slot with a pink 🦾 ARM pill and ring, the same AP the battle unit gets, and a tooltip naming the move it replaces. Party and Moves › Equipped both use it.
- Training Room previews the arm (label "🦾 Basic Arm · name", pink tag) with a larger element cast charge-up before the arm's own element effects.
- Engine attack anims carry `arm: true` for the worn arm. render.js and battle3d.js prefix the callout with 🦾; battle3d adds the same element charge-up.
Verification:
- `test_training_room_browser.cjs` gains a worn-arm case: one ARM row, battle unit uses the arm with the same AP as the card, light cast + hit cues, arm label. Node tests, `simulate.js 1 20`, `test_move_arms_browser.cjs` and `test_arcade_style_browser.cjs` pass. A Node check confirms the battle anim has `arm: true`, element LIGHT.
Notes for next change: use `E.loadoutMove` (not `equippedMove`) anywhere a fighter's slots are displayed; `equippedMove` is only the fighter's own pick under the arm.

Latest request (2026-12-07, Training Room loadout): Also cycle the fighter’s equipped attacks and enhancer.
Implementation:
- Party previews the currently equipped Basic, Special, Ultimate, and Enhancer, skipping locked or empty slots. Preview cues reuse weapon poses and existing battle effect sheets, with a training dummy for offensive moves.
- The named previews return to the original sprite loop; reduced motion remains idle. No combat or save changes.
Verification:
- Playwright verifies four distinct effects, including the Mage’s Mana Surge effect, the changed Basic after a loadout swap, and locked-slot filtering. The generic cycle and compact-phone fallback are also covered.
Notes for next change: The room only plays visual cues. It does not construct a battle or spend resources.

Latest request (2026-12-07, Training Room animations): Cycle through the selected fighter’s animations while their Party menu detail is open.
Implementation:
- The room plays the sprite’s authored LPC or atlas clips in order and returns to idle. One-shots run through their last frame before the next clip.
- Reduced motion holds the idle pose. The room retains its small-screen fallback and stops rendering on exit; combat and saves are unchanged.
Verification:
- Verified in headless Chromium with iPhone 13 and iPhone SE layouts, including atlas frames, teardown, and reduced motion. The paper-arcade browser check passed.
Notes for next change: The preview uses the loaded sprite’s actual clips; sprites without animated frames stay static. The room still needs the existing minimum height under the fighter card.

Latest request (2026-12-07, Party list + bench swap): The Party list kept gaining and losing pages; it should only show the three active fighters. Any bench fighter can be added from a popup that asks which active fighter to replace, then swaps them.
Implementation:
- `partyList` (game.js) renders only `partyChars()` (no `paged`), plus a 🪑 Bench button with a count, moved into the thumb bar. `fitCharView` now also zooms `.party-list` so three cards fit short phones.
- `benchModal()` lists bench fighters (⇄ Swap in / ＋ Add, View). `addToParty(id)` adds when there's room, otherwise opens a "⇄ Swap in X" modal; picking an active fighter sets `S.party[i] = id` (same slot).
- The fighter page's Add button uses `addToParty` instead of a "party full" toast.
- CSS: bench button badge, bench grid actions, and roster-grid focus/hover keep paper cards (pink focus ring).
Verification:
- Playwright on iPhone 13 (zoom 0.8) and iPhone SE (zoom 0.6) with 6 fighters: list shows the 3 active, no pager, no scroll; Bench swap and detail-page Add swap both keep the slot; 0 page errors.
- Node tests, `simulate.js 1 20` and `test_arcade_style_browser.cjs` pass (PR #72).
Notes for next change: the Party list is no longer a `[data-fit]` paged list; it relies on `fitCharView` zoom, so very tall cards just get smaller.

Latest request (2026-12-07, Party tab + training room): The Party tab should open on the Bag › Party-style card list with the three active teammates first. Selecting one opens the fighter page, and the space under its card holds a viewport with the sprite in a rotating white wireframe "training room".
Implementation:
- `partyList` (game.js): every fighter as a `partyCard(c, true)`, active first, then bench (Active/Bench tag, dimmed bench). It's a paged `[data-fit]` list with compact list-card CSS.
- Tapping a card sets `UI.partyView = 'detail'`. ◀ in the actions row returns to the list, and the dock's Party tab resets it to the list.
- `js/training_room.js` (new, three.js, presentation only):
  - a white box room;
  - floor-tile creases in violet and cyan;
  - cyan room edges, pink-edged pillars, cyan-edged blocks, and floating violet/pink wireframe shapes;
  - an element-coloured pad ring and a rising scan ring;
  - the fighter as a billboard drawn each ~80ms with `AVRender.drawSprite` (new export of render.js `sprite`), with left/right flipped by orbit side.
- `mountTrainingRoom` measures the space under the card after layout and mounts the room only if it's at least `D.UI_LAYOUT.trainRoomMin` (88px). Teardown goes through `setView`.
- Fix in `fitPagedList`: free space now comes from the children's boxes. `scrollHeight` can't go below the page height, so short lists never grew. Arms and other paged lists now use all the space.
Verification:
- Playwright on iPhone 13, iPhone SE and Pixel 7:
  - list: 3 / 2 / 4 cards, active first, no scroll;
  - room: 95px strip / none / 243px;
  - back returns to the list and tears down the room.
- Node tests and `simulate.js 1 20` pass. `test_arcade_style_browser.cjs` and `test_move_arms_browser.cjs` pass.
- `test_attack_fx`, `test_cutscenes` and `test_level_result` browser tests fail identically on main (pre-existing).
Notes for next change:
- The room's size depends on the card's height. Bigger character cards leave less room, and below 88px it isn't shown.
- WebGL contexts are limited per page. The room disposes its renderer on every hub redraw, so keep it behind `setView`.

Latest request (2026-12-07, arms + deploy tooling): Show arm AP as an icon and add Moves / Protections filter buttons on Gear › Arms. Remove Essence learning: arms become learned after enough uses. Create a merge-and-deploy skill (/gamedeploy). Share memory and instructions with Codex and Cursor/Grok.
Implementation:
- Arms UI (`js/game.js`, `css/style.css`):
  - `UI.armKind` ('moves' | 'protections') and `armKindIds()` drive the list, the sort/filter modal and multi-dismantle.
  - `.arm-kind-btn` skewed pills sit next to the title.
  - `.arm-ap` badges: a starburst for AP, `.guard` with a shield for Power.
- Learn by use:
  - Engine `act()` counts `arm.armUses` for the worn arm. At `MOVE_ARMS.learnUses[slot]` it sets `arm.learned`, logs it, and pushes an `armLearned` event; renderers label it LEARNED!.
  - The game's `settleLearnedArms()` (in `endBattle` and `migrate`) moves the arm into the wearer's moves and equips it in its slot.
  - ReArm resets `armUses` and `learned`.
  - The Learn button, its handler and the Essence "learn" wording are gone.
- Tooling: `.claude/skills/gamedeploy` (SKILL.md, `preflight.sh`, `verify_live.sh`), `docs/DEPLOY_LOG.md`, `docs/AI_MEMORY.md`, `AGENTS.md`, `.cursor/rules/animevs.mdc`, `.cursor/commands/gamedeploy.md`, `.github/copilot-instructions.md`.
Verification:
- `simulate.js 1 20` and all `tools/test_*.js` pass.
- `test_move_arms_browser.cjs` passes after updating it for learn-by-use (it was already failing on main).
- `test_arcade_style_browser.cjs` passes.
- A Playwright Arms check on iPhone 13 and SE: no scroll, badges shown.
- The preflight blocks a deliberately un-bumped cache tag.
Notes for next change:
- The Arms list sizes itself from `[data-fit]` (`fitPagedList`). Row padding or badge height changes the rows per page, so recheck SE (3 rows today, with spare space).
- A new `B.events` kind with `amount: 0` needs a label in both `render.js` and `battle3d.js`.
- Learned arms are equipped in their own slot, so a mastered learned move offers only the other slots (see `test_move_arms_browser.cjs`).

Latest request (2026-12-04, journey region art): Fix and improve the quality of the new regions with intention (Shinobi Lands, Wall Maria & Marley, Digital World, Crystalfront, Verdant Reach); fix the overworld 3D view where a tree fills the camera at Willowmere's gate; let 2D night lamps light the ground.
Implementation:
- Ground: `tools/build_region_tiles.py` (new) rebuilds the region sheets the pixelcore way: a height field and material per 16×16 cell, one key light from the upper left computed from the normals, snapped to 5-step ramps, lone px folded into clusters, periodic so cells tile. Same cell layout, so the region builders keep their indices. New `reach` and `rift` sheets re-make Kenney Tiny Town's flat grass (also inside the road edges) and plazas for Verdant Reach and Crystalfront. `-glow` sheets mark emissive px; `explore.js` draws them additively (stronger at night) and `world3d.js` uses them as the ground's emissive map.
- Buildings: new region-only themes in `AVWorld.THEMES` carry `form` (wall surface, roof shape, extras). `drawStyledBuilding` (2D) and `addStyledBuilding` (3D) build them: Konoha eaves, Amegakure concrete towers, Suna adobe domes, Maria brick, Marley works, Digital glass hubs, Crystalfront crystal lodges, Verdant Reach cottages and clinics. Original-town themes are unchanged.
- Props: `js/region_props.js` (new) draws 23 lit props and places them with `dress` (anchors) and `scatter` (beside buildings, off walkways, spaced; non-blocking).
- 3D cutaway: billboard trees and large non-interactive landmarks between the camera and the party shrink away (`cutSceneryTrees`), which fixes the Willowmere gate view.
- 2D lamps add a foreshortened ground pool in dark maps.
Verification:
- Before/after screenshots of all five regions (2D and centered 3D), the overworld at Willowmere's gate and Neon Harbor at night (headless Chromium, 1280×720).
- `simulate.js 1 20`, `test_fainted_followers_browser.cjs` and `test_arcade_style_browser.cjs` pass. `test_lpc_browser.cjs` times out at the same step with and without this change (pre-existing).

Latest request (2026-12-03, Resolve ATK): ATK gained on Resolve should scale with missing health.
Implementation:
- The Resolve ATK gain is ATK × (`atkBase` 0.10 + `atkMissing` 0.50 × share of max HP missing), measured before Resolve heals (`D.RESOLVE_RULES`; this replaces the flat 30%).
- That gives +10% at full HP, about +35% at half and +55% at 10% HP.
- The Vs Guide Focus tab and the README show the range.
Verification:
- `test_element_rules.js` "resolve scaling" checks the gain at full HP (+10%) and half HP (+35%), and that 10% HP gains more than half.
- `test_ai.js`, `test_class_timing.js` and `simulate.js 1 20` pass; regions win 85–100%.
- The guide harness and `test_arcade_style_browser.cjs` pass.

Latest request (2026-12-03, rules + guide batch): Shock discharges on non-Electric moves; Death gains AP from damage reaped; Burn keeps ticking each turn until a tick would be 5 or less; Life gives your HP to an ally; Drain takes an ally's stamina (can force a Focus); One Punch Man scales with tier and HP; add the missing Pokémon (Charmander etc.); remove the Crown Rift universes (but keep them as an Abyss Easter egg); Vs Guide gets Draconic, a Focus/Blitz/Resolve page, a Fear link and a "Blitz compatible" badge; fortitude uses max HP.
Implementation:
- Engine (`js/engine.js`): (the discharging non-Electric move still gets the full Shock AP bonus on that hit — covered by `test_element_rules.js`)
  - Shock powers the move it rides on, then a non-Electric move sets it to 0 (logged).
  - Death no longer adds ATK. It adds `reap` (10% of damage, 15% for Mages) to Death-move AP, capped at 60 × level + 100.
  - Burn ends only once the next tick would be <= 5 (was < 15).
  - Life heals an ally by AP + 9% of your HP and you lose what they gain, keeping at least 1 HP.
  - Drain takes up to AP stamina from an ally; one left under 10 ST Focuses on their next turn.
  - AI: Life targets a clearly hurt ally from a healthier fighter. Drain pushes a hurt ally into Focus or reaches your own Ultimate.
  - Fortitude is 10% of max HP (was current HP), and Resolve heals 25–34% of max HP. Focus and Resolve numbers now live in `D.FOCUS_RULES` / `D.RESOLVE_RULES`.
- Data (`js/data.js`):
  - New tables `DEATH_REAP`, `BURN_END`, `FOCUS_RULES`, `RESOLVE_RULES`, `CARD_UNLOCKS` + `cardAvailable` and `HIDDEN_UNIVERSES`.
  - Element and enhancer descriptions updated.
- One Punch Man: Heroes gain 6 × tier × level scale AP on Focus. Monstrosities gain tier × 0.5% of current HP. The foe-Focus HP gain scales with max HP and tier.
- Pokémon: 55 cards the database export flags unavailable become playable and recruitable, including Charmander, Squirtle, Bulbasaur, Pikachu and the legendaries. All 55 already had PMD sprites. Trainers and teams keep the flag.
- Crown Rift universes (Slayers, Madness, Awakening):
  - Hidden from premades, recruits, region foes (Madness removed from region 6), trials, rift bosses (24 left), the trait list, the tooltips and the title-screen count.
  - `vs_data.js` is untouched, so their fighters and gear still appear on Abyss floors 69–76.
- Vs Guide:
  - New Focus tab with formulas and worked numbers taken from the data tables.
  - The Element tab lists Draconic.
  - "Fear" links to the Fear enhancer, and the Overlord text names Fear and Fear Aura.
  - Traits with `blitzKeepsFocus` get a "💢 Blitz compatible" badge, replacing Naruto's sentence.
Verification:
- New `tools/test_element_rules.js` covers:
  - Shock builds, keeps on Electric and drops to 0 after a Fire move.
  - Reap grows Death damage, stays under its cap and leaves ATK alone.
  - Burn ticks 40/20/10 and then stops.
  - Life moves HP to an ally.
  - Drain sends an ally into Focus.
- `test_ai.js`: the three old Drain cases were replaced with ally cases, and a Life case was added. All pass.
- `test_move_trees.js`: the Drain-to-Focus scenario now uses an ally. It passes, and so do the other Node tests.
- `simulate.js 1 20` runs; every region still wins 85–100%.
- Browser:
  - The guide harness found the Draconic card, the Focus tab, no Crown Rift traits, the Blitz-compatible badge, the Fear link and no Naruto sentence.
  - The arcade style test, fainted followers and the battle playthrough pass.
  - `test_cutscenes`, `test_move_tree_browser` and `test_mobile_text_overlay` fail the same way on the unchanged baseline.

Latest request (2026-12-03, sharper 2D sprites): Slightly improve the quality of the 2D overworld sprites.
Implementation:
- `explore.js` capped the canvas at 2x DPR. iPhones are 3x, so the browser stretched every frame by 1.5x with nearest-neighbour, and art pixels came out 4 or 5 device pixels wide (soft, uneven sprites).
- The cap is now 3x, so the backing store matches physical pixels and art pixels are a whole 4 device pixels. On a 390px-wide iPhone the view shows about 293 art pixels across (was 260), roughly 11% more map.
- The 2D tilt-shift now follows the Graphics preset's `dof`, like the 3D post shader. On Sharp (0.35) the blur is 0.95px (was a fixed 1.6px) over narrower top/bottom bands. Retro keeps the old strength.
Verification:
- A headless 2D-map harness at 390x844 with deviceScaleFactor 3 reports the canvas going from 780x1688 (scale 3) to 1170x2532 (scale 4).
- Measured on screenshots, horizontal pixel-run widths went from an even mix of 4 and 5 px to 4 px.
- Sharp, Balanced and Retro all render with no page errors.
- `test_fainted_followers_browser.cjs` passes.

Latest request (2026-12-03, element label, clipped names, enemy cards default): Show the element next to the AP ("195 WATER"), fix the hard cut through the move button text, and hide enemy cards by default.
Implementation:
- `apNum(n, label)` adds the element key after the AP number on Basic/Special/Ultimate cards, in Bebas, tinted toward the element and mixed with ink so pale elements stay readable (lighter on black Sneak cards). The enhancer card already names its type in the slot line.
- The move name clipped descenders (the "g" in "Charged" read as "q" on iPhone) because its box is `overflow:hidden` with `line-height:1.2`. The name now has 3px of bottom padding cancelled by a -3px margin, so card height is unchanged.
- The enemy-cards setting is now `showFoeCards`, default false. The key is new so players whose saves stored `foeCards: true` from the previous build also start with enemy cards hidden. Foes are targeted by tapping their sprites in the scene.
Verification:
- `node --check js/game.js` passes.
- Zoomed screenshots at 390x844 and 375x667, with names renamed to "Fourth Form: Striking Gyre" and "Charged Overhead Strike", show full descenders and "157 POISON" / "354 SWORD".
- A new battle has no foe plates; the menu toggle shows them.
- With plates hidden, choosing Basic and tapping a foe sprite in the 3D scene attacks (pending cleared, log grew).
- The playthrough, run with plates shown, passes. So does `test_arcade_style_browser.cjs`.

Latest request (2026-12-03, move cards and enemy cards): Blitz shows its cost instead of "Any"; Sneak Attacks turn the whole move button black with a "SNEAK" tag on the left; AP is a big number with a custom icon instead of the word "AP"; remove the multiplier chips from move buttons; add a setting to hide enemy cards.
Implementation:
- Move cards: a 7px element-coloured tag on the left edge (mint stripes for the enhancer), the ST cost pill top right, and the AP as a 21px Bebas number beside an element-filled starburst SVG. Matchup and multiplier chips are gone; the matchup text stays in the card's title and aria-label.
- A free Sneak Attack (`cost 0` and `u.sneak > 0`) gets the `sneak` class: black card, white name, yellow AP, and the tag widens to 17px with a vertical "SNEAK".
- The Blitz flank shows a cost pill with the fighter's current ST (Blitz spends all of it), matching Block's pill.
- New setting `foeCards` (default true): Settings → Enemy cards and a menu button in battle. When off, `.battle.foes-off` hides `.ah-foes`, and the camera insets shrink with the header.
Verification:
- `node --check js/game.js` passes.
- Screenshots at 390x844, 375x667 and 844x390 show black Sneak cards, the tag, the AP burst and the Blitz pill. Card text fits the 60px and 57px card heights.
- A harness toggled Enemy cards from the battle menu: `.ah-foes` is hidden, `.battle` has `foes-off`, and there are no page errors in portrait or landscape.
- The playthrough passes (punch cards, menu, Cancel, a full battle to results, Auto, Flee), and so does `test_arcade_style_browser.cjs`.

Latest request (2026-12-03, punch cards): Tuck the party cards behind the HUD so only their names show, like punch cards. They pop up and sway during that fighter's turn; tapping the name raises the card for 2 seconds, and tapping again opens the inspection as before.
Implementation:
- The party rail is now only as tall as a name tab (30px). Cards hang below it behind the stage, which is drawn above the rail.
- A card rises (`.up`) on its fighter's turn, as an ally target, while scanned, or for 2 s after a tab tap (`BT.peek`). The acting card sways (`ah-wade`).
- Each tab has a thin HP line, so party health stays visible while the cards are tucked.
- Taps: tapping a tucked tab raises the card; tapping a raised card scans it. With a mouse, hovering raises the card, so one click scans.
- `inspectBattleUnit` updates the raise and scan classes directly, so closing the scan lowers the card.
- On landscape phones the rail sits on the arena column's bottom edge, so cards hang off-screen and rise into the arena.
- `battleInsets` now measures the rail and stage separately.
Verification:
- At 390x844 the open arena runs from 138px to 543px (was 138px to 465px).
- The playthrough passes with no page errors:
  - a tab tap raises the card without scanning; a tap on the raised card scans it; Close ends the scan
  - the card tucks again after 2 s, and the active card stays raised
  - plus the earlier menu, log, Cancel, Auto, Flee and full-battle checks
- `test_arcade_style_browser.cjs` passes.
- Screenshots at 390x844 (3v3, peek, 5 party), 375x667, 844x390 and 1920x1080.

Latest request (2026-12-03, follow-up): The arena shrank too much. Drop the turn-order strip and the deck header (name, ST, vs target), make the log a HUD toggle, put Blitz on the left flank, put Resolve and Summon in a row under Ultimate/Enhancer, and let the FAB portrait open the screen the left flank used to (the fighter scan).
Implementation:
- Removed the "Up next" strip, the log ticker and the deck header.
- The header gains 📜 (log toggle: a paper panel over the arena) and ☰ (menu: Auto, Speed, Sound, Guide, Flee/Retreat, Close).
- The target prompt ("Tap a glowing foe · Cancel") floats over the arena instead of taking deck space.
- Deck: four move cards plus a Resolve / Summon row; deck height 178px (was 201px plus a 22px header).
- Dock:
  - left flank is Blitz
  - centre FAB shows the acting fighter with a class badge and stamina ring, and taps open their scan
  - right flank is Block with "Next: X"
- Battle toasts move to the top of the arena in the paper style, so they no longer cover the dock.
Verification:
- At 390x844 the open arena runs from 138px to 465px (was 177px to about 410px).
- The Playwright playthrough passes with no page errors:
  - menu button, speed cycling and the chip, Escape and Close
  - log toggle on and off
  - FAB scan, Blitz flank present, Resolve inside the move grid
  - target and Cancel via the floating prompt, Auto chip, Flee
  - a 9-turn battle won by tapping, through to the results modal
- `test_arcade_style_browser.cjs` passes. `node --check` passes.
- Screenshots at 390x844 (3v3, 5v3, targeting, log, menu), 375x667 and 844x390.

Latest request (2026-12-03): Give the battle screen the same intentional, game-like layout as the Siegelings TCG battle table and hub FAB dock, in the colourful paper-arcade style of the title and help pages, and make it hold up as the party grows past 3.
Implementation:
- New `css/battle-hud.css`, scoped to `.battle.full.ahud` so the older battle rules in `style.css` no longer apply to the new HUD:
  - top: title and round chips, an "Up next" speed-order strip from `B.queue`, and foe plates
  - bottom: a log ticker, the party rail, and a pink stage holding the move deck and the dock
- Fighter plates (`unitHtml`):
  - paper cards with an element stripe, class badge, level, element, HP/ST bars and status icons (the shared `AVStatus.list` plus Sneak and damage-check counters)
  - 4–6 fighters a side become stacked tokens on one row on phones, so a bigger party never wraps or crushes; desktop keeps full plates
- Move deck (`actionsHtml`): four slot cards with the cost on the label row, AP plus matchup chips on the bottom row, and Blitz/Resolve/Summon pills. Targeting turns the deck header into "Tap a glowing foe · Cancel". Off-turn, the deck keeps its height and shows who is acting, so the camera does not jump.
- Dock (`dockHtml`), modelled on the Siegelings shield FAB:
  - left flank: fighter class, subclass and trait; tapping it scans them
  - centre button: whoever is acting, ringed by their stamina; opens the battle menu (Auto, Speed, Sound, Guide, full log)
  - right flank: Block plus "Next: X"
  - while the menu is open the flanks swap to Flee/Retreat and Close, as on the Battle Table
- `battleInsets` now measures `.ah-top` / `.ah-bottom`. Landscape phones get a right-hand HUD column; desktop centres the console.
- No engine changes.
Verification:
- `node --check js/game.js` passes. `node tools/simulate.js 1 20` runs. `tools/test_arcade_style_browser.cjs` passes.
- A Playwright playthrough at 390x844 checks, all with no page errors:
  - FAB menu open/close, flank swap, speed cycling and the chip, log, Escape, the ticker opening the log
  - scan flank, target and Cancel, Auto chip on/off, Flee
  - a 9-turn battle won by tapping cards and glowing foes, through to the results modal
- Screenshots at 390x844 (1v1, 3v3, 5v3), 375x667 (3v3, 6v6), 844x390 landscape and 1920x1080 (4v4, 6v5).
- `test_lpc_browser.cjs` (times out) and `test_attack_fx_browser.cjs` (`__attackFxTest` missing) fail the same way on the unchanged code, so they are pre-existing.

Latest request (2026-11-29): Be intentional with colour choice, weapon choice and movement variation for the specialities, and the same for the subclasses.
Implementation:
- New `tools/lpc_designs.js` hand-authors every subclass (30) and speciality (90) design. Each one has:
  - a weapon (plus shield and material)
  - an attack motion
  - a battle movement style
  - an outfit colour
  - an aura (crown / flares / crescent / none)
  - extras (wings, quiver, mask, bandana)
  - an optional weapon tint
  The choices follow the name and element. Examples: Bulwark charges behind a tower shield; Gunslinger fires a crossbow with recoil; Dragon Caller wears crimson robes with dragon wings; Scarlet Sword has a red-tinted blade.
- New `tools/lpc_weapons.js` expands the weapon shorthand into LPC layers.
- `lpc_subclasses.js` and `lpc_specialities.js` now take their weapon, motion, movement and colours from the designs. Previously the weapon came from a generic map, and colours from element position.
- `build_lpc.js` changes:
  - a `move` clip (walk loop) on every sheet
  - an explicit cast clip per weapon
  - the movement style recorded on each sheet
  - backslash/halfslash art falls back to the slash frames for layers that lack it (capes, sashes, armour)
- `battle3d.js` adds 8 movement styles (`moveOffset` + `SWING_WINDOW`):
  - melee lunge/charge/leap/blink, which walk in on the move clip and swing at contact; blink fades out and back in
  - ranged/cast hover/channel/recoil/step
  Atlas sprites and base classes keep the old motion.
- 142 sheets in total, now 3.9 MB (was 2.4 MB): the extra walk clip and more varied weapons.
Verification:
- `build_lpc.js --plan` is clean.
- A contact sheet of all 30 subclasses with their three specialities (`output/lpc-designs-sheet.png`) shows distinct weapons, outfit colours, wings and auras per line.
- New `tools/test_lpc_moves_browser.cjs` drives one attacker per style in the 3D battle and checks each style's signature:
  - leap rises 1.6 vs 0.5 for lunge
  - charge stays under 0.2
  - blink drops to 13% opacity
  - recoil ends 0.45 behind its start
  - channel stays rooted
  - step moves in
  - melee styles play the move clip then the attack clip
- The LPC, speciality, cutscene, level-result, move-tree, arms-shop and attack-fx browser tests pass, along with all Node tests and `simulate.js`.

Latest request (2026-11-29): Speciality (Lv 4 Ultimate choice) sprites: colour and aura variants, using the ideas from the other build (crown / rising side flares / low crescent auras in Ultimate colours, deliberate touches like red blades for Scarlet Sword and Crimson Blade, and dragons for Dragon Caller).
Implementation:
- `tools/lpc_specialities.js` generates 90 LPC loadouts from `MOVE_TREES` and the element colours in `js/data.js`. Each one is its subclass look with:
  - the cape and sash in the Ultimate's colour
  - an elemental tint on the weapon, or a red blade for scarlet/crimson/blood/hemo names
  - wings by element: red bat (dragon) wings for Draconic, white feathered for Light, black bat for Dark/Death
  - an aura by position in the subclass's list: crown, side flares or crescent
- `build_lpc.js` supports per-layer weapon tint (lightness kept), optional extras, and pixel auras baked behind the character with a 3-frame flicker. 142 sheets in total (2.4 MB).
- `js/lpc_sprites.js` adds `specialityKey(sc_<id>, element)`, and `spriteForChar` uses it when a fighter has a speciality. Saves keep `sc_<id>` + `speciality`, so the look is derived and survives reloads.
- The Lv 2/Lv 4 picker options now show the look each choice gives, and the 3D preview uses the speciality look.
- I fixed the picker options being unreadable inside the results modal (`.modal .btn` turned them white under white labels).
- `battle3d.setUnitSprite` now resets the cached frame, scale and pivot when switching sprites.
Verification:
- `build_lpc.js --plan` is clean for 142 loadouts, and I inspected idle/attack strips of several subclasses' three specialities (wings, red blades, auras).
- New `tools/test_speciality_browser.cjs` (390×844 touch) passes:
  - the Mindbinder Lv 4 picker shows three different speciality sheets
  - choosing Dragon Caller gives `lpc:SPEC_mindbinder_DRACONIC_draconic`
  - the save keeps `sc_mindbinder` + DRACONIC
- The LPC, cutscene, level-result, move-tree and arms-shop browser tests pass, along with the Node tests and `simulate.js`.

Latest request (2026-11-29): Do the subclasses in LPC too.
Implementation:
- `tools/lpc_subclasses.js` derives LPC loadouts for all 30 Lv 2 subclasses from `tools/subclass_sprites.js`:
  - body by build
  - hair style, and its colour matched to the nearest LPC ramp
  - headgear: headband, hood, wizard, helm/viking, cap, bicorne, glasses, mask
  - armour by class
  - spec colours for body, trim, legs, boots and cape
  - the weapon mapped to the closest CC0/OGA-BY/CC-BY art, with its attack motion. Axes, scythes, guns and polearms only exist as BY-SA/GPL, so they become a mace, longsword, crossbow or staff.
  - Monstrosity subclasses get troll, skeleton and lizard heads.
- `build_lpc.js` now matches spec hex colours to the nearest named LPC variant or palette ramp.
- `js/lpc_sprites.js` resolves `sc_<id>` to its `SUB_<id>` sheet, so subclassed fighters keep LPC art and the 16 px `sc_*` atlas frames stay as the fallback.
- Totals: 52 sheets (792 KB), 500 source PNGs, 35 credited artists. CREDITS/AUTHORS/ATTRIBUTION are regenerated.
Verification:
- `build_lpc.js --plan` is clean for all 52 loadouts. I inspected attack strips of all 30 subclasses.
- `test_lpc_browser.cjs` now also checks that a level-12 (subclassed) fighter's `sc_*` key resolves to LPC, and passes.
- A run with a level-12 party in the 3D battle showed Sword Saint/Pyromancer/Juggernaut in LPC, with the Sword Saint playing its katana attack clip.
- The other browser and Node tests pass.

Latest request (2026-11-29): Quick redesign of the 10 main classes using LPC (Universal LPC Spritesheet Character Generator) with improved animations and different weapon handling.
Implementation:
- `tools/build_lpc.js` composes LPC layers from a sparse checkout of the generator. It reads the generator's own `sheet_definitions`, z-order, palette recolours and oversize custom-animation tables.
- Every source PNG must have a credit offering CC0/OGA-BY/CC-BY, or the build fails. The CC-BY-SA/GPL-only muscular body and polearms are excluded.
- `tools/lpc_classes.js` defines 10 class loadouts with 22 weapon sets. Each weapon's attack is its own supported motion:
  - oversize mace/longsword/rapier swings, katana 128 px slash, club/boomerang reverse swing
  - bow and slingshot shoot, crossbow aim
  - staff thrust for casters, wand and dagger slashes
- Outputs: 22 sheets (349 KB) in `assets/lpc/`, `js/lpc_data.js`, `CREDITS.csv` (292 files) and `AUTHORS.txt` (27 artists, also in `assets/ATTRIBUTION.md`).
- `js/lpc_sprites.js` resolves `lpc:<CLASS>_<weapon>` keys, and `cls_<CLASS>` keys to the class default, so saves upgrade with no migration.
- `battle3d.js` plays attack/cast/ko clips over each motion's duration, faces left/right natively and pivots on the feet.
- `render.js` (2D view, portraits, icon CSS) and the cutscenes use the LPC art. The builder's Sprite step lists the weapon sets, and its group filter is fixed (it compared 2-letter slices against 3-letter prefixes).
- PixelForge's PNG decoder now reads 1/2/4/16-bit and colour-keyed (tRNS) images, which LPC uses.
Verification:
- `build_lpc.js --plan` reports no licence, variant or missing-art problems, and I inspected frame-by-frame QA strips of every class.
- New `tools/test_lpc_browser.cjs` passes: a party of Swordsman/Mage/Tank renders as LPC in the 3D battle, the attacker plays its weapon clip and returns to idle, icon CSS points at `assets/lpc`, and there are no page errors.
- The cutscene, level-result and move-tree browser tests, the Node tests, `simulate.js` and the PixelForge tests (new low-bit-depth decode test) all pass.
- A builder screenshot shows "Fighter · Mace & round shield" in the 3D preview.

Latest request (2026-11-26): Add the anime cutscenes to ANIME VS+, and update all move animations to the PixelForge versions (they did not show in the character builder).
Implementation:
- Every remaining pixelfx reference is now a PixelForge sheet, via 27 new specs in `tools/pfx_specs.js` (138 sheets total):
  - battle events: crit, block, barrier, shield, parry, heal, buff, debuff, focus, resolve, blitz, summon, KO
  - status loops: burn, poison, frozen, stunned, rest, pinned, feared, enraged, blitzed
  - after-effects: confused, slowed, bleeding
  - GUN muzzle flashes
- Character builder: the Element step now cycles Basic → Special → Ultimate with each move's name. The Universe step plays the universe's own trait animation, and so does the premade preview.
- Cutscenes:
  - `js/cutscene_data.js` holds pure spec builders: Ultimate cut-in (fighter sprite, move name wrapped to fit, element ramp, impact frame, slash, flash), Summon, Boss intro (silhouette → reveal, name and title) and Victory (party sprites).
  - `js/cutscene.js` renders a spec with `pixelforge/core.js` and plays it as a full-screen overlay. Tap, click or any key skips.
  - `game.js` plays the Ultimate/Summon cut-in before the action resolves (player, AI and summon follow-ups), holds the battle start for boss intros, and shows victory before the results.
  - Settings → Cutscenes offers Every Ultimate, First per fighter or Off. Battle pace speeds them up.
- `pages.yml` and the README deploy list now include `pixelforge/`.
Verification:
- `node tools/build_pfx.js` coverage passes, and I inspected frame strips of the new sheets.
- New `tools/test_cutscenes_browser.cjs` (Playwright, 390×844 touch) passes:
  - the boss intro holds the battle and is released on skip
  - the Ultimate cut-in plays before the attack resolves
  - victory shows before results
  - Off plays nothing
- The existing `test_level_result_browser`, `test_move_tree_browser`, `test_draconic`, `test_move_trees` and `test_class_timing` tests and `simulate.js` pass.
- A Playwright run of the builder shows Element captions cycling Basic · Ember Jab → Special · Blazing Arc → Ultimate · Phoenix Cataclysm and the Universe step showing the trait, with no errors.

Latest request (2026-11-26): Design the protections to complement each other when several are active, and make the shield wrap around more.
Implementation: `js/defense_fx.js` now lays the auras out as nested layers with a shared pulse clock.
- Barrier: the inner shell (mesh sphere over a bubble, radius 0.62 of the sprite height).
- Shield: rebuilt as the badge outline wrapped onto a cylinder around the fighter, about 130° of the enemy-facing side, with a slight outward bulge. It uses a ring-subdivided face, and a grid of horizontal/vertical mesh lines clipped to the outline echoes the barrier's lattice. It sits at radius 0.74 just outside a barrier, or 0.5 without one. The face is faint so the fighter stays readable through it.
- Parry: blades orbit outside everything (0.58 → 0.70 with a shield → 0.84–0.92 with a barrier) and flatten into a planetary ring around a bubble.
- Siphon: the ground sigil widens to stay the outermost ring. With a barrier, its motes stop at the bubble surface and the bubble's lower half washes rose.
- Radii ease toward their targets each frame, so layers slide in or out when one appears or breaks.
- The 2D fallback (`drawDefense`) applies the same nesting: the shield is offset outside the barrier, the parry ring widens and flattens, the siphon motes end at the shell, and the shell gets a rose tint.
Verification: Playwright screenshots of a live Battle3D scene covering barrier+shield, shield+parry, siphon+barrier, parry+barrier and all four, plus the 2D BattleScene. They show the nested layers without the shield face hiding the fighter, and no console errors. `node --check` passes on `defense_fx.js` and `render.js`.

Latest request (2026-11-26): Bring back the mesh circle for barrier and a mesh shield for shield.
Implementation: In `js/defense_fx.js`, the barrier is again the original wireframe icosahedron mesh sphere (0.5 opacity, slow spin and pulse). It now sits over the see-through fresnel bubble shell, which still brightens with charges and flashes on a blocked hit. The shield is again the original 3D mesh badge: a convex face from `SHIELD_PROFILE` plus a rim line, held at chest height in front of the fighter and turned to the enemy team. The heater-cut chain-link wall shader is gone. Both auras keep the near-camera fade. The 2D fallback (`render.js` `drawDefense`) again draws the original barrier shell/belt mesh and the shield badge. Parry blades and siphon motes are unchanged.
Verification: Playwright screenshots of the live Battle3D scene (shield, all-auras and barrier inspect shots) and the 2D BattleScene show the mesh sphere around the bubble and the mesh shield on the enemy side, with no console errors. `node --check` passes on `defense_fx.js` and `render.js`.

Latest request (2026-11-26): Make the shield more shield shaped.
Implementation: The shield aura in `js/defense_fx.js` now uses the same curved, enemy-facing energy surface, cut to a heater-shield silhouette in the fragment shader. It has a slightly arched top, straight upper sides, and lower sides that curve to a point. It also has a bright rim plus inner bevel along the outline, a centre boss, the chain-link lattice inside, and the rising scan line. It is sized about 0.9 × 0.95 of the sprite and held a little off the ground. The 2D fallback (`render.js` `drawDefense`) draws the same heater outline with a clipped chain-link face, scan line and boss on each fighter's enemy side.
Verification: Playwright screenshots of the live Battle3D scene (shield fighter, all-auras fighter, barrier shot) and the 2D BattleScene show the shield silhouette facing the enemy in both views, with no console errors. `node --check` passes on `defense_fx.js` and `render.js`.

Latest request (2026-11-26): Replace the barrier, shield, parry and siphon auras on characters. Barrier should be a see-through, impenetrable bubble, and shield a mesh wall in front facing the enemy. Choose the best look for parry and siphon.
Implementation: New presentation module `js/defense_fx.js`, wired into `battle3d.js` in place of the old wireframe icosahedron, badge and ring.
- Barrier: a double-sided fresnel bubble with a clear centre, bright rim, sweeping sheen, specular spot and faint geodesic lattice. It strengthens with charges and flashes when it absorbs a hit.
- Shield: a curved chain-link diamond-lattice wall with a bright frame and rising scan line. It stands on the ground on the fighter's front arc and turns to face the enemy team.
- Parry: chosen as crescent "deflection" blades orbiting at chest height. Parry reflects attacks, so the aura reads as ready-to-deflect. There is one blade per charge, up to 3, each with a dim tail, white-hot leading edge and tip glint.
- Siphon: chosen as life motes spiralling inward and up into the fighter over a rotating dashed drain sigil. The SIPHON arm steals HP on every hit, so the aura shows a constant inward pull. Siphon had no aura before; it now shows whenever `u.siphon > 0`.
- All shaders quantise alpha with a screen-space Bayer dither to keep the pixel look.
- Auras fade with the existing near-camera sprite fade.
- The 2D fallback (`render.js` `drawDefense`) got matching bubble, wall, orbiting blades and siphon motes.
Verification: Playwright on a live Battle3D scene with one fighter per aura plus one with all four: screenshots from five inspect shots show the bubble see-through, the wall on the enemy-facing side, blades orbiting, and the siphon sigil and motes, with no console errors. Playwright on the 2D BattleScene with the same units: all four auras drawn, and the shield sits toward the enemy for each side. `node --check` passes on `defense_fx.js`, `battle3d.js` and `render.js`. `node tools/simulate.js 1 20` runs (no engine change).

Latest request (2026-11-26): Create pixel animations for the ANIME VS+ elements, enhancers and trait abilities.
Implementation: Added `tools/pfx_specs.js`, which has PixelForge specs for all 25 elements (hit + ultimate for each, projectiles for the 10 ranged elements, Sword special, Draconic breath cast), all 22 enhancers and all 28 universe traits. Each trait got an original visual themed on its ability, for example a gold power aura, sigil circles, a domain vortex or chain links. `tools/build_pfx.js` bakes 111 sheets (640 KB, indexed PNG) into `assets/pfx/` and `js/pfx_data.js`, and merges them into `AVFX` in the same record shape, with a `ground` anchor flag added. `FX.elements` and `FX.enhancers` now point at the new sheets. GUN muzzle flashes, after-effects, events and status loops stay pixelfx. The new `FX.traits` table maps each universe to its sheet. `battle3d.js` plays it when the trait is announced and on that fighter's Resolve (instead of the generic pillar), and preloads it. FX Lab has a Traits tab. PixelForge 1.1 adds an `icon` layer (26 7×7 glyphs) and automatic indexed-PNG output, synced to SiegelingTCG and GenerationsRPG.
Verification: `node tools/build_pfx.js` coverage check passes: 25 elements, 22 enhancers and 28 traits, and all 138 referenced sheet ids exist. I inspected frame strips of all 111 effects and tuned the weak ones. `node pixelforge/test.js` passes, including the new tests for indexed-PNG round-trip and every icon glyph. `node tools/simulate.js 1 20` runs. Playwright on FX Lab: Elements, Enhancers and Traits tabs show 66/22/28 cards with no errors or 404s. Playwright on a live `Battle3D` scene: trait intro → `pf/trait-bleach`, Fire basic → `pf/fire-proj` + `pf/fire-hit`, Water ultimate → `pf/water-ult`, Soul Chain enhancer → `pf/enh-soulchain`, foe Resolve → `pf/trait-dragon-ball-z`. Screenshots confirm chest, ground and status anchoring.

Latest request (2026-11-26): Build a pixel set generator, modelled on Pixel Composer, for character attack effects and cutscenes, usable across all three projects.
Implementation: Added `pixelforge/`, which is the same folder as in SiegelingTCG and GenerationsRPG. `core.js` is a pure, seeded renderer: JSON specs → field layers (particles, ring, slash, beam, bolt, orb, rays, magic circle, flame/smoke/pillar, cloud, shards, vortex, tornado, spikes, speedlines, cut-in, procedural figure) coloured by element ramps with ordered dither, plus direct layers (bg, letterbox, flash, impact invert, 3×5 pixel-font text, imported sprites, embedded presets) and post passes (outline, stepped glow, palette snap). It outputs sprite sheets, Aseprite JSON with an AVFX-compatible `pf` block, and GIF. Also added 35 presets (element attacks, impacts, projectiles, auras, status loops, 5 cutscenes), an editor (`pixelforge/index.html`) with keyframed params, share links and ZIP exports of whole element sets, a Node CLI and `player.js`. FX Lab links to it.
Verification: `node pixelforge/test.js` passes: all presets render and animate, output is deterministic per seed, each layer type renders, PNG round-trips, GIF/sheet/JSON are well-formed and palette snapping works. Frame strips of every preset were inspected visually. Playwright at 1920×1080 and 390×844 checked the editor: no page errors, no horizontal overflow, preset load, add layer, keyframe toggle, GIF and element-set ZIP downloads (15 PNG/JSON/GIF variants checked with PIL), share-link round trip, and the player's bake/spawn/onHit/load/drawFrame. No engine changes, so `tools/simulate.js` was not affected.

Original prompt: Lets make a quick update, make the movement more fluid, its cell based now jumping to specific squares it should be fluid

Current request (2026-11-26): Restored Draconic as an Ultimate-only element. Its hit uses the combined fixed base AP of the equipped Basic and Special, applies both element effects (including Time brace and Reckless recoil), and plays both visuals. Added Dojo training and restored non-boss card signature Ultimates. Node tests checked fixed damage across ATK/DEF extremes, effects, protections, card availability, and slot restrictions. A 2D battle screenshot was inspected; browser checks confirmed FIRE and ICE sheets were scheduled in 3D and both fallback effects in 2D.

Follow-up request (2026-11-26): Added class move trees for all ten classes, with named Special subclasses at Lv 2 and named Ultimate specialities at Lv 4. The starting element stays with Basic; arms and scrolls remain equipable. The supplied 3×3 paths live in `MOVE_TREES`, with persistent move-choice state and a Moves-tab picker. Node tests passed all 90 speciality paths, Draconic cases, class timing, and 1×20 seeded simulation. Playwright verified the Fighter choice sequence on a phone, saved the Brawler → Battle Archer kit, and reported no page errors. Its screenshot was inspected and the choices are visible above the fighter card.

Battle result choice (2026-11-26): Battle-earned subclass and speciality choices now appear in the battle results, with a rotating 3D fighter preview and attack effects. Lv 2 subclass selection changes and persists the fighter sprite. Continue is disabled until the path is chosen. The Moves tab still handles choices from non-battle XP. A mobile result screenshot was inspected; browser verification selected Vanguard, saved its move and sprite, unlocked Continue, and reported no page errors.

Latest request (2026-11-22): Disable the Crown Rift Slayers and Crown Rift Awakening universes, remove Offset camera, and replace small battle islands with locations extending beyond the horizon: forest clearings, rivers, towns/castles, and caves.
Implementation: Filtered both universes from new fighter creation, premade selection, encounter card pools, recruitment, and the Crown Rifts boss list while retaining existing saves. Offset is skipped in the view cycle, and old Offset preferences migrate to centered 3D; the survey hatch remains discoverable in first person. Battle scenes now use the actual exploration biome, continuous 3D ground, forest trees and small battlefield saplings, moving rivers, distant town buildings and walled castles, cave rock formations, and desert rocks/Egypt scenery. The 2D fallback also uses continuous ground and matching location scenery. Studio previews use fewer scenery instances for performance.
Verification: Browser preview rendered six 3D locations and four 2D locations without page errors; screenshots inspected and adjusted to keep fighters visible. Browser check confirmed removed universe choices and 3D → first person → 2D view cycle. Node syntax and diff checks passed.

Latest request (2026-11-22): Show move effectiveness on attack buttons for the current opponent or a specific target, including bypasses and element interactions with active defenses.
Implementation: Added a read-only matchup preview in the engine that shares penetration rules with actual strikes. Attack buttons display affinity and up to two active-defense badges, with complete details on hover/accessible labels. The preview target follows enemy card hover or inspection; the turn label names that enemy. Enemy card targeting badges use the same affinity result.
Verification: Synthetic browser cases covered weak, resist, immune, absorb, repel, Exposed, Gun, Psychic, Gravity, and conditional Energy critical penetration. Playwright tested actual single- and two-foe battles, hover and inspected target switching, 390px mobile layout, and browser errors. Inspected desktop and mobile screenshots.
Deployment: Published as version 52 of the existing owner-private Site at https://anime-vs-adventure.rocbambino.chatgpt.site from source commit 760520ef72820545dfe5972f9c47324fb200996a.

Latest request (2026-11-22): In first person, make upright scenery sprites track the player's view and add more dynamic lighting; continue the fighter scan tooltip work and deploy.
Implementation: First-person town scenery and instanced overworld props now rotate toward the camera; NPCs already had this behavior. Added a soft biome-tinted view light that follows the first-person camera and fades out in other views. The scenery resets to its original orientation outside first person.
Verification: Playwright checked town and overworld sprite facing, view-light intensity, 2D reset, and browser errors. Inspected first-person screenshots. The web-game client loaded without errors; Node syntax and diff checks passed. Prior scan tests checked linked hover/tap tooltips and scroll-free layouts.
Deployment: Published the scan and first-person changes as version 51 of the existing owner-private Site at https://anime-vs-adventure.rocbambino.chatgpt.site from source commit e582485df58bd5bb8389da538361747c346a15c1.

Latest request (2026-11-22): Crusader Kings style linked tooltips in the fighter scan, with underlined keywords, hover/tap details, nested keywords for enhancer, trait, arm, title, Focus and related rules, and no scrolling in the scan.
Implementation: Replaced full trait and status paragraphs with compact linked build, active effect, affinity, stat, and move rows. Added a floating tooltip with dynamically generated fighter and equipment details, related links, Back/Close, hover dismissal, tap persistence, Escape and outside dismissal. Kept open terms through battle readout refreshes and exposed the current scan term in render_game_to_text.
Verification: Browser tests opened a battle, followed Title → Focus → Resolve and Back, hovered Trait and dismissed it, tapped Enhancer → AP in a real touch context, and checked the full level-4 move set at 1280×720, 390×844, 375×667, and 740×430. The scan clientHeight equaled scrollHeight in all cases; screenshots inspected; no browser errors.

Latest request (2026-11-22): Design attack animations from the supplied AW VFX pack; ranged attacks should fire arrows, gun attacks should look like gunfire, and Egypt assets should decorate desert regions.
Implementation: Extracted 15 selected small AW VFX sheets and metadata from the intact v1.1 duplicate archive; added a shared 15 fps effect loader plus code-drawn arrow and bullet projectiles. Both 3D and 2D battle renderers now trigger these, including gun muzzle flashes and distinct bow/gun sounds. Added supplied Egypt pyramid, pillar, and vase scenery to dry desert locations in 2D and 3D overworld scenes and to the ember battle arena. Kept placements sparse so paths and fighters stay visible. Added source/license notes and a reproducible extraction script.
Verification: Node syntax and diff checks passed. The web-game Playwright client loaded the title without errors. A direct Playwright combat preview rendered both arenas, arrows, gun effects, impacts, and Egypt decor without page or console errors. Desert screenshots were inspected in both 2D and 3D; the final placement avoids water and excess clustering. TODO: Confirm rights for the Egypt archives before distributing the game publicly.

Current expansion request: Keep the original quadrant adventure grid centered and add cardinal north/east/south/west regions with smaller biome pockets, farms, a city, volcano and crypt caves, shops and ruins interiors. Keep all regions freely accessible, with wild levels rising by biome; deploy the update.

Follow-up map refinement: Filled all four formerly black corners with named biomes, warped outer biome boundaries, generated outer water and coastlines, and replaced straight three-tile outer road grids with terrain-aware winding trails and bridges. Expanded the old center's unused sea cells into connected shorelines. Central water fell from 46.9% to 37.0%; outer water is 33.0%. Verified in the browser map and four corner views without console errors. All 60 outer area centers connect on a continuous road/bridge network, and every active new exterior door is reachable.

Map scale update: Added World (495×550), Region (165×165 with area labels), and Local (55×55 around the player) views to the exploration map. Local view also renders town, cave, and building interiors with NPC, building, and exit markers. Added touch and keyboard controls, a compact local minimap, and map state in `render_game_to_text`. Browser tests covered all three modes, keyboard open/close, cave and shop local maps, and a 390px mobile layout; no browser errors.

Player map marker update: Replaced the small pink player dot with a gold crown icon in a high-contrast badge across compact, World, Region, and Local maps. The legend uses the same crown. Hid the marker in title-screen demos. Browser checks confirmed the crown follows player movement and remains visible in cave, shop, town, desktop, and mobile map views with no console errors.

- Replaced the 550×660 rectangular expansion with a 495×550 cross: original 275×330 map at the center and 44 new 55×55 cardinal areas. Added connected roads, small subbiome pockets, a western farm, Azure Port buildings, houses, shops and ruined archives.
- Added volcanic and crypt caves, new biome palettes in 2D/3D and battle views, biome-level encounter pools, cardinal starting locations, and v6 save migration that preserves progress and maps old positions to the new world.
- Extracted four shop furniture sprites from the supplied Modern Interiors Free sheet, alongside existing rugs. Updated attribution to note its noncommercial license.
- Checked all cardinal starts and cave doors by reachability search; 29 new exterior doors remain active. Browser smoke tests covered all four regions, ruins, caves, shop and ruins interiors, 3D port rendering, and normal entry/exit movement for a cave and shop. No console or page errors; Node syntax checks and `git diff --check` passed.

- Claude's PR #6 landed on `main` during this work. It supplies the single movement implementation: continuous keyboard motion, a touch thumbstick, collision sliding, breadcrumb followers, and smooth click-to-walk. Our overlapping movement edits were discarded to keep one implementation.
- Added smoothly blended battle shots: behind the attacker, overhead, attacker/defender POV, and projectile follow shots for critical attacks. Attack pacing now depends on the acting unit's SPD and the battle speed setting.
- Added dodge, guard, and resistance reactions in the 3D arena and the 2D fallback. Battle turns wait for the camera sequence to finish before advancing.
- Rechecked Claude's merged continuous movement in Chromium: fractional and diagonal movement, collision, click-to-walk, and 3D view passed.
- Move unlocks now arrive at levels 2/3/4 for Special/Enhancer/Ultimate, with move teaching, equipping, and Dojo training at level 5. Existing saves backfill newly unlocked signature moves.
- Added overhead move names and trait activation effects in the 3D arena and 2D fallback. Traits also introduce themselves at battle start.
- Verified in Chromium: combat UI progression, critical shot sequencing, speed-based timing, miss/immune/resist/block reactions, overhead name visibility, progression at levels 1-5, old-save migration, level 4/5 teaching gate, and trait event emission. Inspected battle screenshots; no browser errors. Node syntax checks, diff check, and a 10-run battle simulation passed.
- Published the tested game files to GitHub `main` (`f805cff`) and version 4 of the existing private GPT site at https://anime-vs-adventure.rocbambino.chatgpt.site.
- Fixed Substitution to trigger on every incoming hit while the fighter has 0 stamina. Verified that Rin dodges repeated critical hits and Turret Shot at 0 ST, takes regular damage at 1 and 90 ST, and shows the dodge and trait callout in Chromium.
- Moved Willowmere's gate and overworld arrival to the north. Verified that towns require confirmation and that passing through, dismissing, and approaching again work in Chromium.
- Named attacks now hold their overhead title for one second before movement and projectile launch. Verified the hold and the delayed knockout in both renderers, including at faster battle speed, and checked Auto battle through the normal UI.
- Restored rotating battle views after the fixed camera felt too static. Regular attacks use one sweep through impact, and critical hits can follow a projectile or shift to the defender’s perspective. Checked continuous transitions and team framing at desktop and phone sizes in Chromium.
- Set the idle battle camera to orbit for five seconds between steady close-ups that alternate between enemy and party fighters. Attack shots interrupt the cycle and blend from the active camera view.
- Summons now unlock on Resolve and recharge on Focus while resolved. Summoners can use and refill two charges immediately. Verified the lock, recharge, Summoner exception, Persona Blitz, and in-battle lock text in Chromium.
- Added a cyan mesh Barrier, a forward-facing gold Shield, and a purple Parry aura in both battle renderers. Verified shield orientation for both teams and that the effects disappear at impact when their last charge or shield HP is spent.
- Regular attacks now play under the rotating 3D battle camera, while critical attacks queue cinematic shots. Fighter cards open combat details and focus the camera, and hover briefly focuses a fighter.
- Expanded the adventure 3D view to the overworld, caves and interiors, with a card-flip transition and an instant reduced-motion option. Checked the view switch, position preservation, click-to-walk and all four map types in Chromium.
- Added a shared battle intro that shows the encounter title before diagonal panels reveal the arena. Verified wild and story entries, the turn-zero hold, and the static reduced-motion version in Chromium.
- Added an overworld HUD warning for nearby playable story battles, undefeated rivals, and wild encounters up to three steps away on the current terrain. The indicator reads the same upcoming rolls that movement uses.
- Reduced overworld wild encounters by giving the player ten eligible steps before rolling and lowering grass and tall grass rates to 2.5% and 6.5% per eligible step.
- Replaced the visible overworld warning badge with a pulsing party aura in 2D and 3D. The aura progresses from white to yellow to red and stays steady with reduced motion.
- Wild overworld encounters now show the red aura for four seconds before battle and cancel when the party reaches safe terrain. Verified the countdown boundary and road cancellation in Chromium.
- Widened the thirteen biome crossings to three lanes and added destination signs. Added main fight and boss markers, a quest journal, and six Gatekeeper scouting quests with overworld waypoints and gold rewards. Verified all crossing lanes and quest routes, plus the Willowmere quest from acceptance to reward in Chromium.
- Lowered the 3D exploration camera to a straight-on view with a slight downward tilt. It follows the party leader at screen center, and foreground buildings fade when they obscure the view.
- Restored the previous 3D angle as Offset and made the view button cycle through all three views. Terrain and NPCs load beyond the visible area of the camera, distant scenery blends into fog, and foreground trees ease out of the camera's sightline.
- Added first-person exploration with drag-to-look, taller 3D walls and terrain, an Offset clue that unlocks a survey ladder in first person, and ladder routes to two cellars and the Crystal Caverns. The battle camera orbits continuously and reserves one brief shot for critical damage of at least 35% of the target's max HP, with a 6.5-second cooldown after impact. Added four explorable corner areas and an Oasis City ferry to Tideglass Isle.
- First-person keyboard and touch movement now follow the camera heading. Strafing and backing up preserve the look direction, and click-to-walk still follows the chosen map path.
- Replaced the view flip with a camera move through the map. A matching orthographic shot hands off between the 2D map and the 3D scene, while the 3D views sweep, move to eye level, and rise back to the map.
- The flat art now blends in over the final third of the rise from first person. The camera settles and the art finishes blending together.

- Battle rewards now lift the hero to Lv 2 on the first win and to about 90% of Lv 3 on the second, then return to normal XP. Added consumable drops and a mobile full-screen victory/defeat report with XP, level unlocks, currency, and loot. Playwright verified two Road Ambush wins at Lv 2 (10/190 XP) and Lv 2 (171/190 XP), inspected both result screenshots, and found no page errors.
- Published the results update to the existing private Site and GitHub main (e9db796). Owner-only Playwright smoke testing on the live URL repeated two Road Ambush wins, confirmed Lv 2 at 10/190 then 171/190 XP, inspected mobile screenshots, and found no page errors.
- First-person portrait touch control now confines movement to a 160px bottom-left circular stick, leaving the rest of the canvas for looking. Playwright confirmed an outside drag changed aim with zero stick input or movement, and a stick drag generated movement input; inspected the 390x844 screenshot with no page errors.
- Fixed offset-view ground shimmer by enabling mipmaps and anisotropic sampling only on town plaza, road, and grass textures. Compared mobile screenshots against the previous renderer: the noisy plaza pattern is much smoother, nearby sprite edges remain sharp, and Chromium reported no page errors. `node --check js/world3d.js` and `git diff --check` passed.
- Moved Swordsman Critical Strike and Monstrosity Double Strike charges from battle start to Resolve while preserving tier-based total charges. Verified Tactician Block at 20 stamina earns Strategy before the next-turn Focus and keeps the point; the second Block grants Shield, Barrier, and Parry. Added and passed tools/test_class_timing.js at levels 1 and 30; browser menu smoke screenshot and page-error check passed. Published private Site version 36 (e9165bcd).

Current request: redesign the title with Create Your Vs Fighter, Select A Premade, and Settings; split the custom/premade selection flows with sprite previews and tutorial/world choices; persist battle/audio defaults; add dialogue beeps and cinematic character camera shots. Existing user edits and uncommitted asset work are in the workspace and must be preserved.
- Rebuilt title navigation around the requested three choices while retaining Continue. Added a five-step custom studio with sprite viewport and a universe-first premade picker. Both paths now offer Tutorial or Enter The World.
- Added persisted default battle control, speed, audio mode, text beeps, and dialogue camera settings. The tutorial uses an intro, movement task, and interaction task in Willowmere. Dialogue now plays low-volume text beeps and frames nearby speakers with alternating camera views.
- Browser checks: desktop title/studio/premade/settings, mobile studio/tutorial/settings, custom Pokémon sprite persistence, premade start, default settings persistence, tutorial dialogue and movement, beeps, and NPC camera focus. No page errors in those flows. Title screenshot needed a pause for the entrance animation; the settled mobile menu fits. Further interaction and screenshot checks are ongoing.
- Final verification: Playwright client screenshots and `render_game_to_text` for title, custom studio, and premade roster; Edge browser tests for settings persistence, both start paths, tutorial completion, dialogue beep enable/disable, and alternating NPC/player camera focus. Viewed desktop and phone screenshots; the settled mobile title and Continue state fit. `node --check` on touched JavaScript and `git diff --check` passed. Existing premades without dedicated art still preview the available class or enemy sprite; unique Pokémon sprites remain visible where present.
- Corrected the page placement after feedback: restored the live-preview title menu with New Game, How to Play, and Sound. New Game now opens a styled fighter entry page with Create Your Vs Fighter, Select A Premade, and Settings. Custom/premade back buttons return to that page, and settings returns there too. Save overwrite confirmation now appears only when starting a new adventure. Playwright checked desktop and phone entry layouts, navigation, title preview, and How to Play with no page errors.
- Updated mobile premade selection to begin on a dedicated searchable universe screen. Choosing a universe opens a separate fighter screen with a scrollable roster, sprite preview, and tutorial/world actions; Back returns to universes. Landscape puts roster and preview side by side; desktop retains its original side-by-side picker. Playwright verified phone portrait, landscape, desktop, universe search, character selection, Back, tutorial start, and no page errors. Inspected both mobile orientations.
- Corrected Offset camera tree occlusion on portrait phones: foreground trees along the camera-to-leader corridor fade even when the center ray passes over their canopy. Tested a new fighter and a saved game starting directly in Offset on a 390×844 viewport; both show the character clearly. Rechecked title/fighter entry with the web-game client. Published both mobile changes to private Site version 38 (`88fdf2c`), deployment succeeded.
- Rebuilt custom character creation as Class → Element → Enhancer → Trait → Sprite. Each step uses a small arrow/swipe carousel with a large rotating Battle3D arena that shows a representative class action, elemental strike, enhancer effect, trait trigger, or selected sprite. Removed the nested option and summary scrolling from this flow; full descriptions open in a modal. Verified phone portrait, phone landscape, desktop, touch swipe, all five steps, preview rendering, details, sprite search, saved choices, and world entry in Playwright with no page or console errors. Published to private Site version 39 (`47c64eb`), deployment succeeded.
- Class previews now play the defining combat sequence: the dummy attacks Fighter, Ranger, Tank, Healer, and Tactician; Resolve leads into the Swordsman's critical strike and Monstrosity's double hit; the Summoner's visible summon attacks; and Tactician blocks earn a visible 0→1→2 Strategy Point counter before Shield, Barrier, and Parry appear. Verified these class captions and effects on a 390×844 phone, inspected screenshots, and reran all five creation steps on phone, landscape, and desktop with no page errors. `node --check` and `git diff --check` passed. Published the change to the private Site (`54c22f7`); deployment succeeded.
- Added a shared combat status catalog with visible mobile fighter-card chips, full inspection explanations, trait and Strategy counters, and a brief status announcement ribbon. Both battle renderers show persistent buff/debuff auras and freezing; bleed procs show red impact cues. The engine announces new burn/poison/rot and bleed-charge effects. Verified the catalog and both arena renderers in Edge, inspected screenshots, reran creation on phone/landscape/desktop, and passed JavaScript syntax and diff checks. Published to the private Site (`ff065b7`); deployment succeeded.
- Replaced the premade roster list with a universe-first fighter carousel on every screen size. The selected fighter now appears in a rotating 3D battle viewport that cycles through Basic, Special, Ultimate, Enhancer, Class, and Universe Trait demonstrations; a compact move/trait summary, full details, search, swipe controls, and tutorial/world actions remain available. Landscape puts the viewport beside the summary and controls. Verified the full cycle, carousel/swipe, search/no-results, full details, Back, selected fighter entering the world, and layout at 390×844, 375×667, 740×430, and 1280×720 with no page errors. Reran custom creation on phone/landscape/desktop, Playwright client, syntax and diff checks. Published to private Site version 42 (`75f6674`); deployment succeeded.
- Corrected the PMDCollab Pokémon horizontal animation lookup: packed left/right labels were visually reversed, and the 2D battle view mirrored enemy directional frames a second time. Verified Phanpy, Pikachu, and Charizard frame directions visually, checked idle/walk/pose/attack/hurt lookups, and inspected the Phanpy premade 3D preview and Pokémon-vs-Pokémon 2D arena. Reran premade flow across phone, small phone, landscape, and desktop with no page errors; syntax and diff checks passed. Published to private Site version 43 (`79af5f3`); deployment succeeded.

- Expanded the overworld from 275x330 to 550x660 tiles. Added Meadow, Coast and Highlands starter locations, connected frontier roads, four settlements, farms, new houses, and reused house interiors with Modern Interiors rug tiles.
- Added Pixel Burst animated spell projectiles and unTied Games animated combat impacts to both 2D and 3D battle renderers. Recorded asset licenses in assets/ATTRIBUTION.md.
- Browser verified the Meadow starter choice, Verdant Farms in 2D and 3D, a new house interior, and loaded projectile/impact frames. Inspected screenshots and found no page errors. Remaining: manually play through each other new starting location and a full combat encounter.
- Verified Azure Port as a new-game start, the Highland Reach and Verdant Farms biome coordinates, and entering/exiting a frontier house through ordinary arrow-key movement. No browser errors. The start biome control was adjusted to remain visible at 1280x720 and visually rechecked.
- The tutorial now uses the selected starting area name so its prompts work in frontier starts. Final syntax and diff checks passed; full combat playthrough remains an optional follow-up.
- Overworld region passes now stay open regardless of boss clears; first story stages in every region are available while each region still orders its later fights. Added Lv 7+ Coast and Lv 12+ Highlands wild creatures and destination level labels on route signs. Node connectivity check reached every town, crossing, and frontier settlement. Browser play crossed the Ember pass at Lv 1, spawned Coast/Highlands encounters at levels 7-9/12-14, inspected screenshots, and found no page errors. The Desert Vault key door remains a dungeon puzzle.

Rotation follow-up (2026-11-22): Kept the battle camera orbit. Ringed forest, river, town, castle, and cave scenery around the combat center, with a clear camera path and visible fighters from opposite orbit angles. The river now curves around the clearing and animates. Rechecked six 3D and four 2D location previews, actual battle/multi-target and mobile controls, disabled universes, view cycle, JavaScript syntax, and browser errors. Deployed private Site from source commit c7d75215ed9bab9fd22909f117c245a1d4d78dca; deployment succeeded.

Encounter fix (2026-11-22): Red overworld aura now indicates only a committed random encounter; static stage/rival proximity and predicted rolls remain white/yellow. Increased encounter chances on tall grass, open ground and roads, shortened post-battle grace to six risky steps and red countdown to 1.8 seconds, and increased cave encounter chance. Safe tiles and warps no longer silently cancel a committed red warning. Browser regression confirmed random warning persists across a safe tile and enters real combat with no page errors; web-game client and JavaScript/diff checks passed. Deployment pending.
Encounter fix deployment: Published owner-private Site version 54 from source commit 7e2e305b4da959409e7c452c41cfae986a199fdc at https://anime-vs-adventure.rocbambino.chatgpt.site.

Focus/Resolve active effects (2026-11-22): Battle units now record actual Focus-only cumulative healing, ATK, DEF, ST and any AP/max HP/protection/charge changes; Resolve records actual changes separately, including trait/class effects and related battle log notes. Fighter scan gives Focus/Resolved compact inline HP/ATK/DEF totals and detailed linked tooltips, prioritizing them in active effects. Synthetic battle check found a separate 10 HP turn-start heal and confirmed it is excluded from Focus totals. Live battle test used five Blocks to trigger Focus, then Resolve, and confirmed text, tooltip and desktop scan fit without browser errors. Mobile verification and deployment pending.
Focus/Resolve verification and deployment: Synthetic and live battle tests passed, including repeated Focus accounting, Resolve stat and summon changes, linked tooltip, desktop/mobile no-scroll scan and no browser errors. Published owner-private Site from source commit 45d4c31303c5ed128e5a19540e65d5634740c86e at https://anime-vs-adventure.rocbambino.chatgpt.site.

Stamina card (2026-11-22): Displayed the live numeric ST value beside the stamina bar on both party and enemy battle cards. Browser test confirmed ST 100 updates to ST 80 after Block, remains inside the card at 390px mobile width, and produces no page errors. Screenshots inspected; JavaScript syntax and diff checks passed. Published with private Site version 56.
- Added pixelfx battle effects (MIT, github.com/patch-gg/pixelfx): 61 sprite sheets in `assets/fx/` built by `tools/build_fx.py`, mapped per element and event in `FX` in `js/data.js`, played by `battle3d.js`. Gun uses a muzzle flash, tracers and a bullet impact. Light uses holy smite and Reckless uses ground pound. Shields, barriers, block, parry, heal, buff and curse, focus, Resolve, summon, KO and crit have their own effects, and status effects loop. Added `fxlab.html` to preview them. Verified in Chromium: FX Lab with 46 element cards, gun, smite and shield effects in Abyss and wild battles, no page errors; `node tools/simulate.js 1 20` passed.
- Added the remaining 8 pixelfx status effects (69 sheets total): every enhancer plays its own effect, for example RAGE→rage, STAM→haste, CONFUSE→confused, FEAR→cursed and SOULCHAIN→charmed. Bleed, Psychic, Dark and Time hits leave status after-effects. New lingering overlays cover Gravity's no-block pin (petrified), intimidation and fear (cursed), boss Enrage (rage) and Blitz (haste). FX Lab has an Enhancers tab. Verified in Chromium with a Bleed/Psychic/Dark party on auto: no page errors, and the effects showed in a 3v3 Abyss battle.

Claude merge (2026-11-24): Merged origin/main (PixelFX battle and status sheets) and origin/claude/dreamy-carson-kf0jd2 (seedable engine RNG and Godot-port notes) into codex/merge-claude-updates, preserving the continuous rotating battle landscapes, AW VFX fallback, Focus/Resolve totals, encounter fixes, and numeric stamina. Resolved overlapping 3D attack and event FX code so PixelFX takes mapped effects and AW effects remain fallback. Verified all 69 FX mappings, actual gun/arrow/enhancer/burn scenes, live stamina and Focus/Resolve battles, node syntax, the 1x20 simulator, and identical seeded simulator output. Browser checks reported no errors. Pushed to GitHub main and published as owner-private Site version 56 from Site source commit 226968be5af5a663ca654699e785e7ba2f72a88d.

Builder and premade animation preview (2026-11-24): Connected both rotating 3D selection previews to the same PixelFX mapping as combat. Ranged previews now shoot arrow sheets; guns show muzzle flashes, bullet tracers, and bullet impacts. Element attacks, enhancers, class defenses, Focus, Resolve, healing, and summoning use their mapped sheets. Mobile Playwright checks inspected builder and premade screenshots, confirmed the selected PixelFX IDs, entered the world from premade confirmation, and found no page errors. Node syntax and git diff checks passed.
- Stopped iOS double-tap zoom: `touch-action: manipulation` on the page and tappable elements (which also drops the 300 ms tap delay), `maximum-scale=1` in the viewport of `index.html` and `fxlab.html` (which also stops iOS zooming into small inputs), and no text selection on double tap outside form fields. Areas that set `touch-action: none` (map, thumbstick, battle canvas) are unchanged. Verified on an emulated iPhone 13 in Chromium: the scale stays at 1 after a double tap on both pages, with no page errors.
Latest request (2026-11-26): Make gun projectiles small bullets; add burn, poison and rot triggers; launch every attack from the character, including wind and electric.
Implementation: PixelForge now bakes a compact gun bullet, caster charge sheets, wind/electric and other missing ranged projectiles, and separate looping burn/poison/rot overlays. Battle3D schedules each cast before travel or melee dash; the 2D fallback adds a small attacker-side cue and scales down gun shots.
Verification: PixelForge bake coverage and self-test, Draconic/move-tree/class-timing checks, and a headless Battle3D check for gun/electric/wind/poison travel, physical melee, and all three status overlays passed. Preview strips and browser screenshot inspected.
Latest request (2026-11-26): Start impact animation after a projectile reaches its target.
Implementation: Ranged PixelForge hit, crit, and protection sheets now start at projectile arrival instead of aligning their peak frame there. Combined attacks stagger each projectile's arrival to match its own impact in 3D and the 2D fallback.
Verification: Browser timing checks cover gun, electric, wind, poison, and combined electric/wind projectiles; Draconic and syntax checks pass.
Latest request (2026-11-26): Keep mobile character creation steady when the keyboard opens, with an overlay for entering and reviewing text.
Implementation: Mobile name, fighter, universe, and sprite fields open a fixed text overlay. The studio is locked at its original height; the overlay follows the visual viewport above the keyboard, shows live matches or a name preview, and applies one selection when dismissed. Cancel preserves the prior value.
Verification: Mobile Playwright flow selected Arthur Pendragon, Pokemon, a sprite, and a custom name; a simulated 844→540 px keyboard resize kept the studio at 844 px while the overlay fit 540 px. No page errors; desktop input path remains unchanged.
- Enhancers are now class-limited at creation and the Dojo (`CLASS_ENHANCERS` in `js/data.js`): Fighter ATK/RAGE, Mage STAM/WAVE, Ranger BLAST/CONFUSE, Tank GROWTH/DEF, Assassin FLOG/WITHER, Healer HLT/CRYSTAL, Summoner CREATION/LIFE, Swordsman STANCE/BRACE, Tactician (Strategist) DRAIN/DESTRUCTION, Monstrosity FEAR/BZRK. Off-class enhancers learned in the world count their uses per class. After 10 uses, a results-screen achievement unlocks the enhancer for that class forever. It's stored in the player profile `animevs_profile_v1` and shown with ★ in creation, the Dojo and the Codex. New fighters default to a class enhancer. Card presets keep their signature enhancer. Verified: an engine unit check (9 uses → progress, 10th → unlock, starters not counted); the studio cycles only ATK/RAGE for Fighter and STAM/WAVE for Mage, plus WAVE once mastered; a live Abyss battle with WAVE at 9/10 showed the achievement banner and saved the unlock. No page errors; `node tools/simulate.js 1 20` and the `tools/test_*.js` scripts passed.
- Battle AI rewritten as rules modelled on the Discord bot (`aiChoose` in `js/engine.js`; thresholds in `AI` in `js/data.js`). Each choice has a `why` key.
  - Your tactics: Block when it lifts DEF above an attacker's ATK; Tactician strategy blocks; DRAIN (richer foe, reach 80, deny Ultimate); STAM to 80; FLOG/WITHER; Basic at 20–29 stamina when the foe will focus (hit twice); WAVE full-power turns; BLAST at cap.
  - Added: cheapest finisher, Death Blow block, Resolve timed for an Ultimate, barrier popping, no Ultimate into a block, burst windows, poison guard, immune-aware targeting, and value-scored stat enhancers via `estimateHit`.
  - Verified: `node tools/test_ai.js` passes 31 cases. Mirror duels vs the old AI: 52% (lv 5), 58% (lv 12), 54% (lv 30). `node tools/simulate.js 1 20` and the `tools/test_*.js` scripts pass. A browser auto-battle reached victory with no page errors.
  - Bosses using the smarter AI are tougher, e.g. Director Null 25% → about 10% party wins in AI-vs-AI simulation.
- Boss tactics in the AI (`bossState` in `js/engine.js`):
  - Damage Check bosses block the check's last turn when the party is one hit from passing.
  - Bloodlust, Enraged and revive-pending bosses go all-out with no defensive blocks.
  - Party blocks against a Bloodlust boss count the denied healing (`AI.bloodlustHeal`).
  - Tested and dropped: Petrified Fear opening buffs (made the boss weaker), holding the Ultimate while Intimidated (made the party weaker), and stalling every Damage Check turn (made the boss weaker).
  - `tools/test_ai.js` has 35 cases.
- Mobile HUD and menu redesign, in the landing page's sticker style:
  - **World HUD:** the location plate and gold/gems pill no longer overlap. The thumb cluster at the bottom right is A plus view, Bag, Menu and Options (sound, view, all settings, Quit to title with confirm).
  - **Menu screens:** compact header (title, gold, red Quit with confirm). On phones, a bottom dock holds World and the tabs.
  - **Pages:** each page splits into sub-tabs with pages sized to the screen height. The Codex is rebuilt as chip tabs with expandable rows (it was 12,354 px of scrolling).
  - **Verified with Playwright:** at 390×844 every tab fits without scrolling. Phone, desktop (1280×760) and landscape (844×390) all work: options, quit confirm, Bag shortcut and Quit to title. No page errors.
- Battle badges show level, class, subclass and element. The HP number is bold, and ATK/DEF/SPD now show on phones too.
- Blitz unlocks after a fighter's first Focus each battle (Assassins from the start). The button shows 🔒 "After first Focus".
- Earned affinities for created characters (save v8; older saves give non-card fighters a neutral record):
  - A crit may leave a fighter weak to its element (25%).
  - The Dojo's 🧬 Affinities tab removes a weakness or turns it into a resistance (4× the price). Prices grow with each fix.
  - Resisted damage upgrades a resistance to immunity. Blocked damage then unlocks a Repel or Absorb choice.
  - Battle results report it, and the fighter card shows an affinity line.
  - Verified: `tools/test_affinity.js` (16 checks), the AI, sim and engine tests, and a Playwright Dojo flow (remove a weakness, choose Repel) with no page errors.
- Blitz and Resolve share a level lock (`RESOLVE_UNLOCK` = Lv 4 in `js/data.js`). In battle, Blitz also needs a first Focus (Assassins exempt).
  - Blitz is now a speed blitz: it spends all ST, enters Focus at once (bigger ATK/DEF from the ST spent, Speed and tier, no heal) and keeps the turn.
  - The AI Blitzes when it has under 20 ST. It wins 74% of mirror duels against the previous AI.
  - Verified: tests updated (`test_affinity`, `test_ai`, `test_class_timing`); the sim and engine tests pass.
- Subclass sprites and signature attacks:
  - A deterministic pixel generator (`tools/build_subclass_sprites.js`, specs in `tools/subclass_sprites.js`) draws 30 animated 16×16 subclass fighters. Each has its own weapon, outfit and attack style (punch, slam, thrust, cast, shoot, bow, swing, slash, throw, bash). That's 2,070 frames packed into the atlas (`sc_*`); the existing atlas region is pixel-identical.
  - There are 30 PixelForge signature effects (`pf/sub-*`, mapped in `FX.subclasses`). The 3D battle layers them on Special and Ultimate hits.
  - Attack and hurt clips play once from the start of the move (`AVSpriteAnim.frame(..., once)`). `SUBCLASS_SPRITES` points at the new keys, and save v9 moves old stand-in sprites over.
  - Verified: `tools/test_subclass_sprites.js` (690 checks), the `build_pfx` coverage check, the AI, affinity, move-tree and sim tests, and a Playwright battle and town at 390×844 with no page errors.
- Custom sprites:
  - "Create your VS fighter" opens a look choice: class sprite (the creator as before) or the sprite builder.
  - Builder tabs: Body, Head, Hair, Outfit, Legs, Weapon. It has colour swatches for skin, eyes, hair and every garment, a live animated preview, and Randomize.
  - The LPC part kit (`tools/lpc_kit.js` → `tools/build_lpc_kit.js` → `assets/lpc/kit`, 1.1 MB, licence-gated like `build_lpc.js`) is composed and recoloured in the browser by `js/lpc_custom.js` into a normal LPC sheet `cu_<id>`. The weapon sets the attack motion and is recorded for attack styles.
  - Party → Sprite switches each fighter between Auto, Class, Subclass, Speciality and Custom, and the hero can edit their sprite.
  - Verified: `tools/test_lpc_kit.js` (1,249 checks) and the other test suites pass. A Playwright run of the builder → studio → world → party → battle at 390×844 had no page errors.


Latest request (2026-12-02): Keep the Bleed badge fully visible on the battle character card.
The compact battle HUD wraps badges when the card is too narrow for one row. Updated the stylesheet URL so browsers fetch the new CSS.
Reproduced clipping with Death, Venomist and three foes. Verified the badge bounds and fighter inspection in Chromium and WebKit at 320 and 393 CSS pixels in portrait, 852 in landscape, and 1280 on desktop. The paper-arcade browser check passed.

Follow-up (2026-12-02): Replaced the wrapping layout with one full-width badge row on compact battle cards. Element badges keep their full labels. The narrowest cards show subclasses in fighter inspection. Verified the single row, element labels and subclass inspection at phone and desktop sizes in Chromium and WebKit.

### Crystalfront Nexus campaign

- Added an original 69 × 51 pixel-art region with an Azure Nexus spawn, three river crossings, six named jungle settlements, a cave beneath each camp and a boss at the Enemy Nexus.
- Open Crystalfront at Willowmere’s Universe Portal. Recover any three camp seals to break the Enemy Nexus ward. Campkeepers heal the party and guardians are available for rematches.
- Tiny Dungeon contributes CC0 floor and stone tiles. The overworld reuses Tiny Town terrain and the Nexus sprites are original. Save version 12 adds a separate record for the camp seals and final victory.
- Verified all six cave entrance and exit routes with a connectivity check. Played through portal travel, the ward before three seals, three cave victories, the final boss and a save reload. The paper-arcade UI check passed.

Follow-up. Moved the Azure Nexus to the southwest and reshaped the river into a northwest-to-southeast diagonal with three bridges. The routes and camp placement are original. V13 relocates existing outdoor expedition saves to the new Azure Nexus while preserving their seals and victory. Verified bridge count, all camp routes, the final boss flow and migration from V12.

### Verdant Reach route redesign

- Replaced the small island layout with an original route from Alderport through Glimmerwood Forest to Copperleaf City and Tideglass Shore. Saltglass Grotto and Flintroot Cavern are separate, reachable cave maps.
- Kept twelve wild species and the victory catch flow. Added two route trainers, two field clinics and Gym Leader Sable, who awards the Brassleaf Badge on the first win.
- V14 moves saves from the previous Verdant Reach layout to Alderport and preserves all caught Pokémon. Trainer victories are serializable by trainer ID.
- Verified reachability for each encounter, cave and gym door. Checked battle, catching, badge persistence, and the 2D and 3D gym renderers.
- Boombox DJ scratch and a working Stop:
  - Drag a disc round to scratch the playing song: clockwise fast-forwards with pitch, anticlockwise rewinds, holding stops the record, and release spins back up. A synthesized swoosh follows the hand, with a zip on each direction change. A tap still opens the song list.
  - ■ Stop now silences area music as well as decks, until Play or a new area.
  - Verified in headless Chromium: rewind 1.9 s → 0 s; fast-forward about 3 s in 0.75 s; a drag doesn't open the picker, a tap does; Stop with area music or a deck → STOPPED; Play B resumes. No page errors.
- Boombox decks and record awards:
  - Picking a song only loads the disc, and the music keeps playing; the deck's ▶ Play (pulsing while a new disc waits) switches to it.
  - Fixed: pressing Play no longer lets the auto-advance tracker swap "on air" to the other deck when both hold the same song.
  - Gold Record now needs 10 other boombox skins and Diamond needs every other skin (`find: 'skins'`); Bronze and Silver still come from songs. Awards are re-checked whenever a skin is granted.
  - Verified in headless Chromium, with no page errors, alongside the scratch and Stop checks: load → same song with a pulsing Play; Play → new song ON AIR; with 10 skins, Gold is granted on load; the Diamond hint shows 11/17.
- Boombox scratch on phones: the touch drag ended after one nudge.
  - Cause: the disc's implicit touch capture bubbled a `lostpointercapture` to the deck, which the scratch treated as the end of the drag.
  - Fix: the deck captures the finger on touch-down, and only its own capture loss ends the drag. Rotation now comes from the finger's sideways motion around the centre, with a minimum radius, so straight swipes across the middle stay smooth.
  - New `tools/test_boombox_scratch_touch.cjs` drives real touch events (iPhone 13 emulation): the song follows rewind → forward → rewind → forward.


### Shinobi Lands

Original prompt: Use the linked Konoha village background to design a Naruto map with Konoha and neighboring Rain and Sand villages.

- Added a 65 × 51 region available from Willowmere's Universe Portal. Canal Road and Cedar Ridge link Konoha to Amegakure, and Windcut Pass leads to Sunagakure.
- Created a terrain sheet, gate and pipe sprites, plus four enterable sites. Ichiraku Ramen restores the party, and the portal by the Leaf Gate returns to Willowmere.
- Save V14 already records the map ID and tile position. The new area uses the existing exploration and dialogue systems.
- The 2D browser route check covered portal travel, all three villages, Cedar Ridge, the four interiors, healing, save reload and the return to Willowmere. The paper-arcade UI check passed.
- Repeated the route in the centered 3D view and inspected village and sluice captures. The higher centered camera cleared the gate on arrival.

### Wall Maria & Marley

Original prompt: Build an Attack on Titan map with a breach through Wall Maria, Titans outside, and a distant city called Marley.

- Added an 88 × 49 portal region with Garrison Square, a passable rubble breach, Titan territory, Paradis Landing, a ferry crossing, and Marley’s harbor and rail depot.
- Created original terrain, masonry, Titan and ferry art using the supplied references for the wall and roof palette. The Titans use existing combat and defeated-object save state. Two medics restore the party, and Titan defeats send the party to the Garrison Infirmary.
- The 2D browser test confirmed the breach is the only route on foot, the strait needs a ferry, Titan victory persists across reload, both ferries work, and the Marley portal returns to Willowmere. The paper-arcade UI check passed.
- The centered 3D browser run completed the route and verified both ferry directions. The defeat test verified recovery at the Garrison Infirmary and that the Titan remains available.

### Sprite builder headwear and weapons

- Tuck hairstyles under hoods and helmets while keeping the selected style in the fighter's look. Draw wraps over visible hair.
- Play a flying arrow from the bow's release frame and hold the recovery pose before replay. Pair the crystal gem with its staff shaft in the LPC kit.

### Digital World

Original prompt: Add Digimon as a Digital World destination.

- Added Boot Village, Packet Woods, Cache Cavern, Stackworks, and Core Spire. Boot Village offers free recovery, a partner choice between Agumon and Gabumon, and a portal to Willowmere.
- Added an optional Tentomon battle and two relay battles. Defeating Keramon and Infermon opens the Core Airlock and leads to Diaboromon. The partner and cleared encounters persist across reload.
- Built original terrain and environmental art and reused the existing Digimon card sprites.
- Browser verification covered both partners, the locked airlock, the two relay victories, Diaboromon, saved partner and Core state, and return to Willowmere. Checked the 2D playthrough and centered 3D exterior and cave route. The paper-arcade UI check passed.

### Demon Slayer, Seven Deadly Sins and Dragon Ball Z

Original prompt: Build Shibuya, a train and Infinity Castle for Demon Slayer, Britannia, Hell and battlefields for Seven Deadly Sins, and Earth, Namek, King Kai and Po House for Dragon Ball Z.

- Created original maps for Shibuya, the Mugen Train and Infinity Castle. The train encounter opens access to the castle, where shifting stairs lead to Akaza.
- Created Liones in Britannia, a battlefield, and Hell. Defeating the Demon Vanguard opens the Demon Realm gate.
- Created Earth’s Mount Paozu and house, Namek and King Kai’s Planet. The Namek path leads through Captain Ginyu to Frieza. Goku’s training is repeatable.
- Added three Universe Portal entries, return routes, recovery attendants, and encounter persistence. These campaigns reuse regular battle and save state.
- The 2D browser playthrough visited all ten locations, won the gated battles, returned from each campaign and reloaded the saved victories. Centered 3D checks covered Shibuya and the train, Earth, Paozu House, Namek and King Kai’s Planet. The paper-arcade UI check passed.

### Bleach · Hueco Mundo

Original prompt: Make a Bleach world with Hueco Mundo.

- Added the White Sands and Desert Refuge, the underground Forest of Menos, and Las Noches as a new Universe Portal destination.
- Added four encounters. The Menos Guardian unlocks Las Noches, and the Arrancar Sentry unlocks Aizen. Defeated encounters and access survive a reload.
- Created original white-sand terrain, quartz trees, blue lanterns, palace masonry, and Hollow sprites. Existing roster art supplies the Bleach cast.
- Verified all four battles, both gates, recovery, save reload and the return portal in 2D. Traversed the White Sands, the Forest and Las Noches with Ichigo in the centered 3D view. The paper-arcade UI check passed.

### Persona · Iwatodai to the Tartarus Summit

Original prompt: Spin up 5 agents to do 5 new maps (this one: the Persona campaign map, in the remaining universes plan order).

- Added Iwatodai, Tartarus and the Tartarus Summit as a Universe Portal campaign. The block in `js/anime_journeys.js` pushes its own campaign and area group, so it merges beside other campaigns in any order.
- Added seven encounters: a repeatable Akihiko training bout, the Magician Shadow (opens Tartarus), Cowardly Maya, Strega (opens the summit), an optional Reaper, Thanatos and the Nyx boss. Persona has no `cd_` art, so card fights borrow existing atlas or class sprites and the two Shadows are named fights.
- Tartarus is separate floor blocks joined by shifting stairs, like the Infinity Castle. Two original props (`persona_coffin`, `persona_moon`) are drawn in `js/anime_journey_art.js`.
- `tools/test_persona_campaign.js` walks every map from its spawn, stairs included; `tools/test_persona_campaign_browser.cjs` checks the portal, 2D and 3D drawing, the gates and the Nyx battle.
- Regional Arms rooms and commissions for all three maps in `js/region_services.js` (the services test counts every universe with a service room).
- Verification: 27 Node suites pass; 34 of 36 browser tests pass, and the two failures (landing settings, MHA `cave_door`) fail on main too. A Nyx play-through won, lost and auto-battled cleanly.
- Notes for next change: Persona card fights borrow `sprite`; swap them for `cd_` art when it lands. Nyx is the hardest campaign boss in the sim.

### Fairy Tail · Magnolia to Alvarez

Original prompt: Build the Fairy Tail campaign map (guild town, forest road with a mid-boss, the Alvarez Throne with Zeref).

- Added Magnolia, Magnolia Woods and The Alvarez Throne as a Universe Portal campaign. The block in `js/anime_journeys.js` pushes its own campaign and area group, so it merges beside other campaigns in any order.
- Added five encounters: a repeatable Guild Hall Brawl, a Forest Vulcan, Zancrow (opens the border), Invel Yura (opens the throne room) and the Dark Zeref boss. Fairy Tail has no `cd_` art, so they are named fights with existing atlas sprites.
- Reuses the Britannia field and Las Noches palace ground rows; no new art.
- `tools/test_fairy_tail_campaign.js` walks every map from its spawn; `tools/test_fairy_tail_campaign_browser.cjs` checks the portal, 2D and 3D drawing, the gate and the Zeref battle.

### Fullmetal Alchemist · Central City to the Gate of Truth

Original prompt: Spin up agents for new maps (this one: the Fullmetal Alchemist campaign from the remaining universes plan).

- Added Central City, the Xerxes Ruins and The Gate of Truth as a Universe Portal campaign, written as a self-contained block in `js/anime_journeys.js`.
- Added eight card fights: a repeatable Armstrong spar, Barry the Chopper, Lust (opens the train), Zampano, Scar, Kimblee (opens the circle), Father and the Truth boss. FMA has no fighter art, so each borrows a class or monster sprite.
- The desert oasis draws blue water (`waterBiome: 'coast'`), not the ember biome's lava.
- The desert uses the existing Ancient Egypt props: area scenery can name `egypt_pyramid`, `egypt_pillar` or `egypt_vase`, and the 2D view now draws them as the 3D view already did. No new tile art.
- `tools/test_fma_campaign.js` walks every map from its spawn; `tools/test_fma_campaign_browser.cjs` checks the portal, 2D and 3D drawing, the gate and the Truth battle.

### Universe Portal selection

Original prompt: Bring back the universe selector and show Teleport, Tales, Dungeon and the boss fight from the selected universe’s screen.

- Restored the selector with explored worlds and trials-only universes. The selected universe shows the map teleport, tower floors and level requirements, boss domain, trait status and Essence.
- Reconnected the existing boss domain, tower start, resume and end, and trait management. Exploration teleports and return portals still use their original warp destinations.
- Mapped the Seven Deadly Sins world to the existing 7ds trials and boss. The selector uses the full universe name.
- Verified at 390 × 844 and on desktop. Tested selection, level locks, a world round trip, entering a boss domain, starting Tale and Dungeon runs, resuming and ending a run, reloading saved progress, and opening trait management. The paper-arcade UI check passed.

### Quest dialogue compatibility

- The original quest dialogue is still on `main`. Boot Village’s Partner Guide now uses the same dialogue replies for partner selection and keeps the existing partner save key.
- Talking to the NPC you face takes priority over an investigation underfoot. Interacting while facing away still lets you investigate the site.
- Browser checks covered Willowmere and village quest conversations, the overlapping investigation, and selecting, declining, and revisiting the Partner Guide at mobile width.

### Battle entry sticker

- Restyled the battle entry as an offset paper sticker with a diagonal halftone stripe and an impact animation. Boss fights swap the accent colors, and reduced-motion mode holds the sticker still.
- Verified standard and boss titles on desktop, portrait, landscape, and a 320-pixel reduced-motion viewport. The sticker clears and the battle controls become available. The paper-arcade UI check passed.

### Learned trait switching

- Created fighters can equip Unbound and learned boss traits in Gear without spending Essence. The first boss trait still equips immediately. Additional boss traits cost 40 matching Essence to learn from level 20.
- Save v19 records learned trait names per created fighter and preserves the boss trait equipped in an older save.
- Verified Unbound and Solo Leveling on mobile, including Focus behavior, zero-Essence swaps, save reload, and the one-time cost for an additional trait. The battle simulation, paper-arcade browser suite, and Move Arms browser suite passed.

Latest request (2026-12-23, bigger portal worlds) — The worlds behind the portal are far too small beside Souls. Expand them, Demon Slayer first.

- **Implementation** — The Lamp Road: 11 new areas and 52 new fights for Demon Slayer (54 with the two that were there), and the shared system every later world will use. See the table in [the plan](docs/research/WORLD_EXPANSION_PLAN.md) for where the build differs from it. Also: near buildings fade when they would fill the lower 3D view, and Digimon's folder shows through the roof in front of it.
- **Saves** — No save fields of its own (v23 comes from PR #124). A save made before this work (`tools/fixtures/save_before_areas.json`) loads where it stood, with its clears.
- **Round 2** — Light's first review gave 72 of 95. Battle places, own boss pictures, a door in view of the arrival, a goal chip that leads in, tactics told first, half XP, a reordered road with short cuts, rock with ledges and growth, mill walls, and the small faults. Answers are under the review in the plan.
- **Round 3** — Round 2 scored 94. The balance tools now use a fighter's real class tier, and Ichibei's Teacher uses Intimidation in place of Stagger, so slow parties can pass. The Lady of the Ninth Shutter took Stagger. The Wick-Eater, the One Below and Ichibei have a little less health. A boss's panel says when the party is hurt.
- **Verification** — `node tools/test_world_areas.js`, `node tools/test_world_areas_browser.cjs` (three phone sizes, 2D and 3D) and `node tools/test_area_places_browser.cjs`.
- **Remaining issues** — No physical phone test. Light has not reviewed round 3. Three live world quest fights are much harder for untrained fighters above level 6 than their study says: see the end of the plan.
- **Notes for next change** — Do not start another world before the review. `node tools/area_balance.js` after changing a fight.
- **Godot impact** — Data and rules port as they are; props and the house kit need rebuilding. See [the port notes](docs/GODOT_PORT.md).


### Continue arcade

Added the desktop Continue cabinet, party overlay and v24 adventure turn checkpoints. Tested browser save integrity, position restore, settings return, mid-fight reload and retreat. Fixed a delayed boombox lookup during cabinet zoom.

Adventure selects creation or Continue from the local hero. Portrait phones use compact cards and landscape phones use the arcade. Abyss retains its separate entry and save.

Original prompt: Expand the landscape mobile arcade through the safe zones and focus the boombox on tap.
Removed horizontal insets and width cap on sideways touch screens. Tested the live player dialog, disc picker and return in Chromium touch emulation at 844x390 and 667x320 with a sparse asset checkout.
Follow-up: Replaced the dialog with an in-scene camera zoom to the shelf. Verified disc picker, Back, outside tap and restored full room bounds in touch emulation.
Mobile menu setting on current main dc7a12a plus local shelf zoom. Tested Simple, reload, Arcade, boombox and portrait at 667x320 and 844x390. Theatre uses a single mobile tile.
