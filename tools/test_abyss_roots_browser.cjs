const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const url = process.env.GAME_URL || 'http://127.0.0.1:8765';
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    for (const [width,height] of [[390,844],[844,390],[375,667],[1366,768]]) {
      const p = await browser.newPage({ viewport:{ width,height }, hasTouch: width < 1000 });
      const errors = [];
      p.on('pageerror', e => { errors.push(e.message); console.log(e.message); });
      const shot = async name => {
        if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/' + name + width + '.png' });
      };
      const enter = async () => {
        await p.goto(url);
        await p.evaluate(() => { window.AVIntro = null; });
        await p.click('[data-m=abyss]');
      };
      await p.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      await enter();
      await p.waitForSelector('#abyss-roots');
      await p.evaluate(() => {
        const meta = AVAbyss.profile();
        meta.gems = meta.earned = 8;
        localStorage.setItem('animevs_abyss_meta_v1', JSON.stringify(meta));
      });
      await p.click('#abyss-roots');
      assert.equal(await p.locator('.sigil').count(), 25);
      await p.click('[data-upgrade=feast]');
      assert(await p.isDisabled('#bind-pact'));
      await p.click('[data-upgrade=heart]');
      await p.click('#pact-inspect');
      assert.match(await p.innerText('#pact-detail'), /Prerequisites/);
      assert(await p.locator('.abyss-tree .abyss-dock').evaluate(d => [...d.children].every(b => {
        const r = b.getBoundingClientRect();
        return r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth && b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      })));
      await shot('Inspect');
      await p.click('#pact-inspect');
      await p.locator('#bind-pact').evaluate(b => { for(let i=0;i<12;i++) b.click(); });
      await p.click('[data-upgrade=ward]');
      await p.click('#bind-pact');
      assert(await p.isDisabled('#bind-pact'));
      await p.click('#roots-done');
      await enter();
      await p.click('#abyss-roots');
      assert.equal(await p.innerText('#gem-count'), '♦ 0');
      assert.equal(await p.locator('.sigil.bound').count(), 2);
      await p.locator('.sigil:not(.bound):not(.sealed)').first().click();
      assert(await p.isDisabled('#bind-pact'));
      await p.click('[data-upgrade=eternal]');
      await shot('Pacts');
      await p.click('#pact-zoom');
      await p.click('#pact-zoom');
      await p.click('#roots-done');
      const baseMul = await p.evaluate(() => AVAbyssView.current().fighters[0].statMul || {});
      await p.click('#abyss-go');
      await p.waitForSelector('#abyss-map');
      await p.evaluate(base => {
        const r = AVAbyssView.current();
        const starter = r.fighters.find(c => c.id === r.heroId);
        if (r.pacts.hp !== 12 || r.pacts.def !== 12 ||
            Math.abs(starter.statMul.hp - (base.hp || 1) * 1.12) > 1e-9 ||
            Math.abs(starter.statMul.def - (base.def || 1) * 1.12) > 1e-9) {
          throw Error(JSON.stringify({ pacts:r.pacts, base, actual:starter.statMul }));
        }
        AVAbyssView.checkpointBattle(true, []);
      }, baseMul);
      await enter();
      await p.click('#abyss-skip');
      await p.waitForSelector('.abyss-mid.current');
      const position = () => p.locator('#abyss-viewport').evaluate(v => [v.scrollLeft,v.scrollTop]);
      await p.waitForTimeout(650);
      const beforeTray = await position();
      await p.click('#abyss-party-btn');
      const buttons = p.locator('.abyss-p-sheet [data-inspect]');
      const count = await buttons.count();
      assert(count >= 7);
      for (let i = 0; i < count; i++) {
        await buttons.nth(i).click();
        assert(await p.innerText('.party-detail .draft-detail-desc'));
        if (i === 3) await shot('PartyDetail');
        if (i) await p.click('.party-detail [data-detail-back]');
        else await p.keyboard.press('Escape');
        assert(await buttons.nth(i).isVisible());
      }
      await p.click('.abyss-tray-x');
      assert.deepEqual(await position(), beforeTray);
      for (const view of ['close','full']) {
        assert.equal(await p.locator('.crossing-pawn .abyss-pawn').count(), 1);
        assert.equal(await p.locator('.abyss-point .abyss-pawn').count(), 0);
        await p.waitForTimeout(450);
        assert.equal(await p.locator('[data-mid]').count(), 36);
        assert.equal(await p.locator('[data-floor]').count(), 12);
        await shot(view);
        await p.click('#abyss-zoom');
      }
      await p.locator('#abyss-act').evaluate(b => { for(let i=0;i<12;i++) b.click(); });
      const saved = await p.evaluate(() => JSON.stringify(AVAbyssView.loadRun()));
      assert(JSON.parse(saved).room.crossing);
      await enter();
      await p.waitForSelector('#abyss-map');
      assert.equal(await p.evaluate(() => JSON.stringify(AVAbyssView.loadRun())), saved);
      assert.equal(await p.locator('.crossing-pawn .abyss-pawn').count(), 1);
      assert.equal(await p.innerText('.abyss-roll-name'), '♦ ' + JSON.parse(saved).room.crossing.name);
      await p.click('#abyss-roll-go');
      for (let stop = 1; stop < 3; stop++) {
        await p.click('#abyss-act');
        await p.click('#abyss-roll-go');
      }
      await p.waitForSelector('[data-floor="1"] .abyss-pawn');
      assert.equal(await p.locator('.abyss-mid.current').count(), 0);
      await p.click('#abyss-menu-btn');
      await p.click('#abyss-quit');
      await p.click('#abyss-quit-yes');
      await p.waitForSelector('[data-m=abyss]');
      await p.evaluate(() => {
        const meta = JSON.parse(localStorage.getItem('animevs_abyss_meta_v1'));
        if (meta.gems !== meta.earned - 8 || meta.owned.length !== 2 || AVAbyssView.loadRun()) throw Error('bad quit');
        window.AVAbyssProfileId = () => 'second';
      });
      await p.click('[data-m=abyss]');
      assert.match(await p.innerText('#abyss-roots'), /0/);
      assert.deepEqual(errors, []);
      await p.close();
      console.log(width, height, 'passed');
    }
  } finally { await browser.close(); }
})();
