// Temporary (scratch branch): walk the open world's tall grass and count wild battles, then take pictures.
// Usage: SHOTS=dir SIDE=before|after node wild_battle_shots.cjs   (game served on 127.0.0.1:8765 from the repo in cwd)
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = 'http://127.0.0.1:8765/', SHOTS = process.env.SHOTS, SIDE = process.env.SIDE || 'side', STEPS = +(process.env.STEPS || 1000);
const label = SIDE === 'before' ? 'Before the change' : 'After the change';

(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await (await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
  await page.route('**/js/game.js*', route => {
    const src = fs.readFileSync(path.join(process.cwd(), 'js/game.js'), 'utf8');
    const body = src.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  window.wildTest = { start(x, y, view) { S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true })); S.settings.viewMode = view; S.settings.cutscenes = 'off';
      const m = WD.getMap('world'); S.world = { map: 'world', x: x ?? m.spawn.x, y: y ?? m.spawn.y, dir: 'right' }; save(); enterWorld(true); }, state: () => S }; titleScreen();\n})();`);
    if (body === src) throw new Error('fixture not installed');
    return route.fulfill({ contentType: 'text/javascript', body });
  });
  const ready = () => page.waitForFunction(() => window.__AVX?.map.id === 'world' && !__AVX.switchingView && !__AVX.paused, null, { timeout: 120000 });
  await page.goto(URL, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.wildTest, null, { timeout: 120000 });

  // Find a straight run of 10 open tall-grass tiles near the start, with nothing on it.
  await page.evaluate(() => { AVData.WORLD_HUD.flatView = true; wildTest.start(undefined, undefined, '2d'); }); await ready();
  const spot = await page.evaluate(() => {
    const ex = __AVX, m = ex.map, K = AVWorld.K, s = m.spawn, ok = (x, y) => ex.tile(x, y) === K.TALL && !ex.blocked(x, y) && !m.warps[`${x},${y}`] && !m.triggers?.[`${x},${y}`] && !m.fieldEncounters?.[`${x},${y}`];
    let best = null;
    for (let y = 2; y < m.h - 2; y++) for (let x = 2; x < m.w - 12; x++) {
      let n = 0; while (n < 10 && ok(x + n, y)) n++;
      if (n < 10) continue;
      const d = Math.abs(x - s.x) + Math.abs(y - s.y); if (!best || d < best.d) best = { x, y, d };
    }
    return best;
  });
  if (!spot) throw new Error('no tall grass run found');
  console.log('tall grass run at', spot);

  // Walk back and forth on it. Count tall-grass tiles entered and wild battles started (a battle is counted, not fought).
  const walks = [];
  for (let w = 0; w < +(process.env.WALKS || 1); w++) {
  await page.evaluate(({ x, y }) => wildTest.start(x, y, '2d'), spot); await ready();
  const r = await page.evaluate(async ({ x, y, STEPS }) => {
    const ex = __AVX, K = AVWorld.K; let steps = 0, fights = 0;
    ex.encounter = function () { fights++; };
    const enter = ex.enterTile.bind(ex); ex.enterTile = function () { if (this.tile(this.p.x, this.p.y) === K.TALL) steps++; return enter(); };
    for (const k of Object.keys(ex)) if (/^(dialog)$/.test(k) && ex[k]) ex.dialog = null;
    let goEast = true, guard = 0;
    while (steps < STEPS && guard++ < 200000) {
      if (ex.dialog) { ex.dialog = null; ex.paused = false; }
      if (!ex.path.length) { ex.walkTo(goEast ? x + 9 : x, y); goEast = !goEast; }
      window.advanceTime(16);
      if (guard % 500 === 0) await new Promise(r => setTimeout(r, 0));
    }
    return { steps, fights, guard };
  }, { ...spot, STEPS });
  walks.push(r); console.log('walk', w + 1, JSON.stringify(r));
  }
  const result = { steps: walks.reduce((a, r) => a + r.steps, 0), fights: walks.reduce((a, r) => a + r.fights, 0), walks: walks.map(r => r.fights) };
  console.log(SIDE, JSON.stringify(result), 'encounters', JSON.stringify(await page.evaluate(() => AVData.ENCOUNTERS)));
  if (SHOTS) fs.writeFileSync(path.join(SHOTS, `${SIDE}-result.json`), JSON.stringify({ ...result, spot, rates: await page.evaluate(() => AVData.ENCOUNTERS) }, null, 1));

  // The same spot in the normal 3D view, with a card that says what the walk found.
  await page.evaluate(({ x, y }) => wildTest.start(x + 5, y, 'centered'), spot); await ready(); await page.waitForTimeout(6000);
  const card = (r, extra) => page.evaluate(({ r, label, extra }) => {
    document.getElementById('wild-card')?.remove();
    const d = document.createElement('div'); d.id = 'wild-card';
    d.style.cssText = 'position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:99999;background:#fff7e0;color:#1b1430;border:4px solid #1b1430;box-shadow:0 6px 0 #1b1430;border-radius:14px;padding:8px 16px;font:600 15px/1.25 system-ui,sans-serif;text-align:center;max-width:620px';
    d.innerHTML = `<div style="font:800 20px/1.1 system-ui,sans-serif;letter-spacing:.5px">${label.toUpperCase()}</div><div>Walked <b>${r.steps}</b> steps in tall grass: <b style="font-size:19px">${r.fights}</b> wild battles started</div><div style="font-size:12px;opacity:.75">${extra}</div>`;
    document.body.appendChild(d);
  }, { r, label, extra });
  const rates = await page.evaluate(() => AVData.ENCOUNTERS);
  await card(result, `${rates.grace} safe steps, then a ${(rates.tall * 100).toFixed(2)}% chance each step in tall grass`);
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${SIDE}-tall-grass.png`) });
  console.log('page errors:', errors.length, errors.slice(0, 5).join(' | '));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
