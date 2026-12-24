#!/usr/bin/env python3
"""Draw the expansion areas' own large foes: the Lamp Road's (keys nk_*) here, the Late Round's (op_*) in tools/area_foes_sea.py. All of it is our own design.

Usage:  python3 tools/build_area_foes.py
Writes  assets/foes/<key>.png     one sheet per foe (rows = states, columns = frames, looking right)
        js/area_foe_data.js       plain data: cell size, bulk (how much larger than an ordinary foe), rows and timing

Every foe is a function that sets out shaded parts (ball, box, limb, poly) for one moment of one state. Each part is
painted at the final size in five flat tones with its own dark edge, and the finished picture gets a 1 px ink outline,
so nothing is scaled, blurred or filtered. js/area_foe_sprites.js registers the sheets. Godot: one SpriteFrames each.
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
OUT, DATA = ROOT / 'assets' / 'foes', ROOT / 'js' / 'area_foe_data.js'
INK = (28, 22, 34)
STATES = {'idle': (4, 230), 'walk': (4, 140), 'attack': (5, 95), 'hurt': (2, 140)}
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
    """The numbers every foe moves by: breath (-1..1), step (-1..1), reach (0..1 through an attack, -0.4 winding up), flinch."""
    n = STATES[state][0]; w = math.sin(TAU * i / n)
    return {'b': w if state == 'idle' else .4 * w, 's': w if state == 'walk' else 0, 'lift': abs(w) if state == 'walk' else 0,
            'a': [-.4, -.25, 1, .8, .3][i] if state == 'attack' else 0, 'h': [1, .5][i] if state == 'hurt' else 0, 'i': i, 'state': state}


# --------------------------------------------------------------------------------- the foes (drawn on 80 x 80, feet at row 77)
def breath(p, m):
    """The Second Breath: what a kiln breathed out. A pleated leather lung between two clay plates, with a hot clay mouth."""
    b, a, h = m['b'], m['a'], m['h']; x = 34 - 4 * a - 3 * h; w = 25 + 1.5 * b - 7 * max(0, a) - 5 * h + 4 * max(0, -a); top = 20 + 2 * h - b
    for s, f in ((-13, m['s']), (12, -m['s'])):
        p.limb([(x + s, 60), (x + s + f * 4, 72 - 2 * max(0, f))], 6, 6, '#8a5140'); p.ball(x + s + 2 + f * 4, 74 - 2 * max(0, f), 8, 3.6, '#a0644c')
    for i in range(7):                                            # pleats, lit from inside where they open
        y = 63 - i * (56 - top) / 6; r = w * (1 - .035 * (i - 2.5) ** 2 * .7)
        p.ball(x, y, r - 3, 4, '#ff8a3c', glow=True, edge=False); p.ball(x, y - 2.5, r, 4.6, '#7b4433' if i % 2 else '#8e5140')
    p.ball(x, top + 4, w * .74, 6.5, '#b87a5c'); p.ball(x, top + 1, w * .5, 4, '#cf9472'); p.limb([(x - 7, top), (x - 5, top - 9), (x + 6, top - 9), (x + 8, top)], 2, 2, '#4d3a40')
    for s in (-1, 1):                                             # rope straps for arms, with stones for fists
        sw = 5 * m['s'] * s; ex = x + s * (w + 4) + (13 * a if s > 0 else 4 * a) + sw; ey = 52 - 13 * max(0, a) + 8 * max(0, -a)
        p.limb([(x + s * w * .75, 31), (x + s * (w + 3), 41), (ex, ey)], 3.2, 2.6, '#cbab72'); p.ball(ex, ey + 2, 6, 5.4, '#77707e'); p.dot(ex - 2, ey, '#b7b0ba', 2)
    mx, my = x + 15 + 5 * a, 45
    p.limb([(x + 6, my), (mx + 9 + 4 * max(0, a), my)], 9, 11, '#b87a5c'); p.ball(mx + 10 + 4 * max(0, a), my, 6, 10, '#5a2c2a'); p.ball(mx + 11 + 4 * max(0, a), my, 4, 7, '#ff9a42', glow=True); p.ball(mx + 11 + 4 * max(0, a), my + 1, 2, 4, '#fff2b8', glow=True, edge=False)
    if a > .5:
        for k, (dx, dy) in enumerate(((7, -4), (9, 3), (6, 7))): p.ball(mx + 14 + dx, my + dy, 3.4 - k * .6, 2.6, '#ffc05c', glow=True)
    for s in (-1, 1): p.dot(x + 11 + s * 6, 28 + h, '#fff0b8' if not h else '#5a2c2a', 3, 1 if h else 3)
    p.line((x + 2, 26 + h), (x + 8, 25 - h), '#4d2a2a'); p.line((x + 14, 25 - h), (x + 20, 26 + h), '#4d2a2a')


def foreman(p, m):
    """The Foreman of Blank Pages: a tower of unpaid ledgers in a clerk's apron, one wet blot where a face was never filled in."""
    b, a, h, s = m['b'], m['a'], m['h'], m['s']; lean = 5 * a - 4 * h; paper, shade = '#efe4c8', '#d9c9a2'
    for i in range(3): p.poly([(20 + i * 13, 66), (33 + i * 13, 66), (30 + i * 13 + s * 3, 77 - (i % 2) * m['lift'] * 2), (24 + i * 13 + s * 3, 77 - ((i + 1) % 2) * m['lift'] * 2)], shade)
    for i, w in enumerate((38, 34, 36, 30, 32, 27, 29)):           # the pile, each book its own way round
        y = 65 - i * 6.2 - b * i * .12; x = 38 + math.sin(i * 2.3) * 2 + lean * i / 7 + s * math.sin(i) * 1.2
        c = ('#53637f', '#8a4a4a', '#5f7560')[i % 3]; p.box(x, y, w, 6.4, c, rot=.03 * math.sin(i * 1.9)); p.box(x + 2, y + .3, w - 3, 3.4, paper, edge=False, grad=.2)
    hx, hy = 40 + lean * 1.25, 17 - b + 3 * h
    p.poly([(30 + lean * .5, 36), (48 + lean * .5, 36), (52, 68), (28, 68)], '#2f3a55', grad=.3); p.line((31 + lean * .4, 45), (49 + lean * .4, 45), '#8794b4')
    p.box(39 + lean * .4, 53, 11, 8, '#26304a'); p.box(41 + lean * .4, 50, 5, 5, paper, edge=False)
    for i, (dx, dy, r) in enumerate(((-6, 3, -.32), (5, 2, .3), (0, 0, .05 * b))): p.box(hx + dx, hy + dy, 19, 23, shade if i < 2 else paper, rot=r + .1 * a, grad=.25)
    p.ball(hx + 1, hy, 6 + .5 * b, 6.4, '#2a2440', edge=False); p.ball(hx + 5, hy + 5, 2.4, 3, '#2a2440', edge=False); p.dot(hx + 1, hy + 9, '#2a2440', 2, 4 + (m['i'] % 3)); p.dot(hx + 2, hy - 3, '#9a8fd0', 2, 2)
    p.poly([(hx - 12, hy - 9), (hx + 12, hy - 11), (hx + 14, hy - 7), (hx - 12, hy - 5)], '#3f7a6a')      # an eyeshade
    for side in (-1, 1):                                          # paper-chain arms; the near one writes
        ax, ay = 39 + lean * .7 + side * 13, 34; reach = 15 * max(0, a) if side > 0 else 0; ex, ey = ax + side * 10 + reach + side * s * 3, 55 - 20 * max(0, a) * (side > 0) - 10 * max(0, -a) * (side > 0)
        for k in range(5): t = (k + .6) / 5; p.ball(ax + (ex - ax) * t + side * 5 * math.sin(t * 3), ay + (ey - ay) * t, 3.8, 3.4, paper if k % 2 else shade)
        if side > 0: p.limb([(ex - 5, ey + 9), (ex + 7, ey - 14)], 1.5, 2.4, '#6e4a35'); p.poly([(ex - 7, ey + 14), (ex - 7, ey + 7), (ex - 3, ey + 9)], '#2a2440'); p.ball(ex + 9, ey - 18, 3, 7, '#8fa2c8', rot=.4)
        p.ball(ex, ey, 4.4, 4, paper)
    if a > .5: p.limb([(56, 60), (66, 55), (76, 58)], 1.4, 3, '#2a2440')


def teacher(p, m):
    """Ichibei's Teacher: a broad old stair-walker in a patched rain cape, with a tall walking pole and a pack of mended sandals."""
    b, a, h, s = m['b'], m['a'], m['h'], m['s']; x = 36 + 5 * a - 4 * h; y = 1.2 * b + 3 * h + 2 * max(0, -a)
    for side, f in ((-1, s), (1, -s)):
        fx = x + side * 8 + f * 6 + (8 * max(0, a) if side > 0 else -4 * max(0, a)); p.limb([(x + side * 6, 54 + y), (fx, 71 - 2 * max(0, f))], 6.4, 4, '#4a5a4c'); p.limb([(fx, 66 - 2 * max(0, f)), (fx, 72 - 2 * max(0, f))], 3.4, 3, '#d8cdb0'); p.ball(fx + 2, 75 - 2 * max(0, f), 6, 2.2, '#c9a35c')
    p.box(x - 15, 34 + y, 15, 24, '#7a563c', rot=.1); [p.ball(x - 20 + k * 5, 47 + y + k % 2 * 2, 2.6, 5, '#d2b06a') for k in range(3)]      # the pack
    p.poly([(x - 11, 26 + y), (x + 11, 26 + y), (x + 16, 60 + y), (x - 15, 60 + y)], '#6b4a68'); p.poly([(x - 2, 28 + y), (x + 5, 28 + y), (x + 3, 58 + y)], '#d8cdb0', edge=False)
    p.box(x, 48 + y, 27, 5, '#c08a3e'); p.box(x - 7, 55 + y, 6, 5, '#8a6a86', edge=False)
    for k in range(9):                                            # a cape of reeds
        t = k / 8 - .5; p.limb([(x + t * 16, 24 + y), (x + t * 38 - s * 2, 43 + y + 3 * math.cos(t * 5))], 2.8, 2, '#a99a5a' if k % 2 else '#8d8148')
    hx, hy = x + 3 + 2 * a, 16 + y
    p.ball(hx, hy, 9, 9, '#c98f68'); p.ball(hx - 3, hy - 4, 8.5, 6, '#e6e4dc'); p.ball(hx - 8, hy - 11, 4, 3.6, '#e6e4dc'); p.box(hx - 6, hy - 8, 6, 2.4, '#b5583c')
    p.poly([(hx - 1, hy + 4), (hx + 10, hy + 3), (hx + 7, hy + 15), (hx + 3, hy + 17)], '#f0eee6'); p.dot(hx + 3, hy - 1, '#f0eee6', 6, 1); p.dot(hx + 4, hy + 1, '#241a22', 3, 1 if h or m['i'] == 3 else 2); p.ball(hx + 9.5, hy + 2, 2, 2, '#d49a72')
    ang = -.12 + 1.35 * max(0, a) - .5 * max(0, -a) + .08 * s; gx, gy = x + 19 + 8 * max(0, a), 42 + y - 4 * max(0, a); dx, dy = math.sin(ang), -math.cos(ang)
    p.limb([(gx - dx * 32, min(76, gy - dy * 32)), (gx + dx * 34, gy + dy * 34)], 1.9, 1.9, '#8a5f3c')
    for k in (18, 23, 28): p.box(gx + dx * k, gy + dy * k, 5, 2.6, '#d2b06a', rot=ang)
    p.limb([(x + 11, 31 + y), (x + 16, 38 + y), (gx, gy)], 5, 3.6, '#6b4a68'); p.ball(gx, gy, 3.8, 3.8, '#c98f68')
    if a > .5: [p.line((60 + k * 4, 30 + k * 3), (74, 50 + k * 5), '#f4ecd4') for k in range(3)]


def wickeater(p, m):
    """Wick-Eater: a soot-furred thing like a lantern that swallowed the others. Dead wicks for a mane, daylight for a mouth."""
    b, a, h, s = m['b'], m['a'], m['h'], m['s']; x, y = 38 + 5 * a - 3 * h, 45 - 2 * m['lift'] - b + 3 * h; r = 27 + b
    for k, f in ((-15, s), (-5, -s), (6, s), (16, -s)): p.limb([(x + k, 64), (x + k + f * 3, 74 - 2 * max(0, f))], 3.4, 2.6, '#2c2836'); p.ball(x + k + 2 + f * 3, 75 - 2 * max(0, f), 4, 2, '#4a4458')
    for k in range(9):                                            # the wicks it took
        t = -2.75 + k * .29; wx, wy = x + math.cos(t) * (r - 2), y + math.sin(t) * (r - 3); L = 9 + 3 * (k % 3); ex, ey = wx + math.cos(t) * L - s * 2, wy + math.sin(t) * L
        p.limb([(wx, wy), (ex, ey)], 3, 2.5, '#e9ddbd' if k % 2 else '#cdbd96'); p.line((ex, ey), (ex + math.cos(t) * 3, ey + math.sin(t) * 3), '#1e1a24')
        if k in (2, 6) or a > .5: p.ball(ex + math.cos(t) * 3, ey - 3, 2, 3.2, '#ffb347', glow=True)
    p.ball(x, y - 6, r * .8, r * .72, '#38323f'); p.ball(x, y + 5, r, r * .68, '#38323f', edge=False)
    for k in range(15): t = math.pi * (k + .5) / 15; qx, qy = x + math.cos(t) * (r - 2), y + 5 + math.sin(t) * r * .62; p.poly([(qx - 3.4, qy - 3), (qx + 3.4, qy - 3), (qx + math.cos(t) * 5 - s, qy + 5)], '#4a4356' if k % 2 else '#38323f', edge=False)
    for k in range(26): t = k * 2.4; q = r * (.5 + .45 * (k % 5) / 5); p.dot(x + math.cos(t) * q, y + 3 + math.sin(t) * q * .7, '#5d5368', 1, 3)
    op = 9 + 1.5 * b + 9 * max(0, a) - 5 * max(0, -a) - 4 * h; my = y + 6
    p.ball(x + 5, my, 19, op + 2.5, '#8a3b34'); p.ball(x + 5, my, 17, op, '#ffb545', glow=True); p.ball(x + 6, my + 1, 12, op * .7, '#ffe48c', glow=True, edge=False); p.ball(x + 7, my + 1, 6.5, op * .42, '#fffbe6', glow=True, edge=False)
    for e in (-5, 13): p.ball(x + e, y - 13 - op * .3, 4.6, 5 if not h else 1.4, '#cfe0ea', glow=True); p.dot(x + e + 1, y - 15 - op * .3, '#1e1a24', 2, 1 if h else 5)
    for e in (-1, 1): p.limb([(x + 4 + e * 3, y - 20 - op * .3), (x + 4 + e * 9, y - 28 - op * .3), (x + 4 + e * 15, y - 27 - op * .3 + b)], 1.6, 1, '#7a6f86')
    if a > .5: [p.ball(68 + k * 5, my - 6 + k * 6, 2.4, 2.4, '#ffe48c', glow=True) for k in range(3)]


def longnote(p, m):
    """The Long Note: a snow-coated herd beast with no face to speak of, only one great curled horn that it breathes through."""
    b, a, h, s = m['b'], m['a'], m['h'], m['s']; x, y = 31 + 4 * a - 3 * h, 42 - b + 2 * h
    for k, f in ((-15, s), (-6, -s), (9, -s), (17, s)): p.limb([(x + k, 55), (x + k + f * 5, 73 - 3 * max(0, f))], 5, 3.6, '#7f8ca8' if k in (-6, 17) else '#9dabc4'); p.ball(x + k + 1 + f * 5, 75 - 3 * max(0, f), 4.6, 2.4, '#3c4258')
    p.limb([(x - 22, 40), (x - 28, 48 + 2 * b)], 4, 2, '#b8c6dc'); p.ball(x, y, 25, 17 + b, '#c4d2e6'); p.ball(x + 12, y - 7, 15, 15, '#d6e2f2')
    for k in range(11):                                           # a coat hung with ice
        t = k / 10; fx = x - 23 + t * 44; p.poly([(fx - 4, y + 7), (fx + 4, y + 7), (fx - s * 2 + (k % 2), y + 22 + 3 * math.sin(k * 1.7))], '#dce8f6' if k % 2 else '#aebdd6', grad=.8)
    for k in range(8): p.poly([(x - 18 + k * 5, y - 10 - 4 * math.sin(k * .45)), (x - 13 + k * 5, y - 10 - 4 * math.sin(k * .45)), (x - 18 + k * 5, y - 18 - 5 * math.sin(k * .45))], '#f2f8ff')
    hx, hy = x + 24 + 3 * a, y - 6 - 5 * max(0, a) + 4 * max(0, -a) + 3 * h
    p.ball(hx, hy, 9.5, 10, '#aebdd6'); p.ball(hx + 1, hy - 5, 9, 6, '#f2f8ff')
    pts = [(hx + 3, hy + 6), (hx + 13, hy + 12), (hx + 19, hy + 2), (hx + 13, hy - 12), (hx + 1, hy - 19), (hx - 11, hy - 24)]      # the horn: out, round and up
    p.limb(pts, 3, 7.4, '#c89a55')
    for q in range(1, 5): p.ball(*[(pts[q][k] * .6 + pts[q + 1][k] * .4) for k in (0, 1)], 2.2 + q * .95, 1.6, '#7a5230', rot=(.9, 2.2, .7, .35)[q - 1], edge=False)
    bx, by = pts[-1]; p.ball(bx - 1, by - 1, 6, 9.6, '#e4bd78', rot=.4); p.ball(bx - 2.4, by - 1.6, 3.8, 7, '#4a2f2a', rot=.4)
    for e in (-2, 5): p.dot(hx + e, hy - 1, '#27304a', 2, 1 if h or m['i'] == 3 else 3); p.dot(hx + e, hy - 1, '#9fd4ff')
    if m['a'] > .5:
        for k in (8, 13): t = np.hypot(p.x - bx, p.y - by); q = (np.abs(t - k) < 1) & (p.x < bx + 2) & (p.y < by + 6); p.paint(q, np.ones_like(t), '#cfeaff', glow=True, edge=False)


def below(p, m):
    """The One Below the Stair: a very old patience, grown over with salt. Steps run up its back; the sea shows through the cracks."""
    b, a, h, s = m['b'], m['a'], m['h'], m['s']; x, y = 38 + 3 * a - 3 * h, -b + 3 * h; salt, dark, sea = '#dcc4c8', '#6f6078', '#58d6d8'
    for k, f in ((-14, s), (15, -s)): p.poly([(x + k - 9, 60), (x + k + 9, 60), (x + k + 11 + f * 3, 77 - 2 * max(0, f)), (x + k - 10 + f * 3, 77 - 2 * max(0, f))], '#8a7890')
    p.ball(x, 47 + y, 28, 23, dark); p.ball(x - 2, 33 + y, 25, 17, '#86748e')
    for k in range(5): p.box(x - 27 + k * 5.4, 34 - k * 5.6 + y, 13, 6, ('#b79fae', salt)[k % 2], grad=.7)                   # the stair on its back
    for k, (dx, dy, H, w) in enumerate(((-8, 14, 15, 5), (2, 11, 20, 6), (12, 13, 16, 5), (21, 19, 12, 5))): p.poly([(x + dx - w, dy + 10 + y), (x + dx - w * .5, dy - H * .35 + y), (x + dx + 1, dy - H * .62 + y), (x + dx + w, dy + 10 + y)], '#f4e2e2' if k % 2 else '#e8b8b8', grad=1.1)
    for pts in ([(x - 14, 48), (x - 8, 54), (x - 10, 62)], [(x + 6, 52), (x + 11, 57), (x + 8, 66)], [(x - 2, 60), (x + 2, 65)]): p.limb([(q, r + y) for q, r in pts], 1.4 + .3 * b, 1, sea, glow=True)
    hx, hy = x + 3 + 3 * a, 36 + y + 2 * h
    p.ball(hx, hy, 16, 12, '#9a869c'); p.poly([(hx - 17, hy - 4), (hx + 1, hy - 10), (hx + 18, hy - 4), (hx + 15, hy), (hx - 14, hy)], salt)
    for e in (-6, 7): p.ball(hx + e, hy + 3, 3.4, 1.2 if h else 2.8, '#2c2440', edge=False); p.dot(hx + e - 1, hy + 2, sea, 3, 1 if h else 2)
    for k in range(6): p.limb([(hx - 11 + k * 4.6, hy + 8), (hx - 11 + k * 4.6 + s, hy + 17 + 3 * (k % 2) + b)], 2.2, 1.3, '#f0e4e2')    # a beard of salt
    for side in (-1, 1):
        up = max(0, a) if side > 0 else 0; ex, ey = x + side * 29 + 9 * up - (4 if side > 0 else 0), 66 - 30 * max(0, -a) * (side > 0) - 6 * up + side * 3 * s
        p.limb([(x + side * 22, 36 + y), (x + side * 31, 50 + y - 8 * max(0, -a) * (side > 0)), (ex, ey)], 8, 6.4, '#86748e'); p.ball(ex, ey + 2, 8.6, 7, '#a08ca4'); p.poly([(ex - 7, ey), (ex - 2, ey - 9), (ex + 3, ey - 3), (ex + 7, ey - 7), (ex + 8, ey + 1)], '#f4e2e2')
    if a > .5: [p.poly([(60 + k * 6, 77), (64 + k * 6, 77 - 12 + k * 3), (67 + k * 6, 77)], '#bff4f2', glow=True) for k in range(3)]


# --------------------------------------------------------------------------------- smaller foes (drawn on 56 x 56, feet at row 52)
def straw_body(p, m, coat, hat):
    b, a, h, s = m['b'], m['a'], m['h'], m['s']; x, y = 27 + 3 * a - 2 * h, -b * .8 + 2 * h - 1.6 * m['lift']; straw = '#e0bc62'
    p.limb([(x, 40), (x, 52)], 1.8, 1.8, '#7a5538')
    for f, k in ((s, -4), (-s, 4)): p.limb([(x + k, 40 + y), (x + k + 3 * f, 50 - max(0, f) * 2)], 3.4, 2.4, '#5b6a8c'); [p.line((x + k + 3 * f, 49), (x + k + 3 * f + q, 52), straw) for q in (-3, -1, 1, 3)]
    p.poly([(x - 9, 21 + y), (x + 9, 21 + y), (x + 11, 42 + y), (x - 11, 42 + y)], coat); p.box(x - 4, 36 + y, 6, 6, '#d8895a', rot=.15); p.box(x + 5, 29 + y, 4, 5, '#7da0a8', rot=-.1); p.box(x, 41 + y, 22, 2.6, '#cbab72')
    for side in (-1, 1):
        up = a if side > 0 else 0; ex, ey = x + side * (17 + 4 * max(0, up)), 25 + y - 7 * up + 2 * s * side; p.limb([(x + side * 7, 24 + y), (ex, ey)], 4.2, 3.6, coat)
        for q in (-.7, -.2, .3, .8): p.line((ex, ey), (ex + side * 5, ey + q * 6), straw)
    p.ball(x + 1, 13 + y, 8.5, 8, '#d9c79c'); p.limb([(x - 6, 20 + y), (x + 8, 20 + y)], 1.6, 1.6, '#b5583c' if hat else '#4f7a5a')
    for q in range(7): p.line((x - 6 + q * 2, 20 + y), (x - 8 + q * 2.6, 25 + y + q % 2), straw)
    p.dot(x + 1, 13 + y, '#2a2028', 2, 1 if h else 3); p.dot(x + 6, 13 + y, '#2a2028', 2, 1 if h else 3); p.line((x + 1, 18 + y), (x + 7, 18 + y - (1 if a <= 0 else -1)), '#7a4a3a')
    return x, y, straw


def scarecrow(p, m):
    """The Extra Scarecrow: patched, polite, holding its breath under a hat far too wide for it."""
    x, y, straw = straw_body(p, m, '#7c6a94', True)
    for e in (-3, 9): p.ball(x + e, 16.5 + y, 1.8, 1.3, '#e08a78', edge=False)
    p.ball(x + 1, 7 + y, 17, 3.8, '#c99a48'); p.poly([(x - 8, 7 + y), (x + 10, 7 + y), (x + 4, -1 + y + 2), (x - 1, -1 + y + 2)], '#deb565'); p.box(x + 1, 6 + y, 18, 2, '#4f7a8a', edge=False)
    p.limb([(x + 12, 4 + y), (x + 17, -1 + y + 2)], 1.4, 1, '#6fa052')


def straw(p, m):
    """A Straw Hand: the plain working sort. No hat, a tuft, and a bean pole."""
    x, y, c = straw_body(p, m, '#6f8a5a', False)
    for q in range(-5, 6, 2): p.limb([(x + 1 + q * .5, 7 + y), (x + 1 + q * 1.4, 1 + y + abs(q) * .5)], 1.6, .9, c)
    gx, gy = x + 19 + 4 * max(0, m['a']), 25 + y - 7 * m['a']; p.limb([(gx - 2, 50 - 6 * max(0, m['a'])), (gx + 3 + 4 * max(0, m['a']), gy - 20)], 1.4, 1.2, '#8a5f3c'); p.limb([(gx + 1, gy - 8), (gx + 5, gy - 13)], 1.6, 1, '#6fa052')


def boar(p, m):
    """A Thorn-Coat Boar: round, proud and wearing the hedge it came through, with a bean pod in its mouth."""
    b, a, h, s = m['b'], m['a'], m['h'], m['s']; x, y = 24 + 5 * a - 2 * h, 33 - b * .8 + 1.5 * h - m['lift']
    for k, f in ((-11, s), (-4, -s), (7, s), (13, -s)): p.limb([(x + k, 41), (x + k + f * 4, 50 - 2 * max(0, f))], 3.4, 2.4, '#5a4038'); p.ball(x + k + .5 + f * 4, 51.5 - 2 * max(0, f), 2.8, 1.6, '#2e2428')
    p.limb([(x - 17, y - 3), (x - 22, y - 8 - b), (x - 20, y - 12 - b)], 1.6, 1.2, '#7a5444'); p.ball(x, y, 18, 12.5, '#7a5444'); p.ball(x + 1, y + 5, 14, 6.5, '#a07a5e', edge=False)
    for k in range(9): t = -2.9 + k * .27; qx, qy = x - 1 + math.cos(t) * 15, y - 1 + math.sin(t) * 11; p.poly([(qx - 3, qy + 2), (qx + 3, qy + 2), (qx + math.cos(t) * 7 - 1, qy + math.sin(t) * 9)], '#5e4a34' if k % 3 else '#86694a', grad=.8)
    for dx, dy in ((-10, -6), (1, -9)): p.ball(x + dx, y + dy, 3, 2, '#6a8a4c')
    p.limb([(x - 15, y - 3), (x - 6, y - 8), (x + 4, y - 7), (x + 10, y - 9)], 1.3, 1, '#6b4f38')
    p.dot(x - 5, y - 10, '#c8504a', 2, 2); p.dot(x + 6, y - 9, '#c8504a', 2, 2)
    hx, hy = x + 16 + 2 * a, y + 1 + 3 * max(0, a) - 3 * max(0, -a)
    p.ball(hx, hy, 9.5, 9, '#8a6250'); p.poly([(hx - 7, hy - 6), (hx - 1, hy - 8), (hx - 6, hy - 14)], '#6a4638'); p.ball(hx + 8, hy + 3, 5.4, 4.6, '#c08a72'); p.ball(hx + 12, hy + 3, 2.2, 3.4, '#d8a48c')
    p.dot(hx + 12, hy + 1, '#4a2a2a', 1, 2); p.dot(hx + 12, hy + 4, '#4a2a2a', 1, 2); p.dot(hx + 2, hy - 3, '#1e1a24', 2, 1 if h else 3); p.dot(hx + 2, hy - 3, '#ffffff')
    p.limb([(hx + 5, hy + 7), (hx + 9, hy + 6), (hx + 10, hy + 1)], 1.6, .9, '#f4ecd4'); p.limb([(hx + 1, hy + 9), (hx + 7, hy + 10), (hx + 13, hy + 8.5)], 1.7, 1.4, '#7cb850')


B, L = (96, (10, 18)), (64, (6, 11))  # cell, and where the drawing starts in it: large foes and smaller ones
FOES = {  # key: (drawing, cell, start, bulk). Bulk is how many times larger than an ordinary foe the cell stands, in the world and in battle.
    'nk_breath': (breath, *B, 1.5), 'nk_foreman': (foreman, *B, 1.5), 'nk_teacher': (teacher, *B, 1.35), 'nk_wickeater': (wickeater, *B, 1.5),
    'nk_longnote': (longnote, *B, 1.65), 'nk_below': (below, *B, 1.95), 'nk_scarecrow': (scarecrow, *L, 1.4), 'nk_straw': (straw, *L, 1.25), 'nk_boar': (boar, *L, 1.25),
}

from area_foes_sea import FOES as SEA  # noqa: E402  (the drawings of the next world)
FOES.update(SEA)


def main():
    OUT.mkdir(parents=True, exist_ok=True); data = {}
    for key, (draw, cell, shift, bulk) in FOES.items():
        sheet = Image.new('RGBA', (cell * max(n for n, _ in STATES.values()), cell * len(STATES)))
        for row, (state, (n, _)) in enumerate(STATES.items()):
            for i in range(n):
                p = Pic(cell, *shift); draw(p, pose(state, i)); sheet.paste(p.done(), (i * cell, row * cell))
        sheet.quantize(96, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(OUT / f'{key[3:]}.png', optimize=True)
        data[key] = {'sheet': f'assets/foes/{key[3:]}.png', 'cell': cell, 'bulk': bulk, 'states': {s: {'row': r, 'frames': n, 'ms': ms} for r, (s, (n, ms)) in enumerate(STATES.items())}}
    DATA.write_text('/* GENERATED by tools/build_area_foes.py: do not edit. The sheets of the expansion areas\' own large foes. */\n'
                    "(function (root) {\n  'use strict';\n  root.AVAreaFoeData = " + json.dumps(data) + ";\n  if (typeof module === 'object') module.exports = root.AVAreaFoeData;\n})(typeof window !== 'undefined' ? window : globalThis);\n")
    print(', '.join(f'{k} {(OUT / (k[3:] + ".png")).stat().st_size // 1024 + 1} KB' for k in data))


if __name__ == '__main__':
    main()
