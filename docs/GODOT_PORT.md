# Godot port plan

The web version stays the main build for now: it's the fastest to test and share. The end goal is **Godot 4**, for
native mobile, desktop and Steam builds and the full HD-2D look (built-in shadows, volumetric fog, glow, depth of
field). This file tracks how each part of the web game maps to Godot. Update it whenever a change adds, moves or
retires something the port has to handle.

## Module map

| Web module | What it does | Godot target | Port effort |
|---|---|---|---|
| `js/vs_data.js` (from `tools/build_vs_data.py`) | Cards, arms, titles, summons, universes, bosses, Abyss | JSON in `res://data/`. Add a JSON output to the build script | Trivial |
| `js/data.js` | Elements, enhancers, classes, regions, recruits, tactics | `res://data/*.json` or Resources | Trivial |
| `js/engine.js` | Characters, leveling, battle engine, AI | `BattleEngine.gd`, a pure class with no nodes; Node-sim parity tests | Medium (mechanical) |
| `js/traits.js` | Universe traits and title passives as hooks | `Traits.gd`: a hook table or one script per trait; hooks become signals | Medium |
| `js/world.js`, `js/adventure_maps.js` | Overworld/town/cave/interior generation from the emoji maps | Keep it as a generator script that writes TileMap/GridMap data, or bake to `.tscn` once and hand-edit in the editor | Medium |
| `js/explore.js` | Movement (free/omni, foot-box collision), NPCs, doors, triggers, dialogue, minimap | `CharacterBody3D` + `move_and_slide()`, Area3D triggers, a dialogue UI scene; TileMap layers for the 2D fallback | Medium |
| `js/willowmere_quests.js` | Willowmere quest graph, objective sites and rewards | Load quest definitions as Resources. Generate nearby world sites during map creation and save progress by quest ID with visited objective indices. | Easy |
| `js/world3d.js` | 3D towns: generated textures, buildings, trees, lamps, post FX | GridMap/MeshLibrary + editor-built town scenes; `WorldEnvironment` (glow, DOF, fog, tonemap), `OmniLight3D` lamps, `DirectionalLight3D` shadows | Rebuild (better in the editor) |
| `js/battle3d.js` | Extended 3D battle locations, billboards, camera director | Battle scene with `Sprite3D` billboards, `Camera3D` + AnimationPlayer/Tween shots, GPUParticles3D effects | Rebuild |
| `js/render.js` | 2D isometric battle fallback, sprite helpers | Not needed (Godot is always 3D-capable) | Drop |
| `js/audio.js` | Music files per slot (`AVData.MUSIC`) with chiptune fallback; synthesized sound effects | Real audio files on `AudioStreamPlayer` buses; keep the same track/sfx names | Rebuild (assets) |
| `js/game.js`, `css/style.css` | All screens: title, creation, hub tabs, gear, shops, battle HUD, results | Control-node scenes with a shared Theme; one scene per screen | **Largest** |
| `assets/lpc/*.png` + `js/lpc_data.js` (from `tools/build_lpc.js`) + `js/lpc_sprites.js` | LPC class sprites: idle/move/attack/cast/ko clips facing left and right, 64–192 px frames with a feet offset; each sheet's `move` style (lunge/charge/leap/blink, hover/channel/recoil/step) shapes the attack motion in `battle3d.js` (`moveOffset`, `SWING_WINDOW`) | One `SpriteFrames` per sheet (clip_dir animations) on the fighter's `AnimatedSprite3D`; offset from `feet`; one Tween/AnimationPlayer track per movement style (position, height, `modulate.a`) playing the move clip, then the attack clip in the style's swing window | Easy |
| `assets/pfx/*.png` + `js/pfx_data.js` (from `tools/pfx_specs.js` via `tools/build_pfx.js`) | PixelForge element/enhancer/trait sheets, same record shape as `AVFX` plus a `ground` flag; `FX.traits` maps universe → sheet | `SpriteFrames` per sheet, exactly like `assets/fx`; `ground` picks the feet anchor | Easy |
| `assets/fx/*.png` + `js/fx_data.js` + `FX` in `js/data.js` | pixelfx battle effects: sheets, metadata (fps, loop, pivot, impact frame) and the element/event mapping | `SpriteFrames` per sheet on `AnimatedSprite3D` billboards, with the pivot as the offset; the `FX` table loaded as JSON | Easy |
| `pixelforge/core.js` + `presets.js` | Procedural effect/cutscene generator: seeded JSON specs → RGBA frames, sheets, Aseprite JSON | Keep baking with the Node CLI and import the sheets as `SpriteFrames`. If runtime generation is needed, port `core.js` (pure, seeded, no DOM) to GDScript and check it against `node pixelforge/test.js` output | Easy (baked) / Medium (runtime) |
| `assets/sprites.png` + `sprites.json` | 16×16 sprite atlas by key | AtlasTexture/SpriteFrames from the same sheet and keys | Trivial |
| `tools/build_subclass_sprites.js` + `tools/subclass_sprites.js` | 30 animated subclass fighters (`sc_*`: idle/walk/attack/hurt/pose × 4 directions) baked into the atlas, using the same clip format as the Pokémon frames | SpriteFrames per subclass from the atlas clips (direction labels: `left` holds screen-right art). Attack/hurt are one-shot | Easy |
| `localStorage` saves (versioned JSON, `migrate()`) | Persistence | `user://save.json` with the same schema and the same migrations | Easy |
| Earned affinities (`ch.affinity` in the save, v8; `AFFINITY` in `js/data.js`; `recordAffinity` / `trainAffinity` / `chooseAffinity` in `js/engine.js`) | Weakness from crits, then Dojo fixes, then immunity, then Repel/Absorb | Same save fields and pure functions in `BattleEngine.gd`. Port `tools/test_affinity.js` as parity checks | Easy |
| `localStorage` player profile (`animevs_profile_v1`: enhancer mastery per class) | Progress that outlives a save file | `user://profile.json` with the same shape; `recordEnhancerUses` ports with the engine | Easy |
| `tools/build_lpc_kit.js` + `tools/lpc_kit.js` → `assets/lpc/kit/`, `js/lpc_kit_data.js`; `js/lpc_custom.js` | Custom sprite kit: per-layer LPC sheets in the game's clip layout plus palette ramps; the browser stacks and recolours them into a sheet per fighter (`c.look` plain data) | Stack the same layer sheets into an AnimatedSprite2D (or bake one SpriteFrames per save) and recolour with a palette-swap shader using the same ramps | Medium |
| `tools/simulate.js` and the sim scripts | AI-vs-AI balance checks | Reference results for the Godot engine's parity tests (headless Godot) | Keep |
| `aiChoose` / `enhancerPlan` / `estimateHit` in `js/engine.js`, `AI` in `js/data.js`, `tools/test_ai.js` | Rule-based battle AI. Pure: reads state, returns `{action, target, why}`; uses the seeded RNG only for target tie-breaks | `BattleAI.gd` next to `BattleEngine.gd`, with `AI` loaded as JSON. Port `tools/test_ai.js` cases so both versions pick the same `why` for each state | Medium |

## Planned phases (when the port starts)
1. **Data + engine:**
   - Export all data to JSON and port `engine.js` and `traits.js` to GDScript.
   - Run the same seeded battles in Node and in headless Godot, and compare the results.
   - Battle randomness already comes from one seedable mulberry32 generator in `engine.js` (`AVEngine.seed(n)`; traits get it as `H.rand` / `H.randInt` / `H.chance` / `H.pick`). Port that function exactly in GDScript (not `RandomNumberGenerator`), and call it in the same order, so a seed gives the same rolls in both versions. `node tools/simulate.js 1 20 <seed>` prints reproducible reference results.
   - Unit and move IDs use a separate, unseeded stream, so they never shift battle rolls.
2. **One town:** Willowmere built in the editor (or generated), with movement, NPCs, doors and dialogue. Compare it against the web version on a phone.
3. **Battles:** the location scenery, camera shots, effects and the battle HUD.
4. **Menus:** creation, party, moves, gear, bag, codex, shops, Guild/Abyss/Crown Rifts.
5. **World:** the overworld, caves, interiors, the title attract mode, saves, export targets.

## Known gaps to fix before (or during) the port
- **UI:** `game.js` mixes screen markup with game flow (rewards, encounters, shops). Moving the flow logic, such as reward rolls and encounter building, into pure functions would let Godot reuse the rules and only redo the screens. Those rolls still call `Math.random()` (about 28 places); move them to the engine's seedable helpers at the same time.
- **IDs:** unit and character IDs use `Date.now()`. That's fine for saves, but tests should be able to inject IDs.
- **Audio:** music slots and their `.mp3` files are data in `AVData.MUSIC` and import as-is (one `AudioStreamPlayer` cycling the slot's streams). Sound effects are still synthesized. Godot will want real music and sound files; keep the track and effect names stable so they can be swapped in. The boombox (`AVData.MUSIC.songs`, `AVAudio.jukebox`) is a player override: while a song is picked, slot requests are ignored and the player alternates between the two decks (default decks in `AVData.MUSIC.player.decks`; the loaded songs are a per-player localStorage convenience, `animevs_boombox_v1`); ownership is `ws.tools.music` in the save. Its UI (two views — boombox and song list — with CSS eject/load transitions, spinning discs, LCD marquee) must be rebuilt as a Boombox scene with an AnimationPlayer. Its visuals come from `js/music_waves.js` (built by `tools/build_waveforms.py`): per-song band levels (`b`/`m`/`h`/`k`, 15 frames/s, one char per frame) that import as JSON and are sampled at `AudioStreamPlayer.get_playback_position()` — no live analyser needed. Boombox skins are data (`AVData.MUSIC.skins`: colours + shop/find source) applied as CSS variables; in Godot each becomes a Theme/StyleBox; patterned skins (`pattern`: rainbow / camo / chrome / wood) need a body texture or shader (rainbow scrolls, chrome has a moving shine). Owned skins live in the cross-save profile (`animevs_profile_v1` → `boombox.skins`, `boombox.skin`), not the adventure save.

## Web-only work the port will have to redo
Add an entry whenever a change adds presentation work with no direct Godot equivalent.
- Sprite builder screen (`spriteBuilder()` in `game.js`) and runtime compositing in `js/lpc_custom.js` (canvas stacking + CPU palette swap, blob URL). Godot: a builder scene with an AnimatedSprite2D preview, and a palette-swap shader instead of CPU recolour.
- The sheet player in `battle3d.js` (`fxSheet`/`updateSheet`: frame stepping, impact-frame alignment, aiming projectiles on screen, status overlays). Godot: `AnimatedSprite3D` + a small script for alignment and aiming. The 2D fallback (`render.js`) still uses the old 16 px effect sprites.
- Battle cutscenes: `js/cutscene_data.js` (pure spec builders) and `js/cutscene.js` (overlay player). Godot: bake the specs to frames with the PixelForge CLI, or port `pixelforge/core.js`, and play them on a `CanvasLayer` with a skip input. The game's await-then-act flow maps to awaiting a `finished` signal.
- Protection auras in `js/defense_fx.js` (barrier mesh sphere over a fresnel bubble, mesh shield badge, orbiting parry blades, siphon motes and sigil): small ShaderMaterials with fresnel and ordered-dither maths plus CPU-animated points. Godot: `MeshInstance3D` + `ShaderMaterial` with the same formulas (dither on `FRAGCOORD`), and `GPUParticles3D` for the motes.
- Hand-written post-processing shader in `world3d.js` (tilt-shift, glow, grade, vignette). Godot: `WorldEnvironment` + `CameraAttributes`.
- Graphics presets (`AVData.GRAPHICS`: render height + DOF strength, chosen by `settings.graphics`). The web version renders to a smaller buffer and upscales with nearest-neighbour. Godot: `Viewport.scaling_3d_scale` (nearest) and the `CameraAttributes` DOF amount, read from the same table.
- Camera director in `battle3d.js` (orbit, focus, turn, attack, impact, spin, push shots). Godot: the same shot list as functions driving a `Camera3D`, or AnimationPlayer tracks.
- Procedural cobblestone, grass, wall and shingle textures in `world3d.js`. Godot: paint or generate them once as image files.
- Floating thumbstick in `explore.js`. Godot: a `TouchScreenButton`-based joystick scene, or an addon.
- World HUD v2 (`explore.js` markup + the "World HUD v2" block in `css/style.css`). It has a location plate and wallet row, plus a thumb cluster: A, with view / bag / menu / options on a 112 px arc. The Options popover holds sound, view, settings and quit. Godot: a CanvasLayer HUD scene with anchored Controls and a PopupMenu. The quit confirmation is a ConfirmationDialog.
- HUD detail panels (`.xsheet` in `explore.js`, content from `placeSheet()` and game.js `hudSheet` / `placeExtra`) and the full-screen map (CSS container sizing). Godot: PopupPanel scenes over the HUD CanvasLayer, and a full-rect map Control. What each building offers is data in `AVWorld.PLACE_INFO`.
- Hub v2 (`hub()`, `subnav()`, `paged()` and `fitRows()` in `game.js`): sub-tabs plus pages sized to the viewport, with a bottom dock on phones. Godot: a TabContainer per screen, and an ItemList with page index state. The bottom dock is an HBoxContainer anchored to the bottom.
- The title screen layout and attract director in `game.js`. Godot: a title scene running an `AnimationTree`/director over a town scene.
- Class move choices use the data-driven `MOVE_TREES` table in `data.js` and persistent `pendingChoices`, `subclass`, and `speciality` fields on characters. Godot should read the same tree, save the choices, and present them at Lv 2 and Lv 4. Draconic Ultimate damage is the fixed sum of equipped Basic and Special AP and applies both element effects; its battle animation layers both moves' effects.
- Battle results now host the Lv 2/Lv 4 choice preview. `SUBCLASS_SPRITES` selects the persistent Lv 2 sprite, and the preview orbits a fighter while playing the chosen element effect. Godot should make this a result-screen scene using its battle camera and Sprite3D assets.
