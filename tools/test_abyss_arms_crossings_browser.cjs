const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']});
  try {
    const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(50000);
    await p.addInitScript(()=>localStorage.setItem('animevsInstallGuideDismissed.v1','1'));
    await p.goto(process.env.GAME_URL || 'http://127.0.0.1:8765',{waitUntil:'domcontentloaded'});
    const shot=async name=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+name+'.png'});};
    const resume=async()=>{
      await p.reload({waitUntil:'domcontentloaded'});
      await p.click('[data-m="abyss"]');
      await p.click('.abyss-intro .xskip');
    };
    const seed=async mode=>{
      await p.evaluate(mode=>{
        const X=AVAbyss,E=AVEngine;
        const r=X.begin(X.newRun(29));
        const h=E.charFromCard(E.findCard('Atomic Samurai'),{level:5,gear:{arm:mode==='loot'?'Arrow':'Miasma'}});
        h.spd=95;
        r.fighters=[h];r.party=[h.id];r.heroId=h.id;
        if(mode==='loot'){r.phase='loot';r.offers=[{kind:'arm',name:'Miasma'}];}
        if(mode==='crossing'){
          r.room.resolved=true;h.hp=1100;
          // Select a deterministic link with recovery, scouting and a hazard.
          let fixtureSeed;
          for(let n=1;n<=1000;n++){
            const names=[];
            const tones=[0,1,2].map(i=>{const e=X.crossing(n,0,i,names);names.push(e.name);return e.tone;});
            if(['rest','scout','hazard'].every(t=>tones.includes(t))){fixtureSeed=n;break;}
          }
          if (!fixtureSeed) throw Error('Crossing fixture not found');
          r.seed=fixtureSeed;
        }
        localStorage.setItem('animevs_abyss_run_v1',JSON.stringify(r));
      },mode);
      await resume();
    };
    await seed('loot');
    await p.waitForSelector('#abyss-compare');
    const expected=await p.evaluate(()=>{
      const h=AVAbyssView.current().fighters[0];
      return AVEngine.abyssArmMove(h,AVEngine.findArm('Miasma')).ap;
    });
    assert.match(await p.innerText('#abyss-compare'),new RegExp('Replaces your Special move with a '+expected+' AP Poison','i'));
    await p.click('#abyss-take-loot');
    await resume();
    assert.equal(await p.evaluate(()=>AVAbyssView.loadRun().fighters[0].gear.arm),'Miasma');
    await p.click('#abyss-party-btn');
    const special=p.locator('.abyss-p-sheet [data-inspect="move:Special"]');
    assert.match(await special.innerText(), /Poison.*Miasma/is);
    assert(await special.locator('.element-scene').count());
    await special.click();
    assert.match(await p.innerText('.party-detail .draft-detail-card'),new RegExp('Miasma.*Poison.*'+expected+' AP.*Replaces Special','is'));
    await shot('Miasma-detail');
    await p.click('.party-detail [data-detail-back]');
    await p.click('.abyss-tray-x');
    await seed('room');
    await p.click('#abyss-act');
    await p.click('#go');
    const action=p.locator('.ah-move[data-act="special"]');
    await action.waitFor();
    assert.match(await action.getAttribute('aria-label'),/Miasma/);
    assert.match(await action.innerText(),/Poison/i);
    await shot('Miasma-battle');
    await seed('crossing');
    for(let i=0;i<3;i++){
      await p.click('#abyss-act');
      const receipt=p.locator('.abyss-crossing-receipt');
      await receipt.waitFor();
      const before=await p.evaluate(()=>AVAbyssView.loadRun());
      if(i===1){
        await resume();
        await receipt.waitFor();
        assert.deepEqual(await p.evaluate(()=>AVAbyssView.loadRun().room.crossing),before.room.crossing);
      }
      const event=await p.evaluate(name=>AVData.ABYSS.crossings.find(e=>e.name===name),before.room.crossing.name);
      assert(await receipt.evaluate((el,t)=>el.classList.contains('tone-'+t),event.tone));
      assert.match(await receipt.innerText(),/HP|Next stop|gold/);
      await shot('Crossing-'+event.tone);
      await p.click('#abyss-roll-go');
    }
    assert.deepEqual(errors,[]);
    console.log('Arm loot, reload, detail, battle HUD and three crossing receipts passed');
  } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
