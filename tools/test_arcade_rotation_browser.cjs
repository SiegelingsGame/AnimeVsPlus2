const engine=process.env.TEST_BROWSER || "chromium";
const browserType=require(process.env.PLAYWRIGHT_MODULE || "playwright")[engine];
const assert=require('node:assert/strict');
(async()=>{
 const browser=await browserType.launch(engine==="webkit"?{}:{executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']});
 try {
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
  p.setDefaultTimeout(60000);
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
  await p.route('**/js/game.js*',async r=>{
    const res=await r.fetch(), src=await res.text();
    const body=src.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/,`  window.testSave={
      seed(){S=newState(E.createCharacter({name:'Nara',cls:'FIGHTER',element:'FIRE',isHero:true}));S.settings.auto=false; S.v=23;delete S.battleCheckpoint;save();S=null;titleScreen()},
      read(){return load()}    };titleScreen();})();`);
    await r.fulfill({response:res,body});
  });
  await p.addInitScript(()=>localStorage.setItem("animevsInstallGuideDismissed.v1","1"));
  await p.goto(process.env.GAME_URL||'http://127.0.0.1:8765',{waitUntil:'domcontentloaded'});
  await p.evaluate(()=>testSave.seed());
  const save=await p.evaluate(()=>testSave.read());
  await p.click('.lp-adventure');
  await p.waitForSelector('.cabinet-room[data-aisle-bg="ready"]');
  // A late visual viewport signal with no layout change must not rebuild a settled room.
  const original=await p.locator('.cabinet-room').elementHandle();
  await p.evaluate(()=>{
    Object.defineProperties(visualViewport,{
      width:{configurable:true,value:844},height:{configurable:true,value:390}
    });
    visualViewport.dispatchEvent(new Event('resize'));
  });
  await p.waitForTimeout(1200);
  assert(await original.evaluate(el=>el.isConnected && !el.classList.contains('is-rotating')),
    'stale landscape dimensions displaced a settled portrait room');
  await p.evaluate(()=>{delete visualViewport.width; delete visualViewport.height});
  for (const returning of [true,false]) {
    if (!returning) {
      // Portrait New Game opens the chooser. Landscape New Game stays in the room.
      await p.setViewportSize({width:844,height:390});
      await p.waitForSelector('.has-lounge .saved-game',{state:'attached'});
      await p.click('#premade-path');
      await p.waitForSelector('.has-lounge .saved-game',{state:'detached'});
      await p.setViewportSize({width:390,height:844});
      await p.waitForSelector('.cabinet-room');
    }
    for (let i=0;i<4;i++) {
      const wide=i%2===0;
      await p.focus('#settings-path');
      await p.evaluate(()=>{
        window.dispatchEvent(new Event('orientationchange'));
        for(const dim of ['width','height']) Object.defineProperty(visualViewport,dim,{configurable:true,value:visualViewport[dim]});
      });
      await p.waitForTimeout(110);
      await p.setViewportSize(wide?{width:844,height:390}:{width:390,height:844});
      await p.waitForSelector(wide?".has-lounge:not(.cabinet-room)":".cabinet-room");
      await p.waitForTimeout(300);
      // A resize arrives while Safari still reports the previous visual viewport.
      await p.evaluate(()=>visualViewport.dispatchEvent(new Event('resize')));
      await p.waitForTimeout(1100);
      assert.equal(await p.locator(".cabinet-room").count(),wide?0:1,"stale visual viewport must not undo rotation");
      await p.evaluate(()=>{
        delete visualViewport.width; delete visualViewport.height;
        visualViewport.dispatchEvent(new Event('resize'));
      });
      await p.waitForTimeout(500);
      assert.equal(await p.locator('.cabinet-room').count(),wide?0:1);
      assert.equal(await p.locator('.crt-tv').count(),wide?3:2);
      assert.equal(await p.locator('.saved-game').count()>0,returning);
      assert.equal(await p.evaluate(()=>document.activeElement.id),'settings-path');
      assert.deepEqual(await p.evaluate(()=>testSave.read()),save);
      assert.deepEqual(await p.evaluate(()=>['#create-path','#premade-path','#settings-path','#bb-inline'].filter(sel=>{
        const r=document.querySelector(sel).getBoundingClientRect();
        return r.left < -1 || r.top < -1 || r.right>innerWidth+1 || r.bottom>innerHeight+1 || scrollX || scrollY;
      })),[]);
    }
  }
  assert.deepEqual(errors,[]);
  console.log('Continue and Create rotation passed');
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
