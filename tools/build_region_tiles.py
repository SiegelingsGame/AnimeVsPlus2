#!/usr/bin/env python3
"""Build the journey regions' 16x16 ground sheets with computed light.

    python3 tools/build_region_tiles.py            -> rewrites the sheets listed in SHEETS
    python3 tools/build_region_tiles.py --preview  -> also writes shots/region-tiles-preview.png (4x, labelled rows)

Each cell is made the pixelcore way (see https://github.com/xikhar/pixelcore): a material gives a height
field, a flat albedo level and a ramp per pixel; one key light from the upper left is computed from the height
field's normals and snapped to whole ramp steps; lone pixels are folded into their neighbours so the texture
reads as clusters. Height fields are periodic in 16 px, so a cell tiles with itself and with its variants.
Light is never painted into the albedo, which keeps the three variants of a cell on one light.

The layouts (which cell index means what) are fixed by the region builders:
  shinobi  js/shinobi_region.js   rows leaf / rain / sand: ground 1-3, road 4-6, plaza 7-9, cliff 10-12;
                                  row 3: water 37-39, bridge 40-42, Leaf wall 43-45, Hokage paving 46-48
  maria    js/wall_maria.js       rows inner wall / frontier / Marley (same columns); row 3: sea 37-39,
                                  bridge 40-42, Wall Maria masonry 43-45, harbour rails 46-48
  digital  js/digital_world.js    rows Boot Village / Packet Woods / Stackworks / Core Spire; row 4: data sea
                                  49-51, light bridge 52-54. Also writes digital-tiles-glow.png (emissive mask)
  reach    js/pokemon_region.js   Kenney Tiny Town (CC0) with its flat grass cells (1-3) re-made, the grass inside
  rift     js/crystalfront.js     every road edge re-textured to match, and the plaza cells (44, 110) re-made
Requires numpy and pillow. Deterministic: the same script always writes the same bytes.
"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
N = 16
LIGHT = np.array([-0.55, -0.75, 1.0]); LIGHT = LIGHT / np.linalg.norm(LIGHT)


def hexc(h):
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def ramp(*cols):
    return [hexc(c) for c in cols]


# ---------------------------------------------------------------- noise and shapes (all periodic in 16 px)
def vnoise(rng, period):
    g = rng.random((period, period))
    s = N // period
    y, x = np.mgrid[0:N, 0:N] / s
    x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = x - x0, y - y0
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    a, b = g[y0 % period, x0 % period], g[y0 % period, (x0 + 1) % period]
    c, d = g[(y0 + 1) % period, x0 % period], g[(y0 + 1) % period, (x0 + 1) % period]
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy


def wrap_set(arr, x, y, v, op='max'):
    x %= N; y %= N
    if op == 'max': arr[y, x] = max(arr[y, x], v)
    elif op == 'add': arr[y, x] += v
    else: arr[y, x] = v


class Cell:
    """One 16x16 cell under construction: height, albedo level, ramp id and emissive mask per pixel."""
    def __init__(self, base_ramp, level=2):
        self.h = np.zeros((N, N)); self.lv = np.full((N, N), level, dtype=int)
        self.rid = np.full((N, N), base_ramp, dtype=object); self.glow = np.zeros((N, N), dtype=bool)
        self.flat = np.zeros((N, N), dtype=bool)  # unlit px (emissive marks, puddle mirrors)

    def blob(self, x, y, w, h, height, rid=None, lv=None, glow=False, flat=False, round_=True):
        for dy in range(h):
            for dx in range(w):
                if round_ and w > 2 and h > 2 and dx in (0, w - 1) and dy in (0, h - 1): continue
                X, Y = (x + dx) % N, (y + dy) % N
                self.h[Y, X] = max(self.h[Y, X], height)
                if rid is not None: self.rid[Y, X] = rid
                if lv is not None: self.lv[Y, X] = lv
                if glow: self.glow[Y, X] = True
                if flat: self.flat[Y, X] = True


# ---------------------------------------------------------------- materials
def grass(c, rng, v, tuft=6, flowers=None, accent_rid='flower', dry=0.0):
    c.h += 0.25 * vnoise(rng, 4) + 0.15 * vnoise(rng, 8)
    patch = vnoise(rng, 2)
    c.lv[patch > 0.62] += 1
    if dry: c.lv[patch < dry] -= 1
    for _ in range(tuft + 3 * v):
        x, y = rng.integers(N), rng.integers(N); t = rng.integers(2, 4)
        for k in range(t):  # a blade clump: 2 px wide, taller in the middle, tip one step lighter
            c.blob(x, y - k, 2, 1, 0.55 + 0.2 * k, lv=c.lv[y % N, x % N] + (1 if k == t - 1 else 0), round_=False)
    if flowers and v == 2:
        for _ in range(flowers):
            x, y = rng.integers(N), rng.integers(N)
            c.blob(x, y, 2, 2 if rng.random() < 0.4 else 1, 0.8, rid=accent_rid, lv=2, round_=False)


def dirt(c, rng, v, pebbles=3, pebble_rid='pebble', ruts=False):
    c.h += 0.35 * vnoise(rng, 4) + 0.2 * vnoise(rng, 8)
    c.lv[vnoise(rng, 2) < 0.35] -= 1
    for _ in range(pebbles + v):
        x, y = rng.integers(N), rng.integers(N); w = rng.integers(2, 4)
        c.blob(x, y, w, 2, 0.9, rid=pebble_rid, lv=int(rng.integers(1, 3)), round_=False)
    if ruts:
        for x0 in (4, 11):
            for y in range(N): c.h[y, x0] -= 0.35; c.lv[y, x0] -= 1


def stones(c, rng, v, layout, stone_rid, mortar_rid, bevel=0.7, jitter=1, chip=0.0):
    """Stones from rectangles (x, y, w, h); joints are mortar, every stone is raised with a 1 px bevel."""
    c.rid[:, :] = mortar_rid; c.lv[:, :] = 1; c.h[:, :] = 0.0
    for (x, y, w, h) in layout:
        lv = 2 + int(rng.integers(-jitter, jitter + 1)) if jitter else 2
        tilt = rng.normal(0, 0.12, 2)
        for dy in range(h - 1):
            for dx in range(w - 1):
                X, Y = (x + dx) % N, (y + dy) % N
                edge = min(dx, dy, w - 2 - dx, h - 2 - dy)
                c.h[Y, X] = bevel * min(1, (edge + 1) / 2) + 0.4 + tilt[0] * dx / w + tilt[1] * dy / h
                c.rid[Y, X] = stone_rid; c.lv[Y, X] = lv
    c.h += 0.08 * vnoise(rng, 8)
    if chip:
        for _ in range(int(chip * 4) + v):
            x, y = rng.integers(N), rng.integers(N); c.blob(x, y, 2, 1, 0.1, lv=1, round_=False)


def running_bond(bw, bh, offset=None):
    offset = bw // 2 if offset is None else offset
    return [((r % 2) * offset + x, r * bh, bw, bh) for r in range(N // bh) for x in range(-bw, N + bw, bw)]


SLABS = [(0, 0, 9, 7), (9, 0, 7, 7), (0, 7, 6, 9), (6, 7, 10, 5), (6, 12, 10, 4)]
SLABS_B = [(0, 0, 6, 8), (6, 0, 10, 6), (6, 6, 10, 10), (0, 8, 6, 8)]
SLABS_C = [(0, 0, 8, 8), (8, 0, 8, 8), (0, 8, 8, 8), (8, 8, 8, 8)]
COBBLE = [(x + (2 if (y // 4) % 2 else 0), y, 4, 4) for y in range(0, 16, 4) for x in range(-4, 16, 4)]
SETTS = [(x, y, 4, 4) for y in range(0, 16, 4) for x in range(0, 16, 4)]


def rock(c, rng, v, strata=3, moss=None, cracks=2):
    y, x = np.mgrid[0:N, 0:N]
    c.h += 0.45 * vnoise(rng, 4) + 0.25 * vnoise(rng, 8)
    band = ((y + (vnoise(rng, 2) * 3).astype(int)) // max(1, N // strata)) % 2
    c.h += 0.25 * band; c.lv += band
    for _ in range(cracks + v):
        cx, cy = rng.integers(N), rng.integers(N)
        for k in range(rng.integers(3, 7)):
            c.h[cy % N, cx % N] = -0.4; c.lv[cy % N, cx % N] = 0
            cx += rng.integers(-1, 2); cy += 1
    if moss:
        m = vnoise(rng, 4) > 0.58
        c.rid[m] = moss; c.lv[m] = 2; c.h[m] += 0.2


def water(c, rng, v, crest_rid=None):
    c.h += 0.15 * vnoise(rng, 4)
    c.lv[vnoise(rng, 2) > 0.6] += 1
    for _ in range(5 + v):
        x, y = rng.integers(N), rng.integers(N); w = rng.integers(3, 6)
        c.blob(x, y, w, 1, 0.7, lv=3, round_=False)
        c.blob(x + 1, y + 1, w - 1, 1, 0.0, lv=1, round_=False)
    for _ in range(1 + v):
        x, y = rng.integers(N), rng.integers(N)
        c.blob(x, y, 2, 1, 0.9, rid=crest_rid, lv=4, flat=True, round_=False)


def planks(c, rng, v, plank_rid, gap_rid, width=4, vertical=True, nails=True):
    c.rid[:, :] = plank_rid
    for i in range(N // width):
        lv = 2 + int(rng.integers(-1, 2))
        grain = vnoise(rng, 8)
        for a in range(N):
            for b in range(width - 1):
                X, Y = (i * width + b, a) if vertical else (a, i * width + b)
                c.h[Y, X] = 0.6 + 0.25 * grain[Y, X]; c.lv[Y, X] = lv - (1 if grain[Y, X] < 0.3 else 0)
            X, Y = (i * width + width - 1, a) if vertical else (a, i * width + width - 1)
            c.h[Y, X] = 0.0; c.rid[Y, X] = gap_rid; c.lv[Y, X] = 1
        if nails:
            end = int(rng.integers(1, 3)) + v * 4
            X, Y = (i * width + 1, end % N) if vertical else (end % N, i * width + 1)
            c.blob(X, Y, 1, 1, 0.9, lv=3, round_=False)


def circuit(c, rng, v, line_rid, node_rid, step=8, traces=2, glow=True):
    """Panel seams every `step` px plus random traces with nodes. Lines and nodes are emissive."""
    for i in range(0, N, step):
        for k in range(N):
            for (X, Y) in ((i, k), (k, i)):
                c.h[Y, X] = -0.2; c.rid[Y, X] = line_rid; c.lv[Y, X] = 1
    for _ in range(traces + v // 2):
        x, y = int(rng.integers(N)), int(rng.integers(N)); horizontal = rng.random() < 0.5
        L = int(rng.integers(3, 8))
        for k in range(L):
            X, Y = ((x + k) % N, y) if horizontal else (x, (y + k) % N)
            c.rid[Y, X] = line_rid; c.lv[Y, X] = 3; c.flat[Y, X] = True; c.glow[Y, X] = glow
        X, Y = ((x + L) % N, y) if horizontal else (x, (y + L) % N)
        c.blob(X, Y, 2, 2, 0.6, rid=node_rid, lv=4, glow=glow, flat=True, round_=False)


# ---------------------------------------------------------------- light, snap and cleanup
def light(c, gain=2.0):
    hp = np.pad(c.h, 1, mode='wrap')
    dx = (hp[1:-1, 2:] - hp[1:-1, :-2]) / 2; dy = (hp[2:, 1:-1] - hp[:-2, 1:-1]) / 2
    n = np.stack([-dx * 2.2, -dy * 2.2, np.ones_like(dx)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    shade = (n @ LIGHT) / LIGHT[2]
    # cavities (below the local mean) lose a step: contact occlusion from the height field
    local = (np.roll(c.h, 1, 0) + np.roll(c.h, -1, 0) + np.roll(c.h, 1, 1) + np.roll(c.h, -1, 1)) / 4
    occl = (c.h < local - 0.18).astype(int)
    step = np.rint((shade - 1) * gain).astype(int) - occl
    return np.where(c.flat, c.lv, c.lv + step)


def clean(rid, lv, ramps):
    """Fold lone px (no 4-neighbour with the same colour) into the most common neighbour colour."""
    key = np.vectorize(lambda r, l: f'{r}:{l}')(rid, lv)
    out_r, out_l = rid.copy(), lv.copy()
    for y in range(N):
        for x in range(N):
            nb = [key[(y + dy) % N, (x + dx) % N] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))]
            if key[y, x] in nb: continue
            best = max(sorted(set(nb)), key=nb.count)  # sorted: ties resolve the same on every run
            if nb.count(best) >= 2:
                r, l = best.split(':'); out_r[y, x] = r; out_l[y, x] = int(l)
    return out_r, out_l


def render(c, ramps, clean_px=True):
    lv = light(c)
    rid = c.rid
    if clean_px: rid, lv = clean(rid, lv, ramps)
    img = np.zeros((N, N, 3), dtype=np.uint8); glow = np.zeros((N, N, 3), dtype=np.uint8)
    for y in range(N):
        for x in range(N):
            r = ramps[rid[y, x]]; col = r[int(np.clip(lv[y, x], 0, len(r) - 1))]
            img[y, x] = col
            if c.glow[y, x]: glow[y, x] = col
    return img, glow


# ---------------------------------------------------------------- the sheets
def sheet(cols, rows):
    return np.zeros((rows * N, cols * N, 3), dtype=np.uint8), np.zeros((rows * N, cols * N, 3), dtype=np.uint8)


def put(arrs, index, cell_img):
    img, glow = arrs; i = index - 1
    x, y = (i % 12) * N, (i // 12) * N
    img[y:y + N, x:x + N] = cell_img[0]; glow[y:y + N, x:x + N] = cell_img[1]


def make(arrs, index, ramps, base, seed, fn, *a, **k):
    for v in range(3):
        rng = np.random.default_rng(seed * 101 + v * 7 + index)
        c = Cell(base); fn(c, rng, v, *a, **k)
        put(arrs, index + v, render(c, ramps))


SHINOBI = {  # Konoha's warm leaf greens and packed earth; Amegakure's wet slate; Sunagakure's sandstone
    'leafGrass': ramp('#2f5a2c', '#3f7535', '#58913f', '#78ad4d', '#9cc865'),
    'leafDirt': ramp('#6b4a2f', '#8a6440', '#a77d52', '#c19866', '#d9b47c'),
    'leafPlaza': ramp('#86684a', '#a5845c', '#c3a06e', '#d8b884', '#ead09c'),
    'leafStone': ramp('#5b5855', '#77736c', '#958f84', '#b1aa9c', '#cbc4b2'),
    'leafCliff': ramp('#3b3b40', '#55545a', '#706d70', '#8e8a88', '#aaa49e'),
    'moss': ramp('#2c4a27', '#3d6432', '#527e3c', '#6d9a4a', '#8ab65e'),
    'rainGrass': ramp('#24403a', '#2f5249', '#3d655a', '#50796a', '#688f7d'),
    'rainRoad': ramp('#2d3138', '#3a3f47', '#4a5058', '#5d636b', '#727981'),
    'rainSlab': ramp('#3b424d', '#4b5361', '#5e6776', '#737c8b', '#8a93a0'),
    'rainJoint': ramp('#1b1f26', '#252a33', '#30363f', '#3c434c', '#49505a'),
    'puddle': ramp('#2b4a63', '#3a6380', '#5285a3', '#79aecb', '#a9d8ee'),
    'rainCliff': ramp('#20252c', '#2c323b', '#3a414b', '#4a525d', '#5d6671'),
    'sandGround': ramp('#a8743e', '#c48b4c', '#d9a35d', '#e8bb72', '#f3d18e'),
    'sandRoad': ramp('#93653a', '#ad7a46', '#c79255', '#dba965', '#ebc07a'),
    'sandSlab': ramp('#9b6a40', '#b8834f', '#d19d62', '#e4b676', '#f1cc8d'),
    'sandJoint': ramp('#6e4a2c', '#835937', '#986a42', '#ad7c4e', '#c08f5c'),
    'sandCliff': ramp('#7c4a2a', '#9a5d33', '#b6733f', '#cc8b4d', '#dea463'),
    'flower': ramp('#8a2f3c', '#b8434c', '#e0655d', '#f38f72', '#ffbf8c'),
    'pebble': ramp('#4f4a45', '#6c665e', '#8b8479', '#a9a193', '#c5bdad'),
    'water': ramp('#1d4a6b', '#245d84', '#2f739c', '#4791b7', '#72b6d3'),
    'foam': ramp('#9fd4e8', '#b9e3f1', '#d2eef7', '#e8f8fc', '#ffffff'),
    'bridge': ramp('#4f3523', '#6b4a30', '#8a613e', '#a87b50', '#c49563'),
    'gap': ramp('#1c120c', '#2a1c12', '#38261a', '#463222', '#543d2a'),
    'wall': ramp('#5c4636', '#7a5c45', '#987556', '#b38f6a', '#cba882'),
    'wallJoint': ramp('#2d231c', '#3c2f25', '#4b3b2f', '#5b4839', '#6b5544'),
    'emblem': ramp('#7a3428', '#9c4532', '#c05a3d', '#d9774c', '#eb9a63'),
}


def build_shinobi():
    R = SHINOBI; A = sheet(12, 4)
    # Konoha: lush tufted grass with red blossoms, rutted earth roads, packed-earth streets with set stones
    make(A, 1, R, 'leafGrass', 11, grass, tuft=7, flowers=3)
    make(A, 4, R, 'leafDirt', 12, dirt, pebbles=2)
    make(A, 7, R, 'leafPlaza', 13, lambda c, rng, v: (dirt(c, rng, v, pebbles=0),
         [c.blob(*map(int, rng.integers(0, 13, 2)), 4, 3, 0.9, rid='leafStone', lv=2) for _ in range(v)]))
    make(A, 10, R, 'leafCliff', 14, rock, strata=4, moss='moss')
    # Amegakure: dark wet grass, slick asphalt, concrete slabs holding mirror puddles
    make(A, 13, R, 'rainGrass', 21, grass, tuft=5, dry=0.25)
    make(A, 16, R, 'rainRoad', 22, lambda c, rng, v: (dirt(c, rng, v, pebbles=0),
         [c.blob(*map(int, rng.integers(0, 14, 2)), int(rng.integers(3, 6)), 2, 0.0, rid='puddle', lv=2, flat=True) for _ in range(1 + v)]))
    make(A, 19, R, 'rainSlab', 23, lambda c, rng, v: (stones(c, rng, v, [SLABS_C, SLABS, SLABS_B][v], 'rainSlab', 'rainJoint', jitter=0),
         [c.blob(*map(int, rng.integers(1, 12, 2)), 4, 2, 0.4, rid='puddle', lv=3, flat=True) for _ in range(v)]))
    make(A, 22, R, 'rainCliff', 24, rock, strata=6, cracks=3)
    # Sunagakure: wind-rippled sand, caravan tracks, big sandstone slabs, banded mesa rock
    make(A, 25, R, 'sandGround', 31, lambda c, rng, v: (c.h.__iadd__(0.3 * np.sin((np.mgrid[0:N, 0:N][0] + np.mgrid[0:N, 0:N][1] * 0.25) * np.pi / 4)),
         dirt(c, rng, v, pebbles=v, pebble_rid='sandJoint')))
    make(A, 28, R, 'sandRoad', 32, dirt, pebbles=1, pebble_rid='sandJoint')
    make(A, 31, R, 'sandSlab', 33, lambda c, rng, v: stones(c, rng, v, [SLABS, SLABS_B, SLABS_C][v], 'sandSlab', 'sandJoint', chip=1.0))
    make(A, 34, R, 'sandCliff', 34, rock, strata=5, cracks=1)
    # shared row: river, plank bridges, the Leaf wall's stone top, the Hokage forecourt's emblem paving
    make(A, 37, R, 'water', 41, water, crest_rid='foam')
    make(A, 40, R, 'bridge', 42, planks, 'bridge', 'gap', width=4, vertical=False)
    make(A, 43, R, 'wall', 43, stones, running_bond(8, 4), 'wall', 'wallJoint')
    make(A, 46, R, 'leafStone', 44, emblem_paving, 'leafStone', 'rainJoint', 'emblem')
    return A


def emblem_paving(c, rng, v, stone, joint, inlay):
    stones(c, rng, v, SLABS_C, stone, joint, jitter=0)
    # v0: a leaf spiral inlay in the cell's centre; v1/v2: plain slabs with a red border band
    if v == 0:
        for (x, y) in [(7, 4), (8, 4), (9, 5), (10, 6), (10, 7), (10, 8), (9, 9), (8, 10), (7, 10), (6, 9), (5, 8), (5, 7), (6, 6), (7, 6), (8, 7), (7, 8)]:
            c.blob(x, y, 1, 1, 0.75, rid=inlay, lv=2, round_=False)
    else:
        for k in range(N): c.blob(k, 0 if v == 1 else 15, 1, 1, 0.75, rid=inlay, lv=2, round_=False)


MARIA = {  # Wall Maria's temperate countryside; the frontier's wild grass; Marley's industrial grey
    'innerGrass': ramp('#365a2b', '#4a7435', '#5f8c40', '#7aa54f', '#9bbd68'),
    'lane': ramp('#5e4a36', '#7a6046', '#957656', '#ad8d68', '#c4a57d'),
    'cobble': ramp('#6a6358', '#857c6f', '#a19787', '#b9af9c', '#d0c6b1'),
    'cobbleJoint': ramp('#3a352e', '#4a443b', '#5a5348', '#6a6355', '#7a7262'),
    'granite': ramp('#4a4d52', '#62656a', '#7c7e81', '#979896', '#b2b1ab'),
    'wildGrass': ramp('#3f5a26', '#557531', '#6e8e3b', '#8ba64a', '#a8bd61'),
    'ruts': ramp('#574530', '#71593d', '#8b6e4c', '#a3855e', '#b99c72'),
    'flag': ramp('#6e6a5e', '#8a8576', '#a59f8d', '#bcb6a2', '#d2cbb5'),
    'flagJoint': ramp('#3b4a2c', '#4c5f37', '#5d7342', '#6e864e', '#80995b'),
    'mossRock': ramp('#3e4540', '#545c55', '#6c736a', '#868b80', '#a0a397'),
    'moss': SHINOBI['moss'],
    'marleyGrass': ramp('#5a5c3e', '#717449', '#8a8c56', '#a3a466', '#bbbb7c'),
    'gravel': ramp('#3e3f43', '#515257', '#66676b', '#7c7d80', '#939496'),
    'sett': ramp('#4d4f55', '#62656b', '#797c82', '#909399', '#a8abb0'),
    'settJoint': ramp('#25272b', '#303237', '#3b3e43', '#474a50', '#53565c'),
    'concrete': ramp('#55555a', '#6b6b70', '#828287', '#9a9a9d', '#b3b3b4'),
    'flower': ramp('#6f4a8f', '#8a63ad', '#a983c8', '#c7a6de', '#e3cbf0'),
    'pebble': SHINOBI['pebble'],
    'sea': ramp('#1c3d5a', '#234d70', '#2c5f86', '#3e779f', '#5d95b8'),
    'foam': SHINOBI['foam'], 'bridge': SHINOBI['bridge'], 'gap': SHINOBI['gap'],
    'wallMaria': ramp('#6f6658', '#8a8070', '#a59a88', '#bdb29e', '#d3c8b3'),
    'wallJoint': ramp('#38322a', '#463f35', '#544c40', '#62594b', '#706656'),
    'rail': ramp('#3a3c40', '#55585d', '#7a7e84', '#a3a8ae', '#cdd2d7'),
    'sleeper': ramp('#3a2a1e', '#4d3827', '#604631', '#73553b', '#866446'),
}


def rails(c, rng, v):
    gravel = 'gravel'; c.rid[:, :] = gravel; c.h += 0.3 * vnoise(rng, 8); c.lv[:, :] = 1
    for y in range(1, N, 5):
        for x in range(1, 15):
            c.h[y, x] = 0.6; c.rid[y, x] = 'sleeper'; c.lv[y, x] = 2
            c.h[(y + 1) % N, x] = 0.6; c.rid[(y + 1) % N, x] = 'sleeper'; c.lv[(y + 1) % N, x] = 2
    for x0 in (4, 11):
        for y in range(N):
            c.h[y, x0] = 1.0; c.rid[y, x0] = 'rail'; c.lv[y, x0] = 3


def build_maria():
    R = MARIA; A = sheet(12, 4)
    make(A, 1, R, 'innerGrass', 51, grass, tuft=6, flowers=3)
    make(A, 4, R, 'lane', 52, dirt, pebbles=4)
    make(A, 7, R, 'cobble', 53, stones, running_bond(8, 4), 'cobble', 'cobbleJoint', bevel=0.5)
    make(A, 10, R, 'granite', 54, rock, strata=3)
    make(A, 13, R, 'wildGrass', 61, grass, tuft=10, flowers=2, dry=0.3)
    make(A, 16, R, 'ruts', 62, dirt, pebbles=2)
    make(A, 19, R, 'flag', 63, stones, SLABS_B, 'flag', 'flagJoint', chip=2.0)
    make(A, 22, R, 'mossRock', 64, rock, strata=3, moss='moss')
    make(A, 25, R, 'marleyGrass', 71, grass, tuft=4, dry=0.35)
    make(A, 28, R, 'gravel', 72, dirt, pebbles=6, pebble_rid='sett')
    make(A, 31, R, 'sett', 73, stones, SETTS, 'sett', 'settJoint', jitter=1)
    make(A, 34, R, 'concrete', 74, rock, strata=8, cracks=4)
    make(A, 37, R, 'sea', 81, water, crest_rid='foam')
    make(A, 40, R, 'bridge', 82, planks, 'bridge', 'gap', width=4, vertical=False)
    make(A, 43, R, 'wallMaria', 83, stones, running_bond(8, 5, 4), 'wallMaria', 'wallJoint', bevel=0.9, chip=1.5)
    make(A, 46, R, 'gravel', 84, rails)
    return A


DIGITAL = {  # every district is the same idea, a lit panel grid, in its own colour and wear
    'bootGrass': ramp('#24513f', '#2f6a50', '#3d8562', '#52a174', '#70bd8a'),
    'bootPath': ramp('#4b6a78', '#5f8493', '#76a0ad', '#90bac4', '#addad9'),
    'glassTile': ramp('#2f6773', '#3d8290', '#509dab', '#6ab8c2', '#8ed4d6'),
    'cyan': ramp('#1f8fa3', '#2fb7c8', '#4ad9e2', '#83f1f2', '#c8fffb'),
    'dataBlock': ramp('#1a2e3d', '#233c4f', '#2e4c62', '#3b5e76', '#4c728a'),
    'woodsGrass': ramp('#17362b', '#1f4836', '#285b42', '#336f4f', '#41845e'),
    'woodsPath': ramp('#3d3a2f', '#4f4b3c', '#625d4a', '#77705a', '#8c846c'),
    'mossPanel': ramp('#234537', '#2d5845', '#386b53', '#457f63', '#559474'),
    'lime': ramp('#5c9e2a', '#79c232', '#9ae04a', '#c1f574', '#e6ffad'),
    'veinRock': ramp('#232a2c', '#30393b', '#3f4a4b', '#4f5c5b', '#62706d'),
    'rust': ramp('#4c3428', '#634333', '#7b5440', '#93684f', '#ab7e61'),
    'grate': ramp('#2c2f35', '#3a3e45', '#4a4f57', '#5c626b', '#707781'),
    'plate': ramp('#4a5059', '#5d646e', '#727a85', '#8a929c', '#a4abb4'),
    'amber': ramp('#a3561a', '#cf7322', '#f09a35', '#ffc35f', '#ffe39c'),
    'server': ramp('#1d2128', '#272c35', '#323944', '#3f4754', '#4e5866'),
    'void': ramp('#160f2a', '#1f1639', '#2a1e4a', '#37285d', '#463472'),
    'stream': ramp('#3b1e5c', '#552a80', '#7238a6', '#9550c9', '#bb76e6'),
    'magenta': ramp('#9c2b7c', '#c63c9d', '#ea5cbd', '#ff8ad5', '#ffc2ea'),
    'hex': ramp('#2b2148', '#382b5d', '#473873', '#58488a', '#6b5ba2'),
    'obsidian': ramp('#120d1c', '#1b1428', '#251c35', '#302545', '#3d3056'),
    'dataSea': ramp('#0f2147', '#142c5c', '#1b3a73', '#244b8c', '#3060a6'),
    'scan': ramp('#2e7fd1', '#45a0ee', '#6ec0ff', '#a3dcff', '#d8f1ff'),
    'lightBridge': ramp('#1d5a6a', '#27788a', '#3497aa', '#4cb6c4', '#71d2da'),
}


def build_digital():
    R = DIGITAL; A = sheet(12, 5)
    # Boot Village: bright meadow on a faint 8 px grid, glass paths, glowing glass plazas, data-block cliffs
    make(A, 1, R, 'bootGrass', 91, lambda c, rng, v: (grass(c, rng, v, tuft=5),
         circuit(c, rng, v, 'bootGrass', 'cyan', step=16, traces=0) if v == 2 else None))
    make(A, 4, R, 'bootPath', 92, lambda c, rng, v: stones(c, rng, v, SLABS_C, 'bootPath', 'cyan', jitter=0))
    make(A, 7, R, 'glassTile', 93, lambda c, rng, v: (stones(c, rng, v, SETTS if v == 1 else SLABS_C, 'glassTile', 'glassTile', jitter=0),
         circuit(c, rng, v, 'cyan', 'cyan', step=8, traces=1)))
    make(A, 10, R, 'dataBlock', 94, lambda c, rng, v: (stones(c, rng, v, running_bond(8, 4), 'dataBlock', 'server', jitter=1),
         circuit(c, rng, v, 'cyan', 'cyan', step=16, traces=1)))
    # Packet Woods: dark undergrowth with lime bit-flowers, root paths, mossy panels, rock with green veins
    make(A, 13, R, 'woodsGrass', 101, grass, tuft=9, flowers=4, accent_rid='lime')
    make(A, 16, R, 'woodsPath', 102, dirt, pebbles=2, pebble_rid='veinRock')
    make(A, 19, R, 'mossPanel', 103, lambda c, rng, v: (stones(c, rng, v, SLABS_C, 'mossPanel', 'woodsGrass', jitter=1),
         circuit(c, rng, v, 'lime', 'lime', step=16, traces=1)))
    make(A, 22, R, 'veinRock', 104, lambda c, rng, v: (rock(c, rng, v, strata=3), circuit(c, rng, v, 'veinRock', 'lime', step=16, traces=1)))
    # Stackworks: rusted deck plates, steel grates, riveted diamond plate, server stacks with amber LEDs
    make(A, 25, R, 'rust', 111, lambda c, rng, v: stones(c, rng, v, SLABS_C, 'rust', 'grate', jitter=1, chip=2.0))
    make(A, 28, R, 'grate', 112, lambda c, rng, v: planks(c, rng, v, 'grate', 'server', width=2, vertical=v != 1, nails=False))
    make(A, 31, R, 'plate', 113, lambda c, rng, v: (stones(c, rng, v, SLABS_C, 'plate', 'grate', jitter=0),
         [c.blob(x, y, 1, 1, 0.9, lv=4, round_=False) for x in (2, 13) for y in (2, 13)]))
    make(A, 34, R, 'server', 114, lambda c, rng, v: (stones(c, rng, v, running_bond(16, 4, 0), 'server', 'grate', jitter=0),
         [c.blob(int(rng.integers(2, 14)), 1 + 4 * k, 2, 1, 0.5, rid='amber', lv=3, glow=True, flat=True, round_=False) for k in range(4)]))
    # Core Spire: violet void, magenta data streams for roads, hex plazas, obsidian with neon cracks
    make(A, 37, R, 'void', 121, lambda c, rng, v: (c.h.__iadd__(0.2 * vnoise(rng, 4)),
         [c.blob(int(rng.integers(N)), int(rng.integers(N)), 1, 1, 0.5, rid='magenta', lv=3, glow=True, flat=True, round_=False) for _ in range(2 + v)]))
    make(A, 40, R, 'stream', 122, lambda c, rng, v: (c.h.__iadd__(0.2 * vnoise(rng, 8)), circuit(c, rng, v, 'magenta', 'magenta', step=16, traces=3)))
    make(A, 43, R, 'hex', 123, lambda c, rng, v: (stones(c, rng, v, [(x + (4 if (y // 4) % 2 else 0), y, 8, 4) for y in range(0, 16, 4) for x in range(-8, 16, 8)], 'hex', 'obsidian', jitter=1),
         circuit(c, rng, v, 'magenta', 'magenta', step=16, traces=v)))
    make(A, 46, R, 'obsidian', 124, lambda c, rng, v: (rock(c, rng, v, strata=2, cracks=0), circuit(c, rng, v, 'obsidian', 'magenta', step=16, traces=2)))
    # shared: a data sea of scanlines and a hard-light bridge
    make(A, 49, R, 'dataSea', 131, lambda c, rng, v: (water(c, rng, v, crest_rid='scan'),
         [c.blob(0, (3 + 5 * k + v * 2) % N, 16, 1, 0.3, rid='scan', lv=1, glow=True, flat=True, round_=False) for k in range(2)]))
    make(A, 52, R, 'lightBridge', 132, lambda c, rng, v: (planks(c, rng, v, 'lightBridge', 'dataSea', width=4, vertical=False, nails=False),
         circuit(c, rng, v, 'cyan', 'cyan', step=16, traces=0), [c.blob(k, 0, 1, 1, 0.8, rid='cyan', lv=4, glow=True, flat=True, round_=False) for k in range(N)]))
    return A


# Kenney Tiny Town's flat grass colour, used by its grass cells and inside its road and plaza edges.
KENNEY_GRASS = (132, 198, 105)
KENNEY_SHADE = (101, 165, 86)
REACH = {  # Verdant Reach: a bright, flowery starter meadow; town plazas in pale cut stone
    'grass': ramp('#4f8f43', '#65a64e', '#84c669', '#9fd97a', '#bfe896'),
    'flower': ramp('#c7466b', '#e4677f', '#ff8fa0', '#ffc0c6', '#fff0f0'),
    'stone': ramp('#8792a4', '#a3aebd', '#c0cbdc', '#d6dfec', '#eef3fa'),
    'joint': ramp('#4c5563', '#5f6878', '#727c8c', '#8690a0', '#9aa4b4'),
}
RIFT = {  # Crystalfront: deeper jungle green with cyan crystal shards; plazas of crystal-veined stone
    'grass': ramp('#1f5a43', '#2a7150', '#378a5d', '#4ba36d', '#68bd80'),
    'flower': ramp('#2f9cb4', '#45c0d4', '#6fe0ec', '#a9f3f8', '#e2ffff'),
    'stone': ramp('#5b6a80', '#72839b', '#8c9eb6', '#a8bace', '#c6d6e6'),
    'joint': ramp('#24303d', '#2f3d4c', '#3b4b5c', '#495a6c', '#58697c'),
}


def build_kenney(R, seed, shard=False):
    src = np.array(Image.open(os.path.join(ROOT, 'assets', 'verdant-tilemap.png')).convert('RGB'))
    out = src.copy(); glow = np.zeros_like(out)
    # one periodic grass field; every Kenney grass px takes the field's px at the same cell position
    grass_cells = []
    for v in range(3):
        rng = np.random.default_rng(seed + v)
        c = Cell('grass'); grass(c, rng, v, tuft=6, flowers=4 if not shard else 3, accent_rid='flower')
        if shard and v == 2:
            for (x, y) in ((4, 9), (11, 3)):
                c.blob(x, y, 2, 3, 1.2, rid='flower', lv=3, glow=True, round_=False)
        grass_cells.append(render(c, R))
    base = grass_cells[0][0]
    H, Wd = src.shape[:2]
    for cy in range(0, H, N):
        for cx in range(0, Wd, N):
            cell = src[cy:cy + N, cx:cx + N]
            mask = np.all(cell == KENNEY_GRASS, -1) | np.all(cell == KENNEY_SHADE, -1)
            out[cy:cy + N, cx:cx + N][mask] = base[mask]
    for v, (img, g) in enumerate(grass_cells):  # cells 1-3 are the plain grass variants
        out[0:N, v * N:(v + 1) * N] = img; glow[0:N, v * N:(v + 1) * N] = g
    for index, layout in ((44, SLABS_C), (110, SLABS)):
        rng = np.random.default_rng(seed + index)
        c = Cell('stone'); stones(c, rng, 0, layout, 'stone', 'joint', jitter=1, bevel=0.5)
        if index == 44:  # stepping stones set in grass: joints are grass
            c.rid[c.rid == 'joint'] = 'grass'; c.lv[c.rid == 'grass'] = 2
        img, g = render(c, R)
        i = index - 1; x, y = (i % 12) * N, (i // 12) * N
        out[y:y + N, x:x + N] = img; glow[y:y + N, x:x + N] = g
    return out, glow


SHEETS = {
    'shinobi-tiles.png': build_shinobi,
    'maria-tiles.png': build_maria,
    'digital-tiles.png': build_digital,
    'reach-tiles.png': lambda: build_kenney(REACH, 501),
    'rift-tiles.png': lambda: build_kenney(RIFT, 601, shard=True),
}


def main():
    built = {}
    for name, fn in SHEETS.items():
        img, glow = fn()
        Image.fromarray(img, 'RGB').save(os.path.join(ROOT, 'assets', name), optimize=True)
        if glow.any():
            Image.fromarray(glow, 'RGB').save(os.path.join(ROOT, 'assets', name.replace('.png', '-glow.png')), optimize=True)
        built[name] = img
        print('wrote assets/' + name, img.shape[1], 'x', img.shape[0], '(+ glow)' if glow.any() else '')
    if '--preview' in sys.argv:
        pad = 18; scale = 4
        H = sum(i.shape[0] * scale + pad for i in built.values())
        out = Image.new('RGB', (192 * scale, H), (24, 20, 32)); d = ImageDraw.Draw(out); y = 0
        for name, img in built.items():
            d.text((4, y + 3), name, fill=(255, 255, 255)); y += pad
            out.paste(Image.fromarray(img).resize((img.shape[1] * scale, img.shape[0] * scale), Image.NEAREST), (0, y))
            y += img.shape[0] * scale
        os.makedirs(os.path.join(ROOT, 'shots'), exist_ok=True)
        out.save(os.path.join(ROOT, 'shots', 'region-tiles-preview.png'))
        print('wrote shots/region-tiles-preview.png')


if __name__ == '__main__':
    main()
