#!/usr/bin/env python3
"""Turn the ANIME VS+ scenario export into js/scenario_data.js (universe Mission Boards).

Usage:  python3 tools/build_scenario_missions.py [data/scenarios/PCGPROD_SCENARIO_HOUSE_HALL.json]

Reads the SCENARIO section (789 scenarios, 25 of them raids) and js/vs_data.js (for card names and gear).
Output: js/scenario_data.js -> window.AVScenarioData = { universes: { <portal universe>: [mission, ...] }, skipped }
Each mission keeps only gameplay data: id (last 8 characters of the source MONGO_ID), title, source level,
enemy card names (matched to AVVS cards), tactics (mapped to AVData.MECHANICS keys), raid/destiny flags,
prerequisites (MUST_COMPLETE titles -> ids), the source region for folded Pokemon regions, and drops that
match AVVS gear. Image URLs are dropped. HOUSE and HALL rows are not used yet. Never edit the output by hand.
"""
import json, os, re, sys
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'data', 'scenarios', 'PCGPROD_SCENARIO_HOUSE_HALL.json')
OUT = os.path.join(ROOT, 'js', 'scenario_data.js')

# Export universe -> game portal universe. Pokemon regions fold into Pokemon; hidden Crown Rift universes are skipped.
UNI_MAP = {'Kanto Region': 'Pokemon', 'Johto Region': 'Pokemon', 'Hoenn Region': 'Pokemon', 'Sinnoh Region': 'Pokemon'}
SKIP_UNIVERSES = {'Crown Rift Slayers', 'Crown Rift Madness', 'Crown Rift Awakening'}
TACTIC_MAP = {'DEATH BLOW': 'DEATH_BLOW', 'BLOODLUST': 'BLOODLUST', 'INTIMIDATION': 'INTIMIDATION',
              'OVERWHELMING POWER': 'OVERWHELMING_POWER', 'DAMAGE CHECK': 'DAMAGE_CHECK', 'STAGGER': 'STAGGER',
              'ENRAGE': 'ENRAGE', 'ENRAGED': 'ENRAGE', 'PETRIFIED FEAR': 'PETRIFIED_FEAR', 'ALMIGHTY WILL': 'ALMIGHTY_WILL',
              'REGENERATION': 'REGENERATION'}
# Tactics with no battle rule in the game yet; listed in `skipped.tactics` so they can be added later.
NO_RULE = {'DEVASTATING BLOW', 'PROVOKED'}


def load_vs():
    text = open(os.path.join(ROOT, 'js', 'vs_data.js'), encoding='utf-8').read()
    start = text.index('{', text.index('AVVS'))
    end = text.rindex('}') + 1
    return json.loads(text[start:end])


def clean(s):
    return re.sub(r'\s+', ' ', (s or '').replace('\u2019', "'")).strip()


def main():
    data = json.load(open(SRC, encoding='utf-8'))
    vs = load_vs()
    cards = vs['cards']
    by_uni = defaultdict(list)
    for c in cards:
        by_uni[c['u']].append(c)
    gear = {}
    for kind in ('arms', 'titles', 'pets'):
        for g in vs[kind]:
            gear.setdefault(g['n'].lower(), (kind, g['n']))

    def find_card(name, universe):
        low = clean(name).lower()
        if not low:
            return None
        for pool in (by_uni.get(universe, []), cards):
            for test in (lambda n: n == low, lambda n: n.startswith(low + ' '), lambda n: n.endswith(' ' + low),
                         lambda n: low in n):
                hit = next((c for c in pool if test(c['n'].lower())), None)
                if hit:
                    return hit
        return None

    portal = {u['n'] for u in vs['universes']}
    out = defaultdict(list)
    skipped = {'universes': defaultdict(int), 'enemies': [], 'tactics': defaultdict(int), 'empty': []}
    ids = set()
    rows = sorted(data['SCENARIO'], key=lambda r: (int(r.get('ENEMY_LEVEL') or 0), clean(r.get('TITLE'))))
    titles = defaultdict(dict)
    for r in rows:
        src_u = clean(r.get('UNIVERSE'))
        u = UNI_MAP.get(src_u, src_u)
        if src_u in SKIP_UNIVERSES or u not in portal or not r.get('AVAILABLE', True):
            skipped['universes'][src_u] += 1
            continue
        mid = 's' + str(r['MONGO_ID'])[-8:]
        assert mid not in ids, mid
        ids.add(mid)
        enemies = []
        for n in r.get('ENEMIES') or []:
            c = find_card(n, u)
            if not c:
                skipped['enemies'].append(f'{src_u}: {clean(n)}')
            elif c['n'] not in enemies:
                enemies.append(c['n'])
        title = clean(r.get('TITLE'))
        if not enemies:
            skipped['empty'].append(f'{src_u}: {title}')
            continue
        tactics = []
        for t in r.get('TACTICS') or []:
            t = clean(t).upper()
            if t in TACTIC_MAP:
                if TACTIC_MAP[t] not in tactics:
                    tactics.append(TACTIC_MAP[t])
            else:
                skipped['tactics'][t] += 1
        drops = []
        for n in (r.get('NORMAL_DROPS') or []) + (r.get('HARD_DROPS') or []) + (r.get('EASY_DROPS') or []):
            g = gear.get(clean(n).lower())
            if g and list(g) not in drops:
                drops.append(list(g))
        m = {'id': mid, 'title': title, 'lvl': int(r.get('ENEMY_LEVEL') or 0), 'enemies': enemies}
        if tactics:
            m['tactics'] = tactics
        if r.get('IS_RAID'):
            m['raid'] = True
        if r.get('IS_DESTINY'):
            m['destiny'] = True
        if drops:
            m['drops'] = drops[:3]
        if src_u != u:
            m['region'] = src_u
        req = [clean(x) for x in (r.get('MUST_COMPLETE') or []) if isinstance(x, str) and clean(x) and clean(x) != '[False]']
        if req:
            m['_req'] = req
        titles[u][title.lower()] = mid
        out[u].append(m)
    for u, ms in out.items():
        for m in ms:
            req = m.pop('_req', None)
            if req:
                found = [titles[u][t.lower()] for t in req if t.lower() in titles[u] and titles[u][t.lower()] != m['id']]
                if found:
                    m['requires'] = found
    result = {
        'source': os.path.basename(SRC),
        'universes': {u: out[u] for u in sorted(out)},
        'skipped': {'universes': dict(skipped['universes']), 'tactics': dict(skipped['tactics']),
                    'enemies': sorted(set(skipped['enemies'])), 'empty': skipped['empty']},
    }
    body = json.dumps(result, ensure_ascii=False, separators=(',', ':'))
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write('/* Generated by tools/build_scenario_missions.py from the ANIME VS+ scenario export. Do not edit by hand. */\n')
        f.write('(typeof window !== "undefined" ? window : globalThis).AVScenarioData = ' + body + ';\n')
    total = sum(len(v) for v in out.values())
    raids = sum(1 for v in out.values() for m in v if m.get('raid'))
    print(f'{total} missions ({raids} raids) in {len(out)} universes -> {os.path.relpath(OUT, ROOT)} ({len(body)//1024} KB)')
    print('skipped universes:', dict(skipped['universes']))
    print('unused tactics:', dict(skipped['tactics']))
    print('unmatched enemies:', len(set(skipped['enemies'])), '; scenarios with no enemies:', len(skipped['empty']))


if __name__ == '__main__':
    main()
