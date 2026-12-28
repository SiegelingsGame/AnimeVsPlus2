'use strict';
const assert = require('node:assert/strict');
const W = require('./portal_tiles').load(['site_scenes', 'sister_scenes', 'unbound', 'campaign_beats']);
const B = AVBeats, U = AVUnbound, P = AVUniverseProgression;
const npcs = W.getMap('town:0').npcs;
const npc = name => npcs.find(n => n.name === name);
const fresh = h => ({ heroId: 'me', roster: [{ id: 'me', level: 20, cls: 'HEALER', ...h }], progress: {}, ws: { keys: {} } });
const ids = s => B.scenes(s).map(b => b.id);
for (const signal of ['here', 'come']) {
  const s = fresh({ unboundStarter: true, universe: 'Unbound' });
  U.remember(s, 'summon');
  assert(!B.pending(s));
  U.remember(s, 'letter');
  assert.equal(B.pending(s).id, 'summon');
  assert(B.hint(s, npc('Pip')));
  B.mark(s, 'summon');
  B.mark(s, 'chair');
  assert(!U.seen(s, 'campaign:chair'));
  for (const u of U.universes.filter(u => !U.isPostmark(u))) U.remember(s, u);
  U.remember(s, 'Souls');
  assert(!B.pending(s));
  U.remember(s, 'Naruto');
  assert.equal(B.pending(s).id, 'ink');
  B.mark(s, 'ink');
  const order = signal === 'here' ? [5, 3, 0, 2, 1, 4] : [1, 4, 2, 0, 5, 3];
  if (signal === 'here') for (const u of [...U.missing(s), signal]) U.remember(s, u);
  for (const [i, ri] of order.entries()) {
    const r = AVData.REGIONS[ri];
    s.progress[r.id] = r.stages.length - 1;
    assert(!ids(s).includes('region' + ri));
    s.progress[r.id]++;
    assert(ids(s).includes('region' + ri));
    assert.equal(ids(s).includes('boy'), i >= 2);
    assert.equal(ids(s).includes('chair'), i === 5 && signal === 'here');
  }
  for (const u of [...U.missing(s), signal]) U.remember(s, u);
  assert.equal(B.pending(s).id, 'boy');
  B.mark(s, 'boy');
  assert.equal(B.pending(s).id, 'chair');
  assert.match(B.pending(s).lines.join(' '), /You won’t.*writes her name/);
  assert.match(B.scenes(s).find(b => b.id === 'region0').lines.join(' '), /wing catches you/);
  U.remember(s, 'focus');
  U.remember(s, 'resolve');
  assert.match(B.hint(s, npc('Farmer Bram')), /Focus/);
  assert.match(B.hint(s, npc('Maren')), /Resolve/);
  const snapshot = JSON.stringify(s);
  for (const scene of B.scenes(s)) assert(scene.lines.every(line => line.trim()) && scene.title && scene.art);
  assert.equal(snapshot, JSON.stringify(s));
  for (const part of ['table', 'home']) {
    const copy = JSON.parse(snapshot);
    U.remember(copy, part);
    assert(!B.pending(copy));
    assert.deepEqual(B.scenes(copy), B.scenes(s));
  }
  for (const id of ids(s)) B.mark(s, id);
  assert(!B.pending(s));
  assert(B.hint(s, npc('Guard Holt')));
}
for (const cls of Object.keys(AVData.CLASSES)) {
  for (const custom of [true, false]) {
    const s = fresh(custom ? { cls, unboundStarter: true, universe: 'Unbound' } : { cls, cardMoves: {}, universe: 'Bleach' });
    U.remember(s, 'origin');
    const p = { unlocked: {}, essence: {} };
    assert.equal(!!P.clearBoss(p, s.roster[0], 'Naruto').equipped, custom);
    if (!custom) {
      assert(!B.pending(s));
      U.remember(s, 'focus');
    }
    assert.equal(B.pending(s).id, 'law');
    assert.match(B.hint(s, npc('Old Wren')), custom ? /Essence/ : /moves/);
    B.mark(s, 'law');
    assert(!B.pending(s));
  }
}
console.log('Campaign beats passed: both signals, nonlinear wins, all classes and reunion guards.');
for (const custom of [true, false]) {
  const s = fresh(custom ? { unboundStarter: true } : { cardMoves: {} });
  U.remember(s, custom ? 'come' : 'here');
  assert.match(B.approach(s)[0], /postmarks/);
  U.meet(s, 'Naruto');
  assert.match(B.approach(s)[0], /sixty-two/);
  U.remember(s, 'held-pass');
  const lines = B.approach(s);
  assert.match(lines[0], /planted/);
  assert.match(lines[1], custom ? /Unbound/ : /style of your own/);
  assert.match(lines[2], custom ? /Three tugs/ : /Two tugs/);
}
for (const u of U.universes) {
  for (const key of ['watch', 'ask']) {
    const s = fresh({});
    U.meet(s,'Naruto');
    U.meet(s,u);
    s.ws.keys['beat:relief:source'] = u;
    const memory = B.approach(s)[0];
    assert(memory && !memory.startsWith('Four postmarks'));
    if (!U.postmarks.includes(u)) assert.equal(memory,U.worlds[u].line);
    const mail = B.relief(s);
    assert(mail.lines[0].includes(U.landmark(u).name));
    assert(!mail.answered);
    U.remember(s,'relief:' + key);
    assert.equal(B.relief(JSON.parse(JSON.stringify(s))).answered.key,key);
  }
}
console.log('Relief shifts passed for both answers across ' + U.universes.length + ' worlds.');
