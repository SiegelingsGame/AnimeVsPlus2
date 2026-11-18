# ANIME VS+ Adventure

An open-world, HD-2D-style pixel-art RPG built on the **ANIME VS+** turn-based battle system. You create your own fighter, explore a large overworld and its towns, recruit a party, and fight through six regions. Your fighter starts with one move and picks up more as they level.

The battle rules are adapted from the Discord version of the game ([simmch/animevs](https://github.com/simmch/animevs)). The main sources were `card_class.damage_cal`, `focusing`, `use_block`, `use_blitz`, `standard_resolve_effect`, `crown_utilities.element_mapping` / `enhancer_mapping`, and the boss tactics in `tactics.txt`.

## Play

No build step and nothing to install. Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000   # then visit http://localhost:8000
```

Progress saves automatically in your browser (localStorage).

## Battle system

| Action | Cost | Effect |
|---|---|---|
| Basic | **10 ST** | Light attack |
| Special | **30 ST** | Medium attack |
| Ultimate | **80 ST** | Heavy attack |
| Enhancer | **20 ST** | Buff, debuff, heal or drain (22 types) |
| 🛡️ Block | 20 ST | DEF ×2 until your next turn (Tank ×3) |
| 💢 Blitz | all ST, only at ≤ 50 ST | Enter focus early: no heal, but bonus ATK/DEF, and you **keep your turn** |
| 🌀 Focus | automatic below 10 ST | Recover to 90 ST, heal, gain ATK/DEF. Uses up the turn |
| ⚡ Resolve | once, after you've focused | Heal, +ATK, −DEF, +60 ST (can go past 100) |

- Every fighter has **100 stamina**.
- **Damage** follows the original formula: ATK vs DEF engagement, then ±5% variance, then a d20 hit roll (miss / low / normal / high / **crit ×2.5**). Speed adjusts both accuracy and evasion.
- **Affinities:** hitting a weakness does ×1.6 damage and a resistance takes ×0.45. Some bosses absorb an element instead.
- **Protections:** 💠 Barrier nullifies a hit, 🔄 Parry reflects 25%, 🌐 Shield absorbs damage. Some elements go through them.
- **24 elements**, each with its own effect: Fire burn, Ice freeze, Water shields, Psychic barriers, Death execute, Sleep rest, Bleed, Gravity block-break, Reckless recoil, Draconic, and more.
- **8 classes** from the original: Fighter, Mage, Ranger, Tank, Healer, Assassin, Swordsman and Monstrosity. Each gets its battle-start buffs.
- **Boss tactics:** Enrage, Bloodlust, Stagger, Intimidation, Petrified Fear, Regeneration, Overwhelming Power and elemental absorption.

## Open world

The overworld layout comes from the Discord version's **adventure mode**: the maps in `cogs/classes/maps/unbound.py` and `souls_maps.py`, with the tile rules from `cogs/classes/rpg_class.py`. They're converted to `js/adventure_maps.js`. The 11×11 emoji grid was a limit of Discord, so here each map is a **layout blueprint** for a full 55×55-tile 2.5D area (`realize()` in `js/world.js`):

- Terrain is sampled through a noise warp, so forests, rivers, lakes, mountain ridges and graveyards get organic edges while keeping the original shapes.
- Structures stay crisp and keep their doors:
  - 🏠 houses become real buildings with yards and enterable interiors.
  - 🏪🏯🏥 merchants become shops (General Store, Outfitter, Clinic) with keepers inside.
  - 🏢🌆🌃 city blocks become towers along sidewalks; some have doors.
  - 🏚️ ruins, 🏛️ temple walls and 🚪 cave mouths in cliff faces.
- Dirt footpaths are routed between each area's town, story battles, shops, cave mouths and exits.
- A repair pass guarantees every door, shop, treasure, merchant and Discord path cell is reachable.

The areas are stitched together using the original north/south/east/west and door connections:

```
                 Ethereal Plane (final boss)
 Ancient Ruin  ─  Concrete Jungle (AM / PM / Nightlife by your clock)  ─  North Pole
Oasis City ─ Scorched Lands ─ Pocket Dimension (hub) ─ Frosty Peaks ─ Winter Forest
  Deep Desert  ─  Damp Woodlands (start)  ─  Frozen Lake
                 Eerie Graveyard
                 Cemetery of Ash
```

- **Caves** (🚪 doors, each realised as a full 55×55 cavern): Large Tunnel → Crystal Caverns (under Damp Woodlands), Mountain Mines (Frosty Peaks), and the Desert Vault (Scorched Lands). The Vault is locked, and its key is hidden in the Ancient Ruin. Caves are dark, torch-lit, and have tougher encounters.
- **Mining:** the first 🪨 rock you inspect gives you a Pickaxe. Mine 🪨 ore and 💎 crystals for **gems**. Mined nodes regrow when you rest at an inn.
- **Finding items:** 🎁 chests, 🎒 lost packs, 💰 sacks, 👛 purses, 🪙 coins, 💀🦴☠️ remains (gold, gems, move scrolls), 🎃 pumpkins, 🆙 XP boosts and 💗 hearts. You can also search trees, fruit trees and cacti (loot, healing, or an ambush), fish in any water with a rod, and hunt 🦌🐇🦊🐍🦂🦇 wildlife for food.
- **Shops on the map:** 🏪 General Store (permanent stat seeds, supplies), 🏯 Outfitter (pickaxe, fishing rod, hammer) and 🏥 Clinic. Walk in through the front door.
- **Secret merchants:** the 🧙 Hermit Wizard and 🕴️ Black Market Dealer are hidden in Oasis City, North Pole, Winter Forest, Eerie Graveyard and deep in the Crystal Caverns. They sell XP tomes, Arcane Ultimate scrolls, forbidden SOULCHAIN/GAMBLE enhancers, mercenary recruits and a slot machine, mostly for gems.
- **Hidden stashes:** a hammer breaks cracked 🧱 walls (look around the city), and a detective drops hints.
- **⚔️ Rivals:** the remaining 🆚/⚔️ combat points are optional elite fights that drop gems, gold and a scroll. They line the Ethereal Plane, the mines and the vault.
- **Story battles** are placed on the adventure maps (5 per region). **Sealed passes** on the hub links open as each region's boss falls. Towns (Willowmere, Sunscar, Rimehold, Neon Harbor, Gloamhaven, Starfall Sanctum) sit inside their areas, with their inns, shops, Arcana, Dojo and Guild Hall. Houses on the map can be entered.
- **Movement:** WASD or arrow keys (Shift to run), click or tap to walk, Space or Enter to interact, Esc for the menu. Touch devices get a D-pad.
- **Look:** an HD-2D-style 3/4 view with tilt-shift depth of field, dynamic lights, night zones, weather particles, a minimap and region banners.

## Art

- All characters, enemies, NPCs, wildlife, tools, ores, loot, furniture, props, scenery, items and effects are 16×16 sprites from the CC0 [Pixel Art Atlas dataset on Hugging Face](https://huggingface.co/datasets/Angais/pixel-art-atlas-1.4m) (`Angais/pixel-art-atlas-1.4m`). There are 255 of them, packed into one atlas.
- Ground tiles, buildings (walls, windows, doors, pitched roofs) and lighting are generated procedurally.
- Battles still use the isometric 2.5D arena, with attack and projectile animations.
- `tools/asset_manifest.json` maps each game key (e.g. `npc_innkeeper`, `en_Frost Wolf`, `fx_FIRE`, `f_bed`) to a dataset subject and candidate index. `tools/build_assets.py` packs them into `assets/sprites.png`. To swap art:
  ```bash
  # download + extract pixel-art-16x16-1.4m.zip from the dataset, then:
  python3 tools/build_assets.py <extracted-dir> --sheet npc_   # contact sheet of candidates
  # edit the index in tools/asset_manifest.json, then rebuild:
  python3 tools/build_assets.py <extracted-dir>
  ```

## Progression

- **Move slots unlock by level:** Basic at Lv 1, Special at Lv 3, Enhancer at Lv 5, Ultimate at Lv 7.
- **Slowly gaining moves:** you get a guaranteed move whenever a slot unlocks, then a new move every other level. You can also learn moves from **scrolls** dropped by enemies (any element) and train them at the **Dojo** for gold.
- A move's AP scales with its user's level, so old favorites stay useful.
- **Party:** up to 3 active fighters. Eight recruitable allies join as you clear stages, and benched fighters earn half XP.
- **World:** 6 regions with 5 story battles each (the last is a boss), plus random encounters for grinding.
- The battle screen has **Auto** and **speed** toggles.

## Project layout

```
index.html        entry point
css/style.css     styles (responsive down to phone width)
js/data.js        elements, enhancers, classes, regions, enemies, recruits
js/engine.js      characters, leveling and the battle engine (pure logic, runs in Node too)
js/adventure_maps.js  adventure-mode emoji maps converted from the Discord version
js/world.js       stitches the adventure maps into the overworld; caves, towns, interiors, items
js/explore.js     open-world explorer: rendering, movement, NPCs, dialogue, lighting
js/render.js      isometric 2.5D battle scene (canvas)
js/game.js        UI, progression and save system
assets/           sprite atlas built from the Pixel Art Atlas dataset (CC0)
tools/build_assets.py, tools/asset_manifest.json  asset pipeline
tools/simulate.js AI-vs-AI balance simulator: node tools/simulate.js [levelBonus] [battles]
```
