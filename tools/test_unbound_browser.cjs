/* Serve on 8765. Real New Game and portal menu; use the explorer's tile
 * interaction to skip walking between the landmarks. SHOTS=dir saves photos. */
'use strict';
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const url = process.env.GAME_URL || 'http://127.0.0.1:8765';

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH,
    args: process.env.TEST_2D ? ['--disable-webgl'] : [] });
  try {
    for (const [width, height, choice] of [[390, 844, 'here'], [375, 667, 'come']]) {
      const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true });
      const errors = [];
      page.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      const shot = async name => {
        if (process.env.SHOTS && width === 390) await page.screenshot({ path: `${process.env.SHOTS}/unbound_${name}.png` });
      };
      const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('animevs_adventure_save_v1')));
      const ready = () => page.waitForFunction(() => window.__AVX && !__AVX.switchingView && !__AVX.paused);
      const use = async examine => {
        await ready();
        await page.evaluate(examine => {
          const o = examine ? __AVX.objs.find(o => o.examine === examine) : __AVX.portal;
          __AVX.interact({ x: o.x, y: o.y });
        }, examine);
      };
      const read = () => page.evaluate(() => {
        const lines = [];
        for (let i = 0; __AVX.dialog && i < 30; i++) {
          const d = __AVX.dialog;
          d.shown = d.lines[d.i].length;
          __AVX.tickDialog(0);
          lines.push(d.lines[d.i]);
          if (d.choices && d.i === d.lines.length - 1) break;
          __AVX.advanceDialog();
        }
        return lines.join(' ');
      });
      await page.goto(url);
      await page.evaluate(() => { window.AVIntro = null; });
      for (const selector of ['[data-m="new"]', '#create-path', '#look-class']) await page.click(selector);
      for (let i = 0; i < 6 && !await page.locator('#go').count(); i++) await page.click('#step-next');
      await page.click('#go');
      await page.waitForFunction(() => window.__AVX?.dialog?.name === 'The Unbound', null, { timeout: 60000 });
      await page.waitForFunction(() => __AVX.dialog.shown === __AVX.dialog.lines[0].length);
      await shot('opening');
      assert.match(await read(), /summoning circle.*Unbound.*mailbox/);
      await use('0:mailbox');
      assert.match(await read(), /peach stone.*postmarks/);
      assert.equal((await state()).follow, 'unbound');
      await page.click('.xgoal');
      assert.match(await page.innerText('.goal-why'), /any order/);
      await page.click('[data-goal="main"]');
      assert.match(await page.innerText('.xgoal'), /Road Ambush/);
      await page.click('.xgoal');
      await page.click('[data-goal="unbound"]');

      for (const [i, name] of ['Solo Leveling', 'Naruto', 'Souls', 'Demon Slayer'].entries()) {
        console.log(`${width}×${height}: ${name}`);
        await use();
        assert.equal(await page.locator('#portal-universe option', { hasText: 'Red cord' }).count(), 4 - i);
        await page.selectOption('#portal-universe', name);
        await page.click('#portal-teleport');
        const world = await page.evaluate(n => AVWorldQuests.byUniverse.get(n), name);
        await page.waitForFunction(map => __AVX.map.id === map, world.landmark.map);
        await ready();
        if (world.arrive || await page.evaluate(() => !!__AVX.map.sceneIntro)) {
          await page.waitForFunction(() => !!__AVX.dialog);
          await read();
        }
        assert.match(await page.innerText('.xgoal'), /Find your sister/);
        await use(`wq:${world.id}`);
        const text = await read();
        assert.match(text, /red cord|red threads/i);
        if (i === 3) assert.match(text, /Willowmere’s mailbox/);
        await use(`wq:${world.id}`);
        assert.doesNotMatch(await read(), /red cord|red threads/i);
        await use();
        await page.click('#portal-teleport');
        await page.waitForFunction(() => __AVX.map.id === 'town:0');
      }
      assert.deepEqual((await state()).quests, {});
      await page.reload();
      await page.click('[data-m="cont"]');
      await ready();
      assert.match(await page.innerText('.xgoal'), /Mailbox/);
      await use('0:mailbox');
      assert.match(await read(), /takes up the slack/);
      await shot('answer');
      await page.locator('.xreplies button').nth(choice === 'here' ? 0 : 1).click();
      assert.match(await read(), choice === 'here' ? /every night/ : /she’s asking you/);
      const saved = await state();
      assert(saved.ws.keys[`beat:unbound:${choice}`]);
      assert.equal(saved.follow, null);
      await page.click('.xmenu');
      await page.click('[data-tab="quests"]');
      await page.click('[data-q="unbound"] > summary');
      const row = page.locator('[data-q="unbound"]');
      assert.match(await row.innerText(), /dragon seal/);
      await page.selectOption('.cord-notes', { label: 'Souls' });
      assert.match(await row.innerText(), /three centuries/);
      assert(await row.evaluate(el => el.getBoundingClientRect().right <= innerWidth));
      // An adventure from before this chapter: no forced replay on Continue.
      await page.evaluate(save => {
        for (const k of Object.keys(save.ws.keys)) if (k.startsWith('beat:unbound:')) delete save.ws.keys[k];
        localStorage.setItem('animevs_adventure_save_v1', JSON.stringify(save));
      }, saved);
      await page.reload();
      await page.click('[data-m="cont"]');
      await ready();
      assert.match(await page.innerText('.xgoal'), /Road Ambush/);
      await use('0:mailbox');
      assert.match(await read(), /summoning circle.*peach stone/);
      assert.equal((await state()).follow, 'unbound');
      assert.deepEqual(errors, []);
      console.log(`${width}×${height}: opening → four worlds → Continue → ${choice} passed`);
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
