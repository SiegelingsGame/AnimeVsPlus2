# ANIME VS+ Adventure — development guidelines

## Direction
The game is built **web-first** (plain HTML/JS, no build step) because testing and sharing a link are easy.
The **end goal is a Godot 4 version**. Every change should keep that port cheap. The plan and the
module-by-module mapping live in [`docs/GODOT_PORT.md`](docs/GODOT_PORT.md); keep that file up to date.

## Godot-portability rules (apply to every change)
1. **Keep logic and presentation apart.**
   - Game rules (battle, traits, leveling, loot, world generation, save data) go in pure modules: `js/engine.js`, `js/traits.js`, `js/data.js` and the generator parts of `js/world.js`.
   - Pure modules never touch the DOM, canvas, three.js, audio or `localStorage`, and they must keep running in Node.
   - UI, rendering and audio only read state and call engine functions.
2. **Data over code.** Content (cards, moves, enemies, regions, shops, items, dialogue, tuning numbers) belongs in plain data tables (`js/data.js`, `js/vs_data.js`) that could be exported to JSON or Godot Resources unchanged.
   - Don't hide content inside UI code. If a number needs tuning, it belongs in data.
3. **Plain, serializable state.**
   - Battle and save state are plain objects, arrays, strings and numbers: no class instances, closures, Maps or DOM references.
   - Save data stays versioned JSON with a migration in `migrate()`. That same JSON is what the Godot version will load.
4. **Engine-agnostic conventions.**
   - World data uses tile coordinates (`x`, `y` on the grid) and tile kinds from `AVWorld.K`, never pixels or three.js units.
   - Renderers convert tiles to their own space (Godot: TileMap / GridMap cells).
   - Directions are `'up' | 'down' | 'left' | 'right'`, and elements and enhancers use their data keys.
5. **Events, not reach-ins.**
   - The engine reports what happened through `B.log`, `B.events` and `B.anims`, and renderers consume them. These map to Godot signals.
   - New mechanics should add event or anim types rather than renderers inspecting engine internals.
   - Trait and title effects use the hook system in `js/traits.js` (hook names = future signal names).
6. **Randomness through one place.** Game logic uses the engine's seedable RNG helpers (`rand`, `randInt`, `chance`, `pick`; in traits `H.rand`, `H.randInt`, `H.chance`, `H.pick`), never `Math.random()`. `AVEngine.seed(n)` makes battles reproducible, so balance tests can be compared between the web and Godot versions. Cosmetic randomness in presentation files can stay as it is.
7. **Assets by key.**
   - Sprites are referenced by atlas key (`assets/sprites.json`), and their sources are in `tools/asset_manifest.json`.
   - New art goes through the asset pipeline (`tools/build_assets.py`) so Godot can import the same sheet and keys.
   - Sound effects and music tracks are named, so they can be swapped for real audio files later.
8. **Web-only tricks stay in presentation files** (`js/render.js`, `js/battle3d.js`, `js/world3d.js`, `js/explore.js` drawing, `js/audio.js`, `css/`). Mark any non-obvious one with a short `// Godot:` comment saying what it maps to (for example `// Godot: WorldEnvironment glow + DOF`).
9. **Keep the simulators working.**
   - `node tools/simulate.js` must keep running after engine changes.
   - Simulation results are the reference the Godot port's battle engine is checked against.

## Visual style: paper-arcade (do not regress)
- Menus, How to Play, the Vs Guide, the character studio / premade picker, the sprite builder and the battle results share one look: light "paper" cards (`--paper`, `--paper-2`), thick `--ink` outlines, hard ink drop shadows (`0 4-8px 0 var(--ink)`), white / yellow (`--arc-yellow`) / pink (`--arc-pink`) pill or skewed buttons, Bebas headings with an offset shadow.
- The tokens live in `:root` at the end of `css/style.css`. New screens and restyles use them; don't bring back the old dark navy panels.
- `node tools/test_arcade_style_browser.cjs` (with `python3 -m http.server 8765` running) checks How to Play, the guide, studio, sprite builder and battle results and must pass after UI changes to them.

## Every change
- Run `node tools/simulate.js 1 20` after engine changes. Do a browser check (Playwright, served with `python3 -m http.server`) after UI or rendering changes, including `node tools/test_arcade_style_browser.cjs`.
- Write commit and PR notes with the `change-notes` skill. It includes a **Godot impact** line: say whether the change keeps the rules above. If it adds web-only work the port must redo, add it to `docs/GODOT_PORT.md`.
- Update `README.md` when behaviour or controls change.
- Shared memory for all AIs (Codex, Cursor/Grok, Copilot, Claude) is `docs/AI_MEMORY.md`; `AGENTS.md`, `.cursor/rules/animevs.mdc` and `.github/copilot-instructions.md` point other tools here. Read it at the start of a session and update it when you learn something the next agent needs.
- Merge and deploy with the `gamedeploy` skill (`/gamedeploy`). It writes the `docs/DEPLOY_LOG.md` entry and updates the docs, `progress.md` and code comments. It runs `.claude/skills/gamedeploy/scripts/preflight.sh` and merges only when nothing blocks, then checks the live site.
