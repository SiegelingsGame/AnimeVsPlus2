const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const path = require('node:path');
(async () => {
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  try {
    for (const [width, height, recruit] of [[390,844,'kaede'], [375,667,'brakk']]) {
      const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true });
      const errors = [];
      page.on('console', m => { if (/Level preview unavailable|3D world unavailable/.test(m.text())) errors.push(m.text()); });
      page.on('pageerror', e => { errors.push(e.message); console.error(e.stack); });
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
      await page.route('**/js/game.js*', route => {
        const src = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
        const hook = `  window.rewardTest = id => {
          const ri = id === 'kaede' ? 0 : 1, si = D.REGIONS[ri].stages.findIndex(s => s.recruit === id);
          const hero = E.createCharacter({ name: 'Hero', cls: 'SWORDSMAN', element: 'DEATH', level: ri ? 7 : 2, isHero: true });
          S = newState(hero);
          if (ri) { grantRecruit('kaede'); delete S.ws.keys[introKey('kaede')]; }
          else hero.xp = E.xpToNext(2) - 1;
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
      await page.evaluate(id => window.rewardTest(id), recruit);
      await page.waitForSelector('#result-next');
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
      await page.locator('#x').click();
      // A fresh level-seven fixture also unlocks the level-six portal movie.
      if (recruit === 'brakk') {
        await page.locator('.cine > .xskip').click();
        await page.waitForSelector('.cine', {state:'detached'});
      }
      await page.waitForSelector('#world-host .x3d');
      const intro = page.locator('.companion-card');
      await intro.waitFor();
      assert.match(await intro.locator('h2').innerText(), recruit === 'kaede' ? /Kaede/i : /Brakk/i);
      await page.screenshot({ path: 'output/' + recruit + '-intro.png' });
      await intro.locator('.story-done').click();
      await intro.waitFor({ state: 'detached' });
      await page.waitForTimeout(600);
      const save = await page.evaluate(() => JSON.parse(localStorage.getItem('animevs_adventure_save_v1')));
      assert.equal(save.recruited.filter(id => id === recruit).length, 1);
      assert.equal(save.party.length, recruit === 'kaede' ? 2 : 3);
      if (recruit === 'kaede') assert.equal(save.roster[0].subclass.element, 'RECKLESS');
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
      console.log(recruit, save.roster[0].subclass, await page.evaluate(() => JSON.parse(render_game_to_text()).world));
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
