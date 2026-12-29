/*
 * A tiny 2D canvas for Node: just what js/lpc_custom.js needs to compose a sprite-builder look outside a browser
 * (whole-pixel drawImage with source-over, clearRect, get/putImageData, toBlob as PNG). No scaling, no smoothing.
 * Used by tools/build_named_sprites.js so baked sheets come out of the same code the sprite builder runs.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { decodePNG, encodePNG } = require(path.join(__dirname, '..', 'pixelforge/cli.js'));

class ImageData {
  constructor(a, b, c) {
    if (a instanceof Uint8ClampedArray) { this.data = a; this.width = b; this.height = c; }
    else { this.width = a; this.height = b; this.data = new Uint8ClampedArray(a * b * 4); }
  }
}

/** Source-over one pixel run. */
function blend(d, o, s, i) {
  const sa = s[i + 3]; if (!sa) return;
  if (sa === 255 || !d[o + 3]) { d[o] = s[i]; d[o + 1] = s[i + 1]; d[o + 2] = s[i + 2]; d[o + 3] = sa; return; }
  const a = sa / 255, da = d[o + 3] / 255, out = a + da * (1 - a);
  for (let k = 0; k < 3; k++) d[o + k] = Math.round((s[i + k] * a + d[o + k] * da * (1 - a)) / out);
  d[o + 3] = Math.round(out * 255);
}

class Context {
  constructor(canvas) { this.canvas = canvas; this.imageSmoothingEnabled = false; }
  clearRect(x, y, w, h) { const c = this.canvas; for (let yy = Math.max(0, y); yy < Math.min(c.height, y + h); yy++) c.data.fill(0, (yy * c.width + Math.max(0, x)) * 4, (yy * c.width + Math.min(c.width, x + w)) * 4); }
  drawImage(src, ...a) {
    let sx = 0, sy = 0, sw = src.width, sh = src.height, dx, dy;
    if (a.length === 2) [dx, dy] = a; else if (a.length === 4) [dx, dy] = a; else [sx, sy, sw, sh, dx, dy] = a;
    const c = this.canvas, s = src.data, d = c.data;
    for (let y = 0; y < sh; y++) {
      const ty = dy + y, fy = sy + y; if (ty < 0 || ty >= c.height || fy < 0 || fy >= src.height) continue;
      for (let x = 0; x < sw; x++) {
        const tx = dx + x, fx = sx + x; if (tx < 0 || tx >= c.width || fx < 0 || fx >= src.width) continue;
        blend(d, (ty * c.width + tx) * 4, s, (fy * src.width + fx) * 4);
      }
    }
  }
  getImageData(x, y, w, h) {
    const c = this.canvas, out = new ImageData(w, h);
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
      const fx = x + xx, fy = y + yy; if (fx < 0 || fy < 0 || fx >= c.width || fy >= c.height) continue;
      const i = (fy * c.width + fx) * 4, o = (yy * w + xx) * 4;
      out.data[o] = c.data[i]; out.data[o + 1] = c.data[i + 1]; out.data[o + 2] = c.data[i + 2]; out.data[o + 3] = c.data[i + 3];
    }
    return out;
  }
  putImageData(im, dx, dy) {
    const c = this.canvas;
    for (let y = 0; y < im.height; y++) for (let x = 0; x < im.width; x++) {
      const tx = dx + x, ty = dy + y; if (tx < 0 || ty < 0 || tx >= c.width || ty >= c.height) continue;
      const i = (y * im.width + x) * 4, o = (ty * c.width + tx) * 4;
      c.data[o] = im.data[i]; c.data[o + 1] = im.data[i + 1]; c.data[o + 2] = im.data[i + 2]; c.data[o + 3] = im.data[i + 3];
    }
  }
}

class Canvas {
  constructor(w = 300, h = 150) { this._w = w; this._h = h; this.data = new Uint8ClampedArray(w * h * 4); }
  get width() { return this._w; } set width(v) { this._w = v; this.data = new Uint8ClampedArray(v * this._h * 4); }
  get height() { return this._h; } set height(v) { this._h = v; this.data = new Uint8ClampedArray(this._w * v * 4); }
  getContext() { return this._ctx || (this._ctx = new Context(this)); }
  toBlob(cb) { cb(encodePNG(this._w, this._h, this.data, 1, { rgba: true })); }
  toPNG() { return encodePNG(this._w, this._h, this.data, 1, { rgba: true }); }
}

const pngCache = new Map();
/** Images load from paths relative to the repo root (the kit records hold 'assets/lpc/kit/...'). */
class Image {
  set src(v) {
    this._src = v;
    setImmediate(() => {
      try {
        const file = path.join(__dirname, '..', v.split('?')[0]);
        if (!pngCache.has(file)) pngCache.set(file, decodePNG(fs.readFileSync(file)));
        const p = pngCache.get(file); this.width = p.w; this.height = p.h; this.data = p.data;
        this.onload && this.onload();
      } catch (e) { this.onerror && this.onerror(e); }
    });
  }
  get src() { return this._src; }
}

const blobs = new Map();
/** Install the globals js/lpc_custom.js reaches for. */
function install(g = globalThis) {
  g.window = g;
  g.ImageData = ImageData;
  g.Image = Image;
  g.document = { createElement: () => new Canvas() };
  g.URL.createObjectURL = buf => { const id = 'blob:' + blobs.size; blobs.set(id, buf); return id; };
}

module.exports = { Canvas, Image, ImageData, install, blobs };
