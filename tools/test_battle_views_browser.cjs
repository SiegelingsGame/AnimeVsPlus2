#!/usr/bin/env node
/* The three battle cameras (Classic, Vs, Action) on every battle map: each biome and site, every story-area stage and the city streets.
 * Every map has to build in all three, keep the fighters on the field and clear of scenery, and in Classic keep the sides left and right.
 * Uses a virtual clock. Serve the folder first: python3 -m http.server 8765
 * SHOTS=<folder> also saves a picture of each map and camera (slow); ONLY=<text> limits it to matching maps. */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765/', SHOTS = process.env.SHOTS, ONLY = process.env.ONLY || '', WORKERS = +process.env.WORKERS || 3;
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH });
  const open = async () => {
    const page = await browser.newPage({ viewport: { width: 640, height: 400 } }), errors = [];
    page.on('pageerror', e => errors.push(e.message)); page.on('console', m => /TypeError|ReferenceError/.test(m.text()) && errors.push(m.text()));
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await page.route('**/js/game.js*', async route => {
      const src = await (await route.fetch()).text();
      const body = src.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  window.viewFixture = { E, D, R, AR, battlePlace, spriteForUnit, summonSpriteFor, newState };\n})();`);
      assert.notEqual(body, src); return route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.clock.install(); await page.goto(URL); await page.waitForFunction(() => window.viewFixture);
    await page.evaluate(shots => {
      const { E, D, R, AR, battlePlace, spriteForUnit, summonSpriteFor, newState } = viewFixture;
      const make = (name, cls, element, isHero) => E.createCharacter({ name, cls, element, level: 12, isHero });
      const S = newState(make('Kaede', 'SWORDSMAN', 'SWORD', true));
      const maps = window.maps = new Map(), add = (name, p) => maps.set(name, p);
      for (const biome of Object.keys(R.BIOMES)) { add(biome, battlePlace({ type: 'wild', biome }, S)); for (const type of ['stage', 'rift']) { const p = battlePlace({ type, biome }, S); add(`${biome} ${p.site}`, p); } }
      for (const [id, { area }] of AR.byMap) for (const f of area.fights) { const place = AR.battlePlace(S, id, f.key); add(`area ${place.id}`, { ...battlePlace({ type: 'wild', biome: 'outskirts', mapId: id }, S), place }); }
      add('city day', { biome: 'outskirts', site: 'wild', place: null, city: true }); add('city night', { biome: 'storm', site: 'town', place: null, city: true });
      add('boss and summoner', { ...battlePlace({ type: 'rift', biome: 'outskirts' }, S), boss: true });
      window.play = (name, view) => {
        window.scene?.destroy(); document.body.innerHTML = '<div style="position:fixed;inset:0"><canvas id="arena"></canvas></div>';
        E.seed(3); const party = [make('Kaede', 'SWORDSMAN', 'SWORD'), make('Rei', 'RANGER', 'RANGED'), make('Lumi', maps.get(name).boss ? 'SUMMONER' : 'MAGE', 'FIRE')].map(c => E.makeUnit(c, 'party')), F = D.REGIONS[0].enemies;
        const B = window.B = E.newBattle(party, maps.get(name).boss ? [E.makeEnemy(D.REGIONS[0].stages.find(s => s.boss).boss, 12, { isBoss: true })] : [F[1], F[2], { name: 'Flame Cultist', cls: 'MAGE', element: 'FIRE' }].map(f => E.makeEnemy(f, 12, { hpMult: 1.1 })));
        const s = window.scene = new R.Battle3D(document.getElementById('arena'), B, { ...maps.get(name), view, spriteFor: spriteForUnit, summonSpriteFor, renderHeight: shots ? 400 : 60 });
        s.setInsets({ top: 40, bottom: 0, right: 0 });
        if (!shots) s.renderer.render = () => {}; // positions only: drawing in software is slow
        const seen = window.seen = { stray: 0, stuck: 0, travelled: 0, inside: 0, moved: 0, frames: 0, off: 0 }, last = new Map(), sunk = new Map(), frame = s.frame.bind(s); let cam = null;
        s.frame = (now, dt) => {
          frame(now, dt); seen.frames++;
          for (const x of s.units.values()) {
            const p = last.get(x); if (p) seen.travelled += p.distanceTo(x.home); last.set(x, x.home.clone());
            if (view === 'action') { if (!(x.home.length() < s.reach + 0.8)) seen.stray++; if (x.move?.path && now > x.move.path.t0 + x.move.path.dur + 400) seen.stuck++; }
            let deep = false; for (const c of s.cover || []) if (!c.g || c.g.parent) { const d = x.home.clone().sub(c.at).setY(0), yaw = c.yaw || 0, half = c.half || [c.r, c.r], a = d.x * Math.cos(yaw) - d.z * Math.sin(yaw), b = d.x * Math.sin(yaw) + d.z * Math.cos(yaw); if (!x.move?.path && Math.hypot(a / half[0], b / half[1]) < 0.75) deep = true; }
            sunk.set(x, deep ? (sunk.get(x) || 0) + 1 : 0); seen.inside = Math.max(seen.inside, sunk.get(x)); // the longest anyone stays in it
          }
          if (seen.frames > 25) { if (cam) seen.moved = Math.max(seen.moved, cam.distanceTo(s.pose.pos)); else cam = s.pose.pos.clone(); }
        };
      };
      window.turn = () => { const r = E.nextTurn(B); if (r && !B.over && !r.skipped) { const c = E.aiChoose(B, r.uid ? r : E.byUid(B, B.current)); E.act(B, E.byUid(B, B.current), c.action, c.target); } scene.consume(); };
      window.sides = () => { const w = innerWidth, h = innerHeight, x = u => { const p = u.home.clone().setY(u.size / 2).project(scene.camera); return [(p.x + 1) / 2, (1 - p.y) / 2]; }, all = [...scene.units.values()];
        return { party: Math.max(...all.filter(u => u.u.side === 'party').map(u => x(u)[0])), foes: Math.min(...all.filter(u => u.u.side === 'enemy').map(u => x(u)[0])), out: all.filter(u => x(u).some(v => v < 0.02 || v > 0.98)).length }; };
    }, !!SHOTS);
    return { page, errors };
  };
  try {
    const pages = await Promise.all(Array.from({ length: WORKERS }, open)), names = (await pages[0].page.evaluate(() => [...maps.keys()])).filter(n => n.includes(ONLY)), left = names.slice(), bad = [];
    if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
    await Promise.all(pages.map(async ({ page, errors }) => { for (let name; (name = left.shift());) for (const view of ['classic', 'vs', 'action']) {
      const run = async (ms, step) => { for (let t = 0; t < ms; t += step) await page.clock.runFor(step); };
      await page.evaluate(([n, v]) => play(n, v), [name, view]); await run(1000, SHOTS ? 250 : 40);
      for (let i = 0; i < 4; i++) { await page.evaluate(() => turn()); await run(SHOTS ? 2200 : 2600, SHOTS ? 220 : 65); }
      const { seen, sides, kind } = await page.evaluate(() => ({ seen, sides: sides(), kind: scene.constructor.name })), say = m => bad.push(`${name} · ${view}: ${m}`);
      if (errors.length) say(errors.splice(0).join('; ').slice(0, 300));
      if (seen.stray || seen.stuck) say(`stray ${seen.stray}, stuck ${seen.stuck}`);
      if (seen.inside > 8) say(`stays inside scenery for ${seen.inside} frames`);
      if (view === 'action' ? seen.travelled < 5 : seen.travelled > 0) say(`moved ${seen.travelled.toFixed(1)}`);
      if (view === 'classic') { if (sides.party >= sides.foes || sides.out) say(`sides ${JSON.stringify(sides)}`); if (seen.moved > 0.4) say(`the camera moved ${seen.moved.toFixed(2)}`); }
      if (view === 'vs' && seen.moved < 1) say('the camera does not circle');
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name.replace(/\W+/g, '_')}-${view}.jpg`), type: 'jpeg', quality: 85 });
    } }));
    assert.deepEqual(bad, []); assert.ok(names.length);
    console.log(`Battle cameras: ${names.length} maps, each in Classic, Vs and Action.`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
