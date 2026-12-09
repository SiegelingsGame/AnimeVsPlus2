const assert = require('node:assert/strict');
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const path = require('node:path');
// The tutorial lives at the end of character select and in the Dojo's Training tab (not on the title screen).
// This test starts it from the Dojo through a small hook, then checks the save is untouched and Back returns to the Dojo.
(async () => {
  const browser = await chromium.launch({headless:true, executablePath: process.env.CHROMIUM_PATH});
  try {
    for (const device of ['iPhone 13','iPhone SE']) {
      const page = await browser.newPage({ ...devices[device], reducedMotion: 'reduce' });
      const errors=[];
      page.on('pageerror', error => errors.push(error.message));
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1','1'));
      await page.route('**/js/game.js*', async route => {
        const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'game.js'), 'utf8');
        const body = source.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  window.__dojo = () => { S = newState(E.createCharacter({ name: 'Hero', cls: 'FIGHTER', element: 'FIRE', isHero: true, universe: 'Naruto' })); S.inDojo = true; save(); hub('dojo'); }; titleScreen();
    })();`);
        if (body === source) throw Error('Dojo hook not installed');
        await route.fulfill({ contentType: 'text/javascript', body });
      });
      await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765');
      await page.locator('[data-m="new"]').waitFor();
      assert.equal(await page.locator('[data-m="practice"]').count(), 0, 'Battle Tutorial should not be on the title screen');
      await page.evaluate(() => window.__dojo());
      const save = () => page.evaluate(() => ['animevs_adventure_save_v1','animevs_profile_v1'].map(k=>localStorage.getItem(k)));
      await page.locator('#train-practice').click();   // saves the adventure first, then lends the tutorial fighter
      const before = await save();
      const hint = page.locator('#ah-practice');
      await hint.getByText(/Basic · Lightning Spear/).waitFor();
      await page.locator('[data-act=special]').click();
      assert.match(await hint.textContent(), /Lesson 1\/9/);
      for (const action of ['basic','special','enhancer','block','focus','ultimate','blitz','resolve','summon']) {
        if (action === 'focus') await hint.locator('[data-practice-next]').click();
        else await page.locator('.tutorial-next[data-act="'+action+'"]').click();
      }
      await page.getByRole('heading',{name:'Tutorial victory!'}).waitFor();
      assert.deepEqual(await save(),before);
      await page.locator('#practice-finish').click();
      await page.locator('#train-practice').waitFor();
      assert.deepEqual(errors,[]);
      await page.close();
    }
  } finally { await browser.close(); }
  console.log('Training Dummy starts from the Dojo, teaches all nine steps, and leaves both save records alone on iPhone 13 and SE.');
})().catch(error => { console.error(error); process.exitCode=1; });
