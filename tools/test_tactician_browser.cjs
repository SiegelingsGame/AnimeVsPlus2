#!/usr/bin/env node
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,devices}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
  try {
    for(const name of ['iPhone 13','iPhone SE']) {
      const page=await browser.newPage({...devices[name],reducedMotion:'reduce'});
      const errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      await page.addInitScript(()=>localStorage.setItem('animevsInstallGuideDismissed.v1','1'));
      await page.route('**/js/game.js*',r=>{
        const src=fs.readFileSync(path.join(__dirname,'../js/game.js'),'utf8');
        const body=src.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/,`  window.startTacticianFixture=()=>{
          E.seed(33);
          S=newState(E.createCharacter({name:'Roc',cls:'TACTICIAN',element:'TIME',isHero:true}));
          S.settings.cutscenes='off'; S.settings.speed=8;
          const foe=E.makeEnemy({name:'Poacher',cls:'FIGHTER',element:'PHYSICAL'},1,{hpMult:5});
          foe.spd=0; foe.atk=25; foe.moves.basic.ap=1;
          startBattle({type:'questFight',biome:'forest'},{title:'Road Ambush',level:1,enemies:[foe]});
          BT.B.units[0].stamina=COST.block;
        };
        window.tacticianFixture=()=>BT && {turn:BT.B.turn, waiting:BT.waiting, u:BT.B.units[0]};
        })();`);
        assert.notEqual(body,src);
        return r.fulfill({contentType:'text/javascript',body});
      });
      await page.goto(process.env.GAME_URL||'http://127.0.0.1:8765',{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>window.startTacticianFixture);
      await page.evaluate(()=>startTacticianFixture());
      const block=page.locator('[data-act="block"]');
      await block.waitFor({state:'visible'});
      assert.match(await block.getAttribute('title'),/Block into Focus to craft Strategy/);
      assert.equal(await page.evaluate(()=>tacticianFixture().u.strategy),0);
      await block.click();
      await page.waitForFunction(()=>tacticianFixture()?.u.strategy===1);
      const u=await page.evaluate(()=>tacticianFixture().u);
      assert.equal(u.shield,100);
      assert.equal(u.barrier,1);
      assert.equal(u.parry,1);
      assert.match(await page.evaluate(()=>window.AVStatus.list(tacticianFixture().u).find(s=>s.id==='strategy').label),/Strategy 1\/5/);
      if(process.env.TACTICIAN_SHOTS) await page.screenshot({path:`${process.env.TACTICIAN_SHOTS}/${name.replace(/ /g,'-')}.png`});
      assert.deepEqual(errors,[]);
      await page.close();
    }
    console.log('Tactician Block → Focus → first protections verified on iPhone 13 and iPhone SE.');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
