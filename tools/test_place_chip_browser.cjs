#!/usr/bin/env node
/* The place chip (.xplace): what you can use from here, as a card under the goal chip. Five screen sizes, 2D, 3D and first
 * person, parties of one to three: it must fit, meet no other HUD part and never cover the player. Then what it says and does.
 * Serve the repo with python3 -m http.server 8765 first. SHOTS=dir saves pictures. ONLY=390x844 runs one size. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';
const SHOTS = process.env.SHOTS;
// The round buttons as they were before the chip: left, top, width, height. They must not move or change.
const ROUND = {
  '390x844': {".xview":"194 758 56 56 rgb(255, 224, 102) rgb(42, 15, 74) 0px 3px 0px 0px, rgba(0, 0, 0, 0.3) 0px 6px 14px 0px",".xbag":"212 697 56 56 rgb(255, 224, 102) rgb(42, 15, 74) 0px 3px 0px 0px, rgba(0, 0, 0, 0.3) 0px 6px 14px 0px",".xmenu":"260 656 56 56 rgb(255, 224, 102) rgb(42, 15, 74) 0px 3px 0px 0px, rgba(0, 0, 0, 0.3) 0px 6px 14px 0px",".xset":"324 647 56 56 rgb(255, 224, 102) rgb(42, 15, 74) 0px 3px 0px 0px, rgba(0, 0, 0, 0.3) 0px 6px 14px 0px",".xa":"292 744 84 84 rgba(0, 0, 0, 0) rgb(42, 15, 74) 0px 5px 0px 0px, rgba(255, 255, 255, 0.35) 0px 0px 0px 3px inset, rgba(0, 0, 0, 0.35) 0px 10px 22px 0px"},
  '375x667': {".xview":"179 581 56 56 rgb(255, 224, 102) rgb(42, 15, 74) 0px 3px 0px 0px, rgba(0, 0, 0, 0.3) 0px 6px 14px 0px",".xbag":"197 520 56 56 rgb(255, 224, 102) rgb(42, 15, 74) 0px 3px 0px 0px, rgba(0, 0, 0, 0.3) 0px 6px 14px 0px",".xmenu":"245 479 56 56 rgb(255, 224, 102) rgb(42, 15, 74) 0px 3px 0px 0px, rgba(0, 0, 0, 0.3) 0px 6px 14px 0px",".xset":"309 470 56 56 rgb(255, 224, 102) rgb(42, 15, 74) 0px 3px 0px 0px, rgba(0, 0, 0, 0.3) 0px 6px 14px 0px",".xa":"277 567 84 84 rgba(0, 0, 0, 0) rgb(42, 15, 74) 0px 5px 0px 0px, rgba(255, 255, 255, 0.35) 0px 0px 0px 3px inset, rgba(0, 0, 0, 0.35) 0px 10px 22px 0px"},
  '844x390': {".xview":"681 317 46 46 rgb(255, 224, 102) rgb(42, 15, 74) 0px 3px 0px 0px, rgba(0, 0, 0, 0.3) 0px 6px 14px 0px",".xbag":"696 267 46 46 rgb(255, 224, 102) rgb(42, 15, 74) 0px 3px 0px 0px, rgba(0, 0, 0, 0.3) 0px 6px 14px 0px",".xmenu":"735 233 46 46 rgb(255, 224, 102) rgb(42, 15, 74) 0px 3px 0px 0px, rgba(0, 0, 0, 0.3) 0px 6px 14px 0px",".xset":"787 226 46 46 rgb(255, 224, 102) rgb(42, 15, 74) 0px 3px 0px 0px, rgba(0, 0, 0, 0.3) 0px 6px 14px 0px",".xa":"761 305 69 69 rgba(0, 0, 0, 0) rgb(42, 15, 74) 0px 5px 0px 0px, rgba(255, 255, 255, 0.35) 0px 0px 0px 3px inset, rgba(0, 0, 0, 0.35) 0px 10px 22px 0px"},
  '360x640': {".xview":"164 554 56 56 rgb(255, 224, 102) rgb(42, 15, 74) 0px 3px 0px 0px, rgba(0, 0, 0, 0.3) 0px 6px 14px 0px",".xbag":"182 493 56 56 rgb(255, 224, 102) rgb(42, 15, 74) 0px 3px 0px 0px, rgba(0, 0, 0, 0.3) 0px 6px 14px 0px",".xmenu":"230 452 56 56 rgb(255, 224, 102) rgb(42, 15, 74) 0px 3px 0px 0px, rgba(0, 0, 0, 0.3) 0px 6px 14px 0px",".xset":"294 443 56 56 rgb(255, 224, 102) rgb(42, 15, 74) 0px 3px 0px 0px, rgba(0, 0, 0, 0.3) 0px 6px 14px 0px",".xa":"262 540 84 84 rgba(0, 0, 0, 0) rgb(42, 15, 74) 0px 5px 0px 0px, rgba(255, 255, 255, 0.35) 0px 0px 0px 3px inset, rgba(0, 0, 0, 0.35) 0px 10px 22px 0px"},
  '320x568': {".xview":"124 482 56 56 rgb(255, 224, 102) rgb(42, 15, 74) 0px 3px 0px 0px, rgba(0, 0, 0, 0.3) 0px 6px 14px 0px",".xbag":"142 421 56 56 rgb(255, 224, 102) rgb(42, 15, 74) 0px 3px 0px 0px, rgba(0, 0, 0, 0.3) 0px 6px 14px 0px",".xmenu":"190 380 56 56 rgb(255, 224, 102) rgb(42, 15, 74) 0px 3px 0px 0px, rgba(0, 0, 0, 0.3) 0px 6px 14px 0px",".xset":"254 371 56 56 rgb(255, 224, 102) rgb(42, 15, 74) 0px 3px 0px 0px, rgba(0, 0, 0, 0.3) 0px 6px 14px 0px",".xa":"222 468 84 84 rgba(0, 0, 0, 0) rgb(42, 15, 74) 0px 5px 0px 0px, rgba(255, 255, 255, 0.35) 0px 0px 0px 3px inset, rgba(0, 0, 0, 0.35) 0px 10px 22px 0px"},
};

(async () => {
  // Two screen sizes at a time, each in its own browser: one after another they outlast the deploy check's time limit.
  const sizes = [[390, 844], [375, 667], [844, 390], [360, 640], [320, 568]];
  const checkSize = async ([width, height]) => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    {
      const size = `${width}x${height}`; if (process.env.ONLY && process.env.ONLY !== size) return;
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
      const page = await context.newPage(), errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      await page.route('**/js/game.js*', route => {
        const source = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
        const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  window.townTest = {
          start(map, o = {}) {
            S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true }));
            for (let i = 1; i < (o.party || 1); i++) { const c = E.createCharacter({ name: 'Companion Number ' + i, cls: 'MAGE', element: 'ICE' }); S.roster.push(c); S.party.push(c.id); }
            S.settings.viewMode = o.view || '2d'; S.settings.cutscenes = 'off';
            Object.assign(S.progress, o.progress); Object.assign(S.quests, o.quests); Object.assign(S.ws.keys, o.keys); if (o.follow) S.follow = o.follow;
            const { x, y } = WD.getMap(map).spawn; S.world = { map, x: o.x ?? x, y: o.y ?? y, dir: 'up' }; save(); enterWorld(true);
          },
          opening() { openingDue = true; playOpening(__AVX); },
          state: () => S,
          load(old) { S = migrate(old); enterWorld(true); },
          fresh: () => JSON.parse(JSON.stringify(newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true })))),
          complete: completeWillowmereObjective,
          winQuestFight(id, index) {
            const q = WQ.quests[id], ri = WQ.givers[q.giver].region;
            const spec = { type: 'willowmere', id, index, ri }, enc = buildEncounter(spec);
            const B = E.newBattle(partyChars().map(c => E.makeUnit(c, 'party')), enc.enemies);
            B.winner = 'party'; B.over = true;
            closeModal(); BT = { B, spec, enc }; endBattle(); closeModal();
            S.world = { map: 'town:' + ri, ...WD.getMap('town:' + ri).spawn, dir: 'up' }; enterWorld(true);
          },
        }; titleScreen();\n})();`);
        assert.notEqual(body, source, 'fixture installed');
        return route.fulfill({ contentType: 'text/javascript', body });
      });
      const start = async (map, o = {}) => {
        await page.evaluate(([m, opts]) => townTest.start(m, opts), [map, o]);
        await page.waitForFunction(id => window.__AVX?.map.id === id && !__AVX.switchingView && !__AVX.paused, map);
        await page.waitForTimeout(300);
      };
      if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
      const shot = async name => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${size}-${name}.png`) }); };
      const stand = (x, y, dir = 'up') => page.evaluate(([x, y, dir]) => { const p = __AVX.p; Object.assign(p, { x, y, px: x, py: y, mv: null, dir }); __AVX.path = []; }, [x, y, dir]);
      const chip = page.locator('.xplace'), shown = () => page.waitForFunction(() => !document.querySelector('.xplace').hidden && !document.querySelector('.xplace').getAnimations().length, null, { timeout: 15000 });
      const gone = () => page.waitForFunction(() => document.querySelector('.xplace').hidden, null, { timeout: 15000 });
      const says = () => page.evaluate(() => { const c = document.querySelector('.xplace'), t = s => c.querySelector(s).textContent; return [t('i'), t('b'), t('small'), t('em'), c.getAttribute('aria-label'), c.getAttribute('aria-keyshortcuts')]; });
      const layout = () => page.evaluate(() => {
        const box = el => { const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; }, hud = {};
        for (const s of ['.xloc', '.xparty', '.xgold', '.xmini', '.xgoal', '.xa', '.xview', '.xbag', '.xmenu', '.xset', '.xstick-base']) { const el = document.querySelector(s); if (el && !el.hidden && el.getBoundingClientRect().width) hud[s] = box(el); }
        const c = document.querySelector('.xplace'), name = c.querySelector('b'), style = getComputedStyle(c);
        return { chip: box(c), hud, folded: document.querySelector('.xgoal').classList.contains('fold'), cut: name.scrollWidth > name.clientWidth, back: style.backgroundColor, radius: style.borderRadius };
      });
      const round = () => page.evaluate(() => Object.fromEntries(['.xview', '.xbag', '.xmenu', '.xset', '.xa'].map(s => {
        const el = document.querySelector(s), r = el.getBoundingClientRect(), c = getComputedStyle(el); return [s, [r.left, r.top, r.width, r.height].map(v => Math.round(v)).join(' ') + ` ${c.backgroundColor} ${c.boxShadow}`];
      })));
      const over = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 0.5 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 0.5;
      const fits = async (at, { whole = true } = {}) => {
        const { chip: c, hud, folded, cut, back } = await layout(), low = width > height;
        for (const [s, r] of Object.entries(hud)) assert(!over(c, r), `${at}: the chip meets ${s} ${JSON.stringify([c, r])}`);
        assert(c.l >= 0 && c.r <= width && c.b <= height, `${at}: it is on screen`);
        assert.equal(Math.round(c.b - c.t), 46, `${at}: 46 px high`); assert(c.r - c.l <= (low ? 236 : 270) + 0.5, `${at}: not too wide`);
        assert(!over(c, { l: width * 0.4, r: width * 0.6, t: height * 0.42, b: height * 0.68 }), `${at}: it leaves the player clear`);
        assert.notEqual(back, 'rgba(0, 0, 0, 0)');
        if (whole) assert(!cut, `${at}: the name is whole`);
        const g = hud['.xgoal']; if (g) assert(folded ? Math.abs(c.l - g.r - 8) < 1 && Math.abs(c.t - g.t) < 1 : c.t >= g.b + 7.5, `${at}: it stands by the goal chip`);
      };

      await page.goto(URL, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.townTest);
      const goal = { quests: { 'one-hour-apart': { visited: [], done: false } }, follow: 'quest:one-hour-apart' };
      for (const view of ['2d', 'centered', 'first']) for (const party of [1, 2, 3]) {
        const at = `${size} ${view} party of ${party}`;
        await start('world', { party, view, ...goal, x: 257, y: 320 });
        assert.equal(await page.evaluate(() => __AVX.viewMode), view);
        await shown(); await fits(at); await shot(`${view}-${party}`);
        assert.deepEqual(await says(), ['⌂', 'Willowmere', 'Town · safe', 'Enter', 'Enter Willowmere. Town · safe', 'Enter']);
        const before = await round(); if (ROUND[size] && view === '2d') assert.deepEqual(before, ROUND[size], `${at}: the round buttons are as they were`);
        await stand(257, 330); await gone(); assert(!(await layout()).folded, `${at}: the goal chip opens again`); assert.deepEqual(await round(), before, `${at}: the round buttons do not move`);
        if (party !== 2) { // the longest town name, a made-up long name, and no goal to stand by
          const spot = await page.evaluate(() => AVWorld.overworld().pois.find((p, i) => AVWorld.TOWNS[i].name === 'Starfall Sanctum').town); await stand(...spot); await shown(); await fits(`${at} Starfall Sanctum`, { whole: width > 320 });
          await page.evaluate(() => { __AVX.nearbyLadder = () => ({ x: __AVX.p.x, y: __AVX.p.y, climb: 'down', name: 'The Twenty-Third Undercellar' }); });
          await page.waitForFunction(() => /Undercellar/.test(document.querySelector('.xplace').textContent)); await page.waitForTimeout(200); await fits(`${at} long name`, { whole: false }); await shot(`${view}-${party}-long`);
          await page.evaluate(() => { delete __AVX.nearbyLadder; __AVX.goalWas = __AVX.o.goal; __AVX.o.goal = () => null; __AVX.updateGoal(); }); await page.waitForTimeout(250); await fits(`${at} no goal`, { whole: false });
          await page.evaluate(() => { __AVX.o.goal = __AVX.goalWas; });
        }
      }

      // ---- when it hides: the place banner, dialogue, the map; and a save from before the chip
      await start('world', { ...goal, x: 257, y: 320 }); await shown();
      await page.evaluate(() => __AVX.banner('Somewhere', 'Else')); await gone(); await shown();
      await page.evaluate(() => __AVX.say ? __AVX.say('Nadia', ['Hello.']) : (__AVX.dialog = { name: 'Nadia', lines: ['Hello.'], i: 0, shown: 0 })); await gone();
      await page.evaluate(() => { for (let i = 0; i < 6 && __AVX.dialog; i++) { __AVX.dialog.shown = 99; __AVX.advanceDialog(); } __AVX.dialog = null; }); await shown();
      await page.evaluate(() => __AVX.setMapMode('world')); await gone(); await page.evaluate(() => __AVX.toggleMap(false)); await shown();
      await page.evaluate(() => { const s = JSON.parse(JSON.stringify(townTest.state())); s.world.dismissedTown = 0; townTest.load(s); });
      await page.waitForFunction(() => window.__AVX && !__AVX.paused); await shown();
      assert(!('dismissedTown' in await page.evaluate(() => __AVX.state())), 'the old field is not written again');
      // a tap in the middle of the chip reaches it, and enters the town once
      const count = () => page.evaluate(() => { window.entered = 0; const go = __AVX.warpTo; __AVX.warpTo = function (w) { window.entered++; return go.call(this, w); }; });
      const inTown = async how => { await page.waitForFunction(() => __AVX.map.id === 'town:0'); assert.equal(await page.evaluate(() => window.entered), 1, `${how}: enters once`); };
      await count(); await chip.click(); await inTown('tap');
      await start('world', { ...goal, x: 257, y: 320 }); await shown(); await count(); await page.keyboard.press('Enter'); await inTown('Enter');
      await start('world', { ...goal, x: 257, y: 320 }); await shown(); await count(); await chip.focus(); await page.keyboard.press('Enter'); await inTown('Enter on the chip');
      await start('world', { ...goal, x: 257, y: 320 }); await shown(); await count(); await page.locator('.xa').click(); await page.waitForTimeout(500);
      assert.equal(await page.evaluate(() => window.entered), 0, 'A only talks and looks, as before');

      // ---- the other things it can offer
      const rungs = await page.evaluate(() => AVWorld.getMap('cave:inn_cellar').ladders.map(({ x, y, name, climb }) => ({ x, y, name, climb })));
      const hatch = await page.evaluate(() => { const { x, y } = AVWorld.overworld().ladders.find(l => l.discovery); return { x, y }; });
      const l = rungs[0]; await start('cave:inn_cellar', { ...goal, x: l.x, y: l.y }); await shown(); await fits(`${size} ladder`);
      assert.deepEqual((await says()).slice(0, 4), [l.climb === 'down' ? '↓' : '↑', l.name, `Ladder ${l.climb}`, 'Climb']); await shot('ladder');
      await chip.click(); await page.waitForFunction(() => __AVX.map.id !== 'cave:inn_cellar' && !__AVX.paused);
      await start('world', { ...goal, ...hatch }); await page.waitForTimeout(3500); assert(!/hatch/.test((await says()).join()), 'a hidden hatch is not given away');
      await start('world', { ...goal, view: 'first', ...hatch }); await shown(); await fits(`${size} hatch`);
      assert.deepEqual((await says()).slice(0, 4), ['?', 'Survey hatch', 'Something is under it', 'Inspect']); await shot('hatch');
      await start('town:1', goal); const stone = await page.evaluate(() => __AVX.map.waystone.arrive); await stand(stone.x, stone.y); await shown(); await fits(`${size} waystone`);
      assert.deepEqual((await says()).slice(0, 4), ['✦', 'Waystone', 'To towns you know', 'Use']); await shot('waystone');
      assert.equal(await page.locator('.xtown, .xladder').count(), 0, 'the old popup and button are gone');
      // a story battle: from behind its tent, a tap on the tent, on the chip or A opens the same fight (a new player got stuck here)
      const site = await page.evaluate(() => AVWorld.overworld().pois[0].stages[0]), fight = page.locator('#modal-root .prebattle-body');
      const opens = async how => { await fight.waitFor({ timeout: 30000 }).catch(() => { throw Error(`${size}: ${how} did not open the fight`); }); assert.match(await fight.textContent(), /Road Ambush/, how); await page.locator('#modal-root button', { hasText: 'Cancel' }).click(); };
      for (const view of ['2d', 'centered']) for (const how of ['tent', 'chip', 'A']) {
        await start('world', { ...goal, view, x: site[0], y: site[1] - 2 }); await page.evaluate(() => { __AVX.updateBattleWarning = () => {}; }); await shown();
        assert.deepEqual((await says()).slice(0, 4), ['⚔', 'Road Ambush', 'Battle · Lv 1', 'Fight'], `${view} ${how}`);
        if (how === 'chip') { await fits(`${size} ${view} stage`); await shot(`stage-${view}`); await chip.click(); }
        else if (how === 'A') await page.locator('.xa').click();
        else await page.touchscreen.tap(...await page.evaluate(([x, y]) => { // the middle of the tent, which is drawn over the ground behind it
          const X = __AVX, r = X.canvas.getBoundingClientRect(); if (X.v3?.active) { const at = X.v3.projectMarker(x, y - 1, 0.8); return [r.left + at.x, r.top + at.y]; }
          const k = X.scale * r.width / X.canvas.width; return [r.left + ((x + 0.5) * 16 - X.cam.x) * k, r.top + ((y - 1.5) * 12 - X.cam.y) * k];
        }, site));
        await opens(`${view} ${how}`);
      }
      assert.deepEqual(errors, [], `${size}: no page errors`); console.log(`ok ${size}`); await context.close();
    }
  } finally { await browser.close(); }
  };
  const worker = async () => { while (sizes.length) await checkSize(sizes.shift()); };
  await Promise.all([worker(), worker()]);
  console.log('Place chip checks passed.');
})().catch(e => { console.error(e); process.exit(1); });
