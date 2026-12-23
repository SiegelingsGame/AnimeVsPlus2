// The open world in a real browser: the paper map at three phone sizes, and the 2D and 3D overworld.
// Needs `python3 -m http.server 8765` in the repo (or GAME_URL). Set SHOTS=dir to keep screenshots.
'use strict';
const assert = require('assert/strict'), fs = require('fs'), path = require('path');
const { chromium } = (() => { try { return require('playwright'); } catch { return require('/opt/node22/lib/node_modules/playwright'); } })();
const URL = process.env.GAME_URL || process.env.ANIME_VS_URL || 'http://127.0.0.1:8765/', SHOTS = process.env.SHOTS;
const SIZES = { '390x844': [390, 844], '375x667': [375, 667], '844x390': [844, 390] };
// One busy place per kind of land, by tile, and the budget for a phone at each of them.
const PLACES = [['Willowmere', 257, 320], ['desert', 150, 262], ['snow', 311, 258], ['north ridge', 226, 60], ['graveyard', 248, 372], ['rift', 262, 140], ['coast', 440, 300]];
const MAX_CALLS = 350, MAX_TRIANGLES = 120000;

(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    for (const [size, [width, height]] of Object.entries(SIZES)) {
      const page = await (await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true })).newPage(), errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      await page.route('**/js/game.js*', route => {
        const source = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
        const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  window.mapTest = { start(map, o) { S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true })); S.settings.viewMode = o.view; S.settings.cutscenes = 'off'; S.world = { map, x: o.x, y: o.y, dir: 'down' }; save(); enterWorld(true); } }; titleScreen();\n})();`);
        assert.notEqual(body, source, 'fixture installed'); return route.fulfill({ contentType: 'text/javascript', body });
      });
      await page.goto(URL, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.mapTest);
      const start = async (x, y, view) => {
        await page.evaluate(o => mapTest.start('world', o), { x, y, view });
        await page.waitForFunction(() => window.__AVX?.map.id === 'world' && !__AVX.switchingView && !__AVX.paused, null, { timeout: 30000 });
      };

      for (const [place, x, y] of [['Willowmere', 257, 320], ['corner', 60, 60], ['Rimehold', 290, 225]]) {
        await start(x, y, '2d');
        for (const mode of ['world', 'region', 'local']) {
          await page.evaluate(m => __AVX.setMapMode(m), mode); await page.waitForTimeout(150);
          const seen = await page.evaluate(() => {
            const box = el => { const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, name: el.textContent || el.className, cut: el.scrollWidth > el.clientWidth + 1 }; };
            const all = s => [...document.querySelectorAll(s)].map(box);
            return { names: all('.xmap.is-open .xmap-poi b, .xmap.is-open .xmap-name'), towns: all('.xmap-poi-town b').length, map: box(document.querySelector('.xmini')), panel: box(document.querySelector('.xmap')),
              parts: all('.xmap-controls, .xmap-caption, .xmap-next:not([hidden]), .xmap-stage, .xmap-key'), caption: document.querySelector('.xmap-caption').textContent };
          });
          const at = `${size} ${place} ${mode}`, { map, panel } = seen, over = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 0.5 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 0.5;
          assert(panel.l >= 0 && panel.t >= 0 && panel.r <= width && panel.b <= height, `${at}: the panel fits the screen`);
          assert(map.r - map.l > Math.min(width, height) * 0.6, `${at}: the map is large (${map.r - map.l})`);
          for (const p of seen.parts) assert(p.l >= panel.l && p.r <= panel.r + 1 && p.b <= panel.b + 1, `${at}: "${p.name.slice(0, 20)}" stays in the panel`);
          seen.parts.forEach((a, i) => seen.parts.slice(i + 1).forEach(b => assert(!over(a, b), `${at}: "${a.name.slice(0, 20)}" and "${b.name.slice(0, 20)}" overlap`)));
          for (const n of seen.names) {
            assert(!n.cut && !n.name.includes('…'), `${at}: ${n.name} is cut short`);
            assert(n.l >= map.l - 0.5 && n.r <= map.r + 0.5 && n.t >= map.t - 0.5 && n.b <= map.b + 0.5, `${at}: ${n.name} leaves the map`);
          }
          seen.names.forEach((a, i) => seen.names.slice(i + 1).forEach(b => assert(!over(a, b), `${at}: ${a.name} covers ${b.name}`)));
          assert(!/\d+×\d+/.test(seen.caption), `${at}: the title is a name, not a size`);
          if (mode === 'world') { assert.equal(seen.towns, 6, `${at}: all six towns are named`); for (const land of ['Harrowspine', 'Ember\nWastes', 'Frostpeak\nRange', 'Wildwood\nMarch', 'Azure\nLittoral', 'Gravewind\nReach']) assert(seen.names.some(n => n.name === land), `${at}: ${land.replace('\n', ' ')} is named`); assert(seen.names.length >= 14, `${at}: lands and waters are named (${seen.names.length})`); }
          if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${size}-${place}-${mode}.png`) });
        }
        const again = await page.evaluate(() => { const ms = []; __AVX.setMapMode('world'); for (let i = 0; i < 5; i++) { __AVX.toggleMap(false); const t = performance.now(); __AVX.toggleMap(true); ms.push(performance.now() - t); } __AVX.toggleMap(false); return ms.sort((a, b) => a - b)[2]; });
        assert(again < 120, `${size}: the map reopens at once (${again.toFixed(0)} ms)`);
      }

      if (size === '390x844') for (const view of ['2d', 'centered']) for (const [place, x, y] of PLACES) {
        await start(x, y, view); await page.waitForTimeout(view === '2d' ? 200 : 900);
        if (view === '2d') continue;
        const cost = await page.evaluate(() => {
          const v = __AVX.v3; if (!v?.scene) return null;
          const info = v.renderer.info, auto = info.autoReset; info.autoReset = false; info.reset(); v.render();
          const out = { calls: info.render.calls, triangles: info.render.triangles }; info.autoReset = auto; return out;
        });
        assert(cost, `${place}: the 3D view runs`);
        assert(cost.calls <= MAX_CALLS && cost.triangles <= MAX_TRIANGLES, `${place}: 3D stays in budget (${JSON.stringify(cost)})`);
        console.log(`  ${place}: ${cost.calls} draw calls, ${cost.triangles} triangles`);
      }
      assert.deepEqual(errors, [], `${size}: no page errors`); console.log(`ok ${size}`); await page.context().close();
    }
    console.log('World map and overworld checks passed.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
