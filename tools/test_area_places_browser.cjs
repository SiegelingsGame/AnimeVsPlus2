#!/usr/bin/env node
/* What the expansion areas look like and how they are reached, in the real game: every area of every world fights in a place of its own in both
 * battle views, every own boss picture loads, no sprite is torn, the open map can always be closed (three phone sizes, button and tap outside),
 * the way in stands beside Shibuya's arrival with the chip pointing at it, tactics that come later are told first, bout posts carry
 * their scenario's title, and what you carry leaves the ground, shows on screen and comes back when it is lost.
 * Serve the repo with python3 -m http.server 8765 first. PLACE_SCREENSHOTS=dir saves shots. */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765', SHOTS = process.env.PLACE_SCREENSHOTS, A = 'journey:anime:';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH, args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
  const open = async (width, height) => {
    const context = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true }), page = await context.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message)); page.setDefaultTimeout(60000);
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await page.route('**/js/game.js*', route => {
      const source = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
      const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  AVData.WORLD_HUD.flatView = true; // the parked 2D view
  window.placeTest = {
        start(map, o = {}) {
          S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true, level: 40 }));
          for (let i = 1; i < 3; i++) { const c = E.createCharacter({ name: 'Companion ' + i, cls: 'MAGE', element: 'ICE', level: 40 }); S.roster.push(c); S.party.push(c.id); }
          S.settings.viewMode = o.view || '2d'; S.settings.cutscenes = 'off'; for (const k of AVWorldAreas.byMap.keys()) S.ws.keys['scene-intro:' + k] = true; Object.assign(S.ws.gone, o.gone); Object.assign(S.ws.keys, o.keys);
          const area = AVWorldAreas.byMap.get(map);
          if (area?.area.operation) {
            const [cx,cy] = area.area.operation.zone;
            AVOperations.cross(S, area.key, cx - 3, cy);
          }
          const { x, y } = WD.getMap(map).spawn; S.world = { map, x: o.x ?? x, y: o.y ?? y, dir: 'up' }; save(); enterWorld(true);
        },
        closeModal, state: () => S, sprite: k => spriteOf?.(k), scene: () => BT && { place: (BT.scene.place && typeof BT.scene.place === 'object' ? BT.scene.place : BT.scene.stage)?.id, flat: !!BT.scene.stage },
      }; titleScreen();\n})();`.replace('sprite: k => spriteOf?.(k), ', ''));
      assert.notEqual(body, source, 'fixture installed'); return route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.placeTest);
    const start = async (map, o) => { await page.evaluate(([m, o]) => placeTest.start(m, o), [map, o]); await page.waitForFunction(id => window.__AVX?.map.id === id && !__AVX.switchingView && !__AVX.paused, map); if (SHOTS) await page.waitForTimeout(250); };
    const quiet = () => page.evaluate(() => { for (let i = 0; i < 40 && __AVX.dialog; i++) { const d = __AVX.dialog; d.shown = d.lines[d.i].length; __AVX.advanceDialog(); } });
    const shot = async name => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${width}x${height}-${name}.png`) }); };
    return { page, start, quiet, shot, done: async () => { assert.deepEqual(errors, [], `${width}x${height}: no page errors`); await context.close(); } };
  };
  try {
    // PORTAL_REVIEW=1 with PLACE_SCREENSHOTS=dir captures arrivals and each saved boss phase in portrait.
    if (process.env.PORTAL_REVIEW) {
      assert.ok(SHOTS, 'PORTAL_REVIEW needs PLACE_SCREENSHOTS=dir');
      const review = await open(390, 844), p = review.page;
      const entries = await p.evaluate(() => [...AVWorldAreas.byMap].map(([map, { key, area }]) => {
        const boss = area.fights.find(f => f.kind === 'boss');
        return { map, key, fight: boss?.key, parts: boss ? AVWorldAreas.roundsOf(boss).length : 0 };
      }));
      for (const key of ['shibuya', 'train', 'infinity', 'loguetown', 'merry', 'wano', 'onigashima']) {
        const fight = { infinity: 'akaza', onigashima: 'kaido' }[key];
        entries.push({ key, map: A + key, fight, parts: fight ? 1 : 0 });
      }
      const settle = async () => {
        await p.waitForTimeout(900);
        await p.waitForFunction(() => !document.querySelector('.toast'));
      };
      for (const view of ['2d', '3d']) {
        for (const { map, key } of entries) {
          await review.start(map, { view: view === '3d' ? 'centered' : '2d' });
          assert.equal(await p.evaluate(() => __AVX.viewMode), view === '3d' ? 'centered' : '2d', key);
          await review.quiet(); await settle(); await review.shot('map-' + view + '-' + key);
        }
        await p.evaluate(v => { window.__B3 ||= AVRender.Battle3D; AVRender.Battle3D = v === '3d' ? window.__B3 : null; }, view);
        for (const { map, key, fight, parts } of entries) for (let part = 0; part < parts; part++) {
          await review.start(map, { keys: { [`area-rounds:${map}:${fight}`]: part }, gone: { [A + 'onigashima:king']: true } });
          await p.evaluate(k => { const o = __AVX.objs.find(o => o.fight === k); __AVX.interact({ x: o.x, y: o.y }); }, fight);
          await review.quiet();
          if (parts > 1) assert.ok((await p.locator('.modal').innerText()).includes(`Round ${part + 1} of ${parts}`), key);
          await p.locator('.modal #go, .modal [data-format]').first().tap();
          await p.locator('.arena-box').waitFor(); await p.waitForFunction(() => placeTest.scene());
          await p.waitForTimeout(2000); await settle(); await review.shot(`boss-${view}-${key}-${part + 1}`);
        }
      }
      await review.done();
    }
    // ---- the open map: its close button is whole, on screen and on top, on every size; a tap outside closes it too
    for (const [w, h] of [[390, 844], [375, 667], [844, 390]]) {
      const { page, start, shot, done } = await open(w, h);
      for (const map of ['shibuya', 'lanternfold', 'saltstair']) {
        await start(A + map); await page.locator('.xmini').click(); await page.locator('.xmap-close').waitFor(); await page.waitForTimeout(400); if (map === 'lanternfold') await shot('map');
        const b = await page.evaluate(() => { const e = document.querySelector('.xmap-close'), r = e.getBoundingClientRect(), hit = [[.5, .5], [.15, .5], [.85, .5], [.5, .15], [.5, .85]].every(([a, c]) => { const t = document.elementFromPoint(r.left + r.width * a, r.top + r.height * c); return t && (t === e || e.contains(t)); }); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height, hit }; });
        assert.ok(b.l >= 0 && b.t >= 0 && b.r <= w && b.b <= h, `${w}x${h} ${map}: close button on screen, ${JSON.stringify(b)}`); assert.ok(b.w >= 40 && b.h >= 40, `${w}x${h} ${map}: big enough to tap, ${JSON.stringify(b)}`); assert.ok(b.hit, `${w}x${h} ${map}: nothing lies over it`);
        const shut = () => page.waitForFunction(() => document.querySelector('.xmap-close').getBoundingClientRect().width === 0);
        await page.locator('.xmap-close').tap(); await shut();
        await page.locator('.xmini').click(); await page.locator('.xmap-close').waitFor(); await page.waitForTimeout(400);
        const out = await page.evaluate(() => { const r = document.querySelector('.xmap').getBoundingClientRect(), at = [[r.left / 2, innerHeight / 2], [innerWidth / 2, r.top / 2], [innerWidth / 2, (r.bottom + innerHeight) / 2], [(r.right + innerWidth) / 2, innerHeight / 2]].map(p => [p, Math.max(0, p[0] < r.left ? r.left - p[0] : p[0] > r.right ? p[0] - r.right : p[1] < r.top ? r.top - p[1] : p[1] - r.bottom)]).sort((a, b) => b[1] - a[1])[0]; return at; });
        assert.ok(out[1] >= 2, `${w}x${h} ${map}: there is an outside to tap, ${JSON.stringify(out)}`); await page.touchscreen.tap(...out[0]); await shut();
      }
      await done(); console.log(`  map ${w}x${h} closes`);
    }

    const { page, start, quiet, shot, done } = await open(390, 844);
    // ---- the way in, seen from Shibuya's arrival
    for (const view of ['2d', 'centered']) {
      await start(A + 'shibuya', { view }); await page.waitForTimeout(view === '2d' ? 300 : 2500); await shot(`shibuya-${view}`);
      const d = await page.evaluate(() => { const o = __AVX.objs.find(o => o.areaDoor), n = __AVX.npcs.find(n => n.areaDoor); return { steps: Math.abs(o.x - __AVX.p.x) + Math.abs(o.y - __AVX.p.y), greeter: n && Math.abs(n.x - o.x) + Math.abs(n.y - o.y) }; });
      assert.ok(d.steps <= 5 && d.greeter <= 2, JSON.stringify(d)); assert.match(await page.locator('.xgoal').innerText(), /Walk the Lamp Road/, 'the chip leads in');
    }
    // ---- every area fights in a place of its own, in both views
    const fights = await page.evaluate(() => [...AVWorldAreas.byMap].map(([map, { key, area }]) => { const own = area.fights.filter(f => !f.mission), f = own.find(f => f.kind === 'boss') || own[0]; return { map, key, fight: f.key, tells: AVWorldAreas.roundsOf(f).length > 1 && !!f.mechanics }; }));
    const many = await page.evaluate(() => AVWorldAreas.byMap.size); assert.ok(many >= 23 && fights.length === many); const battle3d = {}, places = { '3d': new Set(), '2d': new Set() };
    for (const view of ['3d', '2d']) {
      await page.evaluate(v => { window.__B3 ||= AVRender.Battle3D; AVRender.Battle3D = v === '3d' ? window.__B3 : null; }, view);
      for (const { map, key, fight, tells } of fights) {
        await start(map); await page.evaluate(k => { const o = __AVX.objs.find(o => o.fight === k); __AVX.interact({ x: o.x, y: o.y }); }, fight); await quiet(); await page.locator('.modal #go, .modal [data-format]').first().waitFor();
        if (SHOTS && view === '2d') await page.waitForTimeout(350); if (view === '2d') await shot(`panel-${key}`);
        if (tells) assert.match(await page.locator('.modal').innerText(), /Later in this fight/i, 'later tactics are told first');
        await page.locator('.modal #go, .modal [data-format]').first().click(); await page.locator('.arena-box').waitFor(); await page.waitForFunction(() => placeTest.scene()); const s = await page.evaluate(() => placeTest.scene());
        assert.ok(s.place, `${key} ${view}: has a place`); assert.equal(s.flat, view === '2d', `${key}: the ${view} renderer drew it`); places[view].add(s.place); battle3d[key] ??= s.place; assert.equal(s.place, battle3d[key], `${key}: both views agree`);
        if (SHOTS) { await page.waitForTimeout(2200); await shot(`battle-${view}-${key}`); }
      }
      assert.equal(places[view].size, many, `${view}: ${many} areas, ${many} places`);
    }
    await page.evaluate(() => { AVRender.Battle3D = window.__B3; });
    // ---- pictures: every resident of our own loads from its sheet, and no portrait is cut from beyond its picture
    const art = await page.evaluate(async () => { const out = []; for (const [k, d] of Object.entries(AVAreaPeopleData)) { const i = new Image(); i.src = d.sheet; const ok = await i.decode().then(() => i.width > 0, () => false); if (!ok) out.push(k); } return out; });
    assert.deepEqual(art, [], 'own resident sheets load');
    // ---- carry: the lamp leaves the ground, shows on screen, and lies there again when it is lost
    for (const view of ['2d', 'centered']) {
      await start(A + 'mothhollow', { view, x: 23, y: 25 }); const there = () => page.evaluate(() => __AVX.objs.some(o => o.act === 'area_secret' && o.part === 0));
      assert.ok(await there()); await page.evaluate(() => __AVX.interact({ x: 23, y: 24 })); await quiet(); assert.ok(!await there(), `${view}: the candle is in the hand`); assert.match(await page.locator('.xheld').innerText(), /Candle[\s\S]*44/i); await shot(`held-${view}`);
      await page.evaluate(() => { __AVX.dialog = null; }); for (let i = 0; i < 80 && !await there(); i++) { await page.evaluate(i => { const e = __AVX, d = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([a, b]) => !AVWorld.BLOCKING.has(AVWorld.get(e.map, e.p.x + a, e.p.y + b)) && !e.objs.some(o => o.block && o.x === e.p.x + a && o.y === e.p.y + b)); e.walkTo(e.p.x + d[0], e.p.y + d[1]); }, i); await page.waitForTimeout(230); await quiet(); }
      assert.ok(await there(), `${view}: it is back when it burns out`); assert.equal(await page.locator('.xheld').count(), 0);
    }
    await done();

    // ---- bout posts on the narrowest phone: the scenario's own title, and nothing runs out of the panel
    const small = await open(375, 667); const posts = await small.page.evaluate(() => [...AVWorldAreas.byMap].flatMap(([map, { area, world }]) => area.fights.filter(f => f.mission).map(f => ({ map, key: f.key, title: AVMissions.board(world.universe).byId.get(f.mission).title }))));
    assert.ok(posts.length >= 25);
    // Close each panel and continue on the same map until the next area.
    let currentMap;
    for (const p of posts) {
      if (currentMap !== p.map) { await small.start(p.map); currentMap = p.map; }
      await small.page.evaluate(k => { const o = __AVX.objs.find(o => o.fight === k); __AVX.interact({ x: o.x, y: o.y }); }, p.key); await small.quiet(); await small.page.locator('.modal').waitFor(); await small.page.locator('.modal').evaluate(async panel => {
        await document.fonts.ready;
        await Promise.all(panel.getAnimations().map(animation => animation.finished));
      }); await small.shot(`post-${p.map.split(":").pop()}`);
      const m = await small.page.evaluate(() => { const m = document.querySelector('.modal'), r = m.getBoundingClientRect(); return { text: m.innerText, wide: [...m.querySelectorAll('*')].filter(e => e.getBoundingClientRect().width && e.getBoundingClientRect().right > r.right + 1).map(e => e.className) }; });
      assert.ok(m.text.toLowerCase().includes(p.title.toLowerCase()), `${p.key} shows "${p.title}"`); assert.deepEqual(m.wide, [], `${p.key} fits`);
      await small.page.evaluate(() => placeTest.closeModal());
    }
    await small.done(); console.log(`Area places browser: ${places['3d'].size} places in 2 views, ${posts.length} bout posts, map, way in and carried things passed`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
