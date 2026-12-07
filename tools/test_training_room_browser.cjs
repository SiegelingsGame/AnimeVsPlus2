#!/usr/bin/env node
// Serve the repo with python3 -m http.server 8765 first.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';

(async () => {
  const browser = await chromium.launch({
    headless: true, executablePath: process.env.CHROMIUM_PATH,
    args: ['--enable-webgl', '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  const errors = [];
  async function open(device, reducedMotion = 'no-preference') {
    const page = await browser.newPage({ ...devices[device], reducedMotion });
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await page.route('**/js/game.js*', route => {
      const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'game.js'), 'utf8');
      const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  window.trainingFixture = (key) => {
        E.seed(1);
        S = newState(E.createCharacter({ name: 'Preview', cls: 'FIGHTER', element: 'FIRE', isHero: true, universe: 'Naruto' }));
        S.roster[0].sprite = key;
        UI.partyView = 'list';
        hub('party');
      };
      window.trainingDraws = [];
      const mount = window.AVTrainingRoom.mount;
      window.AVTrainingRoom.mount = (box, opts) => mount(box, { ...opts, draw(ctx, key, x, y, scale, opt) {
        trainingDraws.push({ key, name: opt.clip, progress: opt.progress, time: opt.time });
        opts.draw(ctx, key, x, y, scale, opt);
      }});
      })();`);
      assert.notEqual(body, source, 'Training Room fixture installed');
      return route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.trainingFixture);
    return page;
  }
  try {
    const phone = await open('iPhone 13');
    const expected = await phone.evaluate(() => {
      const key = 'lpc:SUB_duelist_main';
      trainingFixture(key);
      return Object.keys(AVLpc.sheet(AVLpc.resolve(key)).clips);
    });
    await phone.locator('[data-open-char]').first().tap();
    const canvas = phone.locator('.train-room canvas.tr-canvas');
    await canvas.waitFor();
    await phone.waitForFunction(names => {
      const changes = trainingDraws.map(x => x.name).filter((n, i, a) => i === 0 || n !== a[i - 1]);
      return changes.length > names.length && names.every(n => changes.includes(n)) && changes.at(-1) === names[0];
    }, expected, { timeout: 20000 });
    const lpc = await phone.evaluate(() => trainingDraws);
    assert.deepEqual(lpc.map(x => x.name).filter((n, i, a) => i === 0 || n !== a[i - 1]).slice(0, expected.length), expected);
    for (const clip of ['attack', 'cast', 'ko']) {
      const frames = lpc.filter(x => x.name === clip);
      assert.ok(frames[0].progress < 0.4 && frames.some(x => x.progress >= 0.9), clip + ' advanced from start to end');
    }
    if (process.env.TRAINING_SCREENSHOT) await phone.screenshot({ path: process.env.TRAINING_SCREENSHOT });
    await phone.getByRole('button', { name: 'Back to the party list' }).tap();
    await canvas.waitFor({ state: 'detached' });
    const stoppedAt = await phone.evaluate(() => trainingDraws.length);
    await phone.waitForTimeout(250);
    assert.equal(await phone.evaluate(() => trainingDraws.length), stoppedAt, 'Leaving the menu stops drawing');

    const atlas = await phone.evaluate(() => {
      for (const [key, id] of Object.entries(AVSprites.pokemonAnimationFor)) {
        const clips = AVSprites.pokemonAnimations[id];
        if (clips?.attack && AVRender.has(key) && !AVLpc.resolve(key)) {
          trainingDraws.length = 0;
          trainingFixture(key);
          return Object.values(clips.attack).flatMap(c => c.frames);
        }
      }
      return [];
    });
    assert.ok(atlas.length, 'An animated atlas fighter is available');
    await phone.locator('[data-open-char]').first().tap();
    await canvas.waitFor();
    await phone.waitForFunction(frames => new Set(trainingDraws.filter(x => frames.includes(x.key)).map(x => x.key)).size > 1, atlas, { timeout: 20000 });
    await phone.close();

    const reduced = await open('iPhone 13', 'reduce');
    await reduced.evaluate(() => trainingFixture('lpc:SUB_duelist_main'));
    await reduced.locator('[data-open-char]').first().tap();
    await reduced.locator('.train-room canvas').waitFor();
    await reduced.waitForFunction(() => trainingDraws.length > 20);
    assert.ok(await reduced.evaluate(() => trainingDraws.every(x => x.name === 'idle' && x.time === 0)));
    await reduced.close();

    const small = await open('iPhone SE');
    await small.evaluate(() => trainingFixture('lpc:SUB_duelist_main'));
    await small.locator('[data-open-char]').first().tap();
    await small.locator('.train-room').waitFor({ state: 'detached' });
    assert.equal(await small.evaluate(() => trainingDraws.length), 0, 'Small-screen fallback does not start a preview');
    await small.close();

    assert.deepEqual(errors, []);
    console.log('Training Room browser check passed: LPC cycle and atlas frames, exit cleanup, reduced motion, and iPhone SE fallback.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
