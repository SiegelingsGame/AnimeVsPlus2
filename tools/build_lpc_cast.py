#!/usr/bin/env python3
"""
Compose LPC (Liberated Pixel Cup) sheets for the world's cast: townspeople by role (with variants), enemies,
bosses and the named recruit heroes. Designs live in tools/lpc_cast_specs.py.

    python tools/build_lpc_cast.py <lpc-checkout> [--plan]

<lpc-checkout> is a (partial) clone of github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator
with sheet_definitions/, palette_definitions/ and a .lpc-files.txt listing of spritesheets/ (git ls-tree). The
PNGs a design needs are fetched on demand through git sparse-checkout, so the checkout stays small.

Same rules as tools/build_lpc.js: every source PNG must offer CC0, OGA-BY or CC-BY (share-alike / GPL-only art
fails the build). Credits go to assets/lpc/cast/CREDITS.csv.

Output: assets/lpc/cast/<sheet>.png and js/lpc_cast_data.js (records merged into AVLpcData.sheets, plus
AVLpcAlias mapping the old atlas keys to them). Clips: idle (LPC idle, 4 directions), move (walk, 4 directions)
and, for fighters, attack / cast (left, right) and ko (hurt). Role sheets stack all their variants in one PNG.
"""
import csv, json, os, re, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'tools'))
from lpc_cast_specs import build_specs  # noqa: E402

LPC = Path(sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('--') else 'E:/lpc-generator')
PLAN = '--plan' in sys.argv
SAFE = re.compile(r'^(CC0|OGA-BY[ -]\d(\.\d)?\+?|CC-BY( \d(\.\d)?\+?)?)$')
ROW = {'up': 0, 'left': 1, 'down': 2, 'right': 3}
F = 64

# ── definitions, palettes, file listing ─────────────────────────────────────
defs = {}
for p in (LPC / 'sheet_definitions').rglob('*.json'):
    if p.name.startswith('meta_'): continue
    defs[p.stem] = {'file': p.relative_to(LPC / 'sheet_definitions').as_posix(), 'json': json.loads(p.read_text(encoding='utf8'))}
_pal = {}
def palettes(material):
    if material not in _pal:
        d = LPC / 'palette_definitions' / material
        meta = json.loads((d / f'meta_{material}.json').read_text(encoding='utf8'))
        allp = {}
        for f in d.iterdir():
            if not f.name.startswith('meta_'): allp.update(json.loads(f.read_text(encoding='utf8')))
        _pal[material] = {'base': allp.get(meta['base']), 'all': allp}
    return _pal[material]
FILES = set((LPC / '.lpc-files.txt').read_text(encoding='utf8').split('\n'))
exists = lambda rel: ('spritesheets/' + rel) in FILES

def credit_for(d, rel):
    credits = d['json'].get('credits', [])
    p = rel[:-4] if rel.endswith('.png') else rel
    while p:
        for c in credits:
            if c['file'] == p or c['file'] + '.png' == p or p.startswith(c['file'] + '/'): return c
        p = p.rsplit('/', 1)[0] if '/' in p else ''
    return None

def resolve(base, anim, variant):
    b = base.rstrip('/')
    for cand in ([f'{b}/{anim}/{variant}.png', f'{b}/{variant}/{anim}.png'] if variant else []) + [f'{b}/{anim}.png']:
        if exists(cand): return cand
    return None

def recolor_for(d, variant):
    r = d['json'].get('recolors')
    if not r or not variant: return None
    rec = r if r.get('material') else r.get('color_1')
    if not rec or not rec.get('material'): return None
    P = palettes(rec['material'])
    frm = P['all'].get(rec['base'].split('.')[-1]) if rec.get('base') else P['base']
    to = P['all'].get(variant)
    if not to: return {'error': f"no {rec['material']} colour '{variant}'"}
    return {'from': frm, 'to': to, 'key': f"{rec['material']}:{variant}"}

def layers_for(items, body, anim, problems):
    """Layers of a design for one animation, sorted by zPos. items: (definition, colour or variant, opts)."""
    out = []
    for item in items:
        ref, wanted = item[0], item[1] if len(item) > 1 else None
        d = defs.get(Path(ref).stem)
        if not d: problems.append(f'unknown definition {ref}'); continue
        j = d['json']
        variants = j.get('variants')
        file_variant = (wanted if wanted in (variants or []) else variants[0]) if variants else None
        recolor = None if variants else recolor_for(d, wanted)
        if recolor and recolor.get('error'): problems.append(f"{ref}: {recolor['error']}"); continue
        layers = [j[k] for k in j if re.match(r'^layer_\d+$', k) and j[k].get(body) and not j[k].get('custom_animation')]
        if not layers: problems.append(f'{ref}: no art for body {body}'); continue
        for l in layers:
            rel = resolve(l[body], anim, file_variant)
            fallback = None
            if not rel and anim == 'idle': fallback = resolve(l[body], 'walk', file_variant)  # stand on walk frame 0
            if not rel and not fallback: continue
            out.append({'rel': rel or fallback, 'idle_from_walk': not rel, 'z': l.get('zPos', 100), 'def': d, 'recolor': recolor, 'ref': ref})
    return sorted(out, key=lambda x: x['z'])

# ── images ──────────────────────────────────────────────────────────────────
_img = {}
def hexrgb(h): return [int(h[i:i + 2], 16) for i in (1, 3, 5)]
def load(rel, recolor):
    key = rel + ('|' + recolor['key'] if recolor else '')
    if key in _img: return _img[key]
    a = np.array(Image.open(LPC / 'spritesheets' / rel).convert('RGBA'))
    mask = (a[..., 0] == 255) & (a[..., 1] == 44) & (a[..., 2] == 230)   # the generator's magenta mask colour
    a[mask, 3] = 0
    if recolor:
        src = a[..., :3].astype(np.int16)
        out = a.copy()
        to = recolor['to']
        for i, f in enumerate(recolor['from'] or []):
            s, t = hexrgb(f), hexrgb(to[i] if i < len(to) else to[-1])
            m = (np.abs(src - s) <= 1).all(-1) & (a[..., 3] > 0)
            out[m, 0], out[m, 1], out[m, 2] = t
        a = out
    _img[key] = a
    return a

def frame(layers, anim, direction, index, overlay=None):
    """One composed 64x64 frame."""
    canvas = Image.new('RGBA', (F, F))
    for l in layers:
        a = load(l['rel'], l['recolor'])
        h, w = a.shape[:2]
        row = 0 if h <= F else ROW[direction]
        col = 0 if l['idle_from_walk'] else min(index, w // F - 1)
        tile = Image.fromarray(a[row * F:(row + 1) * F, col * F:(col + 1) * F])
        canvas.alpha_composite(tile)
    if overlay: draw_overlay(canvas, overlay)
    return canvas

# Crowns and tiaras: the LPC ones are share-alike only, so a small gold crown is drawn onto the head here.
CROWN = ['..g..g..g..', '.gg.ggg.gg.', 'ggggrgbgggg', 'GGGGGGGGGGG']
TIARA = ['...w...', '..wcw..', 'wwwwwww']
OVERLAY_COLORS = {'g': (232, 192, 64), 'G': (170, 128, 30), 'r': (216, 58, 74), 'b': (58, 138, 232), 'w': (232, 238, 248), 'c': (127, 224, 255)}
def draw_overlay(img, kind):
    a = np.array(img)
    alpha = a[..., 3] > 40
    rows = np.where(alpha[:, 16:48].any(1))[0]
    if not len(rows): return
    top = rows[0]
    xs = np.where(alpha[top:top + 4, :].any(0))[0]
    cx = int(round((xs[0] + xs[-1]) / 2)) if len(xs) else 32
    art = CROWN if kind == 'crown' else TIARA
    y0 = top - len(art) + 2
    for dy, line in enumerate(art):
        for dx, ch in enumerate(line):
            if ch == '.': continue
            x, y = cx - len(line) // 2 + dx, y0 + dy
            if 0 <= x < F and 0 <= y < F: a[y, x] = (*OVERLAY_COLORS[ch], 255)
    img.paste(Image.fromarray(a))

# ── plan ────────────────────────────────────────────────────────────────────
def supports(ref, body):
    """Does this definition have walking art for this body type?"""
    d = defs.get(Path(ref).stem)
    if not d: return False
    j = d['json']
    v = (j.get('variants') or [None])[0]
    return any(resolve(j[k][body], 'walk', v) for k in j if re.match(r'^layer_\d+$', k) and j[k].get(body) and not j[k].get('custom_animation'))
def material(ref):
    d = defs.get(Path(ref).stem)
    if not d: return None
    j = d['json']
    if j.get('variants'): return 'variants'
    r = j.get('recolors') or {}
    rec = r if r.get('material') else r.get('color_1') or {}
    return rec.get('material')
SHEETS = build_specs(lambda m: [k for k, v in palettes(m)['all'].items() if isinstance(v, list)], supports, material)
# gun: the shoot motion without weapons or shields, for a GUN move's drawn pistol (js/attack_styles.js gunPose). Its rows
# go below every design's other rows, so the rows that were there before keep their place.
FIGHTER_CLIPS = {'idle': ('idle', 'udlr', 2, True), 'move': ('walk', 'udlr', 10, True), 'attack': (None, 'lr', 12, False), 'cast': ('spellcast', 'lr', 10, False), 'ko': ('hurt', 'lr', 8, False), 'gun': ('shoot', 'lr', 16, False)}
BARE = ('gun',)
def unarmed(items): return [it for it in items if not re.match(r'^(weapon|shield)_', Path(it[0]).stem)]
TOWN_CLIPS = {'idle': ('idle', 'udlr', 2, True), 'move': ('walk', 'udlr', 10, True)}
DIRS = {'u': 'up', 'd': 'down', 'l': 'left', 'r': 'right'}

problems, needed = [], set()
plan = []
for sheet in SHEETS:
    clips = TOWN_CLIPS if sheet['town'] else FIGHTER_CLIPS
    variants = []
    for v in sheet['variants']:
        vclips = {}
        for name, (anim, dirs, fps, loop) in clips.items():
            anim = anim or v.get('attack', 'slash')
            p = []
            layers = layers_for(unarmed(v['items']) if name in BARE else v['items'], v['body'], anim, p)
            problems.extend(f"{v['id']}/{name}: {x}" for x in p)
            if not layers: continue
            # every piece should appear in the walk, or the design silently loses a piece
            if name == 'move':
                for item in v['items']:
                    if not any(l['ref'] == item[0] for l in layers): problems.append(f"{v['id']}: {item[0]} has no walk art for {v['body']}")
            for l in layers:
                needed.add('spritesheets/' + l['rel'])
                c = credit_for(l['def'], l['rel'])
                if not c: problems.append(f"{l['rel']}: no credit")
                elif not any(SAFE.match(x) for x in c.get('licenses', [])): problems.append(f"{l['rel']}: licence {'/'.join(c['licenses'])} not allowed")
            vclips[name] = {'anim': anim, 'dirs': dirs, 'fps': fps, 'loop': loop, 'layers': layers}
        variants.append({**v, 'clips': vclips})
    plan.append({**sheet, 'variants': variants})

if problems:
    print('PROBLEMS:\n' + '\n'.join(sorted(set(problems))[:200]))
    if PLAN or any('licence' in p or 'unknown definition' in p for p in problems): sys.exit(1)
missing = [n for n in needed if not (LPC / n).exists()]
print(f'{len(plan)} sheets, {sum(len(s["variants"]) for s in plan)} designs, {len(needed)} source PNGs ({len(missing)} to fetch)')
if PLAN: sys.exit(0)

# fetch the PNGs the designs use (partial clone + sparse checkout)
if missing:
    sp = LPC / '.git' / 'info' / 'sparse-checkout'
    have = set(sp.read_text(encoding='utf8').split('\n'))
    with open(sp, 'a', encoding='utf8') as f:
        for n in sorted(needed):
            if '/' + n not in have: f.write('/' + n + '\n')
    subprocess.run(['git', '-C', str(LPC), 'sparse-checkout', 'reapply'], check=True)

# ── compose ─────────────────────────────────────────────────────────────────
OUT = ROOT / 'assets' / 'lpc' / 'cast'
OUT.mkdir(parents=True, exist_ok=True)
records, credits = {}, {}
for sheet in plan:
    rows, recs = [], []
    for v, late in [(v, late) for late in (False, True) for v in sheet['variants']]:
        if not late: rec = {'img': f"assets/lpc/cast/{sheet['file']}.png", 'cls': v.get('cls', 'NPC'), 'weapon': v.get('weapon', 'none'), 'label': v['label'], 'move': v.get('move'), 'clips': {}}
        else: rec = next(r for i, r in recs if i == v['id'])
        for name, c in v['clips'].items():
            if (name in BARE) != late: continue
            layers = c['layers']
            body = next((l for l in layers if l['def']['file'].startswith('body/body')), layers[0])
            bw = load(body['rel'], body['recolor']).shape[1] // F
            n = 2 if c['anim'] == 'idle' else bw
            idx = list(range(1, n)) if c['anim'] == 'walk' else list(range(n))   # walk frame 0 is the standing pose
            entry = {'fps': c['fps'], 'loop': c['loop'], 'anim': c['anim']}
            for d in c['dirs']:
                direction = DIRS[d]
                frames = [frame(layers, c['anim'], direction, i, v.get('overlay')) for i in idx]
                entry[direction] = {'row': len(rows), 'f': F, 'n': len(frames), 'feet': 62}
                rows.append(frames)
            for l in layers:
                cr = credit_for(l['def'], l['rel'])
                credits[l['rel']] = (l['def']['file'], cr)
            rec['clips'][name] = entry
        if not late: recs.append((v['id'], rec))
    W = max(len(r) for r in rows) * F
    img = Image.new('RGBA', (W, len(rows) * F))
    for y, r in enumerate(rows):
        for x, fr in enumerate(r): img.paste(fr, (x * F, y * F))
    img.save(OUT / f"{sheet['file']}.png", optimize=True)
    for vid, rec in recs:
        for e in rec['clips'].values():
            for d in ('up', 'down', 'left', 'right'):
                if d in e: e[d] = {'y': e[d].pop('row') * F, 'f': F, 'n': e[d]['n'], 'feet': 62}
        records[vid] = rec
    print(f"{sheet['file']:<24} {len(sheet['variants'])} designs  {W}x{len(rows) * F}  {os.path.getsize(OUT / (sheet['file'] + '.png')) // 1024} KB")

alias = {}
for sheet in plan:
    for v in sheet['variants']:
        for k in v.get('aliases', []): alias[k] = v['id']
(ROOT / 'js' / 'lpc_cast_data.js').write_text(
    '/* Generated by tools/build_lpc_cast.py from tools/lpc_cast_specs.py (LPC art, see assets/lpc/cast/CREDITS.csv). Do not edit by hand.\n'
    ' * LPC sheets for the cast (townspeople by role, enemies, bosses, recruit heroes), merged into AVLpcData.sheets;\n'
    ' * AVLpcAlias maps the old atlas keys (npc_*, en_*, rec_*) and role variants (hum_<role>_<n>) to them. */\n'
    "(function (root) {\n"
    "  const D = root.AVLpcData || (root.AVLpcData = { sheets: {}, byClass: {} });\n"
    f"  Object.assign(D.sheets, {json.dumps(records, separators=(',', ':'))});\n"
    f"  root.AVLpcAlias = Object.assign(root.AVLpcAlias || {{}}, {json.dumps(alias, separators=(',', ':'))});\n"
    "})(typeof window !== 'undefined' ? window : globalThis);\n", encoding='utf8', newline='\n')
with open(OUT / 'CREDITS.csv', 'w', newline='', encoding='utf8') as f:
    w = csv.writer(f, quoting=csv.QUOTE_ALL)
    w.writerow(['file', 'definition', 'licence_used', 'all_licences', 'authors', 'urls'])
    for rel, (dfile, c) in sorted(credits.items()):
        used = next(x for x in c['licenses'] if SAFE.match(x))
        w.writerow([rel, dfile, used, ' / '.join(c['licenses']), ' / '.join(c.get('authors', [])), ' '.join(c.get('urls', []))])
authors = sorted({a for _, c in credits.values() for a in c.get('authors', [])}, key=str.lower)
(OUT / 'AUTHORS.txt').write_text('\n'.join(authors) + '\n', encoding='utf8')
print(f'{len(records)} designs, {len(credits)} source PNGs, {len(authors)} credited artists')
