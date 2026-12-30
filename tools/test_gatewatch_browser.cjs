#!/usr/bin/env node
/* Serve the repository on port 8765. Set GATEWATCH_SCREENSHOTS to save the
 * portrait and desktop views. All progress comes from browser inputs. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { areas, source } = require('./gatewatch');
const url = new URL('/gatewatch.html', process.env.GAME_URL || 'http://127.0.0.1:8765').href;
const shots = process.env.GATEWATCH_SCREENSHOTS;
if (shots) fs.mkdirSync(shots, { recursive: true });

async function play(browser, width, height, full) {
  const touch = width < 600, size = width + 'x' + height;
  const context = await browser.newContext({ viewport: { width, height }, isMobile: touch, hasTouch: touch });
  const page = await context.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', e => { if (e.type() === 'error') errors.push(e.text()); });
  page.setDefaultTimeout(12000);
  const state = () => page.evaluate(() => JSON.parse(window.render_game_to_text()));
  const shot = async label => {
    if (shots) await page.screenshot({ path: path.join(shots, size + '-' + label + '.png'), fullPage: true });
  };
  const press = async selector => touch ? page.locator(selector).tap() : page.locator(selector).click();
  const clickTile = async (s, x, y) => {
    const canvas = page.locator('canvas').first();
    await canvas.scrollIntoViewIfNeeded();
    const box = await canvas.boundingBox();
    const cx = box.x + box.width * (x + 0.5) / s.rows[0].length, cy = box.y + box.height * (y + 0.5) / s.rows.length;
    if (touch) await page.touchscreen.tap(cx, cy); else await page.mouse.click(cx, cy);
  };
  const checkLayout = async () => {
    const dimensions = await page.evaluate(() => {
      const canvas = document.querySelector('canvas').getBoundingClientRect();
      return [document.documentElement.scrollWidth, innerWidth, canvas.width, canvas.left, canvas.right];
    });
    const [scroll, viewport, map, left, right] = dimensions;
    if (touch) {
      const small = await page.locator('button:visible').evaluateAll(buttons => buttons
        .filter(button => button.getBoundingClientRect().height < 44 || button.getBoundingClientRect().width < 44)
        .map(button => button.innerText));
      assert.deepEqual(small, [], size + ': touch buttons are at least 44px');
    }
    assert.ok(scroll <= viewport + 1 && map > 250 && left >= -1 && right <= viewport + 1, size + ': horizontal fit ' + dimensions);
  };
  // The first beacon runs in real time. Then advance the preview's movement
  // clock after each input so the full tour does not depend on frame rate.
  const walk = () => page.evaluate(() => window.advanceTime(20000));
  const waitWins = async n => page.waitForFunction(n => JSON.parse(render_game_to_text()).wins === n, n);
  const travel = async key => {
    const before = await state();
    await press('[data-exit="' + key + '"]');
    await walk();
    await page.waitForFunction(key => JSON.parse(render_game_to_text()).area === key, key);
    const after = await state();
    const back = areas[key].exits.find(e => e.to === before.area);
    assert.deepEqual([after.x, after.y], back.land, key + ' has an independent landing');
    assert.equal(after.wins, before.wins);
    assert.ok(after.visited.includes(key));
    await checkLayout();
    if (!before.visited.includes(key)) await shot(key);
  };
  const finish = async () => {
    const s = await state(), beacons = s.objects.filter(o => o.type === 'beacon');
    assert.equal(beacons.length, source.find(a => a.key === s.area).fights.length);
    let wins = s.wins;
    for (const _ of beacons.filter(o => !o.done)) {
      await press('#next'); await walk();
      await waitWins(++wins);
    }
    assert.ok((await state()).objects.filter(o => o.type === 'beacon').every(o => o.done), s.area);
  };
  try {
    const response = await page.goto(url);
    assert.ok(response.ok(), url + ' returned ' + response.status());
    await page.waitForFunction(() => typeof window.render_game_to_text === 'function');
    await page.evaluate(() => document.fonts.ready);
    const start = await state();
    assert.equal(start.area, 'gatewatch'); assert.equal(start.wins, 0);
    await checkLayout(); await shot('gatewatch');
    await page.keyboard.press('ArrowUp');
    const wall = await state();
    assert.deepEqual([wall.x, wall.y], [start.x, start.y], 'cannot enter a wall');
    await page.keyboard.press('d');
    const moved = await state();
    assert.equal(moved.x, start.x + 1);
    const locked = moved.objects.find(o => o.type === 'exit' && o.x === moved.x && o.y === moved.y + 1);
    assert.ok(locked?.locked, 'Tower gate is locked on arrival');
    await page.keyboard.press('Space');
    const denied = await state();
    assert.equal(denied.area, start.area);
    assert.match(denied.message, /24/, 'locked Tower explains the threshold');
    await press('#next');
    await page.waitForFunction(({x, y}) => {
      const s = JSON.parse(render_game_to_text());
      return s.x !== x || s.y !== y;
    }, {x: moved.x, y: moved.y});
    await press('#stop');
    const stopped = await state();
    await page.waitForTimeout(160);
    const idle = await state();
    assert.deepEqual([idle.x, idle.y, idle.wins], [stopped.x, stopped.y, 0], 'stop cancels the active route');
    const target = moved.objects.find(o => o.type === 'beacon');
    await clickTile(moved, target.x, target.y); await waitWins(1);
    assert.ok((await state()).objects.find(o => o.type === 'beacon' && o.key === target.key).done);
    await page.keyboard.press('Space');
    assert.equal((await state()).wins, 1, 'revisiting a beacon does not pay twice');
    await shot('first-beacon');
    if (full) {
      const note = moved.objects.find(o => o.type === 'note');
      await clickTile(moved, note.x, note.y); await walk();
      assert.ok((await state()).objects.some(o => o.type === 'note' && o.done), 'read the field note');
      await finish(); await travel('rustyard'); await finish(); await travel('gatewatch');
      await travel('fernlight'); await finish(); await travel('gatewatch');
      await travel('coldwell'); await finish();
      await travel('hive'); await finish();
      assert.equal((await state()).wins, 24);
      await travel('coldwell'); await travel('gatewatch');
      for (const key of ['pipeworks', 'emberworks', 'sandglass']) {
        await travel(key); await finish();
        if (key !== 'pipeworks') assert.ok((await state()).objects.some(o => o.type === 'exit' && o.locked), 'side trail cannot bypass Tower');
        await travel('gatewatch');
      }
      await travel('tower');
      const tower = await state(), pad = tower.objects.find(o => o.type === 'jump');
      await clickTile(tower, pad.x, pad.y); await walk();
      const landed = await state();
      assert.deepEqual([landed.x, landed.y], [pad.u, pad.v]);
      await finish(); await travel('barracks'); await finish();
      const end = await state();
      assert.equal(end.wins, 52);
      assert.deepEqual([...end.visited].sort(), Object.keys(areas).sort());
      await shot('complete');
      await travel('sandglass');
      await page.reload(); await page.waitForFunction(() => typeof window.render_game_to_text === 'function');
      assert.equal((await state()).wins, 0, 'preview progress is temporary');
    }
    assert.deepEqual(errors, []);
    console.log(size + ': controls and layout passed' + (full ? ', all 10 maps and 52 beacons' : ''));
  } catch (error) {
    await shot('failed');
    throw error;
  } finally { await context.close(); }
}
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH });
  try {
    await play(browser, 375, 667, false);
    await play(browser, 1366, 768, false);
    await play(browser, 390, 844, true);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
