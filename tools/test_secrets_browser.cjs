/* A hidden room in play: the eye, first person, inspect, enter, take the prize, leave, and it stays open. Phone and desktop.
 * Needs `python3 -m http.server 8765`. SHOTS=<folder> keeps pictures. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), assert = require('assert');
(async () => {
  const src = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
  const body = src.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, () => `window.secretTest = { start(w) { S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true, level: 9 })); S.settings.cutscenes = 'off'; Object.assign(S.world, w); enterWorld(true); }, again() { enterWorld(true); }, state: () => S };\n})();`);
  assert.notEqual(body, src);
  const browser = await chromium.launch();
  try {
    await Promise.all([[390, 844, true], [1100, 700, false]].map(async ([width, height, phone]) => {
      const page = await browser.newPage({ viewport: { width, height }, hasTouch: phone, isMobile: phone }), errors = []; page.on('pageerror', e => errors.push(e.message)); page.setDefaultTimeout(60000);
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      await page.route('**/js/game.js*', r => r.fulfill({ contentType: 'text/javascript', body }));
      await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765', { waitUntil: 'domcontentloaded' });
      const settle = map => page.waitForFunction(map => { document.querySelector('#modal .goal-close')?.click(); return window.__AVX?.v3?.active && __AVX.map.id === map && !__AVX.switchingView && !__AVX.paused && !(__AVX.t < __AVX.bannerUntil); }, map); // the opening goal card pauses the game
      const hush = () => page.evaluate(() => { for (let i = 0; i < 9 && __AVX.dialog; i++) __AVX.finishDialog(); document.querySelector('#modal .goal-close')?.click(); });
      const chip = () => page.evaluate(() => { const p = __AVX.placeHere(); return p && `${p.name} / ${p.verb}`; }), press = () => page.locator('.xplace').click();
      const marker = text => page.waitForFunction(text => [...document.querySelectorAll('.xmarker')].some(m => m.style.display !== 'none' && m.textContent.includes(text)), text);
      const shot = async name => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${phone ? 'phone' : 'desktop'}-${name}.png` }); };
      const find = async (host, x, y, name, secret) => { // from a tile to the side, the way a player would
        await page.evaluate(w => secretTest.start(w), { map: host, x, y, dir: 'up' }); await settle(host); await hush();
        await marker('Look in 1st person'); assert.equal(await chip(), 'Hidden here / Look'); await shot(`${secret}-near`);
        await press(); await page.waitForFunction(() => __AVX.viewMode === 'first' && !__AVX.switchingView); await marker('Inspect this'); assert.equal(await chip(), 'Something is odd / Inspect'); await shot(`${secret}-first`);
        await press(); await page.waitForFunction(id => secretTest.state().ws.discovered?.[`secret:${id}`], secret); await hush();
        await page.waitForFunction(name => __AVX.placeHere()?.name === name, name); await page.waitForFunction(() => __AVX.v3.ladders.find(l => l.l.secret).mesh.userData.secret.down === 1); await shot(`${secret}-open`);
        await press(); await settle(`secret:${secret}`);
      };
      const take = () => page.evaluate(() => { const o = __AVX.objs.find(o => o.act === 'secret_prize'); __AVX.o.onObject(o, __AVX); const words = __AVX.dialog.lines.join(' '); for (let i = 0; i < 9 && __AVX.dialog; i++) __AVX.finishDialog(); const s = secretTest.state(); return { words, gone: !__AVX.objs.includes(o), gear: s.gear, moves: s.moveArms.map(m => m.move?.name || m.name), gems: s.ws.gems }; });

      await find('int:0:house0', 8, 3, 'Hobb’s Fishing Den', 'hobbs_den');
      await page.evaluate(() => __AVX.changeView('centered')); await page.waitForFunction(() => !__AVX.switchingView); await shot('room');
      const arm = await take(); assert(arm.gone && arm.gear.arms.includes('Samehada') && arm.words.includes('Samehada'), arm.words);
      await page.evaluate(() => secretTest.again()); await settle('secret:hobbs_den'); assert.equal(await page.evaluate(() => __AVX.objs.some(o => o.act === 'secret_prize')), false, 'taken once'); await hush();
      await page.evaluate(() => __AVX.warpTo(Object.values(__AVX.map.warps)[0])); await settle('int:0:house0');
      assert.deepEqual(await page.evaluate(() => [__AVX.p.x, __AVX.p.y]), [10, 2]); await page.evaluate(() => { __AVX.p.dir = 'up'; }); assert.equal(await chip(), 'Hobb’s Fishing Den / Enter', 'it stays open in every view');

      // a Move Arm on the phone, a cracked wall and a prize already owned on the desktop: both would take one page two minutes
      if (phone) { await find('int:0:arcana', 3, 3, 'The Sealed Stacks', 'sealed_stacks'); const move = await take(); assert(move.moves.some(n => /Rasengan/.test(n)), JSON.stringify(move.moves)); }
      else { await find('cave:burrow_hollow', 10, 6, 'The Hidden Burrow', 'burrow_kennel'); await page.evaluate(() => secretTest.state().gear.pets.push('Akamaru')); const twice = await take(); assert(/already have Akamaru/.test(twice.words) && twice.gems > 0, 'one you own is worth gems'); }
      assert.deepEqual(errors, []); await page.close(); console.log(`ok    ${phone ? 'phone' : 'desktop'}: eye, first person, inspect, enter, prize, way out`);
    }));
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
