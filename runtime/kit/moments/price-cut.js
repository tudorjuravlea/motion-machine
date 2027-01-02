// A price cut in two by the pointer: each half reads half the price, one drops away, and the sale ends by growing back.
import { at, box, clip, cursor, ease, g, hand, mix, path, rnd, seg, text, hump, TAU } from './core.js';

const Y = -20, W = 157, H = 63, HW = 81, DUR = 6.8;
const fit = (o, s, size, max, face) => Math.min(size, (size * max) / Math.max(1, o.m(s, size, { face })));
const pill = (w, body = '') => box(0, 7, w - 4, H, H / 2, { fill: 'hush', op: 0.6 }) + box(0, 3, w, H, H / 2, { fill: 'hush' }) + box(0, 0, w, H, H / 2, { fill: 'card', stroke: 'line', w: 1.4 }) + body;
const price = (o, s, size, max, fill, y = 0, op = 1) => text(s, 0, y, fit(o, s, size, max), { fill, op });
/** A label that arrives letter by letter, k of the way. */
const say = (o, s, k, fill) => (k <= 0 ? '' : text(s.slice(0, Math.ceil(s.length * k)), 0, 40, fit(o, s, 12, 180, 'text'), { face: 'text', fill, op: 0.3 + 0.7 * k }));
// The cut leans: everything left of it is one half, everything right of it the other.
const LEFT = 'M-100-45H13L-9 45H-100Z', RIGHT = 'M13-45H100V45H-9Z';

const items = {
  'price-cut': {
    title: 'Price cut', dur: DUR, rest: 0.33, words: ['$80', '$40', '50% off', 'Full price', 'Sale over'],
    hits: [[0.14, 'whoosh'], [0.25, 'pop-in'], [0.43, 'slide'], [0.75, 'slide'], [0.83, 'click']],
    draw(u, o) {
      const [full, half, off, start, over] = ['$80', '$40', '50% off', 'Full price', 'Sale over'].map((d, i) => String(o.w[i] ?? d));
      const apart = at(u, 0.15, 0.25, 'over'), round = at(u, 0.2, 0.26), drop = seg(u, 0.41, 0.53), home = at(u, 0.44, 0.52, 'io'), grow = at(u, 0.74, 0.8, 'over');
      let body;
      if (u < 0.145 || u >= 0.74) {
        // Whole: at the start, and again as the one half left swells back to full price.
        const w = u < 0.145 ? W : mix(HW, W, grow), roll = u < 0.145 ? 1 : at(u, 0.75, 0.8, 'io');
        const id = o.id('r');
        body = g({ y: Y }, pill(w), clip(id, box(0, 0, w, H - 8, 0)) + g({ clip: id }, roll < 1 ? price(o, half, 33, w - 14, 'accent', -34 * roll, 1 - roll) : '', price(o, full, 40, w - 18, 'ink', 34 * (1 - roll), 0.4 + 0.6 * roll)));
      } else {
        const two = [-1, 1].map((d) => {
          const id = o.id(d < 0 ? 'a' : 'b'), tilt = d * 4 * (1 - round), x = mix(d * 7 * apart, d * 51, round);
          const sliced = round < 1 ? g({ x: d * 10 * apart, r: tilt, op: 1 - round }, clip(id, path(d < 0 ? LEFT : RIGHT, {})) + g({ clip: id }, pill(W, price(o, full, 40, W - 18, 'cardInk', 0, 1 - at(u, 0.17, 0.22))))) : '';
          const whole = round > 0 ? g({ x, r: tilt, op: round, s: 1 + 0.08 * hump(u, 0.23, 0.26, 0.26, 0.31) }, pill(HW, price(o, half, 33, HW - 14, 'accent', 0, at(u, 0.21, 0.26)))) : '';
          if (d > 0 && drop > 0) return drop < 1 ? g({ x: 51 + 24 * drop, y: Y + 190 * ease.in(drop), r: 55 * drop }, pill(HW, price(o, half, 33, HW - 14, 'accent'))) : '';
          return g({ y: Y, x: d < 0 ? 51 * home : 0 }, sliced, whole);
        });
        body = two.join('');
      }
      const spark = seg(u, 0.145, 0.24), dust = spark > 0 && spark < 1 ? Array.from({ length: 14 }, (_, i) => { const q = TAU * rnd('cut', i), l = 8 + 34 * rnd('far', i) * ease.out(spark); return box(l * Math.cos(q), Y + l * Math.sin(q), 2.4, 2.4, 1.2, { fill: 'accent', op: 1 - spark }); }).join('') : '';
      const label = u < 0.19 ? say(o, start, 1, 'mute') : u < 0.765 ? say(o, off, at(u, 0.19, 0.25), 'accent') : u < 0.9 ? say(o, over, at(u, 0.765, 0.81), 'mute') : say(o, start, at(u, 0.9, 0.95), 'mute');
      const p = hand(u, [[0, 70, 74], [0.04, 68, 30], [0.09, 28, -88], [0.125, 22, -96], [0.17, -48, 84], [0.4, -62, 104], [0.55, -60, 100], [0.66, 70, 76], [1, 70, 74]], 0.04);
      // The swept edge of the blade, only while it cuts.
      const blade = hump(u, 0.13, 0.15, 0.16, 0.2);
      return [body, blade > 0 ? path('M24 -88L-24 44', { stroke: 'accent', w: 2, op: blade }) : '', dust, label, cursor(p.x, p.y, 0, { s: 1.25, fill: 'ink', stroke: 'paper' })].join('');
    },
  },
};
export default { name: 'price-cut', title: 'Price cut', box: [200, 260], items };
