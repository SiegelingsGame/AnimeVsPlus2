#!/usr/bin/env node
/**
 * Guild Hall membership and the gem trade, on phone portraits.
 * Serve the game on port 8765 first: python3 -m http.server 8765
 */
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';
const OUT = path.join(__dirname, '..', 'output', 'guild');
const ART = '/opt/cursor/artifacts';
const KEY = 'animevs_adventure_save_v1';

async function enterGuild(page, patch) {
  await page.evaluate(({ key, patch }) => {
    const state = JSON.parse(localStorage.getItem(key));
    if (!state?.roster?.[0]) throw new Error('no save');
    Object.assign(state, patch);
    if (patch.keys) state.ws.keys = { ...state.ws.keys, ...patch.keys };
    if (patch.gems != null) state.ws.gems = patch.gems;
    if (patch.abyss != null) state.abyss = patch.abyss;
    state.world = { map: 'int:0:guild', x: 5, y: 6, dir: 'up' };
    localStorage.setItem(key, JSON.stringify(state));
  }, { key: KEY, patch });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator('[data-m="cont"]').click(); await page.click('#create-path');
  await page.waitForFunction(() => !!document.querySelector('.xa'), null, { timeout: 15000 });
  await page.evaluate(() => document.querySelector('.xa')?.click());
  await page.waitForTimeout(250);
  await page.evaluate(() => document.querySelector('.xa')?.click());
  await page.locator('.modal').waitFor({ timeout: 8000 });
  await page.waitForTimeout(250);
}

async function shot(page, name) {
  await page.evaluate(() => document.activeElement?.blur());
  await page.mouse.move(0, 0);
  await page.waitForTimeout(400);
  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(ART, { recursive: true });
  const file = path.join(OUT, name);
  await page.screenshot({ path: file, fullPage: false });
  fs.copyFileSync(file, path.join(ART, name));
}

async function assertFits(page, label) {
  const box = await page.locator('.modal').boundingBox();
  const view = page.viewportSize();
  assert.ok(box, `${label}: modal missing`);
  assert.ok(box.y >= 0 && box.y + box.height <= view.height + 1, `${label}: modal leaves the screen (${Math.round(box.y)}–${Math.round(box.y + box.height)} of ${view.height})`);
  assert.ok(box.x >= 0 && box.x + box.width <= view.width + 1, `${label}: modal wider than the screen`);
  const overflow = await page.locator('.modal').evaluate(el => el.scrollHeight - el.clientHeight);
  assert.ok(overflow <= 2, `${label}: modal scrolls by ${overflow}px`);
  for (const sel of ['#x', '#g-join', '#g-back', '#g-trade', '#g-party']) {
    if (!(await page.locator(sel).count())) continue;
    const b = await page.locator(sel).boundingBox();
    assert.ok(b && b.y >= 0 && b.y + b.height <= view.height + 1, `${label}: ${sel} is off screen`);
  }
}

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
  const errors = [];
  for (const [name, device] of [['iphone13', devices['iPhone 13']], ['iphoneSE', devices['iPhone SE']]]) {
    const page = await browser.newPage({ ...device });
    page.on('pageerror', e => errors.push(`${name}: ${e.message}`));
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => { window.AVIntro = null; if (window.AVPrologue) AVPrologue.due = () => false; });
    await page.locator('[data-m="new"]').click();
    await page.locator('#create-path').click();
    await page.locator('#look-class').click();
    for (let i = 0; i < 6 && await page.locator('#step-next').count(); i++) await page.locator('#step-next').click();
    await page.locator('#go').click();
    await page.waitForFunction(() => !!document.querySelector('.xa'), null, { timeout: 20000 });

    await enterGuild(page, { gold: 999, gems: 2 });
    assert.match(await page.locator('.modal').innerText(), /Join for 1,000 gold/);
    assert.equal(await page.locator('#g-join').isDisabled(), true, `${name}: join stays shut under 1000 gold`);
    assert.equal(await page.locator('#g-abyss').count(), 0, `${name}: the tower stays closed`);
    await assertFits(page, `${name} join`);
    await shot(page, `${name}-guild-join.png`);

    await page.locator('#x').click();
    await enterGuild(page, { gold: 1400, gems: 2 });
    assert.equal(await page.locator('#g-join').isDisabled(), false);
    await page.locator('#g-join').click();
    await page.locator('#g-trade').waitFor();
    const afterJoin = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), KEY);
    assert.equal(afterJoin.gold, 400);
    assert.equal(afterJoin.ws.keys.guild, 1);
    assert.match(await page.locator('.xgold').innerText(), /400/);
    assert.match(await page.locator('.modal').innerText(), /Gem trade/);
    assert.equal(await page.locator('#g-party').count(), 1);
    assert.equal(await page.locator('#g-abyss').count(), 1);
    assert.equal(await page.locator('#g-rift').count(), 1);
    await assertFits(page, `${name} hall`);
    await shot(page, `${name}-guild-hall.png`);

    await page.locator('#g-trade').click();
    await page.locator('[data-trade="5"]').waitFor();
    // 400 gold buys the 5-gem and 10-gem bundles. 25 gems cost 1000.
    assert.equal(await page.locator('[data-trade="10"]').isDisabled(), false);
    assert.equal(await page.locator('[data-trade="25"]').isDisabled(), true);
    await page.locator('[data-trade="5"]').click();
    await page.waitForFunction(key => JSON.parse(localStorage.getItem(key)).ws.gems === 7, KEY);
    const traded = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), KEY);
    assert.equal(traded.gold, 200);
    assert.equal(traded.ws.gems, 7);
    assert.match(await page.locator('.xgold').innerText(), /200/);
    await assertFits(page, `${name} trade`);
    await shot(page, `${name}-guild-trade.png`);

    await page.locator('#g-back').click();
    await page.locator('#g-abyss').click();
    await page.locator('.modal').getByText('Abyss Tower').waitFor();
    assert.match(await page.locator('.modal').innerText(), /Climb floor 0/);
    await page.locator('#x').click();
    await enterGuild(page, {});
    await page.locator('#g-rift').click();
    assert.match(await page.locator('.modal').innerText(), /sealed|Abyss floor 10/);
    await page.locator('#x').click();
    await enterGuild(page, {});
    await page.locator('#g-party').click();
    await page.locator('[data-tab="party"]').waitFor();
    await page.locator('[data-back]').click();
    await page.waitForFunction(() => !!document.querySelector('.xa'), null, { timeout: 15000 });
    await enterGuild(page, {});
    assert.equal(await page.locator('#g-trade').count(), 1, `${name}: membership survives a reload`);
    assert.equal(await page.locator('#g-join').count(), 0);

    await page.locator('#x').click();
    await page.evaluate(key => {
      const state = JSON.parse(localStorage.getItem(key));
      delete state.ws.keys.guild;
      state.abyss = 4;
      state.gold = 50;
      localStorage.setItem(key, JSON.stringify(state));
    }, KEY);
    await enterGuild(page, {});
    assert.equal(await page.locator('#g-abyss').count(), 1, `${name}: a save that already climbed keeps the hall`);
    assert.equal(await page.locator('#g-join').count(), 0);
    await page.close();
  }
  await browser.close();
  assert.deepEqual(errors, []);
  console.log('ok: guild join and gem trade on iPhone 13 and iPhone SE');
})().catch(err => {
  console.error(err);
  process.exit(1);
});
