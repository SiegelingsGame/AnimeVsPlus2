#!/usr/bin/env node
// Serve the repo with python3 -m http.server 8765 first (or set GAME_URL). The Dark Lands in play (js/five_worlds.js, tools/test_dark_lands.js has the rules):
// walk from Last Lamp out to the Dark Lands, through the gate to the Outlands, take a Badlands outing at the Lode Scale, leave it and go back, win every fight,
// take the lode, walk out and be paid. SHOTS=<dir> keeps pictures (dl_<width>_<name>.png). WIDTH=390|1280 runs one size.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765', SHOTS = process.env.SHOTS;
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  try { for (const [width, height] of [[390, 844], [1280, 800]].filter(([w]) => !process.env.WIDTH || w === +process.env.WIDTH)) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1, hasTouch: width < 600, isMobile: width < 600 }), errors = [];
    page.setDefaultTimeout(90000); page.on('pageerror', e => errors.push(e.message)); page.on('console', m => m.type() === 'error' && !/Failed to load/.test(m.text()) && errors.push(m.text()));
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    const hook = `window.fwTest = { start(keys, at) { S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true, level: 6 })); S.settings.cutscenes = 'off'; Object.assign(S.ws.keys, keys); S.world = at; save(); enterWorld(true); }, state: () => S, goals: () => J.goals(S, VIEW.state()).map(g => ({ id: g.id, tier: J.tier(g), step: g.step })), followed: () => J.followed(S, VIEW.state())?.id, battle: () => BT && !BT.B.over ? { title: BT.enc.title, boss: BT.enc.enemies[0].isBoss, foes: BT.enc.enemies.map(e => e.name) } : null, win() { BT.B.winner = 'party'; BT.B.over = true; endBattle(); } }`;
    await page.route('**/js/game.js*', r => { const src = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8'), body = src.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `${hook}; titleScreen();\n})();`); assert.notEqual(body, src); return r.fulfill({ contentType: 'text/javascript', body }); });
    await page.goto(URL, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.AVFiveWorlds && document.querySelector('[data-m="new"]'));
    const shot = async n => { if (SHOTS) { await page.waitForTimeout(1200); await page.screenshot({ path: path.join(SHOTS, `dl_${width}_${n}.png`) }); } };
    const says = () => page.evaluate(() => { const d = window.__AVX?.dialog; return d && { name: d.name, lines: d.lines, choices: d.choices?.map(c => c.label) }; });
    const speech = () => page.waitForFunction(() => window.__AVX?.dialog), on = id => page.waitForFunction(id => window.__AVX?.map.id === id && !__AVX.arriving, id);
    const read = async () => { await page.evaluate(() => { const d = __AVX.dialog; for (let i = 0; i < 40 && d && __AVX.dialog === d; i++) { __AVX.dialog.shown = 1e4; __AVX.advanceDialog(); } }); };
    const pick = async label => { await page.evaluate(() => { const d = __AVX.dialog; for (let i = 0; i < d.lines.length; i++) { d.shown = 1e4; if (d.i < d.lines.length - 1) __AVX.advanceDialog(); } d.shown = 1e4; }); await page.getByRole('button', { name: label, exact: true }).click(); };
    const quiet = async () => { await page.waitForTimeout(1300); if (await says()) await read(); };
    /** Stand beside a thing or a person and use it. */
    const use = (what, npc) => page.evaluate(([what, npc]) => { const x = __AVX, o = npc ? x.npcs.find(n => n.part === what) : x.objs.find(o => o.act === 'five' && o.part === what), p = x.p, taken = (a, b) => AVWorld.BLOCKING.has(AVWorld.get(x.map, a, b)) || x.objs.some(q => q.block && q.x === a && q.y === b) || x.npcs.some(n => n.x === a && n.y === b);
      const [dx, dy] = [[0, 1], [1, 0], [-1, 0], [0, -1]].find(([a, b]) => !taken(o.x + a, o.y + b)); x.path = []; p.mv = null; p.x = p.px = o.x + dx; p.y = p.py = o.y + dy; fwTest.state().world = { map: x.map.id, x: p.x, y: p.y, dir: 'up' }; x.interact({ x: o.x, y: o.y }); }, [what, npc]);
    /** Walk there on foot, the way a tap on the map does; true once the hero stands within two tiles (or the map has changed). */
    const walk = async (x, y, id) => { await page.evaluate(([x, y]) => __AVX.walkTo(x, y), [x, y]); await page.waitForFunction(([x, y, id]) => __AVX.map.id !== id || Math.hypot(__AVX.p.x - x, __AVX.p.y - y) <= 2 && !__AVX.p.mv, [x, y, id], { timeout: 240000, polling: 200 }); };
    const scene = async () => { for (let i = 0, still = 0; i < 2500; i++) { const s = await page.evaluate(() => { if (document.querySelector('.prebattle')) return 'panel'; const x = __AVX, d = x.dialog, b = document.querySelector('.xact'); if (b) { b.click(); return 'tap'; }
        if (d) { const replies = [...document.querySelectorAll('.xreplies:not([hidden]) button:not(.is-deed)')]; if (replies.length) replies[0].click(); else { d.shown = 1e4; if (!d.choices || d.i < d.lines.length - 1) x.advanceDialog(); } return 'line'; } return x.sceneFocus || x.paused ? 'busy' : 'idle'; });
        if (s === 'panel') return s; if (s === 'idle' && ++still > 10) return s; if (s !== 'idle') still = 0; await page.waitForTimeout(25); } throw Error('the scene never ended'); };
    const win = async id => { await page.evaluate(() => { document.querySelector('.prebattle [data-duelist]')?.click(); document.querySelector('.prebattle #go, .prebattle [data-format]').click(); }); await page.waitForFunction(() => fwTest.battle()); const b = await page.evaluate(() => fwTest.battle()); await page.evaluate(() => fwTest.win()); await page.waitForSelector('.battle-results', { state: 'attached' });
      await page.waitForFunction(() => { document.querySelector('.battle-results .btn.primary:last-of-type')?.click(); return document.querySelector('#world-host') && !document.querySelector('.battle-results'); }, null, { polling: 120 }); await page.waitForFunction(id => window.__AVX?.map.id === id, id); return b; };
    const info = () => page.evaluate(() => { const F = AVFiveWorlds, w = F.worlds.find(q => q.key === 'sinners'), S = fwTest.state(); return { ...F.outings(S, w), purse: S.gold, dark: w.places.find(p => p.key === 'darklands').at, lamp: w.places.find(p => p.key === 'lastlamp').at, gate: w.dark.gate, area: __AVX.map.areaAt(__AVX.p.x, __AVX.p.y), items: { ...S.items } }; });

    // ---- from Last Lamp out to the Dark Lands, on foot
    const keys = { 'beat:arrive:0': 1, 'beat:unbound:origin': 1, 'beat:rift': 1, 'bastion:in': 1, 'bastion:met': 1, 'bastion:promised': 1, 'five:intro:five:sinners': 1 }, main = 'five:sinners';
    const first = await page.evaluate(() => AVWorld.getMap('five:sinners') && AVFiveWorlds.worlds.find(q => q.key === 'sinners').places.find(p => p.key === 'lastlamp').at);
    await page.evaluate(([k, at]) => fwTest.start(k, { map: 'five:sinners', x: at[0], y: at[1] + 1, dir: 'left' }), [keys, first]); await on(main); await quiet();
    let i = await info(); assert.equal(i.area, 'Last Lamp'); assert(!i.open && !i.carry);
    await walk(...i.dark, main); i = await info(); assert.equal(i.area, 'The Dark Lands', 'the road from Last Lamp leads out to the Dark Lands'); await quiet(); await shot('darklands');
    await use('look:waystone'); await speech(); assert.match((await says()).lines.join(' '), /spire.*Outlands/); await read();
    assert.equal(await page.evaluate(() => fwTest.followed()), 'five:sinners', 'the trail is still what the tracker follows out here');
    // ---- through the gate to the Outlands
    await walk(...i.gate, main); await on('five:sinners:cave:outlands'); await page.waitForTimeout(1300); assert(await says(), 'the Outlands have a first line'); await read(); await shot('outlands');
    const lands = 'five:sinners:cave:outlands';
    // ---- the Lode Scale: take an outing
    await use('board', true); await speech(); let d = await says(); assert.equal(d.name, 'Ketch'); assert.deepEqual(d.choices, ['Go out', 'Not now']); assert.match(d.lines.join(' '), /nests between you and the lode/); await shot('board');
    await pick('Not now'); assert(!(await info()).open, 'saying no takes nothing');
    await use('board'); await speech(); assert.equal((await says()).name, 'The Lode Scale'); i = await info(); await pick('Go out'); await on(i.map); await page.waitForTimeout(1300);
    assert(await says(), 'an outing is introduced'); await read(); i = await info(); assert(i.open && i.left === i.fights); await shot('badlands');
    assert.match(await page.evaluate(() => __AVX.map.name), /^Badlands · /);
    let goal = (await page.evaluate(() => fwTest.goals())).find(g => g.id === 'five:sinners:badlands'); assert.equal(goal.tier, 'optional'); assert.match(goal.step, /Clear the nests/);
    assert.deepEqual((await page.evaluate(() => fwTest.goals())).filter(g => g.tier === 'main').map(g => g.id), ['portals'], 'the main story is still the portals');
    // the lode is watched
    await use('run:lode'); await speech(); assert.match((await says()).lines.join(' '), /Not yet/); await read();
    // ---- win the first fight, leave, and go back: the same area, with that nest gone
    const gold0 = i.purse; await use('run:0', true); assert.equal(await scene(), 'panel'); let b = await win(i.map); assert.match(b.title, /^Badlands/); assert(!b.boss || i.fights === 1); assert.equal(await scene(), 'idle');
    await page.waitForFunction(() => !__AVX.npcs.some(n => n.run === 0)); let j = await info(); assert.equal(j.left, i.fights - 1); assert(j.purse > gold0, 'a won fight pays');
    const out = await page.evaluate(() => Object.keys(__AVX.map.warps)[0].split(',').map(Number)); await page.evaluate(([x, y]) => { const p = __AVX.p; __AVX.path = []; p.mv = null; p.x = p.px = x; p.y = p.py = y - 2; }, out); await walk(...out, i.map); await on(lands); await quiet();
    await use('board', true); await speech(); d = await says(); assert.deepEqual(d.choices, ['Go back out', 'Give that one up', 'Not now']); await pick('Go back out'); await on(i.map); await quiet();
    assert(!(await page.evaluate(() => __AVX.npcs.some(n => n.run === 0))), 'whoever was beaten is not there again'); assert.equal((await info()).seed, i.seed);
    // ---- the rest of the fights, the lode, and the pay
    for (let n = 1; n < i.fights; n++) { await use('run:' + n, true); assert.equal(await scene(), 'panel'); b = await win(i.map); assert.equal(b.boss, n === i.fights - 1, 'the last fight is the big one'); assert.equal(await scene(), 'idle'); await page.waitForFunction(n => !__AVX.npcs.some(q => q.run === n), n); }
    assert.equal((await info()).left, 0); await shot('cleared');
    await use('run:lode'); await speech(); assert.match((await says()).lines.join(' '), /Lode Scale/); await read(); await page.waitForFunction(() => !__AVX.objs.some(o => o.part === 'run:lode')); j = await info(); assert(j.carry && !j.open);
    goal = (await page.evaluate(() => fwTest.goals())).find(g => g.id === 'five:sinners:badlands'); assert.match(goal.step, /Bring the lode/);
    await page.evaluate(([x, y]) => { const p = __AVX.p; __AVX.path = []; p.mv = null; p.x = p.px = x; p.y = p.py = y - 2; }, out); await walk(...out, i.map); await on(lands); await quiet();
    const before = await info(); await use('board', true); await speech(); assert.match((await says()).lines.join(' '), /Good weight/); await read(); await page.waitForTimeout(400); j = await info();
    assert.equal(j.purse - before.purse, i.gold, 'the lode is paid for at the scale, at the price Ketch named'); assert(!j.carry && j.done === 1 && j.seed !== i.seed, 'and the next outing is a new one');
    assert(Object.values(j.items).reduce((a, n) => a + n, 0) > Object.values(before.items).reduce((a, n) => a + n, 0), 'something came with the lode');
    assert(!(await page.evaluate(() => fwTest.goals())).some(g => g.id === 'five:sinners:badlands'));
    // ---- take the next one and give it up; then home the way we came
    await use('board', true); await speech(); assert.match((await says()).lines.join(' '), /1 brought back/); await pick('Go out'); await on(j.map); await quiet();
    await page.evaluate(() => __AVX.warpTo(Object.values(__AVX.map.warps)[0])); await on(lands); await quiet();
    await use('board', true); await speech(); await pick('Give that one up'); await speech(); await read(); assert(!(await info()).open);
    const back = await page.evaluate(() => Object.keys(__AVX.map.warps)[0].split(',').map(Number)); await page.evaluate(([x, y]) => { const p = __AVX.p; __AVX.path = []; p.mv = null; p.x = p.px = x; p.y = p.py = y - 2; }, back); await walk(...back, lands); await on(main); await quiet();
    assert.equal((await info()).area, 'The Dark Lands', 'the way back from the Outlands comes out in the Dark Lands');
    assert.deepEqual(errors, [], `${width}: no page errors`); await page.close();
  } console.log('ok    dark lands in the browser: Last Lamp → Dark Lands → Outlands → a Badlands outing won, paid and repeated, at 390 and 1280'); }
  finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
