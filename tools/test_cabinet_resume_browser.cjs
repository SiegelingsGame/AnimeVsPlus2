const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try {
 const p=await b.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',hasTouch:true});
 p.setDefaultTimeout(40000);
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 await p.addInitScript(()=>localStorage.setItem('animevsInstallGuideDismissed.v1','1'));
 await p.goto(process.env.GAME_URL||'http://127.0.0.1:8765',{waitUntil:'domcontentloaded'});
 await p.tap('.lp-adventure');await p.waitForSelector('#cab-sign');
 await p.addStyleTag({content:'.cabinet-room{--safe-top:59px;--safe-bottom:34px}'});
 const read=()=>p.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.includes('abyss'))));
 await p.evaluate(()=>{let r=AVAbyss.newRun(54321);r.earned=7;localStorage.setItem(AVAbyssView.KEY,JSON.stringify(r))});
 const before=await read();
 await p.tap('#cab-sign');await p.waitForSelector('#recess');
 assert.equal(await p.locator('#cab-play').getAttribute('aria-label'),'Resume The Abyss');
 assert.deepEqual(await read(),before);
 assert.equal(await p.locator('.night-street').count(),0);
 await p.tap('#settings-path');await p.tap('#done');
 await p.waitForSelector('#cab-sign');
 await p.tap('[data-play=A]');await p.waitForTimeout(600);
 assert.equal(await p.textContent('[data-play=A]'),'ON AIR');
 await p.tap('[data-deck=B]');await p.waitForSelector('.listening [data-view=pick]');
 await p.tap('#jb-back');await p.tap('.bb-return');
 await p.tap('#cab-sign');await p.tap('#cab-play');
 await p.waitForSelector('.abyss-shell,.abyss-intro');
 if(await p.locator('.abyss-intro .xskip').isVisible()) await p.tap('.abyss-intro .xskip');
 await p.waitForSelector('.abyss-shell');
 assert.equal(await p.evaluate(()=>AVAbyssView.current().seed),54321);
 assert.equal(await p.locator('.cab-stage').count(),0);
 console.log('Reduced motion, settings, music, read-only preview, Abyss resume passed');
 await p.evaluate(()=>localStorage.setItem('animevs_adventure_defaults_v1',JSON.stringify({mobileMenu:'simple'})));
 await p.reload({waitUntil:'domcontentloaded'});await p.tap('.lp-adventure');await p.waitForSelector('.fighter-cards');
 assert.equal(await p.locator('.cab-stage').count(),0);
 assert.deepEqual(errors,[]);console.log('Simple passed');
 }finally{await b.close()}
})();
