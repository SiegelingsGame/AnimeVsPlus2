#!/usr/bin/env node
/* Gatewatch in the native adventure. Serve the repo on :8765. GATEWATCH_NATIVE_SCREENSHOTS
 * saves portrait captures. Setup alone uses a fixture. The progression checks walk via
 * Explorer, interact through the game's handlers and resume through the title screen. */
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const url = process.env.GAME_URL || 'http://127.0.0.1:8765';
const shots = process.env.GATEWATCH_NATIVE_SCREENSHOTS, prefix = 'journey:anime:';
if (shots) fs.mkdirSync(shots, { recursive: true });

async function check(browser, width, height, view) {
  const size = width + 'x' + height, errors = [];
  const context = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
  await page.route('**/js/game.js*', route => {
    const source = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
    const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  AVData.WORLD_HUD.flatView = true; // the parked 2D view
  window.surveyTest = {
      start(map, view, position) {
        S = newState(E.createCharacter({name:'Nara', cls:'FIGHTER', element:'FIRE', isHero:true, level:1}));
        S.settings.cutscenes = 'off'; S.settings.viewMode = view;
        S.ws.gone['journey:anime:hunterhq:dongsuk'] = true;
        S.world = { map, ...WD.getMap(map).spawn, ...position, dir:'up' };
        save(); enterWorld(true);
      },
      state: () => S, saved: () => JSON.parse(localStorage.getItem(SAVE_KEY))
    }; titleScreen();\n})();`);
    assert.notEqual(body, source, 'survey fixture installed');
    return route.fulfill({ contentType: 'text/javascript', body });
  });
  const shot = async key => {
    if (!shots) return;
    if (key === 'marked' || key === 'complete') await page.waitForTimeout(600); // let the camera follow
    if (key === 'locked' || key === 'plaza' || key === 'desk') {
      await page.waitForFunction(() => __AVX.dialog?.shown >= __AVX.dialog?.lines[__AVX.dialog.i].length);
    }
    await page.screenshot({ path: path.join(shots, size + '-' + key + '.png') });
  };
  const quiet = async () => page.evaluate(() => {
    const e = __AVX;
    for (let i = 0; i < 40 && e.dialog; i++) {
      const d = e.dialog;
      if (d.choices && d.i === d.lines.length - 1 && d.choices?.at(-1).label === AVData.WORLD_HUD.talk.bye) { e.finishDialog(); break; } // a conversation's own menu
      if (d.choices && d.i === d.lines.length - 1) throw Error('Unexpected choice: ' + d.lines.join(' '));
      d.shown = d.lines[d.i].length; e.advanceDialog();
    }
  });
  const settled = async key => {
    await page.waitForFunction(id => window.__AVX?.map.id === id && !__AVX.paused && !__AVX.switchingView, prefix + key);
    await page.waitForTimeout(850); // arrival dialogue waits 700ms
    await quiet();
    assert.equal(await page.evaluate(() => __AVX.viewMode), view, key + ': correct renderer');
    if (view === 'centered') assert.ok(await page.evaluate(() => __AVX.v3?.active), key + ': 3D is active');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), key + ': mobile fit');
    await page.waitForFunction(() => !document.querySelector('.toast'));
  };
  const start = async key => {
    await page.evaluate(([map, view]) => surveyTest.start(map, view), [prefix + key, view]);
    await settled(key);
  };
  // Advance the normal movement clock in small steps on long approaches. This
  // retains collisions, warp triggers, save writes and pending interaction.
  const walk = async (act, key) => {
    const o = await page.evaluate(([act, key]) => {
      const e = __AVX, o = act === 'desk' ? e.npcs.find(n => n.id === 'survey:desk')
        : e.objs.find(o => o.act === act && (!key || o.to === key || o.beacon === key));
      if (!o) throw Error('Missing ' + act + ' ' + key + ' on ' + e.map.id);
      e.walkTo(o.x, o.y);
      if (!e.pendingInteract && !e.dialog && !e.paused) throw Error('No interaction path to ' + act + ' ' + key + ' on ' + e.map.id);
      for (let i = 0; i < 3000 && !e.dialog && !e.paused && (e.path.length || e.pendingInteract); i++) e.movePlayer(50);
      if (e.path.length || e.pendingInteract) throw Error('Incomplete path to ' + act + ' ' + key);
      return { uid:o.uid, x:o.x, y:o.y, dialog:e.dialog?.lines.join(' ') || '' };
    }, [act, key]);
    return o;
  };
  const gate = async key => {
    await walk('survey_gate', key); await quiet(); await settled(key);
    assert.equal(await page.evaluate(() => surveyTest.saved().world.map), prefix + key);
  };
  const mark = async () => {
    const old = await page.evaluate(() => AVGatewatch.count(surveyTest.state()));
    const o = await walk('survey_beacon'); await quiet();
    assert.match(o.uid, /^survey:/);
    const saved = await page.evaluate(uid => {
      const s = surveyTest.saved();
      return [AVGatewatch.count(s), !!s.ws.gone[uid], __AVX.objs.some(o => o.uid === uid), s.wins];
    }, o.uid);
    assert.deepEqual(saved, [old + 1, true, false, 0], 'exactly one mark, no battle wins');
    return o.uid;
  };
  const survey = async key => {
    await gate(key);
    const remaining = await page.evaluate(() => __AVX.objs.filter(o => o.act === 'survey_beacon').length);
    for (let i = 0; i < remaining; i++) {
      if (shots && key === 'barracks' && i === remaining - 1) await page.waitForFunction(() => !document.querySelector('.toast'));
      await mark();
    }
    console.log(size, key, 'surveyed');
  };
  const ascend = async () => {
    await gate('tower');
    // Each pair of stairs has a forward and return warp. The final single
    // warp is the shortcut home, so take the Barracks gate instead.
    const stairs = await page.evaluate(() => AVGatewatch.maps.tower.jumps.slice(0, -1).filter((_, i) => i % 2 === 0));
    assert.equal(stairs.length, 6);
    for (const [x,y,tx,ty] of stairs) {
      await page.evaluate(([x,y]) => {
        const e = __AVX;
        e.walkTo(x, y);
        for (let i = 0; i < 3000 && !e.paused && e.path.length; i++) e.movePlayer(50);
        if (e.p.x !== x || e.p.y !== y) throw Error('Could not reach stair ' + [x,y]);
      }, [x,y]);
      await page.waitForFunction(([tx,ty]) => !__AVX.paused && __AVX.p.x === tx && __AVX.p.y === ty, [tx,ty]);
      await mark();
    }
  };
  try {
    await page.goto(url, { waitUntil:'domcontentloaded' });
    await page.waitForFunction(() => window.surveyTest);
    await start('hunterhq'); await shot('hunterhq');
    await gate('gatewatch'); await shot('gatewatch');
    const lock = await walk('survey_gate', 'tower');
    assert.match(lock.dialog, /24/, 'Tower explains its lock');
    await shot('locked'); await quiet();
    assert.equal(await page.evaluate(() => __AVX.map.id), prefix + 'gatewatch');
    const uid = await mark(); await shot('marked');
    await page.reload({ waitUntil:'domcontentloaded' });
    await page.locator('[data-m="cont"]').tap(); await page.click('#create-path'); await settled('gatewatch');
    assert.deepEqual(await page.evaluate(uid => {
      const s = surveyTest.state();
      return [AVGatewatch.count(s), s.ws.gone['journey:anime:hunterhq:dongsuk'], __AVX.objs.some(o => o.uid === uid), s.wins];
    }, uid), [1, true, false, 0], 'Continue restores the survey and earlier progress independently');
    if (view === '2d') {
      await mark(); await mark();
      const note = await walk('survey_note');
      assert.ok(note.dialog.length, 'field note opens'); await shot('plaza'); await quiet();
      await gate('rustyard'); await mark(); await mark();
      await gate('gatewatch');
      assert.equal(await page.evaluate(() => AVGatewatch.count(surveyTest.state())), 5, 'five local marks open Coldwell');
      await survey('coldwell'); await survey('hive');
      assert.match((await walk('survey_gate', 'pipeworks')).dialog, /seal/i); await quiet();
      await gate('coldwell'); await gate('gatewatch');
      for (const key of ['pipeworks', 'fernlight', 'rustyard', 'emberworks', 'sandglass']) {
        await survey(key); await gate('gatewatch');
      }
      await ascend(); await survey('barracks');
      assert.equal(await page.evaluate(() => AVGatewatch.count(surveyTest.saved())), 52, 'all marks saved');
      await shot('complete');
      await gate('emberworks'); await gate('gatewatch');
    }
    await gate('hunterhq');
    assert.deepEqual(await page.evaluate(() => [__AVX.p.x, __AVX.p.y]), [19,24], 'HQ return landing');
    const desk = await walk('desk');
    assert.match(desk.dialog, view === '2d' ? /All 52 lights.*constellation/ : /1 of 52 signals/, 'desk recognises survey progress');
    await shot('desk'); await quiet();
    // Separate fresh starts only for checking every map renderer.
    await page.evaluate(([map,view]) => surveyTest.start(map,view,{x:29,y:26}), [prefix+'gatewatch',view]);
    await settled('gatewatch'); await shot('crossing');
    const all = await page.evaluate(() => Object.keys(AVGatewatch.maps));
    assert.equal(all.length, 10);
    for (const key of all.filter(k => k !== 'gatewatch')) {
      await start(key);
      assert.equal(await page.evaluate(() => __AVX.objs.filter(o => o.act === 'survey_beacon').length),
        await page.evaluate(k => AVGatewatch.maps[k].beacons.length, key), key + ': all beacons present');
      await shot(key);
    }
    assert.deepEqual(errors, [], 'no uncaught errors');
    console.log(size + ' ' + view + ': gates, marks, reload, return and ten maps passed');
  } catch (error) {
    await shot('failed');
    console.error(size, await page.evaluate(() => ({ map:window.__AVX?.map.id, dialog:window.__AVX?.dialog?.lines })), errors);
    throw error;
  } finally { await context.close(); }
}

(async () => {
  const browser = await chromium.launch({ headless:true, executablePath:process.env.CHROMIUM_PATH, args:['--use-gl=swiftshader', '--ignore-gpu-blocklist'] });
  try {
    await check(browser, 390, 844, '2d');
    await check(browser, 375, 667, 'centered');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
