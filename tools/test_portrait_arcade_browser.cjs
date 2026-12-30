#!/usr/bin/env node
/**
 * Portrait Arcade Diorama verification:
 * - Portrait phones (390x844, 375x667, 320x568, 402x817 with safe areas) mount .portrait-lounge with 0px scroll,
 *   2 live CRT TVs, live ANIME VS+ cabinet, VS TURBO II Abyss cabinet, alley cat, crisp paper-arcade cards,
 *   and directly-playable recessed boombox.
 * - Settings > Menu style swaps cleanly between Arcade (both orientations) and Simple (classic cards in both).
 * - Rotating between portrait and landscape swaps seamlessly between the portrait diorama (2 TVs) and landscape aisle (3 TVs).
 *
 * Serve with python3 -m http.server 8765, then run: node tools/test_portrait_arcade_browser.cjs
 */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';

(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROMIUM_PATH,
    args: ['--enable-unsafe-swiftshader'],
  });
  const errors = [];
  try {
    // 1. Fit & zero-scroll across portrait phone sizes including notch safe areas
    for (const [w, h, top, bottom] of [[390, 844, 47, 21], [402, 817, 59, 21], [375, 667, 20, 0], [320, 568, 20, 0]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });
      const p = await ctx.newPage();
      p.setDefaultTimeout(45000);
      p.on('pageerror', e => errors.push(`${w}x${h}: ${e.message}`));
      const cdp = await ctx.newCDPSession(p);
      await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top, bottom, left: 0, right: 0 } });
      await p.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      await p.goto(URL, { waitUntil: 'domcontentloaded' });
      await p.waitForSelector('[data-m="new"]');
      await p.click('[data-m="new"]');
      await p.locator('.intro-skip').click({ timeout: 3000 }).catch(() => {});
      await p.waitForSelector('.fighter-start.portrait-lounge[data-aisle-bg="ready"]');
      await p.waitForFunction(() => [...document.querySelectorAll('[data-crt-power]')].every(el => el.dataset.crtPower === 'on'), null, { timeout: 10000 });

      const m = await p.evaluate(({ top, bottom }) => {
        const box = s => document.querySelector(s)?.getBoundingClientRect();
        const chip = document.querySelector('#mute-chip:not([hidden])')?.getBoundingClientRect();
        const ids = ['back', 'create-path', 'premade-path', 'settings-path'];
        const bad = [];
        if (document.scrollingElement.scrollHeight > innerHeight + 1) bad.push(`vertical scroll ${document.scrollingElement.scrollHeight}>${innerHeight}`);
        if (document.scrollingElement.scrollWidth > innerWidth + 1) bad.push(`horizontal scroll ${document.scrollingElement.scrollWidth}>${innerWidth}`);
        for (const id of ids) {
          const r = document.getElementById(id).getBoundingClientRect();
          if (r.top < top - 1 || r.left < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight - bottom + 2) bad.push(`${id} outside safe viewport`);
          if (r.height < 43.9 || r.width < 43.9) bad.push(`${id} too small ${r.width.toFixed()}x${r.height.toFixed()}`);
          if (chip?.width && r.left < chip.right && r.right > chip.left && r.top < chip.bottom && r.bottom > chip.top) bad.push(`${id} overlaps mute chip`);
        }
        const bay = box('.portrait-av-bay'), bb = box('.bb-body'), dio = box('.portrait-diorama'), party = box('.cab-party-panel');
        if (!dio || dio.height < 110) bad.push(`diorama too short (${dio?.height})`);
        if (!party || party.width < 60 || party.height < 30) bad.push(`lower cabinet pause panel missing/tiny (${party?.width}x${party?.height})`);
        if (document.querySelectorAll('.vhs-rack').length) bad.push('unexpected side bars in portrait av bay');
        if (!bb || bb.width < innerWidth - 40) bad.push(`boombox not full width (${bb?.width}px in ${innerWidth}px)`);
        if (bay && bay.bottom > innerHeight - bottom + 2) bad.push(`av bay overflows bottom (${bay.bottom.toFixed()} > ${innerHeight - bottom})`);
        return {
          bad,
          tvs: document.querySelectorAll('.crt-tv').length,
          cabs: document.querySelectorAll('.arc-cab').length,
          cat: document.querySelectorAll('.alley-cat').length,
          lamps: document.querySelectorAll('.tube-lamp .fixture').length,
          partyRows: document.querySelectorAll('.cab-party-panel .save-member').length,
        };
      }, { top, bottom });
      assert.deepEqual(m.bad, [], `${w}x${h}: ${m.bad.join('; ')}`);
      assert.equal(m.tvs, 2, `${w}x${h}: expected 2 CRT TVs in portrait diorama`);
      assert.equal(m.cabs, 2, `${w}x${h}: expected 2 cabinets in portrait diorama`);
      assert.equal(m.cat, 1, `${w}x${h}: expected alley cat`);
      assert.equal(m.lamps, 4, `${w}x${h}: expected 4 hanging lamps`);
      assert.ok(m.partyRows >= 1, `${w}x${h}: expected party member rows in lower cabinet panel`);
      await ctx.close();
      console.log(`${w}x${h} portrait diorama layout passed`);
    }

    // 2. Interactive TVs, direct boombox, Abyss cabinet, Settings Simple swap-back & rotation
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const p = await ctx.newPage();
    p.setDefaultTimeout(45000);
    p.on('pageerror', e => errors.push(`flow: ${e.message}`));
    await p.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await p.goto(URL, { waitUntil: 'domcontentloaded' });
    await p.waitForSelector('[data-m="new"]');
    await p.click('[data-m="new"]');
    await p.locator('.intro-skip').click({ timeout: 3000 }).catch(() => {});
    await p.waitForSelector('.fighter-start.portrait-lounge[data-aisle-bg="ready"]');
    await p.waitForFunction(() => [...document.querySelectorAll('[data-crt-power]')].every(el => el.dataset.crtPower === 'on'), null, { timeout: 10000 });

    // Channel zap on TV 1
    const chBefore = await p.locator('.crt-tv.main .crt-ch').textContent();
    await p.click('.crt-tv.main .crt-ch-dial');
    const chAfter = await p.locator('.crt-tv.main .crt-ch').textContent();
    assert.notEqual(chAfter, chBefore, 'tapping CH should change Theatre channel');

    // Direct boombox interaction (no zoom overlay required in portrait)
    assert.equal(await p.locator('.bb-expand').count(), 0, 'portrait boombox is directly interactive');
    await p.click('.bb-skin-key');
    await p.waitForSelector('.bb-skins [data-back]');
    await p.click('.bb-skins [data-back]');
    await p.click('[data-play="B"]');
    await p.click('.bb-stop');

    // VS Turbo II Abyss cabinet boot in portrait
    await p.click('.turbo-stick');
    await p.waitForSelector('.broken[data-power="ready"]', { state: 'attached', timeout: 6000 });
    assert.match(await p.innerText('.descent-prompt'), /Start run/i);

    // Rotate to landscape -> 3-TV landscape arcade room, rotate back -> 2-TV portrait diorama
    await p.setViewportSize({ width: 844, height: 390 });
    await p.waitForSelector('.fighter-start.has-lounge:not(.portrait-lounge)');
    await p.waitForFunction(() => [...document.querySelectorAll('[data-crt-power]')].every(el => el.dataset.crtPower === 'on'), null, { timeout: 3000 });
    assert.equal(await p.locator('.crt-tv').count(), 3, 'landscape arcade has 3 CRT TVs');
    const landBox = await p.locator('.fighter-start-inner').boundingBox();
    assert.ok(landBox && landBox.width >= 760 && landBox.height >= 340, `landscape arcade did not refit cleanly (${JSON.stringify(landBox)})`);
    await p.setViewportSize({ width: 390, height: 844 });
    await p.waitForSelector('.fighter-start.portrait-lounge');
    await p.waitForFunction(() => [...document.querySelectorAll('[data-crt-power]')].every(el => el.dataset.crtPower === 'on'), null, { timeout: 3000 });
    assert.equal(await p.locator('.crt-tv').count(), 2, 'portrait arcade has 2 CRT TVs');

    // Simulate iOS Safari firing orientationchange ~100ms BEFORE viewport dimensions flip
    await p.evaluate(() => window.dispatchEvent(new Event('orientationchange')));
    await p.waitForTimeout(90);
    await p.setViewportSize({ width: 844, height: 390 });
    await p.waitForSelector('.fighter-start.has-lounge:not(.portrait-lounge)', { timeout: 5000 });
    assert.equal(await p.locator('.crt-tv').count(), 3, 'delayed iOS orientationchange still transitions to landscape arcade');
    await p.setViewportSize({ width: 390, height: 844 });
    await p.waitForSelector('.fighter-start.portrait-lounge', { timeout: 5000 });

    // Settings > Menu style: swap to Simple -> portrait uses classic card menu, persists in landscape too
    await p.click('#settings-path');
    await p.waitForSelector('.settings-shell');
    await p.waitForSelector('.departing', { state: 'detached', timeout: 8000 });
    assert.equal(await p.locator('[data-setting="mobileMenu"]').getAttribute('data-value'), 'arcade');
    await p.click('[data-setting="mobileMenu"]');
    assert.equal(await p.locator('[data-setting="mobileMenu"]').getAttribute('data-value'), 'simple');
    await p.click('#done');
    await p.waitForSelector('.fighter-start:not(.has-lounge) .fighter-start-grid');
    assert.equal(await p.locator('.arcade-lounge').count(), 0, 'Simple mode disables portrait arcade');

    // Landscape also honors Simple mode
    await p.setViewportSize({ width: 844, height: 390 });
    await p.waitForTimeout(300);
    assert.equal(await p.locator('.arcade-lounge').count(), 0, 'Simple mode disables landscape arcade too');

    // Switch back to Arcade in Settings -> portrait diorama returns
    await p.setViewportSize({ width: 390, height: 844 });
    await p.click('#settings-path');
    await p.waitForSelector('.settings-shell');
    await p.click('[data-setting="mobileMenu"]');
    assert.equal(await p.locator('[data-setting="mobileMenu"]').getAttribute('data-value'), 'arcade');
    await p.click('#done');
    await p.waitForSelector('.fighter-start.portrait-lounge');
    assert.equal(await p.locator('.crt-tv').count(), 2, 'switching back to Arcade restores portrait diorama');

    await ctx.close();
    assert.deepEqual(errors, [], `page errors: ${errors.join('; ')}`);
    console.log('Portrait arcade diorama: layout, TVs, boombox, Abyss cabinet, rotation and Settings swap-back passed');
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
