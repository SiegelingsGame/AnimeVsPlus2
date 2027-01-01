/* Battle Tutorial: the order of lessons and the borrowed fight, shared by the arena and Node tests. Pure.
 * Combat itself belongs to AVEngine, and every word to AVData.TUTORIAL.
 * Godot: a TutorialController that listens to the battle's signals; `card` feeds one PanelContainer. */
(function (root) {
  'use strict';
  const D = root.AVData, TEXT = D.TUTORIAL;
  const steps = TEXT.steps;
  const start = () => ({ step: 0, meet: true, pause: true, note: null });
  const current = practice => steps[practice.step] || null;
  function complete(practice, action) {
    if (current(practice)?.action !== action) return false;
    practice.step++;
    return true;
  }
  /** The level a hero of your own needs for this button: 1 means it is there from the start. */
  const unlockLevel = action => D.SLOT_UNLOCK[action] || (['blitz', 'resolve', 'summon'].includes(action) ? D.RESOLVE_UNLOCK : 1);
  /** Your own hero's buttons by level: [[1, 'Basic, Block, Focus'], [2, 'Enhancer'], ...]. */
  function ladder() {
    const levels = new Map();
    for (const { action, name } of steps) { const at = unlockLevel(action); levels.set(at, [...(levels.get(at) || []), name]); }
    return [...levels].sort(([a], [b]) => a - b).map(([level, names]) => [level, names.join(', ')]);
  }
  /** "Press Agilao (Special).": the button's own words, for the fighter who is learning. */
  function press(step, unit) {
    const move = step.action === 'summon' ? unit?.summon?.name : unit?.moves[step.action]?.name;
    return (move ? TEXT.press.replace('{move}', move) : TEXT.pressPlain).replace('{name}', step.name);
  }
  /** What the lesson card says. `acting` is true while the player cannot press anything. */
  function card(practice, acting, unit) {
    if (practice.meet) return { key: 'meet', small: TEXT.meet.small, title: TEXT.meet.title.replace('{fighter}', TEXT.fight.name), text: TEXT.meet.text, button: TEXT.meet.button };
    const done = practice.pause || acting ? steps[practice.step - 1] : null, step = done || current(practice);
    if (!step) return null;
    const at = unlockLevel(step.action), n = steps.indexOf(step) + 1;
    return { key: `${n}${practice.pause ? ':pause' : done ? ':done' : ''}`, small: `Lesson ${n}/${steps.length}`, tag: at > 1 ? TEXT.later.replace('{n}', at) : TEXT.now, later: at > 1,
      title: step.title, note: practice.pause ? practice.note : null, text: done && !practice.pause ? step.done : step.hint, press: done ? null : press(step, unit), button: practice.pause ? TEXT.next : null };
  }

  /** Sets the scene for the lesson that is about to be played. Both use the engine's own Critical Strike charge, which
   *  cannot miss: the dummy's one big hit is always there to be blocked, and the last blow always lands. */
  function begin(practice, B) {
    const step = current(practice), [learner, dummy] = B.units;
    if (step?.action === 'focus') dummy.critStrikes = 1;
    if (step?.action === 'ultimate') learner.critStrikes = 1;
  }
  /** The dummy taps, except right after the Block lesson, when it swings. */
  const foeAction = practice => current(practice)?.action === 'focus' ? 'special' : 'basic';
  /** After the swing: how much the Block saved, from the engine's own damage curve. */
  function noteBlock(practice, E, B, hpBefore) {
    const [learner, dummy] = B.units, took = hpBefore - learner.hp;
    if (!learner.blocking || took <= 0) return;
    const full = Math.round(took * E.engagementMult(dummy.atk, learner.def / learner.blocking) / E.engagementMult(dummy.atk, learner.def));
    practice.note = TEXT.blocked.replace('{full}', E.fmt(full)).replace('{took}', E.fmt(took));
  }

  function encounter(E, D) {
    const F = TEXT.fight, found = E.findCard(F.fighter);
    const hero = E.createCharacter({ name: F.name, cls: found.c, element: 'ELECTRIC', level: Math.max(...Object.values(D.SLOT_UNLOCK), D.RESOLVE_UNLOCK), card: found,
      gear: { pet: F.summon, title: F.title } });
    // Practice borrows the full kit regardless of the player's own levels or gear.
    hero.classTier = 10;
    const u = E.makeUnit(hero, 'party');
    // Basic then Block leaves five stamina: too little for any move, so the third turn is a real Focus.
    u.stamina = D.COST.basic + D.COST.block + 5;
    const foe = E.makeEnemy({ name: F.dummy.name, cls: 'TANK', element: 'PHYSICAL' }, 1, { hpMult: F.dummy.hpMult });
    // RANGED: the only element that adds nothing the lessons would have to explain (no Parry, no burn, no stun).
    foe.moves = { basic: { ...F.dummy.tap, element: 'RANGED', slot: 'basic' }, special: { ...F.dummy.swing, element: 'RANGED', slot: 'special' } };
    return { hero, units: [u], enemies: [foe], title: F.dummy.name, level: 1 };
  }
  const ultimateOf = actions => actions.find(a => a.action === 'ultimate' && a.move);
  /** The tip for the player's turn in their first real fight, from what this fighter can do now: { key, act, title, text }.
   *  `actions` is AVEngine.actionList for `u`. */
  function firstFight(u, actions) {
    const ult = ultimateOf(actions), blitz = actions.find(a => a.action === 'blitz');
    const key = !ult ? 'basic' : ult.enabled ? 'ready' : !ult.needsCharge ? 'stamina' : !u.focusCount ? 'charge'
      : blitz?.enabled && u.stamina <= D.BLITZ_MAX ? 'blitz' : 'again';
    const words = { focus: D.BATTLE_RULES.ultMeter.focus, st: D.FOCUS_RECOVERY, cost: ult?.cost, now: ult?.ult?.now }, tip = TEXT.firstFight[key];
    const fill = s => s.replace(/\{(\w+)\}/g, (_, k) => words[k]);
    return { key, act: tip.act || null, title: fill(tip.title), text: fill(tip.text) };
  }
  /** Has this move taught the lesson? The first move of a new hero, or the first Ultimate of a fighter who has one. */
  const firstFightDone = (actions, action) => !ultimateOf(actions) || action === 'ultimate';
  root.AVCombatTutorial = { firstFight, firstFightDone, steps, start, press, current, complete, unlockLevel, ladder, card, begin, foeAction, noteBlock, encounter };
})(typeof window !== 'undefined' ? window : globalThis);
