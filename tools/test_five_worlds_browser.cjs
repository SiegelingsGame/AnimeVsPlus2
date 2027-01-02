#!/usr/bin/env node
// Serve the repo with python3 -m http.server 8765 first. The five worlds in play: through each arch, a look at all three views, Super City's metro and lift,
// a bed, a cave, the map, and home again. SHOTS=<dir> keeps pictures. WIDTH=390|1280 runs one size.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765', SHOTS = process.env.SHOTS;
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  try { await Promise.all([[390, 844], [1280, 800]].filter(([w]) => !process.env.WIDTH || w === +process.env.WIDTH).map(async ([width, height]) => {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 600, isMobile: width < 600 }), errors = [];
    page.setDefaultTimeout(60000); page.on('pageerror', e => errors.push(e.message)); page.on('console', m => m.type() === 'error' && !/Failed to load/.test(m.text()) && errors.push(m.text()));
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    const hook = `window.fwTest = { trail() { return J.goals(S, VIEW.state()).find(g => g.name.startsWith('Trail of'))?.step; }, start(keys, at, view) { S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true, level: 6 })); S.settings.cutscenes = 'off'; if (view) { AVData.WORLD_HUD.flatView = true; S.settings.viewMode = view; } Object.assign(S.ws.keys, keys); S.world = at; save(); enterWorld(true); }, state: () => S, goal: () => J.followed(S, VIEW.state())?.name, step: () => J.followed(S, VIEW.state())?.step, hp: v => { const c = partyChars()[0]; if (v) c.hp = v; return c.hp; }, battle: () => BT && !BT.B.over ? { title: BT.enc.title, boss: BT.enc.enemies[0].isBoss, foes: BT.enc.enemies.map(e => [e.name, e.sprite, e.level]) } : null, win() { BT.B.winner = 'party'; BT.B.over = true; endBattle(); } }`;
    await page.route('**/js/game.js*', r => { const src = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8'), body = src.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `${hook}; titleScreen();\n})();`); assert.notEqual(body, src); return r.fulfill({ contentType: 'text/javascript', body }); });
    await page.goto(URL, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.AVFiveWorlds && document.querySelector('[data-m="new"]'));
    const shot = n => SHOTS ? page.screenshot({ path: path.join(SHOTS, `five_${width}_${n}.png`) }) : null;
    const says = () => page.evaluate(() => { const d = window.__AVX?.dialog; return d && { name: d.name, lines: d.lines, choices: d.choices?.map(c => c.label) }; });
    const speech = () => page.waitForFunction(() => window.__AVX?.dialog), on = id => page.waitForFunction(id => __AVX.map.id === id && !__AVX.arriving, id);
    const read = async () => { await page.evaluate(() => { const d = __AVX.dialog; for (let i = 0; i < 40 && d && __AVX.dialog === d; i++) { __AVX.dialog.shown = 1e4; __AVX.advanceDialog(); } }); };
    const pick = async label => { await page.evaluate(() => { const d = __AVX.dialog; for (let i = 0; i < d.lines.length; i++) { d.shown = 1e4; if (d.i < d.lines.length - 1) __AVX.advanceDialog(); } d.shown = 1e4; }); await page.getByRole('button', { name: label }).click(); };
    const at = (x, y, from = [0, 1]) => page.evaluate(([x, y, [dx, dy]]) => { const p = __AVX.p; __AVX.path = []; p.mv = null; p.x = p.px = x + dx; p.y = p.py = y + dy; __AVX.interact({ x, y }); }, [x, y, from]);
    const use = part => page.evaluate(part => { const o = __AVX.map.objs.find(o => o.act === 'five' && o.part.startsWith(part)), p = __AVX.p, [dx, dy] = [[0, 1], [1, 0], [-1, 0], [0, -1]].find(([a, b]) => !AVWorld.BLOCKING.has(AVWorld.get(__AVX.map, o.x + a, o.y + b)) && !__AVX.objs.some(q => q.block && q.x === o.x + a && q.y === o.y + b)); __AVX.path = []; p.mv = null; p.x = p.px = o.x + dx; p.y = p.py = o.y + dy; __AVX.interact({ x: o.x, y: o.y }); }, part);
    const arch = key => page.evaluate(k => { const w = AVBastion.worlds.find(w => w.key === k); return [w.x, w.y]; }, key), quiet = async () => { await page.waitForTimeout(1300); if (await says()) await read(); };
    const base = { 'beat:arrive:0': 1, 'beat:unbound:origin': 1, 'beat:rift': 1, 'bastion:in': 1, 'bastion:met': 1, 'bastion:boggrin': 1, 'bastion:domminus': 1 }, hall = { map: 'bastion:hall', x: 17, y: 20, dir: 'up' };

    await page.evaluate(([k, h]) => fwTest.start(k, h), [base, hall]); await on('bastion:hall'); await quiet();
    await at(...await arch('magik')); await speech(); assert.match((await says()).lines.at(-1), /isn’t open/, 'shut until the hero has promised'); await read();
    await page.evaluate(() => { fwTest.state().ws.keys['bastion:promised'] = 1; });
    for (const key of ['anchors', 'magik', 'sinners', 'rifters', 'supercity']) {
      const id = 'five:' + key, door = await arch(key); for (let n = 0; n < 8 && !(await says()); n++) { await at(...door); await page.waitForFunction(() => window.__AVX?.dialog, null, { timeout: 2500 }).catch(() => {}); } // just after arriving a tap can be swallowed
      await pick('Step through'); await on(id); await page.waitForTimeout(1300);
      assert(await says(), key + ' has a first line'); await read(); assert.match(await page.evaluate(() => fwTest.goal()), key === 'anchors' ? /^Bond with Siegelings/ : /^Trail of /); await shot(key);
      if (key !== 'supercity') { await use('home'); await on('bastion:hall'); await page.waitForTimeout(300); }
    }
    await use('metro:crossing'); await speech(); assert.match((await says()).lines[0], /dark except/, 'the metro only knows the stops you have stood at'); await read();
    await page.evaluate(() => { fwTest.state().ws.keys['five:supercity:stop:skybreak'] = 1; }); await use('metro:crossing'); await speech(); await pick('Pinnacle'); await page.waitForFunction(() => __AVX.map.id === 'five:supercity' && __AVX.p.y < 60); await shot('metro');
    const lobby = await page.evaluate(() => { const [at] = Object.entries(__AVX.map.warps).find(([, w]) => w.to === 'five:supercity:in:lobby'); return at.split(',').map(Number); });
    await page.evaluate(([x, y]) => { const p = __AVX.p; p.mv = null; p.x = p.px = x; p.y = p.py = y + 1; __AVX.path = []; __AVX.walkTo(x, y); }, lobby); await on('five:supercity:in:lobby'); await quiet(); await shot('lobby');
    await use('lift:lobby'); await speech(); assert(!(await says()).choices.some(c => /120/.test(c)), 'floor 120 wants the key card'); await pick('Stay here');
    await page.evaluate(() => { fwTest.state().ws.keys['five:supercity:did:card'] = 1; }); await use('lift:lobby'); await speech(); await pick('Floor 120'); await on('five:supercity:in:penthouse'); await quiet(); await shot('penthouse');
    // a bed, and a cave
    const bed = await page.evaluate(() => { for (const w of AVFiveWorlds.worlds) for (const id of AVFiveWorlds.idsOf(w)) { const n = AVWorld.getMap(id).npcs.find(n => n.fiveRest); if (n) return { id, name: n.name }; } });
    await page.evaluate(({ id }) => { const s = AVWorld.getMap(id).spawn; __AVX.warpTo({ to: id, x: s.x, y: s.y, dir: 'up' }); }, bed); await on(bed.id); await quiet(); await page.evaluate(() => fwTest.hp(1));
    await page.evaluate(name => { const n = __AVX.npcs.find(n => n.name === name), p = __AVX.p; p.mv = null; p.x = p.px = n.x; p.y = p.py = n.y + 1; __AVX.interact({ x: n.x, y: n.y }); }, bed.name); await speech(); await read(); assert(!(await page.evaluate(() => fwTest.hp())), 'rested');
    const cave = 'five:anchors:cave:den'; await page.evaluate(id => { const s = AVWorld.getMap(id).spawn; __AVX.warpTo({ to: id, x: s.x, y: s.y, dir: 'up' }); }, cave); await on(cave); await quiet(); await shot('cave');
    // Ele's trail (key `anchors`), as far as its first boss: the mark is a scene, the Cinder Temple (cave `den`) unbars, a lever drops the ward, Lady Pyla fights
    const scene = async (pickN = 0) => { for (let i = 0, quiet = 0; i < 900; i++) { const s = await page.evaluate(n => { if (document.querySelector('.prebattle')) return 'panel'; const x = __AVX, d = x.dialog, b = document.querySelector('.xact'); if (b) { b.click(); return 'tap'; }
        if (d) { const replies = [...document.querySelectorAll('.xreplies:not([hidden]) button:not(.is-deed)')]; if (replies.length) replies[n % replies.length].click(); else { d.shown = 1e4; if (!d.choices) x.advanceDialog(); } return 'talk'; } return x.sceneFocus || x.paused ? 'busy' : 'idle'; }, pickN);
        if (s === 'panel') return s; if (s === 'idle' && ++quiet > 8) return s; if (s !== 'idle') quiet = 0; await page.waitForTimeout(25); } throw Error('the scene never ended'); };
    const go = async id => { await page.evaluate(([k, id]) => { const s = AVWorld.getMap(id).spawn; fwTest.start({ ...k, ...fwTest.state().ws.keys, ['five:intro:' + id]: 1 }, { map: id, x: s.x, y: s.y, dir: 'up' }); }, [base, id]); await on(id); await quiet(); };
    const shut = part => page.evaluate(part => __AVX.objs.filter(o => o.part === part).length, part), did = k => page.evaluate(k => !!fwTest.state().ws.keys['five:anchors:did:' + k], k);
    await page.evaluate(() => { for (const k of Object.keys(fwTest.state().ws.keys)) if (/^five:(anchors|supercity):(did|stop)/.test(k)) delete fwTest.state().ws.keys[k]; }); await go('five:anchors');
    assert.equal(await shut('gate:mark'), 1, 'the den is barred'); await use('gate:mark'); await speech(); assert.match((await says()).lines.at(-1), /^First: find the Rangers/); await read();
    await use('step:bell'); await speech(); assert.match((await says()).lines[0], /nothing to you yet/, 'a later step waits its turn'); await read();
    const gold = await page.evaluate(() => fwTest.state().gold); await use('step:mark'); await page.waitForFunction(() => __AVX.sceneFocus || __AVX.dialog); await shot('scene'); assert.equal(await scene(), 'idle');
    assert(await did('mark'), 'the mark counts once its scene is over'); assert.equal(await shut('gate:mark'), 0, 'and the den unbars'); assert(await page.evaluate(g => fwTest.state().gold > g, gold), 'it pays');
    assert.match(await page.evaluate(() => fwTest.trail()), /^2 of 6/);
    await go(cave); assert(await shut('gate:lever:den') > 3, 'a ward stands round the nest'); await shot('ward'); await use('lever:den'); await speech(); await read(); assert.equal(await shut('gate:lever:den'), 0, 'the lever drops it');
    await use('step:horn'); assert.equal(await scene(), 'panel', 'the nest is a fight'); await page.evaluate(() => { document.querySelector('.prebattle [data-duelist]')?.click(); document.querySelector('.prebattle #go, .prebattle [data-format]').click(); });
    await page.waitForFunction(() => fwTest.battle()); const fight = await page.evaluate(() => fwTest.battle()); assert.equal(fight.foes[0][0], 'Lady Pyla'); assert(fight.boss && fight.foes.every(f => f[1]), 'a boss, and every foe has a picture'); await page.waitForTimeout(1200); await shot('gorun');
    assert(!(await did('horn')), 'not done until she is beaten'); await page.evaluate(() => fwTest.win()); await page.waitForSelector('.battle-results', { state: 'attached' });
    await page.waitForFunction(() => { document.querySelector('.battle-results .btn.primary:last-of-type')?.click(); return document.querySelector('#world-host') && !document.querySelector('.battle-results'); }, null, { polling: 120 });
    await page.waitForFunction(() => window.__AVX?.map.id === 'five:anchors:cave:den'); assert.equal(await scene(), 'idle'); assert(await did('horn'), 'the horn is won'); assert.equal(await shut('step:horn'), 0, 'and gone from the nest');
    // the plain view draws every kind of paving, room and cave without a missing colour
    for (const id of ['five:supercity', 'five:rifters', 'five:magik', 'five:supercity:in:arcade', 'five:rifters:cave:buffer']) {
      await page.evaluate(([k, id]) => { const s = AVWorld.getMap(id).spawn; fwTest.start({ ...k, 'five:intro:five:supercity': 1 }, { map: id, x: s.x, y: s.y, dir: 'up' }, '2d'); }, [base, id]); await on(id); await quiet();
      assert.equal(await page.evaluate(() => __AVX.viewMode), '2d', 'what a device without WebGL sees'); await shot('2d_' + id.slice(5).replace(/:/g, '_'));
    }
    await page.reload(); await page.click('[data-m="cont"]'); await page.click('#create-path'); await page.waitForFunction(() => window.__AVX?.map.id.startsWith('five:')); // a save made there opens there
    assert.deepEqual(errors, []); await page.close(); console.log('ok   ', width, 'every arch, the metro, the lift, a bed, a cave, the first steps of a trail, the plain view');
  })); } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
