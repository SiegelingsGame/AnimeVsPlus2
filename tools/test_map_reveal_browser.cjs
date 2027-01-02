// The map fills in as you walk, in the open world and behind the portal, and a reload remembers it.
// Needs `python3 -m http.server 8765` in the repo (or GAME_URL). Set SHOTS=dir to keep screenshots.
'use strict';
const assert = require('assert/strict'), fs = require('fs'), path = require('path');
const { chromium } = (() => { try { return require('playwright'); } catch { return require('/opt/node22/lib/node_modules/playwright'); } })();
const URL = process.env.GAME_URL || process.env.ANIME_VS_URL || 'http://127.0.0.1:8765/', SHOTS = process.env.SHOTS;
const PLACES = [['world', 257, 320], ['journey:wall-maria'], ['pokemon:verdant'], ['journey:anime:namek'], ['rift:crystalfront']];

(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const size = async ([width, height]) => {
    const page = await (await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true })).newPage(), errors = [], tag = `${width}x${height}`;
    page.on('pageerror', e => errors.push(e.message)); await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await page.route('**/js/game.js*', route => {
      const src = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
      const body = src.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  AVData.WORLD_HUD.flatView = true; // the parked 2D view
  window.fogTest = { start(map, x, y) { S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true })); S.settings.viewMode = '2d'; S.settings.cutscenes = 'off'; for (const k of ['tall', 'ground', 'road']) D.ENCOUNTERS[k] = 0;
        const m = WD.getMap(map); S.world = { map, x: x ?? m.spawn.x, y: y ?? m.spawn.y, dir: 'down' }; save(); enterWorld(true); }, load(old) { S = migrate(old || JSON.parse(localStorage.getItem(SAVE_KEY))); enterWorld(true); }, state: () => S }; titleScreen();\n})();`);
      assert.notEqual(body, src, 'fixture installed'); return route.fulfill({ contentType: 'text/javascript', body });
    });
    const ready = id => page.waitForFunction(id => window.__AVX?.map.id === id && !__AVX.switchingView && !__AVX.paused, id, { timeout: 60000 });
    /** The open map in one mode: share of blank paper, the pins and names on it, and what the memory says about them. */
    const look = async mode => {
      await page.evaluate(m => __AVX.setMapMode(m), mode); await page.waitForTimeout(150);
      const out = await page.evaluate(mode => {
        const ex = __AVX, m = mode === 'world' ? AVWorld.overworld() : ex.map, seen = AVMapMemory.reader(fogTest.state(), m), view = ex.mapWindow(m, mode === 'region' && ex.map.kind !== 'world' ? 'world' : mode, m === ex.map ? ex.p : ex.worldMapPosition()), c = document.querySelector('.xmini');
        const g = AVWorldMap.fog(m, seen, view, c.width, c.height).getContext('2d'), d = g.getImageData(0, 0, c.width, c.height).data; let blank = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) blank++;
        const pins = [...document.querySelectorAll('.xmap-poi:not(.xmap-poi-town)')].map(el => [el.title, view.x + parseFloat(el.style.left) / 100 * view.w - 0.5, view.y + parseFloat(el.style.top) / 100 * view.h - 0.5]);
        const box = s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
        return { blank: blank / (d.length / 4), share: seen.share, hidden: pins.filter(([, x, y]) => !seen.has(Math.round(x), Math.round(y))).map(p => p[0]), pins: pins.length, towns: document.querySelectorAll('.xmap-poi-town').length, me: getComputedStyle(document.querySelector('.xmap-player')).display, goal: ex.mapGoal(m), star: !document.querySelector('.xmap-goal').hidden, found: document.querySelector('.xmap-key').dataset.found, key: box('.xmap-key'), panel: box('.xmap') };
      }, mode);
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `reveal-${tag}-${(await page.evaluate(() => __AVX.map.id)).replace(/:/g, '_')}-${mode}.png`) });
      assert.deepEqual(out.hidden, [], `${tag} ${mode}: no pin lies on unseen ground`); assert.match(out.found, /% explored$/); assert.notEqual(out.me, 'none'); assert.equal(out.star, !!out.goal, `${tag} ${mode}: the goal is marked`);
      assert(out.key[2] <= out.panel[2] + 1 && out.key[3] <= out.panel[3] + 1, `${tag} ${mode}: the key stays in the panel`); return out;
    };
    await page.goto(URL, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.fogTest, null, { timeout: 60000 });
    for (const [id, x, y] of PLACES) {
      await page.evaluate(([id, x, y]) => fogTest.start(id, x, y), [id, x, y]); await ready(id);
      const mode = id === 'world' ? 'world' : 'region', first = await look(mode); assert(first.blank > 0.5 && first.blank < 1, `${tag} ${id}: mostly blank at first (${first.blank.toFixed(2)})`);
      if (/^(world|journey:wall-maria|pokemon:verdant)$/.test(id)) assert(first.star, `${tag} ${id}: a goal to head for, seen or not`);
      if (id === 'world') assert.equal(first.towns, 6, 'the six towns are known by name');
      await page.evaluate(() => __AVX.toggleMap(false));
      // step by step to the farthest place that can be walked to, as the stick would
      const steps = await page.evaluate(() => {
        const ex = __AVX, m = ex.map, w = m.w, shut = new Set(m.objs.filter(o => o.block).map(o => o.y * w + o.x)); for (const n of ex.npcs) shut.add(n.y * w + n.x); for (const k of [...Object.keys(m.warps), ...Object.keys(m.triggers || {}), ...Object.keys(m.fieldEncounters || {})]) { const [x, y] = k.split(',').map(Number); shut.add(y * w + x); }
        const from = new Map([[ex.p.y * w + ex.p.x, -1]]), queue = [...from.keys()]; for (let q = 0; q < queue.length && q < 1500; q++) for (const j of [queue[q] - 1, queue[q] + 1, queue[q] - w, queue[q] + w]) if (!from.has(j) && j > 0 && j < w * m.h && !shut.has(j) && !m.bmask?.[j] && !AVWorld.BLOCKING.has(m.tiles[j])) { from.set(j, queue[q]); queue.push(j); }
        const way = []; for (let i = queue.at(-1); i !== -1; i = from.get(i)) way.push(i); way.reverse();
        for (const i of way) { Object.assign(ex.p, { x: i % w, y: Math.floor(i / w) }); ex.p.px = ex.p.x; ex.p.py = ex.p.y; ex.o.onMove(ex.state()); } return way.length;
      });
      const then = await look(mode); assert(steps > 10 && then.share > first.share && then.blank < first.blank, `${tag} ${id}: ${steps} steps fill in the map (${first.share.toFixed(3)} to ${then.share.toFixed(3)})`);
      await look('local');
      // a reload remembers
      const kept = await page.evaluate(id => { const S = JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => (localStorage[k] || '').includes('"mapSeen"')))); return S.ws.mapSeen[id].bits; }, id);
      await page.evaluate(() => { __AVX.toggleMap(false); fogTest.load(); }); await ready(id); assert.equal(await page.evaluate(id => fogTest.state().ws.mapSeen[id].bits, id), kept, `${tag} ${id}: remembered`);
      console.log(`  ${tag} ${id}: ${(first.share * 100).toFixed(1)}% to ${(then.share * 100).toFixed(1)}% in ${steps} steps`);
    }
    // a real key press fills in the map too
    await page.evaluate(() => fogTest.start('world', 257, 320)); await ready('world'); const before = await page.evaluate(() => fogTest.state().ws.mapSeen.world.bits);
    const grown = () => page.waitForFunction(b => fogTest.state().ws.mapSeen.world.bits !== b, before, { timeout: 7000 }).then(() => true, () => false); let filled = false;
    for (const key of ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight']) { if (filled) break; await page.keyboard.down(key); filled = await grown(); await page.keyboard.up(key); }
    assert(filled, `${tag}: walking with the keys fills in the map`);
    // a save from before this keeps its towns
    const old = await page.evaluate(() => { const o = JSON.parse(JSON.stringify(fogTest.state())); o.v = 22; delete o.ws.mapSeen; o.ws.visited = ['town:0', 'town:3']; fogTest.load(o); const S = fogTest.state(), m = AVWorld.overworld(), r = AVMapMemory.reader(S, m); return { v: S.v, towns: [0, 1, 3].map(i => r.has(...m.pois[i].town)) }; });
    assert.deepEqual(old, { v: 27, towns: [true, false, true] }, `${tag}: an older save knows the towns it has visited`); // v27 since 2027-01-02: the save version went up when the five worlds became the main story (migrate() un-follows the sister search once)
    assert.deepEqual(errors, [], `${tag}: no page errors`); await page.context().close(); console.log(`ok ${tag}`);
  };
  try { await Promise.all([[390, 844], [844, 390], [375, 667]].map(size)); console.log('Map reveal checks passed.'); } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
