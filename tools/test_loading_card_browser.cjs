#!/usr/bin/env node
/**
 * The card shown while the overworld is built for the first time ("Unrolling the map…", withWorld in js/game.js).
 * The menus build the world ahead (warmWorld), so the card is for a player who is faster than that.
 * Goes through all three ways into the world by tapping, at 390x844 and 844x390:
 *  - Continue on the title screen and a new game, with the early build held back;
 *  - the end of the Battle Tutorial with the early build on: the world is ready, no card and no wait;
 *  - the card is on screen, and has been painted, before the world is built; afterwards it is gone;
 *  - the card fits the screen;
 *  - trying the tutorial again starts the tutorial, and the world does not cut in.
 * Set SHOTS=dir to keep pictures.
 *
 *   python3 -m http.server 8765 &   node tools/test_loading_card_browser.cjs
 */
'use strict';
const assert = require('assert/strict'), path = require('path');
const { chromium } = (() => { try { return require('playwright'); } catch { return require('/opt/node22/lib/node_modules/playwright'); } })();
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765/', SHOTS = process.env.SHOTS;

(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    for (const [width, height] of [[390, 844], [844, 390]]) {
      const context = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true }), page = await context.newPage(), errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      const open = async (early = false) => {
        await page.goto(URL, { waitUntil: 'load' });
        await page.evaluate(early => {
          if (!early) AVWorld.prepare = () => true; // warmWorld thinks it is done
          window.AVIntro = null; AVPrologue.due = () => false; window.builds = []; const build = AVWorld.overworld; let frames = 0, seen = 0;
          (function count() { frames++; if (!document.querySelector('.world-loading')) seen = 0; else if (!seen) seen = frames; requestAnimationFrame(count); })();
          AVWorld.overworld = () => {
            if (AVWorld.ready()) return build();
            const card = document.querySelector('.world-loading-card'), r = card?.getBoundingClientRect(), t = performance.now(), m = build();
            window.builds.push({ text: card?.textContent.replace(/\s+/g, ' ').trim(), painted: seen > 0, fits: !!r && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, ms: performance.now() - t }); return m;
          };
        }, early);
      };
      const inWorld = async (way, early = false) => {
        await page.waitForFunction(() => window.__AVX && document.querySelector('#world-host .xw'), null, { timeout: 60000 });
        const builds = await page.evaluate(() => window.builds), at = `${width}x${height} ${way}`;
        if (early) { assert.equal(builds.length, 0, `${at}: the world was ready`); assert.equal(await page.locator('.world-loading').count(), 0); console.log(`  ${at}: no wait`); return; }
        assert.equal(builds.length, 1, `${at}: the world is built once`);
        assert.match(builds[0].text || '', /Unrolling the map….*Rivers first, then roads\./, `${at}: the card is up before the world is built`);
        assert(builds[0].painted, `${at}: the card was painted first`); assert(builds[0].fits, `${at}: the card fits`);
        assert.equal(await page.locator('.world-loading').count(), 0, `${at}: the card is gone`);
        console.log(`  ${at}: card, then ${builds[0].ms.toFixed(0)} ms of building`);
      };
      const toStudio = async () => {
        const returning = await page.locator('[data-m="cont"]').count();
        await page.locator('.lp-adventure').click();
        if (returning) await page.click('#premade-path');
        await page.locator('#create-path').click(); await page.locator('#look-class').click(); };
      const lastStep = async button => { for (let i = 0; i < 12 && !(await page.locator(button).count()); i++) await page.locator('#step-next').click(); };

      await open(); await toStudio(); await lastStep('#go'); await page.locator('#go').click(); await inWorld('new game');
      await page.evaluate(() => window.__AVX.o.onMove?.(window.__AVX.state())); await page.waitForTimeout(300);
      await open(); await page.locator('[data-m="cont"]').click(); await page.click('#create-path'); await inWorld('Continue');

      await open(true); await toStudio(); await lastStep('#tutorial'); await page.locator('#tutorial').click();
      await page.locator('#newgame-go').click(); // with a save the game asks first, in a panel of its own (it was the browser's confirm box)
      const lessons = async () => {
        await page.locator('#ah-practice').getByText('Meet Sakura Haruno').waitFor(); await page.locator('#ah-practice [data-practice-next]').click();
        for (const [n, action] of ['basic', 'block', 'focus', 'enhancer', 'special', 'blitz', 'resolve', 'summon', 'ultimate'].entries()) {
          await page.locator('#ah-practice').getByText(`Lesson ${n + 1}/9`).waitFor();
          if (action === 'focus') await page.locator('#ah-practice [data-practice-next]').click(); else await page.locator(`.ahud [data-act="${action}"]:not([disabled])`).click();
        }
        await page.getByRole('heading', { name: 'You won!' }).waitFor();
      };
      await lessons();
      if (width < height) {
        await page.locator('#practice-retry').click(); await page.locator('#ah-practice').getByText('Meet Sakura Haruno').waitFor(); await page.waitForTimeout(2500);
        assert.equal(await page.locator('.world-loading, #world-host').count(), 0, 'the world does not cut into the second try'); await lessons();
      }
      await page.locator('#practice-finish').click(); await inWorld('after the tutorial', true);
      if (SHOTS) {   // hold the card on screen: no next frame, so no world
        await open(); await page.click('.lp-adventure'); await page.waitForSelector('#create-path');
        await page.evaluate(() => { window.requestAnimationFrame = () => 0; document.querySelector('#create-path').click(); });
        await page.waitForTimeout(200); await page.screenshot({ path: path.join(SHOTS, `loading-card-${width}x${height}.png`) });
      }
      assert.deepEqual(errors, []); await context.close();
    }
  } finally { await browser.close(); }
  console.log('The loading card is on screen before the world is built, and the menus build it before the tutorial ends.');
})().catch(e => { console.error(e); process.exit(1); });
