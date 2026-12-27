// Scratch: frame sequences on a virtual clock, so a slow test machine still gets even frames.
// MODE=pullback or sign. Screenshots land in SHOTS.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs');
const OUT = process.env.SHOTS, MODE = process.env.MODE;
(async()=>{
  fs.mkdirSync(OUT,{recursive:true});
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  const p=await browser.newPage({viewport:{width:1366,height:768}});
  p.on('pageerror',e=>console.log('PAGEERROR',e.message));
  const boot=async()=>{
    await p.goto(process.env.GAME_URL||'http://127.0.0.1:8765',{waitUntil:'domcontentloaded'});
    await p.click('[data-m=new]');
    await p.locator('.intro-skip').click({timeout:5000}).catch(()=>{});
    await p.waitForSelector('.tiny-game'); await p.waitForTimeout(2500);
  };
  const freeze=()=>p.evaluate(()=>{
    const vt={V:performance.now(),q:[],timers:[],n:1,seen:new Set()};
    window.__vt=vt;
    performance.now=()=>vt.V;
    window.requestAnimationFrame=cb=>{const id=vt.n++;vt.q.push([id,cb]);return id;};
    window.cancelAnimationFrame=id=>{vt.q=vt.q.filter(x=>x[0]!==id);};
    window.setTimeout=(f,d=0,...a)=>{const id=vt.n++;vt.timers.push({id,at:vt.V+d,f,a});return id;};
    window.clearTimeout=id=>{vt.timers=vt.timers.filter(t=>t.id!==id);};
    const hold=()=>{for(const a of document.getAnimations()) if(!vt.seen.has(a)){vt.seen.add(a);a.pause();}};
    window.__step=(dt)=>{
      hold();
      vt.V+=dt;
      for(const a of vt.seen) if(a.playState==='paused') a.currentTime=(a.currentTime||0)+dt;
      for(const t of vt.timers.filter(t=>t.at<=vt.V).sort((x,y)=>x.at-y.at)){vt.timers=vt.timers.filter(x=>x!==t); typeof t.f==='function'&&t.f(...t.a);}
      const q=vt.q; vt.q=[]; for(const [,cb] of q) cb(vt.V);
      hold();
    };
  });
  // Advance `ms` of game time in 16 ms frames, saving a picture every `every` ms.
  const run=async(name,ms,every)=>{
    for(let t=0;t<=ms;t+=16){
      if(t%every<16) await p.screenshot({path:`${OUT}/${name}-${String(t).padStart(4,'0')}ms.jpg`,quality:84});
      await p.evaluate(()=>window.__step(16));
    }
  };
  if (MODE==='pullback') {
    for (const [choice,back] of [['create','#back'],['premade','#back'],['settings','#done']]) {
      await boot();
      await p.click('#'+choice+'-path');
      await p.waitForSelector('.departing',{state:'detached',timeout:8000});
      await p.waitForTimeout(1500);
      await freeze();
      await p.evaluate(sel=>document.querySelector(sel).click(),back);
      await run(choice,2300,192);
    }
  } else {
    await boot();
    await freeze();
    await p.evaluate(()=>document.querySelector('.turbo-stick').click());
    await run('fall',1300,96);
    await run('rest',800,800);
    await p.evaluate(()=>document.querySelector('.left-coin').click());
    await run('suck',2200,80);
  }
  await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
