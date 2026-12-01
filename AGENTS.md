# Agent instructions

Follow [`CLAUDE.md`](CLAUDE.md): it is the single source of project rules for every coding agent (Claude, ChatGPT/Codex
and others). In particular:

- Keep the Godot-portability rules (pure engine modules, data tables, serializable saves, events, one RNG).
- Keep the **paper-arcade** visual style on menus, the Vs Guide, the character studio and battle results, and run
  `node tools/test_arcade_style_browser.cjs` (with `python3 -m http.server 8765` running) after UI changes.
- Run `node tools/simulate.js 1 20` after engine changes.
