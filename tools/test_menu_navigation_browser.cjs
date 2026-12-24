#!/usr/bin/env node
/**
 * Menus before the world with a keyboard and with taps: the button in focus is the one that acts, Escape and Back go
 * one step back, focus follows, the settings tiles save, and the universe search finds and forgives.
 *
 *   python3 -m http.server 8765 &   node tools/test_menu_navigation_browser.cjs
 */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const url = process.env.GAME_URL || 'http://127.0.0.1:8765';

(async () => {
  const browser = await chromium.launch({ args: ['--disable-webgl', '--disable-gpu'] });
  const failed = [];
  async function visit(name, opts, run) {
    const ctx = await browser.newContext({ viewport: { width: 1000, height: 700 }, ...opts });
    const page = await ctx.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message));
    page.setDefaultTimeout(6000);
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    // a save without an adventure behind it: enough for Continue and for the settings to be written into
    await page.route('**/js/game.js*', async r => {
      const res = await r.fetch(), src = await res.text();
      const body = src.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  window.menuQa = { seed() { S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true })); save(); S = null; }, title: () => titleScreen(), saved: () => load().settings, world: () => !!document.querySelector('.xw:not(.demo)') };
        AVIntro.play = done => done(); titleScreen();\n})();`);
      assert.notEqual(body, src); return r.fulfill({ response: res, body });
    });
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }); await page.waitForFunction(() => window.menuQa, null, { timeout: 60000 });
    const at = () => page.evaluate(() => { const e = document.activeElement; return e.dataset.m || e.id || e.dataset.setting || e.dataset.presetUni || e.tagName; });
    const on = sel => page.locator(sel).first().waitFor();
    try { await run(page, at, on); assert.deepEqual(errors, []); console.log(`ok    ${name}`); }
    catch (e) { failed.push(name); console.log(`FAIL  ${name}: ${e.message.replace(/\s+/g, ' ')}`); }
    await ctx.close();
  }
  const key = (page, ...keys) => keys.reduce((p, k) => p.then(() => page.keyboard.press(k)), Promise.resolve());

  await visit('Enter and Space act on the button in focus, not on Continue', {}, async (page, at) => {
    await page.evaluate(() => { menuQa.seed(); menuQa.title(); });
    await page.locator('[data-m="rules"]').focus(); await key(page, 'Enter');
    await page.waitForTimeout(400);
    assert.equal(await page.evaluate(() => menuQa.world()), false, 'the save was continued');
    assert.equal(await page.locator('.guide-modal').count(), 1);
    await key(page, 'Escape');
    assert.equal(await page.locator('.guide-modal').count(), 0, 'Escape closes How to Play');
    assert.equal(await at(), 'rules', 'and the button it came from has the focus');
    const mode = await page.evaluate(() => AVAudio.mode);
    await page.locator('[data-m="sound"]').focus(); await key(page, 'Space'); await page.waitForTimeout(200);
    assert.notEqual(await page.evaluate(() => AVAudio.mode), mode); assert.equal(await page.evaluate(() => menuQa.world()), false);
  });
  await visit('arrows walk the title and wrap round', {}, async (page, at) => {
    await key(page, 'ArrowRight'); assert.equal(await at(), 'new');
    for (const id of ['rules', 'settings', 'theatre', 'sound', 'new']) {
      await key(page, 'ArrowRight'); assert.equal(await at(), id);
    }
    assert.equal(await page.locator('.lp-menu .on').getAttribute('data-m'), 'new', 'the highlight is the focus');
  });
  await visit('Escape goes back one step from every screen and the focus follows', {}, async (page, at, on) => {
    await page.locator('[data-m="new"]').focus(); await key(page, 'Enter'); await on('#create-path');
    assert.equal(await at(), 'create-path');
    await key(page, 'ArrowDown', 'Enter'); await on('.uni-tile'); assert.equal(await at(), 'Attack On Titan');
    await key(page, 'ArrowRight', 'ArrowRight'); assert.equal(await at(), 'Bleach');
    await key(page, 'Enter'); await on('.premade-studio');
    await key(page, 'Escape'); await on('.uni-tile'); assert.equal(await at(), 'Bleach', 'back on the world that was picked');
    await key(page, 'Escape'); await on('#create-path'); assert.equal(await at(), 'premade-path');
    await key(page, 'ArrowDown', 'Enter'); await on('.setting-tile'); assert.equal(await at(), 'auto');
    await key(page, 'Escape'); await on('#create-path'); assert.equal(await at(), 'settings-path');
    await page.locator('#create-path').focus(); await key(page, 'Enter'); await on('#look-class'); assert.equal(await at(), 'look-class');
    await key(page, 'Enter'); await on('.custom-studio');
    await key(page, 'Escape'); await on('#look-class'); assert.equal(await at(), 'look-class', 'the class look goes back to Choose Your Look');
    await key(page, 'Escape'); await on('#create-path'); assert.equal(await at(), 'create-path');
    await key(page, 'Escape'); await on('.lp-menu'); assert.equal(await at(), 'new');
  });
  await visit('a designed sprite survives Back from the studio', {}, async (page, at, on) => {
    await page.locator('[data-m="new"]').click(); await page.locator('#create-path').click(); await page.locator('#look-custom').click();
    await on('#sb-tab [data-part]');
    const other = page.locator('#sb-tab [data-part]:not(.sel)').first(), pick = await other.evaluate(b => [b.dataset.part, b.dataset.val]);
    await other.click(); await page.locator('#sb-done').click(); await on('.custom-studio');
    await page.locator('#back').click(); await on('#sb-tab [data-part]');
    assert.ok(await page.locator(`#sb-tab [data-part="${pick[0]}"][data-val="${pick[1]}"].sel`).count(), `${pick} was lost`);
    await page.locator('#back').click(); await on('#look-custom');
  });
  await visit('settings: tap, step, save, stay in step with the corner button', {}, async (page, at, on) => {
    await page.evaluate(() => { menuQa.seed(); menuQa.title(); });
    await page.locator('[data-m="settings"]').click(); await on('.setting-tile');
    const tile = k => page.locator(`[data-setting="${k}"]`), saved = k => page.evaluate(k => menuQa.saved()[k], k);
    const label = k => tile(k).getAttribute('aria-label');
    assert.equal(await label('speed'), 'Battle pace: Normal ×1, 1 of 3');
    for (const [v, words] of [[2, 'Fast ×2, 2 of 3'], [4, 'Quick ×4, 3 of 3'], [1, 'Normal ×1, 1 of 3']]) {
      await tile('speed').click(); assert.equal(await saved('speed'), v); assert.equal(await label('speed'), `Battle pace: ${words}`);
    }
    await key(page, 'ArrowLeft'); assert.equal(await saved('speed'), 4, 'Left steps back round');
    assert.match(await page.locator('#set-says').textContent(), /Battle pace · 3 of 3.*four times/i);
    await key(page, 'ArrowDown'); assert.equal(await at(), 'sound', 'Down goes to the next tile');
    await key(page, 'ArrowRight'); assert.equal(await page.evaluate(() => AVAudio.mode), 'sfx');
    assert.equal((await page.locator('#mute-chip').textContent()).trim(), '🔉', 'the corner button follows the tile');
    await page.locator('#mute-chip').click();
    assert.equal(await tile('sound').getAttribute('data-value'), await page.evaluate(() => AVAudio.mode), 'the tile follows the corner button');
    for (const [k, v] of [['auto', true], ['showFoeCards', true], ['dialogueBeeps', false], ['dialogueCamera', false], ['effects', 'reduced'], ['cutscenes', 'first']]) { await tile(k).click(); assert.equal(await saved(k), v, k); }
    assert.equal(await page.evaluate(() => document.documentElement.dataset.fx), 'calm');
    await tile('graphics').click(); assert.equal(await saved('graphics'), await page.evaluate(() => AVData.GRAPHICS.order[1]));
    await page.locator('#done').click(); await on('.lp-menu');
    await page.locator('[data-m="settings"]').click(); assert.equal(await tile('speed').getAttribute('data-value'), '4', 'the choice is still there');
  });
  await visit('universes: search by shown or saved name, clear, scroll and the dice', {}, async (page, at, on) => {
    await page.locator('[data-m="new"]').click(); await page.locator('#premade-path').click(); await on('.uni-tile');
    const names = () => page.locator('.uni-tile').evaluateAll(els => els.map(e => e.dataset.presetUni));
    const all = await names(); assert.ok(all.length >= 30);
    assert.deepEqual(await page.evaluate(() => Object.values(AVData.UNIVERSE_SELECT).map(r => r.sprite).filter(k => !AVRender.has(k))), [], 'every world has its picture');
    const q = page.locator('#universe-query');
    for (const word of ['pokémon', 'pokemon', 'seven', '7ds']) { await q.fill(word); assert.equal((await names()).length, 1, word); }
    await q.fill('zzz'); assert.match(await page.locator('.uni-none').textContent(), /No world by that name/);
    await page.locator('#uni-clear').click(); assert.equal((await names()).length, all.length);
    const last = page.locator('.uni-tile').last(); await last.scrollIntoViewIfNeeded();
    const top = await page.locator('.uni-wall').evaluate(e => e.scrollTop); assert.ok(top > 0);
    await last.click(); await on('.premade-studio'); await page.locator('#back').click(); await on('.uni-tile');
    const now = await page.locator('.uni-wall').evaluate(e => e.scrollTop);
    assert.ok(Math.abs(now - top) < 2, `the wall was at ${top} and is at ${now}`);
    await page.locator('#uni-random').click(); await on('.premade-studio');
  });
  for (const [w, h] of [[402, 817], [375, 667], [320, 568], [874, 381], [667, 375]]) await visit(`${w}×${h}: nothing cut off, nothing small, clear of the status bar`, { viewport: { width: w, height: h }, isMobile: true, hasTouch: true }, async (page, at, on) => {
    // the two tall sizes are an iPhone with a notch and a home bar, the others have a plain status bar
    const cdp = await page.context().newCDPSession(page), notch = Math.max(w, h) > 800, top = h > w ? (notch ? 59 : 20) : 0, side = h > w || !notch ? 0 : 59;
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top, bottom: notch ? 21 : 0, left: side, right: side } });
    const check = async (screen, ready) => {
      await on(ready); await page.waitForTimeout(800); // the menu band has risen by now
      const bad = await page.evaluate(({ top, side }) => {
        const root = document.querySelector('#app').firstElementChild, out = [], wall = root.querySelector('.uni-wall');
        for (const b of root.querySelectorAll('button, h1, input')) {
          if (b.closest('.fighter-boombox') || !b.offsetParent) continue;
          const r = b.getBoundingClientRect(), id = b.id || b.dataset.setting || b.dataset.m || b.dataset.presetUni || b.tagName;
          if (r.top < top || r.left < side - 1 || r.right > innerWidth - side + 1 || (!wall?.contains(b) && r.bottom > innerHeight)) out.push(`${id} is off the screen ${JSON.stringify(r)}`);
          if (b.tagName !== 'H1' && (r.height < 43.9 || r.width < 43.9)) out.push(`${id} is ${r.width.toFixed()}×${r.height.toFixed()}`);
          const chip = document.querySelector('#mute-chip:not([hidden])')?.getBoundingClientRect();
          if (chip?.width && r.left < chip.right && r.right > chip.left && r.top < chip.bottom && r.bottom > chip.top) out.push(`${id} is under the corner button`);
          for (const t of b.querySelectorAll('strong, small, b, .set-label, .path-step')) {
            const s = t.getBoundingClientRect(); if (!s.width) continue;
            const range = document.createRange(); range.selectNodeContents(t); const words = range.getBoundingClientRect();
            if (words.left < r.left - 1 || words.right > r.right + 1 || words.top < r.top - 1 || words.bottom > r.bottom + 1) out.push(`${id}: "${t.textContent}" is cut off`);
          }
        }
        if (document.scrollingElement.scrollHeight > innerHeight + 1) out.push('the page scrolls');
        return out;
      }, { top, side });
      assert.ok(!bad.length, `${screen}: ${bad.join('; ')}`);
    };
    await page.evaluate(() => { menuQa.seed(); menuQa.title(); });
    if (h !== 568) await check('title', '.lp-menu');
    await page.locator('[data-m="new"]').tap(); await check('fighter start', '#create-path');
    await page.locator('#settings-path').tap(); await check('settings', '.setting-tile'); await page.locator('#done').tap();
    await page.locator('#create-path').tap(); await check('look', '#look-class'); await page.locator('#back').tap();
    await page.locator('#premade-path').tap(); await check('universes', '.uni-tile');
  });
  await browser.close();
  if (failed.length) { console.error(`${failed.length} failed`); process.exit(1); }
  console.log('Menu navigation, settings and universe search passed.'); process.exit(0);
})();
