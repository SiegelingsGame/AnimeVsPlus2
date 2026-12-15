#!/usr/bin/env node
// Scratch review only: screenshots of Souls maps and boss battles. Not part of PR #94.
const fs=require('node:fs'),path=require('node:path');
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const url=process.env.GAME_URL||'http://127.0.0.1:8765', root=path.join(__dirname,'..'), out=path.join(root,'output');
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({headless:true});
  const page=await browser.newPage(devices['iPhone 13']), errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>localStorage.setItem('animevsInstallGuideDismissed.v1','1'));
  await page.route('**/js/game.js*',route=>{
    const src=fs.readFileSync(path.join(root,'js/game.js'),'utf8');
    const ex=src.replace('const ex = new window.AVExplore.Explorer(host, {\n      state: S.world, quiet,','const ex = window.rx = new window.AVExplore.Explorer(host, {\n      state: S.world, quiet,');
    const body=ex.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/,`  window.rt = {
      start(lv){ E.seed(10); S=newState(E.createCharacter({name:'Ash',cls:'FIGHTER',element:'FIRE',isHero:true})); S.roster[0].level=lv; S.settings.viewMode='2d'; S.settings.cutscenes='off'; enterWorld(true); },
      enter(key,mode='2d'){ const {to:map,...spawn}=AJ.warp('souls_'+key); S.world={map,...spawn}; S.settings.viewMode=mode; enterWorld(true); },
      fight(key,fight){ closeModal(); const mapId=AJ.id('souls_'+key),spec={type:'animeJourney',mapId,fight,ri:0,biome:AJ.scenes.get(mapId).biome}; const enc=buildEncounter(spec); startBattle(spec,enc); return enc.enemies[0].name+' Lv'+enc.level; },
    }; titleScreen();
  })();`);
    return route.fulfill({contentType:'text/javascript',body});
  });
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.rt);
  await page.evaluate(()=>rt.start(3));
  const shot=async n=>{ await page.waitForTimeout(1500); await page.screenshot({path:path.join(out,'review-'+n+'.png')}); };
  for (const [k,mode] of [['shrine','2d'],['yharnam','2d'],['yharnam','centered'],['shadow','2d'],['haligtree','2d']]) {
    await page.evaluate(([k,m])=>rt.enter(k,m),[k,mode]);
    await page.waitForFunction(k=>window.rx?.map.id==='journey:anime:souls_'+k&&!rx.paused&&!rx.switchingView,k);
    await shot(k+'-'+mode);
  }
  const log=[];
  for (const [k,f] of [['yharnam','gascoigne'],['yharnam','moon'],['haligtree','fight1'],['erdtree','fight4'],['enir','fight1'],['ariandel','fight5']]) {
    await page.evaluate(k=>rt.enter(k),k);
    await page.waitForFunction(k=>window.rx?.map.id==='journey:anime:souls_'+k,k);
    log.push(k+' '+f+': '+await page.evaluate(([k,f])=>rt.fight(k,f),[k,f]));
    await shot('battle-'+k+'-'+f);
  }
  log.push('errors: '+JSON.stringify(errors));
  fs.writeFileSync(path.join(out,'review-log.txt'),log.join('\n'));
  console.log(log.join('\n'));
  await browser.close();
})().catch(e=>{console.error(e);process.exitCode=1;});
