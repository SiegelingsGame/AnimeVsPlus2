#!/usr/bin/env node
/** The Abyss from the title: random build, a point map of floors, phone sizes. Needs the game on port 8765. */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--autoplay-policy=no-user-gesture-required'] });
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
  // Play the Abyss intro animation on a fresh run, verify Shadows in the Vents starts, then skip cleanly into the 3-champion draft
  await page.evaluate(() => { window.AVIntro = { play: () => {} }; });
  await page.locator('[data-m="abyss"]').click();
  await page.locator('.abyss-intro .abyss-intro-canvas').waitFor();
  await page.waitForFunction(() => window.AVAudio?.nowPlaying?.()?.file === 'assets/music/shadows_in_the_vents.mp3', null, { timeout: 10000 });
  await page.locator('.abyss-intro .xskip').click();
  await page.locator('#abyss-go').waitFor();
  assert.equal(await page.locator('[data-choice]').count(), 3, '3 starter champion options are offered');
  assert.equal(await page.locator('#abyss-reroll').count(), 0, 'no reroll button once drafted from 3 options');
  assert.match(await page.locator('#abyss-go').innerText(), /Continue/i, 'right flank shows Continue on draft');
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
  assert.match(await page.locator('.abyss-hud').innerText(), /Fight/i);
  assert.match(await page.locator('#abyss-act').innerText(), /Fight/i, 'right flank shows Fight on a combat floor');

  // Middle FAB opens the slimmed-down Abyss Party screen
  await page.locator('#abyss-party-btn').click();
  await page.locator('.abyss-tray-card.is-party').waitFor();
  const partyText = await page.locator('.abyss-tray-card.is-party').innerText();
  assert.ok(partyText.includes(secondHero), 'party tray shows the active Abyss fighter');
  assert.equal(await page.locator('.abyss-p-grow').count(), 3, 'party tray shows title, arm and summon');
  assert.ok(await page.locator('.abyss-p-moves .abyss-move-chip').count() >= 3, 'party tray shows equipped moves');
  await page.locator('.abyss-tray-x').click();

  // Left Flank Menu offers Music, Settings, 11-stop Abyss Guide, Title Screen (save), and Quit run
  await page.locator('#abyss-menu-btn').click();
  await page.locator('.abyss-tray-card.is-menu').waitFor();
  assert.equal(await page.locator('#abyss-quit').count(), 1, 'Left Flank Menu exposes Quit run button');
  assert.match(await page.locator('#abyss-opt-music').innerText(), /Shadows in the Vents/i, 'menu shows currently playing track');
  await page.locator('#abyss-opt-speed').click();
  assert.match(await page.locator('#abyss-opt-speed').innerText(), /2×/);
  await page.locator('#abyss-opt-sound').click();
  assert.match(await page.locator('#abyss-opt-sound').innerText(), /SFX only/i);
  await page.locator('#abyss-opt-sound').click();
  await page.locator('#abyss-opt-sound').click();
  // Abyss Guide inside Left Flank Menu explains all 11 possible stops and how the descent works
  await page.locator('#abyss-opt-guide').click();
  await page.locator('.abyss-tray-card.is-guide').waitFor();
  assert.equal(await page.locator('.abyss-g-stop').count(), 11, 'Abyss Guide lists all 11 possible stops');
  const stopsText = await page.locator('.abyss-g-stops').innerText();
  for (const label of ['Fight', 'Elite', 'Shop', 'Rest', 'Recruit', 'Collectible', 'Summon Shrine', 'Item Found', 'Trial Mini-Game', 'Abyssal Altar', 'Boss']) {
    assert.ok(stopsText.includes(label), `Abyss Guide describes ${label} stop`);
  }
  await page.locator('[data-guide-tab="rules"]').click();
  assert.equal(await page.locator('.abyss-g-rule').count(), 4, 'Abyss Guide shows core descent rules');
  assert.equal(await page.locator('.abyss-g-zone').count(), 3, 'Abyss Guide shows all 3 strata');
  await page.locator('#abyss-guide-back').click();
  await page.locator('.abyss-tray-card.is-menu').waitFor();
  // Returning to Title saves the run; re-entering The Abyss replays the cutscene and resumes cleanly
  await page.locator('#abyss-quit-title').click();
  await page.locator('[data-m="abyss"]').click();
  await page.locator('.abyss-intro .abyss-intro-canvas').waitFor();
  await page.locator('.abyss-intro .xskip').click();
  await page.locator('#abyss-map.is-zoomed').waitFor();
  assert.match(await page.locator('.abyss-hud').innerText(), new RegExp(secondHero.split(' ')[0]));
  assert.equal(await page.locator('.abyss-point').count(), 12, 'each floor is a point');
  assert.equal(await page.locator('.abyss-node').count(), 22, '22 stepping-stone trail nodes sit between the 12 floors');
  assert.ok(await page.locator('.abyss-node.is-mystery').count() >= 1, 'trail includes mystery "?" nodes');
  assert.ok(await page.locator('.abyss-node.is-known').count() >= 1, 'trail includes predetermined nodes');
  assert.equal(await page.locator('.abyss-point.is-now').count(), 1);
  assert.equal(await page.locator('.abyss-point.is-veiled').count(), 8, 'lower strata stay veiled until thresholds are cleared');
  assert.equal(await page.locator('.abyss-node.is-veiled').count(), 16, 'trail nodes past Floor 4 stay veiled under the mist');
  const zoomedNodeBox = await page.locator('.abyss-node:not(.is-veiled)').first().boundingBox();
  assert.ok(zoomedNodeBox && zoomedNodeBox.width >= 28, `zoomed trail node should be roomy (>=28px), got ${zoomedNodeBox?.width}`);
  const canvasBox = await page.locator('#abyss-map .abyss-canvas').boundingBox();
  assert.ok(canvasBox && canvasBox.width > 200 && canvasBox.height > 600, 'zoomed chasm canvas renders taller than viewport');
  assert.ok(await page.locator('.abyss-medallion .pxi').count() >= 12, 'every floor medallion draws a pixel sprite');
  await page.locator('.abyss-point[data-floor="3"]').click();
  assert.match(await page.locator('#abyss-intel').innerText(), /Floor 4/);
  // Toggle full-map overview (trail nodes shrink down so mysteries never crowd the overview) and back to zoomed view
  await page.locator('#abyss-zoom').click();
  await page.locator('#abyss-map.is-full').waitFor();
  assert.match(await page.locator('#abyss-zoom').innerText(), /Zoom in/i);
  const fullNodeBox = await page.locator('.abyss-node:not(.is-veiled)').first().boundingBox();
  assert.ok(fullNodeBox && fullNodeBox.width <= 20, `full-map trail node should be compact (<=20px), got ${fullNodeBox?.width}`);
  await page.locator('#abyss-zoom').click();
  await page.locator('#abyss-map.is-zoomed').waitFor();
  assert.match(await page.locator('#abyss-zoom').innerText(), /Full map/i);
  // Quit run inside Left Flank Menu opens confirmation modal; Keep going cancels cleanly
  await page.locator('#abyss-menu-btn').click();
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
  assert.equal(await page.locator('.abyss-node.is-veiled').count(), 8, 'Floor 5 reveals Crystal Cavern trail nodes (8 remain veiled)');
  // Confirming Quit run from Left Flank Menu wipes the Abyss run and returns to Title without touching adventure save
  await page.locator('#abyss-menu-btn').click();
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

  // Verify stepping onto a mystery "?" trail node plays the live roulette roll and enters the rolled stop
  await page.evaluate(() => {
    const r = AVAbyss.newRun(42);
    AVAbyss.begin(r);
    r.room.resolved = true;
    r.trail[0][0] = { predetermined: false, kind: 'summon', revealed: false, resolved: false };
    r.trail[0][1] = { predetermined: true, kind: 'minigame', revealed: true, resolved: false };
    localStorage.setItem('animevs_abyss_run_v1', JSON.stringify(r));
  });
  await page.goto(URL, { waitUntil: 'load' });
  await page.evaluate(() => { window.AVIntro = null; });
  await page.locator('[data-m="abyss"]').click();
  await page.locator('#abyss-map').waitFor();
  assert.match(await page.locator('#abyss-act').innerText(), /Roll Stop/i, 'right flank prompts Roll Stop for mystery trail node');
  await page.locator('#abyss-act').click();
  await page.locator('.abyss-roll').waitFor();
  await page.locator('#abyss-roll-go:not([disabled])').waitFor({ timeout: 5000 });
  assert.match(await page.locator('.abyss-roll-name').innerText(), /Summon Shrine/i);
  await page.locator('#abyss-roll-go').click();
  await page.locator('#abyss-summon-take').waitFor();
  assert.equal(await page.locator('[data-sum-idx]').count(), 3, 'Summon Shrine shows 3 summons');
  const sumScroll = await page.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight);
  assert.ok(sumScroll <= 1, `Summon Shrine scrolled by ${sumScroll}px`);
  await page.locator('#abyss-summon-take').click();
  await page.locator('#abyss-map').waitFor();
  // Next stop on the trail is the predetermined Trial Mini-Game node (0:1)
  await page.locator('#abyss-act').click();
  await page.locator('#abyss-mg-arena').waitFor();
  const mgScroll = await page.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight);
  assert.ok(mgScroll <= 1, `Mini-Game screen scrolled by ${mgScroll}px`);
  await page.locator('#abyss-mg-skip').click();
  await page.locator('#abyss-map').waitFor();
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
