// Run from repo root against a local server. Set WRITE_ROSTER=1 to refresh the ledger.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined,
    args: process.env.GPU ? ['--enable-unsafe-swiftshader'] : ['--disable-webgl'] });
  try {
    const page = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const errors = [];
    page.on("console", msg=>{if(msg.text().startsWith("Roster scene")) console.log(msg.text());});
    page.setDefaultTimeout(90000);
    page.on('pageerror', e=>errors.push(e.stack || e.message));
    await page.addInitScript(()=>localStorage.setItem('animevsInstallGuideDismissed.v1','1'));
    await page.route('**/js/game.js*', route=>route.fulfill({contentType:'text/javascript',
      body:fs.readFileSync('js/game.js','utf8').replace(/  titleScreen\(\);\s*\}\)\(\);\s*$/, `
  window.probe = { spriteForUnit, summonSpriteFor, spriteForChar,
    seed(card) {
      const save = newState(card ? E.charFromCard(E.findCard(card),{isHero:true,level:30,gear:{...STARTER_GEAR}}) : E.createCharacter({name:'Scout',cls:'FIGHTER',element:'FIRE',level:30}));
      save.wins=2;
      save.settings = {auto:false,cutscenes:'off'};
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    },
    fight(name) {
      const tpl=D.REGIONS.flatMap(r=>r.enemies).find(e=>e.name===name);
      const boss=D.REGIONS.flatMap(r=>r.stages).find(s=>s.boss?.name===name)?.boss;
      const enemy = boss ? E.makeEnemy(boss,33,{isBoss:true}) : tpl ? E.makeEnemy(tpl,20) : E.makeCardUnit(VS.cards.find(c=>c.n===name),20,{isBoss:true});
      startBattle({type:'explore',ri:0},{title:name,enemies:[enemy],flee:true});
      console.log("Roster scene", name, R.Battle3D && BT.scene instanceof R.Battle3D ? "WebGL" : "2D");
      return enemy.sprite;
    }
  };
  titleScreen();
})(); `)}));
    // Fix the census hour because the morning city omits Detective Marlowe.
    await page.addInitScript(()=>{ if (!sessionStorage.rosterHour) { sessionStorage.rosterHour="set"; Date.prototype.getHours=()=>15; } });
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:8765',{waitUntil:'domcontentloaded'});
    const result = await page.evaluate(({giants,wild})=>{
      const rows={}, C=AVCustom, cards=new Map();
      function add(id,key,role,fallback=false) {
        if (rows[id]) { if (!rows[id].roles.includes(role)) rows[id].roles.push(role); return; }
        const b=key==='rec_tessa'?{family:'humanoid',bulk:1.2,palette:['#a14b31','#287259','#f6bc54','#39354a'],feature:'Ponytail, gold scarf, green tunic, bow'}:AVRosterBodies[key], lpc=AVLpc.resolve(key), alias=C.aliasOf(key);
        const status=AVAreaPeopleData[key]?'resident-sheet':b?'original-family':fallback || key.startsWith('cls_')?'fallback':
          lpc?'lpc':alias?'shared':C.has(key)?'species':AVSprites.frames[key]?'atlas':'missing';
        rows[id]={roles:[role],key,status,source:AVAreaPeopleData[key]?.sheet||lpc||alias||key,...b};
      }
      for(const c of AVVS.cards) {
        const id=AVData.cardKey(c);
        cards.set(c.n,[...(cards.get(c.n)||[]),id]);
        add(id,probe.spriteForUnit({name:c.n,universe:c.u,cls:c.c}),'card');
      }
      function tag(name,role,u) {
        const ids=cards.get(name)||[], id=ids.find(k=>k===u+'|'+name)||(ids.length===1?ids[0]:null);
        if(id) add(id,null,role);
        else add(role+'|'+u+'|'+name,'unresolved',role);
      }
      for(const b of AVVS.bosses) tag(b.card,'raid',b.u);
      for(const [u,qs] of Object.entries(AVScenarioData.universes))
        for(const q of qs) for(const n of q.enemies) tag(n,'scenario',u);
      for(const f of AVVS.abyss) for(const n of f.en) tag(n,'abyss','');
      for(const p of AVVS.pets) {
        const key=probe.summonSpriteFor({summon:{name:p.n,type:p.ty}});
        add('pet|'+p.u+'|'+p.n,key,'summon',!key.endsWith('_'+p.n));
      }
      for(const [id,c] of Object.entries(AVData.RECRUITS))
        add('recruit|'+id,probe.spriteForChar({...c,recruitId:id}),'companion');
      for(const r of AVData.REGIONS) for(const e of r.enemies) add('enemy|'+e.name,probe.spriteForUnit(e),'enemy');
      for(const r of AVData.REGIONS) for(const stage of r.stages) if(stage.boss)
        add('enemy|'+stage.boss.name,probe.spriteForUnit(stage.boss),'stage-boss');
      for(const map of ['world',...AVData.REGIONS.map((_,i)=>'town:'+i)]) {
        for(const n of AVWorld.getMap(map).npcs) if(n.name && n.key)
          add('npc|'+map+'|'+n.name,C.npcVariant(n.key,n.name),'resident');
      }
      for(const k of Object.keys(AVSprites.frames)) if (/^(npc_|en_|w_|rec_)/.test(k)) add('atlas|'+k,k,'world');
      for(const k of Object.keys(AVAreaPeopleData)) add('area|'+k,k,'resident');
      const keys=[...Object.keys(AVRosterBodies),'cd_Cat','cd_Dog','cd_Chick','rec_tessa'];
      if (!AVLpc.resolve("cd_Volibear")?.startsWith("NAMED_") || C.has("cd_Volibear")) throw Error("Named Volibear shadowed");
      const giantKeys=keys.filter(k=>['bear','hound','spider','skeleton','skull'].includes(AVRosterBodies[k]?.family));
      if(giantKeys.length!==14 || AVWildBulk('w_bear')<=1 || AVWildBulk('w_fox')!==1) throw Error('Giant roster');
      // A large bear occupies its own tile and reserves a single destination while walking.
      for(const key of ['w_bear','w_polarbear']) {
        const animal={key,x:3,y:3,px:3,py:3,animal:true};
        const ex=Object.assign(Object.create(AVExplore.Explorer.prototype),{
          tile:()=>AVWorld.K.GROUND,npcs:[animal],blockObj:new Set(),bldTiles:new Set()
        });
        if(!ex.blocked(3,3) || ex.blocked(4,3) || ex.npcAt(3,3)!==animal) throw Error(key+' footprint');
        animal.mv={tx:4,ty:3};
        if(!ex.blocked(4,3) || ex.blocked(5,3) || ex.blocked(3,4)) throw Error(key+' reservation');
      }
      const canvas=document.createElement('canvas');
      const selected=wild?keys.filter(k=>['boar','cobra','sunwyrm','root','centipede','crab'].includes(AVRosterBodies[k]?.family)):giants?giantKeys:keys;
      if(wild && selected.length!==6) throw Error('Wild roster');
      const columns=wild?3:4;
      canvas.width=columns*256;canvas.height=Math.ceil(selected.length/columns)*240;
      const g=canvas.getContext('2d');g.imageSmoothingEnabled=false;
      g.fillStyle='#251e42';g.fillRect(0,0,canvas.width,canvas.height);
      keys.forEach((k,j)=>{
        const sp=C.aliasOf(k)||k, spec=C.species(sp);
        for(const [st,count] of Object.entries(spec.frames)) {
          for(let i=0;i<count;i++) for(const dir of ['l','r']) {
            const f=C.source(sp+'|'+st+'|'+dir+'|'+i);
            const n=AVRosterBodies[k]?64:32;
            const pixels=f.getContext('2d').getImageData(0,0,n,n).data;
            if(f.width!==n || f.height!==n || !pixels.some(x=>x) || C.bulkOf(k)<=1) throw Error(k);
            for(let j=0;j<n;j++) {
              if([j,n*(n-1)+j,j*n,j*n+n-1].some(p=>pixels[4*p+3]))
                throw Error('Frame touches boundary '+[k,st,i,dir,j]);
            }
          }
        }
        if(!selected.includes(k)) return;
        const cell=selected.indexOf(k);
        const x=cell%columns*256,y=Math.floor(cell/columns)*240;
        g.fillStyle='#554774';g.fillRect(x+4,y+4,248,232);
        g.drawImage(C.source(k),x+32,y+6,192,192);
        g.font='bold 17px sans-serif';g.fillStyle='#fff2c8';g.textAlign='center';g.fillText(({rec_tessa:'Scout Tessa',w_bear:'Brown Bear',w_polarbear:'Polar Bear'})[k]||k.slice(3),x+128,y+218,238);
      });
      return {rows,png:canvas.toDataURL()};
    },{giants:!!process.env.GIANTS,wild:!!process.env.WILD});
    const ledger=Object.entries(result.rows).map(([id,v])=>JSON.stringify({id,...v})).sort().join('\n')+'\n';
    console.log(Object.keys(result.rows).length,Object.values(result.rows).reduce((a,v)=>(a[v.status]=(a[v.status]||0)+1,a),{}));
    if(process.env.WRITE_ROSTER) fs.writeFileSync('docs/sprite-roster.jsonl',ledger);
    else assert.ok(fs.readFileSync('docs/sprite-roster.jsonl','utf8')===ledger,'Roster needs review');
    const dir=process.env.SHOTS;
    if(dir) fs.writeFileSync(dir+'/roster.png',Buffer.from(result.png.split(',')[1],'base64'));
    if(process.env.SHEET_ONLY) return;
    await page.evaluate(()=>probe.seed());
    if(process.env.WILD) {
      await page.evaluate(()=>probe.seed('Crablante'));
      await page.reload({waitUntil:'domcontentloaded'});
      for(const selector of ['[data-m="cont"]','#create-path','.xmenu','[data-tab="party"]','[data-open-char]'])
        await page.locator(selector).first().click();
      await page.locator('.ccard [data-px="cd_Crablante"]').first().waitFor({timeout:5000});
      await page.waitForTimeout(2200);
      if(dir) await page.screenshot({path:dir+'/Party.png'});
      await page.evaluate(()=>probe.seed());
    }
    const fights=process.env.WILD ? [['Aurelion, Dragon of Eternity',844,390],['Elder Centipede',375,667],['Curse Rotted Greatwood',390,844]] : process.env.GIANTS ? [['Cinder Hound',390,844],['Spider Demon Father',844,390],['Tank Shadow',375,667],['Skeletons',390,844],['Star Eater',844,390]] : [['Cerberus',390,844],['Statue Of God',844,390],['Ancient Wyvern',375,667]];
    if(process.env.DESKTOP) fights.push(["Aurelion, Dragon of Eternity",1280,720]);
    for(const [name,width,height] of fights) {
      await page.setViewportSize({width,height});
      await page.reload({waitUntil:'domcontentloaded'});
      await page.locator('[data-m="cont"]').click();
      await page.locator('#create-path').click();
      await page.locator('.xmenu').waitFor();
      assert.equal(await page.evaluate(n=>probe.fight(n),name),'cd_'+name);
      await page.waitForTimeout(4600);
      if(width>height && width<1000 && !process.env.GPU) assert(await page.evaluate(()=>document.querySelector("#arena").getBoundingClientRect().right<=document.querySelector(".battle .ah-stage").getBoundingClientRect().left+1));
      if(dir) await page.screenshot({path:dir+'/'+name.replaceAll(' ','')+width+'.png'});
      await page.evaluate(()=>probe.seed());
    }
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
