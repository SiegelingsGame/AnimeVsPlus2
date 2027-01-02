#!/usr/bin/env node
// Serve the repo with python3 -m http.server 8765 first. How big Siegelings are drawn, in a battle and in the world, at phone and desktop size:
// the body (not its picture) is as tall as AVSiegelings.heightVsSquire says, feet on the ground. SHOTS=<dir> keeps pictures.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765', SHOTS = process.env.SHOTS;
const FIGHTS = { evolutions: [['draco', 'dracoil', 'sgp_bob'], ['breezee', 'gagglestand', 'hurricrane']], mixed: [['draco', 'sgp_bob', 'dracoil'], ['pylord', 'solgator', 'sundile']], legendaries: [['pylord', 'gymstone', 'glaciemperor'], ['aerovane', 'draco', 'sgp_bob']] };
const ROW = ['sg_draco', 'sg_dracoil', 'sg_sundile', 'sg_raydile', 'sg_solgator', 'sg_breezee', 'sg_hurricrane', 'sgp_bob', 'sg_pylord', 'sg_glaciemperor', 'sg_aerovane'];
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  try { await Promise.all([[390, 844], [1280, 800]].map(async ([width, height]) => {
    const page = await browser.newPage({ viewport: { width, height } }), errors = [];
    page.setDefaultTimeout(60000); page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    const hook = `window.szTest = { start(map, x, y) { S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true, level: 6 })); S.settings.cutscenes = 'off'; Object.assign(S.ws.keys, { 'beat:arrive:0': 1, 'beat:unbound:origin': 1, 'beat:rift': 1, 'bastion:in': 1, 'bastion:met': 1, 'bastion:promised': 1, ['five:intro:' + map]: 1 }); S.world = { map, x, y, dir: 'down' }; save(); enterWorld(true); } }`;
    await page.route('**/js/game.js*', r => { const src = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8'), body = src.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `${hook}; titleScreen();\n})();`); assert.notEqual(body, src); return r.fulfill({ contentType: 'text/javascript', body }); });
    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.querySelector('[data-m="new"]') && AVCustom.species('sg_aerovane') && AVCustom.species('sg_mors') && AVCustom.species('sgp_bob'));
    const shot = n => SHOTS ? page.screenshot({ path: path.join(SHOTS, `size_${width}_${n}.png`) }) : null;
    /** Body height over the height of an ordinary picture's body, from the scale a renderer really used. */
    const check = (drawn, where) => { for (const d of drawn.filter(d => d.want)) {
      assert(Math.abs(d.body / d.want - 1) < 0.02, `${where}: ${d.key} is drawn ${d.body.toFixed(3)} tall, the rule says ${d.want.toFixed(3)}`);
      assert(Math.abs(d.gap) < 0.02, `${where}: ${d.key} stands on the ground (${d.gap.toFixed(3)})`); } };

    for (const [name, [left, right]] of Object.entries(FIGHTS)) {
      const drawn = await page.evaluate(async ([left, right]) => {
        document.getElementById('sz')?.remove(); window.szScene?.destroy?.();
        const box = document.createElement('div'); box.id = 'sz'; box.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#000'; const canvas = document.createElement('canvas'); box.append(canvas); document.body.append(box);
        const E = AVEngine, mk = side => id => { const ch = E.charFromCard(AVVS.cards.find(c => c.id === id) || AVVS.cards.find(c => c.id === 'draco'), { level: 5 }), u = E.makeUnit(ch, side); u.art = id.startsWith('sgp_') ? id : 'sg_' + id; return u; };
        const B = E.newBattle(left.map(mk('party')), right.map(mk('enemy'))); B.anims.length = B.events.length = 0;
        const scene = window.szScene = new AVRender.Battle3D(canvas, B, { biome: 'outskirts', spriteFor: u => u.art, renderHeight: 720 });
        await new Promise(r => setTimeout(r, 2500));
        return [...scene.units.values()].map(x => { const id = x.key.slice(3), f = AVSiegelingData.sprites[id], Z = AVData.SIEGELING.size; return { key: x.key, body: f ? x.spr.scale.y * f.tall / Z.stand / Z.squire / 1.75 : 0, want: f && AVSiegelings.heightVsSquire(id), gap: f ? x.spr.center.y - f.foot : 0 }; });
      }, [left, right]);
      check(drawn, 'battle'); await shot(name);
    }
    await page.evaluate(() => { document.getElementById('sz').remove(); window.szScene?.destroy?.(); });

    await page.evaluate(() => { const s = AVWorld.getMap('five:anchors').spawn; szTest.start('five:anchors', s.x, s.y); });
    await page.waitForFunction(() => window.__AVX?.map.id === 'five:anchors' && !__AVX.arriving); await page.waitForTimeout(1500);
    const drawn = await page.evaluate(async ROW => {
      const X = __AVX, p = X.p; X.npcs.length = 0; // a clear line-up on the road
      ROW.forEach((key, i) => { const x = p.x - 3 + i % 6 * 1.3, y = p.y - 1 - (i / 6 | 0) * 2; X.npcs.push({ id: 'sz' + i, name: '', sprite: key, key, x, y, px: x, py: y, dir: 'right', lines: [''], wander: 0 }); });
      await new Promise(r => setTimeout(r, 2500));
      const R3 = [X.r3, X.w3, X.world3d, ...Object.values(X)].find(v => v && v.actors instanceof Map), Z = AVData.SIEGELING.size;
      return [...R3.actors.values()].filter(a => /^sgp?_/.test(a.key)).map(a => { const id = a.key.slice(3), f = AVSiegelingData.sprites[id]; return { key: a.key, body: f ? a.mesh.scale.y * f.tall / Z.stand / Z.squire / 1.25 : 0, want: f && AVSiegelings.heightVsSquire(id), gap: f ? a.feetDrop / a.mesh.scale.y - f.foot : 0 }; });
    }, ROW);
    assert(drawn.length >= ROW.length, 'the line-up is drawn: ' + drawn.length); check(drawn, 'world'); await shot('world');
    assert.deepEqual(errors, []); await page.close(); console.log(`ok    ${width}: Siegelings stand at their size in battle and in the world`);
  })); } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
