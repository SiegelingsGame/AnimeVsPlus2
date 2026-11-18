# ANIME VS+ Adventure

A 2.5D (isometric pixel-art) turn-based adventure game built on the **ANIME VS+** battle system. You create your own fighter, recruit a party, and fight through six regions. Your fighter starts with one move and picks up more as they level.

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

## 2.5D world and art

- **World maps:** each of the six regions is an isometric island with its own biome tiles (grass, desert, snow, city, underworld, crystal rift), elevation and landmarks. Click a location and your party walks the road there; arriving starts the encounter.
- **Battles** play out on an isometric arena. Fighters dash in for melee elements, cast projectiles for ranged and magic elements, and show element hit effects, damage numbers, and focus, resolve and KO animations. Click a sprite (or its card) to pick a target.
- **Art:** all characters, enemies, effects, scenery and landmarks are 16×16 sprites from the CC0 [Pixel Art Atlas dataset on Hugging Face](https://huggingface.co/datasets/Angais/pixel-art-atlas-1.4m) (`Angais/pixel-art-atlas-1.4m`). Ground tiles are generated procedurally.
- `tools/asset_manifest.json` maps each game key (e.g. `en_Frost Wolf`, `fx_FIRE`, `map_frost_a`) to a dataset subject and candidate index. `tools/build_assets.py` packs them into `assets/sprites.png`. To swap art:
  ```bash
  # download + extract pixel-art-16x16-1.4m.zip from the dataset, then:
  python3 tools/build_assets.py <extracted-dir> --sheet en_   # contact sheet of candidates
  # edit the index in tools/asset_manifest.json, then rebuild:
  python3 tools/build_assets.py <extracted-dir>
  ```

## Progression

- **Move slots unlock by level:** Basic at Lv 1, Special at Lv 3, Enhancer at Lv 5, Ultimate at Lv 7.
- **Slowly gaining moves:** you get a guaranteed move whenever a slot unlocks, then a new move every other level. You can also learn moves from **scrolls** dropped by enemies (any element) and train them at the **Dojo** for gold.
- A move's AP scales with its user's level, so old favorites stay useful.
- **Party:** up to 3 active fighters. Eight recruitable allies join as you clear stages, and benched fighters earn half XP.
- **Map:** 6 regions with 5 stages each (the last is a boss), plus repeatable Explore encounters for grinding.
- The battle screen has **Auto** and **speed** toggles.

## Project layout

```
index.html        entry point
css/style.css     styles (responsive down to phone width)
js/data.js        elements, enhancers, classes, regions, enemies, recruits
js/engine.js      characters, leveling and the battle engine (pure logic, runs in Node too)
js/render.js      2.5D isometric renderer: world maps and battle scene (canvas)
js/game.js        UI, progression and save system
assets/           sprite atlas built from the Pixel Art Atlas dataset (CC0)
tools/build_assets.py, tools/asset_manifest.json  asset pipeline
tools/simulate.js AI-vs-AI balance simulator: node tools/simulate.js [levelBonus] [battles]
```
