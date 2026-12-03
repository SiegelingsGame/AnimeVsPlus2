"""Read M.U.G.E.N character art: SFF sprite files (v1 PCX and v2) and AIR animation tables.

Used by tools/build_franchise_sprites.py to pull standing and walking frames out of MUGEN JUS archives.
Decoded: indexed sprites (PCX, raw, RLE8, RLE5, LZ5, PNG8) and RGBA PNG sprites. RLE5 and LZ5 follow the Ikemen GO reference decoder.
Frames in any format the reader does not know raise Unsupported; the caller skips them.
"""
import io
import re
import struct

import numpy as np
from PIL import Image


class Unsupported(Exception):
    pass


def rle8(chunk, total):
    out = bytearray()
    i = 0
    while i < len(chunk) and len(out) < total:
        b = chunk[i]
        i += 1
        if (b & 0xC0) == 0x40:
            run = b & 0x3F
            out.extend([chunk[i] if i < len(chunk) else 0] * (run or 64))
            i += 1
        else:
            out.append(b)
    return bytes(out[:total]).ljust(total, b'\x00')


def rle5(rle, total):
    """RLE5, as in the Ikemen GO reference decoder."""
    if not rle:
        return b'\x00' * total
    p = bytearray(total)
    i = j = 0
    last = len(rle) - 1
    while j < total:
        rl = rle[i]
        if i < last:
            i += 1
        dl = rle[i] & 0x7F
        c = 0
        if rle[i] >> 7:
            if i < last:
                i += 1
            c = rle[i]
        if i < last:
            i += 1
        while True:
            if j < total:
                p[j] = c
                j += 1
            rl -= 1
            if rl < 0:
                dl -= 1
                if dl < 0:
                    break
                c = rle[i] & 0x1F
                rl = rle[i] >> 5
                if i < last:
                    i += 1
    return bytes(p)


def lz5(rle, total):
    """LZ5, as in the Ikemen GO reference decoder."""
    if not rle:
        return b'\x00' * total
    p = bytearray(total)
    last = len(rle) - 1
    i = j = n = 0
    ct, cts, rb, rbc = rle[0], 0, 0, 0
    if i < last:
        i += 1
    while j < total:
        d = rle[i]
        if i < last:
            i += 1
        if ct & (1 << cts):
            if d & 0x3F == 0:
                d = ((d << 2) | rle[i]) + 1
                if i < last:
                    i += 1
                n = rle[i] + 2
                if i < last:
                    i += 1
            else:
                rb |= (d & 0xC0) >> rbc
                rbc += 2
                n = d & 0x3F
                if rbc < 8:
                    d = rle[i] + 1
                    if i < last:
                        i += 1
                else:
                    d = rb + 1
                    rb = rbc = 0
            while True:
                if j < total:
                    p[j] = p[j - d] if j - d >= 0 else 0
                    j += 1
                n -= 1
                if n < 0:
                    break
        else:
            if d & 0xE0 == 0:
                n = rle[i] + 8
                if i < last:
                    i += 1
            else:
                n = d >> 5
                d &= 0x1F
            while n > 0:
                if j < total:
                    p[j] = d
                    j += 1
                n -= 1
        cts += 1
        if cts >= 8:
            ct, cts = rle[i], 0
            if i < last:
                i += 1
    return bytes(p)


def indexed_to_rgba(indices, palette):
    """Index 0 is the transparent color in MUGEN sprites."""
    rgba = np.zeros(indices.shape + (4,), dtype=np.uint8)
    rgba[:, :, :3] = palette[indices]
    rgba[:, :, 3] = np.where(indices == 0, 0, 255)
    return Image.fromarray(rgba, 'RGBA')


class Sprites:
    def __init__(self, frames):
        self._frames = frames

    def frame(self, group, number):
        loader = self._frames.get((group, number))
        return None if loader is None else loader()


def read_sff(path):
    data = open(path, 'rb').read()
    if data[:12] != b'ElecbyteSpr\x00':
        raise Unsupported(f'{path} is not an SFF file')
    if data[15] == 2:
        return _read_v2(data)
    if data[15] == 1:
        return _read_v1(data)
    raise Unsupported(f'SFF version {data[15]}')


def _read_v2(data):
    ofs_spr, num_spr = struct.unpack_from('<II', data, 36)
    ofs_pal, num_pal = struct.unpack_from('<II', data, 44)
    ldata = struct.unpack_from('<I', data, 52)[0]
    nodes = [struct.unpack_from('<HHHHhhHBBIIHH', data, ofs_spr + i * 28) for i in range(num_spr)]
    pals = [struct.unpack_from('<HHHHII', data, ofs_pal + i * 16) for i in range(num_pal)]
    cache = {}

    def palette(i, depth=0):
        _g, _n, ncol, link, off, size = pals[i]
        # A size-0 palette is a link to another palette; link 0 is a real target (the reference decoder follows it).
        if size == 0 and link != i and link < num_pal and depth < 8:
            return palette(link, depth + 1)
        raw = data[ldata + off: ldata + off + ncol * 4]
        return np.frombuffer(raw, dtype=np.uint8).reshape(-1, 4)[:, :3]

    def pixels(i, depth=0):
        if i in cache:
            return cache[i]
        group, number, width, height, _xo, _yo, link, fmt, depth_bits, off, size, palidx, _fl = nodes[i]
        if size == 0 and link != i and link < num_spr and depth < 8:
            cache[i] = pixels(link, depth + 1)
            return cache[i]
        chunk = data[ldata + off: ldata + off + size]
        if fmt in (10, 11, 12):
            at = chunk.find(b'\x89PNG')
            if at < 0:
                raise Unsupported('PNG sprite without PNG data')
            image = Image.open(io.BytesIO(chunk[at:]))
            if fmt == 10:
                indices = np.array(image.convert('P') if image.mode != 'P' else image, dtype=np.uint8)
                cache[i] = indexed_to_rgba(indices, palette(palidx if palidx < num_pal else 0))
            else:
                cache[i] = image.convert('RGBA')
            return cache[i]
        if fmt == 2:
            raw = rle8(chunk[4:], width * height)
        elif fmt == 3:
            raw = rle5(chunk[4:], width * height)
        elif fmt == 4:
            raw = lz5(chunk[4:], width * height)
        elif fmt in (0, 1):
            raw = chunk[4:] if len(chunk) == width * height + 4 else chunk
            raw = bytes(raw[: width * height]).ljust(width * height, b'\x00')
        else:
            raise Unsupported(f'SFF v2 format {fmt}')
        indices = np.frombuffer(raw, dtype=np.uint8).reshape(height, width)
        cache[i] = indexed_to_rgba(indices, palette(palidx if palidx < num_pal else 0))
        return cache[i]

    frames = {}
    for i, node in enumerate(nodes):
        frames.setdefault((node[0], node[1]), (lambda i=i: pixels(i)))
    return Sprites(frames)


def _pcx(chunk, last_palette):
    if chunk[0] != 0x0A:
        raise Unsupported('not a PCX sprite')
    xmin, ymin, xmax, ymax = struct.unpack_from('<HHHH', chunk, 4)
    width, height = xmax - xmin + 1, ymax - ymin + 1
    planes, bpl = chunk[65], struct.unpack_from('<H', chunk, 66)[0]
    if chunk[3] != 8 or planes != 1:
        raise Unsupported('only 8-bit indexed PCX is supported')
    has_palette = len(chunk) >= 129 + 768 and chunk[-769] == 0x0C
    body = chunk[128: len(chunk) - 769] if has_palette else chunk[128:]
    out = bytearray()
    i = 0
    total = bpl * height
    while i < len(body) and len(out) < total:
        b = body[i]
        i += 1
        if (b & 0xC0) == 0xC0:
            out.extend([body[i] if i < len(body) else 0] * (b & 0x3F))
            i += 1
        else:
            out.append(b)
    out = bytes(out[:total]).ljust(total, b'\x00')
    indices = np.frombuffer(out, dtype=np.uint8).reshape(height, bpl)[:, :width]
    palette = np.frombuffer(chunk[-768:], dtype=np.uint8).reshape(256, 3) if has_palette else last_palette
    return indices, palette


def _read_v1(data):
    nimages, first = struct.unpack_from('<II', data, 20)
    subs = []
    off = first
    for _ in range(nimages):
        if off <= 0 or off + 32 > len(data):
            break
        nxt, length, _ax, _ay, group, number, link, same = struct.unpack_from('<IIhhHHHB', data, off)
        subs.append((off + 32, length, group, number, link, same))
        if nxt <= off:
            break
        off = nxt
    palettes = {}
    last = None
    decoded = {}
    for index, (start, length, group, number, link, same) in enumerate(subs):
        if length == 0:
            continue
        chunk = data[start: start + length]
        try:
            has = len(chunk) >= 129 + 768 and chunk[-769] == 0x0C
            if has:
                last = np.frombuffer(chunk[-768:], dtype=np.uint8).reshape(256, 3)
            palettes[index] = last
        except Exception:
            palettes[index] = last
    cache = {}

    def pixels(index, depth=0):
        if index in cache:
            return cache[index]
        start, length, group, number, link, same = subs[index]
        if length == 0:
            if depth > 8 or link >= len(subs):
                raise Unsupported('broken sprite link')
            cache[index] = pixels(link, depth + 1)
            return cache[index]
        chunk = data[start: start + length]
        pal = palettes.get(index)
        if pal is None:
            pal = np.stack([np.arange(256)] * 3, axis=1).astype(np.uint8)
        indices, palette = _pcx(chunk, pal)
        cache[index] = indexed_to_rgba(indices, palette)
        return cache[index]

    frames = {}
    for index, (start, length, group, number, link, same) in enumerate(subs):
        frames.setdefault((group, number), (lambda index=index: pixels(index)))
    return Sprites(frames)


def air_frames(text, action):
    """(group, image) pairs of an action, in order."""
    frames, current = [], None
    for line in text.splitlines():
        head = re.match(r'\s*\[Begin Action\s+(\d+)\]', line, re.I)
        if head:
            current = int(head.group(1))
            continue
        pose = re.match(r'^\s*(-?\d+)\s*,\s*(-?\d+)\s*,\s*(-?\d+)\s*,\s*(-?\d+)\s*,\s*(-?\d+)', line)
        if pose and current == action:
            frames.append((int(pose.group(1)), int(pose.group(2))))
    return frames


def def_value(text, key):
    match = re.search(rf'^\s*{key}\s*=\s*"?([^"\r\n;]+?)"?\s*(?:;.*)?$', text, re.M | re.I)
    return match.group(1).strip() if match else None
