// Run against the local game on port 8765. Only the full film clock is accelerated.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader'] });
  try {
    for (const mode of ['skip', 'finish', 'mute']) {
      const p = await browser.newPage({ viewport:{ width:390, height:844 }, isMobile:true, hasTouch:true });
      p.setDefaultTimeout(90000);
      const errors = [];
      p.on('pageerror', e => errors.push(e.message));
      await p.addInitScript(() => {
        localStorage.setItem('animevsInstallGuideDismissed.v1', '1');
        window.songs = [];
        const players = new Set();
        const play = HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play = function (...args) {
          if (this.src.includes('/assets/music/')) {
            players.add(this);
            songs.push([this.src.split('/').pop(), [...players].some(el => el !== this && !el.paused)]);
          }
          return play.apply(this, args);
        };
      });
      await p.goto(process.env.GAME_URL || 'http://127.0.0.1:8765', { waitUntil:'domcontentloaded' });
      await p.waitForSelector('.lp-adventure');
      await p.click('.lp-adventure');
      await p.locator(".intro-skip").click({ timeout: 4000 }).catch(() => {});
      await p.click('#create-path');
      await p.click('#look-class');
      for (let i=0; i<6 && !await p.locator('#go').count(); i++) await p.click('#step-next');
      if (mode === 'mute') await p.click('#studio-sound');
      await p.evaluate(mode => {
        if (mode === 'skip') AVAudio.jukebox('assets/music/neon_lights.mp3');
        const original = AVPrologueCinematic.play;
        AVPrologueCinematic.play = (opts, done) => {
          window.atFilm = { pick:AVAudio.jukeboxSong(), town:!!window.__AVX?.arriving };
          return original({ ...opts, speed:mode === 'finish' ? 12 : 1 }, done);
        };
      }, mode);
      if (mode === 'skip') await p.waitForFunction(() => AVAudio.nowPlaying()?.file.endsWith('neon_lights.mp3') && AVAudio.nowPlaying().playing);
      await p.evaluate(() => { songs.length = 0; });
      await p.click('#go');
      await p.waitForSelector('.cine > .xskip');
      assert.deepEqual(await p.evaluate(() => atFilm), { pick:null, town:false });
      if (mode !== 'mute') {
        await p.waitForFunction(() => AVAudio.nowPlaying()?.file.endsWith('the_last_stand.mp3') && AVAudio.nowPlaying().time > 0);
        assert.equal(await p.evaluate(() => !!window.__AVX?.arriving), false);
      } else assert.equal(await p.evaluate(() => AVAudio.nowPlaying()), null);
      if (mode !== 'finish') await p.click('.cine > .xskip');
      await p.waitForFunction(() => window.__AVX?.map.id === 'town:0');
      if (mode !== 'mute') await p.waitForFunction(() => AVAudio.nowPlaying()?.playing && !AVAudio.nowPlaying().file.endsWith('the_last_stand.mp3'));
      await p.waitForTimeout(800);
      const log = await p.evaluate(() => songs);
      console.log(mode, log);
      assert(!log.some(([,overlap]) => overlap));
      if (mode === 'mute') {
        assert.equal(await p.evaluate(() => AVAudio.mode), 'off');
        assert.deepEqual(log, []);
      } else {
        assert.deepEqual(log.map(([file]) => file), ['the_last_stand.mp3', await p.evaluate(() => AVAudio.nowPlaying().file.split('/').pop())]);
        assert.match(log[1][0], /^(warped_alehouse_reverie|victorys_crooked_toast)\.mp3$/);
      }
      if (mode === 'finish') {
        assert(await p.evaluate(() => AVFilm.run.now.t >= AVPrologue.SCENE.end), 'film reached its end');
        await p.reload({ waitUntil:'domcontentloaded' });
        await p.click('[data-m="cont"]');
        await p.click('#create-path');
        await p.waitForFunction(() => window.__AVX?.map.id === 'town:0');
        assert.equal(await p.locator('.cine').count(), 0);
        assert(!await p.evaluate(() => songs.some(([file]) => file === 'the_last_stand.mp3')));
      }
      assert.deepEqual(errors, []);
      await p.close();
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
