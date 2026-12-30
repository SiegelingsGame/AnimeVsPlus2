#!/usr/bin/env node
// Serve the game on port 8765. Check New Game, both orientations and lazy Theatre playback.
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const out = 'output/intro';
fs.mkdirSync(out, { recursive: true });

// `python3 -m http.server` ignores Range requests, so Chromium could not seek. Serve the clips
// with ranges, as GitHub Pages does.
function serveRanges(page) {
  return page.route(/assets\/video\/[\w-]+\.mp4/, route => {
    const body = fs.readFileSync(require('node:path').join(__dirname, '..', new URL(route.request().url()).pathname.replace(/^.*(?=assets\/)/, '')));
    const range = /bytes=(\d+)-(\d*)/.exec(route.request().headers().range || 'bytes=0-');
    const from = +range[1], to = range[2] ? +range[2] : body.length - 1;
    return route.fulfill({ status: 206, contentType: 'video/mp4', body: body.subarray(from, to + 1),
      headers: { 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${from}-${to}/${body.length}` } }).catch(() => {});
  });
}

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
  await serveRanges(page);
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
  assert.equal(await player.evaluate(v => getComputedStyle(v).objectFit), 'cover');
  assert.equal(await expand.count(), 0); // only offered with the portrait cut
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
      await serveRanges(page);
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
      // Rotating swaps to the other cut of the same fight and carries on from the same second.
      const showing = (name, from) => page.waitForFunction(([name, from]) => {
        const v = document.querySelector('.intro-vid');
        return v?.src.endsWith('/' + name) && !v.paused && v.readyState > 2 && v.currentTime > from;
      }, [name, from]);
      const firstWide = firstTall.replace('-portrait', '');
      await player.evaluate(v => { v.currentTime = 20; });
      await showing(firstTall, 20);
      await page.setViewportSize(landscape);
      await showing(firstWide, 20);
      assert.ok(await player.evaluate(v => v.currentTime < 30 && v.videoWidth > v.videoHeight && getComputedStyle(v).objectFit === 'cover'));
      await page.screenshot({ animations: 'disabled', path: out + '/' + model + '-rotated.png' });
      await page.setViewportSize(upright);
      await showing(firstTall, 20);
      // A quick there-and-back turn, before the new cut has loaded, keeps the position too.
      await page.setViewportSize(landscape);
      await page.setViewportSize(upright);
      await showing(firstTall, 20);
      assert.equal(await player.count(), 1);
      await page.tap('.intro-skip');
      await page.tap('#settings-path');
      await page.waitForSelector('#open-theatre');
      assert.equal(posters.size, 0);
      assert.equal(videos.size, 2);
      await page.tap('#open-theatre');
      await page.waitForFunction(() => [...document.querySelectorAll('[data-film] img')].filter(img => img.naturalWidth).length === 6);
      assert.equal(await page.locator('[data-film]').count(), 6);
      assert.equal(posters.size, 6);
      assert.equal(videos.size, 2);
      assert.equal(await player.count(), 0);
      await page.screenshot({ animations: 'disabled', path: out + '/' + model + '.png' });
      const clips = await page.evaluate(() => AVIntro.clips);
      assert.equal(new Set(clips.map(c => c.title)).size, 6);
      const tallFiles = clips.filter(c => c.portrait).map(c => c.id + '-portrait.mp4');
      let plays = 0;
      for (const [i, clip] of (model === 'iPhone SE' ? clips : clips.slice(0, 1)).entries()) {
        await page.tap('[data-film="' + i + '"]');
        assert.equal(await page.textContent('#theatre-title'), clip.title);
        assert.equal(await page.isEnabled('[data-format="tall"]'), clip.portrait);
        await page.waitForFunction(() => [...document.querySelectorAll('.theatre-formats img')].every(img => img.naturalWidth));
        if (i === 0 || !clip.portrait) await page.screenshot({ animations: 'disabled', path: out + '/' + model + '-formats-' + clip.id + '.png' });
        for (const format of clip.portrait ? ['wide', 'tall'] : ['wide']) {
          const tall = format === 'tall', name = clip.id + (tall ? '-portrait' : '') + '.mp4';
          await page.tap(`[data-format="${format}"]`);
          await playing();
          assert.equal(await player.evaluate(v => v.controls && v.src.split('/').pop()), name);
          assert.equal(await player.evaluate(v => v.videoHeight > v.videoWidth), tall);
          assert.equal(await player.evaluate(v => getComputedStyle(v).objectFit), tall ? 'cover' : 'contain');
          await page.setViewportSize(landscape);
          assert.equal(await player.evaluate(v => getComputedStyle(v).objectFit), tall ? 'contain' : 'cover');
          // A chosen format stays put when the phone turns.
          assert.equal(await player.evaluate(v => v.src.split('/').pop()), name);
          assert.deepEqual(await player.boundingBox(), { x: 0, y: 0, ...landscape });
          await page.setViewportSize(upright);
          if (plays === 0) {
            assert.equal(await page.evaluate(() => AVAudio.nowPlaying()), null);
            await page.keyboard.press('Escape');
          } else if (plays === 1) await player.evaluate(v => { v.playbackRate = 8; });
          else await page.tap('.intro-skip');
          plays++;
          await player.waitFor({ state: 'detached' });
          assert.ok(await page.isVisible('.theatre-formats'));
        }
        if (i === 0) await page.keyboard.press('Escape');
        else await page.tap('#theatre-back');
        assert.ok(await page.isVisible('.theatre-list'));
      }
      await page.route('**/assets/video/*.mp4', route => route.abort());
      await page.tap('[data-film="0"]');
      await page.tap('[data-format="wide"]');
      await page.getByText('This video could not play. Try again.').waitFor();
      assert.ok(await page.isVisible('.theatre-formats'));
      await page.unroute('**/assets/video/*.mp4');
      await page.tap('#theatre-close');
      await page.tap('#done');
      await page.tap('#back');
      // Theatre is on the title too: a film plays, closes back to the list, and the list closes back to the title.
      await page.tap('[data-m=theatre]');
      await page.tap('[data-film="0"]');
      await page.tap('[data-format="wide"]');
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
      const wide = new Set(clips.map(c => c.id + '.mp4'));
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
      const vertical = new Set(tallFiles);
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
