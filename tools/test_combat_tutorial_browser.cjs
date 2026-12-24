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
      await hint.getByText(/Meet Erdtree Tarnished/).waitFor();
      // Start in the very moment the entry banner goes: this once started the turns twice, and the lesson could not be won.
      await page.evaluate(() => new Promise(done => {
        const press = () => { document.querySelector('#ah-practice [data-practice-next]').click(); done(); };
        if (!document.querySelector('.battle-entry')) return press();
        new MutationObserver((_, o) => { if (!document.querySelector('.battle-entry')) { o.disconnect(); press(); } }).observe(document.body, { childList: true, subtree: true });
      }));
      await hint.getByText(/Basic: your cheap attack/).waitFor();
      await page.locator('.tutorial-next[data-act="basic"]').waitFor();
      await page.waitForTimeout(600);
      assert.match(await page.locator('#roundtag').textContent(), /R1 · T1$/, 'The first turn is the player’s, and nobody was skipped');
      await page.locator('[data-act=special]').click();
      assert.match(await hint.textContent(), /Lesson 1\/9/);
      for (const action of ['basic','block','focus','enhancer','special','blitz','resolve','summon','ultimate']) {
        if (action === 'focus') {
          await hint.locator('[data-practice-next]').waitFor();
          assert.match(await hint.textContent(), /Your Block cut that hit from [\d,]+ to [\d,]+/);
          await hint.locator('[data-practice-next]').click();
          continue;
        }
        if (action === 'blitz') {
          const blitz = await page.locator('.tutorial-next[data-act="blitz"]').textContent();
          assert.match(blitz, /ends turn/, 'Blitz says that it ends the turn');
          assert.doesNotMatch(blitz, /keep turn/);
        }
        await page.locator('.tutorial-next[data-act="'+action+'"]').click();
      }
      await page.getByRole('heading',{name:'You won!'}).waitFor();
      assert.deepEqual(await save(),before);
      await page.locator('#practice-finish').click();
      await page.locator('#train-practice').waitFor();
      assert.deepEqual(errors,[]);
      await page.close();
    }
    // Desktop, from a new game: the outline survives a mouse on the foe, and only a person ends the talk step.
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1','1'));
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765');
    await page.locator('[data-m="new"]').click();
    for (let i = 0; i < 30 && !await page.locator('#create-path').isVisible(); i++) {
      await page.locator('.intro-skip').click({ timeout: 1000 }).catch(() => {});
      await page.waitForTimeout(500);
    }
    await page.locator('#create-path').click(); await page.locator('#look-class').click();
    while (!await page.locator('#tutorial').count()) await page.locator('#step-next').click();
    assert.match(await page.locator('#tutorial').getAttribute('class'), /primary/, 'A first-time player is pointed at the tutorial');
    await page.locator('#tutorial').click();
    await page.locator('[data-practice-next]').click();
    await page.locator('.tutorial-next[data-act="basic"]').waitFor();
    const redrawn = await page.evaluate(() => {
      const card = [...document.querySelectorAll('.bp[data-uid]')].find(c => /Dummy/.test(c.textContent)), old = document.querySelector('#actions [data-act="basic"]');
      card.dispatchEvent(new PointerEvent('pointerover', { pointerType: 'mouse', bubbles: true }));
      return old !== document.querySelector('#actions [data-act="basic"]');
    });
    assert.ok(redrawn, 'Pointing at the foe redraws the buttons (or this check proves nothing)');
    assert.equal(await page.locator('.tutorial-next[data-act="basic"]').count(), 1, 'The outline stays after pointing at the foe');
    await page.locator('#menubtn').click();
    assert.equal(await page.locator('#auto').isVisible(), false, 'The lesson cannot play itself');
    await page.locator('#flee').click();
    await page.waitForFunction(() => window.__AVX?.dialog, null, { timeout: 90000 });
    const step = () => page.locator('.xtutorial').textContent();
    const readOn = async () => { for (let i = 0; i < 20 && await page.evaluate(() => !!__AVX.dialog); i++) { await page.keyboard.press('Space'); await page.waitForTimeout(250); } };
    await readOn();
    assert.match(await step(), /1 of 3/);
    await page.keyboard.down('ArrowUp');
    await page.waitForFunction(() => /2 of 3/.test(document.querySelector('.xtutorial')?.textContent), null, { timeout: 30000 });
    await page.keyboard.up('ArrowUp');
    assert.match(await step(), /2 of 3/);
    const speak = animal => page.evaluate(a => { const n = __AVX.npcs.find(n => a ? !n.name : n.name === 'Pip'); __AVX.o.onDialogue(n.name); }, animal);
    await speak(true); await page.waitForTimeout(700);
    assert.match(await step(), /2 of 3/, 'A sheep is not a person');
    await speak(false); await page.waitForFunction(() => /Guide/.test(__AVX.dialog?.name)); await readOn();
    await page.waitForFunction(() => /3 of 3/.test(document.querySelector('.xtutorial')?.textContent));
    await page.locator('.xgoal').first().waitFor(); // the step talks about this card, so it has to be there
    assert.deepEqual(errors, []);
    await page.close();
  } finally { await browser.close(); }
  console.log('Training Dummy starts from the Dojo, teaches all nine steps, and leaves both save records alone on iPhone 13 and SE; the outline, talk step and goal card hold on desktop.');
})().catch(error => { console.error(error); process.exitCode=1; });
