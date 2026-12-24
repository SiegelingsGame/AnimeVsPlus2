'use strict';
// Build the standalone survey without exporting rosters, dialogue, battle data or game saves.
const fs = require('node:fs'), path = require('node:path');
const { areas, source, canTravel } = require('./gatewatch');
const { RIM } = require('./draw_areas');
const notes = require('./gatewatch_notes.json');
const maps = {};
for (const a of source) {
  const { name, rows, exits, jumps } = areas[a.key];
  const objects = [];
  for (const f of a.fights) objects.push({type:'beacon', key:f.key, x:f.at[0]+RIM[0], y:f.at[1]+RIM[1], seal:f.kind==='boss'});
  const [x,y] = a.secret.at;
  objects.push({type:'note',key:'note',x:x+RIM[0],y:y+RIM[1]});
  for (const [i, [x,y,u,v]] of jumps.entries()) objects.push({type:'jump',key:'pad'+i,x,y,u,v});
  for (const e of exits) objects.push({type:'exit',key:e.to,x:e.at[0][0],y:e.at[0][1],...e});
  maps[a.key]={name,rows,objects,...notes[a.key]};
}
const sourceKeys=source.map(a=>({key:a.key,fights:a.fights.map(({key})=>({key}))}));
const read = file => fs.readFileSync(path.join(__dirname,file),'utf8');
const page = read('gatewatch.template.html').replace('/*DATA*/', () =>
  'const maps='+JSON.stringify(maps)+',source='+JSON.stringify(sourceKeys)+';\n'+canTravel.toString())
  .replace('/*VIEW*/',()=>read('gatewatch_view.js'));
const output=path.join(__dirname,'../gatewatch.html');
if(process.argv.includes('--check')) require('node:assert/strict').ok(fs.readFileSync(output,'utf8').replaceAll('\r\n','\n')===page.replaceAll('\r\n','\n'),'Rebuild with node tools/build_gatewatch.js');
else fs.writeFileSync(output,page);
