#!/usr/bin/env node
/* What 3D had to learn when the 2D map went away: weather by region (js/world3d_air.js), pickup sparkles, and names and marks
 * over people, shops, rivals, caves and fights (nameTags in js/explore.js).
 * Serve the repo with python3 -m http.server 8765 first. SHOTS=dir saves pictures. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const open = async reducedMotion => {
      const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion })).newPage(), errors = [];
      page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (/shader|THREE.*error/i.test(m.text())) errors.push(m.text()); });
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      await page.route('**/js/game.js*', route => {
        const source = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
        const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  window.airTest = { start(map, at) {
          S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true })); S.settings.cutscenes = 'off';
          S.world = { map, ...WD.getMap(map).spawn, ...at, dir: 'up' }; enterWorld(true); } }; titleScreen();\n})();`);
        assert.notEqual(body, source, 'fixture installed'); return route.fulfill({ contentType: 'text/javascript', body });
      });
      await page.goto(URL, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.airTest);
      const start = async (map, at = {}) => {
        await page.evaluate(() => { window.__AVX = null; }); await page.evaluate(a => airTest.start(...a), [map, at]);
        await page.waitForFunction(id => window.__AVX?.map.id === id && !__AVX.paused && __AVX.t > 0, map, { timeout: 60000 });
        await page.evaluate(() => { const X = __AVX; X.o.onEncounter = () => {}; X.updateBattleWarning = () => {}; X.o.questNpcMark = () => ''; for (const n of X.npcs) n.wander = 0; });
      };
      return { page, errors, start };
    };
    const { page, errors, start } = await open('no-preference');
    const shot = async name => { if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, `${name}.png`) }); };
    const weather = () => page.evaluate(() => { const a = __AVX.v3.airborne, D = AVData.WORLD_WEATHER; return { kind: Object.keys(D).find(k => D[k] === a.kind) || null, seen: a.dots.visible || a.lines.visible, lines: a.lines.visible, full: a.shown === 1 }; });

    // ---- each region has its own weather, drawn as drops or as strokes, and a room has none
    const spots = await page.evaluate(() => {
      const o = AVWorld.overworld(), out = {};
      for (let i = 0; i < o.w * o.h; i += 7) { const x = i % o.w, y = (i / o.w) | 0, l = o.lookAt(x, y); if (!out[l] && [-2, 0, 2].every(d => [-2, 0, 2].every(e => o.lookAt(x + d, y + e) === l && ![undefined, AVWorld.K.WATER].includes(AVWorld.get(o, x + d, y + e)) && !AVWorld.BLOCKING.has(AVWorld.get(o, x + d, y + e))))) out[l] = { x, y }; }
      return out;
    });
    for (const look of ['outskirts', 'ember', 'frost', 'storm', 'abyss', 'rift']) {
      if (!spots[look]) { assert(!['frost', 'storm', 'ember', 'outskirts'].includes(look), `${look} has ground`); continue; }
      await start('world', spots[look]);
      if (look === 'storm') { // the city's rain falls at night
        await page.evaluate(() => { __AVX.map.cityTime = 'day'; }); await page.waitForFunction(() => !__AVX.v3.airborne.kind); await page.evaluate(() => { __AVX.map.cityTime = 'night'; });
      }
      await page.waitForFunction(() => __AVX.v3.airborne.shown === 1, null, { timeout: 15000 }).catch(async () => { throw Error(`${look}: ${JSON.stringify(await weather())}`); });
      const w = await weather(); assert.deepEqual([w.kind, w.seen, w.lines], [look, true, look === 'storm'], look); await shot(`weather-${look}`);
    }
    await start('int:0:inn'); await page.waitForTimeout(600); assert.equal((await weather()).kind, null, 'no weather in a room');
    await start('cave:inn_cellar'); await page.waitForFunction(() => __AVX.v3.airborne.shown > 0); assert.match((await weather()).kind, /cave|crypt/);

    // ---- a pickup throws sparks, and they are gone a second later
    await start('town:0', { x: 13, y: 14 }); await page.evaluate(() => __AVX.sparkle(__AVX.p.x, __AVX.p.y - 1, '#ffdb63'));
    await page.waitForFunction(() => __AVX.v3.airborne.sparks.visible); await shot('sparkle');
    await page.waitForFunction(() => !__AVX.v3.airborne.sparks.visible, null, { timeout: 20000 });
    assert.equal(await page.evaluate(() => __AVX.particles.length), 0, 'the 2D particles rest');

    // ---- names and marks
    const tags = () => page.evaluate(() => [...document.querySelectorAll('.xmarker[data-kind="name"]')].map(n => { const b = n.lastChild.getBoundingClientRect(); return { mark: n.firstChild.textContent, name: n.lastChild.textContent, tone: n.dataset.tone, in: !b.width || b.left >= -1 && b.right <= innerWidth + 1 }; }));
    const shows = async (what, want) => { const end = Date.now() + 15000; let l; do { l = await tags(); if (l.some(want)) { assert(l.every(t => t.in), `${what}: names stay on the screen`); return; } await page.waitForTimeout(200); } while (Date.now() < end); throw Error(`${what}: ${JSON.stringify(l)}`); };
    const bram = await page.evaluate(() => { const n = AVWorld.getMap('town:0').npcs.find(n => n.name === 'Farmer Bram'); return { x: n.x, y: n.y + 1 }; });
    await start('town:0', bram); await shows('a person', t => t.name === 'Farmer Bram' && t.mark === '…'); await shot('person');
    await page.evaluate(() => { const n = __AVX.npcs.find(n => n.name === 'Farmer Bram'); n.shop = true; }); await shows('a shopkeeper', t => t.name === 'Farmer Bram' && t.mark === '!' && t.tone === 'shop');
    await page.evaluate(() => { __AVX.o.questNpcMark = n => n.name === 'Farmer Bram' ? '!' : ''; }); await page.waitForFunction(() => [...document.querySelectorAll('.xmarker[data-kind="npc"]')].some(n => n.textContent.includes('Farmer Bram'))); assert(!(await tags()).some(t => t.name === 'Farmer Bram'), 'a quest mark carries the name itself, once');
    await page.evaluate(() => __AVX.say('Bram', ['Hello.'])); await page.waitForFunction(() => !document.querySelector('.xmarker[data-kind="name"]')); // the talk has the screen
    const at = await page.evaluate(() => { const o = AVWorld.overworld(), s = o.pois[1].stages[1], c = o.objs.find(o => o.key === 'cave_door'); return { stage: { x: s[0], y: s[1] + 3 }, cave: { x: c.x, y: c.y + 3 } }; });
    await start('world', at.stage); await shows('a fight', t => /Golem Quarry · Lv 6/.test(t.name));
    await page.evaluate(() => { const X = __AVX; X.objs.push({ key: 'c_thief', x: X.p.x + 1, y: X.p.y + 1, act: 'rival', uid: 'test', scale: 1, rival: { enemy: 'Bandit' } }); });
    await shows('a rival', t => t.mark === '!' && t.name === 'Rival · Bandit' && t.tone === 'danger'); await shot('rival');
    await start('world', at.cave); 
    // a cave's name hangs on a board over its door, so nothing floats there as well
    const board = await page.waitForFunction(({ x, y }) => {
      const X = __AVX, name = X.map.objs.find(o => o.key === 'cave_door' && o.x === x && o.y === y - 3).name; let b = null; X.v3.scene.traverse(o => { if (name && o.isMesh && o.name === name) b = o; }); if (!b) return null;
      X.v3.camera.updateMatrixWorld(); b.updateWorldMatrix(true, false); const { width: w, height: h } = b.geometry.parameters, at = b.position.clone();
      const ends = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j]) => { const p = b.position.clone().set(i * w / 2, j * h / 2, 0).applyMatrix4(b.matrixWorld).project(X.v3.camera); return [p.x, p.y, p.z]; });
      return ends.every(p => Math.abs(p[0]) <= 1 && Math.abs(p[1]) <= 1 && p[2] < 1) && { name, off: [at.x - x - 0.5, at.z - (y - 3)] };
    }, at.cave, { timeout: 15000 }).then(h => h.jsonValue());
    assert(board.name.length > 3 && Math.abs(board.off[0]) < 0.1 && Math.abs(board.off[1]) < 1.2, `the board is over the door: ${JSON.stringify(board)}`); assert(!(await tags()).some(t => t.name === board.name), 'a cave has its name once'); await shot('cave');
    assert.deepEqual(errors, []);

    const calm = await open('reduce'); await calm.start('world', spots.frost); await calm.page.waitForTimeout(1500);
    assert.equal(await calm.page.evaluate(() => __AVX.v3.airborne.dots.visible), false, 'reduced motion: still air'); assert.deepEqual(calm.errors, []);
    console.log(`ok    weather by region, sparkles, names and marks`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
