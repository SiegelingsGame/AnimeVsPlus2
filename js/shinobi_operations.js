/* Pure tile plans and patrol rules. Godot: TileMap layers and a step signal. */
(function (root) {
  'use strict';
  const world = root.AVAreaData.worlds.find(w => w.universe === 'Naruto');
  const plans = {
    fivegate: (x,y) => y < 12 ? x % 6 !== 3 && x % 6 !== 2 && x % 6 !== 4 : y > 25 && Math.abs(x-21) > 30-y+3,
    hollowlog: (x,y) => Math.abs(x-21) < 5 && y > 13 && y < 17 || Math.abs(x-21) > 9 && (x+y)%9 < 5,
    lowmoss: (x,y) => Math.abs(y-15-Math.round(3*Math.sin(x/4))) < 2 || Math.abs(y-24+Math.floor(x/10)) < 2,
    rainhook: (x,y) => y>11 && y<26 && (y%8<3 ? x<26 : y%8>4 && x>15),
    kitefall: (x,y) => Math.abs(x-21+Math.round(7*Math.sin(y/3))) > 8,
    bellcourt: (x,y) => Math.abs(Math.hypot(x-21,(y-19)*1.3)-9)<2 && Math.abs(y-19)>1,
    glassdune: (x,y) => (x+Math.round(4*Math.sin(y/4)))%10<4 && y%7>1,
    emberleaf: (x,y) => x>=16 && x<=18 && y<25 || y>=24 && x>=24,
    inkwell: (x,y) => x%7<2 && y%6>0 || y===15 && x>23,
    frostreed: (x,y) => Math.hypot(x-24,y-20)<8 || x+y<24,
    paperlantern: (x,y) => (x+2*y)%13<5 || (2*x-y+39)%17<3,
    watchbell: (x,y) => Math.abs(x-21)>5 && (y<14 || y>23) || y===22 && x<24,
    quietground: (x,y) => Math.abs(Math.abs(x-21)-Math.abs(y-19))<2,
    echovault: (x,y) => Math.abs(x-21)+Math.abs(y-19)>14 || (x%5===0 && y%5===0)
  };
  // Each watch covers the main road, leaving an exposed or sheltered flank.
  const watches = {
    hollowlog:[21,19], lowmoss:[20,18], rainhook:[23,21], kitefall:[19,17],
    bellcourt:[21,20], glassdune:[22,18], emberleaf:[21,17], inkwell:[19,20],
    frostreed:[23,19], paperlantern:[20,21], watchbell:[22,17],
    quietground:[21,18], echovault:[19,21]
  };
  const dressing = {
    fivegate:[['leaf_dummy',17,25],['leaf_dummy',17,27],['nk_bell',23,27]],
    inkwell:[['nk_ledger',18,25],['nk_ledger',18,27],['nk_lamp',24,25],['nk_sheetred',24,26]],
    watchbell:[['nk_bell',19,27],['nk_bell',23,27],['nk_rope',23,25],['nk_candle',19,25]],
    echovault:[['nk_stonelamp',17,27],['nk_stonelamp',25,26],['nk_bell',19,24],['nk_bell',23,24],['nk_bell',21,24]]
  };
  // The second half of each late signal lives in the landscape.
  const deadDrops = {
    frostreed:[14,24,'Discard the last reed.'], paperlantern:[30,24,'Add the reflection of the flame.'],
    watchbell:[26,24,'Count the bridge as a third bank.'], quietground:[16,24,'Subtract the ferry bell.'],
    echovault:[28,24,'This time count both sounds, then add a third.']
  };
  for (const [key,a] of Object.entries(world.areas)) {
    if (dressing[key]) a.props=[...(a.props||[]),...dressing[key]];
    if (deadDrops[key]) {
      const [x,y,hint]=deadDrops[key];
      a.operation.drop={x,y,hint};
    }
    const wet = ['lowmoss','rainhook','emberleaf','frostreed'].includes(key);
    const wall = a.room ? ' ' : wet ? '~' : ['fivegate','hollowlog','quietground'].includes(key) ? 'T' : '#';
    const floor = a.room ? 'f' : a.role==='hub' || a.role==='town' ? ':' : '.';
    const grid = Array.from({length:39},(_,y)=>Array.from({length:43},(_,x)=>
      x<6 || x>36 || y<8 || y>30 || plans[key](x,y) ? wall : floor));
    function pave(x,y,road=false) {
      if (x<6 || x>36 || y<8 || y>30) return;
      grid[y][x] = a.room ? 'f' : grid[y][x]==='~' ? 'b' : road ? '=' : grid[y][x]===wall ? floor : grid[y][x];
    }
    const points = [...a.exits.flatMap(e=>[...e.at,e.land]), ...a.fights.map(f=>f.at),
      ...(a.people||[]).map(p=>p.at), ...[...a.props||[],...a.items||[],...a.secret?.parts||[]].map(p=>p.slice(1,3))];
    if(a.rest) points.push(a.rest);
    if(a.operation?.drop) points.push(deadDrops[key]);
    for(const [x,y,w,h] of a.houses||[]) for(let i=x-1;i<=x+w;i++) for(let j=y-1;j<=y+h;j++) pave(i,j);
    for(const [x,y] of points) {
      for(let i=x-1;i<=x+1;i++) for(let j=y-1;j<=y+1;j++) pave(i,j);
      for(let i=Math.min(x,21);i<=Math.max(x,21);i++) pave(i,y);
    }
    for(let y=8;y<=30;y++) {
      pave(21,y,true);
      if (y>14 && y<24) for(const x of [16,26]) pave(x,y);
      if(key==='fivegate') for(const x of [9,15,27,33]) if(y<=18) pave(x,y,true);
    }
    for(let x=6;x<=36;x++) {
      if(key==='fivegate') { pave(x,17,true); pave(x,18); }
      else if(x>=15 && x<=27) { pave(x,16); pave(x,19); pave(x,22); }
    }
    if (a.operation) {
      const [cx,cy] = a.operation.zone = watches[key];
      for(let x=cx-3;x<=cx+3;x++) {
        pave(x,cy); pave(x,cy-1); pave(x,cy+1);
      }
    }
    root.AVAreaLayouts[key]=grid.map(row=>row.join(''));
  }
  const flag = (key,field) => 'shinobi:'+key+':'+field;
  function status(s,key) {
    const a=world.areas[key], op=a?.operation;
    if(!op) return null;
    const get=field=>s.ws.keys[flag(key,field)] || 0;
    const found=get('drop');
    const code=found ? ({frostreed:'2',paperlantern:'2',watchbell:'3',quietground:'2',echovault:'3'})[key] : op.code;
    return {...op, code, found, bonus:get('bonus'), decoded:get('decoded'), clue:op.clue + (found ? ' '+op.drop.hint : ''), intel:get('intel'), route:get('route'), alert:get('alert'), runs:get('runs'),
      done:root.AVWorldAreas.cleared(s,root.AVWorldAreas.id(key),op.target)};
  }
  function scout(s,key) {
    s.ws.keys[flag(key,'intel')]=1;
    const op=status(s,key);
    // Retreat to the informant to call off reinforcements, even after defeat.
    if(op.alert && (!op.done || s.ws.keys[flag(key,'retry')])) {
      delete s.ws.keys[flag(key,'alert')];
      delete s.ws.keys[flag(key,'route')];
      return true;
    }
    return false;
  }
  function cross(s,key,x,y) {
    const op=status(s,key);
    if(!op || op.route || op.done && !s.ws.keys[flag(key,'retry')] || y!==op.zone[1]) return;
    if(Math.abs(x-op.zone[0])<=2) return op.alert===1 ? undefined : 'patrol';
    resolve(s,key,'flank');
    return 'flank';
  }
  function resolve(s,key,choice) {
    const op=status(s,key);
    if(choice==='withdraw') { s.ws.keys[flag(key,'alert')]=1; return; }
    const route=choice==='flank' ? choice : op.intel && String(choice)===String(op.code) ? 'signal' : 'engage';
    s.ws.keys[flag(key,'corrected')]=op.found && route==='signal' ? 1 : 0;
    s.ws.keys[flag(key,'route')]=route;
    s.ws.keys[flag(key,'alert')]=route==='engage' ? 2 : 0;
  }
  function retry(s,key) {
    const op=status(s,key);
    if(!op?.done || s.ws.keys[flag(key,'retry')] || (op.decoded && !['A','S'].includes(op.rank))) return false;
    for(const f of ['alert','route','drop']) delete s.ws.keys[flag(key,f)];
    s.ws.keys[flag(key,'retry')]=1;
    return true;
  }
  function reward(s,key,rng) {
    const op=status(s,key), drops=[];
    if(!op?.route || !op.done || (op.runs && !s.ws.keys[flag(key,'retry')])) return drops;
    const tune=root.AVData.SHINOBI;
    if (op.route==='signal' && !s.ws.keys[flag(key,'decoded')]) {
      s.ws.keys[flag(key,'decoded')]=1;
      const count=Object.keys(world.areas).filter(k=>s.ws.keys[flag(k,'decoded')]).length;
      if(tune.signals[count]) drops.push(tune.signals[count]);
    }
    if(!op.runs && tune.prizes[key]) drops.push(...tune.prizes[key]);
    if(s.ws.keys[flag(key,'corrected')] && op.route==='signal' && !op.bonus) {
      s.ws.keys[flag(key,'bonus')]=1;
      drops.push(['arms',rng.pick(tune.arms)]);
    } else if(['A','S'].includes(op.rank) && rng.chance(op.alert ? tune.loud : tune.quiet)) drops.push(['arms',rng.pick(tune.arms)]);
    s.ws.keys[flag(key,'runs')]=op.runs+1;
    delete s.ws.keys[flag(key,'retry')];
    return drops;
  }
  root.AVOperations={world,findDrop:(s,k)=>{s.ws.keys[flag(k,'drop')]=1;},decoded:s=>Object.keys(world.areas).filter(k=>s.ws.keys[flag(k,'decoded')]).length,status,scout,cross,resolve,retry,reward,active:(s,k)=>!!s.ws.keys[flag(k,'retry')]};
})(typeof window!=='undefined'?window:globalThis);
