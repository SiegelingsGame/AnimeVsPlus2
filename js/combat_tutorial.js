/* Practice choreography, shared by the arena and Node tests. Combat itself still belongs to AVEngine. */
(function (root) {
  'use strict';
  const steps = [
    { action: 'basic', label: 'Basic · Lightning Spear', hint: 'Use Basic to build Shock. Shock boosts the AP of your next attack.' },
    { action: 'special', label: 'Special · O, Flame', hint: 'Use Special. This Fire attack applies Burn, which ticks through shields.' },
    { action: 'enhancer', label: 'Enhancer · Erdtree Heal', hint: 'Use your Creation enhancer to heal and raise your maximum HP.' },
    { action: 'block', label: 'Block', hint: 'Block to double DEF until your next turn. This spends enough stamina to enter Focus.' },
    { action: 'focus', label: 'Focus', hint: 'Watch Focus happen automatically. It takes a turn, heals you, raises ATK and DEF, and restores 90 ST.' },
    { action: 'ultimate', label: 'Ultimate · Radagon’s Rings of Light', hint: 'Use Ultimate. Light raises ATK and stores damage that hits the dummy when it Focuses.' },
    { action: 'blitz', label: 'Blitz', hint: 'Blitz now that you’ve Focused and have 50 ST or less. It trades healing for a bigger stat boost.' },
    { action: 'resolve', label: 'Resolve · Souls trait', hint: 'Resolve to heal, trade DEF for ATK, and unlock your summon. Your Souls trait powers up Basic and Special in Second Phase.' },
    { action: 'summon', label: 'Summon · Wartortle Bud', hint: 'Call Wartortle Bud. Water Gun uses a summon charge, not your turn; Focus refreshes the charge.' },
  ];
  const current = practice => steps[practice.step] || null;
  function complete(practice, action) {
    if (current(practice)?.action !== action) return false;
    practice.step++;
    return true;
  }
  function encounter(E, D) {
    const card = E.findCard('Erdtree Tarnished');
    const hero = E.createCharacter({ name: card.n, cls: card.c, element: 'ELECTRIC', level: Math.max(...Object.values(D.SLOT_UNLOCK), D.RESOLVE_UNLOCK), card,
      gear: { pet: 'Wartortle Bud' } });
    // Practice borrows the full kit regardless of the player's own levels or gear.
    hero.classTier = 10;
    const u = E.makeUnit(hero, 'party');
    // Basic + Special + Enhancer + Block leave five stamina, so the player meets actual Focus rules.
    u.stamina = Math.max(0, D.COST.basic + D.COST.special + D.COST.enhancer + D.COST.block + 5);
    const foe = E.makeEnemy({ name: 'Training Dummy', cls: 'TANK', element: 'PHYSICAL' }, 1, { hpMult: 14 });
    foe.moves.basic = { name: 'Practice Tap', element: 'PHYSICAL', slot: 'basic', ap: 34 };
    return { hero, units: [u], enemies: [foe], title: 'Training Dummy', level: 1 };
  }
  root.AVCombatTutorial = { steps, current, complete, encounter };
})(typeof window !== 'undefined' ? window : globalThis);
