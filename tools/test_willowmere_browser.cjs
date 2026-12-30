/* Willowmere in play, on a phone and a desktop: a conversation that goes on until goodbye, the map's pointer, the player's badge, and quick move.
 * Needs `python3 -m http.server 8765`. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), assert = require('assert');
(async () => {
  const src = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
  const body = src.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, () => `window.willowTest = { start(w, level, keys) { S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true, level })); S.settings.cutscenes = 'off'; Object.assign(S.ws.keys, { 'beat:arrive:0': 1, 'beat:letter': 1 }, keys); S.world = w; save(); enterWorld(true); }, saved: () => Object.keys(S.ws.keys) };\ntitleScreen();\n})();`);
  assert.notEqual(body, src);
  const browser = await chromium.launch();
  try {
    await Promise.all([[390, 844, true], [1100, 700, false]].map(async ([width, height, phone]) => {
      const page = await browser.newPage({ viewport: { width, height }, hasTouch: phone, isMobile: phone }), errors = []; page.on('pageerror', e => errors.push(e.message));
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      await page.route('**/js/game.js*', r => r.fulfill({ contentType: 'text/javascript', body }));
      const start = async (world, level, keys = {}) => {
        await page.goto('http://127.0.0.1:8765', { waitUntil: 'domcontentloaded' }); await page.evaluate(a => willowTest.start(...a), [world, level, keys]);
        await page.waitForFunction(() => window.__AVX?.v3?.active && !__AVX.switchingView, null, { timeout: 60000 }); await page.waitForTimeout(1200);
        for (let i = 0; i < 6; i++) { await page.evaluate(() => { while (__AVX.dialog) __AVX.finishDialog(); document.querySelector('#modal .goal-close')?.click(); }); await page.waitForTimeout(120); }
      };
      const read = async () => { for (let i = 0; i < 30; i++) { if (!(await page.evaluate(() => { const open = !document.querySelector('.xreplies').hidden; if (__AVX.dialog && !open) __AVX.advanceDialog(); return __AVX.dialog && !open; }))) break; await page.waitForTimeout(60); } };
      const talk = async name => { await page.evaluate(name => { const n = __AVX.npcs.find(n => n.name === name), p = __AVX.p; p.mv = n.mv = null; n.wander = 0; p.x = p.px = n.x; p.y = p.py = n.y + 1; __AVX.interact({ x: n.x, y: n.y }); }, name); await read(); };
      const reply = async text => { await page.locator('.xreplies button', { hasText: text }).first().click(); await read(); }, words = () => page.evaluate(() => (__AVX.dialog?.lines || []).join(' '));
      const replies = () => page.locator('.xreplies button').allInnerTexts();

      await start({ map: 'town:0', x: 18, y: 15, dir: 'up' }, 30, { 'beat:rift': 1 });
      await talk('Pip'); if ((await replies()).some(r => /Let’s talk/.test(r))) await reply('Let’s talk');
      assert.match(await words(), /I SAW IT FIRST/, 'people bring up the portal'); assert.match((await replies())[0], /deliver a parcel/);
      await reply('deliver a parcel'); assert.match(await words(), /DIFFERENT KNOT/); assert.match((await replies())[0], /What kind of knot/);
      const box = await page.locator('.xdialog').boundingBox(); assert(box.y >= 0 && box.y + box.height <= height, 'the talk fits the screen');
      await reply('What kind of knot'); assert(await page.evaluate(() => !!__AVX.dialog), 'the talk goes on'); await reply('You saw the portal first'); assert.match(await words(), /Ten steps/);
      await reply('Where is'); await reply('Inn'); assert.match(await words(), /Inn is .*(north|south|east|west)/); assert((await replies()).length > 2, 'an answer leads back to the talk');
      await reply('Goodbye'); await page.waitForFunction(() => !__AVX.dialog); assert((await page.evaluate(() => willowTest.saved())).includes('talk:t0n2:riftparcel'));

      // Sunscar: its own houses and people
      await start({ map: 'town:1', x: 15, y: 22, dir: 'up' }, 30, { 'beat:rift': 1, 'beat:arrive:1': 1 });
      assert(await page.evaluate(() => __AVX.v3.buildings.length === 7 && !!AVTownArt.models.ss_town), 'Sunscar has its clay houses');
      await talk('Old Sefu'); assert.match(await words(), /one road too many|One road too many/i, 'Sunscar has heard of the portal'); await reply('Would you go through'); assert.match(await words(), /carried the chair/);
      await reply('Goodbye'); await page.waitForFunction(() => !__AVX.dialog);

      // Rimehold: lodges, the boat house, and a goat somebody in Sunscar told you about
      await start({ map: 'town:2', x: 15, y: 22, dir: 'up' }, 30, { 'beat:rift': 1, 'beat:arrive:2': 1 });
      assert(await page.evaluate(() => __AVX.v3.buildings.length === 7 && !!AVTownArt.models.rh_town), 'Rimehold has its lodges');
      await talk('Liv'); assert.match(await words(), /TWO moons/, 'Rimehold has heard of the portal'); await reply('no snow there'); assert.match(await words(), /bucket/);
      await reply('Goodbye'); await page.waitForFunction(() => !__AVX.dialog);

      await start({ map: 'world', x: 257, y: 319, dir: 'down' }, 1);
      await page.evaluate(() => __AVX.toggleMap(true)); await page.waitForTimeout(500);
      const point = () => page.evaluate(() => { const el = document.querySelector('.xmap-point'), q = el.querySelector('span').getBoundingClientRect(), m = document.querySelector('.xmap-image').getBoundingClientRect(); return { shown: !el.hidden, name: el.querySelector('b').textContent, what: el.querySelector('small').textContent, inside: q.left >= m.left - 1 && q.right <= m.right + 1 && q.top >= m.top - 1 && q.bottom <= m.bottom + 1 }; });
      for (const mode of ['world', 'region', 'local']) { await page.locator(`[data-map-mode="${mode}"]`).click(); await page.waitForTimeout(250); await page.waitForFunction(() => !document.querySelector('.xmap-point').hidden, null, { timeout: 5000 }); /* the pointer comes with the next drawn frame, which can be late on a busy machine */ const p = await point(); assert.equal(p.name, 'You are here', mode); assert(p.shown && p.inside, mode); }
      await page.locator('[data-map-mode="world"]').click(); await page.waitForTimeout(300);
      assert.equal(await page.locator('.xmap-poi.is-place').count(), 5, 'Willowmere, Sunscar, Rimehold, Neon Harbor and Gloamhaven are drawn as towns');
      for (const el of await page.locator('.xmap-poi').all()) { const b = await el.boundingBox(); assert(b.width >= 28, 'pins are large enough to see'); }
      const me = await page.locator('.xmap-player').boundingBox(); assert(me.width >= 32);
      for (const pin of await page.locator('.xmap-poi').all()) {
        const title = await pin.getAttribute('title'), b = await pin.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
        await page.waitForTimeout(360); if (phone) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y);
        const p = await point(); assert.equal(p.name, title); assert.match(p.what, /^Town/); assert(p.inside, `${title}: the words stay on the map`);
      }
      const goal = await page.evaluate(() => __AVX.o.goal(__AVX.state())); await page.locator('.xmap-move').click(); await page.waitForFunction(() => !__AVX.mapExpanded);
      const mid = []; for (let i = 0; i < 4; i++) { await page.waitForTimeout(250); mid.push(await page.evaluate(() => [__AVX.p.px, __AVX.p.py, __AVX.map.id])); }
      assert(mid.every(([, , map]) => map === 'world') && new Set(mid.map(String)).size >= 3, 'the party walks there'); for (let i = 1; i < 4; i++) assert(Math.hypot(mid[i][0] - mid[i - 1][0], mid[i][1] - mid[i - 1][1]) < 9, 'step by step');
      await page.evaluate(() => setInterval(() => { for (let i = 0; i < 4; i++) if (__AVX.marching && !__AVX.paused) __AVX.movePlayer(100); }, 12)); // software rendering is slow: walk on between frames
       
      // the goal is the Road Ambush: its bandit stops the party three tiles out. Play the scene to its fight, and back out
      const jumped = async why => {
        await page.waitForFunction(() => __AVX.sceneFocus, null, { timeout: 30000 }); const at = await page.evaluate(() => __AVX.state());
        assert(at.map === 'world' && Math.max(Math.abs(at.x - goal.x), Math.abs(at.y - goal.y)) <= 3, why);
        await page.waitForFunction(() => { const X = __AVX, d = X.dialog; if (d) { d.shown = 1e4; X.advanceDialog(); } document.querySelector('.xact')?.click(); return document.querySelector('.prebattle'); }, null, { polling: 100, timeout: 30000 });
        await page.evaluate(() => document.querySelector('#x').click()); await page.waitForFunction(() => !__AVX.paused && !document.querySelector('.prebattle'));
      };
      await jumped('quick move ends at the ambush beside the goal');
      // from inside a house in town: out of both doors, along the road; a tap stops it; a long way skips its middle
      await page.evaluate(() => { __AVX.load('int:0:house0', 7, 9, 'up', false); }); await page.waitForTimeout(700); await page.evaluate(() => { while (__AVX.dialog) __AVX.finishDialog(); __AVX.o.onQuickMove(__AVX); });
      await page.waitForFunction(() => __AVX.map.id === 'town:0', null, { timeout: 20000 }); await page.waitForFunction(() => __AVX.map.id === 'world', null, { timeout: 30000 }); await jumped('from a house to the goal on foot');
      await page.evaluate(() => { __AVX.o.onApproach = () => false; }); // the road west passes the cart; here only the march counts
      await page.evaluate(() => { __AVX.load('world', 257, 319, 'down', false); __AVX.o.onQuickMove(__AVX); }); await page.waitForTimeout(500); await page.evaluate(() => __AVX.onClick({ clientX: 0, clientY: 0 })); const stop = await page.evaluate(() => __AVX.state()); await page.waitForTimeout(400); assert.deepEqual(await page.evaluate(() => __AVX.state()), stop, 'a tap stops the party');
      const far = await page.evaluate(() => { const x = __AVX, p = AVWorld.overworld().pois[1].outside; let cuts = 0; const cut = x.marchCut; x.marchCut = function () { cuts++; return cut.call(this); }; x.march({ map: 'world', x: p.x, y: p.y, dir: 'up' }, () => null); return new Promise(r => { const t = setInterval(() => { if (!x.marching && !x.paused) { clearInterval(t); r([cuts, x.p.x - p.x, x.p.y - p.y]); } }, 100); }); });
      assert.deepEqual(far, [1, 0, 0], `a long walk skips its middle once: ${far}`);
      assert.equal(await page.evaluate(() => !!document.querySelector('.battle')), false); assert.deepEqual(errors, []); await page.close();
      console.log(`ok    ${phone ? 'phone' : 'desktop'}: talk, pointer, player badge, quick move`);
    }));
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
