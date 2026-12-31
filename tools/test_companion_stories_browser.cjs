const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, headless: true, args: ['--disable-webgl'] });
  try {
    const page = await browser.newPage({ isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', e => { errors.push(e.message); console.error(e); });
    await page.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1', '1'));
    await page.route('**/js/game.js*', route => {
      const src = fs.readFileSync(path.join(__dirname, '../js/game.js'), 'utf8');
      const body = src.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `
        window.partyTest = {
          prepare() {
            S = newState(E.createCharacter({name:'Hero',cls:'FIGHTER',element:'FIRE',isHero:true}));
            for (const id of Object.keys(D.RECRUITS)) grantRecruit(id);
            // Simulate a roster from before introductions were added.
            for (const id of S.recruited) delete S.ws.keys[introKey(id)];
            save(); S = load(); migrate(S); UI.partyView = 'list'; hub('party');
            return Object.fromEntries(S.roster.map(c=>[c.recruitId || 'hero', c.id]));
          },
          details(id) { S.editChar=id; UI.partyView='detail'; hub('party'); },
          snapshot() { return JSON.stringify([S,load()]); }
        }; titleScreen();
      })();`);
      assert.notEqual(body, src);
      return route.fulfill({contentType:'text/javascript',body});
    });
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765', {waitUntil:'domcontentloaded'});
    const stories = await page.evaluate(()=>AVCompanionStories);
    assert.equal(Object.keys(stories).length,12); // the nine first companions, and Cora, Eralos and Sprocket
    for (const [width,height] of [[390,844],[375,667],[667,375],[320,568]]) {
      await page.setViewportSize({width,height});
      const ids = await page.evaluate(()=>partyTest.prepare());
      // A story is optional now: the Rangers and the people freed from the five worlds join without one.
      for (const id of Object.keys(stories)) assert.ok(ids[id], id+' has a story and can be recruited');
      const silent = Object.keys(ids).filter(k=>k!=='hero' && !stories[k]);
      assert.ok(silent.includes('york'), 'York joins without a story');
      await page.locator('[data-open-char="'+ids.tessa+'"]').first().click();
      for (const [id,story] of Object.entries(stories)) {
        if (id==='seren') {
          await page.locator('.party-back').click();
          await page.locator('#bench-open').click();
          await page.locator('[data-view="'+ids.seren+'"]').click();
        } else if (id!=='tessa') await page.evaluate(i=>partyTest.details(i),ids[id]);
        const before = await page.evaluate(()=>partyTest.snapshot());
        const talk = page.locator('.companion-talk');
        assert.equal(await talk.count(),1);
        if (id==='tessa' || id==='seren') await talk.click();
        else await talk.evaluate(b=>b.click());
        const card = page.locator('.companion-card');
        assert.equal(await card.locator('svg').count(),1);
        assert.equal(await card.locator('p').textContent(),story.intro);
        for (const [i,pressed] of [[1,true],[0,true],[0,false]]) {
          const q = card.locator('[data-ask]').nth(i);
          await q.evaluate(b=>b.click());
          assert.equal(await q.getAttribute('aria-pressed'),String(pressed));
          assert.equal(await card.locator('p').textContent(), pressed ? story.questions[i][1] : story.intro);
          const sizes = await card.evaluate(el=>[el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight]);
          assert(sizes.every(n=>n<=1),id+' '+width+' overflow '+sizes);
        }
        if (id==='seren') await page.keyboard.press('Escape');
        else await card.locator('.story-done').evaluate(b=>b.click());
        assert.equal(await card.count(),0);
        assert(await talk.evaluate(b=>document.activeElement===b));
        assert.equal(await page.evaluate(()=>partyTest.snapshot()),before);
      }
      for (const id of ['hero', ...silent]) {
        await page.evaluate(i=>partyTest.details(i),ids[id]);
        assert.equal(await page.locator('.companion-talk').count(),0,id+' has nothing to ask about');
      }
      console.log(width,height,'all twelve, both answers, close, focus, unchanged saves');
    }
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
