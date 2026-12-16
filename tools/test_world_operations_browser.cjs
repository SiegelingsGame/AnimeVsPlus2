// Serve with python3 -m http.server 8765. Only fictional disposable in-browser saves.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,devices}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=process.env.GAME_URL||'http://127.0.0.1:8765';
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  for(const model of ['iPhone 13','iPhone SE']){
   const page=await browser.newPage({...devices[model],reducedMotion:'reduce'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>localStorage.setItem('animevsInstallGuideDismissed.v1','1'));
   await page.route('**/js/game.js?*',route=>{
    const orig=fs.readFileSync(path.join(__dirname,'../js/game.js'),'utf8');
    const hooked=orig.replace(/const ex = new window\.AVExplore\.Explorer\(host, \{(\s*state: S\.world,)/,'const ex = window.__exp = new window.AVExplore.Explorer(host, {$1')
     .replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `  window.opsFixture = {
      start(){ E.seed(1); S = newState(E.createCharacter({name:'Public Safety Recruit',cls:'FIGHTER',element:'FIRE',isHero:true}));
        S.settings.viewMode='2d'; S.settings.textSpeed='instant'; enterWorld(true); },
      portal(){ universePortal(window.__exp); },
      use(name){const ex=window.__exp; const obj=[...ex.map.objs,...ex.map.npcs].find(o=>o.name===name); if(!obj)throw Error(name); interactObject(obj,ex);},
      close(){window.__exp.finishDialog();},
      read(){return { map:S.world.map,version:S.v };},
      step(){window.__exp.advanceDialog();},
      fixtureWin(){const s=AJ.scenes.get(window.__exp.map.id); for(const f of s.fights) S.ws.gone[AJ.uid(window.__exp.map.id,f.key)]=true; save();},
      toTown(){window.__exp.warpTo({to:'town:0',x:20,y:14,dir:'up'});},
      reloadSave(){S=migrate(load()); enterWorld(true);},
      };
      })();`);
    assert.notEqual(orig,hooked);
    return route.fulfill({contentType:'text/javascript',body:hooked});
   });
   await page.goto(url,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.opsFixture);
   await page.evaluate(()=>opsFixture.start());
   await page.waitForFunction(()=>window.__exp?.map?.id==='town:0');
   await page.evaluate(()=>opsFixture.portal());
   await page.locator('#portal-universe').selectOption('Chainsawman');
   assert.equal(await page.locator('#portal-teleport').getAttribute('aria-label'),'Teleport to Public Safety HQ');
   await page.locator('#portal-teleport').click();
   await page.waitForFunction(()=>window.__exp?.map?.id===AVAnimeJourneys.id('division4'));
   if(model==='iPhone 13'){
    const shot=path.join(__dirname,'../output');fs.mkdirSync(shot,{recursive:true});
    await page.screenshot({path:path.join(shot,'chainsaw-public-safety.png'),timeout:18000});
   }
   await page.evaluate(()=>opsFixture.use('Enter the Tokyo lockdown'));
   await page.locator('.xdialog:visible').waitFor();
   assert.equal(await page.evaluate(()=>window.__exp.map.id),await page.evaluate(()=>AVAnimeJourneys.id('division4')));
   await page.evaluate(()=>{opsFixture.close();opsFixture.fixtureWin();opsFixture.use('Enter the Tokyo lockdown');});
   await page.waitForFunction(()=>window.__exp?.map?.id===AVAnimeJourneys.id('tokyolockdown'));
   await page.evaluate(()=>{opsFixture.fixtureWin();opsFixture.use('Follow the contract into Hell');});
   await page.waitForFunction(()=>window.__exp?.map?.id===AVAnimeJourneys.id('hellshore'));
   await page.evaluate(()=>{opsFixture.fixtureWin();opsFixture.use('Optional Raid: Darkness Devil');});
   await page.getByRole('heading',{name:'Optional Raid: Darkness Devil'}).waitFor();
   await page.getByRole('button',{name:'Cancel'}).click();
   await page.evaluate(()=>opsFixture.use('Final Contract: Makima'));
   await page.getByRole('heading',{name:'Final Contract: Makima'}).waitFor();
   await page.getByText('Boss tactics',{exact:true}).waitFor();
   await page.getByRole('button',{name:'Cancel'}).click();
   await page.evaluate(()=>{const ex=window.__exp;ex.warpTo(ex.map.serviceDoor.entry)});
   await page.waitForFunction(()=>window.__exp?.map?.id?.startsWith('services:'));
   await page.evaluate(()=>opsFixture.use('Field Liaison'));
   const reply=page.getByRole('button',{name:'Travel to the operations camp'});
   for(let i=0;i<8 && !await reply.isVisible();i++) {
    await page.locator('.xdialog').click();
    await page.waitForTimeout(80);
   }
   await reply.click({timeout:6000});
   await page.waitForFunction(()=>AVAnimeJourneys.scenes.get(window.__exp?.map?.id)?.worldOperation);
   const first=await page.evaluate(()=>window.__exp.map.id);
   await page.evaluate(()=>opsFixture.use('Raid Dispatch Gate'));
   assert.equal(await page.evaluate(()=>window.__exp.map.id),first);
   await page.locator('.xdialog:visible').waitFor();
   await page.evaluate(()=>opsFixture.close());
   await page.evaluate(()=>opsFixture.use('Scenario · Zombie Devil'));
   await page.getByRole('heading',{name:'Scenario · Zombie Devil'}).waitFor();
   await page.getByRole('button',{name:'Cancel'}).click();
   await page.evaluate(()=>opsFixture.fixtureWin());
   await page.evaluate(()=>opsFixture.use('Raid Dispatch Gate'));
   await page.waitForFunction(()=>AVAnimeJourneys.scenes.get(window.__exp?.map?.id)?.operationLane==='raid');
   assert.equal((await page.evaluate(()=>opsFixture.read())).version,20);
   await page.evaluate(()=>opsFixture.toTown());
   await page.waitForFunction(()=>window.__exp?.map?.id==='town:0');
   await page.evaluate(()=>opsFixture.reloadSave());
   await page.waitForFunction(()=>window.__exp?.map?.id==='town:0');
   await page.evaluate(()=>opsFixture.portal());
   await page.locator('#portal-universe').selectOption('Chainsawman');
   await page.locator('#portal-world-operations').click();
   await page.waitForFunction(()=>window.__exp?.map?.id===AVAnimeJourneys.id(AVWorldOperations.routes.get('Chainsawman').stages[1].area));
   assert.deepEqual(errors,[]);
   console.log(model+': Chainsaw Man route, Darkness and Makima previews, local liaison, raid gate and saved resume passed.');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
