// The ending's rules and scene (js/ending.js): it waits for all ten Rangers, the doors go dark once, three fights are counted, and a lost fight is taken up at its own stage.
const assert = require('node:assert/strict'), path = require('node:path'), ROOT = path.join(__dirname, '..');
global.window = global; for (const f of ['vs_data', 'data']) require(path.join(ROOT, 'js', f + '.js'));
const EN = require(path.join(ROOT, 'js/ending.js')), D = global.AVData, CLS = Object.keys(D.CLASSES), ELS = Object.keys(D.ELEMENTS);
assert.deepEqual([...EN.RANGERS].sort(), Object.keys(D.RECRUITS).filter(id => D.RECRUITS[id].ranger && !D.RECRUITS[id].home).sort(), 'the ten at the table are the ten Rangers who went out'); // Vex, Yohan and Bobo (`home`, 2027-01-01) never left, so the ending does not wait for them
const st = { recruited: EN.RANGERS.slice(0, 9), ws: { keys: {} } };
assert(!EN.home(st) && !EN.due(st), 'nine is not ten'); st.recruited.push(EN.RANGERS[9]); assert(EN.due(st) && !EN.dark(st) && EN.stage(st) === 0);
EN.close(st); assert(EN.dark(st)); assert.equal(EN.finish(st), false, 'not won before the fights');
for (let n = 1; n <= EN.STAGES.length; n++) assert.equal(EN.advance(st), n); assert.equal(EN.advance(st), EN.STAGES.length, 'never past the last'); assert(EN.finish(st) && EN.won(st) && !EN.due(st)); assert(JSON.stringify(st));
// the scene: every speaker and foe is in the cast, each fight ends its branch, and there are as many fights as stages
let fights = 0;
(function walk(steps) { for (const [kind, ...a] of steps) {
  if (['enter', 'leave'].includes(kind)) a.forEach(id => assert(EN.scene.cast[id], id + ' is in the cast'));
  if (kind === 'say') assert(EN.scene.cast[a[0]] && a[1]);
  if (kind === 'ask') a.slice(2).forEach(([reply, then]) => { assert(reply); walk(then); });
  if (kind === 'fight') { fights++; for (const [id, cls, el] of a[0]) assert(EN.scene.cast[id] && CLS.includes(cls) && ELS.includes(el), id + ' can fight'); assert.equal(steps.at(-1)[0], 'fight'); assert(a[1].length); walk(a[1]); }
} })(EN.scene.steps);
assert.equal(fights, EN.STAGES.length); assert.equal(EN.STAGES.filter(s => s.boss).length, 1); assert(EN.STAGES.at(-1).boss);
for (const id of EN.RANGERS) assert.equal(EN.scene.cast[id][1], D.RECRUITS[id].name, id + ' is called by their name');
for (let n = 0; n < EN.STAGES.length; n++) { const s = EN.stepsFrom(n); assert.equal(s.at(-1)[0], 'fight', 'stage ' + n + ' ends in its fight'); if (n) assert(['enter', 'fight'].includes(s[0][0]), 'and starts with who is fought'); }
// the people who can come out: each stands in their world under that name, is not its bed, waits for a real step, and has a fighter to become
const F = require(path.join(ROOT, 'js/five_worlds_data.js')); let folk = 0;
for (const w of F.worlds) for (const [name, f] of Object.entries(w.level.folk || {})) { folk++; const who = w.people.find(p => p[3] === name), r = D.RECRUITS[f.id];
  assert(who && !who[6], `${name} stands in ${w.name}, and is free to leave`); assert(w.level.steps.some(q => q.k === f.after) && f.ask && f.yes);
  assert(r && r.world === w.key && r.name === name && !r.ranger && CLS.includes(r.cls) && ELS.includes(r.element) && D.TRAITS?.[r.trait] !== null && r.sprite === who[4], `${name} can fight`); }
assert.equal(Object.values(D.RECRUITS).filter(r => r.world).length, folk, 'everybody who can be lost can be asked');
// every one of them really stands on a map of their world, where they can be walked up to, and each world has ten
{ const fs = require('node:fs'), html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  for (const [, f] of html.matchAll(/src="js\/(\w+)\.js/g)) if (!['game', 'explore', 'render', 'battle3d', 'world3d', 'audio'].includes(f)) try { require(path.join(ROOT, 'js', f + '.js')); } catch {}
  const FW = global.AVFiveWorlds, W = global.AVWorld;
  for (const w of FW.worlds) { const want = Object.values(w.level.folk).map(f => f.id); assert.equal(want.length, 10, w.name + ' has ten');
    const found = new Set(); for (const id of FW.idsOf(w)) { const m = W.getMap(id), walk = W.reachable({ ...m, objs: m.objs.filter(o => !/^gate:/.test(o.part || '')) });
      for (const n of m.npcs) if (n.folk) { found.add(n.folk); assert([[0, 1], [1, 0], [-1, 0], [0, -1]].some(([a, b]) => walk.has(W.key ? W.key(n.x + a, n.y + b) : `${n.x + a},${n.y + b}`)), `${n.name} can be walked up to`); assert.equal(!!n.late, !!w.level.folk[n.name].late); } }
    assert.deepEqual([...found].sort(), want.sort(), w.name + ': all ten stand somewhere'); } }
{ const t = { recruited: ['el_hobb', 'amnus'], ws: { keys: {} } }; assert.deepEqual(EN.tally(t, D.RECRUITS), { all: folk, out: 1 }, 'Rangers are not counted: they cannot be lost'); }
const text = JSON.stringify(EN); assert(!/\bxia\b/i.test(text), 'nobody speaks of her'); assert(!/math\.random|document|localStorage/i.test(require('node:fs').readFileSync(path.join(ROOT, 'js/ending.js'), 'utf8')), 'pure');
console.log('ok    the ending: ten Rangers, dark doors, three fights');
