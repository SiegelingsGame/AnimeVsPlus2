#!/usr/bin/env node
// Serve the repo with python3 -m http.server 8765 first.
// A new game opens with the prologue: it plays once, can be skipped, and ends with the hero walking into Willowmere under the player's control.
// SHOTS=<dir> keeps pictures. ONLY=film|start|other runs one part (they can run side by side).
const assert = require('node:assert/strict'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765', SHOTS = process.env.SHOTS, ONLY = process.env.ONLY;

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const open = async (width, height, extra = {}) => {
    const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true, ...extra }), errors = [];
    page.setDefaultTimeout(60000); page.on('pageerror', e => errors.push(e.message)); page.errors = errors;
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await page.goto(URL, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.AVPrologueCinematic && document.querySelector('[data-m="new"]'));
    page.shot = name => SHOTS ? page.screenshot({ path: path.join(SHOTS, `prologue_${width}_${name}.png`) }) : null;
    page.save = () => page.evaluate(() => JSON.parse(localStorage.getItem('animevs_adventure_save_v1')));
    return page;
  };
  /** New game from the title to the last button, as a player does it. */
  const create = async (page, last = '#go') => {
    await page.evaluate(() => { window.AVIntro = null; }); await page.click('[data-m="new"]');
    await page.click('#create-path'); await page.click('#look-class');
    for (let i = 0; i < 6 && !await page.locator('#go').count(); i++) await page.click('#step-next');
    await page.click(last);
  };
  const playing = page => page.waitForFunction(() => window.AVFilm.run.now?.t > 0);
  const control = page => page.waitForFunction(() => window.__AVX && !__AVX.arriving && !document.querySelector('.cine'));
  try {
    if (!ONLY || ONLY === 'film') for (const [w, h] of [[390, 844], [844, 390]].filter(([w]) => !process.env.WIDTH || w === +process.env.WIDTH)) { // each part of the story, on a phone both ways up
      const page = await open(w, h);
      for (const [from, list] of [[4300, [4500]], [14000, [14500]], [19300, [19800]], [22700, [23100]], [27800, [28300]], [34000, [34500]], [37600, [38000]], [40500, [40800]], [43000, [43400]], [48400, [48800]], [52600, [53000]], [58600, [59000]]]) {
        await page.evaluate(async start => {
          const app = document.querySelector('#app'); app.replaceChildren(); window.AVFilm.run.now = null; window.testFilm?.close();
          const kin = AVPrologue.family(null), [sister, child] = await Promise.all([AVLpcCustom.register('t_sister', kin.sister), AVLpcCustom.register('t_child', kin.child)]);
          window.testFilm = AVPrologueCinematic.play({ sister, child, graphics: () => 'low', start }, ({ cover }) => cover.remove());
        }, from);
        for (const t of list) {
          await page.waitForFunction(t => AVFilm.run.now?.t >= t, t, { polling: 30 }); await page.shot(`film_${String(t).padStart(5, '0')}`);
          const s = await page.evaluate(() => ({ ...AVFilm.run.now, cap: document.querySelector('.cine-cap').textContent })), want = AVwords(t);
          assert.equal(s.view, 'centered', `${t}: drawn in 3D`); if (want) assert(s.cap.includes(want), `${t}: ${s.cap}`);
          const box = await page.evaluate(() => { const a = document.querySelector('.cine-cap').getBoundingClientRect(), b = document.querySelector('.cine > .xskip').getBoundingClientRect(); return [a.left >= 0, a.right <= innerWidth, a.bottom <= b.bottom, b.bottom <= innerHeight]; });
          assert(box.every(Boolean), `${w}: words and Skip are on screen at ${t}`);
        }
      }
      assert.deepEqual(page.errors, []); await page.close(); console.log(`ok    film ${w}x${h}: every part draws, with its words`);
    }
    if (!ONLY || ONLY === 'start') {
      const page = await open(390, 844); await create(page); await playing(page);
      let s = await page.save(); assert.equal(s.ws.keys['beat:unbound:origin'], 1, 'saved as seen before it plays');
      await page.locator('.cine > .xskip').click();                                   // skip the story: the arrival still plays
      await page.waitForFunction(() => window.__AVX?.arriving); assert.equal((await page.evaluate(() => __AVX.map.id)), 'town:0');
      await page.waitForFunction(() => document.querySelector('.cine-cap')?.textContent === 'Years later'); await page.waitForTimeout(500); await page.shot('later');
      await page.waitForFunction(() => __AVX.shot && document.querySelector('.cine-black.off')); await page.waitForTimeout(1200); await page.shot('arrive');
      await page.waitForFunction(() => document.querySelector('.cine-cap')?.textContent === 'Willowmere'); await page.waitForTimeout(500); await page.shot('willowmere');
      assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.xhud-top')).visibility), 'hidden', 'no HUD while they walk in');
      await control(page); assert.deepEqual(await page.evaluate(() => [__AVX.p.x, __AVX.p.y, __AVX.p.dir, !!__AVX.shot]), [15, 20, 'up', false], 'at the start of the road, with the game’s own camera');
      await page.waitForFunction(() => __AVX.dialog); assert.match(await page.locator('.xname').innerText(), /Guard Holt/i); await page.shot('holt');
      s = await page.save(); assert.deepEqual([s.world.map, s.world.y], ['town:0', 20]);
      await page.reload(); await page.waitForFunction(() => document.querySelector('[data-m="cont"]')); await page.click('[data-m="cont"]'); await page.click('#create-path'); await page.waitForFunction(() => window.__AVX); await page.waitForTimeout(800);
      assert.equal(await page.locator('.cine').count(), 0, 'Continue never plays it again');
      assert.deepEqual(page.errors, []); await page.close(); console.log('ok    new game: prologue, then the hero walks into Willowmere, and Continue goes straight in');
    }
    if (!ONLY || ONLY === 'other') {
      let page = await open(375, 667); await create(page); await playing(page); await page.keyboard.press('Escape'); await page.waitForFunction(() => window.__AVX?.arriving);
      await page.keyboard.press('ArrowLeft'); await page.keyboard.press('Escape'); await control(page);
      assert.deepEqual(await page.evaluate(() => [__AVX.p.x, __AVX.p.y]), [15, 20], 'Escape skips the walk too, and other keys do nothing'); assert.deepEqual(page.errors, []); await page.close(); console.log('ok    both halves can be skipped from the keyboard');
      page = await open(390, 844); await page.evaluate(() => { window.AVIntro = null; AVPrologueCinematic.play = (o, done) => { window.asked = o; const cover = document.createElement('div'); document.body.append(cover); cover.className = 'cine'; cover.innerHTML = '<div class="cine-world"></div><p class="cine-cap"></p><i class="cine-black"></i><button class="xskip"></button>'; setTimeout(() => done({ cover, leave: () => cover.remove() })); return { close() {} }; }; });
      await create(page, '#tutorial'); await page.waitForFunction(() => document.querySelector('.battle, #battle, .bt-actions, .battle-hud, [data-move]')); assert.equal(await page.evaluate(() => !!window.asked), false, 'the practice fight comes first');
      assert.deepEqual(page.errors, []); await page.close(); console.log('ok    with the tutorial, the fight comes before the story');
      page = await open(390, 844, { reducedMotion: 'reduce' }); await create(page); await playing(page); await page.locator('.cine > .xskip').click(); await page.waitForFunction(() => window.__AVX?.arriving); await control(page); assert.deepEqual(page.errors, []); await page.close(); console.log('ok    reduced motion');
    }
    console.log('Prologue passed.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });

/** What should be on screen at `t`, from the scene table itself. */
function AVwords(t) { require('../js/prologue.js'); return globalThis.AVPrologue.SCENE.captions.find(c => t >= c[0] && t < c[1])?.[3]; }
