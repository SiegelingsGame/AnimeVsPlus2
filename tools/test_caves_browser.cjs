/* Caves in play: the way in is there to see, a rock is mined and pays, stays gone, and is back after a night at the inn. A phone and a desktop.
 * Needs `python3 -m http.server 8765`. SHOTS=<folder> keeps pictures. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), assert = require('assert');
(async () => {
  const src = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
  const body = src.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, () => `window.caveTest = { start(w, pick) { S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true, level: 9 })); S.settings.cutscenes = 'off'; Object.assign(S.world, w); S.ws.tools.pickaxe = pick; enterWorld(true); }, state: () => S, rest() { S.ws.mined = {}; } };\n})();`);
  assert.notEqual(body, src);
  const browser = await chromium.launch();
  try {
    await Promise.all([[390, 844, true], [1100, 700, false]].map(async ([width, height, phone]) => {
      const page = await browser.newPage({ viewport: { width, height }, hasTouch: phone, isMobile: phone }), errors = []; page.on('pageerror', e => errors.push(e.message)); page.setDefaultTimeout(60000);
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      await page.route('**/js/game.js*', r => r.fulfill({ contentType: 'text/javascript', body }));
      await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765', { waitUntil: 'domcontentloaded' });
      const settle = () => page.waitForFunction(() => window.__AVX?.v3?.active && !__AVX.switchingView && __AVX.v3.chunks.size > 0 && !__AVX.paused);
      const quiet = () => page.evaluate(() => { for (let i = 0; i < 9 && __AVX.dialog; i++) __AVX.finishDialog(); document.querySelector('#modal .goal-close')?.click(); });
      const shot = async name => { if (process.env.SHOTS) { await page.waitForTimeout(1500); await page.screenshot({ path: `${process.env.SHOTS}/${phone ? 'phone' : 'desktop'}-${name}.png` }); } };
      const [x, y] = await page.evaluate(() => AVWorldCaves.CAVES.burrow_hollow.at);
      const drawn = kind => page.evaluate(kind => { let n = 0; __AVX.v3.scene.traverse(o => { if (o.isInstancedMesh && AVCaveProps.has(kind) && __AVX.v3.caveMeshes(kind).some(b => b.geometry === o.geometry)) n += o.count; }); return n; }, kind);
      const mine = () => page.evaluate(() => { const o = __AVX.objs.find(o => o.ore && o.uid.startsWith('vein:')); __AVX.o.onObject(o, __AVX); const words = (__AVX.dialog?.lines || []).join(' '); for (let i = 0; i < 9 && __AVX.dialog; i++) __AVX.finishDialog(); return { uid: o.uid, ore: o.ore, words, gone: !__AVX.objs.includes(o), gems: caveTest.state().ws.gems }; });

      await page.evaluate(([x, y]) => caveTest.start({ map: 'world', x, y: y + 2, dir: 'up' }, false), [x, y]); await settle(); await quiet();
      assert((await drawn('cv_den')) >= 1, 'the way in is drawn'); assert((await drawn('ore_copper')) + (await drawn('ore_iron')) >= 2, 'ore beside it'); await shot('mouth');
      // one step before it: its name, what level it is, and Enter; the locked vault says so
      const chip = async (id, dx) => { await page.evaluate(([id, dx]) => { const d = AVWorld.overworld().caveDoors[id]; caveTest.start({ map: 'world', x: d.x + dx, y: d.y + 1, dir: 'up' }, false); }, [id, dx]); await settle(); await quiet(); await page.waitForFunction(id => { const c = document.querySelector('.xplace'); return !c.hidden && c.querySelector('b').textContent === AVWorld.CAVES[id].name; }, id); return page.locator('.xplace').evaluate(c => [c.querySelector('small').textContent, c.querySelector('em').textContent]); };
      assert.deepEqual(await chip('desert_dunes', 0), ['Cave · Locked', 'Look']); await page.locator('.xplace').click(); assert(await page.evaluate(() => __AVX.dialog?.name === 'Locked Door')); await quiet();
      const words = await chip('crypt_cave', 1); assert.match(words[0], /^Cave · Lv \d+\+$/); assert.equal(words[1], 'Enter'); await shot('crypt'); await page.locator('.xplace').click(); await page.waitForFunction(() => __AVX.map.id === 'cave:crypt_cave');
      await page.evaluate(([x, y]) => caveTest.start({ map: 'world', x, y: y + 2, dir: 'up' }, false), [x, y]); await settle(); await quiet();
      const none = await mine(); assert(/ore shows in this rock.*Pickaxe/.test(none.words) && !none.gone, none.words);

      await page.evaluate(() => { __AVX.p.mv = null; __AVX.tryMove?.('up'); }); const hold = page.keyboard; await hold.down('ArrowUp');
      await page.waitForFunction(() => __AVX.map.id === 'cave:burrow_hollow'); await hold.up('ArrowUp'); await settle(); await quiet(); await shot('inside');
      await page.evaluate(() => { caveTest.state().ws.tools.pickaxe = true; });
      const got = await mine(); assert(got.gone && got.gems > 0 && got.words.includes(`mined ${got.ore}`), got.words);
      const back = async () => { await page.evaluate(() => { __AVX.load('world', 257, 319, 'down', false); __AVX.load('cave:burrow_hollow', 22, 38, 'up', false); }); await settle(); return page.evaluate(uid => __AVX.objs.some(o => o.uid === uid), got.uid); };
      assert.equal(await back(), false, 'a mined rock stays gone'); await page.evaluate(() => caveTest.rest()); assert.equal(await back(), true, 'and is back after a rest');

      await page.evaluate(([x, y]) => { __AVX.load('world', x, y + 2, 'up', false); __AVX.toggleMap(true); }, [x, y]); await page.waitForTimeout(400); await page.locator('[data-map-mode="region"]').click();
      await page.locator('.xmap-poi[title*="Burrow Hollow"]').first().waitFor({ state: 'attached' }); await shot('map');
      assert.deepEqual(errors, []); await page.close(); console.log(`ok    ${phone ? 'phone' : 'desktop'}: way in, ore, mining, rest, map`);
    }));
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
