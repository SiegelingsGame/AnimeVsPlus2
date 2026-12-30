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
      const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  window.trainingFixture = (key, mode) => {
        E.seed(1);
        S = newState(E.createCharacter({ name: 'Preview', cls: 'FIGHTER', element: 'FIRE', isHero: true, universe: 'Naruto' }));
        const hero = S.roster[0];
        hero.sprite = key;
        hero.equipped = {};
        if (mode) {
          hero.level = mode === 'locked' ? 1 : 5;
          hero.cls = 'MAGE';
          hero.moves = [
            { id: 'fire', slot: 'basic', element: 'FIRE', name: 'Training Fire', ap: 100, learnedAt: 1 },
            { id: 'ice', slot: 'special', element: 'ICE', name: 'Training Ice', ap: 120, learnedAt: 3 },
            { id: 'light', slot: 'ultimate', element: 'LIGHT', name: 'Training Light', ap: 140, learnedAt: 5 },
            { id: 'stam', slot: 'enhancer', type: 'STAM', name: 'Training Mana', ap: 35, learnedAt: 2 },
            { id: 'dark', slot: 'basic', element: 'DARK', name: 'Unequipped Dark', ap: 100, learnedAt: 1 },
          ];
          hero.equipped = { basic: mode === 'swap' ? 'dark' : 'fire', special: 'ice', ultimate: 'light', enhancer: 'stam' };
          if (mode === 'arm') {
            // A worn Basic Move Arm takes over the Basic slot, as in battle.
            const arm = moveArm(E.moveFromArm(E.findArm('Ama No Murakumo'), hero.level));
            S.moveArms.push(arm);
            gearOf(hero).arm = arm.id;
          }
        }
        UI.partyView = 'list';
        hub('party');
      };
      window.trainingArm = () => {
        const row = document.querySelector('.movelist .mv.arm-move');
        const hero = S.roster[0], unit = E.makeUnit(hero, 'party', { gear: { ...gearOf(hero), arm: ownedArm(gearOf(hero).arm) } });
        return { text: row?.textContent || '', rows: document.querySelectorAll('.movelist .arm-move').length,
          battle: unit.moves.basic.name, ap: unit.moves.basic.ap };
      };
      window.trainingDraws = [];
      window.trainingEffects = {};
      const Renderer = THREE.WebGLRenderer;
      THREE.WebGLRenderer = class extends Renderer {
        constructor(...args) {
          super(...args);
          const render = this.render;
          this.render = (scene, camera) => {
            const slot = document.querySelector('.tr-tag')?.dataset.move;
            if (slot && this.domElement.classList.contains('tr-canvas')) {
              const entry = trainingEffects[slot] ||= { frames: {}, label: document.querySelector('.tr-tag').textContent };
              scene.traverse(o => {
                const map = o.material?.map;
                const filename = map?.image?.src?.split('/').pop();
                if (o.visible && o.isSprite && filename?.startsWith('pf-')) {
                  const frames = entry.frames[filename] ||= [];
                  const frame = map.offset.toArray().join(',');
                  if (!frames.includes(frame)) frames.push(frame);
                }
              });
            }
            render.call(this, scene, camera);
          };
        }
      };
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
      // the empty-handed gun row only shows with a drawn pistol (a GUN move), never in the clip cycle
      return Object.keys(AVLpc.sheet(AVLpc.resolve(key)).clips).filter(name => name !== 'gun');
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
    await phone.getByRole('button', { name: 'Back to the party list' }).tap();
    await phone.evaluate(() => { trainingDraws.length = 0; trainingFixture('lpc:SUB_duelist_main', 'equipped'); });
    await phone.locator('[data-open-char]').first().tap();
    await canvas.waitFor();
    const effects = { basic: 'pf-fire-hit.png', special: 'pf-ice-hit.png', ultimate: 'pf-light-ult.png', enhancer: 'pf-mana-restore.png' };
    await phone.waitForFunction(expected => Object.entries(expected).every(([slot, file]) => trainingEffects[slot]?.frames[file]?.length > 1), effects, { timeout: 25000 });
    assert.deepEqual(await phone.evaluate(() => Object.values(trainingEffects).map(x => x.label)),
      ['Basic · Training Fire', 'Special · Training Ice', 'Ultimate · Training Light', 'Enhancer · Training Mana']);
    await phone.waitForFunction(() => document.querySelector('.tr-tag').textContent === 'Training room');
    await phone.getByRole('button', { name: 'Back to the party list' }).tap();
    await phone.evaluate(() => { window.trainingEffects = {}; trainingFixture('lpc:SUB_duelist_main', 'swap'); });
    await phone.locator('[data-open-char]').first().tap();
    await phone.waitForFunction(() => trainingEffects.basic?.frames['pf-dark-hit.png']?.length > 1);
    assert.equal(await phone.locator('.tr-tag').textContent(), 'Basic · Unequipped Dark');
    if (process.env.EQUIPPED_SCREENSHOT) await phone.screenshot({ path: process.env.EQUIPPED_SCREENSHOT });
    await phone.getByRole('button', { name: 'Back to the party list' }).tap();
    await phone.evaluate(() => { window.trainingEffects = {}; trainingFixture('lpc:SUB_duelist_main', 'arm'); });
    await phone.locator('[data-open-char]').first().tap();
    // The card shows the worn arm in the Basic row (tagged ARM) with the same AP the battle unit gets.
    const armRow = await phone.evaluate(() => trainingArm());
    assert.equal(armRow.rows, 1, 'Only the arm slot is marked');
    assert.match(armRow.text, /Ama No Murakumo.*Arm/);
    assert.equal(armRow.battle, 'Ama No Murakumo', 'Battle uses the worn arm for Basic');
    assert.ok(armRow.text.includes(`AP ${armRow.ap}`), 'Card AP matches battle AP');
    await phone.waitForFunction(() => trainingEffects.basic?.frames['pf-light-hit.png']?.length > 1 && trainingEffects.basic?.frames['pf-light-cast.png']?.length > 1, null, { timeout: 25000 });
    assert.equal(await phone.evaluate(() => trainingEffects.basic.label), '🦾 Basic Arm · Ama No Murakumo');
    if (process.env.ARM_SCREENSHOT) { await phone.waitForFunction(() => document.querySelector('.tr-tag').dataset.move === 'basic'); await phone.screenshot({ path: process.env.ARM_SCREENSHOT }); }
    await phone.getByRole('button', { name: 'Back to the party list' }).tap();
    await phone.evaluate(() => { window.trainingEffects = {}; trainingFixture('lpc:SUB_duelist_main', 'locked'); });
    await phone.locator('[data-open-char]').first().tap();
    await phone.waitForFunction(() => trainingEffects.basic && !document.querySelector('.tr-tag').dataset.move);
    assert.deepEqual(await phone.evaluate(() => Object.keys(trainingEffects)), ['basic'], 'Locked slots never join the preview');
    await phone.close();

    const reduced = await open('iPhone 13', 'reduce');
    await reduced.evaluate(() => trainingFixture('lpc:SUB_duelist_main', 'equipped'));
    await reduced.locator('[data-open-char]').first().tap();
    await reduced.locator('.train-room canvas').waitFor();
    await reduced.waitForFunction(() => trainingDraws.length > 20);
    assert.ok(await reduced.evaluate(() => trainingDraws.every(x => x.name === 'idle' && x.time === 0)));
    assert.equal(await reduced.locator('.tr-tag').textContent(), 'Training room');
    assert.deepEqual(await reduced.evaluate(() => trainingEffects), {});
    await reduced.close();

    const small = await open('iPhone SE');
    await small.evaluate(() => trainingFixture('lpc:SUB_duelist_main'));
    await small.locator('[data-open-char]').first().tap();
    await small.locator('.train-room').waitFor({ state: 'detached' });
    assert.equal(await small.evaluate(() => trainingDraws.length), 0, 'Small-screen fallback does not start a preview');
    await small.close();

    assert.deepEqual(errors, []);
    console.log('Training Room browser check passed: equipped attacks and enhancer FX, worn Move Arm, swaps, locked slots, generic cycle, reduced motion, and iPhone SE fallback.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
