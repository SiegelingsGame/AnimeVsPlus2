const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
(async()=>{
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  const p=await browser.newPage({viewport:{width:1366,height:768}});
  p.on('pageerror',e=>console.log('PAGEERROR',e.stack));
  await p.addInitScript(()=>{
    window.__why=[];
    const rm=Element.prototype.remove;
    Element.prototype.remove=function(){ if(this.classList&&this.classList.contains('tube-exit')) window.__why.push([Math.round(performance.now()),new Error().stack]); return rm.call(this); };
  });
  await p.goto(process.env.GAME_URL||'http://127.0.0.1:8765',{waitUntil:'domcontentloaded'});
  await p.click('[data-m=new]');
  await p.locator('.intro-skip').click({timeout:5000}).catch(()=>{});
  await p.waitForSelector('.tiny-game');
  await p.click('#create-path');
  await p.waitForSelector('.departing',{state:'detached',timeout:6000});
  await p.waitForTimeout(500);
  await p.evaluate(()=>{window.__t=[]; const start=performance.now();
    const tick=()=>{const g=document.querySelector('.tube-exit'); window.__t.push([Math.round(performance.now()-start), g?Math.round(g.getBoundingClientRect().width):-1, getComputedStyle(document.querySelector('.tube-exit')||document.body).opacity]); if(performance.now()-start<4000) requestAnimationFrame(tick);}; requestAnimationFrame(tick);});
  const c0=Date.now();
  await p.click('#back');
  console.log('click returned after',Date.now()-c0);
  for (let i=0;i<8;i++){ console.log(Date.now()-c0, await p.evaluate(()=>{const g=document.querySelector('.tube-exit');return g?[g.getBoundingClientRect().width,g.style.opacity,g.style.transform.slice(0,30)]:'none'})); await p.waitForTimeout(150); }
  await p.waitForTimeout(2500);
  console.log(JSON.stringify(await p.evaluate(()=>({why:window.__why,t:window.__t})),null,0));
  await browser.close();
})();
