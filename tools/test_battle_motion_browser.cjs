#!/usr/bin/env node
/* Fighters that move around the battlefield (js/battle_motion.js), in the real battle screen on auto.
 * Checks that movement is only for show (same seed, same log as ?stillbattle), that attackers get where they should and that nobody
 * strays or gets stuck; that SPD sets the pace and a Blitz ends behind an enemy; and that wide screens dock the HUD on the right. Uses a virtual clock. Serve the folder first: python3 -m http.server 8765 */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765/';
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH });
  const fight = async (query, seconds, biome, probe, size = { width: 480, height: 300 }) => {
    const page = await browser.newPage({ viewport: size }), errors = [];
    page.on('pageerror', e => errors.push(e.message)); page.on('console', m => /TypeError|ReferenceError/.test(m.text()) && errors.push(m.text()));
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await page.route('**/js/game.js*', route => {
      const src = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
      const body = src.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  window.motionFixture = biome => {
        E.seed(3);
        const make = (name, cls, element, isHero) => E.createCharacter({ name, cls, element, level: 12, isHero });
        S = newState(make('Kaede', 'SWORDSMAN', 'SWORD', true)); S.settings.cutscenes = 'off'; S.settings.auto = true; S.settings.battleView = 'action'; S.settings.speed = 1; S.world.map = 'world';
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
    if (probe) { await page.evaluate(() => { motionBattle.scene.idle = () => {}; motionBattle.scene.consume = () => {}; }); const r = await probe(page); assert.deepEqual(errors, []); await page.close(); return r; }
    for (let i = 0; i < seconds * 10; i++) await page.clock.runFor(100);
    const out = await page.evaluate(() => ({ ...seen, turns: motionBattle.B.turn, log: motionBattle.B.log.map(l => l.text) }));
    assert.deepEqual(errors, []); await page.close(); return out;
  };
  const speed = async page => {
    await page.clock.runFor(1500);
    const pace = await page.evaluate(() => {
      const s = motionBattle.scene, x = s.standing().find(u => u.u.side === 'party'), was = x.u.spd, out = [];
      for (const spd of [20, 50, 80]) { x.u.spd = spd; x.move.path = null; s.walk(x, x.home.clone().multiplyScalar(0.3), 4); out.push(x.move.path.dur); }
      x.u.spd = was; x.move.path = null; s.blitzBehind(x);
      const T = x.move.foe; window.probe = { x, T, from: x.home.clone(), to: T.home.clone() }; return { out, blitz: x.move.path.dur };
    });
    for (let i = 0; i < 10; i++) await page.clock.runFor(100);
    return { ...pace, ...await page.evaluate(() => { const { x, from, to } = probe, dir = to.clone().sub(from).normalize(); return { past: x.home.clone().sub(to).dot(dir), gap: x.home.distanceTo(to), path: !!x.move.path }; }) };
  };
  const layout = async page => {
    const out = {};
    await page.evaluate(() => { document.querySelector('#foecards').click(); document.querySelector('.ah-spacer .ah-tip, .first-fight-tip')?.remove(); }); // enemy cards on: the tallest HUD
    await page.evaluate(() => document.querySelector('#auto').click()); // manual, on the player's turn: all buttons are up
    for (let i = 0; i < 200 && !await page.evaluate(() => motionBattle.waiting && !!document.querySelector('.ah-move')); i++) await page.clock.runFor(100);
    for (const [w, h, side] of [[1280, 720, true], [1440, 900, true], [1920, 1080, true], [1024, 768, true], [844, 390, true], [390, 844, false], [1000, 900, false]]) {
      await page.setViewportSize({ width: w, height: h });
      // the resize arrives on a real browser frame, not the virtual clock: wait until the arena has taken the new size
      for (let i = 0; i < 100 && !await page.evaluate(([w, h]) => motionBattle.scene.W === w && motionBattle.scene.H === h, [w, h]); i++) { await new Promise(r => setTimeout(r, 50)); await page.clock.runFor(50); }
      assert.deepEqual(await page.evaluate(() => [motionBattle.scene.W, motionBattle.scene.H]), [w, h], 'the arena follows the window');
      await page.clock.runFor(400);
      out[`${w}x${h}`] = { side, ...await page.evaluate(() => {
        const r = s => [...document.querySelectorAll(s)].filter(e => e.offsetWidth).map(e => e.getBoundingClientRect());
        const ui = [...r('.ah-party .bp'), ...r('.ah-move'), ...r('.ah-flank'), ...r('.ah-fab')], cards = r('.ah-party .bp'), moves = r('.ah-move');
        return { n: ui.length, moves: moves.length, left: Math.min(...ui.map(b => b.left)) / innerWidth, inside: ui.every(b => b.left >= -1 && b.right <= innerWidth + 1 && b.bottom <= innerHeight + 1),
          foeStats: r('.ah-foes .bp-stats span').length,
          clash: cards.some(c => moves.some(m => c.bottom > m.top + 1 && c.right > m.left && c.left < m.right)), insets: motionBattle.scene.insets };
      }) };
    }
    return out;
  };
  try {
    // an open field has next to no cover, a forest has plenty: only there is a shot sure to catch someone leaning out
    const [on, woods, still, quick, sizes] = await Promise.all([fight('', 40, 'outskirts'), fight('', 40, 'grove'), fight('?stillbattle', 40, 'outskirts'), fight('', 0, 'outskirts', speed), fight('', 0, 'outskirts', layout, { width: 1280, height: 720 })]);
    assert.ok(quick.out[0] > quick.out[1] * 1.3 && quick.out[1] > quick.out[2] * 1.3, `slower fighters take longer (${quick.out})`);
    assert.ok(quick.blitz < 300 && quick.past > 0.3 && quick.gap < 3 && !quick.path, `a Blitz ends behind the enemy (${JSON.stringify(quick)})`);
    for (const [name, z] of Object.entries(sizes)) {
      assert.equal(z.foeStats, 9, `${name}: three enemy cards with ATK, DEF and SPD`);
      assert.ok(z.moves === 4 && z.inside, `${name}: the HUD fits (${JSON.stringify(z)})`);
      if (z.side) assert.ok(z.left > 0.5 && !z.clash && z.insets.right > 200 && !z.insets.bottom, `${name}: the HUD sits on the right (${JSON.stringify(z)})`);
      else assert.ok(z.left < 0.3 && !z.insets.right, `${name}: the HUD sits at the bottom (${JSON.stringify(z)})`);
    }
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
