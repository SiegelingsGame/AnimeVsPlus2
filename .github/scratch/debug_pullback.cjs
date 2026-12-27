const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
(async()=>{
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  const p=await browser.newPage({viewport:{width:1366,height:768}});
  p.on('pageerror',e=>console.log('PAGEERROR',e.stack));
  p.on('console',m=>console.log('CONSOLE',m.text()));
  await p.addInitScript(()=>{
    window.__log=[];
    const add=EventTarget.prototype.addEventListener;
    EventTarget.prototype.addEventListener=function(type,fn,opt){
      if (this===window && ['resize','pointerdown','keydown'].includes(type) && typeof fn==='function') {
        const wrapped=function(e){ window.__log.push([type,fn.name,Math.round(performance.now()),e.isTrusted]); return fn.apply(this,arguments); };
        fn.__w=wrapped; return add.call(this,type,wrapped,opt);
      }
      return add.call(this,type,fn,opt);
    };
    const rem=EventTarget.prototype.removeEventListener;
    EventTarget.prototype.removeEventListener=function(type,fn,opt){ return rem.call(this,type,fn&&fn.__w||fn,opt); };
  });
  await p.goto(process.env.GAME_URL||'http://127.0.0.1:8765',{waitUntil:'domcontentloaded'});
  await p.click('[data-m=new]');
  await p.locator('.intro-skip').click({timeout:5000}).catch(()=>{});
  await p.waitForSelector('.tiny-game');
  await p.click('#create-path');
  await p.waitForSelector('.departing',{state:'detached',timeout:6000});
  await p.waitForTimeout(500);
  await p.evaluate(()=>{window.__log=[]; window.__t=[]; const start=performance.now();
    const tick=()=>{const g=document.querySelector('.tube-exit'); window.__t.push([Math.round(performance.now()-start), g?Math.round(g.getBoundingClientRect().width):-1, document.querySelector('.fighter-start-inner')?.style.transform.slice(0,40)]); if(performance.now()-start<2600) requestAnimationFrame(tick);}; requestAnimationFrame(tick);});
  await p.click('#back');
  await p.waitForTimeout(2700);
  console.log(JSON.stringify(await p.evaluate(()=>({log:window.__log,t:window.__t.filter((x,i)=>i%6===0)})),null,0));
  await browser.close();
})();
