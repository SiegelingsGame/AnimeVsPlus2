#!/usr/bin/env node
// Scratch only: pictures for the player-feedback work (towns in 3D, NPC talk, film bars, landscape tab, install hint).
// Serve the repo with python3 -m http.server 8765 first. OUT=dir.
const fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765', OUT = process.env.OUT || 'out', ROOT = process.env.REPO || process.cwd();
fs.mkdirSync(OUT, { recursive: true });
const log = (...a) => { console.log(...a); fs.appendFileSync(path.join(OUT, 'log.txt'), a.join(' ') + '\n'); };
(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const open = async (width, height, o = {}) => {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: o.ua, ...(o.screen && { screen: o.screen }) });
    const page = await context.newPage(); page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    if (!o.guide) await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await page.route('**/js/game.js*', route => {
      const source = fs.readFileSync(path.join(ROOT, 'js/game.js'), 'utf8');
      const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  window.shotTest = {
          start(map, o = {}) {
            S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true }));
            for (let i = 1; i < (o.party || 3); i++) { const c = E.createCharacter({ name: 'Pal ' + i, cls: 'MAGE', element: 'ICE' }); S.roster.push(c); S.party.push(c.id); }
            S.settings.viewMode = o.view || 'centered'; S.settings.cutscenes = 'off'; S.settings.graphics = 'low';
            Object.assign(S.ws.keys, { 'beat:unbound:origin': 1 }, o.keys || {});
            const { x, y } = WD.getMap(map).spawn; S.world = { map, x: o.x ?? x, y: o.y ?? y, dir: o.dir || 'up' }; save(); enterWorld(true);
          },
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
  const run = async (label, fn) => { try { await fn(); log('ok', label); } catch (e) { log('FAIL', label, e.message.split('\n')[0]); } };
  // ---- towns in 3D: spawn and middle, phone upright, sideways, and sideways in a browser tab
  for (const [w, h, tag] of (process.env.SIZES || 'tall,wide,tab').split(',').map(t => ({ tall: [390, 844, 'tall'], wide: [844, 390, 'wide'], tab: [740, 320, 'tab'] })[t])) {
    const page = await open(w, h);
    for (let ri = 0; ri < 6; ri++) await run(`town ${ri} ${tag}`, async () => {
      await start(page, `town:${ri}`, {});
      await shot(page, `town${ri}-${tag}-spawn`);
      const mid = await page.evaluate(() => { const m = __AVX.map; return [Math.floor(m.w / 2), Math.floor(m.h / 2)]; });
      await page.evaluate(([x, y]) => { const p = __AVX.p; const free = []; for (let r = 0; r < 6; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (!__AVX.blocked(x + dx, y + dy)) free.push([x + dx, y + dy]); const [fx, fy] = free[0]; p.x = p.px = fx; p.y = p.py = fy; p.mv = null; }, mid);
      await page.waitForTimeout(1500); await shot(page, `town${ri}-${tag}-middle`);
    });
    if (tag === 'tall') await run('npc talk', async () => {
      await start(page, 'town:0', {});
      await page.evaluate(() => { const n = __AVX.npcs.find(n => n.name && !n.animal && n.quest == null && !n.shop && !/Gate|Guard/.test(n.name)) || __AVX.npcs.find(n => n.name && !n.animal); const p = __AVX.p; p.x = p.px = n.x; p.y = p.py = n.y + 1; p.mv = null; __AVX.interact({ x: n.x, y: n.y }); });
      await page.waitForTimeout(1500); await shot(page, 'talk-1');
      for (let i = 0; i < 12; i++) { await page.evaluate(() => { const d = __AVX.dialog; if (d) { d.shown = 999; __AVX.advanceDialog(); } }); await page.waitForTimeout(200); }
      await page.waitForTimeout(800); await shot(page, 'talk-2');
      const where = await page.evaluate(() => [...document.querySelectorAll('.xreplies button')].find(b => /Where/.test(b.textContent)));
      if (await page.evaluate(() => !![...document.querySelectorAll('.xreplies button')].find(b => /Where/.test(b.textContent)))) {
        await page.evaluate(() => [...document.querySelectorAll('.xreplies button')].find(b => /Where/.test(b.textContent)).click());
        await page.waitForTimeout(600); await page.evaluate(() => { const d = __AVX.dialog; d.shown = 999; __AVX.tickDialog(0); }); await page.waitForTimeout(400); await shot(page, 'talk-3-where');
        await page.evaluate(() => document.querySelector('.xreplies button').click());
        await page.waitForTimeout(600); await page.evaluate(() => { const d = __AVX.dialog; d.shown = 999; __AVX.tickDialog(0); }); await page.waitForTimeout(400); await shot(page, 'talk-4-answer');
      }
      log('talk dialog open after reading:', await page.evaluate(() => !!__AVX.dialog), await page.evaluate(() => [...document.querySelectorAll('.xreplies button')].map(b => b.textContent).join(' | ')));
    });
    log('errors', tag, JSON.stringify(page.errors.slice(0, 5)));
    await page.context().close();
  }
  // ---- the title's live town (Willowmere for a new player) against its still
  for (const [w, h] of [[390, 844], [1280, 720]]) await run(`title ${w}`, async () => {
    const page = await open(w, h);
    await page.waitForTimeout(500); await shot(page, `title-${w}-still`);
    await page.waitForFunction(() => document.querySelector('.live'), null, { timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(400); await shot(page, `title-${w}-live`);
    await page.context().close();
  });
  // ---- the prologue film sideways
  for (const [w, h] of [[844, 390], [740, 320], [390, 844]]) await run(`film ${w}x${h}`, async () => {
    const page = await open(w, h);
    for (const start of [4300, 17000, 27000]) {
      await page.evaluate(async start => {
        const app = document.querySelector('#app'); app.replaceChildren(); window.AVFilm.run.now = null; window.testFilm?.close();
        const kin = AVPrologue.family(null), [sister, child] = await Promise.all([AVLpcCustom.register('t_sister', kin.sister), AVLpcCustom.register('t_child', kin.child)]);
        window.testFilm = AVPrologueCinematic.play({ sister, child, graphics: () => 'low', start }, ({ cover }) => cover.remove());
      }, start);
      await page.waitForFunction(t => AVFilm.run.now?.t >= t, start + 500, { polling: 50, timeout: 60000 });
      await shot(page, `film-${w}x${h}-${start}`);
    }
    await page.context().close();
  });
  // ---- install guide on a phone, sideways in a tab
  const android = 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
  const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1';
  for (const [ua, tag] of [[android, 'android'], [iphone, 'iphone']]) for (const [w, h] of [[740, 320], [390, 760]]) await run(`guide ${tag} ${w}`, async () => {
    const page = await open(w, h, { guide: true, ua, screen: w > h ? { width: 800, height: 412 } : { width: 412, height: 915 } });
    await page.waitForTimeout(2500); await shot(page, `guide-${tag}-${w}x${h}-title`);
    await page.evaluate(() => window.AVInstallGuide?.close?.());
    await start(page, 'town:0', {}); await page.waitForTimeout(3000); await shot(page, `guide-${tag}-${w}x${h}-world`);
    log('nudge', tag, w, await page.evaluate(() => { const c = document.querySelector('#installNudge'); return c ? c.className + ' | ' + c.textContent : 'none'; }));
    await page.context().close();
  });
  await browser.close();
})().catch(e => { log('CRASH', e.stack); process.exitCode = 1; });
