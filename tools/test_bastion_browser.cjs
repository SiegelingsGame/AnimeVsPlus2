#!/usr/bin/env node
// Serve the repo with python3 -m http.server 8765 first. The Bastion in play: the arch, Xia, both keepers and their shops, the chair, the way home.
// SHOTS=<dir> keeps pictures. WIDTH=390|1280 runs one size.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765', SHOTS = process.env.SHOTS;
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  try { await Promise.all([[390, 844], [1280, 800]].filter(([w]) => !process.env.WIDTH || w === +process.env.WIDTH).map(async ([width, height]) => {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 600, isMobile: width < 600, deviceScaleFactor: process.env.SEND && width === 390 ? 2 : 1 }), errors = [];
    page.setDefaultTimeout(60000); page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    const hook = `window.baTest = { start(keys, cutscenes = 'all', o = {}) { S = newState(o.hero ? E.heroFromRecruit(o.hero, { level: 6, gear: { ...STARTER_GEAR } }) : E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true, level: 6 })); if (o.hero) S.recruited.push(o.hero); S.gold = 5000; S.settings.cutscenes = cutscenes; Object.assign(S.ws.keys, keys); unlockChick(S); if (o.pets) S.gear.pets.push(...o.pets); if (o.progress != null) S.progress[D.REGIONS[0].id] = o.progress; S.world = o.world || { map: 'town:0', x: 15, y: 26, dir: 'down' }; save(); enterWorld(true); },
      go(n, world) { S.progress[D.REGIONS[0].id] = n; S.world = world; save(); enterWorld(true); }, state: () => S, party: () => partyChars().map(c => c.name), goal: () => J.followed(S, VIEW.state())?.name }`;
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

    // ---- act one (owner, 2027-01-01): nobody joins before Boggrin. Bobo at the boat hut after fight 2, the note after fight 3, Yohan at fight 4,
    // then Boggrin fights beside the hero for the walk home and Bobo is a summon. Fights are not played here: the region's count is set.
    const SEND = process.env.SEND, send = async n => { if (SEND && width === 390) { const p2 = page; await p2.screenshot({ path: path.join(SEND, n + '.png') }); } };
    // reads whatever is said until nothing more comes; stops at a choice, or at a speaker named in `until` (returns that dialog unread)
    const drain = async (until = null) => { for (let idle = 0, i = 0; idle < 3 && i < 80; i++) { await page.waitForTimeout(700); const d = await says(); if (!d) { idle++; continue; } idle = 0; if (d.choices?.length || d.name === until) return d; await read(); } return null; };
    const who = () => page.evaluate(() => ({ party: baTest.party(), roster: baTest.state().roster.map(c => c.name), pets: baTest.state().gear.pets.slice(), walkers: __AVX.party.length, keys: Object.keys(baTest.state().ws.keys).filter(k => k.startsWith('bastion:')).sort() }));
    const road = await page.evaluate(() => ({ hut: AVBastion.HUT, stages: AVWorld.overworld().pois[0].stages, names: AVData.REGIONS[0].stages.map(s => s.name) }));
    const door = { x: road.hut.door.x, y: road.hut.door.y + 1 };
    await page.evaluate(([k, w]) => baTest.start(k, 'off', { progress: 2, world: w }), [done, { map: 'world', x: door.x + 1, y: door.y + 2, dir: 'up' }]); await page.waitForFunction(() => window.__AVX); await settle(); await drain();
    let now = await who(); assert.deepEqual(now.party, ['Nara'], 'two fights won and nobody has joined'); assert.deepEqual(now.roster, ['Nara']); assert.equal(now.walkers, 1);
    assert.equal(await page.evaluate(() => baTest.goal()), 'The boat hut'); const bobo = await page.evaluate(() => { const n = __AVX.npcs.find(n => n.name === 'Bobo'); return n && [n.x, n.y, n.key]; });
    assert.deepEqual(bobo.slice(0, 2), [door.x, door.y], 'Bobo stands at the boat hut'); assert(await page.evaluate(id => __AVX.map.buildings.some(b => b.uid === id), road.hut.uid), 'and the hut is there');
    await page.waitForFunction(() => __AVX.npcs.find(n => n.name === 'Bobo').key.startsWith('cu_bastion_')); await page.waitForTimeout(1500); await shot('bobo_hut'); await send('bobo_hut');
    await at(door.x, door.y, [1, 0]); await speech(); assert.equal((await says()).name, 'Bobo'); await drain();
    now = await who(); assert(now.keys.includes('bastion:bobo')); assert.deepEqual(now.party, ['Nara'], 'he walks, he does not fight'); assert.equal(now.walkers, 2, 'Bobo follows'); assert(!await page.evaluate(() => __AVX.npcs.some(n => n.name === 'Bobo')));
    assert.equal(await page.evaluate(() => baTest.goal()), road.names[2], 'and the way is the third fight');
    const spot = i => ({ map: 'world', x: road.stages[i][0], y: road.stages[i][1] + 2, dir: 'down' });
    await page.evaluate(w => baTest.go(3, w), spot(2)); await settle(); await speech(); assert.match((await says()).lines[0], /note/, 'after the third fight a note is found'); await drain();
    now = await who(); assert(now.keys.includes('bastion:note')); assert.equal(await page.evaluate(() => baTest.goal()), road.names[3], 'it points at the fourth fight');
    await page.evaluate(w => baTest.go(3, w), { ...spot(3), x: road.stages[3][0] + 1 }); await settle(); await drain();
    const yohan = await page.evaluate(() => { const n = __AVX.npcs.find(n => n.name === 'Yohan'); return n && [n.x, n.y]; }); assert(yohan && Math.hypot(yohan[0] - road.stages[3][0], yohan[1] - road.stages[3][1]) < 4, 'Yohan is at the fourth fight');
    await page.waitForFunction(() => __AVX.npcs.find(n => n.name === 'Yohan').key.startsWith('cu_bastion_')); await page.waitForTimeout(1500); await shot('yohan_fight4'); await send('yohan_fight4');
    await at(yohan[0], yohan[1], [0, 1]); await speech(); assert.equal((await says()).name, 'Yohan'); await drain(); assert.equal((await who()).walkers, 2, 'he has not joined the walk yet');
    await page.evaluate(w => baTest.go(4, w), spot(3)); await settle(); await speech(); assert.equal((await says()).name, 'Yohan'); await drain();
    now = await who(); assert(now.keys.includes('bastion:yohan')); assert.deepEqual(now.party, ['Nara'], 'still nobody fights beside the hero'); assert.equal(now.walkers, 3, 'Bobo and Yohan both follow'); assert.deepEqual(now.pets, ['Chick']);
    const cage = await page.evaluate(() => AVBastion.CAGE);
    await page.evaluate(w => baTest.go(5, w), { map: 'world', x: cage.x, y: cage.y + 2, dir: 'up' }); await settle(); await speech(); assert.equal((await says()).name, 'Boggrin'); await drain();
    now = await who(); assert.deepEqual(now.party, ['Nara', 'Boggrin'], 'Gorran is beaten: Boggrin is the first to fight beside the hero'); assert.deepEqual(now.pets, ['Chick', 'Bobo'], 'and Bobo is the second summon');
    assert.equal(now.walkers, 3, 'Nara, Boggrin and Yohan walk; Bobo is called now'); assert.equal(await page.evaluate(() => baTest.goal()), 'Take Boggrin home');
    assert.equal(await page.evaluate(() => { const c = baTest.state().roster.find(c => c.name === 'Boggrin'); return c.temp === 'boggrin' && c.moves.length >= 3 && !baTest.state().recruited.includes('boggrin'); }), true, 'a fighter for the walk only');
    await shot('boggrin_party'); await send('boggrin_party'); /* the toast still says what changed */
    // the walk home: with cutscenes off the arch opens in words, and he takes the hero in to Domminus, where Vex is
    await page.evaluate(w => baTest.go(5, w), { map: 'town:0', x: 15, y: 26, dir: 'down' }); await settle(); await speech(); assert.equal((await says()).name, 'Boggrin');
    const hall = async () => page.evaluate(() => Object.fromEntries(__AVX.npcs.filter(n => n.name).map(n => [n.name, [n.x, n.y, n.key]])));
    for (let i = 0; i < 20; i++) { const d = await drain('Domminus'); if (d) break; await page.waitForTimeout(3000); } // the door, the walk in, and up to her table; a loaded machine takes longer than six tries (same check after, only more patience)
    assert.equal(await page.evaluate(() => __AVX.map.id), 'bastion:hall'); assert.equal((await says()).name, 'Domminus', 'Domminus is still the keeper he takes the hero to');
    now = await who(); assert.deepEqual(now.party, ['Nara', 'Boggrin'], 'he is still in the party at her table'); assert((await hall()).Vex && !(await hall()).Yohan, 'Vex is in the hall; Yohan walked in with the hero');
    const vexSays = await drain('Vex'); assert.equal(vexSays?.name, 'Vex'); await page.waitForTimeout(900); await shot('vex_meeting'); await send('vex_bastion');
    assert.match(vexSays.lines.join(' '), /Lucius, a Prince of Hell/); await drain();
    now = await who(); assert.deepEqual(now.party, ['Nara'], 'home: Boggrin has left the party'); assert.deepEqual(now.roster, ['Nara']); assert(now.keys.includes('bastion:in')); assert.deepEqual(now.pets, ['Chick', 'Bobo']);
    assert((await hall()).Boggrin && (await hall()).Yohan && (await hall()).Domminus, 'Boggrin, Yohan and Domminus are in the hall');
    { const [chair, by] = await page.evaluate(() => [AVBastion.CHAIR, AVBastion.byChair]);
      await page.evaluate(([x, y]) => { const p = __AVX.p; __AVX.path = []; p.mv = null; p.x = p.px = x; p.y = p.py = y; }, [by.x + 1, by.y + 1]); await speech(); assert.equal((await says()).name, 'Xia'); await drain();
      await at(chair.x, chair.y, [1, 0]); await speech(); await pick('I’ll find them'); await speech(); assert.equal((await says()).name, 'Boggrin');
      const ask = await drain(); assert.deepEqual(ask.choices, ['Yohan comes. Bobo stays my summon', 'Bobo comes. Yohan stays'], 'the decision: who leaves with the hero');
      await page.evaluate(() => { const d = __AVX.dialog; for (let i = 0; i < d.lines.length; i++) { d.shown = 1e4; if (d.i < d.lines.length - 1) __AVX.advanceDialog(); } d.shown = 1e4; }); await page.waitForSelector('button:has-text("Bobo comes. Yohan stays")'); await page.waitForTimeout(600); await shot('leave_choice'); await send('leave_choice'); await pick('Yohan comes. Bobo stays my summon'); await drain();
      now = await who(); assert.deepEqual(now.party, ['Nara', 'Vex', 'Yohan'], 'option A: Vex and Yohan fight beside the hero'); assert.deepEqual(now.pets, ['Chick', 'Bobo'], 'and Bobo stays a summon');
      assert.equal(await page.evaluate(() => baTest.state().ws.keys['bastion:company']), 'yohan'); assert(!(await hall()).Vex && !(await hall()).Yohan, 'they have left the hall');
      assert.deepEqual(await page.evaluate(() => baTest.state().roster.slice(1).map(c => [c.recruitId, c.cls, c.testTrait, c.moves.find(m => m.slot === 'basic').element])), [['rg_vex', 'MAGE', 'Crescendo', 'DARK'], ['yohan', 'MONSTROSITY', 'Phases', 'BLEED']]);
      await page.waitForTimeout(5200); await shot('leave_party_a'); await send('leave_party_a');
      await at(chair.x, chair.y, [1, 0]); await speech(); assert.equal((await says()).choices, undefined, 'the decision is made once'); await drain(); }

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
    assert.deepEqual(Object.keys(people).sort(), ['Boggrin', 'Domminus', 'Vex', 'Xia', 'Yohan'], 'a save from before the cage finds Vex and Yohan in the hall');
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
    // the other answer: Bobo walks as a fighter, so Yohan stays and Bobo is no longer a summon. This save never had him as one.
    await page.waitForFunction(() => __AVX.dialog?.choices?.length === 2); await pick('Bobo comes. Yohan stays'); await drain();
    { const now = await who(); assert.deepEqual(now.party, ['Nara', 'Vex', 'Bobo'], 'option B: Vex and Bobo'); assert.deepEqual(now.pets, ['Chick'], 'Bobo is not a summon'); assert.equal(await page.evaluate(() => baTest.state().ws.keys['bastion:company']), 'bobo');
      const left = await page.evaluate(() => __AVX.npcs.filter(n => n.name).map(n => n.name).sort()); assert.deepEqual(left, ['Boggrin', 'Domminus', 'Xia', 'Yohan'], 'Yohan stays in the hall');
      await at(...people.Yohan.slice(0, 2), [1, 0]); await speech(); assert.match((await says()).lines[0], /keep the door/); await read();
      await page.waitForTimeout(5200); await shot('leave_party_b'); await send('leave_party_b'); }
    assert(await page.evaluate(() => baTest.state().ws.keys['bastion:promised'] && baTest.state().items.potion === 3)); assert.notEqual(await page.evaluate(() => baTest.goal()), 'The empty chair');
    await at(...await page.evaluate(() => [AVBastion.RIFT.x, AVBastion.RIFT.y])); await page.waitForSelector('#portal-universe'); assert(await page.locator('#portal-universe option').count() >= 27, 'every universe is still there'); await page.click('#close-portal');
    await at(17, 27, [0, -1]); await page.waitForFunction(() => __AVX.map.id === 'town:0'); await settle(); if (await says()) await read();
    await at(arch.x, arch.y, [0, -1]); await page.waitForFunction(() => __AVX.map.id === 'bastion:hall'); await settle(); assert.equal(await says(), null, 'nothing repeats');
    await page.reload(); await page.click('[data-m="cont"]'); await page.click('#create-path'); await page.waitForFunction(() => window.__AVX?.map.id === 'bastion:hall'); // a save made there opens there
    assert.deepEqual(errors, []); await page.close(); console.log('ok   ', width, 'act one (Bobo, the note, Yohan, Boggrin fights, Vex), both answers to who comes, arch, Xia, both shops, the chair, home and back');
  })); } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
