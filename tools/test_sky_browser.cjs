/* The sky over the towns and the open world, and the land south of Willowmere (js/sky.js, js/outskirts.js).
 * Needs `python3 -m http.server 8765`. SHOTS=<folder> saves a picture of each. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), assert = require('assert'), SHOTS = process.env.SHOTS;
(async () => {
  const src = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
  const body = src.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, () => `window.skyTest = w => { S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true, level: 5 })); S.settings.cutscenes = 'off'; S.settings.viewMode = 'first'; Object.assign(S.ws.keys, { 'beat:arrive:0': 1, 'beat:arrive:1': 1, 'beat:rift': 1, 'bastion:in': 1, 'bastion:met': 1 }); S.world = w; save(); enterWorld(true); };\ntitleScreen();\n})();`); assert.notEqual(body, src);
  const browser = await chromium.launch();
  try { await Promise.all([['town:0', 15, 26, 'down', 1], ['town:1', 15, 20, 'up', 1], ['world', 257, 319, 'down', 1], ['bastion:hall', 17, 23, 'up', 0], ['int:0:inn', 7, 9, 'up', 0]].map(async ([map, x, y, dir, sky]) => {
    const page = await browser.newPage({ viewport: { width: 420, height: 300 } }), errors = []; page.setDefaultTimeout(90000); page.on('pageerror', e => errors.push(e.message)); page.on('console', m => m.type() === 'error' && /shader|WebGL/i.test(m.text()) && errors.push(m.text()));
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1')); await page.route('**/js/game.js*', r => r.fulfill({ contentType: 'text/javascript', body }));
    await page.goto('http://127.0.0.1:8765', { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.skyTest); await page.evaluate(w => skyTest(w), { map, x, y, dir }); await page.waitForFunction(() => window.__AVX?.v3?.scene && __AVX.v3.camPos); await page.waitForTimeout(2500);
    const got = await page.evaluate(() => { const v = __AVX.v3, d = v.scene.getObjectByName('sky'), bg = v.scene.background; if (d) d.onBeforeRender(v.renderer, v.scene, v.camera); return { sky: !!d, follows: d && d.material.uniforms.base.value.equals(bg), sails: v.sails?.rotation.z, grazers: v.grazers?.length }; });
    assert.equal(got.sky, !!sky, map + (sky ? ' has a sky' : ' has none')); if (sky) assert(got.follows, 'the sky takes its colour from the scene, so films can darken it');
    if (map === 'town:0') { assert(got.sails > 0 && got.grazers > 5, 'the mill turns and animals graze'); await page.evaluate(() => { __AVX.walkTo(15, 28); }); await page.waitForTimeout(2500); assert(await page.evaluate(() => __AVX.blocked(15, 29) && __AVX.blocked(16, 29)), 'nobody walks out there'); }
    else assert(!got.grazers, 'the farmland is Willowmere’s');
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `sky_${map.replace(/\W/g, '_')}.png`) }); assert.deepEqual(errors, []); await page.close(); console.log('ok    ' + map);
  })); } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
