#!/usr/bin/env node
/**
 * Settings → Clear data: the button sits right beside the mute chip and clear of the header on phones (upright and
 * sideways), tablets and desktop; it asks first; Keep my data changes nothing; Clear data removes every `animevs…`
 * key, leaves other keys on the origin alone, reloads to a fresh title and writes nothing back.
 *
 *   python3 -m http.server 8765 &   node tools/test_clear_data_browser.cjs
 *   SHOTS=dir saves a picture of each size and of the question.
 */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const url = process.env.GAME_URL || 'http://127.0.0.1:8765';
const SHOTS = process.env.SHOTS; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

const SIZES = [
  ['iphone-se', 375, 667, true], ['iphone-14', 390, 844, true], ['iphone-pro-max', 440, 956, true],
  ['iphone-se-sideways', 667, 375, true], ['iphone-14-sideways', 844, 390, true], ['iphone-pro-max-sideways', 956, 440, true],
  ['ipad', 1180, 820, true], ['desktop', 1366, 768, false],
];

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--disable-webgl', '--disable-gpu'] });
  const failed = [];
  async function visit(name, opts, run) {
    const ctx = await browser.newContext({ viewport: { width: 1000, height: 700 }, ...opts });
    const page = await ctx.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message));
    page.setDefaultTimeout(8000);
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await page.route('**/js/game.js*', async r => {
      const res = await r.fetch(), src = await res.text();
      const body = src.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  window.clearQa = { seed() { S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true })); save(); saveProfile(); saveDefaults(defaultSettings()); }, settings: () => settingsScreen(() => titleScreen()), save: () => save(), hasSave: () => !!load() };
        AVIntro.play = done => done(); titleScreen();\n})();`);
      assert.notEqual(body, src); return r.fulfill({ response: res, body });
    });
    const boot = async () => { await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }); await page.waitForFunction(() => window.clearQa, null, { timeout: 60000 }); };
    await boot();
    try { await run(page, boot); assert.deepEqual(errors, []); console.log(`ok    ${name}`); }
    catch (e) { failed.push(name); console.log(`FAIL  ${name}: ${e.message.replace(/\s+/g, ' ')}`); }
    await ctx.close();
  }
  const box = (page, sel) => page.locator(sel).first().boundingBox();
  const overlap = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

  for (const [name, width, height, touch] of SIZES) {
    await visit(`beside the mute chip, clear of the header: ${name} ${width}×${height}`, { viewport: { width, height }, hasTouch: touch, isMobile: touch && width < 1000 }, async page => {
      await page.evaluate(() => clearQa.settings()); await page.locator('#clear-data').waitFor();
      await page.waitForTimeout(700); // the tiles arrive
      const clear = await box(page, '#clear-data'), mute = await box(page, '#mute-chip'), back = await box(page, '#back'), h1 = await box(page, '.settings-shell h1');
      const grid = await box(page, '.settings-grid');
      assert.ok(clear && mute, 'both buttons show');
      assert.ok(clear.x + clear.width <= mute.x && mute.x - (clear.x + clear.width) <= 16, `right beside the mute chip (gap ${Math.round(mute.x - clear.x - clear.width)} px)`);
      assert.ok(Math.abs((clear.y + clear.height / 2) - (mute.y + mute.height / 2)) <= 4, 'on the same row as the mute chip');
      for (const [what, b] of [['Back', back], ['the title', h1], ['the tiles', grid]]) assert.ok(!overlap(clear, b), `does not cover ${what}`);
      assert.ok(clear.x >= 0 && clear.y >= 0 && clear.height >= 40, 'on screen and big enough to tap');
      const h1Clip = await page.locator('.settings-shell h1').evaluate(e => e.scrollWidth > e.clientWidth + 1);
      assert.equal(h1Clip, false, 'the Settings title is not cut off');
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `settings-${name}-${width}x${height}.png`) });
    });
  }

  await visit('asks first, Keep my data keeps it, Clear data clears this game only and starts fresh', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, async (page, boot) => {
    await page.evaluate(() => { localStorage.setItem('someone_elses_game', 'keep me'); clearQa.seed(); localStorage.setItem('animevs_abyss_meta_v1', '{"gems":9}'); localStorage.setItem('animevs_abyss_run_v1:acct%3A1', '{}'); });
    const gameKeys = () => page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('animevs')).sort());
    const before = await gameKeys();
    assert.ok(before.length >= 5, `the game has saved data (${before})`);
    await page.evaluate(() => clearQa.settings()); await page.locator('#clear-data').waitFor();
    await page.locator('#clear-data').hover();
    assert.match(await page.locator('#set-says').textContent(), /Clear data/);
    await page.locator('#clear-data').tap(); await page.locator('.clear-confirm').waitFor();
    assert.match(await page.locator('.clear-confirm h2').textContent(), /Clear all data on this device/);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'clear-stay', 'the safe choice has the focus');
    assert.equal(await page.locator('#clear-data').evaluate(e => getComputedStyle(e).visibility), 'hidden', 'the corner buttons step back for the question');
    if (SHOTS) { await page.waitForTimeout(800); await page.screenshot({ path: path.join(SHOTS, 'confirm-iphone-14-390x844.png') }); } // after the panel's fade-in
    await page.locator('#clear-stay').tap();
    assert.equal(await page.locator('.clear-confirm').count(), 0, 'Keep my data closes the question');
    assert.deepEqual(await gameKeys(), before, 'and nothing was removed');
    await page.waitForTimeout(400);

    await page.locator('#clear-data').tap(); await page.locator('#clear-go').waitFor();
    const reloaded = page.waitForEvent('load', { timeout: 15000 });
    await page.locator('#clear-go').tap();
    await page.waitForTimeout(150);
    const mid = await page.evaluate(() => ({ keys: Object.keys(localStorage).filter(k => k.startsWith('animevs')), saved: clearQa.save() })).catch(() => null);
    if (mid) { assert.deepEqual(mid.keys, [], 'every game key is gone at once'); assert.equal(mid.saved, false, 'nothing in memory is written back'); }
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'cleared-toast-iphone-14-390x844.png') }).catch(() => {});
    await reloaded; await page.waitForFunction(() => window.clearQa, null, { timeout: 60000 });
    const left = await page.evaluate(() => ({ game: Object.keys(localStorage).filter(k => k.startsWith('animevs') && k !== 'animevsInstallGuideDismissed.v1'), other: localStorage.getItem('someone_elses_game'), save: clearQa.hasSave() }));
    assert.deepEqual(left.game, [], `a fresh start after the reload (${left.game})`);
    assert.equal(left.save, false, 'no adventure to continue');
    assert.equal(left.other, 'keep me', 'another game on the same site keeps its data');
    assert.equal(await page.locator('[data-m="cont"]').count(), 0, 'the title offers no Continue');
  });

  await visit('Escape closes the question and the focus returns to the button', {}, async page => {
    await page.evaluate(() => { clearQa.seed(); clearQa.settings(); }); await page.locator('#clear-data').waitFor();
    await page.locator('#clear-data').focus(); await page.keyboard.press('Enter'); await page.locator('.clear-confirm').waitFor();
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.clear-confirm').count(), 0);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'clear-data');
    assert.equal(await page.evaluate(() => clearQa.hasSave()), true, 'the save is still there');
  });

  await browser.close();
  if (failed.length) { console.log(`${failed.length} failed`); process.exit(1); }
  console.log('Clear data passed.'); process.exit(0);
})();
