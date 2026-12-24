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
    if (left > 0) return 'Mark ' + left + ' more beacon' + (left===1?'':'s') + (within.length ? ' across Gatewatch Plaza, Rust Yard and Fernlight Gate.' : ' anywhere on the survey.');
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
        next = { id:'survey', name:'Gatewatch · '+n+'/'+total, where:maps[key].name, step:maps[key].hint,
          targets:open.map(b => ({map:id(key),x:b.at[0],y:b.at[1],label:b.seal?'Survey seal':'Survey beacon'})) };
        break;
      }
      for (const {to} of exits(key)) if (maps[to] && !seen.has(to) && !lock(s,key,to)) { seen.add(to); queue.push(to); }
    }
    const home = { id:'survey-home', name:n===total?'Survey complete':'Return to HQ', where:'Hunter Association',
      step:n===total?'Take the finished survey to the desk.':'Leave through Gatewatch Plaza.',
      targets:[{map:id(HQ),x:20,y:23,label:'Survey desk'}] };
    const note = { id:'survey-note', name:'Field note', where:here.name, step:'Read the local route clue.',
      targets:[{map:mapId,x:here.noteAt[0],y:here.noteAt[1],label:'Field note'}] };
    return [next,home,note].filter(Boolean).map(g=>({...g,kind:'side',ready:false}));
  }
  const themes = {
    gatewatch:['meadow','morning','t_fountain','npc_scholar'], rustyard:['steppe','gold','f_crate','npc_miner'],
    fernlight:['grove','breeze','t_mushroom','npc_farmer'], coldwell:['frost','aurora','o_crystal','npc_fisherman'],
    pipeworks:['crypt','inside','o_pillar','npc_miner'], hive:['moor','glow','t_lantern','npc_scholar'],
    emberworks:['highlands','ember','t_torch','npc_blacksmith'], sandglass:['heath','white','o_pillar','npc_merchant'],
    tower:['crypt','inside','t_statue','npc_librarian'], barracks:['crypt','inside','t_banner','npc_captain']
  };
  const world = { name:'Gatewatch', legend:['👑 You','◉ Gate','◆ Beacon','⚑ Field note'] };
  for (const [key,a] of Object.entries(maps)) {
    const [look,hour] = themes[key];
    const scene = { key, name:a.name, campaign, areaMap:true, surveyKey:key, fights:[], links:[], labels:[],
      size:[a.rows[0].length,a.rows.length], spawn:a.exits[0].land, retryHere:true, biome:look, look:'field', outdoor:hour!=='inside' };
    AJ.scenes.set(id(key),scene);
  }
  function gate(m, key, e) {
    const [x,y]=e.at[0], name=e.to===HQ?'Hunter Association':e.name;
    m.objs.push({x,y,key:'lm_gate',act:'survey_gate',from:key,to:e.to,name,target:target(key,e.to),areaDoor:true,scale:0.9,light:'#76efdf',block:true});
    (m.mapSites ??= []).push({x,y,name,icon:'lm_gate',kind:'tower'});
    (m.routes ??= []).push({x,y,name,surveyGate:true});
  }
  function attach(m) {
    if (m.id!==id(HQ) || m.objs.some(o=>o.act==='survey_gate')) return;
    gate(m,HQ,entry);
    m.npcs.push({id:'survey:desk',x:20,y:23,home:{x:20,y:23},key:'npc_scholar',name:'Survey desk',wander:0,areaDoor:true,
      lines:['The brass gate leads to Gatewatch Plaza. Mark the crystals in the field and bring the count back here.']});
  }
  function build(scene,W) {
    const key=scene.key, a=maps[key], [look,hour,prop,guide]=themes[key];
    const area={name:a.name,look,hour,room:scene.outdoor?null:'wood',exits:[],fights:[],
      props:a.props.map(([x,y])=>[prop,x,y,1.15]), jumps:a.jumps.map(j=>[...j,'Shifting Stair']),
      people:a.desks.map((at,i)=>({at,name:['Field guide','Signal keeper','Route clerk'][i],sprite:[guide,'npc_guard','npc_merchant'][i],
        role:'Survey crew',lines:[i===1?'A seal is a tall obelisk. Mark it like any other beacon.':i===2?'Check the map for gates. The gold flag points toward the next signal.':a.hint]}))};
    const m=AR.build(scene,W,{world,key,area,rows:a.rows});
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
    if (n===total) return ['All '+total+' lights are accounted for. We can bring the night crew home.', 'Look up. From here the ten districts make a single constellation.'];
    return [n ? n+' of '+total+' signals marked. The crew is still out there.' : 'The night crew went out to chart the gates. Only their signal lights came back on.',
      'Take the brass gate beside me. Mark each crystal and obelisk with A. Your flag will point to the next one.',
      'Five marks in the first three districts open two more gates. Bring the full count back here.'];
  }
  root.AVGatewatch={ desk, maps, keyOf, count, total, uid, lock, goals, build, attach };
})(globalThis);
