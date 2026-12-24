"""The Late Round's own people (keys op_*), drawn with the parts of tools/build_area_people.py, which writes the sheets.
All of it is our own design: none of these is, or stands in for, anybody in the series."""
import math

import numpy as np

SKIN, LINE = '#d9a07a', '#2a2433'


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


B = (112, (18, 34))  # cell, and where the drawing starts in it
PEOPLE = {  # key: (drawing, cell, start, bulk). Bulk is how many times larger than an ordinary person the cell stands.
    'op_tuppence': (tuppence, *B, 1.52), 'op_halfprice': (halfprice, *B, 1.69), 'op_lou': (lou, *B, 1.58), 'op_hush': (hush, *B, 1.52), 'op_arrears': (arrears, *B, 1.75), 'op_nobody': (nobody, *B, 1.52),
}
