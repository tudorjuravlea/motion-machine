// emphasis/cradle: the letters of a word hang on threads from a rail, like the balls of a swinging cradle.
// The first is drawn out and let go; it strikes, the row shivers, the last flies out and falls back, and so on,
// each swing lower than the one before, until every letter hangs still and the threads are gone. Only the two
// end letters move; the rest keep their normal spacing. Closed-form pendulum arcs; at p = 0 and p = 1 nothing is written.
import { lift, inked } from '../../../runtime/kit/lift.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const num = (v, d, lo, hi) => { const n = Number(v); return Math.min(hi, Math.max(lo, v !== '' && v != null && Number.isFinite(n) ? n : d)); };
const PULL = 0.9, FALL = 1, SWING = 2;   // lengths in units: drawn out, let go, each later swing out and back

const params = {
  word: { type: 'number', default: 0, meaning: 'which word swings, counted from 1; 0 is the last word (0 to 20)' },
  angle: { type: 'number', default: 28, meaning: 'how far the first letter is drawn out, in degrees (10 to 28)' },
  swings: { type: 'number', default: 6, meaning: 'how many times an end letter flies out before all hang still (2 to 9)' },
  length: { type: 'number', default: 1.2, meaning: 'how long the threads are, in type sizes (0.6 to 2.5)' },
  threads: { type: 'boolean', default: true, meaning: 'show the threads and the rail while it swings' },
};

/** The two end letters' angles (degrees, both positive outward) at q of n swings, the strikes so far and the reach. */
export function cradleAt(q, angle, n) {
  const total = PULL + FALL + SWING * (n - 1), u = clamp01(q) * total, amp = (i) => angle * (1 - i / n) ** 1.15;
  const out = { first: 0, last: 0, strikes: [], reach: 0 };
  if (u < PULL) { out.first = angle * smooth(u / PULL); out.reach = out.first; return out; }
  if (u < PULL + FALL) { out.first = angle * Math.cos(((u - PULL) / FALL) * (Math.PI / 2)); out.reach = angle; return out; }
  for (let i = 1; i < n; i++) {
    const t0 = PULL + FALL + SWING * (i - 1);
    if (u < t0) break;
    out.strikes.push({ age: u - t0, dir: i % 2 ? 1 : -1, size: amp(i - 1) / angle });
    if (u < t0 + SWING) { out[i % 2 ? 'last' : 'first'] = amp(i) * Math.sin((Math.PI * (u - t0)) / SWING); out.reach = amp(i - 1) + (amp(i) - amp(i - 1)) * smooth((u - t0) / SWING); }
  }
  if (u > total - SWING) out.reach *= 1 - smooth((u - total + SWING) / SWING);
  return out;
}

export default {
  name: 'cradle',
  group: 'emphasis',
  dur: 3,
  params,
  at(el, p, ctx) {
    const q = ctx.u != null && ctx.d > 0 ? clamp01(ctx.u / ctx.d) : clamp01(p);
    if (q <= 0 || q >= 1 || p <= 0 || p >= 1 || !el.textContent.trim()) return;
    const prm = ctx.params ?? {}, { items, em, box, k } = lift(el);
    if (!items.length) return;
    const words = items.at(-1).word + 1, pick = Math.round(num(prm.word, 0, 0, 20)), w = pick >= 1 && pick <= words ? pick - 1 : words - 1;
    const balls = items.filter((i) => i.word === w), n = Math.round(num(prm.swings, 6, 2, 9));
    const angle = num(prm.angle, 28, 10, 28) * (ctx.style?.motion?.travel ?? 1), L = num(prm.length, 1.2, 0.6, 2.5) * em;
    inked(el, items);
    const s = cradleAt(q, angle, n), top = Math.min(...balls.map((b) => b.top)), pivot = top - L;
    const drop = (b) => (b.top + b.bottom) / 2 - pivot;

    // no letter but the two ends leaves its place; each swings as far as its side allows, short of a neighbouring word
    // by about a letter's width and of the frame's edge, and never less than a third of the angle
    const line = balls[0].line, frame = el.closest('[data-scene]')?.getBoundingClientRect() ?? box, edge = (frame.width / k) * 0.02;
    const left = (frame.left - box.left) / k + edge, right = (frame.right - box.left) / k - edge, ends = [balls[0], balls.at(-1)];
    const caps = ends.map((b, j) => {
      const other = items.filter((i) => i.line === line && (j ? i.word > w : i.word < w));
      const room = !other.length ? (j ? right - b.x - b.w : b.x - left) : j ? Math.min(...other.map((i) => i.x)) - b.x - b.w : b.x - Math.max(...other.map((i) => i.x + i.w));
      return Math.max(1 / 3, Math.min(1, Math.asin(clamp01((room + em * (other.length ? 0.12 : -0.2)) / drop(b))) / ((angle * Math.PI) / 180)));
    });

    // what hangs above the word: a line of text there shortens the visible threads, and there is no rail
    const above = items.filter((i) => i.line === line - 1), floor = above.length ? Math.max(...above.map((i) => i.base)) + em * 0.06 : -Infinity;
    const seen = Math.max(0, Math.min(L, top - floor)), fade = Math.min(smooth(q / 0.07), smooth((1 - q) / 0.07));
    const doc = el.ownerDocument, weight = Math.max(2, em * 0.022);
    const bar = (x, y, wd, ht, role) => {
      const d = doc.createElement('span'); d.setAttribute('aria-hidden', 'true');
      d.style.cssText = `position:absolute;pointer-events:none;border-radius:${weight}px;background:${role === 'muted' ? 'color-mix(in srgb, var(--mm-color-muted) 55%, transparent)' : `var(--mm-color-${role})`};left:${x}px;top:${y}px;width:${wd}px;height:${ht}px;opacity:${fade.toFixed(3)}`;
      el.insertBefore(d, balls[0].node); return d;
    };
    const threads = prm.threads !== false && prm.threads !== 'false';
    if (threads && seen >= L) { const x0 = balls[0].x - em * 0.18, x1 = balls.at(-1).x + balls.at(-1).w + em * 0.18; bar(x0, pivot - weight * 2, x1 - x0, weight * 3, 'accent'); }

    balls.forEach((b, i) => {
      let deg = 0, dx = 0;
      if (i === 0) deg += s.first * caps[0];                     // clockwise swings a hanging thing to the left
      if (i === balls.length - 1) deg -= s.last * caps[1];
      // each strike runs down the row as a small shiver
      for (const hit of s.strikes) {
        const t = hit.age - (hit.dir > 0 ? i : balls.length - 1 - i) * 0.05;
        if (t > 0 && t < 1.2 && i > 0 && i < balls.length - 1) dx += hit.dir * hit.size * em * 0.045 * Math.sin(t * 14) * (1 - t / 1.2) ** 2;
      }
      const cx = b.x + b.w / 2;
      b.node.style.transformOrigin = `${cx - b.x}px ${pivot - b.y}px`;
      b.node.style.transform = `translateX(${dx.toFixed(2)}px) rotate(${deg.toFixed(3)}deg)`;
      if (threads && seen > L * 0.4) {
        const len = b.top - pivot - em * 0.03, vis = Math.min(len, seen);
        const t = bar(cx - weight / 2, pivot + len - vis, weight, vis, 'muted');
        t.style.transformOrigin = `50% ${vis - len}px`;
        t.style.transform = `translateX(${dx.toFixed(2)}px) rotate(${deg.toFixed(3)}deg)`;
      }
    });
  },
};
