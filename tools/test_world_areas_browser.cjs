#!/usr/bin/env node
/* The Lamp Road in the real game, on three phone sizes: walks from Shibuya into the first areas by path, really fights one battle in
 * two rounds by auto battle, opens a gate, solves secrets, loses once, wins a bout post, uses the area list, sees the dawn, and
 * loads a save made before the areas. Every area is opened in 2D and 3D. Load and frame times are printed.
 * Serve the repo with python3 -m http.server 8765 first. AREA_SCREENSHOTS=dir saves shots; AREA_SIZES=390x844 runs one size. */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765', SHOTS = process.env.AREA_SCREENSHOTS, ONLY = process.env.AREA_SIZES?.split(',');
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const OLD = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/save_before_areas.json'), 'utf8')), A = 'journey:anime:';

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH, args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
  try {
    for (const [width, height, part] of [[390, 844, 'walk'], [375, 667, 'fights'], [844, 390, 'dawn']]) {
      const size = `${width}x${height}`; if (ONLY && !ONLY.includes(size)) continue;
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
      const page = await context.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message)); page.setDefaultTimeout(60000);
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      await page.route('**/js/game.js*', route => {
        const source = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
        const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  window.areaTest = {
          start(map, o = {}) {
            S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true, level: 60 }));
            for (let i = 1; i < 3; i++) { const c = E.createCharacter({ name: 'Companion ' + i, cls: 'MAGE', element: 'ICE', level: 60 }); S.roster.push(c); S.party.push(c.id); }
            S.settings.viewMode = o.view || '2d'; S.settings.cutscenes = 'off'; Object.assign(S.ws.gone, o.gone); Object.assign(S.ws.keys, o.keys);
            const { x, y } = WD.getMap(map).spawn; S.world = { map, x: o.x ?? x, y: o.y ?? y, dir: 'up' }; save(); enterWorld(true);
          },
          state: () => S, load(old) { S = migrate(old); S.settings.cutscenes = 'off'; enterWorld(true); }, heal: () => { for (const c of S.roster) c.hp = null; }, saved: () => JSON.parse(localStorage.getItem(SAVE_KEY)),
          battle: () => BT && !BT.B.over && { title: BT.enc.title, foes: BT.B.units.filter(u => u.side !== 'party').map(u => [u.name, u.level]) },
          auto(on) { S.settings.auto = on; S.settings.speed = 4; }, board: () => missionBoard('Demon Slayer'),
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
      const onward = async () => { let all = ''; for (let i = 0; i < 14 && await page.locator('.battle-results').count(); i++) { all += await page.locator('.battle-results').innerText().catch(() => ''); if (/morning/.test(all) && !shot.morning) { shot.morning = true; await shot('morning'); } await page.locator('.battle-results .btn.primary').last().click(); await page.waitForTimeout(350); } return all; };
      /** One round from its panel (or already running) to its result text. */
      const round = async (won, play) => {
        if (!await page.evaluate(() => areaTest.battle())) await page.locator('#go, .modal [data-format]').first().click();
        await page.waitForFunction(() => areaTest.battle()); const b = await page.evaluate(() => areaTest.battle()); await page.waitForTimeout(300);
        if (play) { await page.evaluate(() => areaTest.auto(true)); await page.locator('.battle-results').waitFor({ timeout: 200000 }); await page.evaluate(() => areaTest.auto(false)); } else await page.evaluate(won => areaTest.end(won), won);
        await page.locator('.battle-results').waitFor(); await page.waitForTimeout(250); return { ...b, result: await onward() };
      };

      if (part === 'walk') {
        // ---- Shibuya -> Lanternfold, through the new door
        await start('shibuya'); const door = await thing('o.areaDoor'); await walk(door.x, door.y, id => __AVX.map.id !== 'journey:anime:shibuya' || !!__AVX.dialog); await quiet(); await settled(`${A}lanternfold`); await shot('arrive'); await quiet();
        // ---- a fight of two rounds, the first one really fought
        const crowd = await thing("o.fight === 'gatecrash'"); await walk(crowd.x, crowd.y); await page.locator('.modal').waitFor(); await shot('before');
        const one = await round(true, true); assert.match(one.title, /Round 1 of 2/); assert.ok(one.foes.length === 2 && one.foes.every(f => f[1] === 13), `foes stop at level 13, ${JSON.stringify(one.foes)}`);
        assert.ok(one.result.includes('A man in a borrowed collar'), 'the story between the rounds'); assert.ok(!await wins('lanternfold:gatecrash'), 'one round is not the fight');
        await page.waitForTimeout(300); if (!await page.evaluate(() => areaTest.battle()) && !await page.locator('.modal').count()) await walk(crowd.x, crowd.y);
        const two = await round(true); assert.match(two.title, /Round 2 of 2/); assert.ok(two.result.includes('tablecloth'), 'the story after'); await settled(`${A}lanternfold`);
        assert.ok(await wins('lanternfold:gatecrash') && !await thing("o.fight === 'gatecrash'"), 'the crowd is gone');
        // ---- a gate: shut, then open, and what was behind it
        const gate = await thing("o.act === 'area_bar'"); await walk(gate.x, gate.y); assert.match(await text(), /Locked/); await quiet();
        const wen = await thing("o.fight === 'wen'"); await walk(wen.x, wen.y); const w = await round(true); assert.match(w.result, /Open now: Pond Shed Gate, Lanternfold/); await settled(`${A}lanternfold`);
        assert.ok(!await thing("o.act === 'area_bar'"), 'the gate is open'); const orb = await thing("o.item === 'orb'"); await walk(orb.x, orb.y); assert.match(await text(), /🎁/); await quiet(); assert.ok(!await thing("o.item === 'orb'"));
        // ---- the lamp song: once wrong, then right
        const lamps = await page.evaluate(() => __AVX.objs.filter(o => o.act === 'area_secret').sort((a, b) => a.part - b.part).map(o => [o.x, o.y])), gold = await page.evaluate(() => areaTest.state().gold);
        await walk(...lamps[2]); assert.match(await text(), /wicks/); await quiet();
        for (const at of lamps) { await walk(...at); if (at !== lamps.at(-1)) await quiet(); }
        assert.match(await text(), /Five lamps/); await quiet(); assert.ok(await page.evaluate(() => areaTest.state().gold) > gold, 'the song pays');
        // ---- the area list, and the way it shows
        await page.locator('.xmini').click(); await page.locator('.xmap-areas').click(); await page.locator('.area-list').waitFor(); await shot('area-list');
        assert.match(await page.locator('.area-total').innerText(), /2 of 54/); assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('.modal').scrollWidth <= document.querySelector('.modal').clientWidth + 1), true, 'the list fits');
        await page.locator('.area-card', { hasText: 'Ricebell' }).locator('button').click(); assert.match(await page.locator('.xgoal').innerText(), /Boar in the Beans/); await shot('goal');
        // ---- on foot into the terraces, then the bell that is not there
        const out = await page.evaluate(() => { const [k] = Object.entries(__AVX.map.warps).find(([, w]) => w.to.endsWith('ricebell')); return k.split(',').map(Number); });
        await walk(...out, () => __AVX.map.id === 'journey:anime:ricebell'); await settled(`${A}ricebell`); await quiet(); await shot('ricebell');
        assert.equal((await page.evaluate(() => areaTest.saved().world.map)), `${A}ricebell`, 'the save knows');
        const earth = await page.evaluate(() => __AVX.objs.filter(o => o.act === 'area_secret').sort((a, b) => a.part - b.part).map(o => [o.x, o.y]));
        await walk(...earth[0]); assert.match(await text(), /Only mud/); await quiet();
      }

      if (part === 'fights') {
        // ---- a lost fight: back to this area's own arrival, nothing won
        const reed = await page.evaluate(() => AVWorldAreas.byMap.get('journey:anime:cedarhush').area.fights.find(f => f.key === 'needlefoot').at);
        await start('cedarhush', { x: reed[0], y: reed[1] + 1 }); await walk(...reed); await page.locator('.modal').waitFor(); await shot('tactic'); assert.match(await page.locator('.modal').innerText(), /Fear/i, 'the tactic is announced');
        // a hurt party is told so before a fight with tactics, a healthy one is not
        assert.equal(await page.locator('.hurt-tip').count(), 0, 'no word to a healthy party'); await page.locator('#x').click(); await page.evaluate(() => { for (const c of areaTest.state().roster) c.hp = 400; });
        await walk(...reed); await page.locator('.hurt-tip').waitFor(); await page.waitForTimeout(400); await shot('hurt'); assert.match(await page.locator('.hurt-tip').innerText(), /at \d+% health/); assert.ok(await page.locator('.prebattle-actions .btn').last().evaluate(b => b.getBoundingClientRect().bottom <= innerHeight), 'the button stays in view');
        await round(false); await settled(`${A}cedarhush`); assert.ok(!await wins('cedarhush:needlefoot'));
        assert.deepEqual(await page.evaluate(() => { const { x, y } = __AVX.p, s = __AVX.map.spawn; return [x - s.x, y - s.y]; }), [0, 0], 'the party wakes at the way in');
        // ---- a one-fighter duel
        await start('thousandstep'); const duel = await thing("o.fight === 'ichibei'"); await start('thousandstep', { x: duel.x, y: duel.y + 1 }); await walk(duel.x, duel.y); assert.equal(await page.locator('[data-format]').count(), 1, 'only the duel is offered');
        await page.locator('[data-format="duel"]').click(); await round(true); assert.ok(await wins('thousandstep:ichibei'));
        // ---- a bout post is its Mission Board scenario
        await start('ricebell'); const post = await thing("o.fight === 'post'"); await start('ricebell', { x: post.x, y: post.y + 1 }); await walk(post.x, post.y); await page.locator('.modal').waitFor(); await shot('bout-post');
        for (let n = 0; n < 6 && !await page.evaluate(() => AVMissions.isDone(areaTest.state().ws.keys, 's020b87de')); n++) { await round(true); await page.waitForTimeout(300); if (!await page.evaluate(() => areaTest.battle()) && !await page.locator('.modal').count() && await thing("o.fight === 'post'")) await walk(post.x, post.y); }
        await settled(`${A}ricebell`); assert.ok(!await thing("o.fight === 'post'"), 'the post is done here');
        await page.evaluate(() => areaTest.board()); await page.locator('#mission-title').waitFor(); const row = page.locator('.mission-row', { hasText: 'Also in the world' });
        assert.ok(await row.count(), 'the board says where a scenario stands'); await row.first().scrollIntoViewIfNeeded(); await shot('board');
        const before = await page.evaluate(() => areaTest.state().follow); if (await page.locator('[data-mission-route]').count()) { await page.locator('[data-mission-route]').first().click(); assert.notEqual(await page.evaluate(() => areaTest.state().follow), before); assert.match(await page.locator('.xgoal').innerText(), /Demon Slayer Examination/, 'the goal carries the scenario\'s own title'); } else await page.locator('#missions-close').click();
        // ---- a save from before the areas
        await page.evaluate(old => areaTest.load(old), OLD); await settled(OLD.world.map); await shot('old-save');
        assert.deepEqual(await page.evaluate(() => [__AVX.p.x, __AVX.p.y]), [OLD.world.x, OLD.world.y], 'it stands where it stood');
        assert.equal(await page.evaluate(() => areaTest.state().v), 23, 'it is brought up to v23 (main added ws.mapSeen in PR #124)'); assert.ok(await page.evaluate(() => areaTest.state().ws.gone['journey:anime:train:enmu']), 'and keeps its clears'); assert.ok(await thing("o.fight === 'akaza'"), 'with what was left to do');
      }

      if (part === 'dawn') {
        // ---- the candle: burns out once, then is carried home
        const [candle, sconce] = await page.evaluate(() => AVWorldAreas.byMap.get('journey:anime:mothhollow').area.secret.parts.map(p => p.slice(1)));
        await start('mothhollow', { x: candle[0], y: candle[1] + 1 }); await walk(...candle); assert.match(await text(), /candle is lit/); await quiet();
        await walk(...sconce); assert.match(await text(), /🎁/, 'the way is short enough'); await quiet();
        // ---- the last boss: two rounds, then morning everywhere
        await start('saltstair', { view: 'centered' }); const below = await thing("o.fight === 'below'"); await start('saltstair', { view: 'centered', x: below.x, y: below.y - 1 }); const dark = await page.evaluate(() => __AVX.hour.dark); await shot('last-boss');
        await page.evaluate(({ x, y }) => __AVX.interact({ x, y }), below); await page.locator('.modal').waitFor(); await shot('last-panel'); await round(true); await page.waitForTimeout(300);
        if (!await page.evaluate(() => areaTest.battle()) && !await page.locator('.modal').count()) await page.evaluate(({ x, y }) => __AVX.interact({ x, y }), below);
        const last = await round(true); assert.match(last.result, /morning/); await settled(`${A}saltstair`); await page.waitForTimeout(1800);
        assert.ok(dark > 0.2 && await page.evaluate(() => __AVX.hour.dark) < 0.1, 'morning has come'); await shot('dawn');
        // ---- every area in both views: loads, nothing throws, how long it takes
        const slow = [];
        for (const key of await page.evaluate(() => [...AVWorldAreas.byMap.values()].map(a => a.key))) for (const view of ['2d', 'centered']) {
          const t = Date.now(); await start(key, { view }); const load = Date.now() - t - 250;
          const frame = await page.evaluate(() => new Promise(done => { let n = 0; const from = performance.now(), tick = () => ++n < 12 ? requestAnimationFrame(tick) : done((performance.now() - from) / 12); requestAnimationFrame(tick); }));
          slow.push([key, view, load, Math.round(frame)]); assert.ok(load < 15000, `${key} ${view} loads in ${load} ms`);
        }
        const top = (view, n) => [...slow].filter(s => s[1] === view).sort((a, b) => b[n] - a[n])[0];
        console.log(`  slowest load: 2D ${top('2d', 2)[0]} ${top('2d', 2)[2]} ms, 3D ${top('centered', 2)[0]} ${top('centered', 2)[2]} ms; slowest frame (software rendering): 2D ${top('2d', 3)[0]} ${top('2d', 3)[3]} ms, 3D ${top('centered', 3)[0]} ${top('centered', 3)[3]} ms`);
        assert.ok(await page.evaluate(() => AVWorld.journeyMapsHeld()) <= 12, 'maps are let go of');
      }
      assert.deepEqual(errors, [], `${size}: no page errors`); console.log(`  ${size} ok`); await context.close();
    }
    console.log('World areas browser: all checks passed');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
