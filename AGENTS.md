# Agent instructions (Codex, Cursor/Grok, Copilot, Claude and others)

Read these first, in this order:
1. [`CLAUDE.md`](CLAUDE.md): the project rules for **every** agent, despite the name:
   - Godot portability;
   - the paper-arcade style;
   - the checks to run on every change.
2. [`docs/AI_MEMORY.md`](docs/AI_MEMORY.md): the shared memory:
   - where things live;
   - conventions that bite (cache tags, save version, no-scroll hub pages);
   - current systems and known pre-existing failures;
   - how the owner likes to work.
3. [`progress.md`](progress.md): the newest-first log of each request, with implementation and verification notes.
4. Continuing the bigger portal worlds: [`docs/CODEX_HANDOFF.md`](docs/CODEX_HANDOFF.md).

## Musts
- Pure modules (`js/engine.js`, `js/data.js`, `js/traits.js`, the generator parts of `js/world.js`) never touch the DOM, canvas, audio or `localStorage`.
- Pure modules use the engine RNG, never `Math.random()`.
- Tuning numbers go in `js/data.js`.
- Saves are versioned JSON. Bump `v` and add a `migrate()` step for any save-shape change.
- Bump the `?v=` cache tag in `index.html` for every `js/` or `css/` file you change.
- After engine changes, run `node tools/simulate.js 1 20` and the `tools/test_*.js` files.
- After UI changes:
  - serve with `python3 -m http.server 8765`;
  - run `node tools/test_arcade_style_browser.cjs`;
  - check iPhone 13 and iPhone SE viewports with Playwright.
- Update `README.md` (behaviour and controls) and `docs/GODOT_PORT.md` (port impact).

## Commit, PR and deploy
- Notes: follow [`.claude/skills/change-notes/SKILL.md`](.claude/skills/change-notes/SKILL.md), including a **Godot impact** line.
- When the owner says **"merge and deploy"**, follow [`.claude/skills/gamedeploy/SKILL.md`](.claude/skills/gamedeploy/SKILL.md) step by step. It's plain Markdown and any agent can run it:
  - deploy log;
  - docs and memory updates;
  - `bash .claude/skills/gamedeploy/scripts/preflight.sh` (merge only when it prints READY TO MERGE);
  - merge;
  - `bash .claude/skills/gamedeploy/scripts/verify_live.sh`.
- Without `gh` access, stop after the preflight and ask the owner to merge.

## Keep the memory alive
Before you finish a task, add anything the next agent would need to `docs/AI_MEMORY.md`:
- a new convention;
- a gotcha;
- a pre-existing failure;
- a changed save version.

Also add a `progress.md` entry. Keep both short and true.
