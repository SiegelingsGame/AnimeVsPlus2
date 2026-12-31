#!/usr/bin/env node
/** The Abyss browser check: Layer 1 (12 stops), Floor 12 completion awards & 8-layer reveal cutscene,
 *  Layer 8 progressive darkness, Floor 98 twist -> Floor 99 Random Boon -> Floor 100 True Final Boss.
 *  Needs the game on port 8765. */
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
  assert.match(await page.locator('.abyss-head h1').innerText(), /Floor 1 \/ 12/i, 'Layer 1 appears as 12 floors without spoiling the 8 layers');
  assert.equal(await page.locator('.abyss-layer-pill').count(), 0, 'layer switcher stays hidden before Floor 12 reveal');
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
  await page.locator('#abyss-opt-guide').click();
  await page.locator('.abyss-tray-card.is-guide').waitFor();
  assert.equal(await page.locator('.abyss-g-stop').count(), 11, 'Abyss Guide lists all 11 core stops on Layer 1');
  await page.locator('[data-guide-tab="rules"]').click();
  assert.equal(await page.locator('.abyss-g-zone').count(), 3, 'Abyss Guide shows the 3 Layer 1 strata before Floor 12 reveal');
  await page.locator('#abyss-guide-back').click();
  await page.locator('.abyss-tray-card.is-menu').waitFor();

  // Returning to Title saves the run; re-entering replays the cutscene and resumes cleanly
  await page.locator('#abyss-quit-title').click();
  await page.locator('[data-m="abyss"]').click();
  await page.locator('.abyss-intro .abyss-intro-canvas').waitFor();
  await page.locator('.abyss-intro .xskip').click();
  await page.locator('#abyss-map.is-zoomed').waitFor();
  assert.match(await page.locator('.abyss-hud').innerText(), new RegExp(secondHero.split(' ')[0]));
  assert.equal(await page.locator('.abyss-point').count(), 12, 'Layer 1 map renders 12 stops');
  assert.ok(await page.locator('.abyss-point.is-mystery').count() >= 1, 'Layer 1 path includes "?" mystery stops');
  assert.equal(await page.locator('.abyss-point.is-now').count(), 1);
  assert.equal(await page.locator('.abyss-point.is-veiled').count(), 8, 'Floors 5-12 stay veiled until Floor 4 is cleared');
  const canvasBox = await page.locator('#abyss-map .abyss-canvas').boundingBox();
  assert.ok(canvasBox && canvasBox.width > 200 && canvasBox.height > 600, 'zoomed chasm canvas renders taller than viewport');
  await page.locator('.abyss-point[data-floor="3"]').click();
  assert.match(await page.locator('#abyss-intel').innerText(), /Floor 4/);
  await page.locator('#abyss-zoom').click();
  await page.locator('#abyss-map.is-full').waitFor();
  await page.locator('#abyss-zoom').click();
  await page.locator('#abyss-map.is-zoomed').waitFor();
  await page.locator('#abyss-menu-btn').click();
  await page.locator('#abyss-quit').click();
  await page.locator('.abyss-quit-modal').waitFor();
  await page.locator('#abyss-quit-stay').click();
  assert.equal(await page.locator('.abyss-quit-modal').count(), 0);
  const scroll = await page.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight);
  assert.ok(scroll <= 1, `the Abyss shell scrolled by ${scroll}px`);
  await page.locator('#abyss-act').click();
  await page.locator('.prebattle, .modal').first().waitFor({ timeout: 15000 });
  assert.match(await page.locator('.modal').innerText(), /Floor 1|Fight/);

  // Crossing Floor 4 unveils Crystal Cavern (leaving 4 Rift Core floors veiled)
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

  // Floor 12 Boss shows Boss Tactics in preBattle!
  await page.evaluate(() => {
    const r = AVAbyss.newRun(42);
    AVAbyss.begin(r);
    r.depth = 11; r.cleared = 11; r.room.resolved = false;
    localStorage.setItem('animevs_abyss_run_v1', JSON.stringify(r));
  });
  await page.goto(URL, { waitUntil: 'load' });
  await page.evaluate(() => { window.AVIntro = null; });
  await page.locator('[data-m="abyss"]').click();
  await page.locator('#abyss-act').click();
  await page.locator('.boss-tactics').waitFor({ timeout: 15000 });
  assert.match(await page.locator('.boss-tactics').innerText(), /Enrage/i, 'Floor 12 Boss displays Enrage boss tactic');

  // Floor 12 Completion Awards -> 8-Layer Reveal Cutscene -> Layer 2 (Floor 13 / 98)!
  await page.evaluate(() => {
    const r = AVAbyss.newRun(42);
    AVAbyss.begin(r);
    r.depth = 11; r.cleared = 11;
    const h = r.fighters[0];
    AVAbyss.finishFight(r, true, [{ id: h.id, hp: 50, level: h.level, xp: 0, moves: h.moves, equipped: h.equipped, gear: h.gear }]);
    localStorage.setItem('animevs_abyss_run_v1', JSON.stringify(r));
  });
  await page.goto(URL, { waitUntil: 'load' });
  await page.evaluate(() => { window.AVIntro = { play: () => {} }; });
  await page.locator('[data-m="abyss"]').click();
  await page.locator('.abyss-intro .xskip').click();
  await page.locator('#abyss-award-claim').waitFor();
  assert.match(await page.locator('.abyss-head h1').innerText(), /Abyss Cleared/i);
  const awardScroll = await page.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight);
  assert.ok(awardScroll <= 1, `Layer 1 Completion Awards scrolled by ${awardScroll}px`);
  await page.locator('#abyss-award-claim').click();
  await page.locator('.abyss-layer-reveal .abyss-intro-canvas').waitFor();
  await page.locator('.abyss-layer-reveal .xskip').click();
  await page.locator('.abyss-mid.current').waitFor();
  for (let stop = 0; stop < 3; stop++) {
    await page.locator('#abyss-act').click();
    await page.locator('#abyss-roll-go').click();
  }
  await page.locator('#abyss-map[data-layer="1"]').waitFor();
  assert.match(await page.locator('.abyss-head h1').innerText(), /L2 · Floor 13 \/ 94/i, 'Layer 2 map opens on Floor 13 / 94');
  assert.match(await page.locator('.abyss-layer-pill').innerText(), /L2\/8 · Sunken Ossuary/i);
  // Abyss Guide now reveals all 8 layers!
  await page.locator('#abyss-menu-btn').click();
  await page.locator('#abyss-opt-guide').click();
  await page.locator('[data-guide-tab="rules"]').click();
  assert.equal(await page.locator('.abyss-g-zone.is-layer').count(), 8, 'Abyss Guide reveals all 8 Layers after Floor 12');
  await page.locator('.abyss-tray-x').click();

  // Layer 8 (The Unseeing Maw, Floors 85-94) Darkness Check: nothing outside your token location is visible!
  await page.evaluate(() => {
    const r = AVAbyss.newRun(42);
    AVAbyss.begin(r);
    r.layer1Revealed = true;
    r.depth = 92; r.cleared = 92; r.room.resolved = false; // Floor 93 inside Layer 8
    localStorage.setItem('animevs_abyss_run_v1', JSON.stringify(r));
  });
  await page.goto(URL, { waitUntil: 'load' });
  await page.evaluate(() => { window.AVIntro = null; });
  await page.locator('[data-m="abyss"]').click();
  await page.locator('#abyss-map[data-layer="7"]').waitFor();
  const l8Dark = Number(await page.locator('#abyss-map').getAttribute('data-darkness'));
  assert.ok(l8Dark >= 0.98, `Layer 8 darkness is near-total (${l8Dark})`);
  assert.equal(await page.locator('.abyss-point.is-now').count(), 1, 'active token stop remains visible in Layer 8');
  assert.equal(await page.locator('.abyss-point.is-in-dark').count(), 9, 'all 9 other stops in Layer 8 vanish into pitch darkness');

  // Floor 94 Completion Awards -> Final Layer Twist Cutscene -> 6-Floor Boss Gauntlet (95..100) with Midpoint Heal & Boons (97 & 99)!
  await page.evaluate(() => {
    const r = AVAbyss.newRun(42);
    AVAbyss.begin(r);
    r.layer1Revealed = true;
    r.depth = 93; r.cleared = 93;
    const h = r.fighters[0];
    AVAbyss.finishFight(r, true, [{ id: h.id, hp: 50, level: 80, xp: 0, moves: h.moves, equipped: h.equipped, gear: h.gear }]);
    localStorage.setItem('animevs_abyss_run_v1', JSON.stringify(r));
  });
  await page.goto(URL, { waitUntil: 'load' });
  await page.evaluate(() => { window.AVIntro = { play: () => {} }; });
  await page.locator('[data-m="abyss"]').click();
  await page.locator('.abyss-intro .xskip').click();
  await page.locator('#abyss-award-claim').waitFor();
  assert.match(await page.locator('.abyss-head h1').innerText(), /Abyss Conquered/i);
  await page.locator('#abyss-award-claim').click();
  await page.locator('.abyss-finale-reveal .abyss-intro-canvas').waitFor();
  await page.locator('.abyss-finale-reveal .xskip').click();
  await page.locator('.abyss-mid.current').waitFor();
  for (let stop = 0; stop < 3; stop++) {
    await page.locator('#abyss-act').click();
    await page.locator('#abyss-roll-go').click();
  }
  await page.locator('#abyss-map[data-layer="8"]').waitFor();
  assert.match(await page.locator('.abyss-head h1').innerText(), /True Core · Floor 95 \/ 100/i);
  assert.equal(await page.locator('.abyss-point').count(), 6, 'Hidden Final Layer shows all 6 floors (95-100)');
  assert.match(await page.locator('#abyss-act').innerText(), /Fight/i, 'Floor 95 opens the Final Layer boss rush');

  // Verify Midpoint Heal & Random Boon on Floor 99 -> Floor 100 True Final Boss (6 tactics)!
  await page.evaluate(() => {
    const r = AVAbyss.newRun(42);
    AVAbyss.begin(r);
    r.layer1Revealed = true; r.finaleRevealed = true;
    r.depth = 98; r.cleared = 98; r.room.resolved = false; // Floor 99 Sanctuary
    localStorage.setItem('animevs_abyss_run_v1', JSON.stringify(r));
  });
  await page.goto(URL, { waitUntil: 'load' });
  await page.evaluate(() => { window.AVIntro = null; });
  await page.locator('[data-m="abyss"]').click();
  await page.locator('#abyss-map[data-layer="8"]').waitFor();
  await page.locator('#abyss-act').click();
  await page.locator('#abyss-boon-draw').waitFor();
  await page.locator('#abyss-boon-draw').click();
  await page.locator('#abyss-boon-claim').waitFor({ timeout: 5000 });
  const boonScroll = await page.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight);
  assert.ok(boonScroll <= 1, `Floor 99 Boon screen scrolled by ${boonScroll}px`);
  await page.locator('#abyss-boon-claim').click();
  await page.locator('.abyss-mid.current').waitFor();
  for (let stop = 0; stop < 3; stop++) {
    await page.locator('#abyss-act').click();
    await page.locator('#abyss-roll-go').click();
  }
  await page.locator('#abyss-map[data-layer="8"]').waitFor();
  assert.match(await page.locator('#abyss-act').innerText(), /True Boss/i, 'right flank prompts Floor 100 True Final Boss');
  await page.locator('#abyss-act').click();
  await page.locator('.boss-tactics').waitFor({ timeout: 15000 });
  const f100Tactics = await page.locator('.boss-tactics').innerText();
  for (const name of ['Petrified Fear', 'Intimidation', 'Bloodlust', 'Damage Check', 'Death Blow', 'Almighty Will']) {
    assert.ok(f100Tactics.includes(name), `Floor 100 True Final Boss shows ${name} tactic`);
  }

  // Confirm Quit run clears active run without touching adventure save
  await page.goto(URL, { waitUntil: 'load' });
  await page.evaluate(() => { window.AVIntro = null; });
  await page.locator('[data-m="abyss"]').click();
  await page.locator('#abyss-menu-btn').click();
  await page.locator('#abyss-quit').click();
  await page.locator('#abyss-quit-yes').click();
  await page.locator('[data-m="abyss"]').waitFor();
  assert.equal(await page.evaluate(() => localStorage.getItem('animevs_abyss_run_v1')), null, 'Quit run clears active run');

  // Shop + Mystery Roulette + Summon Shrine + Trial Mini-Game checks
  await page.evaluate(() => {
    const r = AVAbyss.newRun(42);
    AVAbyss.begin(r);
    r.rooms[0] = 'shop'; r.revealed[0] = true; r.gold = 58;
    localStorage.setItem('animevs_abyss_run_v1', JSON.stringify(r));
  });
  await page.goto(URL, { waitUntil: 'load' });
  await page.evaluate(() => { window.AVIntro = null; });
  await page.locator('[data-m="abyss"]').click();
  await page.locator('#abyss-act').click();
  await page.locator('#abyss-compare').waitFor();
  await page.locator('.abyss-stock-row.is-title').click();
  assert.match(await page.locator('#abyss-compare').innerText(), /REPLACES/i);
  await page.locator('#abyss-buy-sel').click();
  assert.match(await page.locator('#abyss-buy-sel').innerText(), /Sold out/i);

  await page.evaluate(() => {
    // On seed 30 no crossing before floor 3 scouts ahead, fights or recruits, so floor 2 is still a mystery on arrival.
    const r = AVAbyss.newRun(30);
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
  assert.equal(await page.locator('[data-mid]').count(), 33, 'Layer 1 shows crossings between its own floors; the last ones are on Layer 2');
  for (let stop = 0; stop < 3; stop++) {
    await page.locator('.abyss-mid.current').click();
    await page.locator('#abyss-roll-go').click();
  }
  assert.match(await page.locator('#abyss-act').innerText(), /Roll Stop/i, 'right flank prompts Roll Stop for mystery floor');
  await page.locator('#abyss-act').click();
  await page.locator('.abyss-roll').waitFor();
  await page.locator('#abyss-roll-go:not([disabled])').waitFor({ timeout: 5000 });
  await page.locator('#abyss-roll-go').click();
  await page.locator('#abyss-summon-take').waitFor();
  await page.locator('#abyss-summon-take').click();
  await page.locator('#abyss-map.is-zoomed').waitFor();
  for (let stop = 0; stop < 3; stop++) {
    await page.locator('.abyss-mid.current').click();
    await page.locator('#abyss-roll-go').click();
  }
  // Next stop on the path is predetermined Floor 3 Trial Mini-Game
  await page.locator('#abyss-act').click();
  await page.locator('#abyss-mg-arena').waitFor();
  await page.locator('#abyss-mg-skip').click();
  await page.locator('#abyss-map.is-zoomed').waitFor();
  await page.close();

  // iPhone SE (375x667) & iPhone 13 Landscape (844x390) zero-overflow checks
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
      assert.ok(panelsBox && landKitBox && landKitBox.height >= panelsBox.height - 4);
    }
    const inspectBtn = (await p.locator('.draft-kit .abyss-trait-bar').count()) ? p.locator('.draft-kit .abyss-trait-bar').first() : p.locator('.draft-kit [data-cast]').first();
    await inspectBtn.click();
    await p.locator('.draft-detail:not([hidden])').waitFor();
    await p.locator('[data-detail-back]').click();
    await p.locator('.draft-detail[hidden]').waitFor({ state: 'attached' });
    await p.locator('#abyss-go').click();
    await p.locator('#abyss-map').waitFor();
    const overflow = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    assert.ok(overflow <= 2, `${viewport.width}×${viewport.height} overflow ${overflow}`);
    await p.close();
  }

  // Desktop PC Choose Hero: all 3 champions side by side with zero scroll
  {
    const pc = await open({ width: 1440, height: 860 });
    await pc.locator('[data-m="abyss"]').click();
    await pc.locator('.abyss-trio-grid').waitFor();
    assert.equal(await pc.locator('.abyss-trio-card').count(), 3);
    await pc.locator('.abyss-trio-card[data-choice="0"] [data-cast]').first().click();
    await pc.locator('.abyss-trio-card[data-choice="0"] .draft-detail:not([hidden])').waitFor();
    await pc.locator('.abyss-trio-card[data-choice="0"] [data-detail-back]').click();
    await pc.locator('.abyss-trio-card[data-choice="2"]').click();
    assert.equal(await pc.locator('.abyss-trio-card[data-choice="2"]').getAttribute('aria-checked'), 'true');
    const pcOverflow = await pc.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    assert.ok(pcOverflow <= 1, `PC Choose Hero overflow ${pcOverflow}px`);
    await pc.close();
  }
  assert.deepEqual(errors, []);
  await browser.close();
  console.log('The Abyss 8-layer / 100-floor browser check passed.');
})().catch(err => { console.error(err); process.exit(1); });
