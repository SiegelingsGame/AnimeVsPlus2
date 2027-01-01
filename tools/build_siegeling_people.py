#!/usr/bin/env python3
"""Bring the people of the owner's Siegelings game into ANIME VS+ as walking world sprites and fighters.

Usage:  python3 -I tools/build_siegeling_people.py <path to a SiegelingTCG checkout>

Reads   static/img/sprites/<folder>/atlas.webp        8 directions x (idle, walk-a, walk-b), one cell per frame
        static/img/sprites/<folder>/actions.webp      (the four rival squires only) idle, walk, attack, cheer, hurt, fainted
        static/img/sprites/medic-maddi/sheet.webp     Medic Maddi at her cart: one idle row
Writes  assets/siegelings/people/<key>.png            one filtered sheet per person
        js/siegeling_people_data.js                   plain data: keys, names, cell, rows, which frames each state plays

Sheet layout (CELL px cells): rows 0-7 are the eight directions in DIRS order, columns idle, walk-a, walk-b.
Rows after that are side-view actions facing right: attack, hurt, pose. A state the owner has not drawn is made here
from the walk frames (a lean forward, a flinch back, a hop) and is listed under `made`, so the Godot port and any
later art pass know which rows are stand-ins. The game plays four directions; the diagonals stay in the sheet.

The filter is the one the Siegeling sheets get (tools/build_siegelings.py): one crop and one scale for every frame,
a shared small palette, hard alpha and a 1 px ink outline. Requires Pillow.
"""
import json
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT_SHEETS = ROOT / 'assets' / 'siegelings' / 'people'
OUT_DATA = ROOT / 'js' / 'siegeling_people_data.js'

CELL = 64            # the size of the kit's own people, so they stand level with them
FIT_H, FIT_W = 50, 58
FEET = 61            # row of the feet inside the cell
STAND = 1.3          # how much larger than a Siegeling's quad a person is drawn, so they stand level with the kit's people
INK = (28, 22, 34, 255)
COLORS = 64
DIRS = ['down', 'down-right', 'right', 'up-right', 'up', 'up-left', 'left', 'down-left']
POSES = ['idle', 'walk-a', 'walk-b']
ACTIONS = ['attack', 'hurt', 'pose']
ACTION_ROWS = ['idle', 'walk', 'attack', 'cheer', 'hurt', 'fainted']   # rows of a squire's actions.webp

# key -> (folder under static/img/sprites, name in the game, where the art came from). Keys are neutral: the game
# writes "Sir Airek", never the source's "Ser".
PEOPLE = {
    'bob': ('squire-bob', 'Squire Bob'), 'pyla': ('pyla', 'Lady Pyla'), 'glacia': ('glacia', 'Glacia'),
    'airek': ('ser-airek', 'Sir Airek'), 'tweeg': ('tweeg', 'Tweeg'), 'tessa': ('tessa', 'Squire Tessa'),
    'kellan': ('kellan', 'Squire Kellan'), 'milo': ('milo', 'Squire Milo'), 'nia': ('nia', 'Squire Nia'),
    'raider': ('raider', 'Raider'),
    'ferry_captain': ('challengers/ferry-captain', 'Ferry Captain'), 'forge_squire': ('challengers/forge-squire', 'Forge Squire'),
    'gale_squire': ('challengers/gale-squire', 'Gale Squire'), 'hill_shepherd': ('challengers/hill-shepherd', 'Hill Shepherd'),
    'lantern_squire': ('challengers/lantern-squire', 'Lantern Squire'), 'orchard_keeper': ('challengers/orchard-keeper', 'Orchard Keeper'),
    'retired_ferryman': ('challengers/retired-ferryman', 'Retired Ferryman'), 'road_courier': ('challengers/road-courier', 'Road Courier'),
    'trail_scout': ('challengers/trail-scout', 'Trail Scout'), 'veteran_duelist': ('challengers/veteran-duelist', 'Veteran Duelist'),
}
MADDI = ('maddi', 'medic-maddi', 'Medic Maddi')
MADDI_CELL, MADDI_FIT = 96, 92


def clean(frame):
    """Drop soft shadow and fringe, as the Siegeling build does."""
    a = frame.getchannel('A').point(lambda v: 255 if v >= 170 else 0)
    out = frame.copy(); out.putalpha(a)
    return out


def outline(img):
    px, w, h = img.load(), img.width, img.height
    solid = lambda x, y: 0 <= x < w and 0 <= y < h and px[x, y][3] > 0
    add = [(x, y) for y in range(h) for x in range(w) if not solid(x, y) and (solid(x - 1, y) or solid(x + 1, y) or solid(x, y - 1) or solid(x, y + 1))]
    for x, y in add:
        px[x, y] = INK
    return img


def grid(path, cols, rows):
    im = Image.open(path).convert('RGBA')
    cw, ch = im.width // cols, im.height // rows
    return [[clean(im.crop((c * cw, r * ch, c * cw + cw, r * ch + ch))) for c in range(cols)] for r in range(rows)]


def lean(frame, dx, shear):
    """A made-up frame: the drawing slid `dx` px and tipped (`shear` px at the head), feet kept on the ground."""
    w, h = frame.size
    k = shear / h
    return frame.transform((w, h), Image.Transform.AFFINE, (1, k, -dx - shear, 0, 1, 0), Image.Resampling.BICUBIC)


def lift(frame, dy):
    w, h = frame.size
    return frame.transform((w, h), Image.Transform.AFFINE, (1, 0, 0, 0, 1, dy), Image.Resampling.BICUBIC)


def bbox_of(frames):
    bs = [f.getbbox() for f in frames if f.getbbox()]
    return min(b[0] for b in bs), min(b[1] for b in bs), max(b[2] for b in bs), max(b[3] for b in bs)


def place(frames_by_cell, cell, fit_h, fit_w, feet, body):
    """Scale every frame by one factor, centre each on its own feet column and return {(row, col): cell image}."""
    x0, y0, x1, y1 = bbox_of(body)
    scale = min(fit_h / (y1 - y0), fit_w / (x1 - x0))
    sample_src = []
    small = {}
    for at, (f, cx, foot) in frames_by_cell.items():
        b = f.getbbox()
        if not b:
            continue
        crop = f.crop(b)
        nw, nh = max(1, round(crop.width * scale)), max(1, round(crop.height * scale))
        s = crop.resize((nw, nh), Image.Resampling.LANCZOS)
        ox = round(cell / 2 + (b[0] - cx) * scale)          # keep the drawing where it stood about its own centre line
        oy = round(feet + 1 - (foot - b[1]) * scale)
        small[at] = (s, ox, oy)
        sample_src.append(s)
    sw = max(s.width for s in sample_src); sh = max(s.height for s in sample_src)
    pick = sample_src[::max(1, len(sample_src) // 12)][:12]
    sample = Image.new('RGB', (sw * 4, sh * 3))
    for k, s in enumerate(pick):
        flat = Image.new('RGB', s.size, (120, 120, 120)); flat.paste(s.convert('RGB'), mask=s.getchannel('A'))
        sample.paste(flat, ((k % 4) * sw, (k // 4) * sh))
    palette = sample.quantize(colors=COLORS, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    out = {}
    for at, (s, ox, oy) in small.items():
        alpha = s.getchannel('A').point(lambda v: 255 if v >= 128 else 0)
        q = s.convert('RGB').quantize(palette=palette, dither=Image.Dither.NONE).convert('RGBA')
        q.putalpha(alpha)
        c = Image.new('RGBA', (cell, cell), (0, 0, 0, 0))
        c.alpha_composite(q, (ox, oy)) if 0 <= ox and 0 <= oy and ox + q.width <= cell and oy + q.height <= cell else c.paste(q, (ox, oy), q)
        out[at] = outline(c)
    return out


def save(sheet, path):
    """Palette PNG with one clear colour: a quarter of the bytes of RGBA, and the pixels are already few-coloured."""
    sheet.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(path, optimize=True)


def build_person(folder):
    """(sheet, rows, states, made) for one 8-direction person."""
    walk = grid(folder / 'atlas.webp', len(DIRS), len(POSES))       # [pose][dir]
    idle_boxes = [walk[0][d].getbbox() for d in range(len(DIRS))]
    foot = max(b[3] for b in idle_boxes)                              # the ground line of the source cell
    cw = walk[0][0].width
    frames = {}
    for d in range(len(DIRS)):
        b = idle_boxes[d]; cx = (b[0] + b[2]) / 2
        for p in range(len(POSES)):
            frames[(d, p)] = (walk[p][d], cx, foot)
    body = [walk[0][d] for d in range(len(DIRS))]
    side = DIRS.index('right'); down = DIRS.index('down')
    sb = idle_boxes[side]; scx = (sb[0] + sb[2]) / 2
    made, counts = [], {}
    actions = folder / 'actions.webp'
    if actions.exists():
        meta = json.load(open(folder / 'actions.json'))
        act = grid(actions, meta['frames'], len(meta['rows']))
        ab = bbox_of(act[meta['rows'].index('idle')])
        k = (sb[3] - sb[1]) / (ab[3] - ab[1])                         # the action sheet is drawn at its own size
        afoot, acx = ab[3], (ab[0] + ab[2]) / 2
        for r, (state, src) in enumerate(zip(ACTIONS, ['attack', 'hurt', 'cheer'])):
            row = act[meta['rows'].index(src)]
            counts[state] = len(row)
            for c, f in enumerate(row):
                g = f.resize((max(1, round(f.width * k)), max(1, round(f.height * k))), Image.Resampling.LANCZOS)
                frames[(len(DIRS) + r, c)] = (g, acx * k, afoot * k)
    else:
        made = list(ACTIONS)
        s_idle, s_a, s_b, d_idle = walk[0][side], walk[1][side], walk[2][side], walk[0][down]
        rows = {'attack': [lean(s_idle, -4, -5), lean(s_a, 8, 7), lean(s_b, 14, 10), lean(s_idle, 3, 3)],
                'hurt': [lean(s_idle, -7, -9), lean(s_idle, -4, -5)],
                'pose': [d_idle, lift(d_idle, 7), lift(d_idle, 10), lift(d_idle, 4)]}
        db = idle_boxes[down]; dcx = (db[0] + db[2]) / 2
        for r, state in enumerate(ACTIONS):
            counts[state] = len(rows[state])
            for c, f in enumerate(rows[state]):
                frames[(len(DIRS) + r, c)] = (f, dcx if state == 'pose' else scx, foot)
    cells = place(frames, CELL, FIT_H, FIT_W, FEET, body)
    cols = max(c for _, c in cells) + 1
    sheet = Image.new('RGBA', (CELL * cols, CELL * (len(DIRS) + len(ACTIONS))), (0, 0, 0, 0))
    for (r, c), im in cells.items():
        sheet.alpha_composite(im, (c * CELL, r * CELL))
    rows = {d: i for i, d in enumerate(DIRS)}
    rows.update({a: len(DIRS) + i for i, a in enumerate(ACTIONS)})
    # what each state plays, by the direction asked for: [row, columns]
    by = lambda cols_: {d: [rows[d], cols_] for d in DIRS}
    states = {'idle': {'ms': 400, 'by': by([0])}, 'walk': {'ms': 150, 'by': by([1, 0, 2, 0])}}
    for a, ms in zip(ACTIONS, [110, 160, 150]):
        states[a] = {'ms': ms, 'by': {'right': [rows[a], list(range(counts[a]))]}}
    return sheet, rows, states, made


def build_maddi(folder):
    meta = json.load(open(folder / 'sheet.json'))
    idle = next(r for r in meta['rows'] if r['pose'] == 'idle')
    im = Image.open(folder / 'sheet.webp').convert('RGBA')
    cw, ch = meta['cell']['w'], meta['cell']['h']
    src = [clean(im.crop((c * cw, idle['row'] * ch, c * cw + cw, idle['row'] * ch + ch))) for c in range(idle['frames'])]
    x0, y0, x1, y1 = bbox_of(src)
    frames = {(0, c): (f, (x0 + x1) / 2, y1) for c, f in enumerate(src)}
    cells = place(frames, MADDI_CELL, MADDI_FIT, MADDI_FIT, MADDI_CELL - 3, src)
    sheet = Image.new('RGBA', (MADDI_CELL * len(src), MADDI_CELL), (0, 0, 0, 0))
    for (r, c), cell in cells.items():
        sheet.alpha_composite(cell, (c * MADDI_CELL, 0))
    cols = list(range(len(src)))
    states = {s: {'ms': round(1000 / idle['fps']), 'by': {'down': [0, cols]}} for s in ['idle', 'walk', 'attack', 'hurt', 'pose']}
    return sheet, {'down': 0}, states, ['walk', 'attack', 'hurt', 'pose']


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    src = Path(sys.argv[1]) / 'src/main/resources/static/img/sprites'
    OUT_SHEETS.mkdir(parents=True, exist_ok=True)
    people = {}
    for key, (folder, name) in PEOPLE.items():
        f = src / folder
        if not (f / 'atlas.webp').exists():
            print('skip', key, '(no atlas)')
            continue
        sheet, rows, states, made = build_person(f)
        save(sheet, OUT_SHEETS / f'{key}.png')
        people[key] = {'name': name, 'from': folder, 'cell': CELL, 'feet': FEET, 'sheet': f'assets/siegelings/people/{key}.png',
                       'dirs': DIRS, 'rows': rows, 'states': states, 'made': made, 'bulk': STAND}
        print(f'{key:17} {name:17} {sheet.size}  made: {", ".join(made) or "nothing"}')
    key, folder, name = MADDI
    if (src / folder / 'sheet.webp').exists():
        sheet, rows, states, made = build_maddi(src / folder)
        save(sheet, OUT_SHEETS / f'{key}.png')
        people[key] = {'name': name, 'from': folder, 'cell': MADDI_CELL, 'feet': MADDI_CELL - 3, 'sheet': f'assets/siegelings/people/{key}.png',
                       'dirs': ['down'], 'rows': rows, 'states': states, 'made': made, 'fixed': True, 'bulk': 1.8}
        print(f'{key:17} {name:17} {sheet.size}  one row at her cart')
    header = '/* Generated by tools/build_siegeling_people.py from the sprite folders of the Siegelings TCG. Do not edit by hand.\n' \
             ' * Plain data: one sheet per person in assets/siegelings/people/. Rows 0-7 are the eight directions (idle, walk-a, walk-b),\n' \
             ' * then side-view action rows. `states.<state>.by.<direction>` is [row, columns]; `made` lists states built from walk frames. */\n'
    body = {'prefix': 'sgp_', 'people': people}
    OUT_DATA.write_text(header + '(typeof window !== "undefined" ? window : globalThis).AVSiegelingPeopleData = ' + json.dumps(body, separators=(',', ':'), ensure_ascii=False) + ';\n')
    print(f'wrote {len(people)} people, {sum((OUT_SHEETS / (k + ".png")).stat().st_size for k in people)} bytes of sheets')


if __name__ == '__main__':
    main()
