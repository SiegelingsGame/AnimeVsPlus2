const assert = require('node:assert/strict');
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
(async () => {
  const browser = await chromium.launch({headless:true, executablePath: process.env.CHROMIUM_PATH});
  try {
    for (const device of ['iPhone 13','iPhone SE']) {
      const page = await browser.newPage({ ...devices[device], reducedMotion: 'reduce' });
      const errors=[];
      page.on('pageerror', error => errors.push(error.message));
      await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1','1'));
      await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765');
      const save = () => page.evaluate(() => ['animevs_adventure_save_v1','animevs_profile_v1'].map(k=>localStorage.getItem(k)));
      const before = await save();
      await page.locator('[data-m="practice"]').click();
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
      await page.locator('[data-m=practice]').waitFor();
      assert.deepEqual(errors,[]);
      await page.close();
    }
  } finally { await browser.close(); }
  console.log('Training Dummy starts from the title, teaches all nine steps, and leaves both save records alone on iPhone 13 and SE.');
})().catch(error => { console.error(error); process.exitCode=1; });
