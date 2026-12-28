// Serve the game on port 8765. Exercise real Abyss and combat docks through the title screen.
const assert = require('node:assert/strict'),
  { chromium } = require('playwright');
(async () => {
  const gaps = [];
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    for (const [width, height] of [
      [390, 844],
      [844, 390],
      [375, 667],
      [1366, 768],
    ]) {
      const p = await browser.newPage({
        viewport: { width, height },
        hasTouch: width < 1000,
        reducedMotion: width === 375 ? 'reduce' : 'no-preference',
      });
      if (process.env.TEST_INSETS && (width === 390 || width === 844)) {
        // Headless Chromium has no notch. Substitute only the env() inputs to the real styles.
        const insets = width === 390 ? { top: 47, bottom: 34 } : { left: 47, right: 47, bottom: 21 };
        await p.route('**/css/*.css*', async (route) => {
          const response = await route.fetch();
          const body = (await response.text()).replace(/env\(safe-area-inset-(\w+)\)/g,
            (_, side) => (insets[side] || 0) + 'px');
          await route.fulfill({ response, body });
        });
      }
      const errors = [];
      p.on('pageerror', (e) => errors.push(e.message));
      p.setDefaultTimeout(60000);
      await p.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      await p.goto(process.env.GAME_URL || 'http://127.0.0.1:8765');
      await p.evaluate(() => {
        window.AVIntro = null;
        window.AVAbyssIntro = null;
      });
      await p.click('[data-m=abyss]');
      const check = async (name) => {
        await p.waitForTimeout(400);
        const metrics = await p.evaluate((name) => {
          const rect = (s) => document.querySelector(s).getBoundingClientRect(),
            tray = rect(
              name === 'Scan' ? '#battle-inspect' : name === 'Pacts' ? '#pact-detail' : '.abyss-tray-card',
            );
          const dock =
            name === 'Scan'
              ? '#ah-dock .ah-'
              : name === 'Pacts'
                ? '.abyss-tree .abyss-'
                : '.abyss-shell .abyss-';
          const l = rect(dock + 'flank.l'),
            r = rect(dock + 'flank.r'),
            fab = rect(dock + 'fab');
          return {
            leftGap: l.top - tray.bottom,
            rightGap: r.top - tray.bottom,
            overlap: tray.bottom - fab.top,
            top: tray.top,
            centerOffset: (fab.left + fab.right - tray.left - tray.right) / 2,
            bottom: fab.bottom,
          };
        }, name);
        const { leftGap, rightGap, overlap, top, centerOffset, bottom } = metrics;
        console.log(width, name, leftGap, rightGap, overlap);
        if (Math.abs(leftGap) >= 1 || Math.abs(rightGap) >= 1 || overlap <= 0 ||
            top < 0 || Math.abs(centerOffset) >= 1 || bottom > height) {
          gaps.push({ width, name, metrics });
        }
        if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/' + name + width + '.png' });
      };
      await p.click('#abyss-roots');
      await p.click('#pact-inspect');
      await check('Pacts');
      await p.click('#roots-done');
      await p.click('#abyss-go');
      await p.waitForSelector('#abyss-map');
      await p.click('#abyss-party-btn');
      await check('Party');
      await p.click('.abyss-p-sheet [data-inspect="move:Basic"]');
      await check('Detail');
      await p.click('.party-detail [data-detail-back]');
      await p.click('.abyss-tray-x');
      await p.click('#abyss-menu-btn');
      await check('Menu');
      await p.click('#abyss-opt-guide');
      await check('Guide');
      await p.click('[data-guide-tab=rules]');
      await p.click('#abyss-guide-back');
      await p.click('#abyss-menu-btn');
      assert(await p.isHidden('#abyss-tray'));
      await p.click('#abyss-act');
      await p.click('.prebattle-actions #go');
      await p.waitForSelector('#bfab[data-uid]');
      await p.waitForTimeout(2200);
      await p.click('#bfab');
      await p.waitForSelector('#battle-inspect:visible, .ao-btn[data-orbit=full]:visible');
      if (await p.isHidden('#battle-inspect')) await p.click('.ao-btn[data-orbit=full]');
      await p.waitForSelector('#battle-inspect:visible');
      await check('Scan');
      await p.click('#close-inspect');
      assert(await p.isHidden('#battle-inspect'));
      assert.deepEqual(errors, []);
      await p.close();
    }
    assert.deepEqual(gaps, []);
  } finally {
    await browser.close();
  }
})();
