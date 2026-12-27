// Serve on port 8939. Only fixture setup and save inspection use the test hook.
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const hook = `window.ct = {
  start(mode) {
    S = newState(E.createCharacter({ name:'Mai', cls:'FIGHTER', element:'FIRE', isHero:true }));
    S.settings.cutscenes = mode;
    openingDue = false;
    for (const p of ['origin','letter']) UB.remember(S,p);
    S.ws.keys[TL.beatKey('arrive:0')] = 1;
    grantRecruit('tessa');
    S.world = { map:'town:0', x:15, y:20, dir:'up' };
    save(); enterWorld(true);
  },
  quests() {
    const spec = { type:'stage', ri:0, si:0 }, enc = buildEncounter(spec);
    const B = E.newBattle(partyChars().map(c => E.makeUnit(c,'party')),enc.enemies);
    B.units[0].stats.summons = 1;
    B.units[1].focusGains = {};
    B.winner = 'party'; B.over = true; BT = { B, spec, enc, victoryShown:true };
    endBattle();
    if (!Arcs.view(load(),'tessa').done) throw Error('Personal request did not survive the victory save');
    closeModal();
    UI.qopen = {unbound:true}; hub('quests');
  },
  read() {
    const s = load();
    return [Arcs.view(s,'tessa').started, !!s.ws.keys[introKey('tessa')], !!s.ws.keys[queuedKey('summon')], UB.seen(s,'campaign:summon')];
  }
};`;
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--disable-webgl'] });
  try {
    for (const [width,height,mode] of [[375,667,'off'],[390,844,'on'],[667,375,'on']]) {
      const page = await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true});
      const errors = [];
      page.setDefaultTimeout(45000);
      page.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1','1'));
      await page.route('**/js/game.js*', route => {
        const src = fs.readFileSync(path.join(__dirname,'../js/game.js'),'utf8');
        const body = src.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, hook + ' titleScreen();\n})();');
        assert.notEqual(src,body);
        return route.fulfill({contentType:'text/javascript',body});
      });
      await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8939');
      await page.evaluate(m => ct.start(m),mode);
      await page.click('.arc-talk');
      await page.getByText('Take the request',{exact:true}).click();
      assert.match(await page.innerText('.arc-panel'),/In progress/);
      await page.click('.arc-panel [data-reply]');
      assert.deepEqual(await page.evaluate(() => ct.read()),[true,false,false,false]);
      await page.evaluate(() => ct.quests());
      assert.deepEqual(await page.evaluate(() => ct.read()),[true,false,true,false]);
      await page.click('[data-memory="summon"]');
      const next = page.locator('.memory-stage .next');
      for (let i=0;i<12;i++) {
        const box = await next.boundingBox();
        assert(box && box.y + box.height <= height + 1);
        const final = await next.innerText() === 'Continue';
        await next.click();
        if (final) break;
      }
      assert.deepEqual(await page.evaluate(() => ct.read()),[true,false,false,true]);
      const saved = () => page.evaluate(() => localStorage.getItem('animevs_adventure_save_v1'));
      const before = await saved();
      await page.click('[data-memory="summon"]');
      await page.click('.memory-skip');
      assert.equal(await saved(),before);
      assert.deepEqual(errors,[]);
      await page.close();
      console.log(width,height,mode,'recruit, request, manual first view and replay passed');
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode=1; });
