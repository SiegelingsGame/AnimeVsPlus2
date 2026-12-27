#!/usr/bin/env node
/** The Abyss from the title: random build, a point map of floors, phone sizes. Needs the game on port 8765. */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
  const errors = [];
  async function open(viewport) {
    const page = await browser.newPage({ viewport, hasTouch: viewport.width < 500 });
    page.setDefaultTimeout(60000);
    page.on('pageerror', e => errors.push(String(e)));
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await page.goto(URL, { waitUntil: 'load' });
    await page.evaluate(() => { window.AVIntro = null; localStorage.removeItem('animevs_abyss_run_v1'); });
    await page.locator('[data-m="abyss"]').waitFor({ timeout: 60000 });
    return page;
  }
  const page = await open({ width: 390, height: 844 });
  // Play the Abyss intro animation on a fresh run, then skip cleanly into the 3-champion draft
  await page.evaluate(() => { window.AVIntro = { play: () => {} }; });
  await page.locator('[data-m="abyss"]').click();
  await page.locator('.abyss-intro .abyss-intro-canvas').waitFor();
  await page.locator('.abyss-intro .xskip').click();
  await page.locator('#abyss-go').waitFor();
  assert.equal(await page.locator('[data-choice]').count(), 3, '3 starter champion options are offered');
  assert.equal(await page.locator('#abyss-reroll').count(), 0, 'no reroll button once drafted from 3 options');
  const firstHero = await page.locator('.abyss-fighter b').innerText();
  assert.ok(firstHero.length > 1, 'the build names a fighter');
  const stageBox = await page.locator('.abyss-stage-canvas').boundingBox();
  assert.ok(stageBox && stageBox.width > 200 && stageBox.height > 90, 'build summoning stage renders');
  assert.equal(await page.locator('.abyss-gear-row').count(), 3, 'build shows title, arm and summon');
  assert.ok(await page.locator('.abyss-move-chip').count() >= 3, 'build shows rolled moves');
  const buildScroll = await page.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight);
  assert.ok(buildScroll <= 1, `the build screen scrolled by ${buildScroll}px`);
  await page.locator('.abyss-gear-row.is-title').click();
  assert.match(await page.locator('#abyss-build-tip').innerText(), /—/);
  await page.locator('[data-choice="1"]').click();
  const secondHero = await page.locator('.abyss-fighter b').innerText();
  assert.notEqual(secondHero, firstHero, 'picking option 2 swaps the showcased champion');
  await page.locator('#abyss-go').click();
  await page.locator('#abyss-map.is-zoomed').waitFor();
  assert.equal(await page.locator('#abyss-quit').count(), 1, 'active run exposes Quit run button');
  assert.match(await page.locator('.abyss-hud').innerText(), /Fight/i);
  // Backing out to Title and re-entering The Abyss plays the cutscene again and resumes the saved run directly
  await page.locator('#back').click();
  await page.locator('[data-m="abyss"]').click();
  await page.locator('.abyss-intro .abyss-intro-canvas').waitFor();
  await page.locator('.abyss-intro .xskip').click();
  await page.locator('#abyss-map.is-zoomed').waitFor();
  assert.match(await page.locator('.abyss-hud').innerText(), new RegExp(secondHero.split(' ')[0]));
  assert.equal(await page.locator('.abyss-point').count(), 12, 'each floor is a point');
  assert.equal(await page.locator('.abyss-point.is-now').count(), 1);
  assert.equal(await page.locator('.abyss-point.is-veiled').count(), 8, 'lower strata stay veiled until thresholds are cleared');
  const canvasBox = await page.locator('#abyss-map .abyss-canvas').boundingBox();
  assert.ok(canvasBox && canvasBox.width > 200 && canvasBox.height > 600, 'zoomed chasm canvas renders taller than viewport');
  assert.ok(await page.locator('.abyss-medallion .pxi').count() >= 12, 'every floor medallion draws a pixel sprite');
  await page.locator('.abyss-point[data-floor="3"]').click();
  assert.match(await page.locator('#abyss-intel').innerText(), /Floor 4/);
  // Toggle full-map overview and back to zoomed view
  await page.locator('#abyss-zoom').click();
  await page.locator('#abyss-map.is-full').waitFor();
  assert.match(await page.locator('#abyss-zoom').innerText(), /Zoom in/i);
  await page.locator('#abyss-zoom').click();
  await page.locator('#abyss-map.is-zoomed').waitFor();
  assert.match(await page.locator('#abyss-zoom').innerText(), /Full map/i);
  // Quit run opens confirmation modal; Keep going cancels cleanly
  await page.locator('#abyss-quit').click();
  await page.locator('.abyss-quit-modal').waitFor();
  await page.locator('#abyss-quit-stay').click();
  assert.equal(await page.locator('.abyss-quit-modal').count(), 0, 'Keep going closes Quit modal');
  const box = await page.locator('#abyss-map').boundingBox();
  assert.ok(box.height > 160, 'the floor map has room for its points');
  const scroll = await page.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight);
  assert.ok(scroll <= 1, `the Abyss shell scrolled by ${scroll}px`);
  await page.locator('#abyss-act').click();
  await page.locator('.prebattle, .modal').first().waitFor({ timeout: 15000 });
  assert.match(await page.locator('.modal').innerText(), /Room 1|Fight/);
  // Crossing the Floor 4 threshold unveils Crystal Cavern (Floors 5-8), leaving only Rift Core veiled
  await page.evaluate(() => {
    const r = AVAbyss.newRun(42);
    AVAbyss.begin(r);
    r.depth = 4; r.cleared = 4; r.room.resolved = false;
    localStorage.setItem('animevs_abyss_run_v1', JSON.stringify(r));
  });
  await page.goto(URL, { waitUntil: 'load' });
  await page.evaluate(() => { window.AVIntro = null; });
  await page.locator('[data-m="abyss"]').click();
  await page.locator('#abyss-map.is-zoomed').waitFor();
  assert.equal(await page.locator('.abyss-point.is-veiled').count(), 4, 'Floor 5 reveals Crystal Cavern (4 floors remain veiled)');
  // Confirming Quit run wipes the Abyss run and returns to Title without touching adventure save
  await page.locator('#abyss-quit').click();
  await page.locator('#abyss-quit-yes').click();
  await page.locator('[data-m="abyss"]').waitFor();
  assert.equal(await page.evaluate(() => localStorage.getItem('animevs_abyss_run_v1')), null, 'Quit run clears active run');
  // Also check the Shop screen shows real item details + gear comparison with zero overflow
  await page.evaluate(() => {
    const r = AVAbyss.newRun(42);
    AVAbyss.begin(r);
    r.rooms[0] = 'shop';
    r.gold = 58;
    localStorage.setItem('animevs_abyss_run_v1', JSON.stringify(r));
  });
  await page.goto(URL, { waitUntil: 'load' });
  await page.evaluate(() => { window.AVIntro = null; });
  await page.locator('[data-m="abyss"]').click();
  await page.locator('#abyss-act').click();
  await page.locator('#abyss-compare').waitFor();
  await page.locator('.abyss-stock-row.is-title').click();
  assert.match(await page.locator('#abyss-compare').innerText(), /REPLACES/i);
  const shopScroll = await page.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight);
  assert.ok(shopScroll <= 1, `the Abyss shop scrolled by ${shopScroll}px`);
  await page.locator('#abyss-buy-sel').click();
  assert.match(await page.locator('#abyss-buy-sel').innerText(), /Sold out/i);
  await page.close();

  for (const viewport of [{ width: 375, height: 667 }, { width: 844, height: 390 }]) {
    const p = await open(viewport);
    const titleBox = await p.locator('[data-m="abyss"]').boundingBox();
    assert.ok(titleBox && titleBox.height >= 40, `The Abyss stays tappable at ${viewport.width}×${viewport.height}`);
    await p.locator('[data-m="abyss"]').click();
    await p.locator('#abyss-go').click();
    await p.locator('#abyss-map').waitFor();
    const overflow = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    assert.ok(overflow <= 2, `${viewport.width}×${viewport.height} overflow ${overflow}`);
    await p.close();
  }
  assert.deepEqual(errors, []);
  await browser.close();
  console.log('The Abyss browser check passed.');
})().catch(err => { console.error(err); process.exit(1); });
