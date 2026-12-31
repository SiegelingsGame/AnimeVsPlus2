#!/usr/bin/env node
/**
 * Fighter bubbles: tapping a fighter in battle floats its scan around it in the arena (js/game.js orbitHtml /
 * placeOrbit, js/battle3d.js screenAnchor) instead of opening the big Fighter Scan panel.
 * On an upright phone, a small phone and a sideways phone it checks that:
 *  - the bubbles show (name, HP, four stats, effects, trait, Moves and Full scan) and the big panel stays closed;
 *  - every bubble stays inside the open arena band, so none covers the HUD;
 *  - tapping a bubble opens its explanation; Moves swaps the stats for the fighter's moves;
 *  - Full scan opens the big panel and ✕ closes everything.
 * Set SHOTS=dir to keep pictures.
 *
 *   python3 -m http.server 8765 &   node tools/test_fighter_bubbles_browser.cjs
 */
'use strict';
const assert = require('assert/strict'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765/', SHOTS = process.env.SHOTS;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    for (const [name, width, height] of [['iphone', 393, 852], ['small', 375, 667], ['sideways', 852, 393]]) {
      const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: SHOTS ? 3 : 1, isMobile: true, hasTouch: true });
      const page = await ctx.newPage(), errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      // a hook to start a battle directly (same idea as tools/test_level_result_browser.cjs)
      await page.route('**/js/game.js*', async route => {
        const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'game.js'), 'utf8');
        const hook = `  window.__testBattle = () => {
          S = newState(E.createCharacter({ name: 'Hero', cls: 'SWORDSMAN', element: 'DEATH', isHero: true, universe: 'Naruto' }));
          S.wins = 3; S.settings.auto = false;
          const f1 = E.makeEnemy(D.REGIONS[0].enemies[0], 3), f2 = E.makeEnemy(D.REGIONS[0].enemies[1] || D.REGIONS[0].enemies[0], 3);
          startBattle({ type: 'stage', ri: 0, si: 0 }, { title: 'Wild Encounter', enemies: [f1, f2], level: 3 });
        };
        window.__poison = () => { const u = BT.B.units.find(x => x.side === 'party'); u.poison = 100; u.burn = 40; return u.uid; };
        titleScreen();
      })();`;
        const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, hook);
        if (body === source) throw Error('Battle hook not installed');
        await route.fulfill({ contentType: 'text/javascript', body });
      });
      await page.goto(URL, { waitUntil: 'load' });
      await page.waitForFunction(() => window.__testBattle);
      await page.evaluate(() => { window.AVIntro = null; window.__testBattle(); });
      await page.waitForSelector('.ahud .ah-party .bp', { timeout: 60000 });
      await page.waitForTimeout(3500);
      await page.evaluate(() => window.__poison());
      const at = `${name} ${width}x${height}`;
      // pictures only: the first-battle song toast would sit over the bubbles
      if (SHOTS) await page.addStyleTag({ content: '#toast-root { display: none !important; }' });
      // tap the fighter's party card (the same as tapping it in the arena)
      await page.locator('.ahud .ah-party .bp.party').first().click({ force: true });
      await page.waitForSelector('#ah-orbit:not([hidden]) .ao-ring');
      await page.waitForTimeout(900);
      assert(await page.locator('#battle-inspect').isHidden(), `${at}: the big panel stays closed`);
      const fit = await page.evaluate(() => {
        const spacer = document.querySelector('.ahud .ah-spacer').getBoundingClientRect(), out = [];
        // the open arena: the band between the title and the HUD, ending above any party card raised into it
        const band = { left: spacer.left, right: spacer.right, top: spacer.top, bottom: spacer.bottom };
        for (const card of document.querySelectorAll('.ahud .ah-party .bp')) { const r = card.getBoundingClientRect(); if (r.left < band.right && r.right > band.left && r.top > band.top + 120) band.bottom = Math.min(band.bottom, r.top - 10); }
        for (const el of document.querySelectorAll('#ah-orbit .ao-b, #ah-orbit .ao-btn, #ah-orbit .ao-name')) {
          const r = el.getBoundingClientRect();
          if (r.left < band.left - 1 || r.right > band.right + 1 || r.top < band.top - 1 || r.bottom > band.bottom) out.push(`${el.className} ${Math.round(r.left)},${Math.round(r.top)}-${Math.round(r.right)},${Math.round(r.bottom)} band ${Math.round(band.left)},${Math.round(band.top)}-${Math.round(band.right)},${Math.round(band.bottom)}`);
        }
        return { out, stats: document.querySelectorAll('#ah-orbit .ao-col.l .ao-b').length, fx: document.querySelectorAll('#ah-orbit .ao-col.r .ao-b.fx').length, visible: getComputedStyle(document.querySelector('#ah-orbit .ao-ring')).visibility };
      });
      assert.equal(fit.visible, 'visible', `${at}: the bubbles are on the fighter`);
      assert.equal(fit.stats, 4, `${at}: four stat bubbles`);
      assert(fit.fx >= 2, `${at}: burn and poison bubbles`);
      assert.deepEqual(fit.out, [], `${at}: every bubble stays in the arena band`);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-1-bubbles.png` });
      // a bubble explains itself
      await page.locator('#ah-orbit [data-scan-key="status:poison"]').click();
      await page.waitForSelector('#scan-tooltip:not([hidden])');
      assert.match(await page.locator('#scan-tooltip').innerText(), /Poison/, `${at}: the poison bubble explains poison`);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-2-tip.png` });
      await page.locator('#scan-tooltip [data-scan-close]').click();
      // Moves swap in for the stats
      await page.locator('#ah-orbit [data-orbit="moves"]').click();
      await page.waitForSelector('#ah-orbit .ao-move');
      assert.equal(await page.locator('#ah-orbit .ao-col.l .ao-b').count(), 0, `${at}: the stats make way for the moves`);
      await page.waitForTimeout(300);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-3-moves.png` });
      // Full scan opens the big panel; its ✕ closes everything
      await page.locator('#ah-orbit [data-orbit="full"]').click();
      await page.waitForSelector('#battle-inspect:not([hidden])');
      assert(await page.locator('#ah-orbit').isHidden(), `${at}: the bubbles give way to the full scan`);
      // it opens on the moves: one card per slot, all in view, with power, cost and a line about what each does
      const scan = await page.evaluate(() => {
        const box = document.querySelector('#battle-inspect .inspect-content'), cards = [...box.querySelectorAll('.scan-move')];
        return { hidden: box.scrollHeight - box.clientHeight, cards: cards.length, cut: cards.filter(c => c.scrollHeight > c.clientHeight + 1).length,
          bare: cards.filter(c => !c.classList.contains('locked') && ['.ah-name', '.ah-ap b', '.ah-cost', '.scan-does'].some(q => !c.querySelector(q)?.textContent.trim())).length };
      });
      assert.deepEqual({ ...scan, hidden: scan.hidden > 3 }, { hidden: false, cards: 4, cut: 0, bare: 0 }, `${at}: four whole move cards (${JSON.stringify(scan)})`);
      await page.waitForTimeout(300);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-4-full-scan.png` });
      await page.locator('#close-inspect').click();
      assert(await page.locator('#battle-inspect').isHidden() && await page.locator('#ah-orbit').isHidden(), `${at}: ✕ closes the scan`);
      // the bubbles' own ✕ closes them too
      await page.locator('.ahud .ah-party .bp.party').first().click({ force: true });
      await page.waitForSelector('#ah-orbit:not([hidden])');
      await page.locator('#ah-orbit [data-orbit="close"]').click();
      assert(await page.locator('#ah-orbit').isHidden(), `${at}: the bubbles close`);
      assert.deepEqual(errors, [], `${at}: no page errors`);
      console.log(`  ${at}: bubbles fit, explain, swap to moves, open the full scan and close`);
      await ctx.close();
    }
    console.log('Fighter bubbles check passed.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
