// Retreating from an Abyss fight returns to the same room, and the adventure save stays its own.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce' });
    const errors = []; p.on('pageerror', e => errors.push(e.message)); p.setDefaultTimeout(30000);
    let ok = true; const asked = [];
    p.on('dialog', d => { asked.push(d.message()); return ok ? d.accept() : d.dismiss(); });
    await p.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await p.goto(process.env.GAME_URL || 'http://127.0.0.1:8765', { waitUntil: 'domcontentloaded' });
    for (const crossing of [false, true]) {
      await p.evaluate(crossing => {
        const X = AVAbyss, E = AVEngine, r = X.begin(X.newRun(29));
        const h = E.charFromCard(E.findCard('Atomic Samurai'), { level: 5 });
        h.hp = 700; r.fighters = [h]; r.party = [h.id]; r.heroId = h.id;
        if (crossing) { // the first link whose event is a fight
          r.room.resolved = true;
          for (let n = 1; n <= 5000 && !X.crossing(r.seed, 0, 0).fight; n++) r.seed = n;
          if (!X.crossing(r.seed, 0, 0).fight) throw Error('no crossing fight found');
        }
        localStorage.setItem('animevs_abyss_run_v1', JSON.stringify(r));
      }, crossing);
      await p.reload({ waitUntil: 'domcontentloaded' });
      await p.click('[data-m="abyss"]'); await p.click('.abyss-intro .xskip');
      const enter = async () => {
        if (crossing && !await p.locator('.abyss-crossing-receipt').count()) { await p.click('#abyss-act'); await p.waitForSelector('.abyss-crossing-receipt'); }
        await p.click(crossing ? '#abyss-crossing-event' : '#abyss-act');
        await p.click('#go'); await p.waitForSelector('.ah-move[data-act="basic"]');
      };
      const flee = async () => { await p.click('#menubtn'); await p.click('#flee'); };
      const saves = () => p.evaluate(() => Object.keys(localStorage).filter(k => /save/i.test(k)).map(k => localStorage[k]).join());
      const before = await saves();
      await enter();
      ok = false; await flee();
      assert(await p.locator('.ahud').count(), 'saying no stays in the fight');
      ok = true; await p.evaluate(() => document.querySelector('#flee').click());
      await p.waitForSelector('#abyss-act, .abyss-crossing-receipt');
      const now = await p.evaluate(() => ({ world: !!document.querySelector('#world-host'), hud: !!document.querySelector('.ahud'), phase: AVAbyssView.current().phase,
        room: AVAbyssView.current().room, saved: AVAbyssView.loadRun() }));
      assert(!now.world && !now.hud, 'back in the Abyss, not in the open world');
      assert.equal(now.phase, 'room');
      if (!crossing) assert(!now.room.used && !now.room.resolved, 'the foe is still waiting');
      assert(now.saved.fighters[0].hp > 0 && now.saved.fighters[0].hp <= 700, 'wounds are kept: ' + now.saved.fighters[0].hp);
      assert.equal(await saves(), before, 'the adventure save is untouched');
      if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/retreat-${crossing}.png` });
      await enter(); // and the fight can be taken again
    }
    assert(asked.every(t => /room/.test(t)), asked[0]);
    assert.deepEqual(errors, []);
    console.log('Abyss retreat: room and crossing fights go back to the Abyss, wounds kept, fight can be retaken.');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
