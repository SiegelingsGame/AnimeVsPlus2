const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try {
  const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true});
  p.setDefaultTimeout(45000);
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
  await p.addInitScript(()=>localStorage.setItem('animevsInstallGuideDismissed.v1','1'));
  const shot=async name=>{
   console.log(name);
   if(process.env.SHOTS) await p.screenshot({path:process.env.SHOTS+'/'+name+'.png'});
  };
  await p.goto(process.env.GAME_URL||'http://127.0.0.1:8765',{waitUntil:'domcontentloaded'});
  await p.tap('.lp-adventure');
  await p.waitForSelector('#fighter-attract-host canvas:visible');
  await p.waitForTimeout(1700);
  async function layout(width,height){
   await p.setViewportSize({width,height});
   await p.waitForTimeout(450);
   await shot('Home'+width);
   assert.deepEqual(await p.evaluate(()=>{
    const missed=[...document.querySelectorAll('.cab-key,#cab-play,#back,.sound-dial,[data-crt-theatre],#cab-sign,.bb-expand')].filter(el=>{
     const r=el.getBoundingClientRect();
     return r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight||!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }).map(el=>el.id||el.className);
    if(document.documentElement.scrollHeight>innerHeight) missed.push('scroll');
    return missed;
   }),[]);
  }
  await layout(390,844);
  assert.equal(await p.locator(".crt-tv[hidden] video[src]").count(),0);
  await p.tap('.sound-dial'); await p.tap('.sound-dial');
  await p.tap('#cab-sign'); await p.waitForTimeout(870); await shot('Broken');
  assert.equal(await p.locator('.cab-key:disabled').count(),2);
  await p.tap('#recess');
  await p.setViewportSize({width:844,height:390});
  await p.waitForSelector('.has-lounge .abyss-switch',{state:'attached'});
  assert.equal(await p.locator('.has-lounge .arc-cab').count(),2);
  await p.waitForTimeout(900);await shot('Rotated');
  await p.setViewportSize({width:375,height:667});
  await p.waitForSelector('#cab-sign');
  await layout(375,667);
  await p.tap('#cab-sign');await p.waitForTimeout(1000);await shot('Floor375');
  await p.tap('#cab-sign');
  await p.waitForSelector('#recess',{state:'hidden'});
  await p.tap('#cab-sign');await p.waitForTimeout(5200);
  await p.waitForSelector('#recess',{state:'hidden'});
  await p.tap('#cab-play');await p.waitForSelector('.fighter-cards');await p.tap('#back');
  await p.waitForSelector('#cab-sign');await p.waitForTimeout(700);
  await p.tap('#cab-sign');await p.tap('#cab-play');await p.waitForTimeout(600);await shot('Portal');
  await p.waitForSelector('.cab-stage',{state:'detached'});
  await p.waitForSelector('[class*="abyss"]');
  assert.deepEqual(errors,[]);
  console.log('Cabinet checks passed');
 }finally{await b.close()}
})();
