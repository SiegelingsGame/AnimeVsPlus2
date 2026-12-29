const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']});
 try {
  const p=await browser.newPage({viewport:{width:1366,height:768}});
  p.setDefaultTimeout(60000);
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
  await p.route('**/js/game.js*',async r=>{
    const res=await r.fetch(), src=await res.text();
    const body=src.replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/,`  window.testSave={
      seed(){S=newState(E.createCharacter({name:'Nara',cls:'FIGHTER',element:'FIRE',isHero:true}));S.settings.auto=false; S.v=23;delete S.battleCheckpoint;save();S=null;titleScreen()},
      fight(){startBattle({type:'wild',ri:0},{title:'Forest duel',flee:true,level:1,enemies:[E.makeUnit(E.createCharacter({name:'Rival',cls:'MAGE',element:'WATER'}),'enemy')]})},
      read(){return load()},battle(){return BT && {waiting:BT.waiting,turn:BT.B.turn,actor:BT.B.current}},position(){return VIEW?.p && [VIEW.p.x,VIEW.p.y]}
    };titleScreen();})();`);
    await r.fulfill({response:res,body});
  });
  await p.addInitScript(()=>localStorage.setItem('animevsInstallGuideDismissed.v1','1'));
  await p.goto(process.env.GAME_URL||'http://127.0.0.1:8765',{waitUntil:'domcontentloaded'});
  const checkMenu=async()=>{
    assert.deepEqual(await p.locator('.lp-menu .xsound > span').evaluateAll(nodes=>nodes.map(n=>n.firstChild.textContent)),['Adventure','Abyss']);
    await p.click('.lp-adventure');
  };
  await checkMenu();
  for (const [width,height] of [[1366,768],[390,844]]) {
    await p.setViewportSize({width,height});
    await p.waitForSelector((width>height?'.has-lounge':'.portrait-lounge')+' #play-crt');
    assert.equal(await p.locator('.crt-tv #play-crt,.broken #play-crt').count(),0);
    await p.click('.crt-tv.main .crt-tube');
    await p.click('#play-crt');
    await p.waitForSelector('.fighter-start-grid #premade-path');
    await p.waitForSelector('.departing',{state:'detached'});
    assert.equal(await p.evaluate(()=>testSave.read()),null);
    await p.click('#back');
    await p.waitForSelector('#play-crt');
  }
  await p.click('#back');
  await p.setViewportSize({width:390,height:844});await checkMenu();await p.waitForSelector('#premade-path');
  assert.equal(await p.locator('.portrait-lounge .arc-cab').count(),2);
  await p.setViewportSize({width:1366,height:768});
  await p.evaluate(()=>testSave.seed());
  const read=()=>p.evaluate(()=>testSave.read());
  const shot=async name=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+name+'.jpg'})};
  const open=async()=>{await checkMenu();await p.waitForSelector('.saved-game canvas:visible');};
  const before=await read();
  await open();await p.waitForTimeout(2200);await shot('world');
  await p.click('[aria-label="Show party and location"]');await p.waitForTimeout(700);await shot('pause');
  assert.match(await p.innerText('.save-team'),/Nara/);
  assert.deepEqual(await read(),before);
  await p.click('#premade-path');await p.waitForSelector('.saved-game',{state:'detached'});
  assert.deepEqual(await read(),before);await p.click('#back');await open();
  await p.click('#settings-path');await p.waitForSelector('.departing',{state:'detached'});await p.click('#done');await p.waitForSelector('.saved-game');
  await p.click('#create-path');await p.waitForSelector('#world-host .xw');await p.waitForSelector('.departing',{state:'detached'});
  assert.deepEqual(await p.evaluate(()=>testSave.position()),[15,20]);
  await p.evaluate(()=>testSave.fight());
  await p.waitForFunction(()=>testSave.battle()?.waiting);
  const turn=await p.evaluate(()=>testSave.battle());
  const cp=await read(); assert(cp.battleCheckpoint.waiting);
  await p.reload({waitUntil:'domcontentloaded'});await open();await p.waitForTimeout(1700);await shot('battle');
  assert.deepEqual(await read(),cp);
  await p.press('#play-crt','Enter');await p.waitForFunction(()=>testSave.battle()?.waiting);
  assert.deepEqual(await p.evaluate(()=>testSave.battle()),turn);
  await p.waitForSelector('.departing',{state:'detached'});
  await p.click('#menubtn');p.once('dialog',d=>d.accept());await p.click('#flee');await p.waitForSelector('#world-host');
  assert.equal((await read()).battleCheckpoint,null);
  await p.setViewportSize({width:390,height:844});await p.reload({waitUntil:'domcontentloaded'});await checkMenu();await p.waitForSelector('#create-path');assert.match(await p.innerText('#create-path'),/continue/i);await p.click('#play-crt');await p.waitForSelector('#world-host .xw');assert.deepEqual(errors,[]);
  console.log('Continue room, save integrity, battle turn and retreat passed');
 }finally{await browser.close()}
})();
