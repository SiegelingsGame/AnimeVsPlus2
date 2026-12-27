// The VS Turbo II OUT OF ORDER sign: it falls flat onto the carpet in front of the
// cabinet, stays there, then is pulled into the Abyss before the camera dives.
// Serve with python3 -m http.server 8765. SHOTS=dir saves the frames.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const URL = process.env.GAME_URL || 'http://127.0.0.1:8765';
(async()=>{
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
 try {
  const p=await browser.newPage({viewport:{width:1366,height:768}});
  const errors=[]; p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  const shot=async name=>{if(process.env.SHOTS){fs.mkdirSync(process.env.SHOTS,{recursive:true});await p.screenshot({path:process.env.SHOTS+'/'+name+'.jpg',quality:86})}};
  // Where the sign is, in the painting's 1672 × 941 design space.
  const sign=()=>p.evaluate(()=>{
    const el=document.querySelector('.broken > .ooo-note'), stage=document.querySelector('.fighter-start-inner');
    if (!el) return null;
    const r=el.getBoundingClientRect(), s=stage.getBoundingClientRect();
    const sx=1672/s.width, sy=941/s.height;
    return {x:(r.left+r.width/2-s.left)*sx, y:(r.top+r.height/2-s.top)*sy, w:r.width*sx, h:r.height*sy,
      opacity:+getComputedStyle(el).opacity};
  });
  await p.goto(URL,{waitUntil:'domcontentloaded'});
  await p.click('[data-m=new]');
  await p.locator('.intro-skip').click({timeout:5000}).catch(()=>{});
  await p.waitForSelector('.broken[data-power=off] .abyss-switch');
  await p.click('.turbo-stick');
  const t0=Date.now();
  for (const ms of [150,400,700,950,1150,1400]) {
    await p.waitForTimeout(Math.max(0,ms-(Date.now()-t0)));
    await shot('fall-'+ms+'ms');
  }
  await p.waitForSelector('.broken[data-power=ready]',{state:'attached'});
  const landed=await sign();
  console.log('landed',landed);
  assert(landed && landed.opacity===1,'the sign stays visible after it falls');
  assert(landed.y>735 && landed.y<790,'it lies on the carpet in front of the cabinet base, not behind it: '+landed.y);
  assert(landed.x>640 && landed.x<760,'in front of VS Turbo II: '+landed.x);
  assert(landed.h<landed.w*.6,'flat on the floor');
  await p.waitForTimeout(3000);
  const later=await sign();
  assert(Math.abs(later.x-landed.x)<1 && Math.abs(later.y-landed.y)<1 && later.opacity===1,'and it stays put');
  await shot('rest');
  // Start the run: the sign is pulled into the opening before the camera falls.
  await p.click('.left-coin');
  const t1=Date.now(), path=[];
  for (const ms of [120,350,550,750,950]) {
    await p.waitForTimeout(Math.max(0,ms-(Date.now()-t1)));
    path.push(await sign());
    await shot('suck-'+ms+'ms');
  }
  console.log(path.map(s=>s&&[Math.round(s.x),Math.round(s.y),Math.round(s.w)].join(',')).join(' | '));
  // Each frame is in the room's own coordinates, but the room starts zooming at 1.03 s, so
  // only compare the frames before it.
  const hole={x:885,y:733}, far=s=>Math.hypot(s.x-hole.x,s.y-hole.y);
  assert(path[1].y<landed.y-15,'it lifts off the carpet first');
  assert(far(path[4])<far(path[1])*.5,'then it heads into the hole');
  assert(path[4].w<landed.w*.35,'and shrinks away');
  await p.waitForSelector('.abyss-intro',{timeout:6000});
  // Reduced motion: no tumble, the sign is simply on the floor.
  const q=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});
  q.on('pageerror',e=>errors.push(e.message));
  await q.goto(URL,{waitUntil:'domcontentloaded'});
  await q.click('[data-m=new]');
  await q.locator('.intro-skip').click({timeout:5000}).catch(()=>{});
  await q.waitForSelector('.quiet-street .broken[data-power=off]',{state:'attached'});
  await q.click('.turbo-stick'); await q.waitForTimeout(100);
  const calm=await q.evaluate(()=>{const el=document.querySelector('.broken > .ooo-note'),s=document.querySelector('.fighter-start-inner').getBoundingClientRect(),r=el.getBoundingClientRect();
    return {y:(r.top+r.height/2-s.top)*941/s.height,opacity:+getComputedStyle(el).opacity}});
  assert(calm.y>735 && calm.opacity===1,'reduced motion shows it lying on the floor '+JSON.stringify(calm));
  if (process.env.SHOTS) await q.screenshot({path:process.env.SHOTS+'/calm.jpg',quality:86});
  assert.deepEqual(errors,[]);
  console.log('sign fall, rest, pull-in and reduced motion passed');
 } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exit(1)});
