/* ANIME VS+ Adventure — universe traits and title passives.
 * Trait rules come from the Discord version (unique_traits.py + crown_utilities trait lists),
 * rescaled for this game's numbers. The engine calls run(B, hook, unit, value, H) at these hooks:
 *   battleStart, turnStart, focus, oppFocus, block, blitz, resolve, summon,
 *   attackAp (value = AP, return new AP), dmgOut / dmgIn (value = {dmg, el, crit, t|u}, return dmg),
 *   afterHit (value = {t, dealt, el}), miss (return true to turn a miss into a crit), death (return true to prevent).
 * A Blitz-focus skips the unit's own 'focus' hook unless its trait sets blitzKeepsFocus: true.
 * Randomness: use only H.rand / H.randInt / H.chance / H.pick (the engine's seedable RNG), never Math.random().
 */
(function (root) {
  'use strict';
  const lvlScale = u => 1 + u.level / 12; // keeps flat numbers meaningful as fighters level up

  const last = (B, u) => (B.chain && B.chain[u.side]) || null;
  const TRAITS = {
    'Unbound': {
      name: 'Unbound',
      desc: `Your Basic costs no stamina while you have more than ${root.AVData.UNBOUND.staminaThreshold} ST. At ${root.AVData.UNBOUND.staminaThreshold} ST or less it costs ${root.AVData.COST.basic} ST.\nAt level ${root.AVData.UNBOUND.traitLevel}, visit the rift in Willowmere to earn a universe trait.`,
    },
    'My Hero Academia': {
      name: 'Quirk Awakening · Plus Ultra',
      desc: 'Each turn and each Block: store move power.\nOn Resolve: gain the stored power multiplied by the number of times you have Focused.\nAfter Resolve: lose some of that power each turn.',
      turnStart(B, u, H) { u.tr.store = (u.tr.store || 0) + Math.round(6 * u.tier * lvlScale(u)); if (u.resolved && u.apBuff > 0) u.apBuff = Math.max(0, u.apBuff - Math.round(3 * u.tier)); },
      block(B, u, H) { u.tr.store = (u.tr.store || 0) + Math.round(4 * u.tier * lvlScale(u)); },
      resolve(B, u, H) { const g = Math.round((u.tr.store || 0) * Math.max(1, u.focusCount) * 0.5); u.apBuff += g; u.tr.store = 0; H.log(B, `💥 PLUS ULTRA! ${u.name} unleashes ${g} stored AP.`, 'resolve'); },
    },
    'League Of Legends': {
      name: 'Turret Shot · Pentakill',
      desc: 'On Focus: a turret shoots one foe.\nOn Resolve: Pentakill deals heavy damage, stronger for each time you have Focused.',
      focus(B, u, H) { const t = H.pick(H.foesOf(B, u)); if (!t) return; const d = H.dealRaw(B, u, t, (20 * u.tier + B.round * 6) * lvlScale(u), 'turret'); H.log(B, d ? `🏰 Turret Shot hits ${t.name} for ${H.fmt(d)}.` : `🏰 ${t.name} dodges Turret Shot.`, 'eff'); },
      resolve(B, u, H) { const t = H.foesOf(B, u)[0]; if (!t) return; const d = H.dealRaw(B, u, t, 40 * u.tier * Math.max(1, u.focusCount) * lvlScale(u), 'crit'); H.log(B, d ? `🏆 PENTAKILL! ${t.name} takes ${H.fmt(d)}.` : `🏆 ${t.name} dodges Pentakill.`, d ? 'crit' : 'eff'); },
    },
    'Pokemon': {
      name: 'Evolution · Mega · Gigantamax',
      desc: 'On Resolve: DEF doubles.\nAfter round 8: Mega Evolve for more HP.\nAfter round 15: Gigantamax for even more HP.',
      resolve(B, u, H) { u.def *= 2; H.log(B, `✨ ${u.name} evolves! DEF doubled.`, 'resolve'); },
      turnStart(B, u, H) {
        if (B.round > 8 && !u.tr.mega) { u.tr.mega = 1; const g = 100 * u.tier; u.maxHp += g; H.heal(B, u, g); H.log(B, `🧬 ${u.name} Mega Evolves! +${g} HP`, 'resolve'); }
        if (B.round > 15 && !u.tr.giga) { u.tr.giga = 1; const g = 200 * u.tier; u.maxHp += g; H.heal(B, u, g); H.log(B, `🌋 ${u.name} Gigantamaxes! +${g} HP`, 'resolve'); }
      },
    },
    'Siegelings': {
      name: 'Notch Link · Reaction Chain',
      desc: `Link: each living ally, up to ${root.AVData.SIEGELING.maxLinks}, gives ${Math.round(root.AVData.SIEGELING.linkDmg * 100)}% more damage dealt and ${Math.round(root.AVData.SIEGELING.linkGuard * 100)}% less damage taken.\nReaction: hit with a different element than your side's last Siegeling hit for ${Math.round(root.AVData.SIEGELING.reaction * 100)}% more damage. Mix elements across the party. Every ${root.AVData.SIEGELING.shieldEvery}rd Reaction gives a Shield.\nOn Resolve: your Links turn into move power.`,
      turnStart(B, u, H) { u.tr.links = Math.min(root.AVData.SIEGELING.maxLinks, H.alliesOf(B, u).filter(a => a !== u).length); },
      dmgOut(B, u, H, x) {
        const K = root.AVData.SIEGELING;
        return x.dmg * (1 + (u.tr.links || 0) * K.linkDmg) * (last(B, u) && last(B, u) !== x.el ? 1 + K.reaction : 1);
      },
      dmgIn(B, u, H, x) { return x.dmg * (1 - (u.tr.links || 0) * root.AVData.SIEGELING.linkGuard); },
      afterHit(B, u, H, x) {
        const K = root.AVData.SIEGELING;
        if (x.dealt > 0 && last(B, u) && last(B, u) !== x.el) {
          u.tr.reactions = (u.tr.reactions || 0) + 1;
          H.log(B, `🔗 Reaction! ${last(B, u)} → ${x.el} chains for +${Math.round(K.reaction * 100)}%.`, 'eff');
          if (u.tr.reactions % K.shieldEvery === 0) { const g = Math.round(u.maxHp * K.shieldPct); u.shield += g; H.log(B, `🛡️ The chain forms a ${H.fmt(g)} Shield.`, 'prot'); }
        }
        (B.chain = B.chain || {})[u.side] = x.el; // plain battle state: the last element a Siegeling hit with, per side
      },
      resolve(B, u, H) { const g = Math.round((u.tr.links || 0) * root.AVData.SIEGELING.resolveAp * u.tier * lvlScale(u)); u.apBuff += g; H.log(B, `🔗 Notch Surge! ${u.name} converts ${u.tr.links || 0} Links into +${g} AP.`, 'resolve'); },
    },
    'Digimon': {
      name: 'Digivolve',
      desc: 'Resolve Digivolves you into your next form.\nFocus in a form\'s first 3 rounds: Digivolve at once, without using Resolve.\nIf that Focus is in round 1 or 2: HP, ATK, DEF and SPD double.\nIf it is in round 2: skip a form when possible.\nFocus after round 3: Resolve unlocks and you choose when to Digivolve.\nEach new form starts its own round count.',
      resolve(B, u, H) {
        const rule = root.AVData.DIGIVOLUTION;
        const current = u.tr.digivolvedForm || u.card || u.name;
        const next = Object.hasOwn(rule.next, current) ? rule.next[current] : null;
        const round = u.tr.digiFocusRound;
        const form = (round === rule.skipFocusRound && rule.next[next]) || next;
        if (round > 0 && round <= rule.doubleFocusRound) {
          const hp = u.hp;
          u.maxHp *= 2;
          H.heal(B, u, hp);
          u.atk *= 2;
          u.def *= 2;
          u.spd *= 2;
          H.log(B, `🦖 ${u.name} doubles HP, ATK, DEF and SPD!`, 'resolve');
        }
        u.tr.digiResolved = true;
        if (form) {
          H.log(B, `🦖 ${u.name} Digivolves into ${form}!`, 'resolve');
          u.tr.digivolvedForm = form;
          u.name = form;
          if (rule.next[form]) {
            u.tr.digiStartRound = B.round + 1;
            u.tr.digiFocusRound = 0;
            u.tr.digiResolved = false;
          }
        }
      },
    },
    'Naruto': {
      name: 'Substitution · Hashirama Cells · Chakra Control',
      desc: 'At 0 ST: a log takes incoming hits for you. The damage avoided is stored as Hashirama Cells.\nOn Resolve: heal for the stored Cells.\nAbove 100 ST: your attacks deal 60% more damage.',
      blitzKeepsFocus: true,
      substitute(B, u, H, damage) {
        if (u.stamina !== 0) return false;
        u.tr.cells = (u.tr.cells || 0) + damage;
        H.log(B, `🪵 Substitution! ${u.name} dodges with a log.`, 'prot');
        return true;
      },
      dmgOut(B, u, H, x) { return x.staminaBefore > 100 ? x.dmg * 1.6 : x.dmg; },
      resolve(B, u, H) { if (u.tr.cells) { const h = H.heal(B, u, u.tr.cells); H.log(B, `🌳 Hashirama Cells restore ${H.fmt(h)} HP.`, 'heal'); u.tr.cells = 0; } },
    },
    'Chainsawman': {
      name: 'Fearful · Contracts · Devilization',
      desc: 'Using Fear costs you no HP.\nEvery hit you land turns part of its damage into ATK and DEF, up to 12 × your level.\nBelow 50% HP: Devilize for more HP and move power.\nOn death: come back for 3 turns.',
      afterHit(B, u, H, x) { const o = Math.round(x.dealt * 0.1); u.tr.offering = (u.tr.offering || 0) + o; const room = Math.max(0, Math.round(u.level * 12) - (u.tr.contract || 0)); const g = Math.min(room, Math.round(o / 4)); u.tr.contract = (u.tr.contract || 0) + g; u.atk += g; u.def += g; },
      turnStart(B, u, H) {
        if (!u.tr.devil && u.hp < u.maxHp * 0.5) { u.tr.devil = 1; const o = Math.min(u.tr.offering || 100, u.baseMaxHp * 0.3); u.maxHp += Math.round(o); H.heal(B, u, o); u.apBuff += Math.round(o / 4); H.log(B, `😈 DEVILIZATION! ${u.name} transforms.`, 'resolve'); }
        if (u.tr.doom != null) { u.tr.doom--; if (u.tr.doom <= 0) { H.log(B, `⛓️ ${u.name}'s contract expires.`, 'ko'); u.tr.doom = null; u.tr.revived = 2; H.kill(B, u); return 'skip'; } }
      },
      death(B, u, H) { if (u.tr.revived) return false; u.tr.revived = 1; u.hp = Math.round(u.maxHp * 0.2); u.tr.doom = 3; H.log(B, `🪚 ${u.name} refuses to die — 3 turns left!`, 'boss'); return true; },
    },
    'Bleach': {
      name: 'Spiritual Pressure · Shikai',
      desc: 'On Block: strike a foe with your Basic.\nOn Resolve: gain ATK and DEF for every Blitz you used this battle.',
      block(B, u, H) { const t = H.foesOf(B, u)[0]; if (t && u.moves.basic) { H.log(B, `🌀 Spiritual Pressure!`, 'eff'); H.strikeWith(B, u, t, u.moves.basic, u.moves.basic.ap); } },
      resolve(B, u, H) { const g = Math.round((u.blitzCount || 0) * 15 * u.tier + 5 * u.tier); u.atk += g; u.def += g; H.log(B, `🗡️ Shikai! +${g} ATK & DEF`, 'resolve'); },
    },
    'Attack On Titan': {
      name: 'Rally · Titan Mode',
      desc: 'On Block: gain HP.\nOn Resolve: turn into a Titan and gain a large amount of HP.',
      block(B, u, H) { const h = H.heal(B, u, Math.round(50 * u.tier * lvlScale(u))); if (h) H.log(B, `📯 Rally! ${u.name} recovers ${H.fmt(h)}.`, 'heal'); },
      resolve(B, u, H) { const g = Math.round(100 * (u.focusCount + u.tier) * lvlScale(u)); u.maxHp += g; H.heal(B, u, g); H.log(B, `🦴 TITAN MODE! +${H.fmt(g)} HP`, 'resolve'); },
    },
    'Black Clover': {
      name: 'Grimoire · Mana Zone',
      desc: 'On Focus: stamina returns to 100 and your moves gain power.\nOn Block: get 50 ST back and your moves gain power.',
      focus(B, u, H) { u.stamina = 100; u.apBuff += u.level + 5; },
      block(B, u, H) { u.stamina = Math.min(100, u.stamina + 50); u.apBuff += 5 * u.tier; H.log(B, `📖 Grimoire: +50 ST`, 'eff'); },
    },
    'Fate': {
      name: 'Command Seal',
      desc: 'On Resolve: use your Ultimate right away at no stamina cost.',
      resolve(B, u, H) { const t = H.foesOf(B, u)[0]; if (t && u.moves.ultimate) { H.log(B, `🔱 COMMAND SEAL!`, 'resolve'); H.strikeWith(B, u, t, u.moves.ultimate, u.moves.ultimate.ap + u.apBuff, { slot: 'ultimate' }); } },
    },
    'Demon Slayer': {
      name: 'Total Concentration Breathing · Constant',
      desc: 'Battle start: gain HP equal to 20% of the strongest foe\'s HP.\nOn Resolve: raise your ATK and DEF to match any foe whose stat is higher. If neither is higher, your moves gain power instead.',
      battleStart(B, u, H) { const f = H.foesOf(B, u).sort((a, b) => b.maxHp - a.maxHp)[0]; if (!f) return; const g = Math.round(f.maxHp * 0.2); u.maxHp += g; u.hp += g; H.log(B, `🌬️ ${u.name} breathes deep (+${H.fmt(g)} HP).`, 'eff'); },
      resolve(B, u, H) { const f = H.foesOf(B, u); const ma = Math.max(...f.map(x => x.atk)), md = Math.max(...f.map(x => x.def)); let up = false; if (ma > u.atk) { u.atk = ma; up = true; } if (md > u.def) { u.def = md; up = true; } if (!up) u.apBuff += u.level; H.log(B, `🔥 Constant Concentration!`, 'resolve'); },
    },
    'God Of War': {
      name: 'Blood Orb · Ascension',
      desc: 'You can Resolve twice.\nFirst Resolve: heal half your max HP.\nSecond Resolve: heal to full.',
      resolves: 2,
      resolve(B, u, H) { if ((u.tr.res = (u.tr.res || 0) + 1) === 1) { H.heal(B, u, u.maxHp * 0.5); H.log(B, `🩸 Blood Orb!`, 'heal'); } else { H.heal(B, u, u.maxHp); H.log(B, `⚡ ASCENSION!`, 'resolve'); } },
    },
    '7ds': {
      name: 'Increase Power Level · Power of Friendship',
      desc: 'When a foe Focuses: gain 10% ATK and DEF, recover 60 ST (up to 100), and refill your summon if it is unlocked.',
      oppFocus(B, u, H) { H.refreshSummon(u); u.atk = Math.round(u.atk * 1.1); u.def = Math.round(u.def * 1.1); u.stamina = Math.min(100, u.stamina + 60); H.log(B, `⬆️ ${u.name}'s power level rises!`, 'eff'); },
    },
    'One Punch Man': {
      name: 'Heroes & Monsters',
      desc: 'On Focus: your moves gain power. Monstrosities gain tier × 0.5% of their current HP. Every other class gains 6 × tier, more at higher levels.\nWhen a foe Focuses: gain HP and max HP. Monstrosities gain 2.5% of max HP + 5 per tier. Every other class gains 5% + 10 per tier.',
      focus(B, u, H) {
        const g = u.cls === 'MONSTROSITY' ? Math.round(u.tier * u.hp * 0.005) : Math.round(6 * u.tier * lvlScale(u));
        u.apBuff += g; H.log(B, `${u.cls === 'MONSTROSITY' ? '👹 Monster' : '🦸 Hero'} power: ${u.name} +${g} AP.`, 'eff');
      },
      oppFocus(B, u, H) { const mon = u.cls === 'MONSTROSITY', g = Math.round(u.maxHp * (mon ? 0.025 : 0.05) + (mon ? 5 : 10) * u.tier); u.maxHp += g; H.heal(B, u, g); },
    },
    'Solo Leveling': {
      name: 'Ruler\'s Authority',
      desc: 'On Focus: every foe loses DEF. The loss grows each round.',
      focus(B, u, H) { for (const f of H.foesOf(B, u)) f.def = Math.max(25, f.def - Math.round(10 + B.round * u.tier)); H.log(B, `👑 Ruler's Authority crushes enemy defenses.`, 'eff'); },
    },
    'Souls': {
      name: 'Combo Recognition · Second Phase',
      desc: `When a foe Focuses: gain ATK.\nWhile Resolved: Basic becomes your Special for ${root.AVData.COST.basic} ST and Special becomes your Ultimate for ${root.AVData.COST.special} ST. Each attack adds one free original Basic.\nBefore Resolve: each hit you land while below 40% HP adds a free Basic.`,
      oppFocus(B, u) { u.atk += 8 * u.tier + B.round; },
      resolve(B, u, H) {
        // Snapshot the battle loadout after gear and Arm overrides, before either swap.
        const original = u.tr.phaseMoves = u.moves;
        u.moves = { ...original };
        if (original.special?.element) u.moves.basic = { ...original.special, phaseSlot: 'basic' };
        if (original.ultimate?.element) u.moves.special = { ...original.ultimate, phaseSlot: 'special' };
        H.log(B, '🔥 SECOND PHASE!', 'resolve');
      },
      endResolve(B, u) {
        if (u.tr.phaseMoves) u.moves = u.tr.phaseMoves;
        delete u.tr.phaseMoves;
      },
      afterAttack(B, u, H, t) {
        const basic = u.tr.phaseMoves?.basic;
        if (!u.resolved || !basic?.element || t.dead) return;
        H.log(B, `⚔️ Second Phase follow-up — ${basic.name}`, 'eff');
        H.strikeWith(B, u, t, basic, basic.ap);
      },
      afterHit(B, u, H, x) {
        if (u.resolved || x.follow || u.hp >= u.maxHp * 0.4 || !u.moves.basic || x.t.dead) return;
        H.log(B, '⚔️ Phase 3 follow-up!', 'eff');
        H.strikeWith(B, u, x.t, u.moves.basic, u.moves.basic.ap, { follow: true });
      },
    },
    'Death Note': {
      name: 'Scheduled Death · Shinigami Eyes',
      desc: 'From round 25: your first Focus kills every foe that is not a boss. Bosses lose half their HP.\nOn Block: pay 20% of your HP to jump the round count forward.',
      focus(B, u, H) { if (B.round >= 25 && !u.tr.noted) { u.tr.noted = 1; H.log(B, `📓 SCHEDULED DEATH.`, 'boss'); for (const f of H.foesOf(B, u)) { if (f.isBoss) H.dealRaw(B, u, f, f.hp * 0.5, 'crit'); else H.kill(B, f); } } },
      block(B, u, H) { const s = Math.round(u.hp * 0.2); u.hp = Math.max(1, u.hp - s); B.round += 2 + Math.floor(u.tier / 3); H.log(B, `👁️ Shinigami Eyes: -${H.fmt(s)} HP, the clock jumps to round ${B.round}.`, 'eff'); },
    },
    'Dragon Ball Z': {
      name: 'Final Stand · Saiyan Energy',
      desc: 'First time you fall: stand back up with HP equal to 75% of your ATK + DEF.\nOn Focus: heal for the foes\' total stamina plus 10 per round.',
      death(B, u, H) { if (u.tr.stand) return false; u.tr.stand = 1; u.hp = Math.max(1, Math.round((u.atk + u.def) * 0.75)); H.log(B, `🔥 FINAL STAND! ${u.name} rises with ${H.fmt(u.hp)} HP.`, 'boss'); return true; },
      focus(B, u, H) { const s = H.foesOf(B, u).reduce((a, f) => a + f.stamina, 0) + B.round * 10; H.heal(B, u, s); },
    },
    'Persona': {
      name: 'Summon Persona · Summon Blitz',
      desc: 'Each time your summon attacks, you also strike with your Basic.\nOnce your summon is unlocked, Blitz calls it for free.',
      summon(B, u, H, x) { if (x.t && u.moves.basic && !x.t.dead) H.strikeWith(B, u, x.t, u.moves.basic, u.moves.basic.ap); },
      blitz(B, u, H) { if (u.summon && H.summonUnlocked(u)) { H.log(B, `🎭 Summon Blitz!`, 'eff'); H.summon(B, u, H.foesOf(B, u)[0], true); } },
    },
    'YuYu Hakusho': {
      name: 'Energy Resolved · Meditation',
      desc: 'On Resolve: ATK and move power double, but DEF drops to 100.\nOn Block: gain DEF and move power.',
      resolve(B, u, H) { u.atk *= 2; u.apBuff = u.apBuff * 2 + 10 * u.tier; u.def = 100; H.log(B, `👊 Spirit Energy unleashed!`, 'resolve'); },
      block(B, u) { u.def += 20 * u.tier; u.apBuff += 10 * u.tier; },
    },
    'One Piece': {
      name: 'Haki',
      desc: 'Observation (all tiers): take 15% less damage.\nArmament (tier 4+): each normal Focus gives 5% more ATK and DEF.\nConqueror\'s (tier 8+): foes lose move power at battle start.',
      dmgIn(B, u, H, x) { return x.dmg * 0.85; },
      focus(B, u) { if (u.tier >= 4) { u.atk += Math.round(u.atk * 0.05); u.def += Math.round(u.def * 0.05); } },
      battleStart(B, u, H) { if (u.tier >= 8) { for (const f of H.foesOf(B, u)) f.apBuff -= 15 * u.tier; H.log(B, `👑 Conqueror's Haki! Foes lose AP.`, 'boss'); } },
    },
    'Soul Eater': {
      name: 'Feint Attack · Meister',
      desc: 'Your misses become critical hits.\nSoul Eater summons deal double damage and always crit.',
      miss() { return true; },
    },
    'Fairy Tail': {
      name: 'Unison Raid · Concentration',
      desc: 'On Focus: your moves gain power, more with each Focus.\nOn Resolve: use your Special, Ultimate and Summon all at once, then spend your next turn recovering.',
      focus(B, u) { u.apBuff += 4 * u.tier * u.focusCount; },
      resolve(B, u, H) { const t = H.foesOf(B, u)[0]; if (!t) return; H.log(B, `🌈 UNISON RAID!`, 'resolve'); for (const s of ['special', 'ultimate']) if (u.moves[s] && !t.dead) H.strikeWith(B, u, t, u.moves[s], u.moves[s].ap + u.apBuff, { slot: s }); if (u.summon && !t.dead) H.summon(B, u, t, true); u.recover = true; },
    },
    'Overlord': {
      name: 'Fear · Fear Aura',
      desc: 'On Focus: your moves gain power, more with each Focus, and every foe\'s moves lose power.\nOn Resolve: every foe loses most of their DEF for a few turns.',
      focus(B, u, H) { u.apBuff += 4 * u.tier * u.focusCount; for (const f of H.foesOf(B, u)) f.apBuff -= 5 * u.tier; },
      resolve(B, u, H) { for (const f of H.foesOf(B, u)) { const cut = Math.round(f.def * 0.7); f.def -= cut; f.tr.fearDef = { amt: cut, turns: u.tier }; } H.log(B, `💀 Fear spreads — enemy DEF collapses!`, 'boss'); },
    },
    'Jujutsu Kaisen': {
      name: 'Cursed Energy · Domain Expansion',
      desc: 'After each Focus: your next attack is a critical hit.\nOn Resolve: trap one foe in a Domain. It loses 5% of max HP each turn. If it has not lost half its max HP when the Domain ends, it dies. Bosses lose 25% HP instead.',
      focus(B, u) { u.tr.cursed = true; },
      resolve(B, u, H) { const t = H.foesOf(B, u)[0]; if (!t) return; t.tr.domain = { turns: Math.max(2, 6 - u.focusCount), need: t.maxHp * 0.5, start: t.hp, by: u.uid }; H.log(B, `🏯 DOMAIN EXPANSION! ${t.name} is trapped.`, 'resolve'); },
    },
    'That Time I Got Reincarnated as a Slime': {
      name: 'Skill Evolution · Gift · Beelzebub',
      desc: 'On Resolve: your Ultimate gains the power of your Basic and Special.\nOn summon: gain stamina.\nOn Focus: steal ATK and DEF from a foe.',
      resolve(B, u, H) { if (u.moves.ultimate) { const add = (u.moves.basic ? u.moves.basic.ap : 0) + (u.moves.special ? u.moves.special.ap : 0); u.moves.ultimate = { ...u.moves.ultimate, ap: u.moves.ultimate.ap + add }; H.log(B, `🫧 Skill Evolution! Ultimate +${add} AP`, 'resolve'); } },
      summon(B, u) { u.stamina = Math.min(160, u.stamina + 5 * u.tier); },
      focus(B, u, H) { const t = H.foesOf(B, u)[0]; if (!t) return; const v = 3 * u.tier * (u.focusCount + 1); t.atk = Math.max(25, t.atk - v); t.def = Math.max(25, t.def - v); u.atk += v; u.def += v; },
    },
    'Full Metal Alchemist': {
      name: 'Equivalent Exchange · Philosopher\'s Stone',
      desc: 'Each hit stores half its stamina cost.\nYour attacks gain power equal to half the store × your tier.\nOn Resolve: pay 5 HP per stored point, never dropping below 1 HP. After that, your hits heal you for part of their damage.',
      attackAp(B, u, H, ap) { return ap + (u.tr.ee || 0) * u.tier * 0.5; },
      afterHit(B, u, H, x) { u.tr.ee = (u.tr.ee || 0) + (x.cost || 0) * 0.5; if (u.resolved) { const h = H.heal(B, u, x.dealt * Math.min(0.5, u.focusCount * u.tier / 100)); if (h) H.log(B, `⚗️ ${u.name} transmutes ${H.fmt(h)} HP.`, 'heal'); } },
      resolve(B, u, H) { const cost = Math.round((u.tr.ee || 0) * 5); u.hp = Math.max(1, u.hp - cost); H.log(B, `⚗️ Philosopher's Stone: -${H.fmt(cost)} HP`, 'dot'); },
    },
    'Crown Rift Awakening': {
      name: 'Blood Awakening',
      desc: 'Critical hits deal 4× damage instead of 2.5×.',
      critMult: 4,
    },
  };

  // ---------------- Title passives (one effect per title ability, each own turn) ----------------
  const TITLE_FX = {
    ATK: (B, u, p) => { u.atk += Math.max(1, Math.round(u.atk * p / 500)); },
    DEF: (B, u, p) => { u.def += Math.max(1, Math.round(u.def * p / 500)); },
    HLT: (B, u, p, H) => { H.heal(B, u, u.maxHp * p / 400); },
    STAM: (B, u, p) => { u.stamina = Math.min(100, u.stamina + Math.round(p / 2)); },
    LIFE: (B, u, p, H) => { const t = H.foesOf(B, u)[0]; if (t) { const d = H.dealRaw(B, u, t, t.maxHp * p / 600, 'drain'); H.heal(B, u, d); } },
    DRAIN: (B, u, p, H) => { const t = H.foesOf(B, u)[0]; if (t) { const s = Math.min(t.stamina, Math.round(p / 3)); t.stamina -= s; u.stamina = Math.min(100, u.stamina + s); } },
    FLOG: (B, u, p, H) => { const t = H.foesOf(B, u)[0]; if (t) { const s = Math.round(t.atk * p / 600); t.atk = Math.max(25, t.atk - s); u.atk += s; } },
    WITHER: (B, u, p, H) => { const t = H.foesOf(B, u)[0]; if (t) { const s = Math.round(t.def * p / 600); t.def = Math.max(25, t.def - s); u.def += s; } },
    RAGE: (B, u, p) => { const s = Math.round(u.def * p / 800); u.def = Math.max(25, u.def - s); u.apBuff += s; },
    BRACE: (B, u, p) => { const s = Math.round(u.atk * p / 800); u.atk = Math.max(25, u.atk - s); u.apBuff += s; },
    BZRK: (B, u, p) => { const s = Math.round(u.hp * p / 1000); u.hp = Math.max(1, u.hp - s); u.atk += Math.round(s / 3); },
    CRYSTAL: (B, u, p) => { const s = Math.round(u.hp * p / 1000); u.hp = Math.max(1, u.hp - s); u.def += Math.round(s / 3); },
    GROWTH: (B, u, p) => { const g = Math.round(p / 5); u.atk += g; u.def += g; u.apBuff += g; },
    FEAR: (B, u, p, H) => { if ((u.tr.fearTicks = (u.tr.fearTicks || 0) + 1) > 6) return; const v = Math.round(Math.min(p, 60) / 4); for (const t of H.foesOf(B, u)) { t.atk = Math.max(25, t.atk - v); t.def = Math.max(25, t.def - v); } },
    CONFUSE: (B, u, p, H) => { const t = H.foesOf(B, u)[0]; if (t && H.chance(0.1)) { [t.atk, t.def] = [t.def, t.atk]; H.log(B, `😵 ${t.name} is confused by ${u.name}'s title!`); } },
    DESTRUCTION: (B, u, p, H) => { const t = H.foesOf(B, u)[0]; if (t) { const v = Math.round(p * u.level / 4); t.maxHp = Math.max(1, t.maxHp - v); t.hp = Math.min(t.hp, t.maxHp); } },
    CREATION: (B, u, p, H) => { const v = Math.round(p * u.level / 4); u.maxHp += v; H.heal(B, u, v); },
    BLAST: (B, u, p, H) => { const t = H.foesOf(B, u)[0]; if (t) H.dealRaw(B, u, t, Math.min(p * B.round, 40 * u.level + 100), 'blast'); },
    HASTE: (B, u, p) => { u.stamina = Math.min(100, u.stamina + Math.round(p / 3)); },
    SLOW: (B, u, p, H) => { for (const t of H.foesOf(B, u)) t.stamina = Math.max(0, t.stamina - Math.round(p / 4)); },
    BLINK: (B, u, p, H) => { const t = H.foesOf(B, u)[0]; if (t) t.stamina = Math.max(0, t.stamina - Math.round(p / 4)); },
    STANCE: (B, u, p) => { u.def += Math.max(1, Math.round(p / 10)); },
    SPEED: (B, u, p) => { if (!u.tr.speedT) { u.tr.speedT = 1; u.spd += p; } },
  };
  // Titles whose effect is a rule rather than a per-turn tick (handled at the matching hook)
  const TITLE_RULES = {
    'ELEMENTAL BUFF': 'Your moves of the title\'s element deal extra damage (power %, or +20%).',
    'ELEMENTAL DEBUFF': 'You take less damage from the title\'s element (power %, or 20%).',
    SHARPSHOOTER: 'Your attacks never miss.',
    'ENHANCED GUARD': 'While blocking you take 50% less damage.',
    IQ: 'Focus stat gains +50%.', 'HIGH IQ': 'Focus stat gains +50%.',
    SINGULARITY: 'Resolve heals 50% more.',
    PIERCE: 'Your attacks ignore Shields.',
    OBLITERATE: 'Your attacks ignore Parry.',
    'SPELL SHIELD': 'Start each battle with a Barrier.',
    'IMPENETRABLE SHIELD': 'Start each battle with a Shield worth 15% of your max HP.',
    STRATEGIST: 'Blocking also grants a Parry.',
    FORESIGHT: '10% chance to dodge any hit.',
    DIVINITY: 'Below 30% HP, heal 5% each turn.',
    BLITZ: 'You can Blitz at any stamina.',
    SYNTHESIS: 'Focus also heals 20% of the damage you took this battle.',
    GAMBLE: 'A gambler\'s title — no per-turn effect.', SOULCHAIN: 'Bound souls — no per-turn effect.',
  };
  function titleDesc(t) {
    if (!t) return '';
    return t.a.map(([ab, p, el]) => (TITLE_RULES[ab] ? `${ab}${el ? ` (${el})` : ''}: ${TITLE_RULES[ab]}` : `${ab} ${p}: each turn ${({ ATK: 'raise ATK', DEF: 'raise DEF', HLT: 'heal', STAM: 'gain ST', STANCE: 'raise DEF', LIFE: 'steal HP', DRAIN: 'steal ST', FLOG: 'steal ATK', WITHER: 'steal DEF', RAGE: 'trade DEF for AP', BRACE: 'trade ATK for AP', BZRK: 'trade HP for ATK', CRYSTAL: 'trade HP for DEF', GROWTH: 'grow ATK/DEF/AP', FEAR: 'weaken foes (first 6 turns)', CONFUSE: 'may confuse a foe', DESTRUCTION: 'erase foe max HP', CREATION: 'grow max HP', BLAST: 'blast a foe', HASTE: 'gain ST', SLOW: 'drain foe ST', BLINK: 'drain foe ST', SPEED: 'gain speed (once)' })[ab] || 'take effect'}`)).join(' · ');
  }
  function titleHas(u, ab) { return u.title && u.title.a.find(x => x[0] === ab); }

  // ---- The ten original traits (playtest). Numbers live in AVData.NEW_TRAITS; a fighter wears one through `testTrait`. ----
  const N = root.AVData.NEW_TRAITS, pct = n => `${Math.round(n * 100)}%`;
  const NEW_TRAITS = {
    'Crescendo': {
      name: 'Crescendo',
      desc: 'Each Focus adds more AP than the last. Resolve casts your Ultimate at once for free, and you keep your turn.',
      resolveKeepsTurn: true,
      focus(B, u, H) { const g = N.crescendo.ap * u.tier * u.focusCount; u.apBuff += g; H.log(B, `🎵 Crescendo builds: +${H.fmt(g)} AP.`, 'eff'); },
      resolve(B, u, H) { H.castBest(B, u, H.foesOf(B, u)[0]); },
    },
    'Counterguard': {
      name: 'Counterguard',
      desc: `Block strikes back with your Basic. Resolve raises ATK and DEF for every Block you have made.`,
      block(B, u, H) { u.tr.guards = (u.tr.guards || 0) + 1; const t = H.foesOf(B, u)[0]; if (t && u.moves.basic) H.strikeWith(B, u, t, u.moves.basic, u.moves.basic.ap); },
      resolve(B, u, H) {
        const g = Math.round((N.counterguard.base + N.counterguard.gain * (u.tr.guards || 0)) * u.tier);
        u.atk += g; u.def += g;
        H.log(B, `🛡️ ${u.name} turns ${u.tr.guards || 0} Blocks into +${H.fmt(g)} ATK and DEF.`, 'resolve');
      },
    },
    // A trigger never triggers another: a called summon brings one Basic, an attack brings one summon, and there it stops.
    'Bonded': {
      name: 'Bonded',
      desc: 'When you call your summon, your Basic follows it. Blitz calls your summon for free once it is unlocked. Resolve calls it now, and from then on it strikes after each of your attacks.',
      summon(B, u, H, x) { if (!u.tr.bond && x.t && x.t.side !== u.side && !x.t.dead && u.moves.basic) H.strikeWith(B, u, x.t, u.moves.basic, u.moves.basic.ap); },
      blitz(B, u, H) { if (u.summon && H.summonUnlocked(u)) H.summon(B, u, H.foesOf(B, u)[0], true); },
      resolve(B, u, H) { bondStrike(B, u, H, H.foesOf(B, u)[0]); },
      afterAttack(B, u, H, t) { bondStrike(B, u, H, t.dead ? H.foesOf(B, u)[0] : t); },
    },
    'Reservoir': {
      name: 'Reservoir',
      desc: 'Bank AP every turn, and double that when you Block. Blitz spends the bank on bigger ATK and DEF. Any AP still banked when you Resolve powers your attacks.',
      turnStart(B, u) { bankAp(u, 1); },
      block(B, u) { bankAp(u, N.reservoir.block); },
      blitz(B, u, H) { const g = u.tr.store || 0; if (!g) return; u.blitzBuff += g; u.tr.store = 0; H.log(B, `🌊 ${u.name} pours ${H.fmt(g)} banked AP into the Blitz.`, 'eff'); },
      resolve(B, u, H) { const g = u.tr.store || 0; u.apBuff += g; u.tr.store = 0; H.log(B, `🌊 The Reservoir breaks: +${H.fmt(g)} AP.`, 'resolve'); },
    },
    'Phases': {
      name: 'Phases',
      desc: `Phase 1: each time you switch attacks you deal ${pct(N.phases.combo)} more damage; repeating one or Focusing resets it. Phase 2 (Resolve): Basic becomes Special and Special becomes Ultimate, at the lower costs. Phase 3 (Phase 2, under ${pct(N.phases.lowHp)} HP): your original Basic follows every attack.`,
      focus(B, u) { u.tr.combo = 0; u.tr.comboSlot = null; },
      dmgOut(B, u, H, x) {
        if (u.resolved || !['basic', 'special', 'ultimate'].includes(x.slot)) return x.dmg;
        if (u.tr.comboTurn !== B.turn) { // once a turn, so Double Strikes and gun repeats count as one attack
          u.tr.comboTurn = B.turn;
          u.tr.combo = u.tr.comboSlot && u.tr.comboSlot !== x.slot ? (u.tr.combo || 0) + 1 : 0;
          u.tr.comboSlot = x.slot;
        }
        return x.dmg * (1 + N.phases.combo * (u.tr.combo || 0));
      },
      resolve(B, u, H) { u.tr.combo = 0; TRAITS.Souls.resolve(B, u, H); },
      endResolve(B, u, H) { TRAITS.Souls.endResolve(B, u, H); },
      afterAttack(B, u, H, t) {
        const basic = u.tr.phaseMoves?.basic;
        if (!u.resolved || !basic?.element || t.dead || u.hp >= u.maxHp * N.phases.lowHp) return;
        H.log(B, `⚔️ Phase 3: ${basic.name} follows.`, 'eff');
        H.strikeWith(B, u, t, basic, basic.ap);
      },
    },
    'Rival': {
      name: 'Rival',
      desc: `Whenever a foe Focuses, your ATK and DEF rise by ${N.rival.tierPct}% per tier. Resolve gives ${N.rival.hp} HP for every Focus made so far by everyone still standing.`,
      oppFocus(B, u) { const k = 1 + u.tier * N.rival.tierPct / 100; u.atk = Math.round(u.atk * k); u.def = Math.round(u.def * k); },
      resolve(B, u, H) {
        const g = N.rival.hp * [...H.foesOf(B, u), ...H.alliesOf(B, u)].reduce((sum, x) => sum + x.focusCount, 0);
        u.maxHp += g; H.heal(B, u, g); H.log(B, `🔥 Rivalry! +${H.fmt(g)} HP.`, 'resolve');
      },
    },
    'Zero Point': {
      name: 'Zero Point',
      desc: `Focus gives ${N.zeroPoint.focusST} ST. At 0 ST you dodge the first hit each Focus, or every hit if a Block took you to 0. Resolve empties your ST into a ${N.zeroPoint.copyHp} HP copy with all your moves at ${pct(N.zeroPoint.copyPower)} damage, and nothing can hit you until your next turn. The copy fades when its ST runs out.`,
      blitzKeepsFocus: true,
      turnStart(B, u) { u.tr.untouchable = 0; },
      focus(B, u) { u.stamina = N.zeroPoint.focusST; u.tr.zeroDodge = 0; },
      substitute(B, u, H) {
        if (u.tr.untouchable) return true;
        if (u.stamina !== 0) return false;
        if (u.lastTurnAction === 'block') return true;
        if (u.tr.zeroDodge) return false;
        u.tr.zeroDodge = 1; H.log(B, `⭕ ${u.name} is at Zero Point and slips the hit.`, 'eff');
        return true;
      },
      resolve(B, u, H) {
        const st = Math.max(0, u.stamina - root.AVData.RESOLVE_STAMINA); // what you had before Resolve added its own
        u.stamina = 0; u.tr.untouchable = 1;
        H.copy(B, u, { stamina: st, hp: N.zeroPoint.copyHp, power: N.zeroPoint.copyPower });
        H.log(B, `⭕ ${u.name} empties ${H.fmt(st)} ST into a copy.`, 'resolve');
      },
    },
    'Last Stand': {
      name: 'Last Stand',
      desc: `The first time you fall, you rise at ${pct(N.lastStand.hp)} HP and can Resolve again.`,
      death(B, u, H) {
        if (u.tr.stand) return false;
        u.tr.stand = 1; u.hp = Math.max(1, Math.round(u.maxHp * N.lastStand.hp)); u.resolved = false; u.focusCount = Math.max(1, u.focusCount);
        H.log(B, `🔥 LAST STAND! ${u.name} rises and can Resolve again.`, 'boss');
        return true;
      },
    },
    'Final Hour': {
      name: 'Final Hour',
      desc: `A clock starts at ${N.finalHour.clock}. Each of your turns takes ${N.finalHour.turn} off it, and each Block takes ${N.finalHour.block} more but costs ${pct(N.finalHour.blockHp)} of your current HP. At 0, every normal foe falls and bosses lose ${pct(N.finalHour.bossHp)} of their current HP. Once per battle.`,
      battleStart(B, u) { u.tr.clock = N.finalHour.clock; },
      turnStart(B, u, H) { tick(B, u, H, N.finalHour.turn); },
      block(B, u, H) { if (!(u.tr.clock > 0)) return; u.hp = Math.max(1, Math.round(u.hp * (1 - N.finalHour.blockHp))); tick(B, u, H, N.finalHour.block); },
    },
    'Link Chain': {
      name: 'Link Chain',
      desc: `Deal ${pct(N.linkChain.link)} more damage for each other living ally. Hitting with the same element as your side's last Link Chain hit adds ${pct(N.linkChain.same)}. Resolve turns your Links into AP.`,
      dmgOut(B, u, H, x) { return x.dmg * (1 + links(B, u, H) * N.linkChain.link) * (B.linkEl && B.linkEl[u.side] === x.el ? 1 + N.linkChain.same : 1); },
      afterHit(B, u, H, x) { (B.linkEl = B.linkEl || {})[u.side] = x.el; },
      resolve(B, u, H) { const g = Math.round(links(B, u, H) * N.linkChain.ap * u.tier * lvlScale(u)); u.apBuff += g; H.log(B, `🔗 Links become +${H.fmt(g)} AP.`, 'resolve'); },
    },
  };
  const links = (B, u, H) => H.alliesOf(B, u).filter(a => a !== u).length;
  function bondStrike(B, u, H, t) { if (!t) return; u.tr.bond = 1; H.summon(B, u, t, true); u.tr.bond = 0; }
  function bankAp(u, times) {
    const R = N.reservoir, v = (u.tr.store || 0) + Math.round(times * R.bank * u.tier * lvlScale(u));
    u.tr.store = R.cap ? Math.min(v, Math.round(R.cap * u.tier * lvlScale(u))) : v;
  }
  function tick(B, u, H, n) {
    if (!(u.tr.clock > 0)) return;
    u.tr.clock = Math.max(0, u.tr.clock - n);
    if (u.tr.clock > 0) return;
    H.log(B, `🕛 FINAL HOUR! ${u.name}'s clock strikes.`, 'boss');
    for (const f of H.foesOf(B, u)) { if (f.isBoss) H.dealRaw(B, u, f, f.hp * N.finalHour.bossHp, 'crit'); else H.kill(B, f); }
  }
  /** A universe trait or a playtest trait by its key (a unit's `universe`). */
  const get = key => (Object.hasOwn(TRAITS, key) ? TRAITS[key] : Object.hasOwn(NEW_TRAITS, key) ? NEW_TRAITS[key] : null);

  /** Run a hook for a unit's universe trait (and title for turnStart). */
  function run(B, hook, u, x, H) {
    let out = x;
    const T = get(u.universe);
    if (T && typeof T[hook] === 'function') {
      const before = B.log.length;
      const r = T[hook](B, u, H, out);
      if (B.log.length > before) H.trait(B, u, hook === 'substitute' ? 'Substitution' : T.name);
      if (hook === 'dmgIn' || hook === 'dmgOut' || hook === 'attackAp') out = r; else if (r !== undefined) out = r;
    }
    if (hook === 'turnStart' && u.title) {
      for (const [ab, p] of u.title.a) if (TITLE_FX[ab]) TITLE_FX[ab](B, u, p || 10, H);
      if (titleHas(u, 'DIVINITY') && u.hp < u.maxHp * 0.3) H.heal(B, u, u.maxHp * 0.05);
    }
    return out;
  }

  root.AVTraits = { TRAITS, NEW_TRAITS, get, TITLE_FX, TITLE_RULES, titleDesc, titleHas, run };
})(typeof window !== 'undefined' ? window : globalThis);
