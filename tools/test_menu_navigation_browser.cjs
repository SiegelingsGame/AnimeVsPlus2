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
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--disable-webgl', '--disable-gpu'] });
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
        AVData.PREMADES.source = 'cards'; // the universe wall, its search and its dice belong to the old cast's picker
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
    for (const id of ['abyss', 'rules', 'settings', 'theatre', 'sound', 'new']) {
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
    await other.click();
    // a tap on the sprite shows it full screen; Back and Escape return to the same choices, not to the menu
    const covers = () => page.evaluate(() => { const r = document.querySelector('.sb-stage').getBoundingClientRect(); return r.left === 0 && r.top === 0 && r.width === innerWidth && r.height === innerHeight; });
    const drawn = () => page.evaluate(() => { const c = document.getElementById('sb-canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i] === 255) return true; return false; });
    await page.locator('#sb-tab').evaluate(e => { e.dataset.kept = '1'; });
    for (const leave of [() => page.locator('#sb-unzoom').click(), () => key(page, 'Escape')]) {
      await page.waitForTimeout(400); await page.locator('#sb-canvas').click(); await on('#sb-unzoom'); await page.waitForTimeout(400);
      assert.ok(await covers(), 'the sprite fills the screen'); assert.ok(await drawn(), 'the sprite is drawn full screen');
      assert.ok(!await page.locator('#back').isVisible() && !await page.locator('#sb-done').isVisible(), 'the builder is hidden behind it');
      await page.locator('[data-anim="attack"]').click(); assert.equal(await page.locator('.sb-anim .sel').getAttribute('data-anim'), 'attack');
      await leave(); await on('#sb-done'); assert.ok(!await covers()); assert.equal(await at(), 'sb-zoom');
      assert.ok(await page.locator(`#sb-tab[data-kept] [data-part="${pick[0]}"][data-val="${pick[1]}"].sel`).count(), 'the choice is still there');
    }
    await page.waitForTimeout(400); await page.locator('#sb-done').click(); await on('.custom-studio');
    await page.locator('#back').click(); await on('#sb-tab [data-part]');
    assert.ok(await page.locator(`#sb-tab [data-part="${pick[0]}"][data-val="${pick[1]}"].sel`).count(), `${pick} was lost`);
    await page.locator('#back').click(); await on('#look-custom');
  });
  await visit('panels keep the keyboard: Tab stays in, Escape closes, the focus goes back', {}, async (page, at, on) => {
    await page.evaluate(() => menuQa.seed());
    await page.locator('[data-m="new"]').focus(); await key(page, 'Enter'); await on('#create-path');
    await key(page, 'Enter'); await on('#look-class'); await key(page, 'Enter'); await on('.custom-studio');
    const panel = async (opener, first) => {
      await page.locator(opener).focus(); await key(page, 'Enter'); await on('.menu-panel');
      assert.equal(await at(), first);
      assert.deepEqual(await page.locator('.menu-panel').evaluate(p => [p.getAttribute('role'), p.getAttribute('aria-modal'), !!document.getElementById(p.getAttribute('aria-labelledby'))]), ['dialog', 'true', true]);
      assert.equal(await page.locator('#mute-chip').isVisible(), false, 'no sound button over a panel');
      for (const k of ['Tab', 'Tab', 'Shift+Tab']) { await key(page, k); assert.ok(await page.evaluate(() => !!document.activeElement.closest('.menu-panel')), `${k} left the panel`); }
      await key(page, 'Escape'); assert.equal(await page.locator('.menu-panel').count(), 0, 'Escape closes it');
      assert.equal('#' + await at(), opener);
    };
    await panel('#studio-more', 'close-studio-detail');
    for (let i = 0; i < 2; i++) await page.locator('#step-next').click();
    await panel('#go', 'newgame-stay');
    for (const [b, there] of [['#back', '#look-class'], ['#back', '#create-path']]) { await page.locator(b).click(); await on(there); }
    await page.locator('#premade-path').click(); await on('.uni-tile');
    await page.locator('[data-preset-uni="Bleach"]').focus(); await key(page, 'Enter'); await on('.premade-studio');
    assert.equal(await at(), 'choice-next', 'a world picked with Enter leaves the focus on the next fighter');
    await panel('#premade-more', 'close-premade-detail');
    await key(page, 'Escape'); await on('#universe-query'); await page.locator('#universe-query').fill('naruto'); await key(page, 'Enter'); await on('.premade-studio');
    assert.equal(await at(), 'choice-next', 'the same for a typed world'); assert.match(await page.locator('.studio-detail').textContent(), /1 \/ /, 'and that Enter did not press it');
  });
  await visit('a double tap opens one screen, two real taps both count', { viewport: { width: 402, height: 817 }, isMobile: true, hasTouch: true }, async (page, at, on) => {
    const tap = (x, y, n = 1) => page.evaluate(([x, y, n]) => { // the clicks of one double tap, on whatever is under the finger each time
      for (let i = 0; i < n; i++) document.elementFromPoint(x, y).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: i + 1, clientX: x, clientY: y }));
    }, [x, y, n]);
    const mid = async sel => { const r = await page.locator(sel).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
    let spot = await mid('[data-m="new"]'); await tap(...spot, 2); await on('#create-path');
    assert.equal(await page.locator('.path-card').count(), 3, 'still on Create Your Fighter');
    await page.waitForTimeout(400); spot = await mid('#create-path'); await tap(...spot, 2); await on('#look-class');
    // a tap somewhere else goes through at once
    await page.waitForTimeout(400); await tap(...await mid('#back')); await tap(...await mid('#settings-path')); await on('.setting-tile');
    // two quick taps on one tile are two steps
    await page.waitForTimeout(400); const pace = page.locator('[data-setting="speed"]'); await tap(...await mid('[data-setting="speed"]'), 2);
    assert.equal(await pace.getAttribute('data-value'), '4', 'both taps counted');
    // the same place, later than the window
    await tap(...await mid('#done')); await on('#create-path'); await page.waitForTimeout(400);
    spot = await mid('#premade-path'); await tap(...spot); await on('.uni-tile'); await page.waitForTimeout(400); await tap(...spot); await on('.premade-studio');
  });
  await visit('reduced motion on the phone: the menus arrive without moving', { reducedMotion: 'reduce' }, async (page, at, on) => {
    const moving = () => page.evaluate(() => document.getAnimations().filter(a => a.effect?.target?.closest?.('.setup-shell')).map(a => `${a.animationName || a.transitionProperty} on ${a.effect.target.className}`));
    await page.locator('[data-m="new"]').click(); await on('#create-path'); assert.deepEqual((await moving()).filter(m => m.startsWith('arc')), []);
    await page.locator('#premade-path').click(); await on('.uni-tile'); assert.deepEqual((await moving()).filter(m => m.startsWith('arc')), []);
  });
  for (const [w, h] of [[667, 375], [360, 640], [320, 568]]) await visit(`${w}×${h}: Choose Your Look shows its three fighters and both arrows whole`, { viewport: { width: w, height: h }, isMobile: true, hasTouch: true }, async (page, at, on) => {
    await page.locator('[data-m="new"]').tap(); await page.locator('#create-path').tap(); await on('#look-class');
    await page.waitForSelector('.departing', { state: 'detached', timeout: 8000 }); await page.waitForTimeout(500); // sideways: after the zoom into the cabinet
    const out = await page.evaluate(() => {
      const art = document.querySelector('#look-class .path-art').getBoundingClientRect(), all = [...document.querySelectorAll('#look-class .path-row .pxi')].map(e => e.getBoundingClientRect());
      return { n: all.length, cut: all.filter(r => r.left < art.left || r.right > art.right + 1).length, gaps: all.slice(1).map((r, i) => r.left - all[i].right) };
    });
    assert.equal(out.n, 3); assert.equal(out.cut, 0, 'a fighter is cut off'); assert.ok(out.gaps.every(g => g > 8), `no room for the arrows: ${out.gaps}`);
  });
  await visit('the title shows the town of the save, and a broken save shows the first one', {}, async (page, at) => {
    const seen = () => page.evaluate(() => [document.documentElement.dataset.homeTown, getComputedStyle(document.querySelector('.title-town')).backgroundImage.match(/title-town[^.]*/)[0], document.querySelector('.landing').textContent]);
    const names = await page.evaluate(() => AVWorld.TOWNS.map(t => t.name));
    for (const [save, town, file] of [[3, 3, 'title-town-3-wide'], [99, 0, 'title-town-wide'], ['not json', 0, 'title-town-wide']]) {
      await page.evaluate(inn => {
        const k = 'animevs_adventure_save_v1'; menuQa.seed();
        localStorage.setItem(k, inn === 'not json' ? inn : JSON.stringify({ ...JSON.parse(localStorage.getItem(k)), lastInn: inn }));
      }, save);
      await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.menuQa, null, { timeout: 60000 });
      const [n, picture, words] = await seen(); assert.equal(+n, town, save); assert.equal(picture, file); assert.ok(words.includes(names[town]), `the tag names ${names[town]}`);
    }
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
  await visit('universes: search by shown name or world, clear, scroll and the dice', {}, async (page, at, on) => {
    await page.locator('[data-m="new"]').click(); await page.locator('#premade-path').click(); await on('.uni-tile');
    const names = () => page.locator('.uni-tile').evaluateAll(els => els.map(e => e.dataset.presetUni));
    const all = await names(); assert.ok(all.length >= 30);
    assert.deepEqual(await page.evaluate(() => Object.values(AVData.UNIVERSE_SELECT).map(r => r.sprite).filter(k => !AVRender.has(k))), [], 'every world has its picture');
    const q = page.locator('#universe-query');
    // The original roster: a universe is found by its chapter name or its world, and no longer by its borrowed name.
    for (const word of ['wildlands', 'WILDLANDS', 'thirtyfield', 'unbound']) { await q.fill(word); assert.equal((await names()).length, 1, word); }
    await q.fill('ele'); assert.deepEqual((await names()).sort(), ['Naruto', 'One Piece', 'Pokemon'], 'a world finds its chapters');
    for (const word of ['pokemon', '7ds']) { await q.fill(word); assert.equal((await names()).length, 0, word); }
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
        if (root.classList.contains('has-lounge')) {
          // Sideways phones get the arcade room, drawn at about 0.4x. Its toys are scenery, so check the menu itself:
          // Back has a finger-sized tap area and the three cabinet cards are whole, on screen and big enough to tap.
          const chip = document.querySelector('#mute-chip:not([hidden])')?.getBoundingClientRect();
          const back = document.querySelector('#back').getBoundingClientRect(), x = back.left + back.width / 2;
          let rows = 0; for (let y = 0; y < innerHeight / 3; y++) if (document.elementFromPoint(x, y)?.closest('#back')) rows++;
          if (rows < 44) out.push(`back can be tapped on ${rows} rows`);
          for (const id of ['back', 'create-path', 'premade-path', 'settings-path']) {
            const r = document.getElementById(id).getBoundingClientRect();
            if (r.top < 0 || r.left < side - 1 || r.right > innerWidth - side + 1 || r.bottom > innerHeight) out.push(`${id} is off the screen`);
            if (id !== 'back' && (r.height < 36 || r.width < 120)) out.push(`${id} is ${r.width.toFixed()}×${r.height.toFixed()}`);
            if (chip?.width && r.left < chip.right && r.right > chip.left && r.top < chip.bottom && r.bottom > chip.top) out.push(`${id} is under the corner button`);
            const words = document.createRange(); words.selectNodeContents(document.querySelector(`#${id} strong`) || document.getElementById(id));
            const w = words.getBoundingClientRect();
            if (w.left < r.left - 1 || w.right > r.right + 1) out.push(`${id}: its words are cut off`);
          }
          if (document.scrollingElement.scrollHeight > innerHeight + 1) out.push('the page scrolls');
          return out;
        }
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
    // sideways, the cards zoom into the arcade cabinet first: measure the screen once it has filled the window
    const settle = () => page.waitForSelector('.departing', { state: 'detached', timeout: 8000 });
    await page.locator('#settings-path').tap(); await settle(); await check('settings', '.setting-tile'); await page.locator('#done').tap();
    await page.locator('#create-path').tap(); await settle(); await check('look', '#look-class'); await page.locator('#back').tap();
    await page.locator('#premade-path').tap(); await settle(); await check('universes', '.uni-tile');
  });
  for (const [w, h] of [[1920, 960], [1440, 820], [1280, 720]]) await visit(`${w}×${h}: desktop Create Your Fighter shows the retro arcade lounge and aligns the boombox`, { viewport: { width: w, height: h } }, async (page, at, on) => {
    await page.locator('[data-m="new"]').click(); await on('#create-path'); await page.waitForTimeout(800);
    const m = await page.evaluate(() => {
      const box = s => document.querySelector(s)?.getBoundingClientRect();
      const inner = box('.fighter-start-inner'), lounge = box('.arcade-lounge'), cab = box('.arc-cab.live'), brokenCab = box('.arc-cab.broken'), tv = box('.crt-tv.main'), rack = box('.arcade-av-rack'), shelf = box('.av-shelf');
      const cabCount = document.querySelectorAll('.arc-cab').length, tvCount = document.querySelectorAll('.crt-tv').length;
      const c1 = box('#create-path'), c2 = box('#premade-path'), c3 = box('#settings-path'), bb = box('.bb-body');
      const chBefore = document.querySelector('.crt-tv.main .crt-ch')?.textContent;
      const ch2Before = document.querySelector('.crt-tv[data-crt="1"] .crt-ch')?.textContent;
      const chs = [...document.querySelectorAll('.crt-tv .crt-ch')].map(el => el.textContent);
      return { vw: innerWidth, vh: innerHeight, scroll: document.scrollingElement.scrollHeight > innerHeight + 1, innerW: inner.width, lounge, cab, brokenCab, cabCount, tv, tvCount, rack, shelf, c1, c2, c3, bb, chBefore, ch2Before, chs };
    });
    assert.equal(m.scroll, false, 'desktop page scrolls');
    assert.ok(m.innerW / m.vw >= 0.9, `too much outer margin (${m.innerW} of ${m.vw})`);
    assert.ok(m.lounge && m.lounge.height >= 480 && m.cab && m.brokenCab && m.tv && m.rack && m.shelf, 'arcade room, cabinets, CRT TVs or AV rack missing');
    assert.equal(m.cabCount, 2, `expected 2 arcade cabinets, got ${m.cabCount}`);
    assert.equal(m.tvCount, 3, `expected 3 CRT TVs, got ${m.tvCount}`);
    assert.equal(new Set(m.chs).size, 3, `expected 3 distinct CRT channels, got ${m.chs.join(', ')}`);
    assert.ok(m.c1.top >= m.cab.bottom, 'foreground cards overlap the arcade cabinets');
    assert.ok(m.bb.top >= m.shelf.bottom && m.bb.left >= m.rack.left && m.bb.right <= m.rack.right && m.bb.bottom <= m.rack.bottom + 2, `boombox is not seated inside the AV rack stereo bay (${Math.round(m.bb.bottom)} vs rack ${Math.round(m.rack.bottom)})`);
    assert.ok(m.bb.left >= m.c3.right, 'boombox is not beside the stacked cards');
    assert.ok(m.bb.bottom <= m.vh - 4, `boombox overflows bottom (${m.bb.bottom} > ${m.vh})`);
    await page.locator('.crt-ch-dial').click();
    const chAfter = await page.locator('.crt-tv.main .crt-ch').textContent();
    assert.notEqual(chAfter, m.chBefore, 'clicking the main CRT channel dial did not switch clips');
    await page.locator('.crt-tv[data-crt="1"] .crt-mini-dial').click();
    const ch2After = await page.locator('.crt-tv[data-crt="1"] .crt-ch').textContent();
    assert.notEqual(ch2After, m.ch2Before, 'clicking the second CRT channel dial did not switch clips');
  });
  await browser.close();
  if (failed.length) { console.error(`${failed.length} failed`); process.exit(1); }
  console.log('Menu navigation, settings and universe search passed.'); process.exit(0);
})();
