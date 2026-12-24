// Standalone field survey. No access to the adventure save.
const $ = id => document.getElementById(id);
const canvas = document.querySelector('canvas'), ctx = canvas.getContext('2d'), T = 24;
const wins = new Set(), visited = new Set(), notes = new Set();
const total = source.reduce((n,a)=>n+a.fights.length,0);
const dirs = {up:[0,-1],right:[1,0],down:[0,1],left:[-1,0]};
let area, map, x, y, facing, path=[], goal=null, timer, terrain, last;
const distance = (a,b) => Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const objectAt = (u,v) => map.objects.find(o=>o.x===u && o.y===v);
const floor = (u,v) => /^[.f=:]$/.test(map.rows[v]?.[u]);
const exits = () => map.objects.filter(o=>o.type==='exit');
const say = text => $('message').textContent=text;
function enter(key,from) {
  area=key; map=maps[key]; visited.add(key);
  const door=exits().find(e=>e.to===from);
  [x,y]=door.land; facing=door.face; last=null;
  canvas.width=map.rows[0].length*T; canvas.height=map.rows.length*T;
  canvas.parentElement.style.setProperty('--aspect',canvas.width/canvas.height);
  terrain=background(); refresh();
  say(key==='gatewatch' && !wins.size ? 'Tap a gold beacon to walk there and mark it.' : 'Arrived from '+maps[from].name+'. '+(notes.has(area)?'Field note collected.':'Look for the envelope.'));
  window.scrollTo(0,0);
}
function explain(e) {
  if(e.to==='hunterhq') return 'Hunter HQ is outside this survey. Try the east or south gate.';
  const r=e.requires, missing=r.by.filter(([a,k])=>!wins.has(a+'/'+k));
  if(missing.length) return 'Mark the crowned beacon in '+missing.map(([a])=>maps[a].name).join(' and ')+'.';
  return 'Mark '+r.count+' beacons '+(r.within.length?'across the Plaza, Rust Yard and Fernlight':'anywhere')+' to enter '+e.name+'.';
}
function refresh(){
  for(const o of map.objects){
    o.done=o.type==='beacon'?wins.has(area+'/'+o.key):o.type==='note'&&notes.has(area);
    o.locked=o.type==='exit'&&(o.to==='hunterhq'||!canTravel(o,wins));
  }
  const beacons=map.objects.filter(o=>o.type==='beacon'), left=beacons.filter(o=>!o.done);
  $('name').textContent=map.name; $('number').textContent='Map '+String(Object.keys(maps).indexOf(area)+1).padStart(2,'0');
  $('visited').textContent=visited.size+'/10 maps'; $('count').textContent=wins.size+' / '+total+' beacons';
  $('bar').style.width=100*wins.size/total+'%'; $('local').textContent=(beacons.length-left.length)+' of '+beacons.length+' marked';
  $('hint').textContent=wins.size===total?'All ten maps surveyed. Your field atlas is complete.':left.length?map.hint:'Every beacon here is marked. Choose a route to explore another map.';
  $('next').disabled=!left.length; $('next').textContent=left.length?'Find next beacon →':'✓ Area surveyed';
  $('note').textContent=notes.has(area)?'Read field note':'Find field note';
  $('routes').replaceChildren();
  for(const e of exits()){
    const b=document.createElement('button'), icon=document.createElement('b');
    b.dataset.exit=e.to;b.className=e.locked?'locked':'';
    icon.textContent=e.locked?'×':visited.has(e.to)?'✓':'↗';
    b.append(icon,e.name); b.title=e.locked?explain(e):'Walk to '+e.name;
    b.onclick=()=>{if(e.locked){stop();say(explain(e));}else walkTo(e);};
    $('routes').append(b);
  }
  paint();
}
function interact(o){
  if(!o)return;
  last=o;
  if(o.type==='exit'){
    if(o.locked)return say(explain(o));
    return enter(o.to,area);
  }
  if(o.type==='beacon'){
    if(o.done)return say('This beacon is already marked.');
    const before=exits().filter(e=>e.locked);
    wins.add(area+'/'+o.key); refresh();
    const opened=before.filter(e=>!e.locked).map(e=>e.name);
    say(wins.size===total?'Survey complete! All 52 beacons marked.':opened.length?'New routes open · '+opened.join(' and '):o.seal?'Crowned beacon marked. Check the routes below.':'Beacon marked · '+(total-wins.size)+' left across the survey.');
  } else if(o.type==='note'){notes.add(area);refresh();say(map.note);}
}
function stop(){
  clearInterval(timer); path=[];goal=null;document.body.classList.remove('moving');paint();
}
function transition(u,v){
  if(!floor(u,v))return null;
  const o=objectAt(u,v);
  if(!o)return {x:u,y:v};
  if(o.type==='jump')return {x:o.u,y:o.v,jump:true};
  return null;
}
// Search on actual arrival coordinates. Stepping onto a pad is a directed edge.
function route(target){
  const q=[{x,y}], seen=new Set([x+','+y]);
  for(const p of q){
    if(distance(p,target)===(target.type?1:0)){
      const result=[]; for(let at=p;at.prev;at=at.prev)result.push({x:at.x,y:at.y,jump:at.jump});
      return result.reverse();
    }
    for(const [dx,dy] of Object.values(dirs)){
      const dest=transition(p.x+dx,p.y+dy);
      if(!dest)continue;
      const k=dest.x+','+dest.y;
      if(!seen.has(k)){seen.add(k);q.push({...dest,prev:p});}
    }
  }
}
function tick(){
  if(path.length){const p=path.shift();x=p.x;y=p.y;last=null;paint();}
  if(!path.length){
    const o=goal;stop();
    if(o?.type==='jump'){x=o.u;y=o.v;paint();say('You crossed a jump pad.');}
    else if(o?.type)interact(o);
    else say('Tap a beacon or choose a route.');
  }
}
function walkTo(o,steps=route(o)){
  stop();
  if(!steps)return say('No path there. Choose a paved tile or a marker.');
  goal=o;path=steps;document.body.classList.add('moving');
  say('Walking to '+(o.name||o.type||'the selected tile')+'…');
  if(!steps.length)tick();else {paint();timer=setInterval(tick,45);}
}
$('note').onclick=()=>{
  if(notes.has(area)){stop();say(map.note);}
  else walkTo(map.objects.find(o=>o.type==='note'));
};
$('stop').onclick=()=>{stop();say('Stopped. Choose your next destination.');};
$('next').onclick=()=>{
  const options=map.objects.filter(o=>o.type==='beacon'&&!o.done).map(o=>[o,route(o)]).filter(r=>r[1]).sort((a,b)=>a[1].length-b[1].length);
  if(options.length) walkTo(...options[0]);
};
canvas.onclick=e=>{
  const b=canvas.getBoundingClientRect(), u=Math.floor((e.clientX-b.left)*map.rows[0].length/b.width),v=Math.floor((e.clientY-b.top)*map.rows.length/b.height);
  let o=objectAt(u,v);
  if(!o && b.width<600){
    const nearby=map.objects.filter(p=>!p.done && (p.type==='beacon'||p.type==='note') && distance(p,{x:u,y:v})<=2);
    if(nearby.length===1)o=nearby[0];
  }
  if(!o&&!floor(u,v))o=map.objects.find(p=>distance(p,{x:u,y:v})===1);
  walkTo(o||{x:u,y:v});
};
addEventListener('keydown',e=>{
  const key=e.key.toLowerCase(), d=({arrowup:'up',w:'up',arrowdown:'down',s:'down',arrowleft:'left',a:'left',arrowright:'right',d:'right'})[key];
  if(!d&&key!==' '&&key!=='escape')return;
  if(key===' '&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return;
  if(d && e.target.tagName==='BUTTON')e.target.blur();
  e.preventDefault();stop();
  if(key==='escape')return say('Walking cancelled.');
  if(!d){
    if(e.repeat)return;
    const [dx,dy]=dirs[facing];
    const o=last||objectAt(x+dx,y+dy)||map.objects.find(o=>distance(o,{x,y})===1);
    return o?interact(o):say('Move beside a beacon, gate or note first.');
  }
  last=null;facing=d;const [dx,dy]=dirs[d],p=transition(x+dx,y+dy);
  if(p){if(p.jump&&e.repeat)return;x=p.x;y=p.y;paint();}
  else if(!e.repeat)interact(objectAt(x+dx,y+dy));
});
window.render_game_to_text=()=>JSON.stringify({area,x,y,wins:wins.size,visited:[...visited],objects:map.objects,rows:map.rows,walking:!!goal,coordinates:'zero-based tiles from top left, x right, y down',message:$('message').textContent});
window.advanceTime=ms=>{for(let i=0;goal&&i<Math.floor(ms/45);i++)tick();};
// Pixel-sized terrain details are baked once per arrival.
const ink='#152e39';
const palettes={
 gatewatch:['#1b666c','#348c86','#84c6a0','#ecd6a0','#e5bf85','#95835f'],
 rustyard:['#513d42','#875040','#c78753','#edbb78','#daa265','#99523e'],
 fernlight:['#163f3c','#21604a','#71a948','#bdd579','#98be61','#486740'],
 coldwell:['#24476d','#4587a3','#abe9e9','#e8eee0','#b5d8d7','#6393a2'],
 pipeworks:['#213449','#385166','#6c8a88','#a3bcb6','#86a49f','#60727d'],
 hive:['#482953','#78416a','#df8d75','#ffda77','#eeb653','#a27055'],
 emberworks:['#481d37','#9c3537','#ff783b','#c28973','#ac6b5b','#7e4650'],
 sandglass:['#544b86','#8a84be','#ffc596','#ffe4ad','#ebc890','#b58175'],
 tower:['#212743','#384477','#8aa7c7','#cbd1d3','#9eafc6','#697b9b'],
 barracks:['#281d42','#49395b','#9e6a88','#e1baa3','#c49e93','#865f74']
};
function background(){
  const layer=document.createElement('canvas');layer.width=canvas.width;layer.height=canvas.height;
  const g=layer.getContext('2d'),[deep,sea,foam,sand,tile,rock]=palettes[area];
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const noise=(a,b)=>((Math.imul(a+43,73856093)^Math.imul(b+19,19349663))>>>0)%997;
  rect(0,0,layer.width,layer.height,deep);
  map.rows.forEach((row,j)=>[...row].forEach((_,i)=>{
    const X=i*T,Y=j*T,n=noise(i,j);
    if(!floor(i,j)){
      const near=[1,2,3].find(d=>floor(i+d,j)||floor(i-d,j)||floor(i,j+d)||floor(i,j-d));
      if(near)rect(X,Y,T,T,near===1?foam:sea);
      if(n%4===0){rect(X+3,Y+9,12,3,'#ffffff35');rect(X+14,Y+6,6,3,'#ffffff35');}
      if(n%7===0)rect(X+9,Y+17,4,3,'#ffffff24');
      if(i%5===0&&j%5===0){rect(X-4,Y,10,2,'#ffffff28');rect(X,Y-4,2,10,'#ffffff28');}
      if(area==='fernlight'&&n%3===0&&!near){
        rect(X+7,Y+14,6,10,ink);rect(X-2,Y+8,24,10,ink);rect(X,Y+5,20,10,sea);rect(X+4,Y,12,10,foam);
      }
    }
  }));
  map.rows.forEach((row,j)=>[...row].forEach((_,i)=>{
    if(!floor(i,j))return;
    const X=i*T,Y=j*T,n=noise(i,j);
    if(!floor(i,j+1)){
      rect(X-2,Y+T,T+4,15,ink);rect(X,Y+T,T,11,rock);rect(X+3,Y+T,5,9,tile);
      rect(X+17,Y+T,4,11,'#0003');
    }
    rect(X,Y,T,T,n%7?sand:tile);
    if(n%3===0){rect(X+5,Y+7,7,3,'#fff4');rect(X+13,Y+14,4,3,'#67301d29');}
    if(!floor(i,j-1)){rect(X,Y,T,4,'#fff5c5');rect(X,Y-3,T,3,ink);}
    if(!floor(i-1,j))rect(X,Y,3,T,rock);
    if(!floor(i+1,j))rect(X+T-3,Y,3,T,rock);
    if(!floor(i,j+1))rect(X,Y+T-4,T,4,rock);
    if((!floor(i-1,j)||!floor(i+1,j))&&n%3===0){
      rect(X+7,Y+11,3,6,rock);rect(X+3,Y+8,4,5,rock);rect(X+11,Y+6,3,6,rock);
    }
  }));
  // Landmarks stay on the non-walkable rim. Each pattern is an original
  // pixel stamp, tinted with the local palette.
  const stamps={
    gatewatch:['......k......','.....krk.....','....krrrk....','...kroorrk...','..kkkkkkkkk..','...kyyywyk...','...kykykyk...','..kkkkkkkkk..','...kwrrrwk...','...kwwwwsk...','...krrrrok...','..kwwkkwssk..','..kwwkkwssk..','.kkkkkkkkkkk.','kkssssssssskk'],
    rustyard:['......kkk....','.....ksssk...','.....koook...','.....ksssk...','..kk.koook...','.kyykksksk...','kyysykssskkk.','kkkkkkkkkkkkk','krrrskrrrsrsk','kkyykkkyykkok','krrrrkrrrrrsk','kkkkkkkkkkkkk'],
    coldwell:['.....kk.....','....kwsk....','...kwwssk...','..kwwwsssk..','.kwwwswwssk.','kwwssksswssk','kssskssksssk','.kkkkkkkkkk.'],
    pipeworks:['..kkkkkkkkk..','.kssswwssssk.','ksskkkkkkkssk','kswk.....kssk','kssk.....kssk','kkkkk...kkkkk','ksssk...ksssk','kkkkk...kkkkk'],
    hive:['...kkk...kkk...','..kyyyk.kyyyk..','.kyoooykyoooyk.','.kyoooykyoooyk.','..kyyykkkyyyk..','...kkkyyykkk...','....kyoooyk....','....kyoooyk....','.....kyyyk.....','......kkk......'],
    emberworks:['......r.....','.....ro.....','.....roy..r.','..r.rooy.ro.','.roroyyoro..','.rooywyyoor.','..roywwyor..','...rooyor...','..kkkkkkkk..','.kssssssssk.','kkkkkkkkkkkk'],
    sandglass:['.....kkk.....','....kwwwk....','..kkwwwwwkk..','.kwwwwwwwwsk.','kwwwwwwwwsssk','ksssssssssssk','.kkkkkkkkkkk.'],
    tower:['.....kk.....','....kyyk....','...kywwyk...','..kywwssyk..','.kywwsssyyk.','..kysssyyk..','...kyssyk...','....kyyk....','.....kk.....'],
    barracks:['.kk..kk..kk.','.kwkkwwkkwk.','.kwwwwwwssk.','..kssssssk..','..kwskkswk..','..kwskkswk..','..kwwwwssk..','.kwwwwwwssk.','kkkkkkkkkkkk']
  };
  const stamp=stamps[area], colors={k:ink,w:'#fff4ca',y:'#ffdf58',s:rock,r:'#cf4535',o:'#ff9252'};
  function mark(u,v,scale){
    const left=u*T-Math.floor(stamp[0].length*scale/2),top=v*T-Math.floor(stamp.length*scale/2);
    stamp.forEach((line,j)=>[...line].forEach((p,i)=>{if(colors[p])rect(left+i*scale,top+j*scale,scale,scale,colors[p]);}));
  }
  if(area==='gatewatch'){
    for(const [u,v] of [[7,15],[51,15],[7,36],[51,36]]){
      rect(u*T-50,v*T+47,100,7,'#b8f4cd');rect(u*T-29,v*T+60,37,5,'#97d7b0');
      mark(u,v,7);
    }
    // The plaza compass is a mosaic in the floor, with four paved approaches.
    g.save();g.translate(29*T,26*T+12);g.globalAlpha=.67;
    for(let j=0;j<4;j++){
      for(let z=120;z<(j%2?420:300);z+=24){
        rect(-16,z,32,20,'#d4ac72');rect(-13,z+3,26,12,'#f7dc9b');
      }
      g.rotate(Math.PI/2);
    }
    for(let d=0;d<32;d++){
      rect(-6,-109,12,d%4===0?21:10,rock);
      g.rotate(Math.PI/16);
    }
    for(let j=0;j<8;j++){
      const h=j%2?60:85;
      g.beginPath();g.moveTo(-19,-17);g.lineTo(0,-h);g.lineTo(19,-17);g.lineTo(0,0);g.fillStyle=j%2?'#b98d5e':'#95744b';g.fill();
      g.beginPath();g.moveTo(0,-h);g.lineTo(19,-17);g.lineTo(0,0);g.fillStyle='#fff2b8';g.fill();
      g.rotate(Math.PI/4);
    }
    rect(-12,-12,24,24,rock);rect(-7,-7,14,14,'#fff3b7');g.restore();
  }else if(stamp){
    for(let v=6;v<map.rows.length-3;v+=6)for(let u=6+(v%12?3:0);u<map.rows[0].length-3;u+=7){
      let clear=true;
      for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)if(floor(u+i,v+j))clear=false;
      if(clear&&noise(u,v)%3!==0&&u+v>14)mark(u,v,5);
    }
  }
  // North marker on the outer rim.
  g.translate(92,95);g.fillStyle='#fff1bc';g.font='bold 30px monospace';g.textAlign='center';g.fillText('N',0,-43);
  for(let i=0;i<4;i++){g.fillStyle=i===0?'#ff8650':'#ffefc1';g.beginPath();g.moveTo(0,-36);g.lineTo(8,0);g.lineTo(-8,0);g.fill();g.rotate(Math.PI/2);}
  rect(-5,-5,10,10,ink);
  return layer;
}
function paint(){
  const g=ctx;g.drawImage(terrain,0,0);
  const box=(a,b,w,h,c)=>{g.fillStyle=c;g.fillRect(a,b,w,h);};
  for(const p of path)box(p.x*T+8,p.y*T+8,9,9,'#bb4b2e');
  for(const o of map.objects){
    const X=o.x*T+12,Y=o.y*T+12;
    g.save();g.translate(X,Y);
    if(o.type==='exit'){
      box(-12,-12,24,24,ink);box(-9,-9,18,18,o.locked?'#876454':'#0a9986');
      if(o.locked){box(-4,-6,8,10,'#ffd592');box(-2,-4,4,5,ink);box(-6,0,12,6,'#ffd592');}
      else{box(-6,-6,12,13,'#fffee1');box(-3,-3,6,10,ink);}
    }else if(o.type==='jump'){
      box(-10,-10,20,20,ink);box(-7,-7,14,14,'#47beff');box(-4,-4,8,8,'#d2ffff');
    }else if(o.type==='note'){
      box(-15,-12,30,24,ink);box(-12,-9,24,18,o.done?'#95e3bf':'#fffbea');box(-9,-6,18,3,ink);box(-6,0,12,3,ink);
    }else{
      box(-10,7,20,6,ink);box(-4,-5,8,15,ink);
      g.save();g.translate(0,-8);g.rotate(Math.PI/4);box(-14,-14,28,28,ink);box(-10,-10,20,20,o.done?'#23966f':'#ffab16');box(-7,-7,14,14,o.done?'#a1eb9b':'#fff555');g.restore();
      if(o.seal){box(-13,-34,26,8,ink);for(const d of [-13,-3,7])box(d,-40,6,9,ink);}
      if(o.done){box(-6,-8,5,5,ink);box(-1,-4,4,4,ink);box(3,-13,4,9,ink);}
    }g.restore();
  }
  // A hooded surveyor with a scarf and boots.
  const sprite=['...kkkkkk...','..krrrrrrk..','.krroooorrk.','krrroorrrrok','krrkkkkkkkkk','krkwwwwwwwwk','krkwkkwwkkwk','krrwwwwwwwwk','.krrrrrrrrk.','kookyyyyykok','kwwkbbbbbkww','kkkkbbbbkkkk','..kkk..kkk..'];
  const colors={k:ink,r:'#f04b32',o:'#ff9561',w:'#fff8cd',y:'#ffde42',b:'#356b89'};
  sprite.forEach((r,j)=>[...r].forEach((p,i)=>{if(colors[p])box(x*T-12+i*4,y*T-27+j*4,4,4,colors[p]);}));
}
enter('gatewatch','hunterhq');
