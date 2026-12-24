/* Five courier runs. Persistent keys identify the scroll, its delivery and the final bell.
 * The paths below are tile centre lines shared by both camera modes. */
(function(root){
  'use strict';
  const home='shinobi', market='market', last='proving', village=root.AVShinobi.id;
  const id=k=>k===home?village:village+':'+k;
  const runs=[
    ['rain','library','Ink','Mist','A ledger survived the flood. Its letters run when wet.','The records are drying on the rafters. We can finally count the missing boats.'],
    ['sand','bath','Steam','Smoke','Carry this hot spring permit. Think of what rises from boiling water.','The bathhouse can open its cisterns to the families from the dunes.'],
    ['kite','caves','Flame','Wind','Carry a lantern wick down from the cliffs. What survives inside a sheltered lamp?','The lanterns are lit. The miners can follow their reflections out.'],
    ['ferry','lake','Ice','Rain','The ferry master needs a winter chart. What forms on still water when it freezes?','I marked the thin patches. The sleds will cross safely tonight.'],
    ['log','bell','Echo','Thunder','The watch sent a hollow log as a drum. What answers your shout in a ravine?','The sentries know the signal. Let the tower answer the market.']
  ];
  const inner=runs.map(r=>r[0]),outer=runs.map(r=>r[1]);
  const keys=[market,...inner,...outer,last], keyOf=map=>keys.find(k=>id(k)===map);
  const uid=k=>'fivegate:'+k, done=(s,k)=>!!s.ws?.gone?.[uid(k)];
  const count=s=>runs.reduce((n,[a,b])=>n+Number(done(s,a))+Number(done(s,b)),0);
  // Name, ground palette, border, dispatch coordinate, landmark, route directions.
  const locations={
    market:['Courier Practice','meadow','trees',null,'leaf_stall','Five roads, five missing dispatches. Collect a scroll on each road and deliver it beyond the far gate.'],
    rain:['Rainhook Gorge','storm','water',[9,11],'shinobi_rain_pipe','The courier left a waterproof case by the upper bend.'],
    sand:['Glassdune Flats','coast','rock',[30,12],'sand_awning','Follow the sunken road east to a caravan stranded in the sand.'],
    kite:['Kitefall Cliffs','highlands','void',[20,16],'leaf_banner','The winds have torn the signal flags free. Follow the ridge to the inner landing.'],
    ferry:['Lowmoss Ferry','marsh','water',[11,20],'rain_drum','The ferry is tied up downstream. Use the plank crossings to reach the chart.'],
    log:['Hollow Log Trail','grove','trees',[29,19],'leaf_dummy','A watch drum rolled into the eastern clearing. Listen for a hollow knock.'],
    library:['Inkwell Library','storm','rock',[30,9],'f_bookshelf','The archive moved upstairs after the canal burst. Only a courier with the right word can enter the stacks.'],
    bath:['Emberleaf Bathtown','meadow','water',[10,10],'leaf_lantern','Hot springs feed the canal. Cross at the north bathhouse.'],
    caves:['Paper Lantern Caves','crypt','rock',[31,9],'t_lantern','The miners hung a lantern at each turn. Follow them to the northeast chamber.'],
    lake:['Frostreed Lake','frost','water',[20,7],'o_crystal','The water looks still. Keep to the bank until you see the ice warden.'],
    bell:['Watchbell Tower','storm','void',[20,7],'rain_signal','The tower has no front stair. Climb by the alternating galleries.'],
    proving:['The Quiet Proving Ground','grove','trees',[20,7],'leaf_dummy','The five posts are ready. Sound the bell to send the all-clear back to the village.']
  };
  const name=k=>k===home?'Hidden Leaf':locations[k][0];
  const links={shinobi:{market:[51,38,51,39]},market:{shinobi:[20,31,21,29],rain:[5,18,6,18],sand:[10,7,10,8],kite:[30,7,30,8],ferry:[35,18,34,18],log:[32,28,32,27],proving:[20,5,20,6]},proving:{market:[20,30,21,28]}};
  runs.forEach(([a,b],i)=>{
    links[a]={market:[20,30,21,28],[b]:[20,5,20,6],[inner[(i+4)%5]]:[4,17,5,17],[inner[(i+1)%5]]:[36,17,35,17]};
    links[b]={[a]:[20,30,20,29]};
  });
  function lock(s,from,to){
    if(!links[from]?.[to])return 'There is no trail here.';
    if(to===last && count(s)<10)return 'The bell needs all 10 courier steps. You have '+count(s)+' of 10.';
    if(outer.includes(to)&&!done(s,from))return 'Pick up the dispatch in '+name(from)+' first.';
    return null;
  }
  function gate(m,from,to){
    const [x,y]=links[from][to], [,,tx,ty]=links[to][from], label=name(to);
    const target={to:id(to),x:tx,y:ty,dir:ty<links[to][from][1]?'up':ty>links[to][from][1]?'down':tx<20?'right':'left'};
    m.objs.push({x,y,act:'courier_gate',key:'shinobi_leaf_gate',name:label,scale:2.05,light:'#ffaf53',areaDoor:true,block:true,from,to,target});
    // Point toward the east gate from the approach, clear of the depot label.
    m.routes.push({x:from===home?x-2:x,y:from===home?y+2:y,name:label,surveyGate:true,
      dx:from===home?1:x<10?-1:x>31?1:0,dy:y>22?1:-1});
    m.mapSites.push({x,y,name:label,kind:'tower',icon:'shinobi_leaf_gate'});
  }
  function attach(m){
    if(m.id!==village || m.objs.some(o=>o.act==='courier_gate'))return;
    gate(m,home,market);
    m.npcs.push({x:50,y:38,home:{x:50,y:38},name:'Relay captain',key:'npc_captain',id:'fivegate:captain',areaDoor:true,wander:0,
      lines:['The gate beside me leads to Courier Practice. For ranked operations, take the Fivegate post just north of me.']});
  }
  function goals(s,map){
    const here=keyOf(map), n=count(s);
    function goal(key,title,step,label,x,y,code='courier'){
      return {id:code,kind:'side',name:title,where:name(key),step,ready:false,targets:[{map:id(key),x,y,label}]};
    }
    const back=goal(home,done(s,last)?'Relay complete':'Return to Leaf','Return through the practice market.','Relay captain',50,38,'courier-home');
    if(done(s,last))return [back];
    const pending=([,b])=>!done(s,b);
    const run=runs.find(r=>pending(r)&&r.slice(0,2).includes(here))||runs.find(r=>pending(r)&&done(s,r[0]))||runs.find(pending);
    const dest=run?(done(s,run[0])?run[1]:run[0]):last;
    const label=dest===last?'Ring the bell':outer.includes(dest)?'Deliver scroll':'Sealed scroll';
    return [goal(dest,'Relay · '+n+'/10',locations[dest][5],label,...locations[dest][3]),back];
  }
  // A path is a continuous chain of three-tile lanes. Room centres and gate landings are widened below.
  const paths={
    market:[[[20,31],[20,5]],[[5,18],[35,18]],[[10,7],[10,12],[30,12],[30,7]],[[10,18],[10,25],[32,25],[32,28]],[[10,12],[10,18]],[[30,12],[30,18]]],
    rain:[[[20,30],[20,26],[9,26],[9,21],[30,21],[30,15],[9,15],[9,10],[20,10],[20,5]],[[4,17],[9,17],[9,15]],[[36,17],[30,17]]],
    sand:[[[20,30],[20,22],[11,22],[11,12],[30,12],[30,22],[20,22]],[[4,17],[11,17]],[[30,17],[36,17]],[[20,12],[20,5]]],
    kite:[[[20,30],[20,27],[7,27],[7,8],[33,8],[33,23],[13,23],[13,14],[20,14],[20,16]],[[20,8],[20,5]],[[4,17],[7,17]],[[33,17],[36,17]]],
    ferry:[[[20,30],[20,25],[11,25],[11,12],[20,12],[20,5]],[[4,17],[11,17]],[[11,20],[28,20],[28,17],[36,17]],[[28,20],[28,25],[20,25]]],
    log:[[[20,30],[20,26],[29,26],[29,19],[29,13],[20,13],[20,5]],[[4,17],[12,17],[12,13],[20,13]],[[12,17],[12,26],[20,26]],[[29,17],[36,17]]],
    library:[[[20,30],[20,24],[10,24],[10,9],[30,9]],[[20,24],[30,24],[30,17],[10,17]]],
    bath:[[[20,30],[20,24],[10,24],[10,10],[30,10],[30,24],[20,24]],[[10,17],[30,17]]],
    caves:[[[20,30],[20,26],[8,26],[8,19],[26,19],[26,14],[12,14],[12,8],[31,8],[31,9]],[[20,26],[33,26],[33,18]]],
    lake:[[[20,30],[20,27],[11,27],[7,23],[7,12],[12,7],[28,7],[33,12],[33,23],[29,27],[20,27]]],
    bell:[[[20,30],[20,27],[30,27],[30,21],[10,21],[10,15],[30,15],[30,9],[20,9],[20,7]]],
    proving:[[[20,30],[20,24],[10,18],[10,11],[20,7],[30,11],[30,18],[20,24]],[[10,18],[30,18]]]
  };
  function build(k,W){
    const [title,biome,edge,at,prop,intro]=locations[k],{K,makeMap,set,get,idx}=W;
    const m=makeMap(id(k),41,35,{name:title,kind:'journey',biome,outdoor:true});
    Object.assign(m,{region:0,spawn:{x:21,y:k===market?29:28},music:'forest',biomeAt:()=>biome,areaAt:()=>title,
      journeyTitle:'Courier Practice',areaLabels:[],mapSites:[],routes:[],groundArtSet:'shinobi',groundArt:new Uint8Array(m.w*m.h),
      journeyLegend:['👑 You','⛩ Trail','✉ Dispatch'],areaKey:k,sceneIntro:intro});
    const base=edge==='water'?K.WATER:edge==='void'?K.VOID:K.CLIFF;
    const palette=biome==='coast'?24:['storm','crypt','frost'].includes(biome)?12:0;
    const open=(x,y)=>get(m,x,y)!==base;
    const disc=(x,y,r,t)=>{for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
      if(i*i+j*j<=r*r+1 && x+i>0 && y+j>0 && x+i<40 && y+j<34)set(m,x+i,y+j,t);
    }};
    m.tiles.fill(base);
    const road=[];
    for(const path of paths[k])for(let i=1;i<path.length;i++){
      const [x,y]=path[i-1],[u,v]=path[i],length=Math.max(Math.abs(x-u),Math.abs(y-v));
      for(let j=0;j<=length;j++){
        const a=Math.round(x+(u-x)*j/length),b=Math.round(y+(v-y)*j/length);
        disc(a,b,k===market?3:k==='sand'?4:1,edge==='water'?K.BRIDGE:K.GROUND);
        road.push([a,b]);
      }
    }
    for(const [x,y] of Object.values(links[k]))disc(x,y,3,K.PLAZA);
    if(at)disc(...at,3,K.PLAZA);
    const courts={market:[[20,18],[10,18],[30,18],[20,25]],rain:[[9,21],[30,15]],ferry:[[11,13],[28,20],[20,25]],
      bath:[[10,17],[30,17],[20,24]],library:[[10,9],[10,17],[30,17],[20,24]],log:[[12,17],[20,26],[20,13]],proving:[[20,24],[10,18],[30,18]]};
    for(const p of courts[k]||[])disc(...p,4,K.GROUND);
    // Paint the centre line last so widening a bend never erases the previous step.
    for(const [x,y] of road)if(get(m,x,y)===K.GROUND)set(m,x,y,K.ROAD);
    const decorate=(x,y,key,scale,light)=>m.objs.push({x,y,key,scale,light,block:true});
    for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){
      const i=idx(m,x,y),t=get(m,x,y),h=((x*71)^(y*137)^(x*y*29))%97;
      const tile=t===K.WATER?37:t===K.BRIDGE?40:t===K.VOID?0:palette+(t===K.CLIFF?10:t===K.ROAD?4:t===K.PLAZA?7:1);
      if(tile)m.groundArt[i]=tile+h%3;
      if(t===K.CLIFF)m.height[i]=k==='sand'?1:2;
      if(t!==base || !x || !y || x>=40 || y>=34)continue;
      const near=open(x-1,y)||open(x+1,y)||open(x,y-1)||open(x,y+1);
      if(edge==='trees' && h<35)decorate(x,y,h%2?'map_outskirts_a':'map_outskirts_e',1.6+h%4*0.16);
      else if(near && h<16 && edge!=='water' && edge!=='void')decorate(x,y,prop,1.4,k==='caves'?'#ff9135':undefined);
    }
    // Village rooflines, ferry piers and wayfinding landmarks occupy fixed footprints.
    function house(x,y,w,d,theme,label,wallH=20){
      m.buildings.push({x,y,w,d,theme,name:label,wallH,type:'owhouse',noDoor:true,door:{x:x+Math.floor(w/2),y:y+d-1}});
      for(let j=y;j<y+d;j++)for(let i=x;i<x+w;i++){
        const n=idx(m,i,j);set(m,i,j,K.CLIFF);m.height[n]=1;m.groundArt[n]=palette+10;
      }
      m.objs=m.objs.filter(o=>o.x<x||o.x>=x+w||o.y<y||o.y>=y+d);
    }
    if(k===market){
      house(13,15,5,3,'leafRed','Scroll exchange',24);
      house(23,15,5,3,'leafBlue','Courier lodge',26);
      house(13,25,4,3,'leafBlue','Dumpling stall');
      house(25,25,4,3,'leafRed','Cloth market');
      for(const x of [18,22]){
        decorate(x,19,'leaf_banner',1.85);
        decorate(x,24,'leaf_lantern',1.5,'#ff9c53');
        decorate(x,27,'leaf_planter',1.2);
      }
      decorate(20,18,'t_fountain',2.25);

      for(const [x,y] of [[13,13],[26,13],[14,21],[25,21],[7,22],[33,15]]){
        decorate(x,y,'leaf_stall',2.3);
        decorate(x+1,y,'leaf_lantern',1.25,'#ffaf56');
      }
      m.npcs.push({id:'fivegate:starter',name:'Dispatch clerk',key:'npc_scholar',x:19,y:26,home:{x:19,y:26},wander:0,
        lines:['Pick any road. Find its sealed scroll, then take the far gate to the recipient.','Read the clue again at delivery. A decoy will try to trick you into using the wrong countersign.']});
    }
    if(k==='bath'){
      house(12,18,5,4,'leafRed','Bathhouse',28);
      house(24,18,5,4,'leafBlue','Spring inn',25);
      house(15,6,7,3,'leafRed','Steam pavilion',27);
    }
    if(k==='rain'){
      house(14,16,4,3,'rainTower','Flood watch',29);
      house(23,16,4,3,'rainTower','Spillway station',33);
    }
    if(k==='sand') house(17,15,6,4,'sandAdobe','Caravan shelter',25);
    const scenery={
      rain:['shinobi_rain_pipe',[[11,23],[28,23],[15,12],[25,12]]],
      sand:['sand_cactus',[[17,25],[23,26],[13,21],[25,20],[32,15],[9,14]]],
      kite:['leaf_banner',[[11,25],[25,25],[18,21],[23,10],[31,15]]],
      ferry:['rain_drum',[[17,23],[22,23],[14,18],[28,22],[12,10]]],
      library:['f_bookshelf',[[17,22],[23,22],[15,15],[25,15],[13,7],[18,7],[23,7],[28,7]]],
      bath:['leaf_lantern',[[18,23],[22,23],[12,15],[29,15],[20,11]]],
      caves:['t_lantern',[[14,24],[23,24],[10,20],[22,17],[14,12],[28,10]]],
      lake:['o_crystal',[[14,25],[25,25],[10,17],[30,17],[15,10],[23,10]]],
      bell:['rain_signal',[[13,19],[24,19],[16,13],[27,13],[24,25],[31,23]]],
      proving:['leaf_dummy',[[16,18],[20,18],[24,18],[12,13],[28,13]]]
    }[k];
    if(scenery)for(const [x,y] of scenery[1]){
      if(!m.objs.some(o=>o.x===x&&o.y===y))decorate(x,y,scenery[0],1.65,['caves','bath'].includes(k)?'#ffaa54':['lake','bell'].includes(k)?'#78eaff':undefined);
    }
    for(const [x,y] of Object.values(links[k])){
      decorate(x-2,y,k==='rain'?'rain_signal':'leaf_lantern',1.25,palette===12?'#75e6ff':'#ffad4f');
    }
    if(at){
      const [x,y]=at, delivery=outer.includes(k), final=k===last;
      const label=final?'All-clear bell':delivery?'Relay post':'Dispatch case';
      const sprite=final?'rain_drum':delivery?'leaf_banner':'fivegate_scroll';
      m.objs.push({x,y,key:sprite,act:'courier_mark',district:k,uid:uid(k),name:label,scale:1.75,light:'#ffe18a',block:true});
      m.mapSites.push({x,y,name:label,icon:sprite,kind:'tower'});
      for(const a of [-2,2])decorate(x+a,y-1,prop,1.45,palette===12?'#91e6fc':'#ffbc5c');
    }
    for(const to of Object.keys(links[k]))gate(m,k,to);
    return m;
  }
  function message(s,key){
    if(key===last)return count(s)===10?{text:'Five answers rise from the hills. The night patrol can come home. Report back to the relay captain.'}:{blocked:'The network is still missing a dispatch.'};
    const [a,b,word,decoy,hint,text]=runs.find(r=>r[0]===key||r[1]===key);
    if(key===a)return {text:hint+' Take it to '+name(b)+'.'};
    if(!done(s,a))return {blocked:'First collect the dispatch in '+name(a)+'.'};
    return {text,hint,word,choices:outer.indexOf(b)%2?[word,decoy]:[decoy,word]};
  }
  root.AVFivegate={keys,keyOf,attach,build,lock,goals,message,complete:s=>done(s,last)};
})(globalThis);
