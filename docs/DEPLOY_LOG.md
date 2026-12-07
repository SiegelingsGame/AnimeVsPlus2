# Deploy log

One entry per merge to `main` (newest first), written by the `gamedeploy` skill (`.claude/skills/gamedeploy`).
Each entry says what shipped, how compatible it is (save version, cache tags, balance), what was checked,
and a short reflection: what went well, risks to watch, and ideas for next time.
The detailed implementation notes for each request live in [`progress.md`](../progress.md).

<!-- New entries go below this line. -->

## 2026-12-07 · PR #70 · Arms switch, AP badges, learn-by-use, deploy tooling
**Shipped:**
- Gear › Arms: big ⚔️ Moves / 🛡️ Protections buttons, plus a starburst AP badge (or a shield Power badge) on every row.
- Move Arms are learned by using them: Basic 12, Special 10, Ultimate 6 or Enhancer 8 uses. The fighter shows LEARNED!, the results note it, and the move arrives equipped. There is no Essence cost.
- Tooling: the `/gamedeploy` skill with its preflight and live checks, and shared AI memory plus instructions for Codex, Cursor and Copilot.

**Compatibility:**
- Save stays v20. The new arm fields (`armUses`, `learned`) default safely, and `settleLearnedArms` runs on load.
- Cache tags bumped: `arms7` for game and style, `armlearn1` for data, engine, render and battle3d.
- New `MOVE_ARMS.learnUses` table. No balance change to battles.

**Checks:** full preflight: all node tests and `simulate.js 1 20` pass, along with the style and Move Arms browser tests. `test_move_arms_browser.cjs` was already failing on main (it expected v19 saves and the old rows) and is updated for learn-by-use. The Arms layout was checked on iPhone 13 and SE.

**Reflect:**
- Went well: learn-by-use fitted the existing event and log pipeline, so it took one engine hook and one save settle.
- Harder: the stale Move Arms test hid that main had broken it. The preflight's main baseline now catches that.
- Watch:
  - whether 6 uses for an Ultimate feels too fast or too slow;
  - players with lots of Essence and nothing to spend it on (talismans and traits only);
  - the spare space on iPhone SE (3 arm rows per page).

- Preflight caught `test_move_trees.js` failing; it was flaky on main too (14/300 runs). Seeded it (0/200 failures), and the preflight now reruns failures to flag flaky tests.

- Deploy: the "Deploy to GitHub Pages" workflow failed with a temporary GitHub error, but "pages build and deployment" published the site. Live tags were confirmed (`game.js?v=arms7`). `verify_live.sh` now judges by the live site.

**Next time:** tune `learnUses` after play. Fit a 4th Arms row on SE. Consider a new Essence sink.
