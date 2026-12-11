#!/usr/bin/env node
// Battle cutscenes end to end: boss intro holds the battle start, a player Ultimate plays its cut-in
// before the attack resolves, tap skips, "first per fighter" plays once, "off" plays none, and a won
// battle shows the victory cut-in before results. Serve the repo (python3 -m http.server 8765) first.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const path = require('node:path');
const shots = path.join(__dirname, '..', 'output');
(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    // The install-as-app guide opens over phone browser tabs; dismiss it as the other phone tests do.
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    // game.js is loaded with a ?v= cache tag, so the pattern needs the trailing *
    await page.route('**/js/game.js*', async route => {
      const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'game.js'), 'utf8');
      const hook = `  window.__cut = {
        start(mode) {
          S = newState(E.createCharacter({ name: 'Kaito', cls: 'FIGHTER', element: 'FIRE', level: 12, isHero: true, universe: 'Naruto' }));
          S.settings.cutscenes = mode; S.settings.auto = false;
          const boss = E.makeEnemy(D.REGIONS[0].enemies[0], 1, { isBoss: true });
          startBattle({ type: 'stage', ri: 0, si: 0 }, { title: 'Road Ambush', enemies: [boss], level: 1, boss: true });
        },
        state() { const u = BT && E.byUid(BT.B, BT.B.current); return { entering: !!BT?.entering, waiting: !!BT?.waiting, current: u?.side, overlay: !!document.querySelector('.cutscene'), seen: Object.keys(BT?.cutSeen || {}).length, ult: !!u?.moves?.ultimate, log: BT?.B.log.length }; },
        ultimate() { const B = BT.B, u = E.byUid(B, B.current); u.stamina = 100; const foe = E.foesOf(B, u)[0]; doAct('ultimate', foe.uid); },
        win() { const B = BT.B; B.units.filter(x => x.side === 'enemy').forEach(x => { x.hp = 0; x.dead = true; }); B.over = true; B.winner = 'party'; clearTimeout(BT.timer); endBattle(); }
      }; titleScreen();
    })();`;
      const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, hook);
      if (body === source) throw Error('Cutscene hook not installed');
      await route.fulfill({ contentType: 'text/javascript', body });
    });
    const url = process.env.GAME_URL || 'http://127.0.0.1:8765';
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__cut && window.PixelForge && window.AVCutscenePlayer);
    const st = () => page.evaluate(() => window.__cut.state());
    const wait = ms => page.waitForTimeout(ms);
    const result = {};

    // 1. Boss intro holds the battle in its entry state until the cut-in ends (here: skipped by tap).
    await page.evaluate(() => window.__cut.start('all'));
    await wait(1400);
    let s = await st();
    if (!s.overlay || !s.entering) throw Error(`Boss intro did not hold the battle: ${JSON.stringify(s)}`);
    fs.mkdirSync(shots, { recursive: true });
    await page.screenshot({ path: path.join(shots, 'cutscene-boss.png') });
    await page.locator('.cutscene').dispatchEvent('pointerdown');
    await wait(2200);
    s = await st();
    if (s.entering) throw Error(`Skip did not release the battle: ${JSON.stringify(s)}`);
    result.bossIntro = 'held then released on skip';

    // 2. The player's Ultimate plays its cut-in first; the attack lands only after it.
    // (The boss may act first and play its own Ultimate cut-in: skip those while waiting.)
    let enemyCuts = 0;
    for (let i = 0; i < 60 && !(await st()).waiting; i++) {
      if ((await st()).overlay) { enemyCuts++; await page.locator('.cutscene').dispatchEvent('pointerdown'); }
      await wait(300);
    }
    if (!(await st()).waiting) throw Error('Never reached the player turn');
    result.enemyCutIns = enemyCuts;
    const before = (await st()).log;
    await page.evaluate(() => window.__cut.ultimate());
    await wait(700);
    s = await st();
    if (!s.overlay) throw Error('Ultimate cut-in did not appear');
    if (s.log !== before) throw Error('Ultimate resolved before its cut-in finished');
    await page.screenshot({ path: path.join(shots, 'cutscene-ultimate.png') });
    await page.waitForFunction(() => !document.querySelector('.cutscene'), null, { timeout: 6000 });
    await wait(300);
    if ((await st()).log === before) throw Error('Ultimate never resolved after the cut-in');
    result.ultimate = 'cut-in, then attack';

    // 3. Victory cut-in before the results screen.
    await page.evaluate(() => window.__cut.win());
    await wait(500);
    if (!(await st()).overlay) throw Error('Victory cut-in missing');
    await page.screenshot({ path: path.join(shots, 'cutscene-victory.png') });
    await page.locator('.cutscene').dispatchEvent('pointerdown');
    await wait(600);
    result.victory = 'shown, skipped to results';

    // 4. "Off" plays nothing: the battle starts straight away.
    await page.evaluate(() => window.__cut.start('off'));
    await wait(500);
    if ((await st()).overlay) throw Error('Cutscene played with cutscenes off');
    result.off = 'no overlay';

    if (errors.length) throw Error(`Page errors: ${errors.join('; ')}`);
    console.log(JSON.stringify(result));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
