#!/usr/bin/env node
// Serve the repo with python3 -m http.server 8765 first.
// The sister's story in play: Guard Holt on the road, the letter, the walking lesson after them, the cord once the rift is open, a postmark, the answer, and older saves.
// SHOTS=<dir> keeps pictures. ONLY=start|lesson|later (and WIDTH=390|844 for later) runs one part (they can run side by side).
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765', SHOTS = process.env.SHOTS, ONLY = process.env.ONLY;

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH, args: process.env.FLAT ? ['--disable-webgl'] : ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const open = async (width, height, hook = '') => {
    const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true }), errors = [];
    page.setDefaultTimeout(60000); page.on('pageerror', e => errors.push(e.message)); page.errors = errors;
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    if (hook) await page.route('**/js/game.js*', route => {
      const source = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8'), body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `${hook}; titleScreen();\n})();`);
      assert.notEqual(body, source, 'fixture installed'); return route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.AVUnbound && document.querySelector('[data-m="new"]'));
    page.shot = name => SHOTS ? page.screenshot({ path: path.join(SHOTS, `unbound_${width}_${name}.png`) }) : null;
    page.keys = () => page.evaluate(() => JSON.parse(localStorage.getItem('animevs_adventure_save_v1')).ws.keys);
    page.says = () => page.evaluate(() => { const d = __AVX.dialog; return d && { name: d.name, lines: d.lines }; });
    page.speech = () => page.waitForFunction(() => window.__AVX?.dialog);
    page.read = () => page.evaluate(() => { const d = __AVX.dialog; for (let i = 0; i < 40 && __AVX.dialog === d; i++) { __AVX.dialog.shown = 1e4; if (d.i === d.lines.length - 1 && d.choices?.at(-1).label === AVData.WORLD_HUD.talk.bye) { __AVX.finishDialog(); break; } __AVX.advanceDialog(); } }); // a conversation ends with Goodbye
    page.goal = () => page.evaluate(() => { __AVX.updateGoal(); return document.querySelector('.xgoal')?.innerText.replace(/\s+/g, ' '); });
    page.fits = sel => page.evaluate(sel => { const a = document.querySelector(sel).getBoundingClientRect(); return a.left >= 0 && a.right <= innerWidth + 1 && a.top >= 0 && a.bottom <= innerHeight + 1; }, sel);
    return page;
  };
  const create = async (page, last = '#go') => {
    await page.evaluate(() => { window.AVIntro = null; }); await page.click('[data-m="new"]'); await page.click('#create-path'); await page.click('#look-class');
    for (let i = 0; i < 6 && !await page.locator('#go').count(); i++) await page.click('#step-next');
    await page.click(last);
  };
  const skipFilm = async page => {
    await page.waitForFunction(() => window.AVFilm.run.now?.t > 0); await page.locator('.cine > .xskip').click();
    await page.waitForFunction(() => window.__AVX?.arriving); await page.locator('.cine > .xskip').click(); await page.waitForFunction(() => !__AVX.arriving && !document.querySelector('.cine'));
  };
  try {
    if (!ONLY || ONLY === 'start') {
      const page = await open(390, 844); await create(page); await skipFilm(page); await page.speech();
      assert.deepEqual(await page.evaluate(() => { const n = __AVX.npcs.find(n => n.name === 'Guard Holt'); return [n.x, n.y, n.dir]; }), [15, 18, 'down'], 'Holt is standing in the road');
      assert.match((await page.says()).lines[1], /red cord/); await page.waitForTimeout(2600); await page.shot('holt');
      await page.read(); assert.match(await page.goal(), /Find your sister/i); await page.waitForTimeout(900); await page.shot('goal');
      const post = await page.evaluate(() => { const o = __AVX.map.objs.find(o => o.examine === '0:mailbox'); return [o.x, o.y]; });
      assert(await page.evaluate(([x, y]) => __AVX.walkTo(x, y + 1), post), 'the mailbox can be walked to');
      await page.waitForFunction(([x, y]) => __AVX.p.x === x && __AVX.p.y === y + 1 && !__AVX.p.mv, post); await page.evaluate(() => { __AVX.p.dir = 'up'; }); await page.waitForTimeout(400); await page.shot('mailbox');
      await page.locator('.xa, .xact, [data-a]').first().tap().catch(() => {}); if (!await page.locator('.letter').count()) await page.keyboard.press('Space');
      await page.waitForSelector('.letter'); await page.waitForTimeout(500); await page.shot('letter'); assert(await page.fits('.letter'), 'the letter fits'); assert(await page.evaluate(() => document.activeElement.matches('.letter-keep')));
      await page.keyboard.press('Escape'); await page.speech(); assert.match((await page.says()).lines[1], /smith who swears he has a door/); await page.waitForTimeout(1500); await page.shot('plan'); await page.read();
      assert.doesNotMatch(await page.goal(), /sister/i, 'then the main story'); assert((await page.keys())['beat:unbound:letter']);
      await page.waitForFunction(() => { const n = __AVX.npcs.find(n => n.name === 'Guard Holt'); return Math.abs(n.x - n.home.x) + Math.abs(n.y - n.home.y) <= 2 && !n.path?.length; }, null, { timeout: 90000 });
      await page.reload(); await page.click('[data-m="cont"]'); await page.click('#create-path'); await page.waitForFunction(() => window.__AVX); await page.waitForTimeout(2500); assert.equal(await page.says(), null, 'nothing repeats on Continue');
      assert.deepEqual(page.errors, []); await page.close(); console.log('ok    new game: Holt, the letter, then the road north');
    }
    if (!ONLY || ONLY === 'lesson') {
      const page = await open(390, 844); await create(page, '#tutorial'); await page.waitForFunction(() => document.querySelector('#flee'));
      await page.waitForSelector('#flee', { state: 'attached' }); await page.evaluate(() => { document.querySelector('.meet button, .modal button')?.click(); document.querySelector('#flee').click(); });
      await skipFilm(page); await page.speech(); assert.equal((await page.says()).name, 'Guard Holt'); assert.equal(await page.locator('.xtutorial').count(), 0);
      await page.read(); await page.speech(); assert.match((await page.says()).name, /Guide/, 'the walking lesson follows him'); await page.read();
      await page.evaluate(() => { __AVX.npcs = __AVX.npcs.filter(n => n.name); }); // a tap on a tile with a chicken on it is a word with the chicken
      await page.waitForSelector('.xtutorial[data-phase="walk"]'); assert(await page.evaluate(() => __AVX.walkTo(12, 20))); await page.waitForSelector('.xtutorial[data-phase="talk"]');
      await page.evaluate(() => { const n = __AVX.npcs.find(n => n.name === 'Pip'), p = __AVX.p; Object.assign(n, { x: n.home.x, y: n.home.y, px: n.home.x, py: n.home.y, mv: null, wander: 0 }); /* he can stroll onto the unmarked parcel */ __AVX.path = []; p.mv = null; p.x = p.px = n.x; p.y = p.py = n.y + 1; __AVX.interact({ x: n.x, y: n.y }); });
      await page.speech(); assert.equal((await page.says()).name, 'Pip'); await page.read(); await page.waitForFunction(() => /Guide/.test(__AVX.dialog?.name)); await page.read(); await page.waitForSelector('.xtutorial[data-phase="go"]');
      await page.goal(); assert.match(await page.locator('.xtutorial').innerText(), /Find your sister.*mailbox/); await page.shot('lesson');
      await page.evaluate(() => { const o = __AVX.map.objs.find(o => o.examine === '0:mailbox'), p = __AVX.p; __AVX.path = []; p.mv = null; p.x = p.px = o.x; p.y = p.py = o.y + 1; __AVX.interact({ x: o.x, y: o.y }); });
      await page.click('.letter-keep'); await page.speech(); await page.read(); await page.goal(); assert.match(await page.locator('.xtutorial').innerText(), /next fight/, 'and then to the first fight');
      assert.deepEqual(page.errors, []); await page.close(); console.log('ok    tutorial: Holt, the lesson, the letter, the first fight');
    }
    if (!ONLY || ONLY === 'later') for (const [w, h] of [[390, 844], [844, 390]].filter(([w]) => !process.env.WIDTH || w === +process.env.WIDTH)) {
      const page = await open(w, h, `window.ubTest = { start(o) {
          S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true, level: o.level || 1 })); AVData.WORLD_HUD.flatView = true; /* the parked 2D view */ S.settings.viewMode = '2d'; if (o.cuts) S.settings.cutscenes = o.cuts;
          Object.assign(S.ws.keys, o.keys); Object.assign(S.progress, o.progress); S.world = { map: 'town:0', x: 9, y: 22, dir: 'up' }; save(); enterWorld(true); },
        go(map, x, y) { S.world = { map, x, y, dir: 'up' }; enterWorld(true); }, quests() { UI.qopen = { unbound: true }; hub('quests'); }, state: () => S, memory(u) { UB.meet(S, u); save(); },
        fight() { const spec = { type: 'stage', ri: 0, si: 0 }, enc = buildEncounter(spec), B = E.newBattle(partyChars().map(c => E.makeUnit(c, 'party')), enc.enemies); B.units[0].focusGains = {}; B.winner = 'party'; B.over = true; BT = { B, spec, enc }; endBattle(); } }`);
      const box = () => page.evaluate(() => { const o = __AVX.map.objs.find(o => o.examine === '0:mailbox'); __AVX.interact({ x: o.x, y: o.y }); });
      const K = Object.fromEntries(['origin', 'letter'].map(p => [`beat:unbound:${p}`, 1])), old = { 'beat:arrive:0': 1 };
      // the letter read and the rift there: the cord pulls once, and leads to a landmark's clue
      await page.evaluate(o => ubTest.start(o), { level: 6, keys: { ...old, ...K, [await page.evaluate(() => AVUniverseProgression.PORTAL_SCENE.key)]: 1 } });
      await page.speech(); assert.match((await page.says()).lines[0], /Old Arch/); await page.waitForTimeout(1500); await page.shot('cord'); await page.read();
      // was /sister/i: since 2027-01-02 the search is optional once the rift is open, so the pull speaks but the chip stays on the main story (the Bastion). It can still be picked.
      assert.doesNotMatch(await page.goal(), /sister/i); assert.match(await page.goal(), /empty chair/i);
      await page.click('.xgoal'); await page.waitForSelector('.goal-picker'); const row = page.locator('.goal-row', { hasText: 'Find your sister' });
      assert.match(await row.locator('small').innerText(), /^Optional · Naruto/, 'filed as optional in the picker'); await row.click(); assert.match(await page.goal(), /sister/i, 'and followed once picked');

      for (const u of ['Naruto', 'Demon Slayer', 'Solo Leveling', 'Souls']) {
        const at = await page.evaluate(u => { const l = AVWorldQuests.byUniverse.get(u).landmark; ubTest.go(l.map, l.x, l.y + 1); return [l.x, l.y]; }, u);
        await page.waitForFunction(() => window.__AVX && !__AVX.switchingView); await page.waitForTimeout(1100); if (await page.says()) await page.read();
        await page.evaluate(([x, y]) => { const p = __AVX.p; p.x = p.px = x; p.y = p.py = y + 1; __AVX.interact({ x, y }); }, at); await page.speech();
if (u === 'Naruto') await page.shot('postmark');
        // each postmark is a scene (js/sister_scenes.js; tools/test_sister_scenes_browser.cjs plays them all): read on, take the first reply, tap the prompts, win the fight
        for (let i = 0; i < 400 && !(await page.keys())[`beat:unbound:with:${u}`]; i++) { await page.evaluate(() => { if (document.querySelector('.prebattle')) { document.querySelector('.prebattle #x').click(); return ubTest.memory('Solo Leveling'); } const b = document.querySelector('.xact, .xreplies button'); if (b) b.click(); else if (__AVX?.dialog) { __AVX.dialog.shown = 1e4; __AVX.advanceDialog(); } }); await page.waitForTimeout(50); }
        assert((await page.keys())[`beat:unbound:${u}`], u); await page.waitForTimeout(300); if (await page.says()) await page.read();
        if (u === 'Demon Slayer') {
          assert.match(await page.locator('.memory-stage h2').innerText(), /How tall/i);
          await page.locator('.memory-skip').click();
        }
      }
      await page.evaluate(() => ubTest.go('town:0', 9, 22)); await page.waitForTimeout(600); await box(); await page.speech(); await page.evaluate(() => { __AVX.dialog.shown = 1e4; }); await page.waitForSelector('.xreplies button'); await page.shot('answer');
      await page.locator('.xreplies button').nth(1).click(); await page.speech(); assert.match((await page.says()).lines[1], /Come get me/); await page.read(); assert((await page.keys())['beat:unbound:come']);
      await page.evaluate(() => ubTest.quests()); await page.waitForSelector('.cord-notes li'); await page.waitForTimeout(300); await page.shot('quests');
      await page.click('[data-cord="letter"]'); assert(await page.fits('.letter'), 'the letter fits this screen'); await page.shot('letter_again'); await page.click('.letter-keep');
      await page.click('[data-cord="film"]'); await page.waitForFunction(() => AVFilm.run.now?.t > 0); await page.locator('.cine > .xskip').click(); await page.waitForSelector('.cord-notes'); await page.waitForFunction(() => !document.querySelector('.cine'));
      // a first Focus wakes a memory on the results page
      await page.evaluate(() => { ubTest.state().ws.keys['beat:unbound:focus'] = 0; ubTest.fight(); }); await page.waitForSelector('.result-story'); assert.match(await page.locator('.result-story').first().innerText(), /Find your Focus/); await page.waitForTimeout(500); await page.shot('memory');
      // an older save: the letter plays the night first; with cutscenes off it is told in words
      await page.reload(); await page.waitForFunction(() => window.ubTest && document.querySelector('[data-m]')); await page.evaluate(o => ubTest.start(o), { keys: old });
      await page.waitForTimeout(500); await page.evaluate(() => { AVFilm.run.now = null; }); await box(); await page.waitForFunction(() => AVFilm.run.now?.t > 0); await page.locator('.cine > .xskip').click(); await page.waitForSelector('.letter'); await page.waitForFunction(() => !document.querySelector('.cine')); assert.deepEqual(await page.evaluate(() => [__AVX.p.x, __AVX.p.y]), [9, 22]);
      await page.click('.letter-keep'); await page.read();
      await page.evaluate(o => ubTest.start(o), { keys: old, cuts: 'off' }); await page.waitForTimeout(500); await box(); await page.speech(); assert.match((await page.says()).lines[1], /summoning circle/); await page.read(); await page.waitForSelector('.letter');
      assert.deepEqual(page.errors, []); await page.close(); console.log(`ok    ${w}x${h}: the cord, four postmarks, the answer, the Quests tab, a memory and older saves`);
    }
    console.log('The Unbound passed.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
