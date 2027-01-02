// exits/heap: the words let go one after another: each letter loses its grip, falls under its own weight,
// bounces once and comes to lie on the ones before it in a heap at the foot of the frame. With `back` they fly
// up again, the top of the heap first, and click into their line. Seeded closed forms; the heap is packed anew
// from the same numbers on every draw.
import { lift, inked, linearOf } from '../../../runtime/kit/lift.js';
import { bounceAt, contacts } from '../../../runtime/kit/bounce.js';
import { random, hash } from '../../../runtime/kit/random.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const num = (v, d, lo, hi) => { const n = Number(v); return Math.min(hi, Math.max(lo, v !== '' && v != null && Number.isFinite(n) ? n : d)); };
const GRIP = 0.12, REST = 0.25, FALL = 0.72;   // seconds a letter teeters, restitution, seconds for a fall of a whole frame

/** The lowest and highest edge, from its centre, of a w by h box turned by a radians, at x from its centre. */
function edges(w, h, a, x) {
  const c = Math.cos(a), s = Math.sin(a), at = [[-w, -h], [w, -h], [w, h], [-w, h]].map(([px, py]) => [(px * c - py * s) / 2, (px * s + py * c) / 2]);
  let low = -Infinity, high = Infinity;
  for (let i = 0; i < 4; i++) {
    const [x1, y1] = at[i], [x2, y2] = at[(i + 1) % 4];
    if (x < Math.min(x1, x2) || x > Math.max(x1, x2) || x1 === x2) continue;
    const y = y1 + ((y2 - y1) * (x - x1)) / (x2 - x1);
    low = Math.max(low, y); high = Math.min(high, y);
  }
  return low === -Infinity ? null : [low, high];
}

/**
 * Drops the pieces { x, w, h, a } onto a floor in the given order and returns where each comes to rest, { x, y }.
 * A piece that would perch slides: of the places a short way to each side it takes the lowest, leaning to `mid`.
 */
export function pack(pieces, order, floor, cell, { mid, left, right, slide }) {
  const top = new Map(), out = [];
  for (const i of order) {
    const b = pieces[i], reach = Math.hypot(b.w, b.h) / 2;
    let best = null;
    for (let n = -4; n <= 4; n++) {
      const x = Math.min(right - reach, Math.max(left + reach, b.x + (n * slide) / 4)), cols = [];
      for (let c = Math.ceil((x - reach) / cell); c * cell <= x + reach; c++) { const e = edges(b.w, b.h, b.a, c * cell - x); if (e) cols.push([c, e]); }
      let y = floor - b.h / 2;
      for (const [c, [low]] of cols) y = Math.min(y, (top.get(c) ?? floor) - low);
      const score = y - Math.abs(x - mid) * 0.12 - Math.abs(x - b.x) * 0.1;
      if (!best || score > best.score) best = { x, y, cols, score };
    }
    for (const [c, [, high]] of best.cols) top.set(c, Math.min(top.get(c) ?? floor, best.y + high));
    out[i] = { x: best.x, y: best.y };
  }
  return out;
}

export default {
  name: 'heap',
  group: 'exits',
  dur: 3.2,
  params: {
    unit: { type: 'enum(letter|word)', default: 'letter', meaning: 'what lets go: letters or whole words' },
    back: { type: 'boolean', default: false, meaning: 'they fly up into their line again at the end, so it can be a main act' },
    order: { type: 'enum(mixed|first|last)', default: 'mixed', meaning: 'who lets go first: any, the start of the line, or its end' },
    pile: { type: 'number', default: 0.42, meaning: 'how wide the heap is, as a share of the frame width, more in a tall frame (0.15 to 0.9)' },
    tumble: { type: 'number', default: 70, meaning: 'the most a piece comes to rest turned, in degrees (0 to 180)' },
    seed: { type: 'number', default: 1, meaning: 'which fall it is (0 to 99)' },
  },
  at(el, p, ctx) {
    if (p <= 0 || !el.textContent.trim()) return;
    const q = ctx.u != null ? (ctx.d > 0 ? clamp01(ctx.u / ctx.d) : p) : linearOf(ctx, p);
    const prm = ctx.params ?? {}, back = prm.back === true || prm.back === 'true';
    if (q <= 0 || q >= 1) return;
    const word = prm.unit === 'word', { items, em, box, k } = lift(el, word ? 'word' : 'char');
    if (!items.length) return;
    const ink = inked(el, items);
    const f = el.closest('[data-scene]')?.getBoundingClientRect() ?? box;
    const F = { x0: (f.left - box.left) / k, y0: (f.top - box.top) / k, w: f.width / k, h: f.height / k };
    const short = Math.min(F.w, F.h), floor = F.y0 + F.h - short * 0.035, rnd = random(hash(`heap:${num(prm.seed, 1, 0, 99)}`));
    const first = Math.min(...items.map((i) => i.x)), last = Math.max(...items.map((i) => i.x + i.w)), span = last - first || 1;
    const wide = Math.min(0.9, num(prm.pile, 0.42, 0.15, 0.9) * (F.h > F.w ? 1.7 : 1)) * F.w, mid = F.x0 + F.w / 2, tumble = num(prm.tumble, 70, 0, 180) * (word ? 0.4 : 1);
    const pieces = items.map((it, i) => {
      const m = ink.measureText(it.text), w = Math.max(em * 0.1, m.actualBoundingBoxLeft + m.actualBoundingBoxRight);
      const h = Math.max(em * 0.14, it.bottom - it.top), cx = it.x + (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2, cy = (it.top + it.bottom) / 2;
      const r = [rnd(), rnd(), rnd(), rnd()];
      const along = (cx - first) / span - 0.5, half = Math.hypot(w, h) / 2;
      const x = Math.min(F.x0 + F.w - half, Math.max(F.x0 + half, mid + wide * (along * 0.45 + (r[0] - 0.5) * 0.75)));
      const a = ((r[1] * 2 - 1) * tumble * Math.PI) / 180;
      const rank = prm.order === 'first' ? i / items.length : prm.order === 'last' ? 1 - i / items.length : r[2];
      return { it, w, h, cx, cy, x, a, rank, tip: r[3] < 0.5 ? -1 : 1 };
    });
    // the bottom line empties first, so nothing falls through letters that still stand
    const order = pieces.map((_, i) => i).sort((a, b) => pieces[b].it.line - pieces[a].it.line || pieces[a].rank - pieces[b].rank);
    // packed with a hair of air round each box: letters that touch would read as one shape
    const rest = pack(pieces.map((b) => ({ x: b.x, a: b.a, w: b.w + em * 0.06, h: b.h + em * 0.06 })), order, floor, em / 32, { mid, left: F.x0, right: F.x0 + F.w, slide: em * 1.4 }), spread = Math.min(1.1, 0.09 * items.length);
    order.forEach((i, n) => { pieces[i].go = (n / Math.max(1, order.length - 1)) * spread; });
    let total = 0;
    pieces.forEach((b, i) => {
      b.x = rest[i].x; b.y = rest[i].y;
      b.bounce = { e: REST, squash: 0, fall: Math.max(0.16, FALL * Math.sqrt(Math.abs(b.y - b.cy) / F.h)) };
      b.land = contacts(b.bounce).at(-1).t;
      total = Math.max(total, b.go + GRIP + b.land);
    });

    // the share of the time the fall takes, the heap lies still, and (with back) the flight home
    const [down, up] = back ? [0.56, 0.68] : [0.8, 0.92], now = clamp01(q / down) * total;
    pieces.forEach((b) => {
      const s = now - b.go, fell = s - GRIP, node = b.it.node;
      let x = b.cx, y = b.cy, a = 0;
      // it slips, drops straight until clear of its line, and only then drifts and turns
      if (s > 0 && fell <= 0) y += em * 0.05 * smooth(s / GRIP);
      else if (fell > 0) {
        const clear = b.bounce.fall * Math.sqrt(clamp01((em * 0.9) / Math.max(1, b.y - b.cy)));
        const d = smooth((fell - clear) / Math.max(0.05, b.land - clear));
        x = b.cx + (b.x - b.cx) * d;
        y = b.y - bounceAt(fell, b.bounce).lift * (b.y - b.cy - em * 0.05);
        a = b.a * d;
      }
      if (back && q > up) {
        // the last to fall lies on top, so it leaves first; it is upright over its place before it gets there
        const h = clamp01(((q - up) / (1 - up) - (spread ? 1 - b.go / spread : 0) * 0.35) / 0.65), over = smooth(h * 1.5);
        x += (b.cx - x) * over; a *= 1 - over;
        y += (b.cy - y) * smooth(h);
      }
      node.style.transformOrigin = `${b.cx - b.it.x}px ${b.cy - b.it.y}px`;
      node.style.transform = `translate(${(x - b.cx).toFixed(2)}px, ${(y - b.cy).toFixed(2)}px) rotate(${a.toFixed(4)}rad)`;
    });
    if (!back && q > up) el.style.opacity = (1 - (q - up) / (1 - up)).toFixed(3);
  },
};
