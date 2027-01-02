#!/usr/bin/env node
// Select A Premade offers the people who can be recruited (AVData.PREMADES, AVEngine.heroFromRecruit): sixty, ten a tile (five
// worlds and the ten Phoenix Rangers on the sixth, shown as Unbound until its own name has been told), each a whole hero at the premade level with their own moves, trait and look. The old cast stays one value away.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..'); global.window = global;
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
for (const [, f] of html.matchAll(/src="js\/(\w+)\.js/g)) if (!['game', 'explore', 'render', 'battle3d', 'world3d', 'audio'].includes(f)) try { require(path.join(ROOT, 'js', f + '.js')); } catch {}
const D = AVData, E = AVEngine, TR = AVTraits, F = AVFiveWorlds, W = AVWorld, R = D.RECRUITS;

assert.equal(D.PREMADES.source, 'recruits', 'the picker offers the recruits for now');
const ids = D.premadeRecruits(), worlds = D.PREMADES.worlds;
const UB = D.PREMADES.unbound, five = worlds.filter(k => k !== UB.key), tile = D.premadeWorldIds(UB.key), rangers = tile.filter(id => R[id].ranger), guests = tile.filter(id => !R[id].ranger);
assert.equal(ids.length, 69); /* was 60: the owner added Vex, Yohan and Bobo (2027-01-01), then Boggrin, Domminus, Soren, Aradia, Aero and the guest Velnos (2027-01-02) */ assert.deepEqual(worlds, ['anchors', 'magik', 'supercity', 'sinners', 'rifters', 'unbound']); assert.equal(new Set(ids).size, 69);
assert.deepEqual(ids, worlds.flatMap(D.premadeWorldIds), 'tile by tile'); assert.deepEqual(D.premadeWorldIds('nowhere'), []);
for (const key of five) {
  const mine = D.premadeWorldIds(key), w = F.worlds.find(x => x.key === key);
  assert.equal(mine.length, 10, `${key}: ten heroes`); assert(w && w.name, `${key} is a world`); assert(D.PREMADES.colors[key]?.length === 3, `${key} has tile colours`);
  assert.equal(new Set(mine.map(id => E.recruitTrait(id))).size, 2, `${key}: two traits`);
  assert(mine.every(id => R[id].universe === w.name), `${key}: its people belong to ${w.name}`);
}
assert(ids.filter(id => R[id].world === 'anchors').every(id => id.startsWith('el_')), 'Siegelings (key anchors) is the el_ people');
assert(ids.filter(id => !tile.includes(id)).every(id => !R[id].ranger && R[id].world), 'the fifty are no Rangers');
// ---- the sixth tile: the ten Phoenix Rangers, under a name that is 'Unbound' until the story has told the world's own
// Eighteen since 2027-01-02: the ten who went out, then Vex, Yohan, Bobo, Boggrin, Domminus, Soren, Aradia and Aero (`home`: they did not go into the five worlds).
// After them the bonus heroes (`bonus`): on this tile, and no Rangers.
assert.deepEqual(rangers.map(id => R[id].name), ['Amnus', 'Raiz', 'Eralos', 'Telani', 'Mace', 'York', 'Sprocket', 'Cora', 'Lunarion', 'Gog', 'Vex', 'Yohan', 'Bobo', 'Boggrin', 'Domminus', 'Soren', 'Aradia', 'Aero']); assert.deepEqual(guests, ['velnos']); assert.deepEqual(tile, [...rangers, ...guests], 'the guests come last');
assert(R.velnos.bonus && !R.velnos.ranger && !R.velnos.world && R.velnos.look && E.recruitTrait('velnos'), 'Velnos is a bonus hero');
const out = rangers.filter(id => !R[id].home), stayed = rangers.filter(id => R[id].home); assert.deepEqual(stayed, ['rg_vex', 'yohan', 'bobo', 'boggrin', 'domminus', 'soren', 'aradia', 'aero']);
assert(ids.includes('boggrin') && !R.boggrin.temp && R.boggrin.ranger, 'Boggrin is a Ranger anybody can start as (he still only walks home with another hero: js/game.js boggrinFights)');
assert.deepEqual([...out].sort(), [...AVEnding.RANGERS].sort(), 'the ten who sit down at the end'); assert(rangers.every(id => R[id].ranger && !R[id].world && R[id].look));
assert.equal(new Set(out.map(id => E.recruitTrait(id))).size, 10, 'each of the ten carries their own world’s trait'); assert(stayed.every(id => E.recruitTrait(id)), 'the eight carry a trait each (drafts)'); assert(D.PREMADES.colors[UB.key]?.length === 3 && UB.line && UB.self.includes('{name}'));
{ const crypto = require('node:crypto'), hash = w => crypto.createHash('sha256').update(w).digest('hex');
  const kept = fs.readFileSync(path.join(__dirname, 'test_bastion.js'), 'utf8').match(/'([0-9a-f]{64})'/)[1]; // the name is only ever compared by hash
  assert.equal(D.unboundName(false), 'Unbound'); assert.equal(D.unboundName(), 'Unbound'); assert.equal(UB.name, 'Unbound');
  const told = D.unboundName(true); assert.notEqual(told, 'Unbound'); assert.match(told, /^[A-Z][a-z]+$/); assert.equal(hash(told.toLowerCase()), kept, 'the name the ending keeps');
  assert.notEqual(hash(UB.name.toLowerCase()), kept);
  const st = { ws: { keys: {} } }; assert.equal(AVEnding.named(st), false); assert.equal(AVEnding.named(null), false); assert.equal(AVEnding.named({}), false); st.ws.keys['end:won'] = 1; assert.equal(AVEnding.named(st), true, 'told once the ending is won'); }
for (const old of ['kaede', 'brakk', 'lumi', 'riko', 'vex', 'garrow', 'onimaru', 'seren', 'tessa']) assert(!ids.includes(old), `${old} is not offered`);
console.log('ok    sixty-nine premade heroes: ten in each of the five worlds, two traits a world, and the eighteen Rangers and a guest under a name kept until the end');

E.seed(7);
for (const id of ids) {
  const def = R[id], gear = { title: 'Starter', arm: 'Stock', pet: null, talisman: null }, h = E.heroFromRecruit(id, { gear });
  assert.equal(h.name, def.name); assert.equal(h.cls, def.cls); assert.equal(h.element, def.element); assert.equal(h.universe, def.universe || 'Unbound');
  assert.equal(h.isHero, true); assert.equal(h.recruitId, id); assert.equal(h.level, D.PREMADE_LEVEL); assert.equal(h.xp, 0); assert(!h.unboundStarter, `${id} is not an Unbound starter`);
  assert.deepEqual(h.gear, gear); assert(!h.pendingChoices?.length, `${id}: nothing is left to choose`);
  const moves = ['basic', 'special', 'ultimate'].map(slot => h.moves.find(m => m.id === h.equipped[slot]));
  assert(moves.every(m => m && m.name && D.ELEMENTS[m.element] && m.ap > 0), `${id}: three moves`); assert(h.moves.find(m => m.id === h.equipped.enhancer), `${id}: an enhancer`);
  // A row may name only some of its moves (Lunarion has only his basic so far); the rest are generated.
  if (def.moves) ['basic', 'special', 'ultimate'].forEach((slot, i) => { const own = def.moves[slot]; if (!own) return;
    if (own[0]) assert.equal(moves[i].name, own[0], `${id}: their own ${slot}`); // a null name is generated; its element still holds
    assert.equal(moves[i].element, own[2], `${id}: the ${slot} is ${own[2]}`); });
  const trait = TR.NEW_TRAITS[h.testTrait]; assert(trait, `${id}: a trait that exists`);
  assert.equal(h.testTrait.replace(/\s+/g, '').toLowerCase(), def.trait.toLowerCase(), `${id}: the right trait`);
  const u = E.makeUnit(h, 'party'); assert.equal(u.universe, h.testTrait, `${id}: the trait works in battle`); assert(u.maxHp > 0);
  if (def.ranger) assert(!h.sprite || h.sprite.startsWith('sc_'), `${id}: only their class's stand-in under their own look`); else assert.equal(h.sprite, def.sprite);
  const look = E.recruitLook(id);
  if (look) { assert.deepEqual(h.look, look); assert.notEqual(h.look, look, 'a copy, not the table row'); assert.equal(h.spriteMode, 'custom'); } else assert(!h.look);
  assert.doesNotThrow(() => JSON.parse(JSON.stringify(h)), 'plain data');
}
const ele = ids.filter(id => R[id].world === 'anchors');
assert.deepEqual(ele.filter(id => R[id].sprite.startsWith('sgp_')).length, 6, 'six of Siegelings wear the owner’s art'); assert(ele.filter(id => !R[id].sprite.startsWith('sgp_')).every(id => E.recruitLook(id)), 'the other four wear their own clothes');
assert(rangers.every(id => { const h = E.heroFromRecruit(id); return h.look && h.spriteMode === 'custom' && h.look.weapon === R[id].look.weapon; }), 'a Ranger wears their own look and weapon');
const plain = ids.filter(id => !E.recruitLook(id) && !R[id].sprite.startsWith('sgp_'));
assert.deepEqual(plain, ['mk_joce', 'mk_marcis', 'rf_zahra', 'rf_rowan', 'rf_bianca'], 'who still wears a stand-in sprite');
assert.equal(E.heroFromRecruit('nobody'), null);
console.log('ok    each builds a hero at the premade level: three moves, enhancer, working trait, own sprite or clothes');

// ---- the Siegelings tile also offers its creatures: every Siegeling card whose sheet is animated, and no still
{ const S = AVSiegelingData, SG = AVSiegelings, cfg = D.PREMADES.creatures.anchors, list = E.premadeCreatures('anchors');
  assert.deepEqual(Object.keys(D.PREMADES.creatures), ['anchors'], 'only the Siegelings tile offers creatures'); assert.equal(cfg.universe, 'Siegelings'); assert(cfg.heading && cfg.people && cfg.about.includes('{element}'));
  const want = AVVS.cards.filter(c => c.u === 'Siegelings' && S.sprites[c.id] && S.sprites[c.id].states.walk.frames > 1 && S.sprites[c.id].states.attack.frames > 1);
  assert.deepEqual(list.map(c => c.id), want.map(c => c.id), 'read from the sheets, in card order'); assert(list.length >= 17, 'the Siegelings with pose strips, at least');
  assert.equal(new Set(list.map(c => c.id)).size, list.length); assert(list.every(c => c.u === 'Siegelings' && SG.animated(c.n) && SG.spriteId(c.n) === c.id));
  for (const id of Object.keys(S.stills.at)) { assert(!list.some(c => c.id === id), `${id} is a still: not offered`); assert.equal(SG.animated(S.stills.at[id].name), false); }
  assert.equal(SG.animated('Nobody'), false);
  // derived, not listed: a sheet that loses its frames drops out, and comes back with them
  const sp = S.sprites[list[0].id], keep = sp.states.walk.frames; sp.states.walk.frames = 1; assert(!E.premadeCreatures('anchors').some(c => c.id === list[0].id), 'one frame is no animation'); sp.states.walk.frames = keep;
  assert.equal(E.premadeCreatures('anchors').length, list.length);
  for (const key of worlds.filter(k => k !== 'anchors')) assert.deepEqual(E.premadeCreatures(key), [], `${key} offers people only`); assert.deepEqual(E.premadeCreatures('nowhere'), []);
  assert.equal(E.premadeHeroCount('anchors'), 10 + list.length); assert.equal(E.premadeHeroCount('magik'), 10); assert.equal(E.premadeHeroCount(), 69 + list.length, 'what the card, the lead and the tiles count');
  D.PREMADES.source = 'cards'; assert.deepEqual(E.premadeCreatures('anchors'), [], 'the old cast has its own picker'); D.PREMADES.source = 'recruits';
  E.seed(11);
  for (const c of list) {
    const gear = { title: 'Starter', arm: 'Stock', pet: null, talisman: null }, h = E.heroFromCard(c, { gear });
    assert.equal(h.name, c.n); assert.equal(h.cls, c.c); assert.equal(h.element, E.cardElement(c)); assert.equal(h.universe, 'Siegelings'); assert.equal(h.card, c.n);
    assert.equal(h.isHero, true); assert.equal(h.recruitId, null); assert.equal(h.level, D.PREMADE_LEVEL); assert(!h.unboundStarter && !h.look && !h.testTrait, `${c.n}: a creature, no clothes and no playtest trait`); assert.deepEqual(h.gear, gear);
    const moves = ['basic', 'special', 'ultimate'].map(slot => h.moves.find(m => m.id === h.equipped[slot]));
    assert.deepEqual(moves.map(m => [m.name, m.element]), c.m.slice(0, 3).map(m => [m[0], m[2]]), `${c.n}: the card's own three moves`);
    const enh = h.moves.find(m => m.id === h.equipped.enhancer); assert.equal(enh.name, c.e[0]); assert.equal(enh.type, c.e[1]); assert(!h.pendingChoices?.length);
    assert.deepEqual(h.cardMoves.basic, c.m[0]); assert.equal(h.spd, c.spd); assert.deepEqual(h.aff.w, c.w);
    const u = E.makeUnit(h, 'party'); assert.equal(u.universe, 'Siegelings', `${c.n}: the Siegelings trait in battle`); assert(TR.TRAITS.Siegelings && u.maxHp > 0);
    assert.doesNotThrow(() => JSON.parse(JSON.stringify(h)), 'plain data');
  }
  assert.equal(E.heroFromCard(null), null);
  console.log(`ok    Siegelings also offers its ${list.length} animated creatures (${69 + list.length} heroes in all); each builds a hero from its card; the ${Object.keys(S.stills.at).length} stills are not offered`); }

// A Squire's partner stands by them in Ele, and leaves with them: the world takes both away once the Squire is in `recruited`.
{ const w = F.worlds.find(x => x.key === 'anchors'), all = F.idsOf(w).flatMap(id => W.getMap(id).npcs);
  assert(all.some(n => n.folk === 'el_bob'), 'Squire Bob stands in Ele'); assert(all.some(n => n.partnerOf === 'el_bob'), 'with his partner');
  assert(D.RECRUITS.el_bob.summon, 'who fights beside him'); }
// The switch: the old cast is untouched and one value away.
assert(AVVS.cards.length > 1000); assert(D.START_CARDS.premade.cards.line.includes('universes') && D.START_CARDS.premade.cards.trio.length === 3);
assert(D.START_CARDS.premade.line.includes('worlds') && D.START_CARDS.premade.trio.every(a => a.key.startsWith('sgp_')));
// The ten Rangers held ten different classes until York became a Swordsman beside Telani (owner, 2027-01-02); Lunarion is a dark Summoner whose basic is Coil Blast and whose summon is his own.
// The three added later cannot keep that rule (thirteen Rangers, ten classes): Yohan is the owner's Monstrosity beside Sprocket; Vex and Bobo are drafts.
{ const all = Object.keys(D.RECRUITS).filter(id => D.RECRUITS[id].ranger), rangers = all.filter(id => !D.RECRUITS[id].home);
  assert.equal(new Set(rangers.map(id => D.RECRUITS[id].cls)).size, 9, 'nine classes among the ten: York and Telani are both Swordsmen'); assert.equal(D.RECRUITS.york.cls, 'SWORDSMAN'); assert.equal(D.RECRUITS.york.look.weapon, 'bloodblade');
  assert.equal(all.length, 18); assert.equal(D.RECRUITS.yohan.cls, 'MONSTROSITY');
  { const mv = (id, slot) => E.heroFromRecruit(id, {}).moves.find(m => m.slot === slot), els = id => ['basic', 'special', 'ultimate'].map(s => mv(id, s).element);
    assert.deepEqual(els('rg_vex'), ['DARK', 'FIRE', 'FIRE'], 'Vex: a darkness basic, then all fire'); assert.equal(D.RECRUITS.rg_vex.element, 'FIRE');
    assert.deepEqual(els('yohan'), ['BLEED', 'PHYSICAL', 'BLEED'], 'Yohan: blood, the axe, blood'); assert.deepEqual(['basic', 'special', 'ultimate'].map(s => mv('yohan', s).name), ['Blood Wolf', 'Great Axe', 'Wolf Form']);
    // the owner's list of 2027-01-02
    assert.deepEqual(['basic', 'special', 'ultimate'].map(s => [mv('sprocket', s).name, mv('sprocket', s).element]), [['Furious Combo', 'PHYSICAL'], ['Shadow Punch', 'DARK'], ['Battle Arena Blitz', 'RECKLESS']]);
    assert.equal(mv('lunarion', 'ultimate').element, 'DEATH'); assert.equal(D.RECRUITS.lunarion.look.weapon, 'greatsword'); assert.equal(D.RECRUITS.cora.look.weapon, 'oakblade');
    const want = { domminus: ['MAGE', ['NATURE', 'DEATH', 'DEATH']], soren: ['MAGE', ['DARK', 'WIND', 'LIGHT']], aero: ['SUMMONER', ['RANGED', 'RANGED', 'RANGED']], boggrin: ['TANK', ['LIGHT', 'PHYSICAL', 'FIRE']], aradia: ['TANK', null], velnos: ['TACTICIAN', ['WATER', 'WATER', 'WATER']] };
    for (const [id, [cls, three]] of Object.entries(want)) { const h = E.heroFromRecruit(id, {}); assert(h.look && h.spriteMode === 'custom' && h.testTrait, id); if (cls) assert.equal(h.cls, cls, id); if (three) assert.deepEqual(els(id), three, id); E.heroFromRecruit(id, { level: 40 }); }
    assert(els('aradia').every(e => e === 'NATURE' || e === 'LIFE') && els('aradia').includes('LIFE'), 'Aradia: nature and life'); assert.equal(D.RECRUITS.rg_vex.cls, 'MAGE');
    { const b = mv('boggrin', 'enhancer'); assert.equal(b.name, 'Manifest'); assert.equal(b.type, 'CREATION'); }
    assert.equal(D.RECRUITS.soren.look.cape, 'wings'); assert.equal(D.RECRUITS.velnos.look.weapon, 'coraltrident');
    { const a = E.heroFromRecruit('aero', {}), u = E.makeUnit(a, 'party', { gear: a.gear }); assert.equal(u.summon && u.summon.name, 'Zephyr', 'Aero calls Zephyr'); assert.equal(D.SUMMON_LOOKS.keywords.find(([k]) => new RegExp(k).test('Zephyr'))[1], 'w_wolf'); }
    assert.deepEqual(els('bobo'), ['PHYSICAL', 'FIRE', 'DRACONIC'], 'Bobo: physical, fire and a Draconic ultimate');
    for (const id of ['rg_vex', 'yohan', 'bobo']) { const h = E.heroFromRecruit(id, {}); assert(h.look && h.spriteMode === 'custom' && h.testTrait, id); E.heroFromRecruit(id, { level: 40 }); } }
  assert.equal(D.RECRUITS.sprocket.cls, 'MONSTROSITY');
  assert.equal(D.RECRUITS.gog.cls, 'FIGHTER');
  for (const id of rangers) E.heroFromRecruit(id, { level: 40 }); // rows that name only some moves still level up
  const el = (id, slot) => E.heroFromRecruit(id, {}).moves.find(m => m.slot === slot);
  assert.equal(el('sprocket', 'ultimate').name, 'Battle Arena Blitz'); assert.equal(el('eralos', 'ultimate').name, 'Shadow Dagger'); assert.equal(el('amnus', 'ultimate').name, 'Core Hammer');
  assert.equal(el('york', 'enhancer').type, 'WITHER'); assert.equal(el('mace', 'enhancer').type, 'GROWTH');
  const lun = E.heroFromRecruit('lunarion', {}); assert.equal(lun.cls, 'SUMMONER'); assert.equal(lun.element, 'DARK');
  const basic = lun.moves.find(m => m.slot === 'basic'); assert.equal(basic.name, 'Coil Blast'); assert.equal(basic.element, 'DARK');
  const me = E.makeUnit(lun, 'party', { gear: lun.gear }); assert.equal(me.summon && me.summon.name, 'Balgura', 'he calls the Balgura, not the class familiar'); }

console.log('Premade recruits passed.');
