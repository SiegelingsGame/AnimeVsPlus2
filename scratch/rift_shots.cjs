#!/usr/bin/env node
// Scratch only: pictures of Willowmere's Universe Rift at the foot of the main street, its film, and the mailbox corner.
const fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765', OUT = process.env.OUT || 'out', ROOT = process.env.REPO || process.cwd();
fs.mkdirSync(OUT, { recursive: true });
const log = (...a) => { console.log(...a); fs.appendFileSync(path.join(OUT, 'log.txt'), a.join(' ') + '\n'); };
(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const open = async (width, height) => {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const page = await context.newPage(); page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await page.route('**/js/game.js*', route => {
      const source = fs.readFileSync(path.join(ROOT, 'js/game.js'), 'utf8');
      const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  window.shotTest = {
          start(map, o = {}) {
            S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true }));
            for (let i = 1; i < 3; i++) { const c = E.createCharacter({ name: 'Pal ' + i, cls: 'MAGE', element: 'ICE' }); S.roster.push(c); S.party.push(c.id); }
            if (o.level) S.roster.forEach(c => { c.level = o.level; });
            S.settings.viewMode = 'centered'; S.settings.cutscenes = 'off'; S.settings.graphics = 'low';
            Object.assign(S.ws.keys, { 'beat:unbound:origin': 1 }, o.keys || {});
            const { x, y } = WD.getMap(map).spawn; S.world = { map, x: o.x ?? x, y: o.y ?? y, dir: o.dir || 'up' }; save(); enterWorld(true);
          },
          film() { portalCinematic(true); },
          state: () => S,
        }; titleScreen();\n})();`);
      if (body === source) log('FIXTURE NOT INSTALLED');
      return route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.shotTest, null, { timeout: 60000 });
    return page;
  };
  const shot = (page, name) => page.screenshot({ path: path.join(OUT, name + '.png') });
  const start = async (page, map, o) => {
    await page.evaluate(([m, opts]) => shotTest.start(m, opts), [map, o]);
    await page.waitForFunction(id => window.__AVX?.map.id === id && !__AVX.switchingView && !__AVX.paused, map, { timeout: 60000 });
    await page.evaluate(() => { __AVX.dialog && __AVX.finishDialog(); });
    await page.waitForTimeout(2500);
    await page.evaluate(() => { __AVX.dialog && __AVX.finishDialog(); });
  };
  const put = async (page, x, y, dir) => { await page.evaluate(([x, y, dir]) => { const p = __AVX.p; p.x = p.px = x; p.y = p.py = y; p.mv = null; p.dir = dir; __AVX.party?.forEach?.((f, i) => { if (i) { f.x = f.px = x; f.y = f.py = y; } }); }, [x, y, dir]); await page.waitForTimeout(1800); };
  const run = async (label, fn) => { try { await fn(); log('ok', label); } catch (e) { log('FAIL', label, e.message.split('\n')[0]); } };
  const formed = { level: 8, keys: { 'beat:rift': 1 } };
  for (const [w, h, tag] of ['film', 'talk'].includes(process.env.ONLY) ? [] : [[390, 844, 'tall'], [844, 390, 'wide']]) {
    const page = await open(w, h);
    await run(`street ${tag}`, async () => {
      await start(page, 'town:0', { ...formed, x: 15, y: 20, dir: 'down' });
      log('rift', tag, await page.evaluate(() => JSON.stringify(__AVX.map.objs.filter(o => o.act === 'universePortal').map(o => [o.key, o.x, o.y, o.dx || 0]))));
      for (const [x, y, dir, name] of [[15, 19, 'down', 'street-19'], [15, 22, 'down', 'street-22'], [15, 23, 'up', 'behind-rift'], [13, 24, 'right', 'beside-rift'], [10, 22, 'up', 'mailbox-corner'], [10, 20, 'left', 'mailbox-corner-2']]) {
        await put(page, x, y, dir); await shot(page, `${name}-${tag}`);
      }
      log('use rift from 16,23:', await page.evaluate(async () => { const p = __AVX.p; p.x = p.px = 16; p.y = p.py = 23; return !!__AVX.nearbyPortal?.(); }));
    });
    log('errors', tag, JSON.stringify(page.errors.slice(0, 5)));
    await page.context().close();
  }
  if (process.env.ONLY === 'street' || process.env.ONLY === 'talk') await run('talk', async () => {
    const page = await open(390, 844);
    const town = await page.evaluate(() => [...Array(6).keys()].find(i => AVWorld.getMap(`town:${i}`).npcs.some(n => n.name === 'Nadia')));
    await start(page, `town:${town}`, {});
    await page.evaluate(() => { __AVX.npcs.forEach(n => { n.wander = 0; }); const n = __AVX.npcs.find(n => n.name === 'Nadia'); const p = __AVX.p; p.x = p.px = n.x + 1; p.y = p.py = n.y + 1; p.mv = null; p.dir = 'down'; n.wander = 0; __AVX.interact(); });
    await page.waitForTimeout(1200); await shot(page, 'talk-1-lines');
    for (let i = 0; i < 12 && await page.evaluate(() => !document.querySelector('.xreplies button')); i++) { await page.evaluate(() => { const d = __AVX.dialog; if (d) { d.shown = 999; __AVX.advanceDialog(); } }); await page.waitForTimeout(250); }
    await page.waitForTimeout(500); await shot(page, 'talk-2-menu');
    log('first menu', await page.evaluate(() => [...document.querySelectorAll('.xreplies button')].map(b => b.textContent).join(' | ')));
    if (await page.evaluate(() => [...document.querySelectorAll('.xreplies button')].some(b => /later/i.test(b.textContent)))) {
      await page.evaluate(() => [...document.querySelectorAll('.xreplies button')].find(b => /later/i.test(b.textContent)).click()); await page.waitForTimeout(600);
      for (let i = 0; i < 12 && await page.evaluate(() => !document.querySelector('.xreplies button')); i++) { await page.evaluate(() => { const d = __AVX.dialog; if (d) { d.shown = 999; __AVX.advanceDialog(); } }); await page.waitForTimeout(250); }
      await shot(page, 'talk-2b-menu');
    }
    const click = re => page.evaluate(re => [...document.querySelectorAll('.xreplies button')].find(b => new RegExp(re).test(b.textContent))?.click(), re);
    await click('Where'); await page.waitForTimeout(700); await shot(page, 'talk-3-where');
    await click('Inn'); await page.waitForTimeout(400); await page.evaluate(() => { const d = __AVX.dialog; if (d) { d.shown = 999; __AVX.tickDialog?.(0); } }); await page.waitForTimeout(600); await shot(page, 'talk-4-answer');
    log('talk menu', await page.evaluate(() => [...document.querySelectorAll('.xreplies button')].map(b => b.textContent).join(' | ')));
    await page.context().close();
  });
  for (const [w, h, tag] of ['street', 'talk'].includes(process.env.ONLY) ? [] : [[390, 844, 'tall'], [844, 390, 'wide']]) await run(`film ${tag}`, async () => {
    const page = await open(w, h);
    await start(page, 'town:0', { level: 8, x: 15, y: 12 });
    await page.evaluate(() => { const V = AVWorld3D.prototype, real = V.cutTrees; V.cutTrees = function (...a) { window.__v3 = this; return real.apply(this, a); }; shotTest.film(); });
    for (const t of [1500, 4500, 8000, 11500, 14600, 17800]) {
      await page.waitForFunction(t => window.AVFilm?.run?.now?.t >= t, t, { polling: 50, timeout: 90000 });
      await shot(page, `film-${tag}-${t}`);
      log('film', tag, t, await page.evaluate(() => { const v = window.__v3, ex = v?.ex; if (!v) return 'no v3'; const td = v.treeData || []; return JSON.stringify({ map: ex.map.id, adv: !!v.adventure, trees: td.length, cut: td.filter(d => d.scale < 0.5).length, south: td.filter(d => d.z > 26).length, cam: v.camPos && [v.camPos.x, v.camPos.y, v.camPos.z].map(n => +n.toFixed(1)), look: v.camLook && [v.camLook.x, v.camLook.z].map(n => +n.toFixed(1)), shot: !!ex.shot, fov: v.camera.fov, cuts: v.cutouts?.length }); }));
    }
    log('errors film', tag, JSON.stringify(page.errors.slice(0, 5)));
    await page.context().close();
  });
  await browser.close();
})().catch(e => { log('CRASH', e.stack); process.exitCode = 1; });
