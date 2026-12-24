/* Gatewatch is a field survey, separate from battle and Mission Board clears.
 * Godot: use the same tile records and saved survey:<area>:<beacon> flags. */
(function (root) {
  'use strict';
  const maps = root.AVSurveyMaps, AJ = root.AVAnimeJourneys, AR = root.AVWorldAreas;
  const HQ = 'hunterhq', plaza = 'gatewatch', id = AJ.id;
  const campaign = AJ.scenes.get(id(HQ)).campaign;
  const keyOf = mapId => AJ.scenes.get(mapId)?.surveyKey;
  const uid = (key, beacon) => 'survey:' + key + ':' + beacon;
  const marked = (s, key, b) => !!s.ws?.gone?.[uid(key, b)];
  const count = (s, within = []) => Object.entries(maps).reduce((n,[key,a]) =>
    n + (within.length && !within.includes(key) ? 0 : a.beacons.filter(b => marked(s,key,b.key)).length), 0);
  const total = Object.values(maps).reduce((n,a)=>n+a.beacons.length,0);
  const entry = { to: plaza, at: [[19,23]], land: [19,24], face: 'down', name: maps[plaza].name };
  const exits = key => key === HQ ? [entry] : maps[key].exits;
  const target = (from, to) => {
    const e = exits(to).find(d => d.to === from);
    return { to:id(to), x:e.land[0], y:e.land[1], dir:e.face };
  };
  function lock(s, from, to) {
    const e = exits(from).find(d => d.to === to);
    if (!e) return 'No route from here.';
    if (!e.requires) return null;
    const { by, within, count: need } = e.requires;
    const missing = by.filter(([a,b]) => !marked(s,a,b));
    if (missing.length) return 'Mark the seal in ' + missing.map(([k]) => maps[k].name).join(' and ') + ' first.';
    const left = need - count(s,within);
    if (left > 0) return 'Mark ' + left + ' more beacon' + (left===1?'':'s') + (within.length ? ' across Seoul Crossing, Last Train Station and Goblin Forest.' : ' anywhere on the survey.');
    return null;
  }
  // The nearest unfinished area by open gates. Local targets are resolved by the journal,
  // including the jump to take when the next beacon lies on another floor.
  function goals(s, mapId) {
    const start = keyOf(mapId), here = maps[start], n = count(s);
    const queue = [start], seen = new Set(queue);
    let next;
    for (const key of queue) {
      const open = maps[key].beacons.filter(b => !marked(s,key,b.key));
      if (open.length) {
        next = { id:'survey', name:'Gate survey · '+n+'/'+total, where:maps[key].name, step:maps[key].hint,
          targets:open.map(b => ({map:id(key),x:b.at[0],y:b.at[1],label:b.seal?'Survey seal':'Survey beacon'})) };
        break;
      }
      for (const {to} of exits(key)) if (maps[to] && !seen.has(to) && !lock(s,key,to)) { seen.add(to); queue.push(to); }
    }
    const home = { id:'survey-home', name:n===total?'Survey complete':'Return to HQ', where:'Hunter Association',
      step:n===total?'Take the finished survey to the desk.':'Leave through Seoul Crossing.',
      targets:[{map:id(HQ),x:20,y:23,label:'Survey desk'}] };
    const note = { id:'survey-note', name:'Field note', where:here.name, step:'Read the local route clue.',
      targets:[{map:mapId,x:here.noteAt[0],y:here.noteAt[1],label:'Field note'}] };
    return [next,home,note].filter(Boolean).map(g=>({...g,kind:'side',ready:false}));
  }
  const themes = {
    gatewatch:['storm','deep','anime_neon','npc_scholar'], rustyard:['storm','deep','anime_stair','npc_miner'],
    fernlight:['grove','breeze','t_mushroom','npc_farmer'], coldwell:['frost','aurora','o_crystal','npc_fisherman'],
    pipeworks:['crypt','inside','hueco_lantern','npc_miner'], hive:['moor','glow','t_lantern','npc_scholar'],
    emberworks:['ember','ember','t_torch','npc_blacksmith'], sandglass:['heath','white','t_statue','npc_merchant'],
    tower:['crypt','inside','t_torch','npc_librarian'], barracks:['crypt','inside','lm_obelisk','npc_captain']
  };
  const world = { flowers:{storm:['t_lamp','t_lamp'],ember:['o_rubble','o_rubble']}, name:'Seoul Gate Survey', legend:['👑 You','◉ Gate','◆ Beacon','⚑ Field note'] };
  for (const [key,a] of Object.entries(maps)) {
    const [look,hour] = themes[key];
    const scene = { key, name:a.name, campaign, areaMap:true, surveyKey:key, fights:[], links:[], labels:[],
      size:[a.rows[0].length,a.rows.length], spawn:a.exits[0].land, retryHere:true, biome:look, look:'field', outdoor:hour!=='inside' };
    AJ.scenes.set(id(key),scene);
  }
  function gate(m, key, e) {
    const [x,y]=e.at[0], name=e.to===HQ?'Hunter Association':e.name;
    const red = e.to==='coldwell', fire = ['tower','emberworks','barracks'].includes(e.to);
    const rift = red ? 'survey_red' : fire ? 'survey_fire' : 'survey_blue';
    m.objs.push({x,y,key:rift,act:'survey_gate',from:key,to:e.to,name,target:target(key,e.to),areaDoor:true,scale:1.42,light:red?'#ff244c':fire?'#ff8634':'#50ceff',block:true});
    (m.mapSites ??= []).push({x,y,name,icon:rift,kind:'tower'});
    (m.routes ??= []).push({x,y,name,surveyGate:true});
  }
  function attach(m) {
    if (m.id!==id(HQ) || m.objs.some(o=>o.act==='survey_gate')) return;
    gate(m,HQ,entry);
    m.npcs.push({id:'survey:desk',x:20,y:23,home:{x:20,y:23},key:'npc_scholar',name:'Survey desk',wander:0,areaDoor:true,
      lines:['The blue rift leads to Seoul Crossing. Mark the crystals in the field and bring the count back here.']});
  }
  // Paint over the existing survey grid. Only solid terrain receives architecture.
  function dress(m,W,key,a) {
    const {K,idx}=W, city=key==='gatewatch'||key==='rustyard';
    const row={gatewatch:0,rustyard:0,pipeworks:96,emberworks:36,sandglass:108,tower:36,barracks:36,hive:48}[key];
    if (row==null) return;
    delete m.tileLook;
    delete m.lookAt;
    m.groundArtSet='campaigns';
    m.groundArt=new Uint8Array(m.w*m.h);
    m.objs=m.objs.filter(o=>o.act || a.props.some(([x,y])=>x===o.x && y===o.y));
    const add=(x,y,sprite,scale,light)=>m.objs.push({x,y,key:sprite,scale,light,block:true});
    const solid=(x,y)=>a.rows[y]?.[x]==='#';
    for (let y=0;y<m.h;y++) for (let x=0;x<m.w;x++) {
      const i=idx(m,x,y), c=a.rows[y][x], v=(x*3+y*5+x*y)%2;
      if (c===' ') continue;
      m.groundArt[i]=row+(c==='#'?7:city?1:c==='f'?5:1)+v;
      if (city) {
        m.height[i]=1;
        if (c==='#') continue;
        const road=key==='gatewatch' && (Math.abs(y-26)<=1 || Math.abs(x-29)<=1);
        if (road) {
          m.groundArt[i]=3+v;
          if ([12,17,26,32,41,46].includes(x) && Math.abs(y-26)<=1) m.groundArt[i]=74;
          if ([17,23,29,35].includes(y) && Math.abs(x-29)<=1) m.groundArt[i]=73;
        }
      } else if (key==='emberworks' && c==='#' && (x+y*3)%11<7) {
        m.tiles[i]=K.WATER; m.groundArt[i]=45+v; m.waterBiome='ember';
      } else if (key==='sandglass' && c==='.' && x%4===0) m.groundArt[i]=113+v;
    }
    const silhouettes={
      gatewatch:['skyline',4.2,[[4,24],[5,31],[14,10],[43,10],[52,24],[24,18],[34,18],[22,32],[36,32]]],
      rustyard:['skyline',3.8,[[6,37],[14,35],[27,10]]],
      pipeworks:['spire',3.2,[[6,41],[11,41],[32,10]]],
      sandglass:['colossus',4.1,[[26,37],[32,37],[40,14],[18,30]]],
      tower:['citadel',3.4,[[23,10],[29,10]]],
      barracks:['citadel',3.8,[[25,40],[33,40]]]
    }[key];
    if (silhouettes) {
      const [sprite,scale,spots]=silhouettes;
      for (const [x,y] of spots) if (['#',' '].includes(a.rows[y]?.[x])) add(x,y,'survey_'+sprite,scale);
    }
    if (city) {
      m.litStreets=true;
      // Keep the pavement passable for saves made before the evacuation.
      if (key==='gatewatch') {
        for (const [x,y,sprite,light] of [[25,22,'anime_neon','#ff6bd0'],[33,22,'t_lamp','#99deff'],
          [25,24,'o_police','#498bff'],[33,24,'o_car'],[25,28,'t_lamp','#ffb383'],[33,28,'anime_neon','#fa60da']])
          m.objs.push({x,y,key:sprite,scale:1.5,light,block:false});
      }
      const blocks=key==='gatewatch' ? [[10,9],[39,9],[7,22],[45,22],[20,13],[34,13],[7,29],[45,29],[20,35],[33,35],[24,6],[30,6]]
        : [[12,10],[20,10],[30,10],[7,17],[20,17],[30,17],[12,27],[18,27],[12,36],[20,36],[30,36],[36,36]];
      blocks.forEach(([x,y],i)=>{
        if (![0,1,2].every(j=>[0,1,2,3,4].every(k=>solid(x+k,y+j)))) return;
        m.buildings.push({x,y,w:5,d:3,wallH:26+8*(i%3),type:'owhouse',theme:i%2?'concrete':'neon',
          name:['Night Market','Guild Office','Metro','Clinic'][i%4],noDoor:true,door:{x:x+2,y:y+2}});
      });
      const signs=key==='gatewatch'?[[6,24,'anime_neon'],[12,24,'t_lamp'],[13,24,'o_police'],[17,23,'anime_neon'],[40,24,'o_car'],[46,24,'t_lamp'],[51,24,'anime_neon'],[27,11,'t_lamp'],[31,11,'o_police'],[27,39,'anime_neon'],[31,39,'t_lamp']]
        : [[7,38,'anime_neon'],[10,38,'anime_train'],[19,12,'t_lamp'],[29,12,'anime_neon']];
      for (const [x,y,k] of signs) if (solid(x,y)) add(x,y,k,k==='anime_train'?2.8:1.55,k==='anime_neon'?'#fa58ce':'#83dfff');
    }
  }
  function build(scene,W) {
    const key=scene.key, a=maps[key], [look,hour,prop,guide]=themes[key];
    const area={name:a.name,look,hour,room:scene.outdoor?null:'wood',exits:[],fights:[],
      props:a.props.map(([x,y])=>[prop,x,y,1.15]), jumps:a.jumps.map(j=>[...j,'Shifting Stair']),
      people:a.desks.map((at,i)=>({at,name:['Field guide','Signal keeper','Route clerk'][i],sprite:[guide,'npc_guard','npc_merchant'][i],
        role:'Survey crew',lines:[i===1?'A seal is a tall obelisk. Mark it like any other beacon.':i===2?'Check the map for gates. The gold flag points toward the next signal.':a.hint]}))};
    const m=AR.build(scene,W,{world,key,area,rows:a.rows});
    dress(m,W,key,a);
    m.sceneIntro = {
      gatewatch:'Dispatch · 02:13. Seoul Crossing is under evacuation. Check the station to the south and the forest rift to the east.',
      rustyard:'The turnstiles are still counting passengers. The platform has been empty for hours.',
      coldwell:'The old Red Gate is open again. The rescue line is holding. You can still go back.',
      fernlight:'Someone has hung the missing commuters’ transit cards from the trees.',
      pipeworks:'A voice in the chapel calls your name. Your radio is off.',
      hive:'There is a hole in the roof of every chamber. Whatever lived here can fly now.',
      emberworks:'The mining lamps went out one by one. The rock itself is glowing.',
      sandglass:'Tokyo sent the first warning. Those are footsteps, and you are standing on a stair.',
      tower:'Across the flames you can see Seoul Crossing, seven floors below you.',
      barracks:'A radio crackles behind the throne. For the first time tonight, the crew answers.'
    }[key];
    const occupied=new Set([...a.exits.map(e=>e.at[0]), ...a.exits.map(e=>e.land), ...a.beacons.map(b=>b.at),a.noteAt].map(String));
    m.objs=m.objs.filter(o=>!occupied.has(W.key(o.x,o.y)));
    for (const e of a.exits) gate(m,key,e);
    for (const b of a.beacons) {
      const [x,y]=b.at, name=b.seal?'Survey seal':'Survey beacon', sprite=b.seal?'lm_obelisk':'o_crystal';
      m.objs.push({x,y,name,key:sprite,scale:b.seal?1.55:1.35,act:'survey_beacon',beacon:b.key,uid:uid(key,b.key),block:true,light:'#ffdb63'});
    }
    const [x,y]=a.noteAt;
    m.objs.push({x,y,name:'Field note',key:'t_mailbox',act:'survey_note',block:true,scale:1.3});
    m.mapSites.push({x,y,name:'Field note',icon:'t_mailbox',kind:'tower'});
    return m;
  }
  function desk(s) {
    const n=count(s);
    if (n===total) return ['All '+total+' lights are accounted for. We can bring the night crew home.', 'Look up. From here the streetlights are coming back on, block by block. A constellation over Seoul.'];
    const report = n>=24 ? 'The tower has opened. Follow the missing crew down through the burning city.'
      : count(s,['gatewatch','rustyard','fernlight'])>=5 ? 'We have a route to the Red Gate scar and Ghost Castle. Look north and east.'
      : 'Start at the station and Goblin Forest. Five marks including Seoul open the glacier and Ghost Castle.';
    return [n ? n+' of '+total+' signals marked. The crew is still out there.' : 'Eight Gates opened on the same Seoul street. Dispatch lost the night crew at the crossing.',
      'Take the blue rift beside me. Mark each crystal and obelisk with A. Your flag will point to the next one.',
      report];
  }
  root.AVGatewatch={ desk, maps, keyOf, count, total, uid, lock, goals, build, attach };
})(globalThis);
