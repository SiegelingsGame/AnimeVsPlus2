// Scratch: slow-motion frame sequences for the PR pictures. MODE=pullback or sign.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const K = 4, OUT = process.env.SHOTS, MODE = process.env.MODE;
(async()=>{
  fs.mkdirSync(OUT,{recursive:true});
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  const p=await browser.newPage({viewport:{width:1366,height:768}});
  p.on('pageerror',e=>console.log('PAGEERROR',e.message));
  await p.goto(process.env.GAME_URL||'http://127.0.0.1:8765',{waitUntil:'domcontentloaded'});
  await p.click('[data-m=new]');
  await p.locator('.intro-skip').click({timeout:5000}).catch(()=>{});
  await p.waitForSelector('.tiny-game');
  await p.waitForTimeout(1500);
  const slow=async()=>{
    await p.evaluate(K=>{
      const real=performance.now.bind(performance), t0=real();
      performance.now=()=>t0+(real()-t0)/K;
      const raf=window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame=cb=>raf(ts=>cb(t0+(ts-t0)/K));
      const st=window.setTimeout.bind(window); window.setTimeout=(f,d,...a)=>st(f,(d||0)*K,...a);
    },K);
    const cdp=await p.context().newCDPSession(p);
    await cdp.send('Animation.enable'); await cdp.send('Animation.setPlaybackRate',{playbackRate:1/K});
  };
  const series=async(name,ms,step)=>{ const t0=Date.now(); for (let i=0;;i++){ const at=i*step*K; if (at>ms*K) break;
    await p.waitForTimeout(Math.max(0,at-(Date.now()-t0))); const real=Date.now()-t0;
    await p.screenshot({path:`${OUT}/${name}-${String(Math.round(real/K)).padStart(4,'0')}ms.jpg`,quality:84}); } };
  if (MODE==='pullback') {
    for (const [choice,back] of [['premade','#back'],['settings','#done']]) {
      await p.click('#'+choice+'-path');
      await p.waitForSelector('.departing',{state:'detached',timeout:8000});
      await p.waitForTimeout(1500);
      await p.screenshot({path:`${OUT}/${choice}-menu.jpg`,quality:84});
      await slow();
      await p.click(back);
      await series(choice,2300,200);
      await p.reload(); await p.click('[data-m=new]'); await p.locator('.intro-skip').click({timeout:5000}).catch(()=>{});
      await p.waitForSelector('.tiny-game'); await p.waitForTimeout(1500);
    }
  } else {
    await slow();
    await p.click('.turbo-stick');
    await series('fall',1300,150);
    await p.waitForTimeout(1500*K);
    await p.screenshot({path:`${OUT}/rest.jpg`,quality:84});
    await p.click('.left-coin');
    await series('suck',1150,120);
  }
  await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
