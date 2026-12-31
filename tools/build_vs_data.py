#!/usr/bin/env python3
"""Convert the ANIME VS+ database exports (PCGPROD_*.json) into js/vs_data.js.

Usage:  python3 tools/build_vs_data.py <folder with PCGPROD_*.json>

Inputs (any filename containing these names): PCGPROD_CARDS, PCGPROD_ARM, PCGPROD_TITLES,
PCGPROD_PET, PCGPROD_UNIVERSE, PCGPROD_BOSS, PCGPROD_ABYSS.
Output: js/vs_data.js -> window.AVVS = { cards, arms, titles, pets, universes, bosses, abyss, medians }
Image URLs and database ids are dropped; only gameplay data is kept.
"""
import glob, json, os, statistics, sys
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

ELEMENTS = {'PHYSICAL', 'FIRE', 'ICE', 'WATER', 'EARTH', 'ELECTRIC', 'WIND', 'PSYCHIC', 'DEATH', 'LIFE', 'LIGHT', 'DARK',
            'POISON', 'ROT', 'RANGED', 'GUN', 'NATURE', 'SLEEP', 'BLEED', 'SWORD', 'GRAVITY', 'TIME', 'ENERGY', 'RECKLESS', 'DRACONIC'}
ELEM_MAP = {'SPIRIT': 'ENERGY', 'SPIRIT ENERGY': 'ENERGY', 'RECOIL': 'RECKLESS', 'FEAR': 'DARK', 'SOUND': 'WIND',
            '': 'PHYSICAL', 'N/A': 'PHYSICAL', 'BASIC': 'PHYSICAL', 'SPECIAL': 'PHYSICAL', 'ULTIMATE': 'PHYSICAL'}
ENH = {'ATK', 'DEF', 'STAM', 'HLT', 'LIFE', 'DRAIN', 'FLOG', 'WITHER', 'RAGE', 'BRACE', 'BZRK', 'CRYSTAL', 'GROWTH', 'STANCE',
       'CONFUSE', 'FEAR', 'WAVE', 'BLAST', 'CREATION', 'DESTRUCTION', 'SOULCHAIN', 'GAMBLE'}
ENH_MAP = {'HASTE': 'STAM', 'SLOW': 'DRAIN', 'BLINK': 'DRAIN', 'HEAL': 'HLT', 'LUCK': 'GAMBLE', 'REVEAL': 'ATK', 'TYPE': 'ATK'}
UNI_MAP = {'Kanto Region': 'Pokemon', 'Johto Region': 'Pokemon', 'Hoenn Region': 'Pokemon', 'Sinnoh Region': 'Pokemon', '': 'Unbound', None: 'Unbound'}
TACTIC_MAP = {'ENRAGED': 'ENRAGE', 'REGNERATION': 'REGENERATION', 'PETRIFRIED_FEAR': 'PETRIFIED_FEAR'}
# Typos in the exports: card name -> corrected SPD (every other card is 100 or less).
SPD_FIX = {'Mitsuri Kanroji': 77}
CLASSES = {'FIGHTER', 'MAGE', 'RANGER', 'TANK', 'HEALER', 'ASSASSIN', 'SWORDSMAN', 'MONSTROSITY', 'SUMMONER', 'TACTICIAN'}


def el(e):
    e = (e or '').strip().upper()
    e = ELEM_MAP.get(e, e)
    return e if e in ELEMENTS else None


def uni(u):
    u = UNI_MAP.get(u, u)
    return (u or 'Unbound').strip()


def load(folder, name):
    files = [f for f in glob.glob(os.path.join(folder, '*.json')) if name in os.path.basename(f)]
    if not files:
        sys.exit(f'missing {name} json in {folder}')
    with open(files[0], encoding='utf-8') as f:
        return json.load(f)


def move_of(m):
    """Card moveset entries look like {"Move Name": 143, "STAM": 10, "ELEMENT": "PHYSICAL"}."""
    name, ap = None, None
    for k, v in m.items():
        if k not in ('STAM', 'ELEMENT', 'TYPE') and isinstance(v, (int, float)):
            name, ap = k.strip(), v
    return name, ap


def main():
    folder = sys.argv[1]
    cards_raw = load(folder, 'PCGPROD_CARDS')
    arms_raw = load(folder, 'PCGPROD_ARM')
    titles_raw = load(folder, 'PCGPROD_TITLES')
    pets_raw = load(folder, 'PCGPROD_PET')
    unis_raw = load(folder, 'PCGPROD_UNIVERSE')
    boss_raw = load(folder, 'PCGPROD_BOSS')
    abyss_raw = load(folder, 'PCGPROD_ABYSS')

    # ---- cards ----
    cards = []
    ap_by = [defaultdict(list) for _ in range(3)]
    for c in cards_raw:
        mv = c.get('MOVESET') or []
        if len(mv) < 4 or not c.get('NAME') or c.get('TIER') is None:
            continue
        moves = []
        for i in range(3):
            n, ap = move_of(mv[i])
            e = el(mv[i].get('ELEMENT'))
            if n is None or e is None:
                break
            moves.append([n, ap, e])
            ap_by[i][int(c['TIER'])].append(ap)
        if len(moves) < 3:
            continue
        en, eap = move_of(mv[3])
        et = (mv[3].get('TYPE') or 'ATK').upper()
        et = ENH_MAP.get(et, et)
        if et not in ENH:
            et = 'ATK'
        aff = lambda k: sorted({x for x in (el(v) for v in (c.get(k) or [])) if x})
        cards.append({
            'n': c['NAME'].strip(), 'u': uni(c.get('UNIVERSE')), 't': int(c['TIER']),
            'c': c.get('CLASS') if c.get('CLASS') in CLASSES else 'FIGHTER',
            'hp': c.get('HLT') or 1800, 'atk': c.get('ATK') or c.get('BASEATK') or 200, 'def': c.get('DEF') or c.get('BASEDEF') or 200,
            'spd': SPD_FIX.get(c['NAME'].strip()) or c.get('SPD') or 50, 'm': moves, 'e': [en or 'Enhance', et],
            'w': aff('WEAKNESS'), 'r': aff('RESISTANT'), 'rp': aff('REPEL'), 'im': aff('IMMUNE'), 'ab': aff('ABSORB'),
            'd': c.get('DROP_STYLE') or 'TALES', 'av': bool(c.get('AVAILABLE')),
        })
    medians = {'ap': [{t: statistics.median(v) for t, v in sorted(ap_by[i].items())} for i in range(3)]}
    for k in ('hp', 'atk', 'def'):
        by = defaultdict(list)
        for c in cards:
            by[c['t']].append(c[k])
        medians[k] = {t: statistics.median(v) for t, v in sorted(by.items())}

    # ---- arms: BASIC/SPECIAL/ULTIMATE are moves, the rest are equippable gear ----
    arms, seen = [], set()
    for a in arms_raw:
        ab = a.get('ABILITIES') or [{}]
        kind, val = next(iter(ab[0].items()), (None, None))
        if kind not in ('BASIC', 'SPECIAL', 'ULTIMATE', 'SHIELD', 'BARRIER', 'PARRY', 'SIPHON', 'ULTIMAX', 'MANA') or not isinstance(val, (int, float)):
            continue
        name = a['ARM'].strip()
        if name.lower() in seen:
            continue
        seen.add(name.lower())
        arms.append({'n': name, 'u': uni(a.get('UNIVERSE')), 'k': kind, 'v': val, 'e': el(a.get('ELEMENT')) or 'PHYSICAL',
                     'd': a.get('DROP_STYLE') or 'TALES', 'av': bool(a.get('AVAILABLE'))})
    for kind in ('BASIC', 'SPECIAL', 'ULTIMATE', 'SHIELD', 'BARRIER', 'PARRY', 'SIPHON', 'ULTIMAX', 'MANA'):
        medians.setdefault('arm', {})[kind] = statistics.median([x['v'] for x in arms if x['k'] == kind])

    # ---- titles ----
    titles = []
    for t in titles_raw:
        abil = [[x.get('ABILITY'), x.get('POWER') or 0, el(x.get('ELEMENT')) or '', x.get('DURATION') or 0] for x in (t.get('ABILITIES') or []) if x.get('ABILITY')]
        if not abil:
            continue
        um = t.get('UNLOCK_METHOD') or {}
        titles.append({'n': t['TITLE'].strip(), 'u': uni(t.get('UNIVERSE')), 'a': abil, 'un': [str(um.get('METHOD', '')).strip(), um.get('VALUE', 0)], 'av': bool(t.get('AVAILABLE'))})

    # ---- pets (summons) ----
    pets = []
    for p in pets_raw:
        ab = (p.get('ABILITIES') or [{}])[0]
        n, pw = move_of(ab)
        typ = (ab.get('TYPE') or 'PHYSICAL').upper()
        typ = typ if typ in ('SHIELD', 'BARRIER', 'PARRY') else (el(typ) or ('PHYSICAL' if typ not in ENH else typ))
        if n is None:
            continue
        pets.append({'n': p['PET'].strip(), 'u': uni(p.get('UNIVERSE')), 'an': n, 'p': pw, 'ty': typ, 'd': p.get('DROP_STYLE') or 'TALES', 'av': bool(p.get('AVAILABLE'))})
    medians['pet'] = statistics.median([p['p'] for p in pets])

    # ---- universes ----
    universes = []
    for u in unis_raw:
        universes.append({'n': u['TITLE'], 'tier': u.get('TIER') or 0, 'boss': u.get('UNIVERSE_BOSS') or '', 'tales': u.get('CROWN_TALES') or [],
                          'utitle': u.get('UTITLE') or '', 'uarm': u.get('UARM') or '', 'upet': u.get('UPET') or '',
                          'dtitle': u.get('DTITLE') or '', 'darm': u.get('DARM') or '', 'dpet': u.get('DPET') or ''})

    # ---- bosses ----
    bosses = []
    for b in boss_raw:
        if b['NAME'] == 'DEFAULT BOSS':
            continue
        bosses.append({'n': b['NAME'], 'u': uni(b.get('UNIVERSE')), 'card': b.get('CARD'), 'title': b.get('TITLE'), 'arm': b.get('ARM'), 'pet': b.get('PET'),
                       'tac': sorted({TACTIC_MAP.get(x, x) for x in (b.get('TACTICS') or [])}), 'desc': (b.get('DESCRIPTION') or [])[:3]})

    # ---- abyss floors ----
    abyss = sorted(({'f': a['FLOOR'], 'en': a.get('ENEMIES') or [], 'title': a.get('TITLE'), 'arm': a.get('ARM'), 'pet': a.get('PET'),
                     'buff': int(str(a.get('SPECIAL_BUFF') or 0) or 0)} for a in abyss_raw), key=lambda x: x['f'])

    out = {'cards': cards, 'arms': arms, 'titles': titles, 'pets': pets, 'universes': universes, 'bosses': bosses, 'abyss': abyss, 'medians': medians}
    path = os.path.join(ROOT, 'js', 'vs_data.js')
    with open(path, 'w', encoding='utf-8') as f:
        f.write('/* Generated by tools/build_vs_data.py from the ANIME VS+ database exports. Do not edit by hand. */\n')
        f.write('(typeof window !== "undefined" ? window : globalThis).AVVS = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print(f'{len(cards)} cards, {len(arms)} arms, {len(titles)} titles, {len(pets)} pets, {len(universes)} universes, {len(bosses)} bosses, {len(abyss)} abyss floors -> {path} ({os.path.getsize(path)//1024} KB)')


if __name__ == '__main__':
    main()
