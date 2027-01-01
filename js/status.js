/* Shared battle status language for the HUD and both arena renderers. */
(function (root) {
  'use strict';
  const fmt = n => Math.round(n).toLocaleString('en-US');
  const signed = n => `${n >= 0 ? '+' : '−'}${fmt(Math.abs(n))}`;
  function gainDetail(g, count) {
    if (!g) return '';
    const parts = [`HP healed ${signed(g.healed)}`, `ATK ${signed(g.atk)}`, `DEF ${signed(g.def)}`];
    const extra = [['stamina', 'ST'], ['maxHp', 'Max HP'], ['apBuff', 'AP'], ['shield', 'Shield'], ['barrier', 'Barrier'], ['parry', 'Parry'], ['critStrikes', 'Critical strikes'], ['doubleStrikes', 'Double strikes'], ['summonUses', 'Summon charges']];
    for (const [key, label] of extra) if (g[key]) parts.push(`${label} ${signed(g[key])}`);
    if (g.hp !== g.healed) parts.push(`Net HP ${signed(g.hp)}`);
    return `${count}: ${parts.join(' · ')}${g.notes?.length ? ` · Other effects: ${g.notes.map(note => note.replace(/[.!]+$/, '')).join(' · ')}` : ''}.`;
  }
  function list(u) {
    const out = [], tr = u.tr || {};
    const add = (id, icon, label, detail, tone, value, summary) => out.push({ id, icon, label, detail, tone, value, summary });
    if (u.frozen) add('frozen', '❄️', 'Frozen', 'Loses the next turn. ICE also lowered ATK and DEF.', 'debuff');
    if (u.stunned) add('stunned', '💫', 'Staggered', 'Loses the next turn.', 'debuff');
    if (u.rest > 0) add('rest', '💤', `Rest ${u.rest}`, 'Cannot focus until Rest reaches zero; takes stored sleep damage.', 'debuff', u.rest);
    if (u.burn > 0) add('burn', '🔥', `Burn ${fmt(u.burn)}`, 'Takes burn damage at the start of each turn; burn weakens after each tick.', 'debuff', u.burn);
    if (u.poison > 0) add('poison', '🧪', `Poison ${fmt(u.poison)}`, 'Takes poison damage after attacking or Blitzing, and half after Blocking. Each Focus halves it.', 'debuff', u.poison);
    if (u.rot > 0) add('rot', '🩻', `Rot ${fmt(u.rot)}`, 'Each time they attack or Blitz, max HP drops by this much, and by half when they Block (current HP only if it is above the new max). Each Focus halves it.', 'debuff', u.rot);
    if (u.lightStored > 0) add('light', '🌕', `Light ${fmt(u.lightStored)}`, 'Stored light detonates on the next Focus.', 'debuff', u.lightStored);
    if (u.blockDisabled) add('gravity', '🪐', 'No Block', 'Gravity prevents blocking.', 'debuff');
    if (u.intimidate?.turns > 0) add('intimidate', '😨', `Fear ${u.intimidate.turns}`, 'ATK and DEF are reduced until intimidation expires.', 'debuff', u.intimidate.turns);
    if (tr.exposed) add('exposed', '🎯', `Exposed ${tr.exposed}`, 'Weak to the attacker’s damage while exposed.', 'debuff', tr.exposed);
    if (tr.domain?.turns) add('domain', '🏯', `Domain ${tr.domain.turns}`, 'Trapped in a Domain; the damage requirement and turn limit are active.', 'debuff', tr.domain.turns);
    if (tr.doom != null) add('doom', '⛓️', `Doom ${tr.doom}`, 'The contract ends when this counter reaches zero.', 'debuff', tr.doom);
    if (tr.fearDef?.turns) add('fearDef', '💀', `DEF down ${tr.fearDef.turns}`, 'Fear has reduced DEF for these remaining turns.', 'debuff', tr.fearDef.turns);
    if (u.recover) add('recover', '♻️', 'Recovering', 'The next turn is spent recovering.', 'debuff');
    if (u.cls === 'TACTICIAN') {
      const rule = root.AVData.TACTICIAN_STRATEGY;
      add('strategy', '♟️', `Strategy ${u.strategy || 0}/${rule.max}`,
        `${u.blockFocus ? 'A point is ready for your next Focus. ' : ''}${rule.desc}`, 'counter', u.strategy || 0);
    }
    if (tr.talismanSealed) add('talismanSealed', '🔒', 'Talisman disabled', 'Your Talisman is disabled for this battle.', 'debuff');
    else if (tr.strategyTalisman) add('strategyTalisman', '♟️', 'Tactician Talisman', 'Your attacks bypass affinities.', 'buff');
    if (tr.summonSealed) add('summonSealed', '🔇', 'Summon disabled', 'You cannot use or recharge your Summon this battle.', 'debuff');
    if (tr.strategyWeak?.length) add('strategyWeak', '🎯', 'Strategy weakness', 'Weak to damage from the Tactician who completed their Strategy.', 'debuff');
    if (u.bleedHits % 2) add('bleed', '🩸', 'Bleed 1/2', 'The next BLEED hit from any attacker opens the wound for bonus damage.', 'debuff', 1);
    if (u.sleepHits % 2) add('drowsy', '💤', 'Drowsy 1/2', 'The next SLEEP hit from any attacker adds a Rest.', 'debuff', 1);
    if (u.focusCount > 0) add('focus', '🌀', `Focus ${u.focusCount}`, u.focusGains ? `${gainDetail(u.focusGains, `Across ${u.focusCount} Focus uses`)} Focus count powers Resolve and some universe traits.` : 'Focus count powers Resolve and some universe traits.', 'counter', u.focusCount, u.focusGains ? `♥${signed(u.focusGains.healed)} ⚔${signed(u.focusGains.atk)} 🛡${signed(u.focusGains.def)}` : null);
    if (tr.store > 0) add('store', '💥', `Stored AP ${fmt(tr.store)}`, 'Trait power stored for the next Resolve.', 'counter', tr.store);
    if (tr.clock > 0) add('clock', '🕛', `Clock ${tr.clock}`, 'Final Hour: normal foes fall when this reaches zero. Your turns and Blocks move it.', 'counter', tr.clock);
    if (tr.combo > 0) add('combo', '⚔️', `Combo ${tr.combo}`, 'Phases: keep switching attacks to raise damage. Repeating one or Focusing resets it.', 'counter', tr.combo);
    if (tr.guards > 0) add('guards', '🛡️', `Guards ${tr.guards}`, 'Counterguard: each Block made raises ATK and DEF on Resolve.', 'counter', tr.guards);
    if (tr.untouchable) add('untouchable', '⭕', 'Untouchable', 'Nothing can hit this fighter until their next turn.', 'buff');
    if (tr.copyOf) add('copy', '👤', 'Copy', 'Deals reduced damage and fades when its stamina runs out.', 'counter');
    if (tr.cells > 0) add('cells', '🌳', `Cells ${fmt(tr.cells)}`, 'Hashirama Cells store avoided damage and heal on Resolve.', 'counter', tr.cells);
    if (tr.offering > 0) add('offering', '🪚', `Offering ${fmt(tr.offering)}`, 'Devil Contract power accumulated from attacks.', 'counter', tr.offering);
    if (tr.contract > 0) add('contract', '😈', `Contract ${fmt(tr.contract)}`, 'Devil Contract bonus built from offerings.', 'counter', tr.contract);
    if (tr.ee > 0) add('equivalent', '⚗️', `Equivalent ${fmt(tr.ee)}`, 'Equivalent Exchange power stored by the trait.', 'counter', tr.ee);
    if (u.shield > 0) add('shield', '🌐', `Shield ${fmt(u.shield)}`, 'Absorbs incoming damage until depleted.', 'buff', u.shield);
    if (u.barrier > 0) add('barrier', '💠', `Barrier ${u.barrier}`, 'Each charge nullifies one incoming attack.', 'buff', u.barrier);
    if (u.parry > 0) add('parry', '🔄', `Parry ${u.parry}`, 'Each charge reflects part of an incoming attack.', 'buff', u.parry);
    if (u.blocking) add('blocking', '🛡️', 'Blocking', 'Guarding the next incoming hit.', 'buff');
    if (u.resolved) add('resolved', '⚡', 'Resolved', u.resolveGains ? `${gainDetail(u.resolveGains, 'Resolve applied')} Class and trait bonuses are enabled.` : 'Resolve is active; class and trait bonuses are enabled.', 'buff', null, u.resolveGains ? `♥${signed(u.resolveGains.healed)} ⚔${signed(u.resolveGains.atk)} 🛡${signed(u.resolveGains.def)}` : null);
    if (u.critStrikes > 0) add('crit', '⚔️', `Crit ${u.critStrikes}`, 'Remaining guaranteed critical strikes.', 'buff', u.critStrikes);
    if (u.doubleStrikes > 0) add('double', '👹', `Double ${u.doubleStrikes}`, 'Remaining double strikes.', 'buff', u.doubleStrikes);
    if (u.apBuff) add('ap', '✴️', `AP ${u.apBuff > 0 ? '+' : ''}${fmt(u.apBuff)}`, 'Current bonus or penalty to attack power.', u.apBuff > 0 ? 'buff' : 'debuff', u.apBuff);
    if (u.shock > 0) add('shock', '🌩️', `Shock +${fmt(u.shock)}`, 'Electric charge adds attack power. A non-Electric move discharges it to 0.', 'buff', u.shock);
    if (u.reap > 0) add('reap', '☠️', `Reap +${fmt(u.reap)}`, 'Damage reaped adds attack power to your Death moves.', 'buff', u.reap);
    if (u.waterBuff > 0) add('water', '💧', `Water +${fmt(u.waterBuff)}`, 'Water attack power bonus.', 'buff', u.waterBuff);
    if (u.healRate && u.healStore > 0) add('healing', '❤️‍🩹', `Healing ${fmt(u.healStore)}`, 'Heals you at your next Focus. A Blitz doesn’t heal.', 'buff', u.healStore);
    if (u.enraged) add('enraged', '😤', 'Enraged', 'Enrage bonuses are active.', 'buff');
    if (tr.sub) add('substitution', '🪵', 'Substitution', 'The trait can replace an incoming hit.', 'buff');
    if (tr.cursed) add('cursed', '🌀', 'Cursed Crit', 'The trait’s critical strike is ready.', 'buff');
    return out;
  }
  root.AVStatus = { list };
})(window);
