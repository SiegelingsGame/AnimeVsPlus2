#!/usr/bin/env python3
"""Bring Siegelings TCG creatures into ANIME VS+ as the playable "Siegelings" universe.

Usage:  python3 tools/build_siegelings.py <path to a SiegelingTCG checkout>

Reads   cards/siegling-overrides.json, cards/moves-pool.json, cards/content-packs/*.json, the card catalogue in
        static/js/home-redesign-data.js, the sheet registry static/js/siege-sprites.js and
        static/img/sprites/<id>/<id>-<pose>.webp (or <id>-v2-<pose>.webp for redrawn strips)
Writes  assets/siegelings/<id>.png   one filtered sheet per Siegeling (rows = states, columns = frames)
        assets/siegelings/stills.png one cell per creature that has a single picture
        js/siegeling_data.js         plain data: cards (AVVS card shape), sprite sheet metadata, tuning source notes

The sprite filter (the "paper cut-out -> arcade" look) runs here, at build time, so the web build and the Godot
port import the very same sheets: crop to a shared box, scale to fit a 48 px cell, drop the baked drop shadow,
quantize to a small palette, binarize alpha and add a 1 px ink outline.
Nothing is listed by hand: every creature the registry has pose strips for comes in, so a new sheet in the TCG only needs a
rebuild. Three kinds of creature come out of it:
  sprites (pose strips)   a full sheet: idle, walk, attack, hurt, cheer are all the owner's frames
  sprites (walk only)     a Legendary that only has a walk sheet (static/img/sprites/legendaries/<id>-walk.webp + walk.json; none
                          today): idle, attack, hurt and pose are made from the walk frames and the data lists `real: ['walk']`
  stills                  one frame each in assets/siegelings/stills.png, flagged `still`: the temple Legendaries that only
                          have a "paper" image, and every other card whose only art is static/img/siegelings/<id>.webp.
                          A still is a figure to look at (statue, portrait, board), never a fighter, and gets no card.
Names the canon digest flags as coinciding with other properties (docs/SIEGELINGS_LORE.md, section 8) are left out.
Requires Pillow.
"""
import json
import math
import re
import statistics
import sys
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
               'PSYCHIC': 'PSYCHIC', 'SHADOW': 'DARK', 'UNDEAD': 'DEATH', 'METAL': 'SWORD',
               'LIGHT': 'LIGHT', 'POISON': 'POISON'}
CLASS_BY_ELEMENT = {'FIRE': 'MAGE', 'WATER': 'MAGE', 'ICE': 'MAGE', 'ELECTRIC': 'MAGE', 'PSYCHIC': 'MAGE', 'EARTH': 'TANK',
                    'WIND': 'RANGER', 'DARK': 'ASSASSIN', 'DEATH': 'MONSTROSITY', 'SWORD': 'SWORDSMAN',
                    'LIGHT': 'HEALER', 'POISON': 'MONSTROSITY'}
ENHANCER_BY_ELEMENT = {'FIRE': ['Kindled Notch', 'RAGE'], 'WATER': ['Tidal Notch', 'GROWTH'], 'ICE': ['Frozen Notch', 'CRYSTAL'],
                       'EARTH': ['Rooted Notch', 'BRACE'], 'WIND': ['Gale Notch', 'STAM'], 'ELECTRIC': ['Live Notch', 'WAVE'],
                       'PSYCHIC': ['Mind Notch', 'CONFUSE'], 'DARK': ['Umbral Notch', 'FEAR'], 'DEATH': ['Grave Notch', 'WITHER'],
                       'SWORD': ['Forged Notch', 'STANCE'], 'LIGHT': ['Radiant Notch', 'LIFE'], 'POISON': ['Venom Notch', 'WITHER']}
TIER = {'COMMON': 1, 'UNCOMMON': 2, 'RARE': 3, 'EPIC': 4, 'LEGENDARY': 5}
# The first fighters brought in, in their order: the rest follow by element and rarity. (Folders with no row in the registry are
# knights and squires with 8-direction overworld sheets: tools/build_siegeling_people.py brings those.)
FIRST = ['draco', 'dracoil', 'raydile', 'solgator', 'cacty', 'jackedty', 'cactyjackedty', 'generoot', 'floraknight',
         'breezee', 'hurricrane', 'gagglestand', 'chilldoe', 'frostag', 'fawny', 'sundile', 'squirebud',
         'pylord', 'gymstone', 'glaciemperor', 'aerovane']
# Animated in the TCG, but live only in its database: no file in the checkout has their card. Name and element from the content
# packs (Light, Psychic, Shadow and Metal kits), the temple lands and, for the last ones, their look and their sibling cards
# (each element has one Epic spirit: Hotty, Mossy, Lofty, Frosty, Zappy, Umbry, Glowy, Thinky, Slimy, Steamy).
NO_CARD = {'glowy': ('Glowy', 'LIGHT'), 'patience': ('Patience', 'LIGHT'), 'umbry': ('Umbry', 'SHADOW'), 'dreadmeow': ('Dreadmeow', 'SHADOW'),
           'voib': ('Voib', 'SHADOW'), 'voiboy': ('Voiboy', 'SHADOW'), 'drillbo': ('Drillbo', 'METAL'), 'steamy': ('Steamy', 'METAL'),
           'thinky': ('Thinky', 'PSYCHIC'), 'prantis': ('Prantis', 'PSYCHIC'), 'golork': ('Golork', 'PSYCHIC'), 'zappy': ('Zappy', 'ELECTRIC'),
           'mors': ('Mors', 'UNDEAD'), 'skulldugger': ('Skulldugger', 'UNDEAD'), 'livingwood': ('Living Wood', 'UNDEAD'),
           'toxsleaf': ('Toxsleaf', 'POISON'), 'slimy': ('Slimy', 'POISON'), 'slandy': ('Slandy', 'POISON'),
           'slandcastle': ('Slandcastle', 'POISON'), 'slandkingdom': ('Slandkingdom', 'POISON')}
RENAME = {'Tortank (Bulwark)': 'Tortank Bulwark', 'Bleetsrike': 'Bleetstrike'}  # no brackets in a fighter's name; the card file's typo
LEGEND_BULK = 1.6
# Temple Legendaries with one "paper" picture: id -> (file stem in sprites/legendaries, name, Land). `new-siegli` is the
# Electric Legendary, named Zeel in the campaign's region notes.
PAPER = {'conchious': ('conchious', 'Conchious', 'Tideglass'), 'siegebot': ('siegebot', 'Siegebot', 'Ironhold'), 'zeel': ('new-siegli', 'Zeel', 'Stormspire'),
         'toxsleaf': ('toxsleaf', 'Toxsleaf', 'Venomfen'), 'patience': ('patience', 'Patience', 'Dawnhaven'), 'penitence': ('penitence', 'Penitence', 'Gloamwood'),
         'gos': ('gos', 'Gos', 'Dreamfold'), 'mors': ('mors', 'Mors', 'Hollow March')}
# Not brought in: the digest's section 8 lists these names as coinciding with other properties.
BORROWED_SOUNDING = ['blinky', 'lumina', 'echo', 'kilokong', 'lichking']
# card id -> picture file stem in static/img/siegelings when they differ
STILL_FILE = {'cactyjackedty': 'cactyjacked-ty', 'bleetsrike': 'bleetstrike', 'skulldugger': 'Skulldugger', 'voib': 'Voib', 'voiboy': 'Voiboy',
              'tortankbulwark': 'new-siegling-2', 'clangbro': 'new-siegling', 'slandkingdom': 'sland-king-dom'}
STILL_CELL, STILL_FIT = 64, 58
STILL_COLS = 12
# sprite folder -> card id (here, and so the sg_<id> key) when they differ
CARD_ID = {'bleetstrike': 'bleetsrike'}
# sprite folder -> its id in the content packs when they differ
PACK_ID = {'clangbro': 'new-siegling', 'tortankbulwark': 'new-siegling-2'}


def registry(res):
    """{folder: (path of its strips up to the pose, frame width, rarity)} for every creature with pose strips, from siege-sprites.js."""
    text = (res / 'static/js/siege-sprites.js').read_text()
    rarity = dict(re.findall(r"(\w+): '([A-Z]+)'", text[text.index('var rarities'):text.index('COMMON_VS_SQUIRE')]))
    return {k: (res / 'static' / d.lstrip('/'), int(w), rarity[k]) for k, d, w in re.findall(r"(\w+): \{ dir: '([^']+)', w: (\d+)", text) if k in rarity}


def catalogue(res):
    """{folder or id: card} from the card catalogue the TCG's home page ships (newer than siegling-overrides.json; no moves in it)."""
    text = (res / 'static/js/home-redesign-data.js').read_text()
    body = json.JSONDecoder().raw_decode(text[text.index('{', text.index('HOME_CONCEPT_CARDS')):])[0]
    plain = lambda n: re.sub('[^a-z]', '', n.lower())
    return {**{plain(c['name']): c for c in body['sieglings']}, **{c['id']: c for c in body['sieglings']}}


def pack_moves(res):
    """({creature id: [move, ...]}, {element: [damage move, ...]}) from cards/content-packs, later packs over earlier ones."""
    packs = [json.load(open(p)) for p in sorted((res / 'cards/content-packs').glob('*.json'), key=lambda p: ('balance' in p.name, p.name))]
    moves = {m['id']: m for p in packs for m in p['moves']}
    given = {c['id']: [moves[i] for i in c['moveIds'] if i in moves] for p in packs for c in p['cardPatches']}
    pool = {}
    for m in moves.values():
        if m['effectType'] == 'damage' and not m['isPassive']:
            pool.setdefault(m['element'], []).append(m)
    return given, pool


def save_sheet(sheet, path):
    """Save with the sheet's own colours as a palette (30 or so): the same pixels in a third of the bytes."""
    colours = [c for _, c in sheet.getcolors(1 << 16)]
    colours.sort(key=lambda c: (c[3] > 0, c))
    if len(colours) > 256:
        return sheet.save(path, optimize=True)
    at = {c: i for i, c in enumerate(colours)}
    out = Image.new('P', sheet.size)
    out.putpalette([v for c in colours for v in c[:3]])
    out.putdata([at[c] for c in sheet.get_flattened_data()] if hasattr(sheet, 'get_flattened_data') else [at[c] for c in sheet.getdata()])
    out.save(path, optimize=True, transparency=0)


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


def lean(frame, dx, shear):
    """A made-up frame: the drawing slid `dx` px and tipped `shear` px at the head."""
    w, h = frame.size
    return frame.transform((w, h), Image.Transform.AFFINE, (1, shear / h, -dx - shear, 0, 1, 0), Image.Resampling.BICUBIC)


def strip_frames(art, fw):
    """{state: frames} from a creature's pose strips (`art` = path up to the pose name, `fw` = frame width), or None when one is missing."""
    strips = {}
    for state, (pose, _, _) in STATES.items():
        p = Path(f'{art}{pose}.webp')
        if not p.exists():
            return None
        strips[state] = Image.open(p).convert('RGBA')
    fh = next(iter(strips.values())).height
    frames = {}
    for state, strip in strips.items():
        n = strip.width // fw
        all_frames = [clean(strip.crop((i * fw, 0, i * fw + fw, fh))) for i in range(n)]
        keep = STATES[state][1]
        idx = list(range(n)) if n <= keep else [round(i * (n - 1) / (keep - 1)) for i in range(keep)]
        frames[state] = [all_frames[i] for i in idx]
    return frames


def walk_frames(path, meta):
    """{state: frames} for a creature with a walk sheet only. The walk is the owner's; the rest is made from it:
    idle is two quiet walk frames, attack leans in, hurt tips back, pose is the walk again."""
    strip = Image.open(path).convert('RGBA')
    w, n = meta['w'], meta['frames']
    pad = w // 4                                     # room to lean without leaving the frame
    def cut(i):
        f = Image.new('RGBA', (w + 2 * pad, strip.height), (0, 0, 0, 0))
        f.paste(clean(strip.crop((i * w, 0, i * w + w, strip.height))), (pad, 0))
        return f
    every = [cut(i) for i in range(n)]
    pick = lambda k: [every[round(i * (n - 1) / (k - 1))] for i in range(k)]
    m = n // 2
    return {'idle': [every[0], every[1]], 'walk': pick(STATES['walk'][1]),
            'attack': [lean(every[0], -w * 0.03, -w * 0.04), lean(every[m], w * 0.06, w * 0.07), lean(every[m], w * 0.12, w * 0.1), lean(every[0], w * 0.03, w * 0.03)],
            'hurt': [lean(every[0], -w * 0.06, -w * 0.08), lean(every[0], -w * 0.03, -w * 0.04)],
            'pose': pick(STATES['pose'][1])}


def build_sheet(frames):
    """(sheet image, {state: frame count}) for {state: frames}."""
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


def still_cell(path):
    """One picture, cut out and filtered like a sheet frame."""
    f = clean(Image.open(path).convert('RGBA'))
    f = f.crop(f.getbbox())
    k = min(STILL_FIT / f.height, STILL_FIT / f.width)
    small = f.resize((max(1, round(f.width * k)), max(1, round(f.height * k))), Image.Resampling.LANCZOS)
    alpha = small.getchannel('A').point(lambda v: 255 if v >= 128 else 0)
    q = small.convert('RGB').quantize(colors=COLORS, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGBA')
    q.putalpha(alpha)
    cell = Image.new('RGBA', (STILL_CELL, STILL_CELL), (0, 0, 0, 0))
    cell.alpha_composite(q, ((STILL_CELL - q.width) // 2, STILL_CELL - 3 - q.height))
    return outline(cell)


def build_stills(res, cards, have):
    """({id: {name, col, row, ...}}, {id: why it was left out}) and assets/siegelings/stills.png."""
    art = res / 'static/img/siegelings'
    todo = [(sid, res / 'static/img/sprites/legendaries' / f'{stem}-paper.webp', {'name': name, 'land': land, 'legendary': True}) for sid, (stem, name, land) in PAPER.items() if sid not in have]
    left_out = {}
    for sid, c in cards.items():
        if sid in have or sid in PAPER:
            continue
        p = art / f'{STILL_FILE.get(sid, sid)}.webp'
        if sid in BORROWED_SOUNDING:
            left_out[sid] = 'name flagged in the digest'
        elif p.exists():
            todo.append((sid, p, {'name': c['name'], 'element': ELEMENT_MAP.get(c['element'], c['element']), **({'legendary': True} if c['rarity'] == 'LEGENDARY' else {})}))
    named = {STILL_FILE.get(sid, sid) for sid in [*cards, *have]} | {stem for stem, _, _ in PAPER.values()}
    for p in sorted(art.glob('*.webp')):
        if p.stem not in named:
            left_out[p.stem] = 'a picture with no card, so no name to go by'
    todo = [t for t in todo if t[1].exists()]
    sheet = Image.new('RGBA', (STILL_CELL * STILL_COLS, STILL_CELL * math.ceil(len(todo) / STILL_COLS)), (0, 0, 0, 0))
    out = {}
    for i, (sid, p, info) in enumerate(todo):
        sheet.alpha_composite(still_cell(p), ((i % STILL_COLS) * STILL_CELL, (i // STILL_COLS) * STILL_CELL))
        out[sid] = {**info, 'col': i % STILL_COLS, 'row': i // STILL_COLS}
    sheet.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(OUT_SHEETS / 'stills.png', optimize=True)
    return out, left_out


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
    sheets, known = registry(res), catalogue(res)
    given, kit = pack_moves(res)
    signed = {plain.split()[0].lower() for plain in [c['name'] for c in [*cards.values(), *known.values()]] + [n for n, _ in NO_CARD.values()]}  # a move named after one creature is that creature's
    pool += [m for ms in kit.values() for m in ms if m['name'].split()[0].lower() not in signed and m['id'].split('-')[0] not in signed]

    legend = res / 'static/img/sprites/legendaries'
    walk_meta = json.load(open(legend / 'walk.json')) if (legend / 'walk.json').exists() else {}

    def card_of(folder):
        """The TCG card behind a sprite folder, whichever file has it. The registry's rarity is the live one."""
        sid, rarity = CARD_ID.get(folder, folder), sheets[folder][2]
        c = cards.get(sid) or known.get(folder) or (folder in NO_CARD and {'name': NO_CARD[folder][0], 'element': NO_CARD[folder][1]})
        if not c:
            return None
        return {'health': (hp_lo + hp_hi) / 2, 'speed': 5, **c, 'id': sid, 'rarity': rarity, 'name': RENAME.get(c['name'], c['name'])}

    order = list(ELEMENT_MAP)
    todo = {CARD_ID.get(f, f): (f, card_of(f)) for f in sheets if f not in BORROWED_SOUNDING}
    for sid in [k for k, (_, c) in todo.items() if not c]:
        print('skip', sid, '(animated, but no card: give it a name and an element in NO_CARD)')
        del todo[sid]
    for sid in walk_meta:  # a Legendary with a walk sheet only
        if sid not in todo and sid in cards and (legend / f'{sid}-walk.webp').exists():
            todo[sid] = (None, cards[sid])
    rest = sorted((k for k in todo if k not in FIRST), key=lambda k: (order.index(todo[k][1]['element']), TIER[todo[k][1]['rarity']], todo[k][1]['name']))
    for sid in [k for k in FIRST if k in todo] + rest:
        folder, c = todo[sid]
        walk_only = folder is None
        frames = walk_frames(legend / f'{sid}-walk.webp', walk_meta[sid]) if walk_only else strip_frames(sheets[folder][0], sheets[folder][1])
        if not frames:
            print('skip', sid, '(no pose strips)')
            continue
        sheet, counts = build_sheet(frames)
        save_sheet(sheet, OUT_SHEETS / f'{sid}.png')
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
            moves.append([re.sub('Bleetsrike', 'Bleetstrike', a['name']), a['effectValue'], e, a['effectType']])
        if not moves:  # no moves on its card here: the strikes its content pack gives it, weakest first
            own = [m for m in given.get(PACK_ID.get(folder, sid), []) if m['effectType'] == 'damage']
            moves = [[m['name'], m['effectValue'], el, 'damage'] for m in sorted(own, key=lambda m: m['effectValue'])[:3]]
        # fill to three moves from the TCG move pool, weakest first
        have = {m[0] for m in moves}
        fill = sorted((m for m in pool if m['element'] == c['element'] and m['effectType'] == 'damage' and not m['isPassive'] and m['name'] not in have),
                      key=lambda m: m['effectValue'])
        while len(moves) < 3 and fill:
            m = fill[min(len(fill) - 1, len(moves) * len(fill) // 3 + (1 if len(moves) else 0))]
            fill.remove(m)
            moves.append([m['name'], m['effectValue'], ELEMENT_MAP[m['element']], 'damage'])
        # an element with no pool: named after the creature, the way the TCG names its own (Dracoil Strike / Burst / Ambush)
        for word in ('Strike', 'Burst', 'Ambush'):
            if len(moves) < 3 and f"{c['name']} {word}" not in {m[0] for m in moves}:
                moves.append([f"{c['name']} {word}", 0, el, 'damage'])
        moves = moves[:3]
        # a utility-only first move still needs a Basic strike
        out_moves = []
        for slot, (name, val, e, kind) in enumerate(moves):
            out_moves.append([name, move_ap(med, slot, tier, val if kind == 'damage' else 0, slot_vals[slot]), e])
        heals = any(a['effectType'] == 'heal' for a in abil)
        cls = 'HEALER' if heals else CLASS_BY_ELEMENT[el]
        enh = [f"{c['name']} Link", 'HLT'] if heals else ENHANCER_BY_ELEMENT[el]
        hp = round(med['hp'][str(tier)] * (0.9 + 0.2 * (min(hp_hi, max(hp_lo, c['health'])) - hp_lo) / (hp_hi - hp_lo)))
        built.append({
            'n': c['name'], 'u': 'Siegelings', 't': tier, 'c': cls, 'hp': hp, 'atk': med['atk'][str(tier)], 'def': med['def'][str(tier)],
            'spd': 15 + 5 * c['speed'], 'm': out_moves, 'e': enh, 'w': [], 'r': [], 'rp': [], 'im': [], 'ab': [],
            'd': 'TALES', 'av': True, 'id': sid, 'rarity': c['rarity'], 'tcgElement': c['element'],
            'from': c.get('evolvesFromName'),
        })
        sprites[sid] = {'name': c['name'], 'cell': CELL, 'feet': FEET, 'sheet': f'assets/siegelings/{sid}.png',
                        'states': {s: {'row': r, 'frames': counts[s], 'ms': 420 if walk_only and s == 'idle' else STATES[s][2]} for r, s in enumerate(STATES)}}
        if c['rarity'] == 'LEGENDARY':
            sprites[sid].update({'bulk': LEGEND_BULK, 'legendary': True})
        if walk_only:
            sprites[sid]['real'] = ['walk']
        print(f"{c['name']:14} {c['element']:9}->{el:8} {cls:11} tier {tier}  " + ' / '.join(m[0] for m in out_moves))

    stills, left_out = build_stills(res, cards, set(sprites))

    header = '/* Generated by tools/build_siegelings.py from the Siegelings TCG card data. Do not edit by hand.\n' \
             ' * Plain data: cards use the AVVS card shape; sprites describe the filtered sheets in assets/siegelings/. */\n'
    body = {'universe': 'Siegelings', 'elementMap': ELEMENT_MAP, 'cards': built, 'sprites': sprites,
            'stills': {'sheet': 'assets/siegelings/stills.png', 'cell': STILL_CELL, 'feet': STILL_CELL - 3, 'at': stills}, 'leftOut': left_out}
    OUT_DATA.write_text(header + '(typeof window !== "undefined" ? window : globalThis).AVSiegelingData = ' + json.dumps(body, separators=(',', ':'), ensure_ascii=False) + ';\n')
    print(f'wrote {len(built)} Sieglings with sheets and {len(stills)} stills; left out: ' + ', '.join(f'{k} ({v})' for k, v in left_out.items()))


if __name__ == '__main__':
    main()
