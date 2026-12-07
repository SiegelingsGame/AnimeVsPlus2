Follow `AGENTS.md` and `CLAUDE.md` (the rules for all AI agents) and read `docs/AI_MEMORY.md` (shared memory) before editing.

Key points:
- Keep pure modules pure: no DOM and no `Math.random()` in `js/engine.js`, `js/data.js` or `js/traits.js`.
- Tuning numbers go in `js/data.js`.
- Bump the `?v=` cache tags in `index.html` for changed js/css.
- Version save changes through `migrate()`.
- Keep the paper-arcade UI style, and don't let hub pages scroll on phones.

The merge and deploy flow is in `.claude/skills/gamedeploy/SKILL.md`.
