// The sums behind dragging and zooming a map (js/map_hand.js): the point under the fingers stays put and the view stays on the sheet.
'use strict';
const assert = require('assert/strict'); require('../js/map_hand.js');
const { zoomed, hold } = globalThis.AVMapHand, near = (a, b, why) => assert(Math.abs(a - b) < 1e-9, `${why}: ${a} ${b}`);
const sheet = { w: 550, h: 550 }, whole = () => ({ x: 0, y: 0, w: 550, h: 550 });
let c = zoomed(whole(), sheet, 2, 0.5, 0.5, 16); assert.deepEqual(c, { x: 137.5, y: 137.5, w: 275, h: 275 });
c = { x: 200, y: 180, w: 100, h: 80 }; const x = c.x + 0.3 * c.w, y = c.y + 0.8 * c.h; zoomed(c, sheet, 1.7, 0.3, 0.8, 16);
near(c.x + 0.3 * c.w, x, 'x stays under the finger'); near(c.y + 0.8 * c.h, y, 'y stays under the finger'); near(c.h / c.w, 0.8, 'the shape stays');
assert.equal(zoomed({ x: 9, y: 9, w: 20, h: 20 }, sheet, 100, 0.5, 0.5, 16).w, 16, 'no closer than the least');
assert.deepEqual(zoomed({ x: 400, y: 10, w: 100, h: 100 }, sheet, 0.01, 0.5, 0.5, 16), whole(), 'no further than the sheet');
assert.deepEqual(hold({ x: -5, y: 900, w: 100, h: 100 }, sheet), { x: 0, y: 450, w: 100, h: 100 });
assert.equal(zoomed({ x: 0, y: 0, w: 12, h: 9 }, { w: 12, h: 9 }, 3, 0, 0, 45).w, 12, 'a small map stays whole');
console.log('Map hand checks passed.');
