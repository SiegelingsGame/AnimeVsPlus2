#!/usr/bin/env node
// Serve the repo with python3 -m http.server 8765 first.
// The reunion in play: the Orrery, the first film, a real start of the fight, losing and trying again, winning, the second film, the walk home, and afterwards.
// SHOTS=<dir> keeps pictures. ONLY=play|quiet and WIDTH=390|844 (for play) run one part; they can run side by side.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765', SHOTS = process.env.SHOTS, ONLY = process.env.ONLY;
const HOOK = `window.ruTest = { start(cutscenes) {
    S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true, level: 35 })); for (const r of ['kaede', 'brakk']) grantRecruit(r); for (const id of S.recruited) delete S.ws.keys[introKey(id)]; S.settings.cutscenes = cutscenes; if (${!!process.env.FLAT}) { AVData.WORLD_HUD.flatView = true; S.settings.viewMode = '2d'; } openingDue = false;
    for (const r of D.REGIONS) S.progress[r.id] = r.stages.length; S.finished = true;
    for (const p of ['origin', 'letter', 'pull', 'come', 'focus', 'resolve', 'summon', ...UB.postmarks]) UB.remember(S, p);
    for (const b of TL.beats) S.ws.keys[TL.beatKey(b.id)] = 1; S.ws.keys[P.PORTAL_SCENE.key] = 1; S.gold = 1000; S.wins = 9;
    S.world = { map: 'town:5', x: 15, y: 11, dir: 'up' }; save(); enterWorld(true); },
  battle: () => BT && { type: BT.spec.type, foe: BT.enc.enemies[0], units: BT.B.units.length }, end(win) { const B = BT.B; clearTimeout(BT.timer); BT.victoryShown = true; B.winner = win ? 'party' : 'enemy'; B.over = true; endBattle(); },
  go(map, x, y) { S.world = { map, x, y, dir: 'up' }; S.roster.forEach(c => { c.hp = null; }); enterWorld(true); }, quests() { UI.qopen = { unbound: true }; hub('quests'); }, state: () => S }`;

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH, args: process.env.FLAT ? ['--disable-webgl'] : ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const open = async (width, height) => {
    const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true }), errors = page.errors = [];
    page.setDefaultTimeout(45000); page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await page.route('**/js/game.js*', route => {
      const source = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8'), body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `${HOOK}; titleScreen();\n})();`);
      assert.notEqual(body, source, 'fixture installed'); return route.fulfill({ contentType: 'text/javascript', body });
    });
    await page.goto(URL, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.ruTest && document.querySelector('[data-m]'));
    page.shot = name => SHOTS ? page.screenshot({ path: path.join(SHOTS, `reunion_${width}_${name}.png`) }) : null;
    page.has = part => page.evaluate(p => !!JSON.parse(localStorage.getItem('animevs_adventure_save_v1')).ws.keys['beat:unbound:' + p], part);
    page.says = () => page.evaluate(() => { const d = window.__AVX?.dialog; /* no world for a moment while the fight opens */ return d && { name: d.name, lines: d.lines }; });
    page.speech = () => page.waitForFunction(() => window.__AVX?.dialog);
    page.read = () => page.evaluate(() => { const d = __AVX.dialog; for (let i = 0; i < 40 && __AVX.dialog === d; i++) { d.shown = 1e4; if (d.i === d.lines.length - 1 && d.choices?.at(-1).label === AVData.WORLD_HUD.talk.bye) { __AVX.finishDialog(); break; } __AVX.advanceDialog(); } }); // a conversation ends with Goodbye
    page.orrery = async label => {
      await page.waitForFunction(() => window.__AVX?.map.id === 'town:5' && !__AVX.switchingView); await page.evaluate(() => { const o = __AVX.map.objs.find(o => o.examine === '5:landmark'); __AVX.interact({ x: o.x, y: o.y }); }); await page.speech();
      const said = await page.says(); await page.evaluate(() => { const d = __AVX.dialog; for (let i = 0; i < 20 && document.querySelector('.xreplies').hidden; i++) { d.shown = 1e4; __AVX.advanceDialog(); } });
      await page.waitForSelector('.xreplies button'); if (label) { if (label !== 'Not yet') await page.shot(label.replace(/ /g, '_')); await page.locator('.xreplies button', { hasText: label }).click(); } return said;
    };
    page.reveal = async () => {
      const choose = async label => {
        await page.speech();
        await page.evaluate(() => { const d = __AVX.dialog; for (let i = 0; i < 20 && document.querySelector('.xreplies').hidden; i++) { d.shown = 1e4; __AVX.advanceDialog(); } });
        await page.locator('.xreplies button', { hasText: label }).click();
      };
      for (const title of [/one who called/i, /empty chair/i]) {
        assert.match(await page.locator('.memory-stage h2').textContent(), title);
        await page.locator('.memory-skip').click();
        await choose('Keep going');
      }
      await choose('Listen to the others');
      await page.locator('[data-voice="kaede"]').click();
      await page.getByText('Back to the others', {exact:true}).click();
      await page.locator('[data-leave]').click();
    };
    page.fight = async () => { await page.waitForFunction(() => ruTest.battle()?.type === 'sister'); await page.waitForFunction(() => { document.querySelector('.cutscene')?.click(); return !document.querySelector('.cutscene'); }); return page.evaluate(() => ruTest.battle()); };
    page.film = async at => { await page.waitForFunction(() => AVFilm.run.now?.t > 0); if (at) await page.shot(at); await page.locator('.cine > .xskip').click(); await page.evaluate(() => { AVFilm.run.now = null; }); };
    page.results = async label => { // page through the results, picking the first move whenever a level offers one
      for (let i = 0; i < 40; i++) {
        const last = page.locator('.battle-results #x'); if (await last.count()) { assert.match(await last.innerText(), label); return last.click(); }
        await page.evaluate(() => { document.querySelector('.battle-results [data-path]:not(.on), .battle-results [data-choice]:not(.on)')?.click(); document.querySelector('.battle-results :is(#result-next, #confirm-path):not([disabled])')?.click(); }); await page.waitForTimeout(150);
      }
      throw Error('results never ended: ' + await page.locator('.battle-results').innerText());
    };
    return page;
  };
  const afterwards = async page => { // she stays, she talks, Willowmere talks about her, and the search is over
    const her = () => page.evaluate(() => { const n = __AVX.npcs.find(n => n.id === 'sister'); return n && { key: n.key, x: n.x, y: n.y }; });
    assert(await her(), 'she is in Willowmere'); const heard = [];
    for (let i = 0; i < 2; i++) { await page.evaluate(() => { const n = __AVX.npcs.find(n => n.id === 'sister'); n.next = Infinity; n.path = []; if (n.mv) { n.mv = null; n.px = n.x; n.py = n.y; } __AVX.interact({ x: n.x, y: n.y }); }); await page.speech(); const d = await page.says(); assert.equal(d.name, 'Your sister'); heard.push(d.lines[0]); await page.read(); }
    assert.notEqual(heard[0], heard[1]); assert.equal(await page.evaluate(() => AVUnbound.goal(ruTest.state())), null);
  };
  try {
    if (!ONLY || ONLY === 'play') for (const [w, h] of [[390, 844], [844, 390]].filter(([w]) => !process.env.WIDTH || +process.env.WIDTH === w)) {
      const page = await open(w, h); await page.evaluate(() => ruTest.start('all'));
      await page.waitForFunction(() => window.__AVX && !__AVX.switchingView); await page.waitForTimeout(400); assert.match(await page.evaluate(() => { __AVX.updateGoal(); return document.querySelector('.xgoal').innerText; }), /sister/i);
      assert.match((await page.orrery('Not yet')).lines[0], /Traveler/); assert(!await page.has('table')); await page.waitForFunction(() => !__AVX.dialog);
      await page.evaluate(() => { AVFilm.run.now = null; }); await page.orrery('Go to her'); await page.reveal(); await page.film();
      const { foe, units } = await page.fight(); assert.equal(foe.name, 'Your sister'); assert.equal(foe.sprite, 'cu_prologue_sister'); assert.equal(foe.level, 36); assert(units >= 2); assert(await page.has('table'));
      await page.waitForFunction(() => !document.querySelector('.cine')); await page.waitForTimeout(2500); await page.shot('fight');
      // lost: the inn, and then straight back to the fight without the film
      await page.evaluate(() => ruTest.end(false)); await page.waitForSelector('.battle-results'); assert(!await page.has('home')); await page.results(/Continue/); await page.waitForFunction(() => window.__AVX);
      await page.evaluate(() => { ruTest.go('town:5', 15, 11); }); await page.evaluate(() => { AVFilm.run.now = null; });
      assert.match((await page.orrery('Face her again')).lines[0], /still open/); await page.fight(); assert.equal(await page.evaluate(() => AVFilm.run.now), null, 'no film the second time');
      // won: saved at once, then the film, then the road into Willowmere with her
      await page.evaluate(() => ruTest.end(true)); assert(await page.has('home')); await page.waitForSelector('.result-story'); assert.match(await page.locator('.result-story').first().innerText(), /You stayed here with me/); await page.waitForTimeout(700); await page.shot('won');
      await page.results(/Go to her/);
      await page.film(); await page.waitForFunction(() => window.__AVX?.arriving && __AVX.npcs.some(n => n.id === 'sister')); await page.waitForSelector('.cine-black.off', { state: 'attached' }); await page.waitForTimeout(3200); await page.shot('walk'); if (await page.evaluate(() => __AVX.arriving)) await page.locator('.cine > .xskip').click();
      await page.speech(); const holt = await page.says(); assert.equal(holt.name, 'Guard Holt'); assert.match(holt.lines[1], /Two names/); await page.waitForTimeout(700); await page.shot('tally');
      assert.equal(await page.evaluate(() => __AVX.map.id + __AVX.p.x + ',' + __AVX.p.y), 'town:015,20'); await page.read(); await afterwards(page);
      await page.evaluate(() => ruTest.quests()); await page.waitForTimeout(150);
      while (await page.locator('#gr-done').count()) { await page.click('#gr-done'); await page.waitForTimeout(150); } // growth points of fighters whose Level up page went unread
      await page.waitForSelector('[data-cord="home"]'); await page.waitForTimeout(300); await page.shot('quests');
      for (const key of ['table', 'home']) { await page.evaluate(() => { AVFilm.run.now = null; }); await page.click(`[data-cord="${key}"]`); await page.film(); await page.waitForSelector(`[data-cord="${key}"]`); await page.waitForFunction(() => !document.querySelector('.cine')); }
      assert.deepEqual(page.errors, []); await page.close(); console.log(`ok    ${w}x${h}: the Orrery, both films, a loss, the win, the walk home and life after`);
    }
    if (!ONLY || ONLY === 'quiet') { // cutscenes off: every word of both films is said instead
      const page = await open(390, 844); await page.evaluate(() => ruTest.start('off')); await page.waitForFunction(() => window.__AVX && !__AVX.switchingView); await page.waitForTimeout(400);
      const talk = async stop => { const all = []; for (let i = 0; i < 40; i++) { if (await page.evaluate(stop)) return all; const d = await page.says(); if (d) { all.push(d.lines.join(' ')); await page.read(); } await page.waitForTimeout(80); } throw Error('no end: ' + all.at(-1)); };
      await page.orrery('Go to her'); await page.reveal(); const first = await talk(() => ruTest.battle()?.type === 'sister'); assert(first.length >= 14 && first.some(l => /how tall/.test(l)));
      await page.evaluate(() => ruTest.end(true)); await page.waitForSelector('.result-story');
      await page.results(/Go to her/);
      const second = await talk(() => window.__AVX?.map.id === 'town:0' && __AVX.dialog?.name === 'Guard Holt'); assert(second.some(l => /Hers lets her say no/.test(l))); await page.read(); await afterwards(page);
      assert.equal(await page.locator('.cine').count(), 0); assert.deepEqual(page.errors, []); await page.close(); console.log('ok    cutscenes off: told in words');
    }
    console.log('The reunion passed.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
