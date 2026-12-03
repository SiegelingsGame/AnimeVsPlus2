#!/usr/bin/env python3
"""Bring Siegelings TCG creatures into ANIME VS+ as the playable "Siegelings" universe.

Usage:  python3 tools/build_siegelings.py <path to a SiegelingTCG checkout>

Reads   cards/siegling-overrides.json, cards/moves-pool.json and static/img/sprites/<id>/<id>-<pose>.webp
Writes  assets/siegelings/<id>.png   one filtered sheet per Siegeling (rows = states, columns = frames)
        js/siegeling_data.js         plain data: cards (AVVS card shape), sprite sheet metadata, tuning source notes

The sprite filter (the "paper cut-out -> arcade" look) runs here, at build time, so the web build and the Godot
port import the very same sheets: crop to a shared box, scale to fit a 48 px cell, drop the baked drop shadow,
quantize to a small palette, binarize alpha and add a 1 px ink outline.
Only Sieglings that ship pose strips (idle/walk/attack/hurt/cheer) are built; the rest join as art arrives.
Requires Pillow.
"""
import json
import math
import statistics
import sys
from functools import reduce
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT_SHEETS = ROOT / 'assets' / 'siegelings'
OUT_DATA = ROOT / 'js' / 'siegeling_data.js'

CELL = 48            # one frame is CELL x CELL
FIT_H, FIT_W = 42, 40
FEET = 45            # row of the feet inside the cell
INK = (28, 22, 34, 255)
COLORS = 28
STATES = {           # state -> (source pose, max frames, ms per frame)
    'idle': ('idle', 6, 160), 'walk': ('walk', 6, 110), 'attack': ('attack', 6, 90),
    'hurt': ('hurt', 3, 130), 'pose': ('cheer', 5, 140),
}

# TCG element -> ANIME VS+ element (Metal is a sword in this world).
ELEMENT_MAP = {'FIRE': 'FIRE', 'WATER': 'WATER', 'ICE': 'ICE', 'EARTH': 'EARTH', 'WIND': 'WIND', 'ELECTRIC': 'ELECTRIC',
               'PSYCHIC': 'PSYCHIC', 'SHADOW': 'DARK', 'UNDEAD': 'DEATH', 'METAL': 'SWORD'}
CLASS_BY_ELEMENT = {'FIRE': 'MAGE', 'WATER': 'MAGE', 'ICE': 'MAGE', 'ELECTRIC': 'MAGE', 'PSYCHIC': 'MAGE', 'EARTH': 'TANK',
                    'WIND': 'RANGER', 'DARK': 'ASSASSIN', 'DEATH': 'MONSTROSITY', 'SWORD': 'SWORDSMAN'}
ENHANCER_BY_ELEMENT = {'FIRE': ['Kindled Notch', 'RAGE'], 'WATER': ['Tidal Notch', 'GROWTH'], 'ICE': ['Frozen Notch', 'CRYSTAL'],
                       'EARTH': ['Rooted Notch', 'BRACE'], 'WIND': ['Gale Notch', 'STAM'], 'ELECTRIC': ['Live Notch', 'WAVE'],
                       'PSYCHIC': ['Mind Notch', 'CONFUSE'], 'DARK': ['Umbral Notch', 'FEAR'], 'DEATH': ['Grave Notch', 'WITHER'],
                       'SWORD': ['Forged Notch', 'STANCE']}
TIER = {'COMMON': 1, 'UNCOMMON': 2, 'RARE': 3, 'EPIC': 4, 'LEGENDARY': 5}
# Sieglings whose TCG folder holds pose strips. (Glacia, Pyla, Ser Airek and Squire Bob are knights/NPCs with 8-direction overworld sheets and no Siegeling card.)
SPRITE_IDS = ['draco', 'dracoil', 'raydile', 'solgator', 'cacty', 'jackedty', 'cactyjackedty', 'generoot', 'floraknight',
              'breezee', 'hurricrane', 'gagglestand', 'chilldoe', 'frostag', 'fawny', 'sundile', 'squirebud']
# card id -> sprite folder when they differ
FOLDER = {'jackedty': 'jackedty', 'cactyjackedty': 'cactyjackedty'}


def gcd_all(values):
    return reduce(math.gcd, values)


def split_strip(path):
    """Frames of one pose strip; frame width is the gcd of every strip of the creature (set by caller)."""
    return Image.open(path).convert('RGBA')


def clean(frame):
    """Drop the baked drop shadow (soft, mostly transparent) and stray fringe."""
    px = frame.load()
    for y in range(frame.height):
        for x in range(frame.width):
            r, g, b, a = px[x, y]
            if a < 170:
                px[x, y] = (0, 0, 0, 0)
    return frame


def outline(img):
    px, w, h = img.load(), img.width, img.height
    solid = lambda x, y: 0 <= x < w and 0 <= y < h and px[x, y][3] > 0
    add = [(x, y) for y in range(h) for x in range(w) if not solid(x, y) and (solid(x - 1, y) or solid(x + 1, y) or solid(x, y - 1) or solid(x, y + 1))]
    for x, y in add:
        px[x, y] = INK
    return img


def build_sheet(folder, sid):
    """Return (sheet image, {state: frame count}) or None when the creature has no pose strips."""
    strips = {}
    for state, (pose, _, _) in STATES.items():
        p = folder / f'{folder.name}-{pose}.webp'
        if not p.exists():
            return None
        strips[state] = split_strip(p)
    fw = gcd_all([s.width for s in strips.values()])
    fh = next(iter(strips.values())).height
    frames = {}
    for state, strip in strips.items():
        n = strip.width // fw
        all_frames = [clean(strip.crop((i * fw, 0, i * fw + fw, fh))) for i in range(n)]
        keep = STATES[state][1]
        idx = list(range(n)) if n <= keep else [round(i * (n - 1) / (keep - 1)) for i in range(keep)]
        frames[state] = [all_frames[i] for i in idx]
    # one crop box and one scale for every frame so motion keeps its proportions. The scale follows the body (idle,
    # walk, hurt); wide attack effects may overflow the cell instead of shrinking the creature.
    box = lambda fs: [f.getbbox() for f in fs if f.getbbox()]
    allb = [b for fs in frames.values() for b in box(fs)]
    body = [b for st in ('idle', 'walk', 'hurt') for b in box(frames[st])]
    bx0, bx1 = min(b[0] for b in body), max(b[2] for b in body)
    y0, y1 = min(b[1] for b in allb), max(b[3] for b in allb)
    by0 = min(b[1] for b in body)
    fit_all = min(FIT_H / (y1 - y0), FIT_W / (max(b[2] for b in allb) - min(b[0] for b in allb)))
    scale = min(FIT_H / (max(b[3] for b in body) - by0), FIT_W / (bx1 - bx0), 1.5 * fit_all)
    cx = (bx0 + bx1) / 2
    half = max(cx - min(b[0] for b in allb), max(b[2] for b in allb) - cx)
    x0, x1 = round(cx - half), round(cx + half)
    y0 = min(y0, by0)
    nw, nh = max(1, round((x1 - x0) * scale)), max(1, round((y1 - y0) * scale))
    # a shared palette keeps the creature's colours steady between frames
    sample = Image.new('RGB', (nw * 4, nh * 4))
    k = 0
    for fs in frames.values():
        for f in fs[:2]:
            small = f.crop((x0, y0, x1, y1)).resize((nw, nh), Image.Resampling.LANCZOS).convert('RGB')
            sample.paste(small, ((k % 4) * nw, (k // 4) * nh)); k += 1
    palette = sample.quantize(colors=COLORS, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    cols = max(len(fs) for fs in frames.values())
    sheet = Image.new('RGBA', (CELL * cols, CELL * len(STATES)), (0, 0, 0, 0))
    counts = {}
    for row, (state, fs) in enumerate(frames.items()):
        counts[state] = len(fs)
        for col, f in enumerate(fs):
            small = f.crop((x0, y0, x1, y1)).resize((nw, nh), Image.Resampling.LANCZOS)
            alpha = small.getchannel('A').point(lambda v: 255 if v >= 128 else 0)
            q = small.convert('RGB').quantize(palette=palette, dither=Image.Dither.NONE).convert('RGBA')
            q.putalpha(alpha)
            cell = Image.new('RGBA', (CELL, CELL), (0, 0, 0, 0))
            cell.alpha_composite(q, ((CELL - nw) // 2, FEET - nh + 1))
            sheet.alpha_composite(outline(cell), (col * CELL, row * CELL))
    return sheet, counts


def move_ap(med, slot, tier, value, slot_values):
    base = med['ap'][slot][str(tier)]
    if not value or not slot_values:
        return base
    ratio = value / statistics.median(slot_values)
    return round(base * min(1.2, max(0.85, ratio)))


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    tcg = Path(sys.argv[1])
    res = tcg / 'src/main/resources'
    cards = {c['id']: c for c in json.load(open(res / 'cards/siegling-overrides.json'))['cards']}
    pool = json.load(open(res / 'cards/moves-pool.json'))['moves']
    vs = json.loads(OUT_DATA.parent.joinpath('vs_data.js').read_text().split('AVVS = ', 1)[1].rstrip().rstrip(';'))
    med = vs['medians']
    OUT_SHEETS.mkdir(parents=True, exist_ok=True)

    built, sprites = [], {}
    hp_all = [c['health'] for c in cards.values()]
    hp_lo, hp_hi = min(hp_all), max(hp_all)
    # reference ability strength per slot, so a strong Siegeling move gets more AP than a weak one
    ranked = []
    for c in cards.values():
        dmg = sorted(a['effectValue'] for a in c.get('abilities') or [] if a['effectType'] == 'damage')
        ranked.append(dmg)
    slot_vals = [[d[min(i, len(d) - 1)] for d in ranked if d] for i in range(3)]

    for sid in SPRITE_IDS:
        c = cards.get(sid)
        folder = res / 'static/img/sprites' / FOLDER.get(sid, sid)
        if not c or not folder.exists():
            print('skip', sid, '(no card or folder)')
            continue
        result = build_sheet(folder, sid)
        if not result:
            print('skip', sid, '(no pose strips)')
            continue
        sheet, counts = result
        sheet.save(OUT_SHEETS / f'{sid}.png', optimize=True)
        el = ELEMENT_MAP[c['element']]
        tier = TIER[c['rarity']]
        abil = c.get('abilities') or []
        moves = []
        for a in sorted(abil, key=lambda a: (a['effectType'] != 'damage', a['effectValue'])):
            e = ELEMENT_MAP.get(a.get('requiredElement') or c['element'], el)
            if a['effectType'] == 'heal':
                e = 'LIFE'
            elif a['effectType'] == 'freeze':
                e = 'ICE'
            moves.append([a['name'], a['effectValue'], e, a['effectType']])
        # fill to three moves from the TCG move pool, weakest first
        have = {m[0] for m in moves}
        fill = sorted((m for m in pool if m['element'] == c['element'] and m['effectType'] == 'damage' and not m['isPassive'] and m['name'] not in have),
                      key=lambda m: m['effectValue'])
        while len(moves) < 3 and fill:
            m = fill[min(len(fill) - 1, len(moves) * len(fill) // 3 + (1 if len(moves) else 0))]
            fill.remove(m)
            moves.append([m['name'], m['effectValue'], ELEMENT_MAP[m['element']], 'damage'])
        moves = moves[:3]
        # a utility-only first move still needs a Basic strike
        out_moves = []
        for slot, (name, val, e, kind) in enumerate(moves):
            out_moves.append([name, move_ap(med, slot, tier, val if kind == 'damage' else 0, slot_vals[slot]), e])
        heals = any(a['effectType'] == 'heal' for a in abil)
        cls = 'HEALER' if heals else CLASS_BY_ELEMENT[el]
        enh = [f"{c['name']} Link", 'HLT'] if heals else ENHANCER_BY_ELEMENT[el]
        hp = round(med['hp'][str(tier)] * (0.9 + 0.2 * (c['health'] - hp_lo) / (hp_hi - hp_lo)))
        built.append({
            'n': c['name'], 'u': 'Siegelings', 't': tier, 'c': cls, 'hp': hp, 'atk': med['atk'][str(tier)], 'def': med['def'][str(tier)],
            'spd': 15 + 5 * c['speed'], 'm': out_moves, 'e': enh, 'w': [], 'r': [], 'rp': [], 'im': [], 'ab': [],
            'd': 'TALES', 'av': True, 'id': sid, 'rarity': c['rarity'], 'tcgElement': c['element'],
            'from': c.get('evolvesFromName'),
        })
        sprites[sid] = {'name': c['name'], 'cell': CELL, 'feet': FEET, 'sheet': f'assets/siegelings/{sid}.png',
                        'states': {s: {'row': r, 'frames': counts[s], 'ms': STATES[s][2]} for r, s in enumerate(STATES)}}
        print(f"{c['name']:14} {c['element']:9}->{el:8} {cls:11} tier {tier}  " + ' / '.join(m[0] for m in out_moves))

    header = '/* Generated by tools/build_siegelings.py from the Siegelings TCG card data. Do not edit by hand.\n' \
             ' * Plain data: cards use the AVVS card shape; sprites describe the filtered sheets in assets/siegelings/. */\n'
    body = {'universe': 'Siegelings', 'elementMap': ELEMENT_MAP, 'cards': built, 'sprites': sprites}
    OUT_DATA.write_text(header + '(typeof window !== "undefined" ? window : globalThis).AVSiegelingData = ' + json.dumps(body, separators=(',', ':'), ensure_ascii=False) + ';\n')
    print(f'wrote {len(built)} Sieglings')


if __name__ == '__main__':
    main()
