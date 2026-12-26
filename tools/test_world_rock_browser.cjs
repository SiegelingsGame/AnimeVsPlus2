// Rock of the open world in a real browser. 2D: it runs on over tile lines, onto open tiles as well. 3D: no sky shows through
// beside it, cut rock meets its neighbours and is lit by its new slope, and a long walk leaves nothing behind.
// Needs `python3 -m http.server 8765` in the repo (or GAME_URL). Set SHOTS=dir to keep screenshots, STEPS for a longer walk.
'use strict';
const assert = require('assert/strict'), fs = require('fs'), path = require('path');
const { chromium } = (() => { try { return require('playwright'); } catch { return require('/opt/node22/lib/node_modules/playwright'); } })();
const URL = process.env.GAME_URL || process.env.ANIME_VS_URL || 'http://127.0.0.1:8765/', SHOTS = process.env.SHOTS, STEPS = +process.env.STEPS || 420;
// Rock corners by tile; fourteen more are picked below from all over the map.
const CORNERS = [[222, 250], [433, 111], [90, 330], [66, 41], [305, 240], [150, 300], [222, 247], [330, 440], [36, 280], [300, 205]];

(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    for (const [width, height] of [[390, 844], [844, 390]]) {
      const size = `${width}x${height}`, page = await (await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })).newPage(), errors = [];
      page.on('pageerror', e => errors.push(e.message)); await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      await page.route('**/js/game.js*', route => {
        const src = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
        const body = src.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  AVData.WORLD_HUD.flatView = true; // the parked 2D view
  window.rockTest = { start(x, y, view) {
          S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true })); S.settings.viewMode = view; S.settings.cutscenes = 'off';
          S.world = { map: 'world', x, y, dir: 'up' }; save(); enterWorld(true); } }; titleScreen();\n})();`);
        assert.notEqual(body, src, 'fixture installed'); return route.fulfill({ contentType: 'text/javascript', body });
      });
      const start = async (x, y, view) => {
        await page.evaluate(([x, y, v]) => rockTest.start(x, y, v), [x, y, view]);
        await page.waitForFunction(() => window.__AVX?.map.id === 'world' && !__AVX.switchingView && !__AVX.paused, null, { timeout: 60000 });
      };
      const shot = async name => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `rock-${size}-${name}.png`) }); };
      await page.goto(URL, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.rockTest, null, { timeout: 60000 });

      if (width === 390) {   // ---- 2D: does js/explore.js draw what js/world_ground.js says lies on open tiles?
        // boulders stand on their shelf: rock drawn after them must not cut off their feet. Compare with the boulder drawn on top
        for (const [x, y] of [[443, 114], [335, 65]]) {
          await start(x, y, '2d'); await page.waitForTimeout(300);
          const feet = await page.evaluate(() => {
            const ex = __AVX, m = ex.map, K = AVWorld.K, DP = 12, E = 8, g = ex.lctx, scale = g.getTransform().a; let seen = 0; const cut = [];
            const dark = d => { let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] < 150) n++; return n; };
            const light = ex.drawLighting; ex.drawLighting = () => {}; ex.draw2D([]);
            for (const o of m.objs) {
              if (o.key !== 'o_boulder' || !o.onCliff || ex.tile(o.x, o.y + 1) !== K.CLIFF) continue;
              if (m.objs.some(q => q !== o && Math.abs(q.x - o.x) < 3 && q.y >= o.y && q.y < o.y + 4)) continue;   // another one may stand in front
              if (Math.abs(o.x - ex.p.x) < 3 && Math.abs(o.y - ex.p.y) < 4) continue;   // a boulder in front of the player is see-through
              const sx = ex.sx(o.x) + 5, sy = ex.sy(o.y) + DP - ex.heightAt(o.x, o.y) * E - 7; if (sx < 4 || sy < 20 || sx > ex.VW - 12 || sy > ex.VH - 12) continue;
              const box = [sx * scale, sy * scale, 6 * scale, 5 * scale].map(Math.round), was = dark(g.getImageData(...box).data); ex.drawObj(g, o); const whole = dark(g.getImageData(...box).data);
              seen++; if (was < whole * 0.9) cut.push(`${o.x},${o.y}: ${was} of ${whole}`);
            }
            ex.drawLighting = light; return { seen, cut };
          });
          assert(feet.seen >= 2, `${x},${y}: boulders are in view (${feet.seen})`); assert.deepEqual(feet.cut, [], `${x},${y}: no boulder is cut off at the foot`);
        }
        // under drifted snow the last slab of old paving leaves no dark line
        await start(324, 276, '2d'); await page.waitForTimeout(300);
        const line = await page.evaluate(() => {
          const m = __AVX.map, W = 16, H = 12, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }), art = AVWorldGround.painter(W, H); let snow = 0, stray = 0;
          for (let y = 274; y <= 288; y++) for (let x = 316; x <= 326; x++) {
            if (m.tiles[y * m.w + x] !== AVWorld.K.PLAZA) continue; g.clearRect(0, 0, W, H); art.wear(g, m, x, y, 0, 0); const d = g.getImageData(0, 0, W, H).data, at = (p, q) => (q * W + p) * 4;
            const white = i => d[i + 3] === 255 && d[i] + d[i + 1] + d[i + 2] > 600, ink = i => d[i + 3] > 100 && d[i] + d[i + 1] + d[i + 2] < 300;
            for (let q = 1; q < H - 1; q++) for (let p = 1; p < W - 1; p++) { if (white(at(p, q))) snow++; if (ink(at(p, q)) && (white(at(p - 1, q)) && white(at(p + 1, q)) || white(at(p, q - 1)) && white(at(p, q + 1)))) stray++; }
          }
          return { snow, stray };
        });
        assert(line.snow > 300, `snow lies over the paving (${line.snow})`); assert(line.stray <= line.snow * 0.005, `no dark line crosses the snow (${JSON.stringify(line)})`);
        console.log('  boulders and snow over paving', JSON.stringify(line));
        await start(60, 300, '2d'); await page.waitForTimeout(400);
        const drawn = await page.evaluate(() => {
          const ex = __AVX, m = ex.map, K = AVWorld.K, T = 16, DP = 12, G = AVWorldGround, proto = CanvasRenderingContext2D.prototype, real = proto.drawImage, kept = new Set();
          // crag pictures are the only ones as wide as a tile and higher than one with a shelf count
          let calls = 0; proto.drawImage = function (c, ...a) { if (c.high && a.length === 2) { calls++; kept.add(`${Math.round((a[0] + ex.cam.x) / T)},${Math.round((a[1] + c.high * 8 + ex.cam.y) / DP)}`); } return real.call(this, c, ...a); };
          ex.draw2D([]); proto.drawImage = real;
          const x0 = Math.ceil(ex.cam.x / T), y0 = Math.ceil(ex.cam.y / DP), x1 = Math.floor((ex.cam.x + ex.VW) / T) - 1, y1 = Math.floor((ex.cam.y + ex.VH) / DP) - 1, missing = []; let open = 0, sure = 0;
          for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
            if (m.tiles[y * m.w + x] === K.CLIFF || !G.besideRock(m, x, y)) continue; let hit = 0;
            for (let q = 0; q < DP; q++) for (let p = 0; p < T; p++) if (G.rockAt(m, x + (p + 0.5) / T, y + (q + 0.5) / DP)) hit++;
            if (!hit) continue; open += hit; sure++; if (!kept.has(`${x},${y}`)) missing.push([x, y]);
          }
          return { calls, open, sure, missing };
        });
        assert(drawn.sure >= 8 && drawn.open > 100, `there is rock over open tiles to look at (${JSON.stringify(drawn)})`);
        assert.deepEqual(drawn.missing, [], 'rock that reaches over an open tile is drawn there'); await shot('2d');
      }

      // ---- 3D: the picture below the horizon may not depend on the colour of the sky
      await start(222, 247, 'centered'); await page.waitForTimeout(600);
      const more = await page.evaluate(() => {
        const m = __AVX.map, w = m.w, K = AVWorld.K, rock = (x, y) => m.tiles[y * w + x] === K.CLIFF, ground = (x, y) => [K.GROUND, K.TALL, K.ROAD].includes(m.tiles[y * w + x]), all = [];
        for (let y = 60; y < 500; y++) for (let x = 60; x < 440; x++) if (rock(x + 1, y + 1) && ground(x, y) && ground(x, y + 1) && ground(x + 1, y) && rock(x + 2, y + 1) && rock(x + 1, y + 2) && (!m.safeTiles || m.safeTiles[y * w + x] >= 0)) all.push([x, y]);
        return Array.from({ length: 14 }, (_, i) => all[Math.floor((i + 0.5) * all.length / 14)]);
      });
      assert.equal(new Set([...CORNERS, ...more].map(String)).size, CORNERS.length + more.length, 'every corner is a different place');
      for (const [x, y] of [...CORNERS, ...more]) {
        await page.evaluate(([x, y]) => { const ex = __AVX, p = ex.p; Object.assign(p, { x, y, px: x, py: y, mv: null }); ex.path = []; ex.party.forEach(f => Object.assign(f, { x, y, px: x, py: y, fx: x, fy: y })); ex.v3.camPos = null; for (let i = 0; i < 30; i++) ex.v3.render(performance.now()); }, [x, y]);
        const pink = await page.evaluate(() => {
          const v = __AVX.v3, r = v.renderer, c = v.camera, W = 390, H = Math.round(W / c.aspect), target = new THREE.WebGLRenderTarget(W, H), { background, fog } = v.scene;
          const paint = color => { const bytes = new Uint8Array(W * H * 4); v.scene.background = new THREE.Color(color); v.scene.fog = null; r.setRenderTarget(target); r.clear(); r.render(v.scene, c); r.readRenderTargetPixels(target, 0, 0, W, H, bytes); return bytes; };
          const a = paint('#ff00ff'), b = paint('#00ff00'); r.setRenderTarget(null); target.dispose(); v.scene.background = background; v.scene.fog = fog;
          // rows count from below; look up to where the ground is 24 tiles away, well short of the horizon
          const far = new THREE.Vector3(c.position.x, 0, c.position.z - 24).project(c), rows = Math.min(H, Math.floor((far.y + 1) / 2 * H)), where = []; let n = 0;
          for (let i = 0; i < rows * W; i++) if (Math.abs(a[i * 4 + 1] - b[i * 4 + 1]) > 60) { n++; if (where.length < 6) where.push([i % W, H - 1 - Math.floor(i / W)]); }
          return { n, rows, H, where };
        });
        assert(pink.rows > pink.H * 0.35, `${size} ${x},${y}: enough of the view is checked (${JSON.stringify(pink)})`);
        assert.equal(pink.n, 0, `${size} ${x},${y}: the sky shows through beside rock ${JSON.stringify(pink)}`);
      }
      console.log(`  ${size}: no gaps at ${CORNERS.length + more.length} rock corners`); await shot('3d');

      // ---- 3D: rock in front of the party sinks out of the view, takes its boulders with it, and stands up again behind you
      for (const [x, y] of [[222, 250], [303, 235], [433, 111], [305, 240]]) {
        const front = await page.evaluate(([x, y]) => {
          const ex = __AVX, v = ex.v3, m = ex.map, go = (x, y) => { Object.assign(ex.p, { x, y, px: x, py: y, mv: null }); ex.path = []; ex.party.forEach(f => Object.assign(f, { x, y, px: x, py: y, fx: x, fy: y })); for (let i = 0; i < 24; i++) v.render(performance.now()); };
          go(x, y); let rock = 0, high = 0, off = 0;
          for (let b = y + 1; b <= y + 8; b++) for (let a = x - 2; a <= x + 2; a++) { const r = v.rocks.get(AVWorld.key(a, b)); if (!r) continue; rock++; high = Math.max(high, r.top * (r.share ?? 1)); }
          for (const c of v.chunks.values()) for (const batch of c.billboards) for (const p of batch.facing) { const r = p.home > 0.05 && v.rocks.get(AVWorld.key(Math.floor(p.x), Math.floor(p.z))); if (r) off = Math.max(off, Math.abs(p.y - p.home * (r.share ?? 1))); }
          const low = [...v.rocks.values()].filter(r => r.share < 0.9), list = low.map(r => [r.x, r.y]); go(x, y - 26);
          return { rock, high, off, left: list.filter(([a, b]) => { const r = v.rocks.get(AVWorld.key(a, b)); return r && r.share < 0.99 && b > y - 26 + 14; }).length };
        }, [x, y]);
        assert(front.rock > 4, `${size} ${x},${y}: there is rock in front`); assert(front.high < 0.6, `${size} ${x},${y}: it is out of the view (${JSON.stringify(front)})`);
        assert(front.off < 0.02, `${size} ${x},${y}: boulders stand on it (${JSON.stringify(front)})`); assert.equal(front.left, 0, `${size} ${x},${y}: rock behind the party stands`);
      }

      // ---- 3D: a long walk over many chunks, looking after every few steps
      const inspect = () => page.evaluate(() => {
        const v = __AVX.v3, parts = [...v.chunks.values()], at = new Map(); let wrong = 0, dark = 0, cut = 0, lost = 0, seams = 0;
        const on = new Set(parts.flatMap(c => c.terrain));
        for (const r of v.rocks.values()) {
          if (!on.has(r.mesh)) lost++; if (r.share < 1) cut++;
          const P = r.mesh.geometry.attributes.position.array, N = r.mesh.geometry.attributes.normal.array;
          for (let n = r.i; n < r.i + r.count; n++) if (r.home[n * 3 + 1] > 0) {   // every corner has one height, whichever tile or chunk asks
            const key = `${r.at[n * 2]},${r.at[n * 2 + 1]}`, y = P[n * 3 + 1], chunk = r.mesh, seen = at.get(key);
            if (!seen) at.set(key, { y, chunk }); else { if (seen.chunk !== chunk) seams++; if (Math.abs(seen.y - y) > 1e-4) wrong++; }
          }
          for (let n = r.i; n < r.i + r.count; n += 3) {
            const V = k => new THREE.Vector3().fromArray(P, (n + k) * 3), a = V(0), f = V(1).sub(a).cross(V(2).sub(a)); if (f.length() < 1e-6) continue;
            if (f.normalize().dot(new THREE.Vector3().fromArray(N, n * 3)) < 0.999) dark++;
          }
        }
        return { table: v.rocks.size, chunks: parts.reduce((n, c) => n + c.rock.length, 0), wrong, dark, cut, lost, seams, geometries: v.renderer.info.memory.geometries, textures: v.renderer.info.memory.textures };
      });
      const walk = [[222, 236], [222, 270], [290, 270], [290, 210], [150, 210], [150, 300], [257, 300]], way = [];
      for (let i = 1; i < walk.length; i++) { const [a, b] = walk[i - 1], [c, d] = walk[i], n = Math.max(Math.abs(c - a), Math.abs(d - b)); for (let k = 0; k < n; k++) way.push([a + (c - a) * k / n, b + (d - b) * k / n]); }
      const steps = Math.min(way.length, width === 390 ? STEPS : 90), seen = []; let cuts = 0, seams = 0;
      for (let from = 0; from < steps; from += 10) {
        await page.evaluate(list => { const ex = __AVX; ex.paused = true; for (const [x, y] of list) { Object.assign(ex.p, { x, y, px: x, py: y, mv: null }); ex.party.forEach(f => Object.assign(f, { x, y, px: x, py: y, fx: x, fy: y })); ex.v3.render(performance.now()); ex.v3.render(performance.now()); } ex.paused = false; }, way.slice(from, from + 10));
        const now = await inspect(), at = `${size} step ${from + 10}`; seen.push(now); cuts += now.cut; seams = Math.max(seams, now.seams);
        assert.equal(now.table, now.chunks, `${at}: the rock table holds the chunks on show and nothing else`); assert.equal(now.lost, 0, `${at}: no rock of a dropped chunk`);
        assert.equal(now.wrong, 0, `${at}: cut rock meets the rock beside it`); assert.equal(now.dark, 0, `${at}: every face is lit by its slope`);
      }
      assert(cuts > 0 && seams > 0, `${size}: the walk cut rock (${cuts}) and passed chunk lines in rock (${seams})`);
      const most = key => Math.max(...seen.map(s => s[key])), half = seen.slice(0, Math.ceil(seen.length / 2)), early = key => Math.max(...half.map(s => s[key]));
      if (width === 390) assert(most('geometries') < early('geometries') * 1.6 + 50, `the walk leaves no meshes behind (${early('geometries')} then ${most('geometries')})`);
      await page.evaluate(() => { window.oldView = __AVX.v3; __AVX.load('town:0', 15, 20, 'up', true); }); await page.waitForTimeout(500);
      assert(!(await page.evaluate(() => (window.oldView.rocks || new Map()).size)), `${size}: leaving the map empties the table`);
      console.log(`  ${size}: ${steps} steps, table up to ${most('table')}, geometries up to ${most('geometries')}, textures up to ${most('textures')}`);
      assert.deepEqual(errors, [], `${size}: no page errors`); console.log(`ok ${size}`); await page.context().close();
    }
    console.log('Rock checks passed.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
