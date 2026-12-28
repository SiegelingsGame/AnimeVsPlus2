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
  const firstHero = await page.locator('.abyss-stage-id b').innerText();
  assert.ok(firstHero.length > 1, 'the build names a fighter');
  const stageBox = await page.locator('.abyss-stage-canvas').boundingBox();
  assert.ok(stageBox && stageBox.width > 200 && stageBox.height > 90, 'build summoning stage renders');
  assert.equal(await page.locator('.abyss-gear-row').count(), 3, 'build shows title, arm and summon');
  assert.ok(await page.locator('.abyss-move-chip').count() >= 3, 'build shows rolled moves');
  assert.equal(await page.locator('.draft-kit .abyss-move-chip.is-arm, .abyss-stage-hero .draft-effect').count(), 1, 'Arm appears on its move or on the fighter');
  assert.equal(await page.locator('.draft-kit .el-sil').count(), await page.locator('.draft-kit .abyss-move-chip').count(), 'every draft move has elemental artwork');
  const buildScroll = await page.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight);
  assert.ok(buildScroll <= 1, `the build screen scrolled by ${buildScroll}px`);
  assert.equal(await page.locator('#abyss-build-tip').count(), 0, 'separate description bar is replaced by dedicated detail page');
  const kitBox = await page.locator('.draft-kit').boundingBox();
  for (const selector of ['[data-cast]', '.draft-kit .is-pet', '.draft-kit .abyss-trait-bar', '.abyss-gear-row.is-title']) {
    const button = page.locator(selector).first();
    if (selector.includes('trait') && !await button.count()) continue;
    await button.click();
    await page.locator('.draft-cast canvas').waitFor();
    await page.locator('.draft-detail:not([hidden])').waitFor();
    const detailBox = await page.locator('.draft-detail').boundingBox();
    assert.ok(detailBox && kitBox && Math.abs(detailBox.height - (kitBox.height - 6)) <= 2 && Math.abs(detailBox.width - (kitBox.width - 6)) <= 2, 'detail page fills the full move area space');
    const descText = await page.locator('.draft-detail-desc').innerText();
    assert.ok(descText.trim().length > 8, `detail page shows full description for ${selector}`);
    const backBox = await page.locator('[data-detail-back]').boundingBox();
    assert.ok(backBox && backBox.height >= 40 && backBox.width >= 200, 'generous return button sits in the detail page');
    assert.equal(await page.locator('.abyss-stage-id b').innerText(), firstHero);
    await page.locator('[data-detail-back]').click();
    await page.locator('.draft-detail[hidden]').waitFor({ state: 'attached' });
  }
  await page.locator('[data-choice="1"]').click();
  const secondHero = await page.locator('.abyss-stage-id b').innerText();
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
  assert.equal(await page.locator('.abyss-point').count(), 18, 'unified path has 18 equal stops');
  assert.equal(await page.locator('.abyss-node').count(), 0, 'no extra small between-nodes cluttering the trail');
  assert.ok(await page.locator('.abyss-point.is-mystery').count() >= 1, 'path includes "?" mystery stops');
  assert.equal(await page.locator('.abyss-point.is-now').count(), 1);
  assert.equal(await page.locator('.abyss-point.is-veiled').count(), 12, 'Floors 7-18 stay veiled until Floor 6 is cleared');
  const canvasBox = await page.locator('#abyss-map .abyss-canvas').boundingBox();
  assert.ok(canvasBox && canvasBox.width > 200 && canvasBox.height > 600, 'zoomed chasm canvas renders taller than viewport');
  await page.locator('.abyss-point[data-floor="5"]').click();
  assert.match(await page.locator('#abyss-intel').innerText(), /Floor 6/);
  // Toggle full-map overview and back to zoomed view
  await page.locator('#abyss-zoom').click();
  await page.locator('#abyss-map.is-full').waitFor();
  assert.match(await page.locator('#abyss-zoom').innerText(), /Zoom in/i);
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
  // Crossing the Floor 6 threshold unveils Crystal Cavern (Floors 7-12), leaving only Rift Core (6 floors) veiled
  await page.evaluate(() => {
    const r = AVAbyss.newRun(42);
    AVAbyss.begin(r);
    r.depth = 6; r.cleared = 6; r.room.resolved = false;
    localStorage.setItem('animevs_abyss_run_v1', JSON.stringify(r));
  });
  await page.goto(URL, { waitUntil: 'load' });
  await page.evaluate(() => { window.AVIntro = null; });
  await page.locator('[data-m="abyss"]').click();
  await page.locator('#abyss-map.is-zoomed').waitFor();
  assert.equal(await page.locator('.abyss-point.is-veiled').count(), 6, 'Floor 7 reveals Crystal Cavern (6 floors remain veiled)');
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
    r.revealed[0] = true;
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

  // Verify stepping onto a "?" mystery floor plays the live roulette roll and enters the rolled stop
  await page.evaluate(() => {
    const r = AVAbyss.newRun(42);
    AVAbyss.begin(r);
    r.room.resolved = true;
    r.rooms[1] = 'summon'; r.revealed[1] = false;
    r.rooms[2] = 'minigame'; r.revealed[2] = true;
    localStorage.setItem('animevs_abyss_run_v1', JSON.stringify(r));
  });
  await page.goto(URL, { waitUntil: 'load' });
  await page.evaluate(() => { window.AVIntro = null; });
  await page.locator('[data-m="abyss"]').click();
  await page.locator('#abyss-map.is-zoomed').waitFor();
  assert.equal(await page.locator('[data-mid]').count(), 17);
  await page.locator('.abyss-mid.current').click();
  await page.locator('#abyss-roll-go').click();
  assert.match(await page.locator('#abyss-act').innerText(), /Roll Stop/i, 'right flank prompts Roll Stop for mystery floor');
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
  await page.locator('#abyss-map.is-zoomed').waitFor();
  assert.equal(await page.locator('[data-mid]').count(), 17);
  await page.locator('.abyss-mid.current').click();
  await page.locator('#abyss-roll-go').click();
  // Next stop on the unified path is predetermined Floor 3 Trial Mini-Game
  await page.locator('#abyss-act').click();
  await page.locator('#abyss-mg-arena').waitFor();
  const mgScroll = await page.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight);
  assert.ok(mgScroll <= 1, `Mini-Game screen scrolled by ${mgScroll}px`);
  await page.locator('#abyss-mg-skip').click();
  await page.locator('#abyss-map.is-zoomed').waitFor();
  await page.close();

  for (const viewport of [{ width: 375, height: 667 }, { width: 844, height: 390 }]) {
    const p = await open(viewport);
    const titleBox = await p.locator('[data-m="abyss"]').boundingBox();
    assert.ok(titleBox && titleBox.height >= 40, `The Abyss stays tappable at ${viewport.width}×${viewport.height}`);
    await p.locator('[data-m="abyss"]').click();
    await p.locator('#abyss-go').waitFor();
    const buildOverflow = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    assert.ok(buildOverflow <= 2, `build ${viewport.width}×${viewport.height} overflow ${buildOverflow}`);
    if (viewport.width > viewport.height) {
      const panelsBox = await p.locator('.abyss-build-panels').boundingBox();
      const landKitBox = await p.locator('.draft-kit').boundingBox();
      assert.ok(panelsBox && landKitBox && landKitBox.height >= panelsBox.height - 4, `landscape moves panel fills right column (${landKitBox?.height} vs ${panelsBox?.height})`);
    }
    const inspectBtn = (await p.locator('.draft-kit .abyss-trait-bar').count()) ? p.locator('.draft-kit .abyss-trait-bar').first() : p.locator('.draft-kit [data-cast]').first();
    await inspectBtn.click();
    await p.locator('.draft-detail:not([hidden])').waitFor();
    const retBox = await p.locator('[data-detail-back]').boundingBox();
    assert.ok(retBox && retBox.height >= 39, `return button stays generous at ${viewport.width}×${viewport.height}`);
    await p.locator('[data-detail-back]').click();
    await p.locator('.draft-detail[hidden]').waitFor({ state: 'attached' });
    await p.locator('#abyss-go').click();
    await p.locator('#abyss-map').waitFor();
    const overflow = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    assert.ok(overflow <= 2, `${viewport.width}×${viewport.height} overflow ${overflow}`);
    await p.close();
  }

  // Desktop PC Choose Hero: all 3 champions displayed side by side on one screen with zero scroll
  {
    const pc = await open({ width: 1440, height: 860 });
    await pc.locator('[data-m="abyss"]').click();
    await pc.locator('.abyss-trio-grid').waitFor();
    assert.equal(await pc.locator('.abyss-trio-card').count(), 3, 'PC Choose Hero shows all 3 champion cards side by side');
    const boxes = await pc.locator('.abyss-trio-card').evaluateAll(els => els.map(el => el.getBoundingClientRect()));
    assert.ok(boxes[0].right <= boxes[1].left + 2 && boxes[1].right <= boxes[2].left + 2, 'all 3 champion cards sit in one horizontal row');
    await pc.locator('.abyss-trio-card[data-choice="0"] [data-cast]').first().click();
    await pc.locator('.abyss-trio-card[data-choice="0"] .draft-detail:not([hidden])').waitFor();
    await pc.locator('.abyss-trio-card[data-choice="0"] [data-detail-back]').click();
    await pc.locator('.abyss-trio-card[data-choice="0"] .draft-detail[hidden]').waitFor({ state: 'attached' });
    await pc.locator('.abyss-trio-card[data-choice="2"]').click();
    assert.equal(await pc.locator('.abyss-trio-card[data-choice="2"]').getAttribute('aria-checked'), 'true', 'clicking card 3 selects option 3 in place');
    const pcOverflow = await pc.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    assert.ok(pcOverflow <= 1, `PC Choose Hero overflow ${pcOverflow}px`);
    await pc.close();
  }
  assert.deepEqual(errors, []);
  await browser.close();
  console.log('The Abyss browser check passed.');
})().catch(err => { console.error(err); process.exit(1); });
