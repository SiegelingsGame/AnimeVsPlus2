"""The Late Round's own foes and people (keys op_*), drawn with the parts of tools/build_area_foes.py, which writes the sheets.
All of it is our own design: none of these is, or stands in for, anybody in the series."""
import math

import numpy as np

SKIN, LINE = '#d9a07a', '#2a2433'


# ------------------------------------------------------------------ small (drawn on 56 x 56, feet at row 52)
def gull(p, m):
    """A Toll Gull: a stout white bird with a brass collar, a tuft that won’t lie down and somebody's sandwich."""
    b, a, h, s = m['b'], m['a'], m['h'], m['s']; x, y = 25 + 6 * a - 3 * h, 31 - b - 2 * m['lift'] - 3 * max(0, a) + 2 * h; flap = m['i'] % 2 * 5 if m['state'] != 'idle' else b * 2
    for f, k in ((s, -3), (-s, 5)): p.limb([(x + k, 41), (x + k + f * 3, 50 - 2 * max(0, f))], 1.5, 1.2, '#f0913c'); p.poly([(x + k + f * 3 - 2, 52), (x + k + f * 3 + 6, 52), (x + k + f * 3, 48)], '#f0913c')
    p.poly([(x - 14, y + 1), (x - 24, y + 1 - b), (x - 24, y + 6 - b), (x - 12, y + 7)], '#5b6478'); p.ball(x, y, 16, 12, '#f5f7f8'); p.ball(x + 2, y + 5, 11, 6, '#dfe6ec', edge=False)
    p.poly([(x - 4, y - 8), (x + 5, y - 2), (x - 6, y + 5 - flap), (x - 21, y - 2 - flap * 2), (x - 14, y - 7 - flap)], '#8d9aae', grad=.7); p.poly([(x - 13, y - 5 - flap), (x - 21, y - 2 - flap * 2), (x - 14, y + 1 - flap)], '#4d566a')
    hx, hy = x + 12 + 2 * a, y - 12 + 2 * max(0, a); p.ball(hx, hy, 8.5, 8.5, '#ffffff'); [p.dot(hx - 6 + k * 3, hy - 5 + k % 2 * 3, '#b9a58c', 2, 1) for k in range(4)]; [p.limb([(hx - 5 - k, hy - 7 + k * 2), (hx - 9 - k, hy - 11 + k * 3)], 1.2, .8, '#ffffff') for k in range(2)]; p.limb([(hx - 8, hy + 7), (hx + 5, hy + 8)], 2, 2, '#e6b048'); p.ball(hx, hy + 10, 2.4, 2.6, '#ffd56a')
    gape = 3 if a > .5 else 0; p.poly([(hx + 6, hy - 3 - gape), (hx + 18, hy + 1 - gape), (hx + 16, hy + 4 - gape), (hx + 6, hy + 2)], '#ffb03a'); p.poly([(hx + 6, hy + 2), (hx + 15, hy + 3 + gape), (hx + 6, hy + 5 + gape * .5)], '#e08a2a')
    if a <= .5: p.box(hx + 13, hy + 6, 9, 3, '#f0d6a0', rot=.2); p.box(hx + 13, hy + 7.5, 8, 1.5, '#7cb850', rot=.2, edge=False)
    p.line((hx, hy - 4), (hx + 5, hy - 2), LINE); p.dot(hx + 2, hy - 2, LINE, 2, 1 if h else 3)


def crab(p, m):
    """A Pinchpot: a red crab that got into a wicker pot to steal the bait and has decided to keep the pot."""
    b, a, h, s = m['b'], m['a'], m['h'], m['s']; x, y = 27 + 3 * a - 2 * h, 38 - b * .7 + 2 * h
    for side in (-1, 1):
        for k in range(3): f = (s if k % 2 else -s) * 2; p.limb([(x + side * 10, y + 2), (x + side * (17 + k * 2), y - 1 + k * 3), (x + side * (17 + k * 3) + f, 51)], 2, 1.2, '#c9473a')
    p.ball(x, y + 3, 16, 9, '#e2604c'); p.ball(x, y + 7, 12, 4, '#f7b49a', edge=False)
    p.poly([(x - 13, y), (x + 13, y), (x + 10, y - 20), (x - 10, y - 20)], '#c99a5a', grad=.8)
    for k in range(4): p.limb([(x - 13 + k * .7, y - 1 - k * 6), (x + 13 - k * .7, y - 1 - k * 6)], 1.3, 1.3, '#e2bd80' if k % 2 else '#a87840')
    for k in range(5): p.line((x - 10 + k * 5, y), (x - 8 + k * 4, y - 19), '#8a5f34')
    p.ball(x, y - 21, 9, 3, '#8a5f34'); p.ball(x, y - 21.5, 6, 1.6, '#3a2a22', edge=False); p.limb([(x + 3, y - 22), (x + 9, y - 28), (x + 13, y - 26)], 1, 1, '#e8dcc0')
    for e in (-4, 5): p.limb([(x + e, y + 1), (x + e, y - 6)], 1.4, 1.4, '#e2604c'); p.ball(x + e, y - 7, 3, 3.2, '#ffffff'); p.dot(x + e, y - 8, LINE, 2, 1 if h else 3)
    for side in (-1, 1):
        up = a if side > 0 else a * .3; ex, ey = x + side * (19 + 5 * max(0, up)) + (1 if side > 0 else 0), y - 7 - 5 * up - side * s * 2; p.limb([(x + side * 13, y + 2), (ex, ey + 4)], 2.6, 2.6, '#c9473a')
        p.ball(ex, ey, 6, 5.4, '#ef7560'); g = 1.5 if up > .5 else 4; p.poly([(ex - 5, ey - 2), (ex - 1.5, ey - 3), (ex - g, ey - 11)], '#ef7560'); p.poly([(ex + 1.5, ey - 3), (ex + 5, ey - 2), (ex + g, ey - 10)], '#c9473a')


def hand(p, m):
    """A Notice Hand: a collector in a long grey coat, with a rubber stamp the size of a mallet."""
    b, a, h, s = m['b'], m['a'], m['h'], m['s']; x, y = 25 + 4 * a - 3 * h, -b * .8 + 2 * h
    for f, k in ((s, -4), (-s, 4)): p.limb([(x + k, 38 + y), (x + k + 3 * f, 49 - 2 * max(0, f))], 3.2, 2.8, '#39405a'); p.ball(x + k + 1.5 + 3 * f, 50.5 - 2 * max(0, f), 4, 2, '#1f2130')
    p.poly([(x - 8, 20 + y), (x + 8, 20 + y), (x + 12, 45 + y), (x - 12 - s, 45 + y)], '#7b8598'); p.poly([(x + 1, 21 + y), (x + 7, 21 + y), (x + 6, 44 + y), (x + 2, 44 + y)], '#5f697e', edge=False)
    for k in range(3): p.dot(x + 4, 26 + y + k * 6, '#e6b048', 2, 2)
    p.limb([(x - 7, 23 + y), (x - 12, 31 + y), (x - 7, 36 + y)], 3.2, 2.8, '#6b758a'); p.box(x - 7, 36 + y, 9, 11, '#f4ead2', rot=-.15); p.line((x - 9, 34 + y), (x - 5, 33.4 + y), '#c8504a'); p.line((x - 9, 37 + y), (x - 6, 36.6 + y), LINE)
    p.ball(x + 1, 12 + y, 8, 8.4, SKIN); p.ball(x - 1, 6 + y, 8, 4.4, '#4a3b38'); p.poly([(x - 8, 6 + y), (x - 4, 5 + y), (x - 5, 15 + y), (x - 8, 14 + y)], '#4a3b38'); p.poly([(x - 8, 18 + y), (x + 9, 17 + y), (x + 9, 23 + y), (x - 8, 23 + y)], '#8d98ac')
    p.dot(x + 2, 11 + y, LINE, 2, 1 if h else 2); p.dot(x + 6, 11 + y, LINE, 2, 1 if h else 2); p.line((x + 1, 8 + y), (x + 4, 9 + y), LINE); p.line((x + 6, 9 + y), (x + 9, 8 + y), LINE); p.line((x + 2, 16 + y), (x + 6, 16 + y), '#8a4a3a')
    r = -.5 + 1.9 * max(0, a) - 1.1 * max(0, -a); gx, gy = x + 13 + 5 * max(0, a), 27 + y - 3 * a; dx, dy = math.sin(r + .4), -math.cos(r + .4)
    p.limb([(x + 7, 23 + y), (x + 11, 28 + y), (gx, gy)], 3.4, 2.8, '#7b8598'); p.limb([(gx - dx * 5, gy - dy * 5), (gx + dx * 14, gy + dy * 14)], 1.6, 1.6, '#8a5f3c'); p.box(gx + dx * 17, gy + dy * 17, 12, 7, '#a86a48', rot=r + .4); p.box(gx + dx * 21, gy + dy * 21, 13, 3, '#c8403a', rot=r + .4); p.ball(gx, gy, 2.8, 2.8, SKIN)


def puff(p, m):
    """A Clockhead: a dandelion that has pulled up its roots to come and tell you the time."""
    b, a, h, s = m['b'], m['a'], m['h'], m['s']; x, y = 27 + 3 * a - 2 * h, 1.5 * h; hx, hy = x + 2 + 4 * a + b, 18 + y - 2 * a
    for k, f in ((-6, s), (0, -s), (6, s)): p.limb([(x, 40), (x + k, 46), (x + k * 1.4 + f * 3, 51 - 1.5 * max(0, f))], 2.4, 1.3, '#9a7a4c')
    for side in (-1, 1): p.poly([(x, 40), (x + side * 8, 32 - 5 * a * (side > 0)), (x + side * (19 + 4 * max(0, a) * (side > 0)), 33 + s * side * 2 - 9 * a * (side > 0)), (x + side * 9, 41)], '#6f9a44' if side < 0 else '#86b552', grad=.8)
    p.limb([(x, 43), (x - 1, 34), (hx, hy + 8)], 3, 2.2, '#9cbc58')
    for k in range(20):
        t = k * math.tau / 20 + b * .05; r = (13.5 if k % 2 else 10.5) + 1.6 * max(0, a); p.line((hx, hy), (hx + math.cos(t) * r, hy + math.sin(t) * r), '#e2d8b4'); p.ball(hx + math.cos(t) * r, hy + math.sin(t) * r, 2.7, 2.7, '#ffffff' if k % 2 else '#f3ead0', edge=False)
    p.ball(hx, hy, 8.6, 8.4, '#fff8e2'); p.ball(hx + 1, hy + 1, 6, 5.6, '#f0dfae', edge=False)
    for e in (-2, 4): p.dot(hx + e, hy - 1, LINE, 2, 1 if h else 3)
    p.line((hx, hy + 5), (hx + 4, hy + (5 if a <= 0 else 4)), '#8a6a3a')
    if a > .5: [p.ball(46 + k * 5, 13 + k * 6 % 14, 2.4, 2.4, '#ffffff') for k in range(3)]


# ------------------------------------------------------------------ named (drawn on 80 x 80, feet at row 77)
def folk(p, m, coat, legs, boots, long=0, wide=0, high=0):
    """The body the round's people share: legs, boots and a coat. Returns where the head and the shoulders are."""
    b, a, h, s = m['b'], m['a'], m['h'], m['s']; x, y = 36 + 5 * a - 4 * h, b * .9 + 3 * h + 2 * max(0, -a)
    for f, k in ((s, -6), (-s, 7)):
        fx = x + k + 6 * f + (7 * max(0, a) if k > 0 else -4 * max(0, a)); p.limb([(x + k * .8, 52 + y), (fx, 71 - 3 * max(0, f))], 5.4 + wide * .1, 4.2, legs); p.ball(fx + 2, 74.5 - 3 * max(0, f), 6.4, 3, boots)
    p.poly([(x - 11 - wide * .5, 29 - high + y), (x + 11 + wide * .5, 29 - high + y), (x + 13 + wide, 56 + long + y), (x - 14 - wide - 2 * s, 56 + long + y)], coat)
    return x, y, x + 2 + 2 * a, 17 - high + y, 32 - high + y


def face(p, m, hx, hy, skin=SKIN, brow=LINE, frown=1, r=9.2):
    p.ball(hx, hy, r, r + .4, skin); p.ball(hx + r - .4, hy + 2, 2, 1.8, skin); shut = m['h'] or m['state'] == 'idle' and m['i'] == 3
    for e in (1, 6): p.dot(hx + e, hy - 1, LINE, 2, 1 if shut else 3)
    p.line((hx, hy - 4), (hx + 3, hy - 4 + frown), brow); p.line((hx + 5, hy - 4 + frown), (hx + 9, hy - 4), brow); p.line((hx + 2, hy + 5), (hx + 6, hy + 5 - (m['a'] > .5)), '#8a4538')


def arm(p, x0, y0, x1, y1, coat, r=4.6, skin=SKIN):
    p.limb([(x0, y0), ((x0 + x1) / 2 + (2 if x1 > x0 else -4), (y0 + y1) / 2 + 4), (x1, y1)], r, r - 1.4, coat); p.ball(x1, y1, 3.6, 3.5, skin)


def tuppence(p, m):
    """Tuppence Grieve, bosun: broad, sunburnt, sleeves rolled, with a belaying pin on a rope and freckles she blames on you."""
    a, s = m['a'], m['s']; x, y, hx, hy, sh = folk(p, m, '#7b8598', '#4a5472', '#6d4632', wide=3)
    p.poly([(x - 7, 29 + y), (x + 10, 29 + y), (x + 9, 50 + y), (x - 6, 50 + y)], '#f3efe2', edge=False); [p.line((x - 6, 34 + y + k * 5), (x + 9, 34 + y + k * 5), '#ff8f73') for k in range(4)]; p.box(x, 51 + y, 30, 4, '#6d4632'); p.box(x + 4, 51 + y, 6, 5, '#e6b048')
    arm(p, x - 13, sh, x - 20 - 2 * s, 50 + y, '#7b8598'); p.limb([(hx - 6, hy + 3), (hx - 13, hy + 12), (hx - 11, hy + 24)], 4, 2.4, '#d9793c'); p.ball(hx - 11, hy + 17, 3.4, 1.8, '#2fa3a8')
    face(p, m, hx, hy, '#e2a07c', '#a8522a'); p.ball(hx - 2, hy - 7, 10, 5.6, '#e88a48'); p.poly([(hx + 1, hy - 11), (hx + 11, hy - 8), (hx + 9, hy - 3), (hx + 3, hy - 6)], '#e88a48'); [p.dot(hx + q, hy + 2 + q % 2, '#b8623e') for q in (0, 3, 6, 8)]
    ex, ey = x + 20 + 9 * max(0, a) - 6 * max(0, -a), 44 + y - 6 * a - 14 * max(0, -a); arm(p, x + 13, sh, ex, ey, '#7b8598', 5.4)
    r = .2 + 1.3 * max(0, a) - .6 * max(0, -a); dx, dy = math.sin(r), -math.cos(r); p.limb([(ex - dx * 7, ey - dy * 7), (ex + dx * 6, ey + dy * 6), (ex + dx * 19, ey + dy * 19)], 1.8, 4.2, '#a8744a'); p.ball(ex, ey, 3.6, 3.6, '#e2a07c')
    p.limb([(ex - dx * 7, ey - dy * 7), (ex - 6, ey + 14), (x + 8, 58 + y)], 1.2, 1.2, '#d8bd88')


def halfprice(p, m):
    """Auntie Halfprice: as wide as her stall, in a coat that is all pockets, every one of them with a price on it."""
    a, s = m['a'], m['s']; x, y, hx, hy, sh = folk(p, m, '#8a3f6b', '#4b3a5c', '#e6b048', long=11, wide=9, high=-3)
    p.poly([(x - 5, 33 + y), (x + 9, 33 + y), (x + 13, 66 + y), (x - 5, 66 + y)], '#f0c86a', edge=False); [p.box(x + 4, 38 + y + k * 7, 15, 1.6, '#d8793c', edge=False) for k in range(4)]
    for k, (dx, dy, c) in enumerate(((-15, 42, '#2fa3a8'), (-17, 54, '#c8504a'), (17, 46, '#2fa3a8'), (19, 57, '#6f8fd0'))): p.box(x + dx, dy + y, 9, 8, c, rot=.06 * (k - 1)); p.poly([(x + dx + 1, dy + 3 + y), (x + dx + 6, dy + 3 + y), (x + dx + 6 + s, dy + 10 + y), (x + dx + 1 + s, dy + 10 + y)], '#fff4d8'); p.line((x + dx + 2, dy + 6 + y), (x + dx + 5, dy + 5 + y), '#c8403a')
    arm(p, x - 17, sh + 5, x - 22 - 6 * max(0, -a), 46 + y - 10 * max(0, -a), '#a04e7e', 6); p.ball(x - 23, 40 + y, 1, 1, '#a04e7e')
    face(p, m, hx, hy, '#b87850', '#3a2430', 0, 10.4); p.ball(hx - 1, hy - 7, 12, 6.6, '#2fa3a8'); p.poly([(hx - 11, hy - 6), (hx - 9, hy + 4), (hx - 16, hy + 10), (hx - 15, hy - 2)], '#2fa3a8'); [p.ball(hx - 7 + k * 5, hy - 8 + k % 2, 1.4, 1.4, '#ffd56a', edge=False) for k in range(4)]
    p.ball(hx - 7, hy + 7, 2.4, 2.8, '#ffc93f'); p.line((hx + 1, hy + 5), (hx + 8, hy + 3), '#fff4e0'); p.ball(hx + 3, hy + 10, 7, 2.4, '#a2653f', edge=False)
    ex, ey = x + 25 + 9 * max(0, a), 46 + y - 9 * a - 12 * max(0, -a); arm(p, x + 17, sh + 5, ex, ey, '#a04e7e', 6.4, '#b87850'); r = -.2 + 1.5 * max(0, a)
    dx, dy = math.sin(r), -math.cos(r); p.limb([(ex, ey), (ex + dx * 16, ey + dy * 16)], 1.8, 1.8, '#6d4632'); p.box(ex + dx * 17, ey + dy * 17, 20, 7, '#a8744a', rot=r)          # the hammer that says sold
    if a > .5: [p.ball(66 + k * 4, 70 - k * 9, 2.6, 2.6, '#ffd56a', glow=True) for k in range(3)]


def lou(p, m):
    """Ledger Lou, gunner: long, unhurried, a pencil behind the ear and a rifle as long as the ledge she sits on."""
    a, s = m['a'], m['s']; x, y, hx, hy, sh = folk(p, m, '#4a6a78', '#3a3f55', '#2a2433', long=10, high=4)
    p.poly([(x - 3, 25 + y), (x + 8, 25 + y), (x + 5, 46 + y), (x, 46 + y)], '#f0e6cf', edge=False); p.limb([(x - 10, 26 + y), (x + 8, 50 + y)], 1.8, 1.8, '#a8744a'); p.box(x - 12, 52 + y, 11, 13, '#c8504a', rot=.1); p.box(x - 11, 52 + y, 8, 10, '#f4ead2', rot=.1, edge=False); [p.line((x - 14, 48 + y + k * 3), (x - 8, 48.6 + y + k * 3), LINE) for k in range(3)]
    p.limb([(hx - 5, hy), (hx - 9, hy + 11), (hx - 6, hy + 21)], 5, 3, '#2b2a3a'); face(p, m, hx, hy, '#8f5f46', LINE, 0); p.ball(hx - 2, hy - 6, 10, 6, '#2b2a3a'); p.poly([(hx + 2, hy - 11), (hx + 11, hy - 7), (hx + 10, hy - 2), (hx + 6, hy - 5)], '#2b2a3a'); p.ball(hx - 9, hy + 1, 4.6, 5, '#2b2a3a'); p.dot(hx - 5, hy - 9, '#4c4a62', 5); p.limb([(hx - 9, hy + 1), (hx - 3, hy - 1)], 1, 1, '#ffc93f')
    up = -5 * max(0, a) - 3 * max(0, -a) + m['b'] * .5; gy = 40 + y + up; tilt = -.05 - .12 * max(0, -a) + (.1 if a == 1 else 0); back = 4 if a == 1 else 0
    q = lambda k, o=0: (x + 4 + k - back, gy + k * math.sin(tilt) + o)
    p.limb([q(-16, 5), q(-4, 1)], 4.4, 2.8, '#a8744a'); p.limb([q(-6), q(16)], 3, 2.6, '#8a5a3c'); p.limb([q(8, -1), q(38, -1)], 1.7, 1.5, '#6a7690'); p.box(*q(39, -1), 5, 5, '#8a96b0'); p.limb([q(-2, -5), q(9, -5)], 1.7, 1.7, '#d8a848')
    arm(p, x - 9, sh, *q(-1, 2), '#4a6a78', 4.4, '#8f5f46'); arm(p, x + 10, sh, *q(14, 2), '#5b8090', 4.6, '#8f5f46')
    if m['i'] == 2 and m['state'] == 'attack': p.ball(*q(43, -1), 6, 5, '#ffd56a', glow=True); p.ball(*q(43, -1), 3, 2.6, '#fffbe0', glow=True, edge=False)


def hush(p, m):
    """Hush Winterborn: a small person in a very large white coat, with an ice pike and one finger always at her lips."""
    a, h, s = m['a'], m['h'], m['s']; x, y, hx, hy, sh = folk(p, m, '#dfeaf4', '#5d7694', '#34506e', long=9, wide=4)
    for k in range(9): t = k / 8; p.ball(x - 17 + t * 35 - s, 66 + y + 1.5 * math.sin(k * 2.1), 4, 3.4, '#ffffff' if k % 2 else '#eaf2f9')
    p.limb([(x + 1, 32 + y), (x + 2, 62 + y)], 1.8, 1.8, '#ffffff', edge=False); [p.box(x + 1, 38 + y + k * 8, 7, 2.6, '#3f7fa8') for k in range(3)]; p.poly([(x - 14, 48 + y), (x - 5, 48 + y), (x - 6, 56 + y), (x - 14, 55 + y)], '#c6d8e8')
    p.ball(hx - 1, hy, 14, 14, '#ffffff'); p.ball(hx + 1, hy + 1, 11, 11, '#b9cfe2'); p.ball(hx + 3, hy + 2, 8.2, 8.6, '#eac1a4')
    for k in range(9): t = k * math.tau / 9; p.ball(hx + 1 + math.cos(t) * 11, hy + 1 + math.sin(t) * 11, 3.2, 3, '#ffffff' if k % 2 else '#eef5fb', edge=False)
    p.poly([(hx - 3, hy - 5), (hx + 10, hy - 6), (hx + 7, hy), (hx + 1, hy - 1)], '#7fd8d0', edge=False); [p.dot(hx + e, hy + 1, LINE, 2, 1 if h or m['i'] == 3 else 3) for e in (3, 8)]
    if a <= 0: arm(p, x + 13, sh, hx + 7, hy + 10, '#dfeaf4', 5, '#3f7fa8'); p.limb([(hx + 7, hy + 9), (hx + 7, hy + 4)], 1.5, 1.3, '#3f7fa8')
    gx, gy = x - 18 + (30 if a > 0 else 0) + 7 * max(0, a), 48 + y - 6 * max(0, a); r = .08 if a <= 0 else 1.35; dx, dy = math.sin(r), -math.cos(r)
    p.limb([(gx - dx * 24, gy - dy * 24), (gx + dx * 24, gy + dy * 24)], 1.8, 1.6, '#5d7694'); tx, ty = gx + dx * 24, gy + dy * 24; p.poly([(tx - dy * 5, ty + dx * 5), (tx + dx * 16, ty + dy * 16), (tx + dy * 5, ty - dx * 5)], '#9fe6ff', glow=True); arm(p, x + (13 if a > 0 else -13), sh, gx, gy, '#dfeaf4', 5, '#3f7fa8')
    if a > .5: [p.poly([(60 + k * 5, 58 + k * 6), (64 + k * 5, 52 + k * 6), (67 + k * 5, 60 + k * 6)], '#dff7ff', glow=True) for k in range(3)]


def arrears(p, m):
    """Madam Arrears: very tall and very straight, a coat the colour of rain, a pen in her hair and a sword as thin as a ruled line."""
    a, h, s = m['a'], m['h'], m['s']; x, y, hx, hy, sh = folk(p, m, '#6f7f99', '#2f3448', '#1f2130', long=13, wide=1, high=9)
    p.poly([(x - 12, 24 + y), (x - 4, 22 + y), (x - 9, 70 + y), (x - 23 - 4 * s - 5 * max(0, a), 72 + y)], '#8796b0'); p.poly([(x + 1, 22 + y), (x + 8, 22 + y), (x + 6, 48 + y), (x + 2, 48 + y)], '#f3f0ea', edge=False); p.poly([(x + 2, 23 + y), (x + 7, 23 + y), (x + 5, 42 + y)], '#a83a44'); p.box(x, 48 + y, 25, 3.6, '#2f3448'); p.box(x + 4, 48 + y, 5, 5, '#d8dce6')
    for k in range(4): p.line((x - 9 + k * 6, 54 + y), (x - 11 + k * 8, 67 + y), '#5b6a84')
    p.poly([(hx - 10, hy + 6), (hx - 13, hy + 17), (hx + 2, hy + 14)], '#8796b0'); p.poly([(hx + 5, hy + 12), (hx + 12, hy + 6), (hx + 12, hy + 16)], '#8796b0')
    face(p, m, hx, hy, '#efd2be', '#4a4358', 2, 8.4); p.ball(hx - 2, hy - 6, 9.4, 5.6, '#cfd3e0'); p.ball(hx - 8, hy - 12, 6.4, 6, '#dfe3ee'); p.poly([(hx - 10, hy - 4), (hx - 6, hy - 5), (hx - 7, hy + 6), (hx - 10, hy + 5)], '#cfd3e0'); p.limb([(hx - 12, hy - 8), (hx - 5, hy - 21)], .9, .9, '#e6b048'); p.dot(hx + 4, hy + 5, '#a83a44', 4)
    arm(p, x - 11, sh, x - 17, 45 + y, '#8796b0', 4.4, '#2f3448')
    ex, ey = x + 18 + 10 * max(0, a), 40 + y - 5 * a - 12 * max(0, -a); r = .5 + 1.1 * max(0, a) - 1.0 * max(0, -a); dx, dy = math.sin(r), -math.cos(r)
    p.limb([(ex, ey), (ex + dx * 40, ey + dy * 40)], 1.5, .8, '#eef4ff'); p.box(ex + dx * 4, ey + dy * 4, 9, 2.4, '#e6b048', rot=r); arm(p, x + 11, sh, ex, ey, '#7f8fab', 4.6, '#2f3448')
    if m['state'] == 'attack' and m['i'] in (2, 3): [p.line((46 + k * 3, 16 + k * 9), (78, 24 + k * 10), '#ffffff') for k in range(3)]


def nobody(p, m):
    """Nobody Much: a stooped old mapmaker in a smock that has met every colour, half of him still only pencilled in."""
    a, h, s = m['a'], m['h'], m['s']; x, y, hx, hy, sh = folk(p, m, '#f2ead6', '#8a7a66', '#6d5a49', long=6, wide=3, high=-4)
    for dx, dy, c, r in ((-8, 44, '#e2574c', 3), (3, 52, '#2fa3a8', 3.6), (9, 42, '#ffc93f', 2.6), (-4, 57, '#6f8fd0', 2.8), (10, 57, '#7cb850', 2.4), (-11, 53, '#ffc93f', 2)): p.ball(x + dx, dy + y, r, r * .8, c, edge=False)
    for k in range(5): p.line((x - 16 + k * 2, 40 + y + k * 5), (x - 11 + k * 2, 36 + y + k * 5), '#8c8296')
    face(p, m, hx, hy, '#dba884', '#f7f4ec', -1); p.ball(hx - 3, hy - 6, 9.4, 4.6, '#f7f4ec'); [p.ball(hx + ox, hy + oy, r, r, '#ffffff') for ox, oy, r in ((-10, 1, 4.4), (-8, -6, 4.6), (-2, -9, 4.2), (4, -8, 3))]; p.poly([(hx + 1, hy + 4), (hx + 10, hy + 4), (hx + 8, hy + 10), (hx + 3, hy + 11)], '#ffffff'); [p.ball(hx + e, hy, 3.2, 3.2, '#fff8e0') for e in (1.5, 7.5)]; [p.dot(hx + e, hy, LINE, 2, 1 if h else 2) for e in (1, 7)]
    arm(p, x - 13, sh + 3, x - 18, 47 + y, '#fff8e8'); p.ball(x - 21, 47 + y, 9, 6.4, '#b98a5c'); [p.ball(x - 26 + k * 4, 45 + y + k % 2 * 3, 1.8, 1.6, c, edge=False) for k, c in enumerate(('#e2574c', '#2fa3a8', '#ffc93f', '#6f8fd0'))]
    ex, ey = x + 19 + 10 * max(0, a), 44 + y - 8 * a - 12 * max(0, -a); r = .5 + .9 * max(0, a); dx, dy = math.sin(r), -math.cos(r); arm(p, x + 13, sh + 3, ex, ey, '#fff8e8', 5)
    p.limb([(ex - dx * 9, ey - dy * 9), (ex + dx * 16, ey + dy * 16)], 1.6, 1.8, '#a8744a'); p.ball(ex + dx * 19, ey + dy * 19, 3.2, 5.4, '#e2574c', rot=r)
    if a > .5: p.limb([(50, 24), (62, 30), (70, 44), (68, 60)], 1.4, 4, '#e2574c')


def lid(p, m):
    """The Lid: a pill-bug the size of a chapel that has been keeping a volcano's kettle shut. Seven plates, and all of them hot."""
    b, a, h, s = m['b'], m['a'], m['h'], m['s']; x, y = 36 + 5 * a - 3 * h, 1.6 * h - b - 3 * max(0, -a)
    for k in range(7): f = s if k % 2 else -s; q = x - 23 + k * 7.6; p.limb([(q, 58 + y), (q + 2, 66), (q + 1 + f * 3, 75 - 2 * max(0, f))], 3.2, 1.8, '#4a3a42')
    p.ball(x, 57 + y, 29, 11, '#ff8a3c', glow=True); p.ball(x + 2, 60 + y, 24, 6.5, '#ffd27a', glow=True, edge=False)
    for k in range(7):                                            # plates from the tail forward, each over the last
        t = math.pi * (1 - (k + .4) / 7.2); px, py = x + math.cos(t) * 21, 50 + y - math.sin(t) * 23; g = 1.5 + max(0, a) * 2 + b * .4
        p.ball(px - 1, py + 3, 12.5, 15 + g, '#ff7a35', rot=.9 * math.cos(t), glow=True, edge=False); p.ball(px, py, 12, 15.5, ('#6a5a68', '#7d6b78')[k % 2], rot=.9 * math.cos(t)); [p.ball(px + dx, py + dy, 1.5, 1.5, '#c9b2b0', edge=False) for dx, dy in ((-3, -7), (4, -6))]
    hx, hy = x + 26 + 4 * max(0, a), 53 + y + 3 * max(0, a); p.ball(hx, hy, 10, 11, '#8d7a86'); p.ball(hx + 2, hy + 6, 6.5, 4, '#ff9a4a' if a > 0 else '#54434c', glow=a > 0)
    for e in (-1, 6): p.ball(hx + e, hy - 3, 2.8, 1.2 if h else 3.2, '#ffe9b0', glow=True); p.dot(hx + e, hy - 4, LINE, 2, 1 if h else 3)
    for e in (0, 5): p.limb([(hx + e, hy - 9), (hx + e + 6, hy - 18 + b), (hx + e + 11, hy - 16 + 2 * b)], 1.7, 1, '#c9a0a0')
    for k in range(3): q = m['i'] * 2 + k * 5; p.ball(x - 13 + k * 13, 20 + y - q % 12, 4.4 - k * .5, 3.4, '#ffffff', edge=False)          # the steam it has been sitting on
    if a > .5: [p.poly([(70 + k * 4, 66 - k * 8), (79, 62 - k * 9), (71 + k * 4, 70 - k * 8)], '#ffd27a', glow=True) for k in range(3)]


def heron(p, m):
    """The Figurehead That Left: a carved blue heron with its paint half gone, a bracket still on its back and its anchor chain behind."""
    b, a, h, s = m['b'], m['a'], m['h'], m['s']; x, y = 30 + 4 * a - 3 * h, 1.6 * h - m['lift']; blue, pale, wood = '#3f78a8', '#d6e6ea', '#a8794c'
    for k, f in ((-3, s), (6, -s)): p.limb([(x + k, 52 + y), (x + k + 2 + f * 2, 62), (x + k - 1 + f * 5, 74 - 3 * max(0, f))], 2.6, 2, wood); [p.limb([(x + k - 1 + f * 5, 74 - 3 * max(0, f)), (x + k + q + f * 5, 76.5 - 3 * max(0, f))], 1.6, 1.1, '#c89a64') for q in (-5, 2, 8)]
    for k in range(7): p.ball(x - 15 - k * 2.4, 48 + y + k * 4.4 - (k > 4) * (k - 4) * 2, 2.8, 2.2, '#8a93a6' if k % 2 else '#5d677c', rot=.8 * (k % 2))
    p.poly([(x - 14, 40 + y), (x - 28, 47 + y - b), (x - 26, 52 + y - b), (x - 12, 52 + y)], '#2f5a84'); p.ball(x, 44 + y - b * .5, 18, 13, blue, rot=-.25); p.ball(x + 5, 49 + y - b * .5, 11, 7, pale, edge=False); lift = 13 * max(0, a) + 6 * max(0, -a)
    for k in range(5): p.poly([(x - 1 - k * 4, 35 + y - k * .6), (x + 6 - k * 4, 38 + y), (x - 6 - k * 5, 54 + y + k - lift * 1.4), (x - 13 - k * 4, 50 + y + k - lift * 1.2)], (blue, '#5b95c0', wood, '#2f5a84', '#5b95c0')[k], grad=.8)
    p.box(x - 9, 32 + y, 13, 5, '#6d5038', rot=-.3); p.box(x - 12, 28 + y, 4, 7, '#5d677c', rot=-.3)
    tip = (x + 25 + 13 * max(0, a), 19 + y + 17 * max(0, a) - 5 * max(0, -a) + b); neck = [(x + 10, 38 + y), (x + 20, 33 + y), (x + 14, 24 + y + 4 * max(0, a)), tip]; p.limb(neck, 6.4, 4.6, blue); [p.ball(n[0] + 2, n[1] + 2, 2.4, 2, pale, edge=False) for n in neck[:3]]
    hx, hy = tip; p.ball(hx, hy, 8, 6.6, pale); p.poly([(hx - 5, hy - 5), (hx + 3, hy - 5), (hx - 15, hy - 11 - b)], '#23344e'); p.poly([(hx - 5, hy - 2), (hx + 2, hy - 5), (hx - 14, hy - 4 - b)], '#23344e'); g = 2.4 if a > .5 else 0
    p.poly([(hx + 5, hy - 3 - g), (hx + 25, hy + 2 - g), (hx + 5, hy + 1)], '#e2a84a'); p.poly([(hx + 5, hy + 1), (hx + 22, hy + 3 + g), (hx + 5, hy + 4)], '#b9822f'); p.ball(hx + 2, hy - 1, 2.6, 1 if h else 2.8, '#ffd27a', glow=True); p.dot(hx + 2, hy - 2, LINE, 2, 1 if h else 2)
    for pts in (((x - 8, 42), (x + 4, 39)), ((x - 4, 50), (x + 9, 47)), ((x + 1, 54), (x + 7, 53))): p.line(*[(q, r + y) for q, r in pts], '#6d5038')


def snap(p, m):
    """Old Say-Again: a pistol shrimp, blind white, with every word ever said in the caves wound up in one enormous claw."""
    b, a, h, s = m['b'], m['a'], m['h'], m['s']; x, y = 30 + 3 * a - 4 * h, 1.6 * h - b * .8; shell, dim = '#eceaf6', '#b9b4d4'
    for k in range(5): f = s if k % 2 else -s; p.limb([(x - 13 + k * 6, 58 + y), (x - 11 + k * 7, 66), (x - 13 + k * 7.6 + f * 3, 75.5 - 2 * max(0, f))], 2.4, 1.3, dim)
    for q in (-6, 0, 6): p.poly([(x - 21, 62 + y), (x - 30, 68 + q + y), (x - 31, 72 + q * .8 + y), (x - 18, 67 + y)], '#8f88b8' if q else '#a79fd0')
    for k in range(6): t = k / 5; p.ball(x - 20 + t * 24, 62 - math.sin(t * 2.4) * 20 + y, 9 + t * 3.4, 9.6 + t * 2.4, shell if k % 2 else '#dcd8ee', rot=-.7 + t * .7); p.limb([(x - 21 + t * 24, 68 - math.sin(t * 2.4) * 18 + y), (x - 14 + t * 22, 70 - math.sin(t * 2.4) * 16 + y)], 1.4, 1.2, '#5cf0e6', glow=True, edge=False)
    hx, hy = x + 13, 40 + y; p.ball(hx, hy, 13, 11.5, shell); p.poly([(hx + 6, hy - 9), (hx + 22, hy - 13 - b), (hx + 11, hy - 3)], dim)
    for e, r in ((3, 2.6), (9, 2.2)): p.ball(hx + e, hy - 3, r, .9 if h else r, '#a79fd0'); p.dot(hx + e, hy - 4, '#ffffff')          # eyes that never needed to see
    for k in range(3): p.limb([(hx + 9, hy - 7), (hx + 15 + k * 3, hy - 21 - k * 3 + b), (hx + 6 - k * 9, hy - 33 + k * 3 + 2 * b)], 1.1, .8, '#ff9aa8' if k % 2 else '#ffc0b8')
    arm_ = (hx + 5 + 5 * max(0, a), hy + 14); p.limb([(hx + 2, hy + 8), arm_, (hx + 14 + 4 * max(0, a), hy + 13)], 3.6, 4.4, dim); cx, cy = hx + 23 + 5 * max(0, a), hy + 11 - 4 * max(0, -a); open_ = 13 if a < 0 else (7 if a == 0 else 0)
    p.ball(cx, cy + 2, 15, 9.6, '#ffb7a6'); p.ball(cx - 2, cy + 4, 11, 5, '#ffd8c8', edge=False); p.poly([(cx - 9, cy - 6), (cx - 2, cy - 9 - open_ * .6), (cx + 15, cy - 9 - open_), (cx + 18, cy - 4 - open_), (cx + 3, cy - 1)], '#ff8f86', grad=.9); p.ball(cx + 9, cy - 2, 3, 2.4, '#5cf0e6', glow=True)
    if m['state'] == 'attack' and m['i'] in (2, 3):
        for k in (9, 15, 21): t = np.hypot(p.x - cx - 13, p.y - cy); q = (np.abs(t - k) < 1.3) & (p.x > cx + 6); p.paint(q, np.ones_like(t), '#bffcf6', glow=True, edge=False)


def unclaimed(p, m):
    """The Unclaimed: the hermit crab at the end of the route, living in a lost mail boat, in charge of everything that never arrived."""
    b, a, h, s = m['b'], m['a'], m['h'], m['s']; x, y = 38 + 2 * a - 3 * h, 1.8 * h - b; pale, rose = '#f0dcd2', '#d99a96'
    for side in (-1, 1):
        for k in range(3): f = s if (k + side) % 2 else -s; p.limb([(x + side * 11, 58 + y), (x + side * (22 + k * 4), 54 + k * 4 + y), (x + side * (20 + k * 6) + f * 2, 76 - 2 * max(0, f))], 3.8, 2, rose if k % 2 else pale)
    p.poly([(x - 31, 27 + y), (x + 26, 20 + y), (x + 20, 50 + y), (x - 19, 55 + y)], '#5b7f86'); p.poly([(x - 29, 34 + y), (x + 25, 27 + y), (x + 24, 32 + y), (x - 27, 39 + y)], '#f2e6cc', edge=False); p.poly([(x - 34, 23 + y), (x + 30, 15 + y), (x + 29, 21 + y), (x - 33, 29 + y)], '#8a5f42')
    for k in range(4): p.line((x - 24 + k * 13, 41 - k * 1.4 + y), (x - 18 + k * 12, 53 - k + y), '#3f5f68')
    p.poly([(x + 5, 40 + y), (x + 15, 39 + y), (x + 12, 48 + y), (x + 6, 48 + y)], '#2c3a48'); p.limb([(x - 6, 22 + y), (x - 11 - b, 1 + y)], 2.2, 1.6, '#8a5f42'); p.poly([(x - 10, 3 + y), (x - 29, 12 + y + b), (x - 25, 17 + y + b), (x - 20, 15 + y), (x - 8, 20 + y)], '#e8d49a'); p.limb([(x + 14, 17 + y), (x + 16, 8 + y)], 1.6, 1.6, '#8a5f42'); p.ball(x + 16, 7 + y, 3.4, 3.6, '#ffe2a0', glow=True)
    for k in range(6): p.dot(x - 20 + k * 7, 34 - k * .9 + y, '#4a5a70', 3 if k % 2 else 4, 2)                       # what is left of the name on the bow
    p.ball(x + 2, 58 + y, 19, 13, pale); p.ball(x + 2, 64 + y, 14, 6.4, '#fbeee4', edge=False)
    for k in range(5): p.limb([(x - 6 + k * 4, 65 + y), (x - 7 + k * 4.4 + s, 73 + y + k % 2 * 2)], 2, 1.2, rose)
    for e in (-6, 9): p.limb([(x + e, 52 + y), (x + e * 1.3, 42 + y - b)], 2.4, 2.2, pale); p.ball(x + e * 1.3, 40 + y - b, 4.6, 1.6 if h else 5, '#3a4668'); p.dot(x + e * 1.3 - 1, 37 + y - b + 3 * bool(h), '#ffffff', 2, 1 if h else 2)
    for side in (-1, 1):
        up = max(0, a) if side > 0 else .2 * max(0, a); wind = max(0, -a) if side > 0 else 0; big = 1.25 if side > 0 else .85; ex, ey = x + side * (27 + 4 * up), 54 + y - 22 * wind + 6 * up + side * s
        p.limb([(x + side * 15, 58 + y), (x + side * 24, 62 + y - 12 * wind), (ex, ey)], 5, 5.4, rose); p.ball(ex, ey - 3, 10 * big, 8.6 * big, pale); g = (2 if up > .5 else 6) * big; p.poly([(ex - 9 * big, ey - 6), (ex - 1, ey - 8), (ex - g, ey - 21 * big)], pale, grad=.9); p.poly([(ex + 1, ey - 8), (ex + 9 * big, ey - 6), (ex + g, ey - 19 * big)], rose, grad=.9)
        p.box(ex - 2, ey + 1, 8 * big, 6 * big, '#c99a5c', rot=.2 * side); p.line((ex - 5, ey + 1), (ex + 1, ey + 1), '#c8504a'); p.ball(ex + 6, ey + 3, 2.4, 2.4, '#ffc93f')
    p.limb([(x - 15, 66 + y), (x - 10, 71 + y)], 3, 2.4, '#ff7a62'); p.limb([(x + 15, 67 + y), (x + 17, 73 + y)], 2.6, 2.6, '#7fc4a8')              # one small shoe, one bottle
    if a > .5: [p.ball(64 + k * 6, 74 - k * 3, 4 - k, 2.4, '#dff1f6', glow=True) for k in range(3)]


# cells a size up from the Lamp Road's: these reach further when they swing
B, L = (112, (18, 34)), (76, (12, 23))
FOES = {
    'op_gull': (gull, *L, 1.37), 'op_crab': (crab, *L, 1.43), 'op_hand': (hand, *L, 1.48), 'op_puff': (puff, *L, 1.48),
    'op_tuppence': (tuppence, *B, 1.52), 'op_halfprice': (halfprice, *B, 1.69), 'op_lou': (lou, *B, 1.58), 'op_hush': (hush, *B, 1.52), 'op_arrears': (arrears, *B, 1.75), 'op_nobody': (nobody, *B, 1.52),
    'op_lid': (lid, *B, 2.1), 'op_heron': (heron, *B, 1.98), 'op_snap': (snap, *B, 1.98), 'op_unclaimed': (unclaimed, *B, 2.39),
}
