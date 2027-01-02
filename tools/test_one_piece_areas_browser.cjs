#!/usr/bin/env node
/* The Late Round in the real game, on three phone sizes: follows the chip to the mail boat at Loguetown, sails by the sea chart, really
 * fights a battle in two rounds by auto battle, sails on and fights again, solves the bearing puzzle to the white square, loses once,
 * wins a bout post, beats the last boss, and loads a save made before the areas. The chart has to fit every size.
 * Serve the repo with python3 -m http.server 8765 first (or set GAME_URL). AREA_SCREENSHOTS=dir saves shots; AREA_SIZES=390x844 runs one size. */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765', SHOTS = process.env.AREA_SCREENSHOTS, ONLY = process.env.AREA_SIZES?.split(',');
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const OLD = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/save_before_areas.json'), 'utf8')), A = 'journey:anime:';

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH, args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
  try {
    for (const [width, height, part] of [[390, 844, 'sail'], [375, 667, 'square'], [844, 390, 'last']]) {
      const size = `${width}x${height}`; if (ONLY && !ONLY.includes(size)) continue;
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
      const page = await context.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message)); page.setDefaultTimeout(60000);
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      await page.route('**/js/game.js*', route => {
        const source = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
        const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  AVData.WORLD_HUD.flatView = true; // the parked 2D view
  window.areaTest = {
          start(map, o = {}) {
            S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true, level: 60 }));
            for (let i = 1; i < 3; i++) { const c = E.createCharacter({ name: 'Companion ' + i, cls: 'MAGE', element: 'ICE', level: 60 }); S.roster.push(c); S.party.push(c.id); }
            S.settings.viewMode = o.view || '2d'; S.settings.cutscenes = 'off'; Object.assign(S.ws.gone, o.gone); Object.assign(S.ws.keys, o.keys);
            const { x, y } = WD.getMap(map).spawn; S.world = { map, x: o.x ?? x, y: o.y ?? y, dir: 'up' }; save(); enterWorld(true);
          },
          state: () => S, load(old) { S = migrate(old); S.settings.cutscenes = 'off'; enterWorld(true); }, heal: () => { for (const c of S.roster) c.hp = null; }, saved: () => JSON.parse(localStorage.getItem(SAVE_KEY)),
          battle: () => BT && !BT.B.over && { title: BT.enc.title, foes: BT.B.units.filter(u => u.side !== 'party').map(u => [u.name, u.level]) },
          auto(on) { S.settings.auto = on; S.settings.speed = 4; }, board: () => missionBoard('One Piece'),
          end(won) { const { B } = BT; if (!won) for (const u of B.units.filter(u => u.side === 'party')) u.hp = 0; B.winner = won ? 'party' : 'enemy'; B.over = true; endBattle(); },
        }; titleScreen();\n})();`);
        assert.notEqual(body, source, 'fixture installed'); return route.fulfill({ contentType: 'text/javascript', body });
      });
      const seenAll = await (async () => { await page.goto(URL, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.areaTest); return page.evaluate(() => Object.fromEntries([...AVWorldAreas.byMap.keys()].map(k => ['scene-intro:' + k, true]))); })();
      const settled = map => page.waitForFunction(id => window.__AVX?.map.id === id && !__AVX.switchingView && !__AVX.paused, map);
      const start = async (key, o = {}) => { await page.evaluate(([m, o]) => areaTest.start(m, o), [A + key, { ...o, keys: { ...seenAll, ...o.keys } }]); await settled(A + key); await page.waitForTimeout(250); };
      const shot = async name => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${size}-${name}.png`) }); };
      const text = () => page.evaluate(() => __AVX.dialog?.lines.join(' ') || '');
      const quiet = () => page.evaluate(() => { for (let i = 0; i < 40 && __AVX.dialog; i++) { const d = __AVX.dialog; d.shown = d.lines[d.i].length; if (d.choices && d.i === d.lines.length - 1) { __AVX.tickDialog(0); return; } __AVX.advanceDialog(); } });
      /** Tap a tile: the party finds its own way there and uses what stands on it. */
      const walk = async (x, y, until) => {
        assert.ok(await page.evaluate(([x, y]) => { __AVX.walkTo(x, y); return !!__AVX.path || Math.abs(__AVX.p.x - x) + Math.abs(__AVX.p.y - y) <= 1; }, [x, y]), `a way to ${x},${y}`);
        await page.waitForFunction(until || (() => !__AVX.path?.length && !__AVX.p.mv && !__AVX.pendingInteract || !!__AVX.dialog || !!document.querySelector('.modal')), null, { timeout: 60000 }); await page.waitForTimeout(120);
      };
      const thing = (test, map) => page.evaluate(([test]) => { const o = __AVX.objs.find(new Function('o', 'return ' + test)); return o && { x: o.x, y: o.y, name: o.name }; }, [test, map]);
      const wins = key => page.evaluate(k => !!areaTest.state().ws.gone[k], A + key);
      const onward = async () => { let all = ''; for (let i = 0; i < 14 && await page.locator('.battle-results').count(); i++) { all += await page.locator('.battle-results').innerText().catch(() => ''); await page.locator('.battle-results .btn.primary').last().click(); await page.waitForTimeout(350); } return all; };
      /** One round from its panel (or already running) to its result text. */
      const round = async (won, play) => {
        if (!await page.evaluate(() => areaTest.battle())) await page.locator('#go, .modal [data-format]').first().click();
        await page.waitForFunction(() => areaTest.battle()); const b = await page.evaluate(() => areaTest.battle()); await page.waitForTimeout(300);
        if (play) { await page.evaluate(() => areaTest.auto(true)); await page.locator('.battle-results').waitFor({ timeout: 200000 }); await page.evaluate(() => areaTest.auto(false)); } else await page.evaluate(won => areaTest.end(won), won);
        await page.locator('.battle-results').waitFor(); await page.waitForTimeout(250); return { ...b, result: await onward() };
      };

      const chart = page.locator('.sea-modal'), log = page.locator('.sea-log'), isle = key => page.locator(`[data-isle="${key}"]`);
      const cleared = (...keys) => page.evaluate(keys => Object.fromEntries(keys.flatMap(k => { const [a, f] = k.split('/'); return AVWorldAreas.byMap.get('journey:anime:' + a).area.fights.filter(x => !f || x.key === f).map(x => [`journey:anime:${a}:${x.key}`, true]); })), keys);
      const visited = (...keys) => page.evaluate(keys => { for (const k of keys) AVWorldAreas.visit(areaTest.state(), 'journey:anime:' + k); }, keys);
      /** The chart fits the screen: nothing is cut off and every button can be pressed. */
      const fits = async () => assert.deepEqual(await page.evaluate(() => { const p = document.querySelector('.modal'), sheet = document.querySelector('.sea-sheet').getBoundingClientRect(), bad = [];
        if (document.documentElement.scrollWidth > innerWidth) bad.push('page is wider than the screen'); if (p.scrollWidth > p.clientWidth + 1) bad.push('panel scrolls sideways'); if (sheet.left < 0 || sheet.right > innerWidth || sheet.bottom > innerHeight) bad.push('the sheet is cut off');
        for (const b of p.querySelectorAll('button')) { const r = b.getBoundingClientRect(); if (r.width && (r.height < 40 || r.bottom > innerHeight + 1 || r.right > innerWidth + 1)) bad.push(`${b.textContent.trim()} ${Math.round(r.width)}x${Math.round(r.height)} ends at ${Math.round(r.bottom)}`); } return bad; }), [], `${size}: the chart fits`);
      /** Tap the boat, point at an island, sail there and step ashore. */
      const sailTo = async (key, name) => {
        const boat = await thing("o.act === 'sea_chart'"); await walk(boat.x, boat.y); await chart.waitFor(); await page.waitForTimeout(200); await fits();
        if (!await page.locator(`[data-sail="${key}"]`).count()) await isle(key).click(); if (name) await shot(name);
        await page.locator(`[data-sail="${key}"]`).click(); await page.waitForFunction(() => document.querySelector('.sea-modal.under-way')); await settled(A + key); await chart.waitFor({ state: 'detached' }); await page.waitForTimeout(700);
      };
      const fightAt = async (key, play) => { const f = await thing(`o.fight === '${key}'`); assert.ok(f, `${key} stands there`); await walk(f.x, f.y); await page.locator('.modal').waitFor(); return f; };

      if (part === 'sail') {
        // ---- the way in is beside the arrival, with one of our own people at it and the chip pointing there
        await start('loguetown'); const boat = await thing('o.areaDoor'), spawn = await page.evaluate(() => __AVX.map.spawn);
        assert.ok(Math.abs(boat.x - spawn.x) + Math.abs(boat.y - spawn.y) <= 4, 'the boat is in sight'); assert.ok(await page.evaluate(b => __AVX.npcs.some(n => n.name === 'Dilly Wren' && Math.abs(n.x - b.x) + Math.abs(n.y - b.y) <= 2), boat));
        assert.match(await page.locator('.xgoal').innerText(), /Sail the Late Round/); await shot('way-in');
        const gold = await page.evaluate(() => areaTest.state().gold);
        await walk(boat.x, boat.y); await chart.waitFor(); await fits(); await shot('chart-first');
        assert.ok(await isle('pennywharf').evaluate(e => e.classList.contains('goal')), 'the next stop is ringed'); assert.equal(await page.locator('.sea-isle.far').count(), 10, 'the rest is fog'); assert.ok(!/Standstill|White Square/.test(await chart.innerText()), 'and has no names');
        await isle('standstill').click(); assert.equal(await page.locator('[data-sail]').count(), 0, 'nobody sails into fog'); await page.locator('.sea-close').click(); await chart.waitFor({ state: 'detached' });
        await sailTo('pennywharf'); assert.match(await text(), /afloat|floating/); await shot('fished-out'); await quiet(); assert.ok(await page.evaluate(() => areaTest.state().gold) > gold, 'what floats is kept');
        assert.equal(await page.evaluate(() => areaTest.saved().world.map), `${A}pennywharf`, 'the save knows');
        // ---- two rounds, the first really fought
        await fightAt('gulls'); await shot('before'); const one = await round(true, true); assert.match(one.title, /Round 1 of 2/); assert.ok(await page.evaluate(() => !areaTest.state().ws.gone['journey:anime:pennywharf:gulls']));
        await page.waitForTimeout(300); if (!await page.evaluate(() => areaTest.battle()) && !await page.locator('.modal').count()) await fightAt('gulls'); await round(true); await settled(`${A}pennywharf`); assert.ok(await wins('pennywharf:gulls'));
        // ---- on by boat, and another real fight
        await sailTo('thimblecays', 'chart-second'); await quiet(); await shot('thimblecays'); await fightAt('moult'); const m = await round(true, true); assert.ok(m.result.length > 40, 'a result is told'); if (await page.evaluate(() => areaTest.battle()) || await page.locator('.modal').count()) await round(true); await settled(`${A}thimblecays`);
        // ---- back past the island between, in one voyage
        await sailTo('loguetown'); await quiet(); assert.deepEqual(await page.evaluate(() => [__AVX.p.x, __AVX.p.y]), [13, 23], 'back on the quay');
        // ---- the chart from the map: it shows the way and does not sail; every place is on the list
        await page.locator('.xmini').click(); await page.locator('.xmap-areas').click(); await chart.waitFor(); await fits(); await isle('thimblecays').click(); assert.equal(await page.locator('[data-sail]').count(), 0); assert.match(await page.locator('.sea-card').innerText(), /1 of 4 fights won/);
        await page.locator('.sea-list').click(); await page.locator('.area-list').waitFor(); await shot('places'); assert.match(await page.locator('.area-total').innerText(), /2 of 60/); assert.ok(!/White Square/.test(await page.locator('.area-list').innerText()), 'the hidden one stays hidden'); await page.locator('#area-close').click();
      }

      if (part === 'square') {
        const all = ['pennywharf', 'thimblecays', 'puffclock', 'simmerdown', 'ribhollow', 'hitchmarket', 'kitestring', 'wanderingnell'];
        // ---- two people point, the lines cross, and there is an island where the chart is white
        await start('kitestring', { gone: { ...await cleared(...all), ...await cleared('sayagain/snap') } }); await visited(...all, 'sayagain'); const boat = await thing("o.act === 'sea_chart'"); await start('kitestring', { gone: { ...await cleared(...all), ...await cleared('sayagain/snap') }, x: boat.x, y: boat.y - 1 }); await visited(...all, 'sayagain');
        await walk(boat.x, boat.y); await chart.waitFor(); await fits(); await shot('bearings'); assert.equal(await page.locator('.sea-water .pencil').count(), 2, 'two pencil lines'); assert.equal(await isle('blankspot').count(), 0);
        const tap = async (x, y) => { const r = await page.locator('.sea-water').boundingBox(); await page.mouse.click(r.x + r.width * x / 6, r.y + r.height * y / 8); };
        await tap(3.5, 7.6); assert.match(await log.innerText(), /^D8:/); assert.equal(await isle('blankspot').count(), 0, 'the wrong square is only water');
        await page.locator('.sea-look select').first().selectOption({ value: '2' }); await page.locator('.sea-look select').last().selectOption({ value: '3' }); await page.locator('.sea-look button').click(); assert.match(await log.innerText(), /^C4:.*paper/); assert.equal(await isle('blankspot').count(), 1, 'the white square is found'); await shot('found');
        await page.locator('[data-sail="blankspot"]').click(); await page.locator('[data-skip]').click(); await settled(`${A}blankspot`); await page.waitForTimeout(700); await quiet(); await shot('white-square');
        // ---- a drifting island does not stay where it was
        const lies = () => page.evaluate(() => AVSeaChart.ports(areaTest.state(), 'journey:anime:kitestring').find(p => p.key === 'wanderingnell').at.join()); const was = await lies(); await page.evaluate(() => { for (const f of AVWorldAreas.byMap.get('journey:anime:sayagain').area.fights.slice(0, 3)) areaTest.state().ws.gone['journey:anime:sayagain:' + f.key] = true; }); assert.notEqual(await lies(), was, 'Nell has wandered');
        // ---- a boss: its tactic is told first, and a lost fight ends at this island's own jetty
        const gone = await page.evaluate(() => Object.fromEntries(AVWorldAreas.byMap.get('journey:anime:simmerdown').area.fights.filter(f => f.key !== 'lid').map(f => ['journey:anime:simmerdown:' + f.key, true]))), at = await page.evaluate(() => AVWorldAreas.byMap.get('journey:anime:simmerdown').area.fights.find(f => f.key === 'lid').at);
        await start('simmerdown', { gone, x: at[0], y: at[1] + 2 }); await fightAt('lid'); await shot('tactic'); assert.match(await page.locator('.modal').innerText(), new RegExp(await page.evaluate(() => { const f = AVWorldAreas.byMap.get('journey:anime:simmerdown').area.fights.find(f => f.key === 'lid'); return AVData.MECHANICS[f.mechanics[0]].name; }), 'i'), 'its own tactic, by name'); await round(false); await settled(`${A}simmerdown`); assert.ok(!await wins('simmerdown:lid'));
        assert.deepEqual(await page.evaluate(() => { const { x, y } = __AVX.p, s = __AVX.map.spawn; return [x - s.x, y - s.y]; }), [0, 0], 'the party wakes at the way in');
        // ---- a bout post plays a Mission Board scenario under its own title
        await start('pennywharf'); const post = await thing("o.key === 'op_post' && o.fight"); await start('pennywharf', { x: post.x, y: post.y + 1 }); await page.evaluate(({ x, y }) => __AVX.interact({ x, y }), post); await page.locator('.modal').waitFor(); await shot('bout-post');
        const key = await page.evaluate(p => __AVX.objs.find(o => o.x === p.x && o.y === p.y).fight, post), mission = await page.evaluate(k => AVWorldAreas.byMap.get('journey:anime:pennywharf').area.fights.find(f => f.key === k).mission, key); assert.ok((await page.locator('.modal').innerText()).length > 40);
        for (let n = 0; n < 6 && !await page.evaluate(m => AVMissions.isDone(areaTest.state().ws.keys, m), mission); n++) { await round(true); await page.waitForTimeout(300); if (!await page.evaluate(() => areaTest.battle()) && !await page.locator('.modal').count() && await thing(`o.fight === '${key}'`)) await page.evaluate(({ x, y }) => __AVX.interact({ x, y }), post); }
        await settled(`${A}pennywharf`); assert.ok(!await thing(`o.fight === '${key}'`), 'the post is done here');
        // ---- a save from before the areas
        await page.evaluate(old => areaTest.load(old), OLD); await settled(OLD.world.map); assert.deepEqual(await page.evaluate(() => [__AVX.p.x, __AVX.p.y, areaTest.state().v]), [OLD.world.x, OLD.world.y, 27 /* was 26 before 2027-01-02: v27 made the five worlds the main story */], 'an old save stands where it stood');
      }

      if (part === 'last') {
        // ---- the chart on a phone held sideways, then the last boss in 3D
        await start('standstill', { view: 'centered' }); const boat = await thing("o.act === 'sea_chart'"); await page.evaluate(({ x, y }) => { __AVX.p.x = x; __AVX.p.y = y - 1; __AVX.interact({ x, y }); }, boat); await chart.waitFor(); await fits(); await shot('chart-wide'); await page.locator('.sea-close').click();
        const finale = await page.evaluate(() => AVWorldAreas.byUniverse.get('One Piece').finale), area = await page.evaluate(() => AVWorldAreas.byMap.get('journey:anime:standstill').area.fights.map(f => ({ key: f.key, at: f.at }))), f = area.find(x => x.key === finale.key);
        await start('standstill', { view: 'centered', x: f.at[0], y: f.at[1] + 2, gone: Object.fromEntries(area.filter(x => x.key !== finale.key).map(x => [`${A}standstill:${x.key}`, true])) }); const hour = await page.evaluate(() => JSON.stringify(__AVX.hour)); await shot('last-boss');
        for (let n = 0, last; n < 3 && !await wins(`standstill:${finale.key}`); n++) { if (!await page.evaluate(() => areaTest.battle()) && !await page.locator('.modal').count()) await page.evaluate(([x, y]) => __AVX.interact({ x, y }), f.at); await page.waitForTimeout(300); last = await round(true); await page.waitForTimeout(400); if (await wins(`standstill:${finale.key}`)) { const line = await page.evaluate(() => AVWorldAreas.byUniverse.get('One Piece').ending.line); assert.ok(last.result.includes(line.replace(/^\S+ /, '').slice(0, 24)), 'the ending is told'); } }
        await settled(`${A}standstill`); await page.waitForTimeout(1500); assert.notEqual(await page.evaluate(() => JSON.stringify(__AVX.hour)), hour, 'the light has changed'); await shot('ending');
        // ---- every island in both views; near walls leave the lower screen free
        for (const key of await page.evaluate(() => [...AVWorldAreas.byMap.values()].filter(a => a.world.universe === 'One Piece').map(a => a.key))) for (const view of ['2d', 'centered']) { await start(key, { view }); await page.waitForTimeout(150); await shot(`${key}-${view}`); }
      }
      assert.deepEqual(errors, [], `${size}: no page errors`); console.log(`  ${size} ok`); await context.close();
    }
    console.log('One Piece areas browser: all checks passed');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
