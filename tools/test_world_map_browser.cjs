// The open world in a real browser: the paper map at three phone sizes, and the 2D and 3D overworld.
// The whole map counts as explored here; tools/test_map_reveal_browser.cjs checks how it fills in.
// Needs `python3 -m http.server 8765` in the repo (or GAME_URL). Set SHOTS=dir to keep screenshots.
'use strict';
const assert = require('assert/strict'), fs = require('fs'), path = require('path');
const { chromium } = (() => { try { return require('playwright'); } catch { return require('/opt/node22/lib/node_modules/playwright'); } })();
const URL = process.env.GAME_URL || process.env.ANIME_VS_URL || 'http://127.0.0.1:8765/', SHOTS = process.env.SHOTS;
const SIZES = { '390x844': [390, 844], '375x667': [375, 667], '844x390': [844, 390] };
// One busy place per kind of land, by tile, and the budget for a phone at each of them.
const MAST_CALLS = { '390x844': 450, '844x390': 520 }; // the Signal Mast stands in the city, where the streets themselves cost most of this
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
        const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  AVData.WORLD_HUD.flatView = true; // the parked 2D view
  window.mapTest = { start(map, o) { S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true })); S.settings.viewMode = o.view; S.settings.cutscenes = 'off'; S.world = { map, x: o.x, y: o.y, dir: 'down' }; window.AVMapMemory.see(S, WD.overworld(), 275, 275, 999); save(); enterWorld(true); } }; titleScreen();\n})();`);
        assert.notEqual(body, source, 'fixture installed'); return route.fulfill({ contentType: 'text/javascript', body });
      });
      await page.goto(URL, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.mapTest);
      const start = async (x, y, view) => {
        await page.evaluate(o => mapTest.start('world', o), { x, y, view });
        await page.waitForFunction(() => window.__AVX?.map.id === 'world' && !__AVX.switchingView && !__AVX.paused, null, { timeout: 30000 });
      };

      for (const [place, x, y] of [['Willowmere', 257, 320], ['Neon Harbor', 232, 220], ['Rimehold', 292, 190], ['corner', 60, 60]]) {
        await start(x, y, '2d');
        for (const mode of ['world', 'region', 'local']) {
          await page.evaluate(m => __AVX.setMapMode(m), mode); await page.waitForTimeout(150);
          const seen = await page.evaluate(() => {
            const box = el => { const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, name: el.textContent || el.className, cut: el.scrollWidth > el.clientWidth + 1 }; };
            const all = s => [...document.querySelectorAll(s)].map(box);
            return { names: all('.xmap.is-open .xmap-poi b, .xmap.is-open .xmap-name'), towns: all('.xmap-poi-town b').length, key: document.querySelector('.xmap-key').innerText,
              badges: all('.xmap-poi, .xmap-goal:not([hidden]), .xmap-player'), pins: [...document.querySelectorAll('.xmap-poi')].map(el => ({ ...box(el), kind: /xmap-poi-(\w+)/.exec(el.className)[1], label: el.querySelector('b') && box(el.querySelector('b')) })),
              lines: [...document.querySelectorAll('.xmap-poi, .xmap-poi b, .xmap-name')].filter(el => ['::before', '::after'].some(p => { const c = getComputedStyle(el, p); return c.content !== 'none' && parseFloat(c.width) > 6 && parseFloat(c.height) <= 4; })).length + document.querySelectorAll('.xmap-stage line, .xmap-stage path.leader').length, map: box(document.querySelector('.xmini')), panel: box(document.querySelector('.xmap')),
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
          // no name lies on a pin, the goal or the player, and no line is needed to tell whose name it is
          for (const n of seen.names) for (const b of seen.badges) assert(!over(n, b), `${at}: ${n.name} lies on a pin`);
          assert.equal(seen.lines, 0, `${at}: names have no leader lines`);
          const gap = (a, b) => Math.hypot(Math.max(a.l - b.r, 0, b.l - a.r), Math.max(a.t - b.b, 0, b.t - a.b)), towns = seen.pins.filter(p => p.kind === 'town');
          for (const p of seen.pins) if (p.label) for (const q of towns) if (q.l !== p.l || q.t !== p.t) assert(gap(p.label, p) < gap(p.label, q), `${at}: ${p.label.name} is nearer another town's pin`);
          const key = ['Town', 'Shop', 'Inn', 'Cave', 'Ruins', 'Exit / ladder', 'House / inn', 'Main story'].filter(word => new RegExp(`(^|\\s)${word}(\\s|$)`).test(seen.key.replace(/\s+/g, ' ')));
          if (mode === 'world') {
            assert.equal(seen.towns, 6, `${at}: all six towns are named`); assert.deepEqual([...new Set(seen.pins.map(p => p.kind))], ['town'], `${at}: only towns have pins`); assert.equal(seen.pins.length, 6);
            seen.badges.forEach((a, i) => seen.badges.slice(i + 1).forEach(b => assert(!over(a, { l: b.l + 2.5, t: b.t + 2.5, r: b.r - 2.5, b: b.b - 2.5 }), `${at}: two pins overlap`)));
            for (const land of ['Harrowspine', 'Ember Wastes', 'Frostpeak Range', 'Wildwood March', 'Azure Littoral', 'Gravewind Reach']) assert(seen.names.some(n => n.name.replace('\n', ' ') === land), `${at}: ${land} is named`);
            assert(seen.names.length >= 14, `${at}: lands and waters are named (${seen.names.length})`);
            assert.deepEqual(key, ['Town', 'Main story'], `${at}: the key lists what is shown`);
            // Ember Wastes stays on the desert, not on the graveyard south of it
            const ember = seen.names.find(n => /^Ember\sWastes$/.test(n.name)), ty = ((ember.t + ember.b) / 2 - map.t) / (map.b - map.t) * 550; assert(ty > 180 && ty < 350, `${at}: Ember Wastes lies on its desert (row ${ty.toFixed(0)})`);
          }
          if (mode === 'local') { for (const p of seen.pins) if (p.label) assert(['town', 'village', 'cave', 'ruin', 'shop', 'inn', 'exit'].includes(p.kind), `${at}: a ${p.kind} is named`); for (const [word, kind] of [['Cave', 'cave'], ['Ruins', 'ruin']]) assert.equal(key.includes(word), seen.pins.some(p => p.kind === kind), `${at}: a ${kind} in view is in the key`); assert.equal(key.includes('Town'), seen.pins.some(p => p.kind === 'town'), `${at}: a town in view is in the key`); /* Local opens first, so it names the places around the player */ }
          if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${size}-${place}-${mode}.png`) });
        }
        const again = await page.evaluate(() => { const ms = []; __AVX.setMapMode('world'); for (let i = 0; i < 5; i++) { __AVX.toggleMap(false); const t = performance.now(); __AVX.toggleMap(true); ms.push(performance.now() - t); } __AVX.toggleMap(false); return ms.sort((a, b) => a - b)[2]; });
        assert(again <= 50, `${size}: the map reopens at once (${again.toFixed(0)} ms)`);
      }

      // ---- every town in view is named, and no pin pays for it. Crowded places; at the first two names used to go missing
      for (const [x, y] of [[66, 190], [240, 150], [157, 211], [159, 201], [257, 320], [262, 150], [292, 190], [232, 220]]) {
        await start(x, y, '2d');
        for (const mode of ['world', 'region']) {
          await page.evaluate(m => __AVX.setMapMode(m), mode); await page.waitForTimeout(100);
          const seen = await page.evaluate(mode => {
            const ex = __AVX, Art = AVWorldMap, m = ex.map, kinds = () => { const n = {}; for (const el of document.querySelectorAll('.xmap-poi')) { const k = /xmap-poi-(\w+)/.exec(el.className)[1]; n[k] = (n[k] || 0) + 1; } return n; };
            const box = el => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }, stage = box(document.querySelector('.xmap-pois')), scale = (stage[2] - stage[0]) / (mode === 'world' ? m.w : 165);
            const out = { kinds: kinds(), unnamed: [...document.querySelectorAll('.xmap-poi-town')].filter(el => !el.querySelector('b')).map(el => el.title), off: 0, covered: [], lands: [] };
            const names = [...document.querySelectorAll('.xmap-poi b, .xmap-name')].map(el => [el.textContent.replace('\n', ' '), box(el)]), pins = [...document.querySelectorAll('.xmap-poi, .xmap-goal:not([hidden]), .xmap-player')];
            for (const [name, a] of names) for (const el of pins) { const b = box(el); if (Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 0.6 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 0.6) out.covered.push(`${name} on ${el.title || el.className}`); }
            for (const el of document.querySelectorAll('.xmap-poi:not(.xmap-poi-town)')) out.off = Math.max(out.off, Math.hypot(parseFloat(el.style.marginTop) || 0, parseFloat(el.style.marginLeft) || 0));
            if (mode === 'world') for (const l of AVWorldGeography.mapModel(m).labels.filter(l => l.kind === 'land')) {   // a land's name lies on that land
              const found = names.find(([name]) => name === l.name); if (!found) continue; const [a, b, c, d] = found[1], Y = Math.round((b + d) / 2 / scale - stage[1] / scale - 0.5);
              out.lands.push([l.name, [0.1, 0.3, 0.5, 0.7, 0.9].filter(k => l.looks.includes(m.lookAt(Math.round((a + (c - a) * k - stage[0]) / scale - 0.5), Y))).length]);
            }
            // the same map without any names: which pins are there to begin with?
            const real = Art.pinNames; Art.pinNames = items => items.map(() => null); ex.poiKey = null; ex.drawMinimap(ex.o.questMarkers?.(m) || []); out.all = kinds(); Art.pinNames = real; ex.poiKey = null; ex.drawMinimap(ex.o.questMarkers?.(m) || []);
            return out;
          }, mode), at = `${size} ${x},${y} ${mode}`;
          assert.deepEqual(seen.unnamed, [], `${at}: every town in view is named`); assert.deepEqual(seen.kinds, seen.all, `${at}: no pin was taken off for a name`);
          assert(seen.off <= 36, `${at}: a pin that steps aside stays near its place (${seen.off} px)`); assert.deepEqual(seen.covered, [], `${at}: no name lies on a pin, the goal or the player`);
          // a player's badge that had to move points at the true spot
          const you = await page.evaluate(() => {
            const el = document.querySelector('.xmap-player'), s = el.style, c = getComputedStyle(el, '::before'), far = parseFloat(s.getPropertyValue('--far')), turn = parseFloat(s.getPropertyValue('--turn')), dx = parseFloat(s.marginLeft) || 0, dy = parseFloat(s.marginTop) || 0;
            return { off: Math.hypot(dx, dy), drawn: c.content !== 'none' && c.display !== 'none' && Math.abs(parseFloat(c.width) - far) < 0.5, miss: Math.hypot(dx + Math.cos(turn) * far, dy + Math.sin(turn) * far) };
          });
          assert.equal(you.drawn, you.off > 6, `${at}: the player's badge points home when it has moved (${JSON.stringify(you)})`); if (you.drawn) assert(you.miss < 0.5, `${at}: the pointer ends at the true spot (${you.miss})`);
          if (mode === 'world' && x === 157) assert(you.off <= 12, `${at}: the player stands near their true place (${you.off.toFixed(0)} px)`);
          if (mode === 'world') { assert(seen.lands.length >= 5, `${at}: lands are named (${seen.lands.length})`); for (const [name, on] of seen.lands) assert(on >= 3, `${at}: ${name} lies on its land (${on} of 5)`); }
        }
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
      // ---- in 3D the camera steps back at a tall landmark: its top and the player are both on screen
      if (size !== '375x667') {
        const marks = await page.evaluate(() => __AVX.map.landmarks.map(({ id, x, y }) => ({ id, x, y })));
        assert.equal(marks.length, 6); await start(marks[0].x, marks[0].y + 4, 'centered');
        for (const { id, x, y } of marks) {
          await page.evaluate(([x, y]) => { const p = __AVX.p; Object.assign(p, { x, y, px: x, py: y, mv: null }); __AVX.path = []; __AVX.party.forEach(f => Object.assign(f, { x, y, px: x, py: y, fx: x, fy: y })); __AVX.v3.camPos = null; }, [x, y + 4]);
          await page.waitForTimeout(size === '390x844' ? 2000 : 1500);
          const seen = await page.evaluate(id => {
            const v = __AVX.v3, l = __AVX.map.landmarks.find(l => l.id === id), info = v.renderer.info, auto = info.autoReset; info.autoReset = false; info.reset(); v.render(); const calls = info.render.calls; info.autoReset = auto;
            const mark = [...v.chunks.values()].flatMap(c => c.marks).find(m => Math.abs(m.group.position.x - l.x - 0.5) < 1.5 && Math.abs(m.group.position.z - l.y - 0.5) < 1.5), box = new THREE.Box3().setFromObject(mark.group);
            const on = (x, y, z) => { const q = new THREE.Vector3(x, y, z).project(v.camera); return [q.x, q.y]; };
            return { calls, top: on(l.x + 0.5, box.max.y, l.y + 0.5), feet: on(__AVX.p.px + 0.5, 0, __AVX.p.py + 0.5) };
          }, id);
          assert(seen.top[1] < 1 && seen.feet[1] > -0.6 && Math.abs(seen.top[0]) < 1, `${size} ${id}: its top and the player are in view ${JSON.stringify(seen)}`);
          { const most = id === 'signal-mast' ? MAST_CALLS[size] : MAX_CALLS; assert(seen.calls <= most, `${id}: ${seen.calls} draw calls, at most ${most}`); }
          console.log(`  ${id}: ${seen.calls} draw calls`);
        }
      }
      assert.deepEqual(errors, [], `${size}: no page errors`); console.log(`ok ${size}`); await page.context().close();
    }
    console.log('World map and overworld checks passed.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
