#!/usr/bin/env node
/* Fighters that move around the battlefield (js/battle_motion.js), in the real battle screen on auto.
 * Checks that movement is only for show (same seed, same log as ?stillbattle), that attackers get where they should and that nobody
 * strays or gets stuck. Uses a virtual clock. Serve the folder first: python3 -m http.server 8765 */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765/';
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH });
  const fight = async (query, seconds, biome) => {
    const page = await browser.newPage({ viewport: { width: 480, height: 300 } }), errors = [];
    page.on('pageerror', e => errors.push(e.message)); page.on('console', m => /TypeError|ReferenceError/.test(m.text()) && errors.push(m.text()));
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await page.route('**/js/game.js*', route => {
      const src = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
      const body = src.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  window.motionFixture = biome => {
        E.seed(3);
        const make = (name, cls, element, isHero) => E.createCharacter({ name, cls, element, level: 12, isHero });
        S = newState(make('Kaede', 'SWORDSMAN', 'SWORD', true)); S.settings.cutscenes = 'off'; S.settings.auto = true; S.settings.speed = 1; S.world.map = 'world';
        for (const c of [make('Rei', 'RANGER', 'RANGED'), make('Lumi', 'MAGE', 'FIRE')]) { S.roster.push(c); S.party.push(c.id); }
        const F = D.REGIONS[0].enemies;
        startBattle({ type: 'wild', biome }, { title: 'Test', level: 12, enemies: [F[1], F[2], { name: 'Flame Cultist', cls: 'MAGE', element: 'FIRE' }].map(f => E.makeEnemy(f, 12, { hpMult: 1.1 })) });
        window.motionBattle = BT;
      };\n})();`);
      assert.notEqual(body, src); return route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.clock.install(); await page.goto(URL + query); await page.waitForFunction(() => window.motionFixture);
    await page.evaluate(b => motionFixture(b), biome);
    await page.evaluate(() => {
      motionBattle.scene.renderer.render = () => {}; // positions only: drawing every frame in software takes minutes
      const { scene, B } = motionBattle, seen = window.seen = { stray: 0, travelled: 0, melee: [], leaned: 0, stuck: 0 }, last = new Map();
      const frame = scene.frame.bind(scene);
      scene.frame = (now, dt) => {
        frame(now, dt);
        for (const x of scene.units.values()) {
          if (!(x.home.length() < scene.reach + 0.8)) seen.stray++;
          const p = last.get(x); if (p) seen.travelled += p.distanceTo(x.home); last.set(x, x.home.clone());
          const m = scene.motion.get(x.u.uid);
          if (m && m.kind === 'dash' && now >= m.t0 && !m.seen) { m.seen = true; seen.melee.push(x.home.distanceTo(scene.units.get(m.to).home)); }
          if (m && m.kind === 'hit' && now >= m.t0 && !m.seen) { m.seen = true; if (x.move?.cover && x.move.crouch < 0.35) seen.leaned++; }
          if (x.move?.path && now > x.move.path.t0 + x.move.path.dur + 400) seen.stuck++;
        }
      };
    });
    for (let i = 0; i < seconds * 10; i++) await page.clock.runFor(100);
    const out = await page.evaluate(() => ({ ...seen, turns: motionBattle.B.turn, log: motionBattle.B.log.map(l => l.text) }));
    assert.deepEqual(errors, []); await page.close(); return out;
  };
  try {
    // an open field has next to no cover, a forest has plenty: only there is a shot sure to catch someone leaning out
    const [on, woods, still] = await Promise.all([fight('', 40, 'outskirts'), fight('', 40, 'grove'), fight('?stillbattle', 40, 'outskirts')]);
    for (const [name, f] of [['field', on], ['forest', woods]]) {
      assert.equal(f.stray, 0, `${name}: nobody leaves the battlefield`); assert.equal(f.stuck, 0, `${name}: nobody is stuck on a path`);
      assert.ok(f.travelled > 40, `${name}: fighters move (${f.travelled})`);
      assert.ok(f.melee.length && Math.max(...f.melee) < 3, `${name}: melee fighters strike from up close (${f.melee})`);
    }
    assert.equal(still.travelled, 0, '?stillbattle keeps the old line-up');
    assert.ok(woods.leaned > 0, 'someone was hit leaning out of cover');
    const n = Math.min(on.log.length, still.log.length); assert.ok(n > 15);
    assert.deepEqual(on.log.slice(0, n), still.log.slice(0, n), 'movement never changes the fight');
    console.log(`Battle movement: ${on.turns} turns moving vs ${still.turns} still in the same 40 s, ${n} log lines identical, ${on.melee.length} melee strikes up close, ${woods.leaned} hits caught leaning out in the forest.`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
