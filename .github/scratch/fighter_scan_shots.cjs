// Pictures of the battle Fighter Scan. Usage: node fighter_scan_shots.cjs REPO_DIR OUT_DIR PORT
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('fs'), path = require('path');
const [REPO, OUT, PORT = '8765'] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const sizes = [['iphone', 393, 852], ['small', 375, 667], ['sideways', 852, 393]];
(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const report = [];
  for (const [name, W, H] of sizes) {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await page.route('**/js/game.js*', async route => {
      const src = fs.readFileSync(path.join(REPO, 'js', 'game.js'), 'utf8');
      const hook = `  window.__testScan = () => {
        S = newState(E.createCharacter({ name: 'Hero', cls: 'SWORDSMAN', element: 'DEATH', isHero: true, universe: 'Naruto' }));
        S.wins = 3; S.settings.auto = false;
        const f1 = E.makeEnemy(D.REGIONS[0].enemies[0], 3), f2 = E.makeEnemy(D.REGIONS[0].enemies[1] || D.REGIONS[0].enemies[0], 3);
        startBattle({ type: 'stage', ri: 0, si: 0 }, { title: 'Wild Encounter', enemies: [f1, f2], level: 3 });
      };
      window.__scan = (side, low) => { const u = BT.B.units.find(x => x.side === side); if (side === 'party') { u.poison = 100; u.burn = 40; } if (low) u.hp = Math.round(u.maxHp * .2); inspectBattleUnit(u.uid); };
      titleScreen();
    })();`;
      const body = src.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, hook);
      if (body === src) throw Error('hook not installed');
      await route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__testScan);
    await page.evaluate(() => { window.AVIntro = null; window.__testScan(); });
    await page.waitForSelector('.ahud .ah-party .bp', { timeout: 60000 });
    await page.waitForTimeout(4000);
    for (const [shot, side, low] of [['hero', 'party', false], ['foe', 'enemy', true]]) {
      await page.evaluate(([s, l]) => window.__scan(s, l), [side, low]);
      await page.waitForSelector('#battle-inspect:not([hidden])'); await page.waitForTimeout(700);
      await page.screenshot({ path: `${OUT}/${name}-${shot}.png` });
      const m = await page.evaluate(() => { const p = document.getElementById('battle-inspect'), b = p.getBoundingClientRect(), cs = getComputedStyle(p);
        return { top: Math.round(b.top), bottom: Math.round(b.bottom), left: Math.round(b.left), right: Math.round(b.right), scroll: p.scrollHeight > p.clientHeight + 1, sh: p.scrollHeight, chh: p.clientHeight, bg: cs.backgroundImage.slice(0, 80), vw: innerWidth, vh: innerHeight }; });
      report.push({ name, shot, ...m });
    }
    // the term pop-up opened from the scan
    await page.locator('#battle-inspect .scan-key').first().click({ force: true }); await page.waitForTimeout(500);
    await page.screenshot({ path: `${OUT}/${name}-tooltip.png` });
    report.push({ name, errors });
    await ctx.close();
  }
  fs.writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 1));
  console.log(JSON.stringify(report, null, 1));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
