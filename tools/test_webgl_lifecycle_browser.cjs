#!/usr/bin/env node
/**
 * Guards mobile WebGL/canvas memory stability on iPhone 13 and iPhone SE:
 * - Hidden 2D world canvas stays 1x1 while 3D is active (no ~12 MB unused backing store).
 * - In a cave, Options -> How to Play halts the 3D render loop and "Let's go!" resumes it.
 * - Completing an open-world battle frees Battle3D before the summary and any level-up preview,
 *   keeps live WebGL contexts bounded, and leaves World3D geometry/texture counts flat across battles.
 * - WebGL context loss on World3D calls preventDefault() and rebuilds on restore.
 *
 * Serve the repo on port 8765, then run: node tools/test_webgl_lifecycle_browser.cjs
 */
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';
const PHONES = [
  ['iPhone 13', { width: 390, height: 844 }, 3],
  ['iPhone SE', { width: 375, height: 667 }, 2],
];

async function checkPhone(browser, [label, viewport, deviceScaleFactor]) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.stack || e.message));
  await page.addInitScript(() => {
    localStorage.setItem('animevsInstallGuideDismissed.v1', '1');
    window.__glStats = { created: 0, lost: 0 };
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      const c = orig.call(this, type, ...args);
      if (c && (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl')) {
        window.__glStats.created++;
        this.addEventListener('webglcontextlost', () => { window.__glStats.lost++; });
      }
      return c;
    };
  });

  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    const hero = AVEngine.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true, level: 1 });
    hero.xp = AVEngine.xpToNext(1) - 1;
    const outside = AVWorld.overworld().pois[0].outside;
    const save = {
      v: 23, heroId: hero.id, roster: [hero], party: [hero.id],
      gold: 500, essence: 0, wins: 0, losses: 0, lastInn: 0,
      progress: { outskirts: 0, ember: 0, frost: 0, storm: 0, abyss: 0, rift: 0 },
      world: { map: 'world', x: outside.x, y: outside.y, dir: 'down' },
      ws: { keys: { 'beat:arrive:0': 1, 'beat:unbound:origin': 1 }, gone: {}, mined: {}, searched: {}, gems: 0, tools: {}, visited: ['town:0'], mapSeen: {} },
      items: {}, gear: {}, moveArms: [], discovered: [], affinityLog: {}, quests: {},
      settings: { speed: 8, auto: true, dialogueBeeps: true, dialogueCamera: true, cutscenes: 'off', graphics: 'sharp', viewMode: 'centered' },
    };
    localStorage.setItem('animevs_adventure_save_v1', JSON.stringify(save));
  });
  await page.reload({ waitUntil: 'networkidle' });
  await page.locator('[data-m="cont"]').tap();
  await page.waitForSelector('.xset', { timeout: 20000 });
  await page.waitForTimeout(300);

  // 1. Hidden 2D canvas stays 1x1 in 3D mode.
  const worldCanvas = await page.evaluate(() => {
    const c = document.querySelector('.xcanvas');
    return { w: c.width, h: c.height, live: window.__glStats.created - window.__glStats.lost };
  });
  assert.equal(worldCanvas.w, 1, `${label}: hidden 2D canvas width should be 1 in 3D`);
  assert.equal(worldCanvas.h, 1, `${label}: hidden 2D canvas height should be 1 in 3D`);
  assert.equal(worldCanvas.live, 1, `${label}: only 1 WebGL context in overworld`);

  // 2. Two open-world battles (the second hits Lv 2 and opens mountLevelChoice) + full summary -> Continue.
  const afterBattle = [];
  for (let b = 1; b <= 2; b++) {
    await page.evaluate(() => window.__AVX.encounter());
    await page.waitForSelector('.battle', { timeout: 15000 });
    await page.waitForSelector('.battle-results', { timeout: 45000 });

    const duringResults = await page.evaluate(() => ({
      arenaW: document.getElementById('arena')?.width ?? -1,
      arenaH: document.getElementById('arena')?.height ?? -1,
      hasOv: !!document.querySelector('.arena-ov'),
      live: window.__glStats.created - window.__glStats.lost,
    }));
    assert.equal(duringResults.arenaW, 0, `${label} battle ${b}: Battle3D canvas freed during results`);
    assert.equal(duringResults.arenaH, 0, `${label} battle ${b}: Battle3D canvas height freed during results`);
    assert.equal(duringResults.hasOv, false, `${label} battle ${b}: Battle3D overlay removed during results`);
    assert.equal(duringResults.live, 1, `${label} battle ${b}: only parked world context live during results`);

    while (await page.locator('#result-next, #confirm-path').first().isVisible()) {
      if (await page.locator('#confirm-path').isVisible()) {
        const live = await page.evaluate(() => window.__glStats.created - window.__glStats.lost);
        assert.ok(live <= 2, `${label} battle ${b}: at most 2 WebGL contexts during level choice (got ${live})`);
      }
      await page.locator('#result-next, #confirm-path').first().tap();
      await page.waitForTimeout(250);
    }
    await page.locator('#x').tap();
    await page.waitForSelector('.xset', { timeout: 15000 });
    await page.waitForTimeout(300);

    afterBattle.push(await page.evaluate(() => ({
      live: window.__glStats.created - window.__glStats.lost,
      geos: window.__AVX.v3.renderer.info.memory.geometries,
      texs: window.__AVX.v3.renderer.info.memory.textures,
      cw: document.querySelector('.xcanvas').width,
    })));
  }
  assert.equal(afterBattle[0].live, 1, `${label}: 1 WebGL context after battle 1`);
  assert.equal(afterBattle[1].live, 1, `${label}: 1 WebGL context after battle 2`);
  assert.equal(afterBattle[1].cw, 1, `${label}: hidden 2D canvas stays 1x1 after battle`);
  assert.equal(afterBattle[1].geos, afterBattle[0].geos, `${label}: World3D geometries do not leak across battles`);
  assert.equal(afterBattle[1].texs, afterBattle[0].texs, `${label}: World3D textures do not leak across battles`);

  // 3. Cave -> Options -> How to Play -> Let's go! halts and resumes cleanly.
  await page.evaluate(() => {
    const m = AVWorld.getMap('cave:large_tunnel');
    window.__AVX.load('cave:large_tunnel', m.spawn.x, m.spawn.y, 'up', false);
  });
  await page.waitForTimeout(300);
  await page.locator('.xset').tap();
  await page.waitForSelector('.xsettings:not([hidden])');
  await page.locator('.xs-help').tap();
  await page.waitForSelector('#start-go');
  assert.equal(await page.evaluate(() => !!window.__AVX._still), true, `${label}: cave 3D loop halts behind How to Play`);
  await page.locator('#start-go').tap();
  await page.waitForTimeout(250);
  const afterGuide = await page.evaluate(() => ({
    modal: !!document.getElementById('modal-root').firstChild,
    still: !!window.__AVX._still,
    paused: !!window.__AVX.paused,
    map: window.__AVX.map.id,
  }));
  assert.deepEqual(afterGuide, { modal: false, still: false, paused: false, map: 'cave:large_tunnel' }, `${label}: cave resumes cleanly after Let's go!`);

  // 4. WebGL context loss is prevented so the browser can restore it, and restore rebuilds the cave scene.
  const ctxRecovery = await page.evaluate(() => {
    const c = window.__AVX.v3.canvas;
    const lost = new Event('webglcontextlost', { cancelable: true });
    c.dispatchEvent(lost);
    const prevScene = window.__AVX.v3.scene;
    c.dispatchEvent(new Event('webglcontextrestored'));
    return { prevented: lost.defaultPrevented, rebuilt: window.__AVX.v3.scene && window.__AVX.v3.scene !== prevScene };
  });
  assert.equal(ctxRecovery.prevented, true, `${label}: webglcontextlost calls preventDefault()`);
  assert.equal(ctxRecovery.rebuilt, true, `${label}: webglcontextrestored rebuilds scene`);

  assert.equal(errors.length, 0, `${label}: zero page errors (${errors.join('; ')})`);
  await ctx.close();
  console.log(`ok    ${label}: WebGL lifecycle, battle summary cleanup, cave How to Play halt/resume, context recovery`);
}

(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
  });
  try {
    for (const phone of PHONES) await checkPhone(browser, phone);
    console.log('WebGL lifecycle and mobile crash guard checks passed.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
