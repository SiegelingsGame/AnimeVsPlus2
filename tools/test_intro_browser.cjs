#!/usr/bin/env node
// Serve the game on port 8765. Check New Game, both orientations and lazy Theatre playback.
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const out = 'output/intro';
fs.mkdirSync(out, { recursive: true });

// Simulate an iOS Home Screen window. Chromium can check layout and the handoff,
// but only a physical iPhone can show what iOS paints behind the clock.
async function testHomeScreen(browser) {
  const screen = { width: 393, height: 852 };
  const page = await browser.newPage({ ...devices['iPhone 13'], screen, viewport: { width: 393, height: 796 } });
  const cdp = await page.context().newCDPSession(page);
  const safeArea = top => cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top, bottom: 34 } });
  await safeArea(0);
  await page.addInitScript(() => {
    localStorage.setItem('animevsInstallGuideDismissed.v1', '1');
    Object.defineProperty(navigator, 'standalone', { value: true });
    HTMLVideoElement.prototype.webkitEnterFullscreen = function () {
      this.dataset.entered = 'yes';
    };
  });
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765');
  await page.tap('[data-m=new]');
  const player = page.locator('.intro-vid');
  const expand = page.getByRole('button', { name: 'Full screen' });
  await expand.waitFor();
  assert.deepEqual(await player.boundingBox(), { x: 0, y: -56, ...screen });
  assert.ok((await expand.boundingBox()).y >= 14);
  assert.ok((await page.locator('.intro-skip').boundingBox()).y >= 14);
  const hint = await page.locator('.intro-hint').boundingBox();
  assert.ok(hint.y + hint.height <= 796 - 34);
  await page.screenshot({ animations: 'disabled', path: out + '/home-screen.png' });
  await page.setViewportSize({ width: 852, height: 393 });
  await page.waitForFunction(() => document.querySelector('.intro-vid').clientHeight === 393);
  assert.equal(await player.evaluate(v => getComputedStyle(v).objectFit), 'contain');
  await safeArea(59);
  await page.setViewportSize(screen);
  await page.waitForFunction(() => document.querySelector('.intro-vid').clientHeight === 852);
  assert.deepEqual(await player.boundingBox(), { x: 0, y: 0, ...screen });
  assert.ok((await expand.boundingBox()).y >= 59);
  await expand.tap();
  assert.equal(await player.getAttribute('data-entered'), 'yes');
  await player.dispatchEvent('webkitendfullscreen');
  await page.waitForSelector('#create-path');
  assert.equal(await player.count(), 0);
  await page.close();
  console.log('Home Screen sizing, rotation and native player handoff passed');
}

(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--disable-webgl'] });
  try {
    await testHomeScreen(browser);
    for (const model of ['iPhone SE', 'iPhone 13']) {
      const page = await browser.newPage({ ...devices[model] });
      const videos = new Set(), posters = new Set(), errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('request', req => {
        const path = new URL(req.url()).pathname;
        if (path.includes('/assets/video/')) (path.endsWith('.mp4') ? videos : posters).add(path.split('/').pop());
      });
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765');
      await page.waitForSelector('[data-m=new]');
      assert.equal(videos.size + posters.size, 0);
      await page.tap('[data-m=new]');
      const player = page.locator('.intro-vid');
      const playing = () => page.waitForFunction(() => document.querySelector('.intro-vid')?.currentTime > 0);
      await playing();
      assert.equal(videos.size, 1);
      const firstTall = [...videos][0];
      assert.ok(firstTall.endsWith('-portrait.mp4'));
      assert.equal(await player.evaluate(v => v.videoHeight > v.videoWidth && !v.controls), true);
      const upright = page.viewportSize();
      assert.equal(await player.evaluate(v => getComputedStyle(v).objectFit), 'cover');
      assert.deepEqual(await player.boundingBox(), { x: 0, y: 0, ...upright });
      await page.screenshot({ animations: 'disabled', path: out + '/' + model + '-portrait.png' });
      const landscape = { width: upright.height, height: upright.width };
      await page.setViewportSize(landscape);
      assert.equal(await player.evaluate(v => getComputedStyle(v).objectFit), 'contain');
      assert.ok(await player.evaluate(v => v.src.endsWith('-portrait.mp4') && getComputedStyle(v).transform === 'none'));
      await page.setViewportSize(upright);
      await page.tap('.intro-skip');
      await page.tap('#settings-path');
      await page.waitForSelector('#open-theatre');
      assert.equal(posters.size, 0);
      assert.equal(videos.size, 1);
      await page.tap('#open-theatre');
      await page.waitForFunction(() => [...document.querySelectorAll('[data-film] img')].filter(img => img.naturalWidth).length === 11);
      assert.equal(posters.size, 11);
      assert.equal(videos.size, 1);
      assert.equal(await player.count(), 0);
      await page.screenshot({ animations: 'disabled', path: out + '/' + model + '.png' });
      const ids = await page.evaluate(() => AVIntro.clips.map(c => c.id));
      assert.equal(ids.length, 11);
      const tall = id => id.endsWith('-portrait');
      const clips = model === 'iPhone SE' ? ids : ids.slice(0, 1);
      for (const [i, id] of clips.entries()) {
        await page.tap('[data-film="' + i + '"]');
        await playing();
        assert.equal(await player.evaluate(v => v.controls && v.src.split('/').pop()), id + '.mp4');
        assert.equal(await player.evaluate(v => getComputedStyle(v).objectFit), tall(id) ? 'cover' : 'contain');
        await page.setViewportSize(landscape);
        assert.equal(await player.evaluate(v => getComputedStyle(v).objectFit), tall(id) ? 'contain' : 'cover');
        assert.deepEqual(await player.boundingBox(), { x: 0, y: 0, ...landscape });
        await page.setViewportSize(upright);
        assert.ok(videos.has(id + '.mp4'));
        if (i === 0) {
          assert.equal(await page.evaluate(() => AVAudio.nowPlaying()), null);
          await page.keyboard.press('Escape');
        } else if (i === 1) await player.evaluate(v => { v.playbackRate = 8; });
        else await page.tap('.intro-skip');
        await player.waitFor({ state: 'detached' });
        assert.ok(await page.isVisible('.theatre-list'));
      }
      await page.route('**/assets/video/*.mp4', route => route.abort());
      await page.tap('[data-film="0"]');
      await page.getByText('This video could not play. Try again.').waitFor();
      assert.ok(await page.isVisible('.theatre-list'));
      await page.unroute('**/assets/video/*.mp4');
      await page.tap('#theatre-close');
      await page.tap('#done');
      await page.tap('#back');
      // Theatre is on the title too: a film plays, closes back to the list, and the list closes back to the title.
      await page.tap('[data-m=theatre]');
      await page.tap('[data-film="0"]');
      await playing();
      await page.tap('.intro-skip');
      await player.waitFor({ state: 'detached' });
      await page.tap('#theatre-close');
      assert.equal(await page.locator('.theatre-list').count(), 0);
      assert.equal(await page.evaluate(() => document.activeElement.dataset.m), 'theatre');
      await page.setViewportSize(landscape);
      await page.evaluate(() => AVAudio.setMode('off'));
      await page.tap('[data-m=new]');
      await playing();
      assert.equal(await player.evaluate(v => v.muted), true);
      const first = await player.evaluate(v => v.videoWidth > v.videoHeight && v.src.split('/').pop());
      assert.ok(first);
      assert.equal(await player.evaluate(v => getComputedStyle(v).objectFit), 'cover');
      assert.deepEqual(await player.boundingBox(), { x: 0, y: 0, ...landscape });
      await page.screenshot({ animations: 'disabled', path: out + '/' + model + '-landscape.png' });
      await player.dblclick();
      await page.waitForSelector('#create-path');
      const rotation = await page.evaluate(first => {
        const picks = [first];
        while (picks.length < 12) {
          AVIntro.play(() => {});
          picks.push(document.querySelector('.intro-vid').src.split('/').pop());
          document.querySelector('.intro-skip').click();
        }
        return picks;
      }, first);
      const wide = new Set(ids.filter(id => !tall(id)).map(id => id + '.mp4'));
      assert.deepEqual(new Set(rotation.slice(0, 6)), wide);
      assert.deepEqual(new Set(rotation.slice(6)), wide);
      assert.ok(rotation.every((id, i) => id !== rotation[i - 1]));
      // Upright screens shuffle the five vertical cuts the same way.
      await page.setViewportSize(upright);
      const uprightRotation = await page.evaluate(first => {
        const picks = [first];
        while (picks.length < 10) {
          AVIntro.play(() => {});
          picks.push(document.querySelector('.intro-vid').src.split('/').pop());
          document.querySelector('.intro-skip').click();
        }
        return picks;
      }, firstTall);
      const vertical = new Set(ids.filter(tall).map(id => id + '.mp4'));
      assert.equal(vertical.size, 5);
      assert.deepEqual(new Set(uprightRotation.slice(0, 5)), vertical);
      assert.deepEqual(new Set(uprightRotation.slice(5)), vertical);
      assert.ok(uprightRotation.every((id, i) => id !== uprightRotation[i - 1]));
      await page.route('**/assets/video/*.mp4', route => route.abort());
      // Start with a fresh player after the shuffle test and verify a real failed request.
      await page.reload();
      await Promise.all([
        page.waitForEvent('requestfailed', request => request.url().endsWith('.mp4')),
        page.tap('[data-m=new]'),
      ]);
      await page.waitForSelector('#create-path');
      assert.deepEqual(errors, []);
      await page.close();
      console.log(model, 'New Game and Theatre passed');
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
