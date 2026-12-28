#!/usr/bin/env node
/**
 * Verifies that any spinning boombox record always displays the song that is actually playing:
 * - New Game menu with default decks, with saved non-matching decks, and with Character Builder on deck B
 * - Loading a new disc onto the spinning deck without pressing Play (stops spinning until Play)
 * - Jukebox playback, swapping the inactive deck, auto-advance on track end, and Stop
 * - Mobile (iPhone 13, iPhone SE) and desktop (1440x820) viewports
 *
 *   python3 -m http.server 8765 &   node tools/test_boombox_sync_browser.cjs
 */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765/index.html';

const CB = 'assets/music/character_builder.mp3';
const ZG = 'assets/music/zero_gravity.mp3';
const IR = 'assets/music/i_rise_again.mp3';

async function readBoombox(page) {
  return page.evaluate(() => {
    const np = window.AVAudio?.nowPlaying?.() || null;
    const jb = window.AVAudio?.jukeboxSong?.() || null;
    const songByFile = f => (window.AVData?.MUSIC?.songs || []).find(s => s.file === f) || null;
    const decks = {};
    for (const d of ['A', 'B']) {
      const w = document.querySelector(`[data-deck-wrap="${d}"]`);
      decks[d] = w ? {
        spinning: w.classList.contains('spinning'),
        live: w.classList.contains('live'),
        queued: w.classList.contains('queued'),
        code: w.querySelector('.bb-disc span')?.textContent?.trim(),
        title: w.querySelector('.bb-deck-info b')?.textContent?.trim(),
        playText: w.querySelector('[data-play]')?.textContent?.trim(),
      } : null;
    }
    const lcd = document.querySelector('.jb-marquee span')?.textContent?.trim();
    const led = document.querySelector('.jb-led')?.textContent?.trim();
    const scrollOverflow = document.scrollingElement.scrollHeight - innerHeight;
    return { np, jb, playingSong: np ? songByFile(np.file) : null, decks, lcd, led, scrollOverflow };
  });
}

function assertSpinMatchesPlaying(state, label) {
  const spinning = ['A', 'B'].filter(d => state.decks[d]?.spinning);
  assert.ok(spinning.length <= 1, `${label}: at most one deck spins, got ${spinning.join(',')}`);
  if (spinning.length === 1) {
    assert.ok(state.np && state.np.playing && state.playingSong, `${label}: deck ${spinning[0]} spinning while nothing plays`);
    const d = state.decks[spinning[0]];
    assert.equal(d.code, state.playingSong.code, `${label}: spinning deck ${spinning[0]} code "${d.code}" !== playing "${state.playingSong.code}"`);
    assert.equal(d.title, state.playingSong.title, `${label}: spinning deck ${spinning[0]} title "${d.title}" !== playing "${state.playingSong.title}"`);
  }
}

async function openNewGameMenu(browser, { viewport, decks, skipIntro = true }) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(({ decks }) => {
    localStorage.setItem('animevsInstallGuideDismissed.v1', '1');
    if (decks) localStorage.setItem('animevs_boombox_v1', JSON.stringify(decks));
    const OrigAudio = window.Audio;
    window.__audios = [];
    window.Audio = function (...args) {
      const a = new OrigAudio(...args);
      window.__audios.push(a);
      return a;
    };
    window.Audio.prototype = OrigAudio.prototype;
  }, { decks });
  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('[data-m="new"]', { timeout: 60000 });
  if (skipIntro) await page.evaluate(() => { window.AVIntro = null; });
  await page.click('[data-m="new"]');
  if (!skipIntro) {
    await page.waitForSelector('.intro-skip', { timeout: 15000 });
    await page.click('.intro-skip');
  }
  await page.waitForSelector('.fighter-boombox .bb-deck', { timeout: 15000 });
  await page.waitForFunction(() => {
    const np = window.AVAudio?.nowPlaying?.();
    return np && np.playing && np.file === 'assets/music/character_builder.mp3';
  }, null, { timeout: 10000 });
  await page.waitForTimeout(100);
  return { ctx, page, errors };
}

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--autoplay-policy=no-user-gesture-required', '--disable-webgl', '--disable-gpu'],
  });
  try {
    // 1. Default decks on iPhone 13: Character Builder spins on Deck A
    {
      const { ctx, page, errors } = await openNewGameMenu(browser, { viewport: { width: 390, height: 844 } });
      const s = await readBoombox(page);
      assertSpinMatchesPlaying(s, 'default iPhone 13');
      assert.equal(s.decks.A.spinning, true);
      assert.equal(s.decks.A.title, 'Character Builder');
      assert.equal(s.decks.B.spinning, false);
      assert.ok(s.scrollOverflow <= 1, `iPhone 13 scroll overflow: ${s.scrollOverflow}`);
      assert.deepEqual(errors, []);
      await ctx.close();
      console.log('ok    default decks spin Character Builder on Deck A (iPhone 13)');
    }

    // 2. Saved different songs on both decks (the reported bug!) on iPhone SE and Desktop
    for (const [label, viewport] of [['iPhone SE', { width: 375, height: 667 }], ['desktop 1440×820', { width: 1440, height: 820 }]]) {
      const { ctx, page, errors } = await openNewGameMenu(browser, {
        viewport,
        decks: { A: ZG, B: IR },
      });
      const s = await readBoombox(page);
      assertSpinMatchesPlaying(s, `saved decks (${label})`);
      assert.equal(s.decks.A.spinning, true, `${label}: Deck A should spin Character Builder`);
      assert.equal(s.decks.A.code, 'A2');
      assert.equal(s.decks.A.title, 'Character Builder');
      assert.equal(s.decks.B.spinning, false);
      assert.equal(s.decks.B.title, 'I Rise Again');
      assert.ok(s.scrollOverflow <= 1, `${label} scroll overflow: ${s.scrollOverflow}`);
      assert.deepEqual(errors, []);
      await ctx.close();
      console.log(`ok    saved non-matching decks sync spinning Deck A to Character Builder (${label})`);
    }

    // 3. Saved Character Builder on Deck B: Deck B spins, Deck A stays untouched
    {
      const { ctx, page, errors } = await openNewGameMenu(browser, {
        viewport: { width: 390, height: 844 },
        decks: { A: ZG, B: CB },
      });
      const s = await readBoombox(page);
      assertSpinMatchesPlaying(s, 'Character Builder on Deck B');
      assert.equal(s.decks.A.spinning, false);
      assert.equal(s.decks.A.title, 'Zero Gravity');
      assert.equal(s.decks.B.spinning, true);
      assert.equal(s.decks.B.title, 'Character Builder');
      assert.deepEqual(errors, []);
      await ctx.close();
      console.log('ok    Character Builder already on Deck B spins Deck B without overwriting Deck A');
    }

    // 4. Interactive flows: swap disc without Play, Play, swap live disc without Play, swap inactive deck + auto-advance, Stop
    {
      const { ctx, page, errors } = await openNewGameMenu(browser, {
        viewport: { width: 390, height: 844 },
        decks: { A: ZG, B: IR },
      });

      // 4a. Swap Deck A from Character Builder -> Zero Gravity without pressing Play
      await page.click('[data-deck="A"]');
      await page.waitForSelector('.boombox[data-view="pick"] .jb-song', { timeout: 5000 });
      await page.waitForTimeout(420); // wait for openPick transition busy=false
      await page.locator('.jb-song', { hasText: 'Zero Gravity' }).click();
      await page.waitForTimeout(650); // wait for backToBox animation
      const afterAreaSwap = await readBoombox(page);
      assertSpinMatchesPlaying(afterAreaSwap, 'after swapping Deck A while area music plays');
      assert.equal(afterAreaSwap.np.file, CB, 'Character Builder keeps playing until Play');
      assert.equal(afterAreaSwap.decks.A.title, 'Zero Gravity');
      assert.equal(afterAreaSwap.decks.A.spinning, false, 'Deck A must not spin Zero Gravity while Character Builder plays');
      assert.equal(afterAreaSwap.decks.A.queued, true, 'Deck A Play button should pulse queued');
      assert.equal(afterAreaSwap.decks.B.spinning, false);

      // 4b. Press Play on Deck A -> Zero Gravity plays and Deck A spins showing Zero Gravity
      await page.click('[data-play="A"]');
      await page.waitForFunction(() => {
        const np = window.AVAudio?.nowPlaying?.();
        return np && np.playing && np.file === 'assets/music/zero_gravity.mp3';
      }, null, { timeout: 5000 });
      await page.waitForTimeout(100);
      const afterPlayA = await readBoombox(page);
      assertSpinMatchesPlaying(afterPlayA, 'after playing Deck A');
      assert.equal(afterPlayA.decks.A.spinning, true);
      assert.equal(afterPlayA.decks.A.title, 'Zero Gravity');
      assert.equal(afterPlayA.decks.A.playText, 'ON AIR');

      // 4c. Swap live Deck A from Zero Gravity -> Character Builder without pressing Play
      await page.click('[data-deck="A"]');
      await page.waitForSelector('.boombox[data-view="pick"] .jb-song', { timeout: 5000 });
      await page.waitForTimeout(420);
      await page.locator('.jb-song', { hasText: 'Character Builder' }).click();
      await page.waitForTimeout(650);
      const afterLiveSwap = await readBoombox(page);
      assertSpinMatchesPlaying(afterLiveSwap, 'after swapping live Deck A without Play');
      assert.equal(afterLiveSwap.np.file, ZG, 'Zero Gravity keeps playing until Play');
      assert.equal(afterLiveSwap.decks.A.title, 'Character Builder');
      assert.equal(afterLiveSwap.decks.A.spinning, false, 'Live Deck A must not spin Character Builder while Zero Gravity plays');
      assert.equal(afterLiveSwap.decks.A.queued, true);

      // 4d. Press Play on Deck A -> Character Builder plays, then swap Deck B to Zero Gravity
      await page.click('[data-play="A"]');
      await page.waitForFunction(() => {
        const np = window.AVAudio?.nowPlaying?.();
        return np && np.playing && np.file === 'assets/music/character_builder.mp3';
      }, null, { timeout: 5000 });
      await page.waitForTimeout(100);
      await page.click('[data-deck="B"]');
      await page.waitForSelector('.boombox[data-view="pick"] .jb-song', { timeout: 5000 });
      await page.waitForTimeout(420);
      await page.locator('.jb-song', { hasText: 'Zero Gravity' }).click();
      await page.waitForTimeout(650);
      const afterOtherSwap = await readBoombox(page);
      assertSpinMatchesPlaying(afterOtherSwap, 'after swapping inactive Deck B');
      assert.equal(afterOtherSwap.decks.A.spinning, true);
      assert.equal(afterOtherSwap.decks.A.title, 'Character Builder');
      assert.equal(afterOtherSwap.decks.B.title, 'Zero Gravity');

      // 4d2. End of Deck A auto-advances to Deck B's newly loaded Zero Gravity
      await page.evaluate(() => {
        const el = window.__audios[window.__audios.length - 1];
        if (el) el.dispatchEvent(new Event('ended'));
      });
      await page.waitForFunction(() => {
        const np = window.AVAudio?.nowPlaying?.();
        return np && np.playing && np.file === 'assets/music/zero_gravity.mp3';
      }, null, { timeout: 5000 });
      await page.waitForTimeout(100);
      const afterAutoAdvance = await readBoombox(page);
      assertSpinMatchesPlaying(afterAutoAdvance, 'after auto-advancing from Deck A to newly swapped Deck B');
      assert.equal(afterAutoAdvance.decks.A.spinning, false);
      assert.equal(afterAutoAdvance.decks.B.spinning, true);
      assert.equal(afterAutoAdvance.decks.B.title, 'Zero Gravity');
      assert.equal(afterAutoAdvance.decks.B.playText, 'ON AIR');

      // 4e. Press Stop -> neither deck spins
      await page.click('#jb-stop');
      await page.waitForTimeout(750);
      const afterStop = await readBoombox(page);
      assertSpinMatchesPlaying(afterStop, 'after Stop');
      assert.equal(afterStop.decks.A.spinning, false);
      assert.equal(afterStop.decks.B.spinning, false);
      assert.deepEqual(errors, []);
      await ctx.close();
      console.log('ok    disc swaps, Play, inactive-deck swap, and Stop keep spinning record synced');
    }

    // 5. Real New Game -> Intro video -> Skip flow with saved non-matching decks
    {
      const { ctx, page, errors } = await openNewGameMenu(browser, {
        viewport: { width: 390, height: 844 },
        decks: { A: ZG, B: IR },
        skipIntro: false,
      });
      const s = await readBoombox(page);
      assertSpinMatchesPlaying(s, 'real intro skip with saved decks');
      assert.equal(s.decks.A.spinning, true);
      assert.equal(s.decks.A.code, 'A2');
      assert.equal(s.decks.A.title, 'Character Builder');
      assert.equal(s.decks.B.spinning, false);
      assert.deepEqual(errors, []);
      await ctx.close();
      console.log('ok    real New Game -> Skip intro syncs spinning Deck A to Character Builder');
    }

    console.log('Boombox spinning-record sync checks passed.');
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
