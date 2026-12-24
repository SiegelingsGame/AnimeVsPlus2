/* Offline terrain and routes for the ten Gatewatch drafts. No live registration.
 * node tools/gatewatch.js [area] prints the finished terrain or all route metadata.
 * The planning file's markers are annotations, never terrain or live opponents. */
'use strict';
const { framed, RIM } = require('./draw_areas');
const source = Object.values(require('../docs/research/expansion/batch1_layouts.json')).filter(a => a.key && a.universe === 'Solo Leveling');
const offset = ([x, y]) => [x + RIM[0], y + RIM[1]];
const steps = [[0, -1, 'up'], [1, 0, 'right'], [0, 1, 'down'], [-1, 0, 'left']];
const neighbours = ([x, y]) => steps.map(([dx, dy]) => [x + dx, y + dy]);
const names = Object.fromEntries(source.map(a => [a.key, a.name]));
// Cross-links must respect the same lock in both directions. The two side
// approaches to the Barracks are return shortcuts after finishing the Tower.
const locks = {
  'hive/pipeworks': ['pipeworks', 'pipeboss'],
  'barracks/emberworks': ['emberworks', 'emberboss'],
  'barracks/tower': ['tower', 'towerboss'],
};
function requirements(area, exit) {
  const pair = [area, exit.to].sort().join('/'), by = [];
  if (locks[pair]) by.push(locks[pair]);
  if (pair === 'barracks/emberworks' || pair === 'barracks/sandglass') by.push(['tower', 'towerboss']);
  const [count, ...within] = Array.isArray(exit.gate) ? exit.gate : [];
  return { by, count: count || 0, within: within[0] === '*' ? [] : within };
}
function canTravel(exit, wins) {
  const { by, count, within } = exit.requires;
  if (!by.every(([area, key]) => wins.has(area + '/' + key))) return false;
  if (!count) return true;
  return source.filter(a => !within.length || within.includes(a.key))
    .reduce((n, a) => n + a.fights.filter(f => wins.has(a.key + '/' + f.key)).length, 0) >= count;
}
function draw(a) {
  const floor = ['tower', 'barracks', 'pipeworks'].includes(a.key) ? 'f' : '.';
  const wall = { fernlight: 'T', sandglass: ' ', tower: ' ', coldwell: '~' }[a.key] || '#';
  const ground = a.map.map(row => [...row].map(c => c === '#' ? wall : floor));
  const sites = [...a.who, ...a.items, ...a.fights, a.secret].map(o => o.at);
  const reserved = new Set([...sites, ...a.exits.map(e => e.tile), ...a.jumps.flatMap(j => [j.slice(0, 2), j.slice(2)])].map(String));
  const exits = a.exits.map(e => {
    const [x, y] = e.tile;
    const direction = steps.find(([dx, dy]) => a.map[y + dy]?.[x + dx] === '.' && !reserved.has(String([x + dx, y + dy])));
    if (!direction) throw Error('Missing arrival beside ' + a.key + '/' + e.to);
    const [dx, dy, face] = direction, land = [x + dx, y + dy];
    reserved.add(String(land));
    ground[y][x] = '='; ground[land[1]][land[0]] = ':';
    return { to: e.to, name: names[e.to] || 'Hunter HQ', at: [offset(e.tile)], land: offset(land), face, requires: requirements(a.key, e) };
  });
  const jumps = a.jumps.map(j => [...offset(j), ...offset(j.slice(2))]);
  return { name: a.name, look: a.look, rows: framed(ground.map(row => row.join(''))), exits, jumps, sites: sites.map(offset) };
}
const areas = Object.fromEntries(source.map(a => [a.key, draw(a)]));
module.exports = { areas, canTravel, neighbours, source };
if (require.main === module) {
  const key = process.argv[2];
  if (key && !areas[key]) throw Error('Choose ' + Object.keys(areas).join(', '));
  console.log(key ? areas[key].rows.join('\n') : JSON.stringify(areas, null, 2));
}
