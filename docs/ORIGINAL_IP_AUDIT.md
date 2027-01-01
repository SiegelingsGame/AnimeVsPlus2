# Original IP audit

What is still borrowed from other franchises, where it is, and the order to remove it in. Plan: [`ORIGINAL_WORLDS.md`](ORIGINAL_WORLDS.md).

- **Measured at** commit `432ac83` with `node tools/audit_borrowed.js`. Run it again for today's numbers; this page is a snapshot.
- **Gate:** `node tools/test_original_ip.js` passes today. `STRICT=1 node tools/test_original_ip.js` fails until nothing is left, and is the check to require before the redesign ships.

## Headline numbers

**84,416 matches in 685 files.** A match is one whole-word use of a borrowed card name, move name, universe name or a distinctive word from a card name.

| Category | Matches | Files |
|---|---:|---:|
| Card data | 14,190 | 10 |
| Move names | 10,195 | 34 |
| Universe and region code | 1,654 | 24 |
| Scenario and quest text | 9,659 | 15 |
| UI text | 472 | 15 |
| Asset files (names, atlas keys, credits) | 39,963 | 547 |
| Docs | 8,247 | 26 |
| Tools and tests (file names only) | 36 | 36 |

By kind of term: card names 57,440, universe names 15,126, move names 10,777, single distinctive words 1,073.

**Most of it is generated.** Nine exported or generated files hold 78,276 of the matches (93%). Replacing their source and rebuilding removes them without hand edits:

| File | Matches | Written by |
|---|---:|---|
| `js/vs_data.js` | 20,259 | `tools/build_vs_data.py` from the Discord game's database exports |
| `assets/sprites.json` and `assets/sprites.js` | 18,596 each | `tools/build_assets.py`, `build_pokemon_sprites.py`, `build_franchise_sprites.py` |
| `data/scenarios/PCGPROD_SCENARIO_HOUSE_HALL.json` | 6,262 | the Discord game's export, kept as the source |
| `docs/sprite-roster.jsonl` | 5,546 | a roster listing |
| `js/lpc_named_data.js` | 3,568 | `tools/build_named_sprites.js` |
| `js/scenario_data.js` | 3,302 | `tools/build_scenario_missions.py` |
| `assets/franchise-credits.json`, `assets/pokemon-credits.json` | 1,843 and 304 | the two sprite builders |

The hand-written remainder is about 6,100 matches in 676 files. 591 of the matches are file names, counted once per file.

### Top 15 files

| # | File | Matches |
|---:|---|---:|
| 1 | `js/vs_data.js` | 20,259 |
| 2 | `assets/sprites.js` | 18,596 |
| 3 | `assets/sprites.json` | 18,596 |
| 4 | `data/scenarios/PCGPROD_SCENARIO_HOUSE_HALL.json` | 6,262 |
| 5 | `docs/sprite-roster.jsonl` | 5,546 |
| 6 | `js/lpc_named_data.js` | 3,568 |
| 7 | `js/scenario_data.js` | 3,302 |
| 8 | `assets/franchise-credits.json` | 1,843 |
| 9 | `js/anime_journeys.js` | 766 |
| 10 | `docs/research/WORLD_QUESTS_STUDY.md` | 649 |
| 11 | `progress.md` | 541 |
| 12 | `README.md` | 335 |
| 13 | `js/data.js` | 328 |
| 14 | `docs/DEPLOY_LOG.md` | 319 |
| 15 | `assets/pokemon-credits.json` | 304 |

## What the audit can and cannot see

- **It reads words, not pictures.** A sprite that is renamed still shows the same character. Group (c) below lists the art by where it came from, which is the only reliable test.
- **Terms come from the data:** the 1,655 cards outside the Siegelings (as `tools/build_original_roster.js` counts them), their move and enhancer names, the 34 universe names, and 39 hand-listed franchise words such as place names and short forms (`EXTRA` in the tool).
- **Everyday words are not looked for on their own.** 83 one-word card names (Power, King, Near and so on), 256 one-word move names and 469 words from longer names are skipped. `node tools/audit_borrowed.js --skipped` lists them. Those cards are still removed with the card data; the risk is a line of dialogue that uses such a name alone.
- **Arms, titles and summons are left out by default.** `--gear` adds their names: 13,424 more matches, 97,064 in all. The plan keeps plain ones such as "Laser Beam", so this number overstates the work.
- **Not scanned:** the contents of `tools/` (file names only), the two `baseline` columns of `docs/original_roster.csv`, this page, git history, and the inside of images, audio and video.

## (a) Whole files that are one franchise's content

Fold each into its chapter, or remove it. 22 hand-written script files (about 6,600 lines, 1,955 matches), three generated ones, one data export and 36 tests.

| File | Lines | Matches | Note |
|---|---:|---:|---|
| `js/anime_journeys.js` | 1,571 | 766 | The per-universe campaigns. The largest hand-written block |
| `js/anime_journey_art.js` | 303 | 12 | Their art |
| `js/world_quest_data.js` | 1,126 | 122 | World quests per universe |
| `js/rift_scenes.js` | 413 | 34 | Scenes inside the universes |
| `js/sister_scenes.js` | 232 | 30 | The sister's memories, set in four universes |
| `js/region_services.js` | 215 | 126 | Service rooms per universe |
| `js/universe_progression.js` | 217 | 41 | The universe list and its unlock rules |
| `js/scenario_quests.js` | 97 | 97 | Mission boards per universe |
| `js/souls_journey.js`, `js/souls_overworld.js` | 251, 114 | 168, 55 | |
| `js/pokemon_region.js` | 217 | 28 | |
| `js/shinobi_region.js`, `shinobi_operations.js`, `shinobi_art.js` | 232, 144, 50 | 21, 4, 4 | |
| `js/wall_maria.js`, `js/wall_maria_art.js` | 196, 67 | 38, 3 | |
| `js/digital_world.js`, `js/digital_art.js` | 183, 44 | 15, 0 | The art file has no match but belongs with the region |
| `js/areas_demon_slayer.js` | 371 | 179 | The plan calls its areas (the Lamp Road) original: rename and read through |
| `js/areas_one_piece.js` | 365 | 126 | Same: the Late Round's islands |
| `js/areas_naruto.js` | 180 | 47 | Same: the Five Bells |
| `js/lpc_universe_data.js` | 8 | 43 | Generated |
| `js/scenario_data.js`, `js/lpc_named_data.js`, `js/vs_data.js` | generated | 27,129 | See the table above |
| `data/scenarios/PCGPROD_SCENARIO_HOUSE_HALL.json` | 595 KB | 6,262 | Not loaded by the page; only the build tool reads it |
| 36 files in `tools/` | | 36 | 34 tests named after a universe, `shinobi_audit.js`, `build_pokemon_sprites.py` |

**Order:**
1. Card, mission and named-sprite data, through the build tools (`vs_data.js`, `scenario_data.js`, `lpc_named_data.js`). Everything else reads these.
2. The three `areas_*` files: the content is already ours, so this is a rename and a read-through.
3. `universe_progression.js`, `region_services.js` and `scenario_quests.js`, which hold the universe list the other files key on.
4. The region files (`souls_*`, `pokemon_region`, `shinobi_*`, `wall_maria*`, `digital_*`), one chapter at a time, with their tests.
5. `anime_journeys.js`, `world_quest_data.js`, `rift_scenes.js` and `sister_scenes.js`: the most text to rewrite.

Not checked here: which of these the five-worlds code still depends on. `tools/test_bastion.js` uses `AVShinobi`, so at least one does.

## (b) Shared files with borrowed strings to replace

51 script, style and page files, 824 matches.

| File | Lines | Matches | What they are |
|---|---:|---:|---|
| `js/data.js` | 2,076 | 328 | Universe names as table keys (traits, music, unlocks, move pools); 8 recruits' `universe` field |
| `js/game.js` | 9,342 | 137 | 73 are the creature universe's name in sprite and capture code; the rest are region names |
| `js/traits.js` | 473 | 56 | Trait names and text per universe, including the one "quirk" |
| `js/world.js` | 2,016 | 46 | Region ids and map names |
| `js/engine.js` | 2,474 | 26 | A few universe-specific rules and old move names |
| `js/pfx_data.js` | generated | 40 | Trait effect ids named after universes |
| `js/world_quests.js`, `js/secret_rooms.js` | 311, 103 | 19, 19 | |
| `js/roster_bodies.js`, `js/custom_sprites.js` | 663, 367 | 15, 13 | Looks keyed by card name |
| `index.html` | 201 | 9 | Script tags of the region files |
| `js/explore.js`, `js/battle3d.js`, `js/render.js` | | 8, 7, 5 | |
| `js/campaign_beats.js`, `js/unbound.js`, `js/town_talk.js` | | 6, 4, 3 | The sister's four postmarks, and stray lines |
| 33 more files | | 1 to 11 each | `node tools/audit_borrowed.js --all` |

**Order:** `js/data.js` first, because its keys are what the others look up; then `js/traits.js` and `js/engine.js` (run `node tools/simulate.js 1 20` after each); then `js/game.js` and `js/world.js`; then the rest in any order. Changing a universe key changes save data, so do it with the save migration in step 5 of the plan.

**The recruits.** `AVData.RECRUITS` has 69 entries. Their names, blurbs and lines hold no borrowed name. Eight still have an old universe in their `universe` field: kaede, brakk, lumi, riko, vex, garrow, onimaru and seren. The gate counts these and fails on them only in STRICT.

## (c) Assets that depict or name borrowed characters

`assets/` is 312 MB in 7,835 files.

| Asset | Size | Files | Finding |
|---|---:|---:|---|
| `assets/sprites.png` with `sprites.json`, `sprites.js` | 2.0 + 1.8 + 1.8 MB | 3 | One atlas. 154 creature sets and 379 fighter sets are borrowed, by `ATTRIBUTION.md`'s own account: resized frames from fan sprite sites and game rips. The json holds 23,392 frame keys for them (`pk_`, `pa_`, `cd_`, `fa_`). The plan says delete, not recolour |
| `assets/lpc/named/` | 21 MB | 478 | One sheet per named character in ten universes, in folders named after them. Built from LPC parts by `tools/build_named_sprites.js`, so the pixels are LPC art, but each is dressed to look like a known character |
| `assets/franchise-credits.json`, `assets/pokemon-credits.json` | 124 KB, 300 KB | 2 | Credits for the atlas rows above. They go when the rows go |
| `assets/pfx/pf-trait-*.png` | 0.2 MB | 25 | Trait effects named after universes. Baked from code by `tools/build_pfx.js`; the art is abstract, so a rename may be enough. Not checked by eye |
| `assets/shinobi-tiles.png`, `maria-tiles.png`, `digital-tiles.png`, `digital-tiles-glow.png`, `campaign-tiles.png` | under 1 MB | 5 | Generated terrain. `ATTRIBUTION.md` says two were drawn with reference to another game's background and to supplied franchise references. Named after regions that go |
| `shots/named-sprites/`, `shots/kratos-axe/` | 8.3 MB, 0.05 MB | 23, 2 | Screenshots of the named sprites. Not loaded by the game |
| `assets/video/` | 155 MB | 11 clips, 11 stills | Named by class match-up. One still was looked at and shows an armoured swordsman that does not obviously match a known character. The clips were not watched. Origin not stated anywhere |
| `assets/music/` | 71 MB | 17 | Generic titles. Origin and licence not stated anywhere |

Not flagged, and believed to be ours or freely licensed: `assets/lpc/kit/` (6,768 files, 28 MB) and `assets/lpc/cast/` (LPC, credited), `assets/siegelings/`, `assets/people/`, the Kenney tile sheets, `assets/fx/`, `assets/expansion/`, `assets/battle-vfx/`, `assets/egypt/`.

**Order:** the atlas rows first (the largest borrowed set, and the one with non-commercial terms); then `assets/lpc/named/` together with `js/lpc_named_data.js`; then the trait effects and region tiles as their universes are renamed; then `shots/`. Video and music need an answer from the owner, not a rebuild.

## (d) Looks borrowed but is generic

- **Ordinary move names.** Sneak Attack, Critical Strike, Rapid Fire, Lightning Bolt, Shield Bash, Double Strike, Basic Attack, Time Stop, Mana Burst and the like are old move names, so they match, but no franchise owns them. They account for most of the 10,195 move matches outside the card data. The roster tool forbids reusing them for new moves; that is a house rule, not a rights question.
- **12 files in `assets/fx/`** (`arcane-time-stop.png`, `melee-sword-slash.png` and so on) match for the same reason. They are from the MIT-licensed pixelfx set.
- **Names from myth.** Zeus, Hades, Poseidon, Medusa, Cerberus, Fenrir, Lancelot, Gilgamesh, Excalibur and similar are public-domain names that are also borrowed cards. The name is free to use; the card's look and moves are not.
- **Universe names that are ordinary words.** Souls, Fate, Persona, Overlord, Bleach and Titan are only counted with a capital letter or in a file name. Some of those matches will be ordinary sentences.
- **"Shinobi", "Chakra", "Digital World".** Common words, but used here as the labels of regions built for one franchise. Counted; whether to keep the words is a judgement.
- **`docs/original_roster.csv`** has 4 matches in its new columns: four new move names contain an old one (Rumbling, Ice Fang, Gravity Singularity, Dark Crossing). Probably chance.
- **The lore pages** (`MAGIK_LORE`, `RIFTERS_LORE`, `SINNERS_LORE`, `SUPERCITY_LORE`, `UNBOUND_STORY`) have 3 matches between them: `UNBOUND_STORY.md` names an old universe twice, and `MAGIK_LORE.md` has one old card name on line 64. `ORIGINAL_WORLDS.md` has 36, which is its mapping table and is meant to.
- **"Crown Rift"** is this game's own mode name and is not counted. Its 64 cards are borrowed characters and are.

### The owner's names that collide with an old one

The audit lets these through (`OWN_TERMS` in the tool). Each is worth a look:

| Ours | Collides with | Where |
|---|---|---|
| Aurelion, the last Unbound boss | An old card whose name starts with the same word | Unsure whether the boss was named after it |
| Final Hour, a Sinners trait | An old move name | `js/traits.js` |
| Mr. Pell, Rifters | A one-word old card name | `js/five_scenes.js` |
| Squire Nia, Ele (the owner's Siegelings squire) | A one-word old card name | `js/five_worlds_data.js`, `js/data.js` |
| Rill, Willowmere | A word in an old card's name | `js/willowmere_quests.js` |
| Titan and Iron Fist, two of Super City's ten kinds (owner, 2027-01-01) | An old universe's short name; an old move name (and the game's own Brawler subclass) | `js/five_worlds_data.js`, `js/five_scenes.js`. With `titan` let through, a bare "Titan" in old content is no longer counted; the universe's full name still is |
| The recruit `mk_ezrael` | One letter away from an old card name; not caught by the audit | `js/data.js` |

## The game's own name, title art and logos

Someone should decide these; the audit cannot.

- **The name.** The page title, web-app manifest and logo say "AnimeVs Adventure", and the README calls the battle system "ANIME VS+". The README also says the rules were adapted from a Discord game of nearly the same name, and `js/vs_data.js` is built from that game's database exports. Unless the owner also owns that project, the name and the rules' origin are shared with it. Unsure which is the case.
- **The word "Anime"** in the title describes a genre of other people's work. Once the content is original, consider whether the title should still say it.
- **Logo and icons.** `assets/animevs-logo.png` (2.5 MB), `animevs-title-logo*` (three files, 2.9 MB), `animevs-heroine.png` (2.3 MB), five `animevs-icon-*.png` and the three favicons. The title logo is a wordmark with stars and shows no character. No file says who made any of them or how.
- **Title screens.** 12 `title-town-*.webp` and the two `arcade-aisle` images. Origin not stated.
- **File names.** Renaming `animevs-*` assets also means updating `index.html`, `manifest.webmanifest`, the README and the cache tags.

## `assets/ATTRIBUTION.md` against what is in `assets/`

**Stated, with a source and a licence:** the Kenney tile sheets (CC0), the base `sprites.png` atlas (CC0, AI-generated set), `assets/lpc/` class sprites, `lpc/kit/` and `lpc/cast/` (LPC, with `CREDITS.csv` and `AUTHORS.txt`), pixelfx effects (MIT, licence file in `assets/fx/`).

**Stated, with terms that limit use:**

| Asset | Stated terms |
|---|---|
| 154 creature sprite sets in the atlas | Non-commercial with attribution; characters belong to their rights holders |
| 379 fighter sprite sets in the atlas | Fan sites and game rips; "private or non-commercial use", and several sources name no licence at all |
| Modern Interiors rugs and shop furniture in `assets/expansion/` | Non-commercial only; the file says to replace or relicense before a commercial release |
| Pixel Art Ancient Egypt in `assets/egypt/` (4 files) | "The supplied archives contain no license text" |
| AW VFX and Super Pixel Effects sheets | Game use allowed; attribution requested; no redistribution as a pack |

**No source or licence stated:**

| Asset | Size | Files |
|---|---:|---:|
| `assets/video/` | 155 MB | 22 |
| `assets/music/` | 71 MB | 17 |
| `animevs-logo.png`, `animevs-title-logo*`, `animevs-heroine.png`, `animevs-icon-*` | 8.7 MB | 10 |
| `title-town-*.webp` | 0.7 MB | 12 |
| `arcade-aisle.png`, `arcade-aisle-portrait.webp` | 2.4 MB | 2 |
| `assets/lpc/named/` | 21 MB | 478 |
| `assets/siegelings/` | 0.6 MB | 17 |
| `assets/people/` | under 0.1 MB | 6 |
| `assets/pfx/` | 1.4 MB | 200 |
| `assets/battle-vfx/` | 0.1 MB | 16 |
| `campaign-tiles.png` | | 1 |
| Root `favicon.ico`, `favicon.svg`, `favicon-32.png` | | 3 |

Some of these are probably covered and only missing a line. The build tools suggest `lpc/named/` is LPC art (so it needs the LPC credits), `pfx/` and `people/` are drawn by this project's own tools, and `battle-vfx/` and `assets/fx/` hold the effect packs the file names by pack but not by folder. The file should say so. Video, music, the logos and the title screens have nothing to go on.

## Recommended order of work

1. **Generated data.** Switch the card, mission and named-sprite data at the build tools. 9 files, 78,276 matches.
2. **Atlas rows and named sheets.** Delete the borrowed sprite rows and `assets/lpc/named/` as the new looks land. 483 files, about 25 MB.
3. **Shared keys.** `js/data.js`, then `traits.js`, `engine.js`, `game.js`, `world.js`, with the save migration. About 600 matches in 5 files, 16,400 lines.
4. **Franchise files, chapter by chapter.** Group (a): 22 files, about 6,600 lines, with their 34 tests.
5. **The remaining shared files.** 46 files, about 230 matches.
6. **Docs.** `README.md` (335), `progress.md` (541), `docs/DEPLOY_LOG.md` (319), `docs/AI_MEMORY.md` (102), `docs/GODOT_PORT.md` (59) and 12 files in `docs/research/` (1,249). The deploy log and research notes are history; decide whether to rewrite, archive or delete them.
7. **Owner decisions.** The name, logos, title screens, video and music.
8. **Turn STRICT on** in the preflight, and add the missing lines to `ATTRIBUTION.md`.

Old versions stay in the repository's history whatever is done here.

## Godot

Nothing here changes the port. The audit and the gate are Node tools that read files and write nothing.
