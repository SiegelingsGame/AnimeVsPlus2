#!/usr/bin/env node
/* Fivegate courier route. Serve the repo on :8765. FIVEGATE_SCREENSHOTS
 * saves portrait captures. Setup alone uses a fixture. The progression checks walk via
 * Explorer, interact through the game's handlers and resume through the title screen. */
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const url = process.env.GAME_URL || 'http://127.0.0.1:8765';
const shots = process.env.FIVEGATE_SCREENSHOTS, home = 'journey:shinobi';
const id = key => key === 'shinobi' ? home : home + ':' + key;
const routes = [['rain','library'], ['sand','bath'], ['kite','caves'], ['ferry','lake'], ['log','bell']];
const passphrases = { library:'Ink', bath:'Steam', caves:'Flame', lake:'Ice', bell:'Echo' };
const areas = ['market', ...routes.flat(), 'proving'];
if (shots) fs.mkdirSync(shots, { recursive: true });

async function check(browser, width, height, view) {
  const size = width + 'x' + height, errors = [];
  const context = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  page.setDefaultTimeout(60000);
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
  await page.route('**/js/game.js*', route => {
    const source = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
    const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  window.courierTest = {
      start(map, view) {
        S = newState(E.createCharacter({name:'Nara', cls:'FIGHTER', element:'FIRE', isHero:true, level:1}));
        S.settings.cutscenes = 'off'; S.settings.viewMode = view;
        S.ws.gone['survey:gatewatch:deskduel'] = true;
        S.world = { map, ...WD.getMap(map).spawn, dir:'up' };
        save(); enterWorld(true);
      },
      state: () => S, saved: () => JSON.parse(localStorage.getItem(SAVE_KEY))
    }; titleScreen();\n})();`);
    assert.notEqual(body, source, 'courier fixture installed');
    return route.fulfill({ contentType: 'text/javascript', body });
  });
  const shot = async key => {
    if (!shots) return;
    if (key === 'marked' || key === 'complete') await page.waitForTimeout(600); // let the camera follow
    if (key === 'locked' || key === 'captain') {
      await page.waitForFunction(() => __AVX.dialog?.shown >= __AVX.dialog?.lines[__AVX.dialog.i].length);
    }
    await page.screenshot({ path: path.join(shots, size + '-' + key + '.png') });
  };
  const quiet = async () => page.evaluate(() => {
    const e = __AVX;
    for (let i = 0; i < 40 && e.dialog; i++) {
      const d = e.dialog;
      if (d.choices && d.i === d.lines.length - 1) throw Error('Unexpected choice: ' + d.lines.join(' '));
      d.shown = d.lines[d.i].length; e.advanceDialog();
    }
  });
  const settled = async key => {
    await page.waitForFunction(id => window.__AVX?.map.id === id && !__AVX.paused && !__AVX.switchingView, id(key));
    await page.waitForTimeout(850); // arrival dialogue waits 700ms
    await quiet();
    assert.equal(await page.evaluate(() => __AVX.viewMode), view, key + ': correct renderer');
    if (view === 'centered') assert.ok(await page.evaluate(() => __AVX.v3?.active), key + ': 3D is active');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), key + ': mobile fit');
    await page.waitForFunction(() => !document.querySelector('.toast'));
  };
  const start = async key => {
    await page.evaluate(([map, view]) => courierTest.start(map, view), [id(key), view]);
    await settled(key);
  };
  // Advance the normal movement clock in small steps on long approaches. This
  // retains collisions, warp triggers, save writes and pending interaction.
  const walk = async (act, key) => {
    const o = await page.evaluate(([act, key]) => {
      const e = __AVX, o = act === "captain" ? e.npcs.find(n=>n.id==="fivegate:captain") : e.objs.find(o => o.act === act && (!key || o.to === key));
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
    await walk('courier_gate', key); await quiet(); await settled(key);
    assert.equal(await page.evaluate(() => courierTest.saved().world.map), id(key));
  };
  const marked = [];
  const verify = async () => {
    const result = await page.evaluate(uids => {
      const s = courierTest.saved();
      return {
        saved: uids.every(uid => s.ws.gone[uid] && courierTest.state().ws.gone[uid]),
        gone: !__AVX.objs.some(o => uids.includes(o.uid)),
        prior: s.ws.gone['survey:gatewatch:deskduel'], wins: s.wins
      };
    }, marked);
    assert.deepEqual(result, { saved:true, gone:true, prior:true, wins:0 }, 'marks and earlier progress persist independently');
  };
  const answer = async (area, wrong) => {
    const index = await page.evaluate(phrase => {
      const e = __AVX, d = e.dialog;
      if (d?.choices?.length !== 2) throw Error('Expected exactly two delivery replies');
      while (d.i < d.lines.length - 1) { d.shown = d.lines[d.i].length; e.advanceDialog(); }
      d.shown = d.lines[d.i].length; e.tickDialog(0);
      return d.choices.findIndex(c => c.label.includes(phrase));
    }, passphrases[area]);
    assert.ok(index >= 0, area + ': passphrase offered');
    const replies = page.locator('.xreplies:not([hidden]) button');
    assert.equal(await replies.count(), 2);
    if (wrong) await shot('choice');
    await replies.nth(wrong ? 1 - index : index).tap();
    await quiet();
  };
  const mark = async area => {
    const {uid} = await walk('courier_mark');
    assert.ok(uid && !marked.includes(uid), 'unique courier mark');
    if (area === 'library') {
      await answer(area, true);
      assert.ok(await page.evaluate(uid => !courierTest.saved().ws.gone[uid] && !courierTest.state().ws.gone[uid]
        && __AVX.objs.some(o => o.uid === uid), uid), 'wrong passphrase leaves the delivery available');
      assert.equal((await walk('courier_mark')).uid, uid, 'retry the same delivery');
    }
    if (passphrases[area]) await answer(area, false);
    else await quiet();
    marked.push(uid);
    await verify();
  };
  const capture = async key => {
    const marks = await page.evaluate(() => __AVX.objs.filter(o => o.act === 'courier_mark').length);
    assert.equal(marks, key === 'market' ? 0 : 1, key + ': correct mark count');
    await shot(key);
  };
  const lock = async () => {
    const blocked = await walk('courier_gate', 'proving');
    assert.match(blocked.dialog, /10/, 'locked route explains the ten marks');
    await shot('locked'); await quiet();
    assert.equal(await page.evaluate(() => __AVX.map.id), id('market'));
    assert.equal(await page.evaluate(() => courierTest.saved().world.map), id('market'));
  };
  try {
    await page.goto(url, { waitUntil:'domcontentloaded' });
    await page.waitForFunction(() => window.courierTest);
    assert.deepEqual((await page.evaluate(() => AVFivegate.keys)).sort(), [...areas].sort());
    await start('shinobi'); await shot('shinobi');
    await gate('market'); await capture('market'); await lock();
    for (const [inner, outer] of routes) {
      await gate(inner); await capture(inner); await mark();
      if (inner === 'rain') {
        await shot('marked');
        await page.reload({ waitUntil:'domcontentloaded' });
        await page.locator('[data-m="cont"]').tap(); await settled(inner); await verify();
      }
      if (view === 'centered') {
        await gate('market');
        break;
      }
      await gate(outer); await capture(outer); await mark(outer);
      await gate(inner); await verify(); await gate('market');
      console.log(size, inner, outer, 'returned with', marked.length, 'marks');
    }
    if (view === '2d') {
      assert.equal(marked.length, 10);
      await gate('proving'); await capture('proving'); await mark(); await shot('complete');
      await gate('market');
    }
    await gate('shinobi'); await verify();
    assert.deepEqual(await page.evaluate(() => [__AVX.p.x, __AVX.p.y]), [51,39], 'Shinobi Lands return tile');
    const ending = await walk('captain');
    assert.match(ending.dialog,view==='2d'?/Every patrol made it home/:/Courier Practice/);
    await shot('captain'); await quiet();
    // The 2D run traverses every road. Start the remaining 3D views individually.
    if (view === 'centered') for (const key of areas.filter(k => !['market','rain'].includes(k))) {
      await start(key); await capture(key);
    }
    assert.deepEqual(errors, [], 'no uncaught errors');
    console.log(size, view, 'entry, lock, Continue, return and all twelve areas passed');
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
