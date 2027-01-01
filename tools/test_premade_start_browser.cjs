#!/usr/bin/env node
// Serve the repo with python3 -m http.server 8765 first.
// A premade fighter starts at D.PREMADE_LEVEL with every slot filled and the portal still to earn; a created one starts at 1.
// Also: the world is built while the menus are open, so entering it does not wait.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), errors = [];
    page.setDefaultTimeout(20000); page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    const saved = () => page.evaluate(() => Object.values(localStorage).map(v => { try { return JSON.parse(v); } catch { return null; } }).find(v => v?.roster));
    const open = async () => { await page.goto(URL, { waitUntil: 'load' }); await page.evaluate(() => { window.AVIntro = null; AVPrologue.due = () => false; }); await page.locator('[data-m="new"]').click(); };

    await open(); await page.locator('#premade-path').click();
    await page.locator('[data-preset-uni]').first().click(); await page.waitForSelector('.premade-studio');
    await page.waitForFunction(() => AVWorld.ready(), null, { timeout: 40000 });
    console.log('ok    the world is ready before the player leaves the menus');
    await page.locator('#go').click(); await page.waitForSelector('#world-host');
    assert.equal(await page.locator('.world-loading').count(), 0);
    const s = await saved(), hero = s.roster[0], level = await page.evaluate(() => AVData.PREMADE_LEVEL);
    assert.equal(level, 5); assert.equal(hero.level, 5); assert.equal(hero.xp, 0); assert.ok(hero.recruitId && hero.isHero, 'one of the people who can be recruited'); assert.deepEqual(s.recruited, [hero.recruitId], 'and so not waiting in their world');
    for (const slot of ['basic', 'special', 'enhancer', 'ultimate']) assert.ok(hero.equipped[slot], slot);
    assert.ok(!hero.pendingChoices?.length, 'nothing is left to choose'); assert.ok(s.gear.pets.includes('Chick'), 'Chick has joined'); assert.equal(hero.gear.pet, 'Chick');
    assert.equal(hero.classTier, await page.evaluate(() => AVData.tierForLevel(5)));
    assert.equal(await page.evaluate(s => AVUniverseProgression.portalOpen(s), s), false, 'the portal is still to earn');
    console.log('ok    a premade starts at level 5, ready to fight');

    await page.evaluate(() => localStorage.clear()); await page.evaluate(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    const lone = await page.evaluate(() => AVEngine.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true }));
    assert.equal(lone.level, 1);
    assert.deepEqual(errors, []); console.log('Premade start passed.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
