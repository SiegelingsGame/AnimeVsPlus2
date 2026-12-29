// Serve the game on :8765. Check the actual buttons, then sweep the whole catalog in the same panel.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const p = await browser.newPage({ viewport:{width:390,height:844}, hasTouch:true });
    await p.addInitScript(() => localStorage.setItem('animevsInstallGuideDismissed.v1','1'));
    await p.route('**/js/abyss_view.js*', async route => {
      const res = await route.fetch();
      const body = (await res.text()).replace('  function buildScreen() {', `
        window.inspectMove = m => detailPageHtml(inspectItem('move:Special', {}, {
          moves:[['Special',m,false]], elCol:'#999'
        }));
        function buildScreen() {`);
      await route.fulfill({response:res, body});
    });
    await p.goto(process.env.GAME_URL || 'http://127.0.0.1:8765');
    await p.click('[data-m="abyss"]');
    await p.click('.abyss-intro .xskip');
    await p.waitForSelector('#abyss-go');
    for (const [width,height] of [[390,844],[375,667],[320,568],[844,390],[1366,768]]) {
      await p.setViewportSize({width,height});
      await p.waitForTimeout(450);
      const kit = p.locator('.draft-kit').first();
      const chip = kit.locator('[data-cast]').first();
      const art = await chip.locator('.el-sil').getAttribute('style');
      await chip.click();
      const panel = kit.locator('.draft-detail');
      assert.equal(await panel.locator('.el-sil').getAttribute('style'),art);
      const original = await panel.locator('.draft-detail-card').elementHandle();
      const result = await panel.evaluate(panel => {
        const moves = [
          ...Object.keys(AVData.ENHANCERS).map(type=>({slot:'enhancer',type,name:type,ap:28})),
          ...Object.keys(AVData.ELEMENTS).map(element=>({element,slot:'special',name:'Telekinetic Shower of Rubble',ap:356}))
        ];
        const errors = [];
        for (const m of moves) {
          panel.innerHTML=window.inspectMove(m);
          const card=panel.firstElementChild, scene=card.querySelector('.el-sil');
          const back=card.querySelector('[data-detail-back]').getBoundingClientRect();
          const box=card.getBoundingClientRect();
          if (!scene || !scene.getBoundingClientRect().width || scene.parentElement.getAttribute('aria-hidden') !== 'true' ||
              getComputedStyle(scene.parentElement).pointerEvents !== 'none' ||
              card.scrollWidth>card.clientWidth+1 || back.bottom>box.bottom+1 ||
              back.bottom>innerHeight+1 || back.height<39 || card.querySelector('.draft-detail-body').clientHeight<12)
            errors.push([m.element||m.type,box.height,back.bottom]);
        }
        panel.innerHTML=window.inspectMove({element:'PSYCHIC',slot:'special',name:'Telekinetic Shower of Rubble',ap:356});
        return { errors, count:moves.length };
      });
      if (process.env.SHOTS) await panel.screenshot({path:process.env.SHOTS+'/move-'+width+'.png'});
      if (process.env.SHOTS && width===390) {
        for (const element of ['FIRE','WATER','DARK']) {
          await panel.evaluate((el,element)=>{
            if (AVData.ELEMENTS[element]) el.innerHTML=window.inspectMove({element,slot:'special',name:'Special',ap:356});
          },element);
          await panel.screenshot({path:process.env.SHOTS+'/move-'+element+'.png'});
        }
      }
      console.log(width,height,result.count,result.errors.slice(0,2));
      assert.deepEqual(result.errors,[]);
      await panel.evaluate((el, card)=>el.replaceChildren(card), original);
      await original.dispose();
      await panel.locator('[data-detail-back]').click();
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
