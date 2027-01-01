# The original roster switch

**What this is:** the first part of step 5 of [`ORIGINAL_WORLDS.md`](ORIGINAL_WORLDS.md). The live game now reads the original fighter names and move names from the roster. It is a change of labels only: stats, classes, elements, affinities, traits, sprites and card ids are exactly as they were.

**What it is not:** the game is not original yet. The list under [Still borrowed](#still-borrowed) is long. Read it before telling anyone the borrowed material is gone.

## How it works

| Piece | What it does |
|---|---|
| `tools/build_original_roster.js` | Writes `docs/original_roster.csv` and now also `js/original_roster_data.js`. `--check` fails if either is stale |
| `js/original_roster_data.js` | Generated, plain data. `worlds`: old universe → `[world, chapter]`. `cards`: `"old name\|old universe"` → `[name, basic, special, ultimate, enhancer, trait]` |
| `AVEngine.applyOriginalRoster` (`js/engine.js`) | Lays the data over `AVVS.cards` once, the first time the cards are read |
| `D.universeName`, `D.universeWorld` (`js/data.js`) | An old universe key reads as its chapter ("Naruto" → "Gloamwood") and its world ("Siegelings") |
| `AVEngine.cardName(card or id, universe)` | The name a player reads |
| `AVEngine.adoptOriginalNames(fighter)` | Moves one saved fighter or battle unit to the new names |

**A card's `n` and `u` did not change.** They are the card's id. Saves, sprites (`cd_<n>`, `pk_<n>`), missions, Abyss floors, bosses, traits, universe progress and the roster tool itself all look cards up by them. What changed on each card:

- `dn`: the original name. `dw`, `dch`: world and chapter.
- `m[i][0]` and `e[0]`: the move names are replaced in place. `om` keeps the four old ones, so saves can be matched.

**Rule for new code:** show `E.cardName(card)` and `D.universeName(key)`. Never print `card.n`, `card.u`, `ch.card` or `ch.universe`.

The tool does not load `js/original_roster_data.js`, so it always reads the borrowed names it needs to avoid. Node tests that do not load the file see the old names, as before. `tools/simulate.js` loads it, to match the live game.

## Saves

Save version **v26**. `migrate()` in `js/game.js` runs `adoptOriginalNames` on every roster fighter, on the units of a battle checkpoint, and renames the attack of a summon built from a card.

- A fighter whose name was the card's old name takes the new name. A name the player typed is kept.
- Signature moves and `cardMoves` are matched by slot and old name. Taught and generated moves are not touched.
- `card`, `universe`, ids, levels, gear and progress do not change.
- A saved Abyss run is moved the same way each time it is restored (`AVAbyss.restore`). It only matches old names, so it needs no version of its own.

## What now shows original names

- **Premade picker:** world list (chapter names; search finds a chapter by its name or its world, and no longer by the borrowed name), fighter name, the two neighbours in the carousel, search, move list, details panel, preview.
- **New fighters:** a premade hero, a hired or recruited card fighter, an Abyss fighter.
- **Party menu, battle, results, logs:** they print the fighter's own `name` and its moves, so they follow.
- **Foes built from cards:** wild card foes, mission foes, Tale and Dungeon foes, Abyss foes, rift and universe bosses. A boss whose record used the old name, or a short form of it, gets its card's new name: the 27 chapter bosses of `ORIGINAL_WORLDS.md`.
- **Mission board:** the foe list and the "shrugs off physical hits" tip.
- **Universe labels through `D.universeName`:** universe tags on fighters and bosses, the portal and universe select screens, the trait panel heading, gear and summon universe labels, the Codex trait list, the "trait earned" messages.

## Still borrowed

Checked by searching `js/` and `index.html` for a sample of old names (Naruto, Goku, Luffy, Pikachu, Sasuke, Tanjiro, Saitama, One Piece, Dragon Ball, Pokemon, Hidden Leaf, Konoha, Rasengan, Kamehameha). This is a list of kinds of places, not a count of every line.

### Looks

- **Every sprite.** `assets/sprites.json` still holds 379 `cd_` card sprites and 154 `pk_` creature sprites, drawn as the original characters, plus the `uni_` universe faces. A renamed fighter still looks like the character it was. Credits: `assets/franchise-credits.json`, `assets/pokemon-credits.json`.
- **Sprite data named after characters:** `js/lpc_named_data.js`, `js/lpc_universe_data.js`, `js/lpc_cast_data.js`, and their tools (`tools/named_looks.js`, `tools/build_named_sprites.js`, `tools/build_franchise_sprites.py`, `tools/build_pokemon_sprites.py`).
- **Premade card and universe tiles:** `START_CARDS.premade.trio` (`cd_Goku`, `cd_Luffy`, `cd_Roronoa Zoro`) and the `sprite` of every `UNIVERSE_SELECT` entry in `js/data.js`.

### Names the player still reads

- **Traits.** Trait names and descriptions in `js/traits.js` ("Substitution · Hashirama Cells · Chakra Control"). The roster's new trait for each card (the sixth value of each row) is **not applied**: a fighter still has its old universe's trait. Applying it changes balance, so it needs its own change and its own simulator run.
- **Arms, titles and summons:** 4,658 arms, 917 titles and 338 summons in `js/vs_data.js`, with their ability names. A summon won from a card is still called "<old name> Bud"; that name is its key in the save.
- **Bosses:** `domain` and `intro` text of each universe boss (`AVVS.bosses[].desc`), and boss gear names.
- **A foe a template names itself:** any `makeEnemy({ card, name })` whose `name` is not the card's old name or a short form of it keeps that name. The campaign area files are full of these.
- **Missions:** 775 mission titles and their story text in `js/scenario_data.js`. Only the foe list was switched.
- **`UNIVERSE_SELECT[key].name`** in `js/data.js` is still the borrowed name. It is only read when the roster file is not loaded.
- **Portal destinations** in `js/game.js` (about line 6386): "Konoha, Hidden Rain and Hidden Sand", the Pokemon and other region names and details.
- **Universe keys printed raw** wherever code still shows `.u` or `.universe` without `D.universeName`. The ones found were switched; not every screen was opened.

### Places and story

- **Campaign areas and journeys:** `js/areas_naruto.js`, `js/areas_one_piece.js`, `js/areas_demon_slayer.js`, `js/anime_journeys.js`, `js/anime_journey_art.js`, `js/shinobi_region.js`, `js/shinobi_operations.js`, `js/shinobi_art.js`, `js/pokemon_region.js`, `js/digital_world.js`, `js/souls_journey.js`, `js/souls_overworld.js`, `js/wall_maria.js`: map names, fight names, dialogue, foes named by card id.
- **Story text:** `js/rift_scenes.js`, `js/sister_scenes.js`, `js/campaign_beats.js`, `js/world_quest_data.js`, `js/world_quests.js`, `js/region_services.js`, `js/secret_rooms.js` (move names such as Rasengan and Kamehameha), `js/unbound.js`, `js/town_talk.js`.
- **Universe progression:** the universe keys themselves, `EXTRA_BOSSES` and the biome table in `js/universe_progression.js`.
- **`index.html`:** no borrowed fighter or universe name was found in the sample search. Not read line by line.

### Under the surface

- **Ids.** `card.n`, `card.u`, `ch.card`, `ch.universe`, `S.rifts`, `S.universeProgress`, gear names and sprite keys are the borrowed names, in the code and in every save. A player does not see them, but they are in the repository and in save files. Changing them is a second, larger migration.
- **Rules keyed on a universe:** `js/engine.js` still says `u.universe === 'Digimon'`, `'Soul Eater'`, `'Chainsawman'`; `js/game.js` has `'Naruto'` and `'Pokemon'` checks.
- **Docs and tools** name the borrowed universes throughout (`docs/`, `tools/`, test names).

## Checks

- `node tools/test_original_roster.js`: every borrowed card is renamed, no stat or id moves, 80 seeded card battles end exactly as they did with the old names, old fighters move across.
- `node tools/test_original_roster_browser.cjs` (serve on 8765 first): picker, new hero, party menu, and a v25 save on Continue.
- `node tools/build_original_roster.js --check`: the CSV and the data file match the tool.

## Next

1. Open each screen with the roster on and switch what still prints an id: Abyss shop and recruit rooms, the Codex, the journal, win spin, hire list.
2. Decide whether to apply the roster traits; that is a balance change.
3. Rename arms, titles and summons the same way (the plan keeps plain names such as "Laser Beam").
4. Sprites, then story text and places, chapter by chapter.
5. Last: move the ids themselves, and add the check that fails if a borrowed name comes back.

## Godot

`js/original_roster_data.js` is plain JSON-shaped data and `applyOriginalRoster`, `cardName` and `adoptOriginalNames` are pure, so the port loads the same file and runs the same save step.
