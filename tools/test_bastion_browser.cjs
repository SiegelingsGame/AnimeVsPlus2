#!/usr/bin/env node
// Serve the repo with python3 -m http.server 8765 first. The Bastion in play: the arch, Xia, both keepers and their shops, the chair, the way home.
// SHOTS=<dir> keeps pictures. WIDTH=390|1280 runs one size.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765', SHOTS = process.env.SHOTS;
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  try { await Promise.all([[390, 844], [1280, 800]].filter(([w]) => !process.env.WIDTH || w === +process.env.WIDTH).map(async ([width, height]) => {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 600, isMobile: width < 600 }), errors = [];
    page.setDefaultTimeout(60000); page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    const hook = `window.baTest = { start(keys, cutscenes = 'all') { S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true, level: 6 })); S.gold = 5000; S.settings.cutscenes = cutscenes; if (!keys['beat:rift']) S.roster[0].level = 5; Object.assign(S.ws.keys, keys); S.world = { map: 'town:0', x: 15, y: 26, dir: 'down' }; save(); enterWorld(true); }, state: () => S, goal: () => J.followed(S, VIEW.state())?.name }`;
    await page.route('**/js/game.js*', r => { const src = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8'), body = src.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `${hook}; titleScreen();\n})();`); assert.notEqual(body, src); return r.fulfill({ contentType: 'text/javascript', body }); });
    await page.goto(URL, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.AVBastion && document.querySelector('[data-m="new"]'));
    const shot = n => SHOTS ? page.screenshot({ path: path.join(SHOTS, `bastion_${width}_${n}.png`) }) : null;
    const says = () => page.evaluate(() => { const d = window.__AVX?.dialog; return d && { name: d.name, lines: d.lines, choices: d.choices?.map(c => c.label) }; });
    const speech = () => page.waitForFunction(() => window.__AVX?.dialog);
    const read = () => page.evaluate(() => { const d = __AVX.dialog; for (let i = 0; i < 40 && __AVX.dialog === d; i++) { __AVX.dialog.shown = 1e4; __AVX.advanceDialog(); } });
    const pick = async label => { await page.evaluate(() => { const d = __AVX.dialog; for (let i = 0; i < d.lines.length; i++) { d.shown = 1e4; if (d.i < d.lines.length - 1) __AVX.advanceDialog(); } d.shown = 1e4; }); await page.getByRole('button', { name: label }).click(); };
    const at = async (x, y, from = [0, 1]) => { await page.evaluate(([x, y, [dx, dy]]) => { const p = __AVX.p; __AVX.path = []; p.mv = null; p.x = p.px = x + dx; p.y = p.py = y + dy; p.dir = dy > 0 ? 'up' : dy < 0 ? 'down' : dx > 0 ? 'left' : 'right'; __AVX.interact({ x, y }); }, [x, y, from]); };
    const settle = () => page.waitForTimeout(1500), done = { 'beat:arrive:0': 1, 'beat:unbound:origin': 1 };
    const arch = await page.evaluate(() => AVBastion.ARCH);

    await page.evaluate(k => baTest.start(k), done); await page.waitForFunction(() => window.__AVX); await settle(); if (await says()) await read();
    await shot('before');
    const rifts = () => page.evaluate(() => __AVX.v3.modelRifts.length), stroll = (x, y) => page.evaluate(([x, y]) => __AVX.walkTo(x, y), [x, y]);
    await at(arch.x - 1, arch.y, [0, -1]); await speech(); assert.match((await says()).lines[0], /leaves town/, 'at first it is only an arch'); await read(); assert.equal(await rifts(), 0);
    await stroll(arch.x, arch.y); await page.waitForFunction(y => __AVX.p.y === y && !__AVX.p.mv, arch.y); assert(await page.evaluate(([x, y]) => __AVX.blocked(x, y + 1), [arch.x, arch.y]), 'the town ends there'); assert.equal(await page.evaluate(() => __AVX.map.id), 'town:0', 'and standing in it does nothing');
    await page.evaluate(k => baTest.start(k), { ...done, 'beat:rift': 1 }); await settle(); if (await says()) await read(); await shot('arch');
    assert.equal(await rifts(), 1, 'the portal stands in the arch'); await stroll(arch.x + 1, arch.y);
    await page.waitForFunction(() => __AVX.map.id === 'bastion:hall'); await speech(); await page.waitForTimeout(2500); await shot('xia');
    assert.equal((await says()).name, 'Xia'); await read(); await page.waitForTimeout(600); await shot('hall');
    assert.equal(await page.evaluate(() => baTest.goal()), 'The empty chair');
    const people = await page.evaluate(() => Object.fromEntries(__AVX.npcs.filter(n => n.name).map(n => [n.name, [n.x, n.y, n.key]])));
    assert(Object.values(people).every(p => p[2].startsWith('cu_bastion_')), 'everybody is dressed: ' + JSON.stringify(people));
    const models = await page.evaluate(() => { let solid = 0; __AVX.v3.scene.traverse(o => { if (o.isMesh && o.userData.shared) solid++; }); const want = [...__AVX.map.objs, ...__AVX.map.buildings]; return { solid, flat: want.filter(o => !o.model).map(o => o.key), missing: want.filter(o => o.model && o.model !== 'none' && !AVBastionModels.names.includes(o.model)).map(o => o.model) }; });
    assert(models.solid > 100, 'the furniture is solid'); assert.deepEqual(models.missing, []); assert.deepEqual(models.flat.filter(k => k !== 'none'), [], 'nothing in the hall is a flat picture');
    await at(...people.Xia.slice(0, 2), [1, 0]); await speech(); assert.equal((await says()).name, 'Xia'); await read();

    for (const [who, side, rows] of [['Boggrin', [1, 0], 10], ['Domminus', [-1, 0], 6]]) {
      await at(...people[who].slice(0, 2), side); await speech(); assert.equal((await says()).name, who); await page.waitForTimeout(900); await shot(who.toLowerCase()); await read();
      await page.waitForSelector('#regional-leave'); assert.equal(await page.locator('.modal [data-buy]').count(), rows, who + ' has goods out'); await page.waitForTimeout(400); await shot(who.toLowerCase() + '_shop');
      const before = await page.evaluate(() => { const s = baTest.state(); return [s.gold, s.gear.arms.length + s.moveArms.length]; });
      await page.locator('.modal [data-buy]').first().click(); const now = await page.evaluate(() => { const s = baTest.state(); return [s.gold, s.gear.arms.length + s.moveArms.length]; });
      assert(now[0] < before[0] && now[1] === before[1] + 1, who + ' sells'); await page.locator('#regional-leave').click();
    }
    const [chair, rift] = await page.evaluate(() => [AVBastion.CHAIR, AVBastion.worlds[2]]);
    await at(rift.x, rift.y); await speech(); assert.match((await says()).lines[0], /Mace and York/); await page.waitForTimeout(900); await shot('rift'); await read();
    await page.waitForFunction(() => /Super City/i.test(document.body.innerText)); /* its name hangs over it */ await shot('rift_name');
    await at(chair.x, chair.y, [1, 0]); await speech(); await page.waitForTimeout(700); await shot('chair'); await pick('I’ll find them');
    await speech(); assert.equal((await says()).name, 'Boggrin'); await read(); await speech(); assert.equal((await says()).name, 'Domminus'); await read();
    assert(await page.evaluate(() => baTest.state().ws.keys['bastion:promised'] && baTest.state().items.potion === 3)); assert.notEqual(await page.evaluate(() => baTest.goal()), 'The empty chair');
    await at(...await page.evaluate(() => [AVBastion.RIFT.x, AVBastion.RIFT.y])); await page.waitForSelector('#portal-universe'); assert(await page.locator('#portal-universe option').count() >= 27, 'every universe is still there'); await page.click('#close-portal');
    await at(17, 27, [0, -1]); await page.waitForFunction(() => __AVX.map.id === 'town:0'); await settle(); if (await says()) await read();
    await at(arch.x, arch.y, [0, -1]); await page.waitForFunction(() => __AVX.map.id === 'bastion:hall'); await settle(); assert.equal(await says(), null, 'nothing repeats');
    await page.reload(); await page.click('[data-m="cont"]'); await page.click('#create-path'); await page.waitForFunction(() => window.__AVX?.map.id === 'bastion:hall'); // a save made there opens there
    assert.deepEqual(errors, []); await page.close(); console.log('ok   ', width, 'arch, Xia, both shops, the chair, home and back');
  })); } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
