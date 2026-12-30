/* Asking people about hidden rooms, tapped through as a player would: a scripted talk, someone with a job to give, and an everyday talk. Phone and desktop.
 * Needs `python3 -m http.server 8765`. SHOTS=<folder> keeps pictures. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), assert = require('assert');
(async () => {
  const src = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
  const body = src.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, () => `window.rumorTest = { start(w) { S = newState(E.createCharacter({ name: 'Nara', cls: 'FIGHTER', element: 'FIRE', isHero: true, level: 9 })); S.settings.cutscenes = 'off'; for (const b of TL.beats) S.ws.keys[TL.beatKey(b.id)] = 1; Object.assign(S.world, w); enterWorld(true); }, state: () => S };\n})();`);
  assert.notEqual(body, src);
  const browser = await chromium.launch();
  try {
    await Promise.all([[390, 844, true], [1100, 700, false]].map(async ([width, height, phone]) => {
      const page = await browser.newPage({ viewport: { width, height }, hasTouch: phone, isMobile: phone }), errors = []; page.on('pageerror', e => errors.push(e.message)); page.setDefaultTimeout(60000);
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      await page.route('**/js/game.js*', r => r.fulfill({ contentType: 'text/javascript', body }));
      await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765', { waitUntil: 'domcontentloaded' });
      const shot = async name => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/rumor-${phone ? 'phone' : 'desktop'}-${name}.png` }); };
      const labels = () => page.evaluate(() => (__AVX.dialog?.choices || []).map(c => c.label));
      const settled = () => page.waitForFunction(() => { const d = __AVX.dialog; if (!d) return false; if (d.i < d.lines.length - 1 || document.querySelector('.xreplies').hidden) { __AVX.advanceDialog(); return false; } return true; }, null, { polling: 120 });
      const reply = async label => { await settled(); await page.locator('.xreplies button', { hasText: label }).first().click(); };
      const said = () => page.evaluate(() => __AVX.dialog.lines.join(' '));
      const meet = async (map, id) => {
        await page.evaluate(w => rumorTest.start(w), { map, x: undefined, y: undefined, ...(await page.evaluate(([map, id]) => { const n = AVWorld.getMap(map).npcs.find(n => n.id === id); return { x: n.x, y: n.y + 1, dir: 'up' }; }, [map, id])) });
        await page.waitForFunction(map => { document.querySelector('#modal .goal-close')?.click(); return window.__AVX?.v3?.active && __AVX.map.id === map && !__AVX.switchingView && !__AVX.paused && !(__AVX.t < __AVX.bannerUntil); }, map);
        await page.evaluate(id => { for (let i = 0; i < 9 && __AVX.dialog; i++) __AVX.finishDialog(); const n = __AVX.npcs.find(n => n.id === id); __AVX.interact(n); }, id);
        await page.waitForFunction(() => __AVX.dialog);
      };

      // Pip's talk is scripted (js/town_talk.js): the new rumor is among the first replies, then again after it was told
      await meet('town:0', 't0n2'); await settled(); let list = await labels(); assert.equal(list[1], 'Heard any rumors?', list.join()); await shot('ask');
      assert(await page.evaluate(() => { const box = document.querySelector('.xreplies').getBoundingClientRect(), b = [...document.querySelectorAll('.xreplies button')].find(b => /rumors/.test(b.textContent)).getBoundingClientRect(); return b.bottom <= box.bottom + 1; }), 'seen without scrolling');
      await reply('Heard any rumors?'); assert.match(await said(), /SEALED STACKS/); await settled(); await shot('told');
      await reply('Heard any rumors?'); assert.match(await said(), /painted on/); await settled(); list = await labels(); assert(list.indexOf('Heard any rumors?') > 1, 'lower once everything was told');
      await page.evaluate(() => { rumorTest.state().ws.discovered = { 'secret:sealed_stacks': true }; __AVX.finishDialog(); __AVX.interact(__AVX.npcs.find(n => n.id === 't0n2')); });
      await reply('I found that place'); assert.match(await said(), /There IS such a thing/); await settled(); assert(!(await labels()).includes('I found that place'), 'thanked once'); await reply('Goodbye');

      // the wellkeeper has a job to give and a script: "Let's talk" sits beside the offer, the rumor is in it, and the job is still there afterwards
      const wellkeeper = 'village:copperwell:giver';
      await meet('village:copperwell', wellkeeper); await settled(); assert((await labels()).includes('I’ll help')); await reply('Let’s talk'); await settled(); list = await labels(); assert.equal(list[1], 'Heard any rumors?', list.join());
      await reply('Heard any rumors?'); assert.match(await said(), /bookcase/); await reply('Goodbye');
      await page.evaluate(id => { while (__AVX.dialog) __AVX.finishDialog(); __AVX.interact(__AVX.npcs.find(n => n.id === id)); }, wellkeeper); await settled(); assert((await labels()).includes('I’ll help'), 'the job is still offered');

      // somebody with a job and no script (nobody today, so the wellkeeper's is switched off): the rumor sits beside the offer and leads back to it
      await page.evaluate(id => { const T = AVTownTalk; T.realHas = T.has; T.has = n => n !== id && T.realHas(n); }, wellkeeper);
      await meet('village:copperwell', 'village:copperwell:giver'); await settled(); assert((await labels()).includes('I’ll help')); await shot('job'); await reply('Heard any rumors?');
      assert.match(await said(), /bookcase/); await reply('Something else'); await settled(); assert((await labels()).includes('I’ll help'), 'back to the job');
      await page.evaluate(() => { AVTownTalk.has = AVTownTalk.realHas; });

      // an everyday talk, far from where the rumor points
      await meet('town:3', 't3n3'); await reply('Heard any rumors?'); assert.match(await said(), /Saltgrave, far to the south-east/); await settled(); await shot('far');
      assert.equal(await page.evaluate(() => Object.keys(rumorTest.state().ws.keys).filter(k => k.startsWith('rumor:')).length), 1, 'remembered in the save');
      assert.deepEqual(errors, []); await page.close(); console.log(`ok    ${phone ? 'phone' : 'desktop'}: scripted talk, job offer, everyday talk, thank-you`);
    }));
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
