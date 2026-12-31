# Original sprites for the card roster

Part of [`ORIGINAL_WORLDS.md`](ORIGINAL_WORLDS.md): every fighter gets a look that belongs to us. This page covers the pictures. Names and moves are handled separately.

**Status:** every person in the roster (1,460 of 1,655 cards) has an original look, generated and checked. The game can draw them, in battle and in menus, behind one switch. **The switch is off**, so nothing changes for players yet. The 195 creatures have no original art; the proposal for them is at the end.

![Forty generated fighters](img/original-looks-sheet.png)

*Forty of the 1,460, standing and mid-attack. Redraw with `node tools/original_looks_sheet.cjs` (server running).*

## How a card gets its sprite today

A card is drawn by the key `cd_<card name>` (`cardSprite` in `js/game.js`); Pokémon use `pk_<name>` and Siegelings `sg_<id>`. `AVRender.has(key)` accepts a key from any of three places, and `AVRender.sprite` tries them in this order:

1. **An LPC sheet**, found through `AVLpcAlias[key]` (`js/lpc_sprites.js`).
2. **A sprite drawn in code**, registered with `AVCustom` (`js/custom_sprites.js`, `js/roster_bodies.js`, `js/creatures_hd.js`, `js/animated_cast.js`).
3. **An atlas frame** in `assets/sprites.png` (`assets/sprites.json`).

If none has the key, the card falls back to its class sprite, `cls_<CLASS>`.

Counted in the running game over all 1,655 roster cards:

| Path | Cards | People | Creatures | What the picture is | Borrowed? |
|---|---|---|---|---|---|
| Atlas frame `cd_*` (`assets/sprites.png`, from `tools/build_franchise_sprites.py`) | 380 | 353 | 27 | Sprites of the characters themselves, taken from fan sites and games. Sources in `assets/franchise-credits.json` | **Yes, the art itself.** Several sources allow private or non-commercial use only |
| Atlas frame `pk_*` (`tools/build_pokemon_sprites.py`) | 154 | 0 | 154 | PMD Sprite Repository frames. Sources in `assets/pokemon-credits.json` | **Yes, the art itself.** Non-commercial licence |
| Named LPC sheet (`js/lpc_named_data.js`, `assets/lpc/named/`, looks in `tools/named_looks.js`) | 476 | 476 | 0 | Sprite-builder parts (LPC art, ours to use with credit) arranged to look like the named character | **Yes, the design.** The parts are free; the likeness is not |
| Drawn in code (`js/roster_bodies.js`) | 3 | 3 | 0 | Cerberus, Statue Of God, Tank Shadow: beast bodies drawn for this game | No. The art is original; only the names are borrowed |
| No card art: class sprite `cls_<CLASS>` (`js/lpc_data.js`) | 642 | 628 | 14 | A generic LPC fighter of the card's class | No, but 642 cards share ten pictures |
| **Total** | **1,655** | **1,460** | **195** | | **1,010 cards show a borrowed character** |

Outside the roster: the 17 Siegelings use their own sheets (`js/siegeling_sprites.js`, `assets/siegelings/`) and the Training Dummy uses a class sprite. Neither changes.

By old universe: One Piece 118 of 120 on atlas frames; Naruto 52 of 102; Bleach 41 of 117; Dragon Ball Z 49 of 70; 7ds 31 of 48; Digimon 27 of 28; Black Clover 18; Demon Slayer 17 (the other 26 named); My Hero Academia 12; Attack On Titan 11; Chainsawman 4. Named LPC sheets: Souls 121, League Of Legends 65, One Punch Man 62, Jujutsu Kaisen 60, Fairy Tail 57, Full Metal Alchemist 36, Death Note 26, Demon Slayer 26, God Of War 22, Hitman Reborn 1. Everything else is on class sprites.

Other files asked about:

- `js/lpc_universe_data.js`: 16 faces for Select A Universe (`uni_*`), each the main character's costume. Borrowed designs; not card sprites. They go when the universe list does.
- `js/lpc_cast_data.js`: townspeople, enemies, bosses and recruits of Unbound. Original.
- `js/custom_sprites.js`, `js/animated_cast.js`, `js/creatures_hd.js`: code-drawn monsters, animals and NPC variants. Original.

## People and creatures

`docs/original_roster.csv` marks a card `creature` only when its whole old universe was creatures:

| Kind | Cards | Where |
|---|---|---|
| Person | 1,460 | all 27 chapters |
| Creature | 195 | Anchors / Beastlands 167, Rifters / The New Site 28 |

165 of the people have the class Monstrosity (The Scour 29, Longshade 18, Fangspire 15, The Fringe 13, Pardon 11, Veris 11, The Ribs 9, Blackwater 7, Gale High 7, Thirtyfield 6, and 39 across fourteen other chapters). The generator makes them monster folk: four in five get a non-human head from their world's list (orc, boar, lizard, skull, zombie, android and so on), big builds and often an odd skin. Decide later whether some of them should be true beasts instead; if so, mark them `creature` in the roster tool and they join the list below.

## What was built

| File | What it is |
|---|---|
| `tools/build_original_looks.js` | The generator. Pure Node, no `Math.random`. `--check` and `--stats` |
| `js/original_looks_data.js` | Its output: `AVOriginalLooks = { enabled, looks }`, one look per person, keyed `<old card name>|<old universe>` like the roster, with the new `name` and `cls`. Loads in Node |
| `js/original_looks.js` | Presentation only. Draws the looks in the game when the switch is on |
| `tools/original_looks_sheet.cjs` | Contact sheet, drawn by the game's own sprite code |
| `tools/test_original_looks_browser.cjs` | Switch off, switch on, and a battle |

### How a look is chosen

Nothing about the old character is read except its name and universe, and those only seed the draw. The look comes from what the new fighter owns:

| From | Decides |
|---|---|
| Class | Weapon (`WEAPONS`), how heavily it dresses (`WEIGHT`), build and height |
| Move elements | Clothes, eye and sometimes hair colour (`ELEMENTS`). A Gun, Sword or Ranged move changes the weapon list; some elements suggest a weapon (Water a trident, Death a scythe) |
| Tier and role | Capes for tier 8 and up and bosses, none for most of tiers 1 to 3; bosses stand taller; metal goes from iron to gold |
| World | The cut of the clothes, the non-human heads and skins, the plain colours (`WORLDS`) |
| Chapter | Its own additions, used half the time (`CHAPTERS`): seafarers in Blackwater, knights in Thirtyfield and The Scour, suits in Pardon, school clothes in Gale High |
| New name | The body, in the three worlds whose names are people's names |

Each part has its own seeded draw, so editing one table moves only that part of each fighter. All 1,460 looks differ, and differ at a glance (body, head, hair, hat, top, cape, legs, weapon and four colours). A fighter whose draw is taken is drawn again.

**Staying original.** `TOO_CLOSE` in the tool lists 22 whole silhouettes we will not hand out, such as a straw hat with a red top and shorts, or an orange gi with black spikes. Seven draws landed on one and were redrawn. `--check` fails if any look matches. Add to the list whenever a sheet reminds you of someone. The joke Santa hat is never used.

### The switch

`ENABLED` at the top of `tools/build_original_looks.js` is written into the data as `AVOriginalLooks.enabled`. To turn it on: set it to `true`, run the tool, bump `?v=looks1` on both script tags in `index.html`.

For one visit, `?originalLooks=on` or `?originalLooks=off` in the address overrides it.

With the switch on, `js/original_looks.js` puts a getter on `AVLpcAlias` for each person's `cd_` key (old name and new name). Because LPC sheets are tried first, that wins over the atlas frame and the named sheet without removing either, and no other file had to change. The look is dressed in the browser by `js/lpc_custom.js` when its key is first used:

1. At once, the class sprite stands in. The old card art is never shown.
2. A moment later, the standing figure: enough for icons, lists and portraits. Icons made with `pxIcon` are repainted.
3. When a clip other than standing is first asked for, the whole animated sheet. The latest 32 are kept.

Creatures have no getter and keep their sprite.

**Why it is off.** The plan shows players the change in one step, with the names. Three browser tests also assert today's art and fail with it on: `test_named_sprites_browser.cjs` (named sheets), `test_premade_card_browser.cjs` (atlas icons) and probably others that look for a `cd_` atlas frame. Retire or rewrite them at the flip.

**Known limits with it on.**

- Two cards are both called King (7ds and One Piece). The key `cd_King` has always been shared; the 7ds one gets it.
- A fight that names its own sprite (`sprite: 'cls_…'` or `'en_…'` in `js/anime_journeys.js`) keeps that sprite.
- `AVRender.portrait` draws once, so a portrait asked for in the first moment shows the class sprite until it is made again.
- A look takes about a second to dress on a slow machine. Baking removes this (next section).

## What remains

1. **Review the sheet.** Look at more of them: `node tools/original_looks_sheet.cjs out.png 200`. Tune the tables, or pin a look by hand (add a `KEEP` table to the tool, as the roster tool has for names).
2. **Bake before the flip, or before Godot.** `tools/build_named_sprites.js` already bakes looks to PNG with `js/lpc_custom.js` on `tools/node_canvas.js`. Point it at `js/original_looks_data.js` and it writes one sheet per fighter with ordinary `AVLpcAlias` entries. Named sheets are about 44 KB each, so 1,460 is about 65 MB; bake a chapter at a time. Once baked, `js/original_looks.js` is not needed.
3. **Flip the switch** together with the names, and fix the tests above.
4. **Delete the borrowed art** (step 6 of the worlds plan): the `cd_*` and `pk_*` rows of `assets/sprites.png` with `tools/build_franchise_sprites.py` and `tools/build_pokemon_sprites.py`, `assets/franchise-credits.json`, `assets/pokemon-credits.json`, `assets/lpc/named/`, `js/lpc_named_data.js`, `tools/named_looks.js`, and the `uni_*` faces. Keep `assets/lpc/kit/CREDITS.csv`: the looks are LPC art and must stay credited.
5. **Hard-coded keys.** `js/anime_journeys.js` and others name `cd_<old name>` for guides, shopkeepers and icons. They keep working (the old name still finds the look) until the cards are renamed in data; then use the new names.

## Creatures: proposal

195 cards, none with art we own:

| World / chapter | Cards | Drawn today with |
|---|---|---|
| Anchors / Beastlands | 167 | 154 PMD sprites (`pk_*`, non-commercial), 13 class sprites |
| Rifters / The New Site | 28 | 27 fan and game sprites (`cd_*`), 1 class sprite |

The kit cannot make these. What the repo already has, in the order to use it:

1. **Body families in `js/roster_bodies.js`.** 31 original 64 px creatures over fourteen families (hound, pack, bear, boar, wing, sunwyrm, cobra, spider, crab, centipede, skeleton, skull, root, guardian), each one `register(name, family, bulk, four colours, feature, variant)`. A new creature of an existing family is one line. Map each of the 195 to a family by class and element (a Tank to bear or guardian, an Assassin to cobra or spider, Draconic to wing) and give it four colours from its elements, the same way the looks tool picks cloth. That covers most of them with no new drawing, though many will share a silhouette.
2. **Species in `js/creatures_hd.js` and `js/custom_sprites.js`.** 32 px quadrupeds (cat, dog, sheep, cow, horse, deer, rabbit, fox, wyrmling), chicken, snake, scorpion, bat, slime, ghost, shroomling, eye, golem, wisp and beetle, in element colours (`mon_<species>_<variant>`). Good for the small, low-tier Beastlands cards.
3. **The Siegelings pipeline** (`tools/build_siegelings.py`, `js/siegeling_sprites.js`) for any creature that gets its own drawn sheet later: a sheet per creature, registered as a species, animated everywhere.
4. **The CC0 atlas** (`tools/asset_manifest.json`, `tools/build_assets.py`; Pixel Art Atlas by Angais, CC0, see `assets/ATTRIBUTION.md`). A creature can be a manifest row naming a subject ("dire boar", "fire hound"). It needs the dataset downloaded, so it was not done here. These are 16 px stills: use them for icons or as a stopgap, not for bosses.

Suggested order: write `tools/build_original_creatures.js` in the shape of the looks tool (roster row in, `{ family, bulk, colours, variant }` out, seeded, `--check`), wire it through `AVCustom` behind the same switch, then draw new families for the gaps (birds, fish, insects, plants and the digital creatures of The New Site are the obvious ones). Fourteen families for 195 creatures is thin: expect to want about ten more.

## Checks

```
node tools/build_original_looks.js --check
node tools/test_lpc_kit.js
python3 -m http.server 8765 &
node tools/original_looks_sheet.cjs
node tools/test_original_looks_browser.cjs
```

## Godot

The looks are plain data and load unchanged. Godot should not dress sprites at run time: bake each look to a SpriteFrames (step 2 above) and look it up by card. `js/original_looks.js` is web-only and is not ported.
