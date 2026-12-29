const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    p.setDefaultTimeout(60000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(()=>localStorage.setItem('animevsInstallGuideDismissed.v1','1'));
    await p.goto(process.env.GAME_URL||'http://127.0.0.1:8765',{waitUntil:'domcontentloaded'});
    await p.tap('.lp-adventure');
    const box=p.locator('#bb-inline');
    const tap=s=>box.locator(s).first().tap();
    const measure=async view=>{
      await box.locator('[data-view='+view+']').waitFor();
      await p.waitForTimeout(650);
      const data=await box.evaluate(el=>{
        const bounds=s=>{const r=el.querySelector(s).getBoundingClientRect();return [r.y,r.height,r.bottom].map(Math.round)};
        return [bounds('.bb-stage'),bounds('.bb-face'),bounds('.bb-deck')];
      });
      console.log(view,data[0]);
      return data;
    };
    for(const [width,height] of [[390,844],[375,667]]) {
      await p.setViewportSize({width,height});
      await p.waitForSelector('.portrait-lounge #jb-skin');
      const start=await measure('box');
      assert(start[0][2]<=height);
      const picker=async(view,list)=>{
        assert.deepEqual((await measure(view))[0],start[0]);
        assert(await box.locator(list).evaluate(el=>{
          const last=el.lastElementChild;
          el.scrollTop=el.scrollHeight;
          const reachable=el.scrollTop>0 && last.getBoundingClientRect().bottom<=el.getBoundingClientRect().bottom+1;
          el.scrollTop=0;
          return reachable && !scrollY;
        }));
      };
      await tap('#jb-skin');
      await picker('skins','.bb-skin-list');
      const locked=await box.locator('.bb-skin.locked').first().boundingBox();
      await p.touchscreen.tap(locked.x+locked.width/2,locked.y+locked.height/2);
      assert.equal(await box.locator('.boombox').getAttribute('data-view'),'skins');
      await tap('.bb-skins [data-back]');
      assert.deepEqual(await measure('box'),start);
      await tap('#jb-skin');
      await picker('skins','.bb-skin-list');
      await tap('.bb-skin:not(.locked)');
      assert.deepEqual(await measure('box'),start);
      for(const deck of ['A','B']){
        await tap('[data-deck='+deck+']');
        await picker('pick','.jb-list');
        await tap(deck==='A'?'#jb-back':'[data-song]');
        assert.deepEqual(await measure('box'),start);
      }
      console.log(width,'pickers passed');
    }
    await tap('#jb-skin');
    await measure('skins');
    await p.setViewportSize({width:844,height:390});
    await p.tap('.has-lounge .bb-expand');
    await tap('#jb-skin');
    await tap('.bb-skins [data-back]');
    await tap('[data-deck=A]');
    await tap('#jb-back');
    await p.tap('.bb-return');
    await p.setViewportSize({width:390,height:844});
    await p.waitForSelector('.portrait-lounge #jb-skin');
    const restored=await measure('box');
    await tap('[data-play=A]');
    await p.waitForFunction(()=>document.querySelector('[data-play=A]').textContent==='ON AIR');
    await tap('#jb-stop');
    assert(restored[0][2]<=844);
    assert.deepEqual(errors,[]);
    console.log('Rotation and playback passed');
  } finally {await browser.close()}
})();
