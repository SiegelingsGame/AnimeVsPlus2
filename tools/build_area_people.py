#!/usr/bin/env python3
"""Draw the expansion areas' own residents who have a picture of their own (tools/area_people_sea.py). All of it is our own design.
Nobody here is ever fought: everyone you fight in these areas is one of the game's cards, with the art the card already has.

Usage:  python3 tools/build_area_people.py
Writes  assets/people/<key>.png   one sheet per person (rows = states, columns = frames, looking right)
        js/area_people_data.js       plain data: cell size, bulk (how much larger than an ordinary person), rows and timing

Every person is a function that sets out shaded parts (ball, box, limb, poly) for one moment of one state. Each part is
painted at the final size in five flat tones with its own dark edge, and the finished picture gets a 1 px ink outline,
so nothing is scaled, blurred or filtered. js/area_people_sprites.js registers the sheets. Godot: one SpriteFrames each.
Requires Pillow and numpy.
"""
import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parent.parent
OUT, DATA = ROOT / 'assets' / 'people', ROOT / 'js' / 'area_people_data.js'
INK = (28, 22, 34)
STATES = {'idle': (4, 230), 'walk': (4, 140)}
TAU = math.tau


def rgb(c):
    return np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float)


def ramp(c, glow=False):
    """Five tones of one colour: shadows lean blue-violet, lights lean warm. A glowing part keeps to its bright end."""
    c = rgb(c); cool, warm = np.array([38, 28, 66.]), np.array([255, 244, 214.])
    if glow:
        return [c * .86, c * .94, c, c + (warm - c) * .35, c + (warm - c) * .7]
    return [c * .42 + cool * .3, c * .68 + cool * .16, c, c + (warm - c) * .2, c + (warm - c) * .42]


class Pic:
    def __init__(self, n, ox=0, oy=0):
        """n: size of the cell. The drawing's own 0, 0 lies at ox, oy, so an attack has room to reach past the body."""
        self.n, self.ox, self.oy, self.px, self.on = n, ox, oy, np.zeros((n, n, 3)), np.zeros((n, n), bool)
        self.y, self.x = np.mgrid[0:n, 0:n] + .5; self.x -= ox; self.y -= oy

    def paint(self, mask, light, colour, glow=False, edge=True, tones=None):
        """light: -1 (away) to 1 (towards the upper left lamp), one value per pixel."""
        r = tones or ramp(colour, glow)
        if edge:  # the part's own dark edge, only where it lies over something already drawn
            m = np.pad(mask, 1); wide = m[:-2, 1:-1] | m[2:, 1:-1] | m[1:-1, :-2] | m[1:-1, 2:] | mask
            self.px[wide & self.on] = ramp(colour)[0] * .8
        band = np.digitize(light, [-.62, -.18, .38, .74])
        for i in range(5):
            self.px[mask & (band == i)] = np.clip(r[i], 0, 255)
        self.on |= mask

    def ball(self, x, y, rx, ry, c, rot=0, **k):
        ca, sa = math.cos(rot), math.sin(rot); dx, dy = self.x - x, self.y - y
        u, v = (dx * ca + dy * sa) / rx, (-dx * sa + dy * ca) / ry
        nx, ny = u * ca - v * sa, u * sa + v * ca
        self.paint(u * u + v * v <= 1, -(nx * .55 + ny * .9), c, **k)

    def poly(self, pts, c, shade=0., grad=.5, **k):
        """A flat piece with a soft light from its top edge down."""
        m = np.zeros((self.n, self.n), bool); q = pts[-1]
        for p in pts:
            if p[1] != q[1]:
                m ^= ((p[1] > self.y) != (q[1] > self.y)) & (self.x < (q[0] - p[0]) * (self.y - p[1]) / (q[1] - p[1]) + p[0])
            q = p
        ys = [p[1] for p in pts]; xs = [p[0] for p in pts]; h, w = max(1, max(ys) - min(ys)), max(1, max(xs) - min(xs))
        self.paint(m, shade + grad * (1 - 2 * (self.y - min(ys)) / h) * .7 - grad * (2 * (self.x - min(xs)) / w - 1) * .4, c, **k)

    def box(self, x, y, w, h, c, rot=0, **k):
        ca, sa = math.cos(rot), math.sin(rot)
        self.poly([(x + ca * a * w / 2 - sa * b * h / 2, y + sa * a * w / 2 + ca * b * h / 2) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], c, **k)

    def limb(self, pts, r0, r1, c, **k):
        """A round bar along points, r0 thick at the start and r1 at the end."""
        best, light = np.full((self.n, self.n), 9e9), np.zeros((self.n, self.n)); total = len(pts) - 1
        for i, (a, b) in enumerate(zip(pts, pts[1:])):
            dx, dy = b[0] - a[0], b[1] - a[1]; t = np.clip(((self.x - a[0]) * dx + (self.y - a[1]) * dy) / max(1e-6, dx * dx + dy * dy), 0, 1)
            ox, oy = self.x - a[0] - t * dx, self.y - a[1] - t * dy; r = r0 + (r1 - r0) * (i + t) / total; d = np.hypot(ox, oy) / r
            light = np.where(d < best, -(ox * .55 + oy * .9) / r, light); best = np.minimum(best, d)
        self.paint(best <= 1, light, c, **k)

    def dot(self, x, y, c, w=1, h=1):
        x, y = max(0, int(x) + self.ox), max(0, int(y) + self.oy); self.px[y:y + h, x:x + w] = rgb(c); self.on[y:y + h, x:x + w] = True

    def line(self, a, b, c):
        n = int(max(abs(b[0] - a[0]), abs(b[1] - a[1]))) + 1
        for i in range(n + 1):
            x, y = a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n
            self.dot(x, y, c)

    def done(self):
        m = np.pad(self.on, 1); ink = (m[:-2, 1:-1] | m[2:, 1:-1] | m[1:-1, :-2] | m[1:-1, 2:]) & ~self.on
        self.px[ink] = INK
        return Image.fromarray(np.dstack([self.px, (self.on | ink) * 255.]).round().astype('uint8'), 'RGBA')


def pose(state, i):
    """The numbers everybody moves by: breath (-1..1) and step (-1..1). Nobody reaches (a) or flinches (h): they do not fight."""
    n = STATES[state][0]; w = math.sin(TAU * i / n)
    return {'b': w if state == 'idle' else .4 * w, 's': w if state == 'walk' else 0, 'lift': abs(w) if state == 'walk' else 0,
            'a': 0, 'h': 0, 'i': i, 'state': state}


from area_people_sea import PEOPLE  # noqa: E402  (the drawings of the Late Round)


def main():
    OUT.mkdir(parents=True, exist_ok=True); data = {}
    for key, (draw, cell, shift, bulk) in PEOPLE.items():
        sheet = Image.new('RGBA', (cell * max(n for n, _ in STATES.values()), cell * len(STATES)))
        for row, (state, (n, _)) in enumerate(STATES.items()):
            for i in range(n):
                p = Pic(cell, *shift); draw(p, pose(state, i)); sheet.paste(p.done(), (i * cell, row * cell))
        sheet.quantize(96, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(OUT / f'{key[3:]}.png', optimize=True)
        data[key] = {'sheet': f'assets/people/{key[3:]}.png', 'cell': cell, 'bulk': bulk, 'states': {s: {'row': r, 'frames': n, 'ms': ms} for r, (s, (n, ms)) in enumerate(STATES.items())}}
    DATA.write_text('/* GENERATED by tools/build_area_people.py: do not edit. The sheets of the expansion areas\' own residents. */\n'
                    "(function (root) {\n  'use strict';\n  root.AVAreaPeopleData = " + json.dumps(data) + ";\n  if (typeof module === 'object') module.exports = root.AVAreaPeopleData;\n})(typeof window !== 'undefined' ? window : globalThis);\n")
    print(', '.join(f'{k} {(OUT / (k[3:] + ".png")).stat().st_size // 1024 + 1} KB' for k in data))


if __name__ == '__main__':
    main()
