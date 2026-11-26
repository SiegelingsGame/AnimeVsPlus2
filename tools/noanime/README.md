# NoAnime rewrite prototype

Renames every licensed name in the game data using the rules in
[`docs/WORLD_BIBLE.md`](../../docs/WORLD_BIBLE.md), then screenshots the **real game** running on the
renamed data. The game's own files are not modified: patched copies go to `tools/noanime/patched/`
(git-ignored), and the screenshot scripts serve them in place of the originals.

## What it renames
- **Universes → cultures** (and the trait table keys in `js/traits.js`).
- **Traits → Arts** (display names), plus the most recognisable licensed words in trait descriptions.
- **Cards:** about 25 hand-written names from the bible; every other card gets a generated name and
  generated move and enhancer names from its region's word tables. Names are built from a hash of
  the original name, so every run gives the same result.
- **Arms** (attack arms get generated names), a few sample **titles**, and the tailed-beast
  **summons** (Husk-Shards).
- **Sprite keys** are aliased so portraits still show. The art itself is unchanged; ~150 sprites
  come from Pokémon sources and would still need replacing.
- UI branding on the roster screens ("Select A Culture", "THE SHATTERED CROWN").

## Run it
```bash
node tools/noanime/rename.js                    # writes tools/noanime/patched/
python3 -m http.server 8765 &                   # from the repo root
node tools/noanime/shoot_select.js              # culture picker, fighter select, details
node tools/noanime/shoot_hub.js                 # party, gear, battle
```
Screenshots are written to `docs/noanime/`.

## Screenshots
| File | Shows |
|---|---|
| `a_cultures.png` | Culture picker |
| `b_kael.png`, `c_kael_details.png` | Kael Varro (The Last Ramparts) with the Art "Rally · Colossus Form" |
| `e_blinkmoth.png` | Blinkmoth (The Wildbloom) |
| `f_party.png` | Party from two cultures |
| `g_gear.png` | Renamed titles, arms and summon. **The Clarity bars are a mockup**; durability is not built |
| `h_battle.png` | Battle against a Riftbound Warblade, Silk Fiend and Grudgeborn Heir |

## Known gaps
- Some generated move names read oddly; the word tables need to be larger.
- UI text still says "trait" in places (for example the battle log); that needs a code change.
- `shoot_hub.js` exposes a debug hook (`window.__dbg`) in the **patched** `game.js` only.
- This is a prototype, not the planned implementation. The real version should apply a rename map
  in `tools/build_vs_data.py`, after cards get stable IDs and a save migration (see the bible,
  section 14).
