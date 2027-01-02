const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const path = require('node:path');
(async () => {
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  try {
    for (const [width, height, recruit, resolve] of [[390,844,'kaede'], [375,667,'brakk'], [390,844,'kaede',true], [375,667,'kaede',true]]) {
      const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true });
      const errors = [];
      page.on('console', m => { if (/Level preview unavailable|3D world unavailable/.test(m.text())) errors.push(m.text()); });
      page.on('pageerror', e => { errors.push(e.message); console.error(e.stack); });
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      await page.route('**/js/game.js*', route => {
        const src = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
        const hook = `  window.rewardTest = ([id, resolve]) => {
          E.seed(17);
          // 'kaede' names the Boar Den runs: since 2027-01-01 nobody joins there (the first fighter to join is Boggrin, js/bastion.js), so the stage is found by name
          const ri = id === 'kaede' ? 0 : 1, si = D.REGIONS[ri].stages.findIndex(s => id === 'kaede' ? s.name === 'Boar Den' : s.recruit === id);
          const hero = E.createCharacter({ name: 'Hero', cls: 'SWORDSMAN', element: 'DEATH', level: ri ? 7 : resolve ? 3 : 2, isHero: true });
          S = newState(hero);
          if (ri) { grantRecruit('kaede'); delete S.ws.keys[introKey('kaede')]; }
          else hero.xp = E.xpToNext(hero.level) - 1;
          const [x,y] = Object.entries(WD.overworld().triggers).find(([,t]) => t.type === 'stage' && t.ri === ri && t.si === si)[0].split(',').map(Number);
          S.world = {map:'world', x, y, dir:'up'};
          S.settings.viewMode = 'centered';
          S.progress[D.REGIONS[ri].id] = si;
          const spec = {type:'stage',ri,si};
          startBattle(spec,buildEncounter(spec));
          BT.B.winner = 'party'; BT.B.over = true; BT.B.turn = 3; BT.entering = false;
          clearTimeout(BT.timer); endBattle();
        }; titleScreen();
      })();`;
        const body = src.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, hook);
        assert.notEqual(src, body);
        return route.fulfill({ contentType: 'text/javascript', body });
      });
      await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765', {waitUntil:'domcontentloaded'});
      await page.evaluate(args => window.rewardTest(args), [recruit, resolve]);
      await page.waitForSelector('#result-next');
      assert.deepEqual(await page.locator('#arena').evaluate(c => [c.width, c.height]), [0, 0]);
      assert.equal(await page.locator('.arena-ov').count(), 0);
      const lose = canvas => canvas.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext();
      for (let i = 0; i < 15 && !await page.locator('#x').count(); i++) {
        if (await page.locator('#confirm-path').count()) {
          await page.locator('[data-choice-offset="1"]').click();
          if (recruit === 'kaede' && (await page.locator('#result-choice h3').innerText()).toLowerCase().includes('subclass')) {
            await page.screenshot({path:'output/subclass-preview.png'});
            await page.locator('#level-choice-arena').evaluate(lose);
            await page.waitForSelector('.level-choice-fallback', {timeout:3000});
          }
          await page.locator('#confirm-path').click();
        } else await page.locator('#result-next').click();
      }
      if (resolve) {
        await page.locator('[data-summary-group="Progress"]').click();
        const items = page.locator('.result-report-items');
        let progress = await items.innerText();
        await page.screenshot({path:'output/resolve-' + width + '.png'});
        const next = page.locator('[data-summary-offset="1"]');
        for (let i = 0; i < 12 && await next.count() && await next.isEnabled(); i++) {
          await next.click();
          progress += await items.innerText();
        }
        for (const reward of ['Resolve unlocked', 'Summoning unlocked', 'Chick joined']) assert.ok(progress.includes(reward), progress);
        const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('animevs_adventure_save_v1')));
        assert.equal(stored.roster[0].level, 4);
        assert.equal(stored.gear.pets.filter(p => p === 'Chick').length, 1);
        assert.equal(stored.wins, 1);
        assert.equal(await page.locator('#level-choice-arena').count(), 0);
      }
      await page.evaluate(() => {
        const proto = window.AVWorld3D.prototype, sync = proto.syncChunks;
        proto.syncChunks = function (map) {
          sync.call(this, map);
          const { x, y } = this.ex.p;
          window.firstReturnFrame ??= {
            count: this.chunks.size,
            grounded: [...this.chunks.values()].some(c => c.cx === Math.floor(x / 16) && c.cy === Math.floor(y / 16)),
          };
        };
      });
      await page.locator('#x').click();
      await page.waitForSelector('#world-host .x3d');
      assert.deepEqual(await page.locator('#world-host .xcanvas').evaluate(c => [c.width, c.height]), [1, 1]);
      await page.waitForFunction(() => window.firstReturnFrame);
      const first = await page.evaluate(() => window.firstReturnFrame);
      assert.ok(first.grounded && first.count <= 4, JSON.stringify(first));
      const intro = page.locator('.companion-card');
      // Reaching level six no longer plays a portal film: the Old Arch opens by rescue (js/bastion.js), so nothing covers the introduction.
      if (recruit === 'kaede') { // the Boar Den hands out nobody now: no introduction card, and the hero is still alone
        await page.waitForTimeout(2500); assert.equal(await intro.count(), 0, 'nobody joins at the Boar Den'); assert.equal(await page.locator('.cine').count(), 0);
      } else {
        await intro.waitFor();
        assert.equal(await page.locator('.cine').count(), 0, 'no film plays on the way back from a reward');
        assert.match(await intro.locator('h2').innerText(), /Brakk/i);
        await page.screenshot({ path: 'output/' + recruit + '-intro.png' });
        await intro.locator('.story-done').click();
        await intro.waitFor({ state: 'detached' });
      }
      await page.waitForTimeout(600);
      const save = await page.evaluate(() => JSON.parse(localStorage.getItem('animevs_adventure_save_v1')));
      assert.equal(save.recruited.filter(id => id === recruit).length, recruit === 'kaede' ? 0 : 1);
      assert.equal(save.party.length, recruit === 'kaede' ? 1 : 3);
      if (resolve) { assert.equal(save.roster[0].level, 4); assert.equal(save.wins, 1); }
      else if (recruit === 'kaede') assert.equal(save.roster[0].subclass.element, 'RECKLESS');
      await page.screenshot({path:'output/'+recruit+'-reward.png'});
      await page.locator('#world-host .x3d').evaluate(lose);
      await page.waitForSelector('#world-host .xcanvas:visible', {timeout:3000});
      await page.waitForTimeout(300);
      for (const sel of ['.xcanvas','.xmini']) assert.ok(await page.locator(sel).evaluate(c => new Set(new Uint32Array(c.getContext('2d').getImageData(0,0,c.width,c.height).data.buffer)).size > 10));
      await page.screenshot({path:'output/'+recruit+'-recovery.png'});
      const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('animevs_adventure_save_v1')));
      assert.deepEqual(saved.party, save.party);
      assert.equal(saved.settings.viewMode, 'centered');
      assert.deepEqual(errors, []);
      console.log(width, resolve ? 'Resolve' : recruit, save.roster[0].subclass, await page.evaluate(() => JSON.parse(render_game_to_text()).world));
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
