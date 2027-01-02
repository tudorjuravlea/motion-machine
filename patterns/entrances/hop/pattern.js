// entrances/hop: the letters come like a line of children: each appears crouching, jumps, and lands with a
// small squash, one after another, a soft shadow under it while it is in the air. The last one jumps highest.
// At rest the slot is its plain text.
import { clamp01, smooth, linear, lettersOf, stamp, hold } from '../../../runtime/kit/letters.js';

const params = {
  seconds: { type: 'number', default: 2.2, meaning: 'length of the whole line of hops in seconds (0.8 to 6)' },
  height: { type: 'number', default: 0.55, meaning: 'how high a letter jumps, in letter heights (0.1 to 1.2)' },
  finale: { type: 'number', default: 2, meaning: 'how many times higher the last letter jumps (1 to 3)' },
  squash: { type: 'number', default: 1, meaning: 'how much a letter crouches and squashes, 0 (stiff) to 2' },
  shadow: { type: 'number', default: 0.6, meaning: 'strength of the shadow under a jumping letter, 0 (none) to 1' },
};
const DEFAULTS = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.default]));
const num = (v, lo, hi) => Math.min(hi, Math.max(lo, Number(v) || 0));
const CROUCH = 0.22, LAND = 0.72;
// height of a letter (1 = as set) against its own time: crouch, push off, fly, fall, squash, rebound
const SHAPE = [[0, 1], [0.18, 0.68], [CROUCH, 0.72], [0.31, 1.2], [0.47, 1], [0.69, 1.13], [0.79, 0.7], [0.9, 1.07], [1, 1]];
const along = (x) => {
  const j = Math.max(1, SHAPE.findIndex((s) => s[0] >= x)), [a, u] = SHAPE[j - 1], [b, v] = SHAPE[j];
  return u + (v - u) * smooth((x - a) / (b - a));
};

export default {
  name: 'hop',
  group: 'entrances',
  durationOf: (prm) => num(prm?.seconds ?? DEFAULTS.seconds, 0.8, 6),
  params,
  at(el, p, ctx) {
    const prm = { ...DEFAULTS, ...ctx.params };
    const q = linear(ctx, p);
    if (q >= 1) return;
    const letters = lettersOf(el), n = letters.length;
    if (!n) return;
    hold(el).style.visibility = 'hidden';
    const height = num(prm.height, 0.1, 1.2), finale = num(prm.finale, 1, 3), squash = num(prm.squash, 0, 2), shade = num(prm.shadow, 0, 1);
    const one = n > 1 ? 0.34 : 1, last = n > 1 ? 0.46 : 1, step = n > 1 ? (1 - last - 0.04) / (n - 1) : 0;
    letters.forEach((L, i) => {
      const end = n > 1 && i === n - 1, x = clamp01((q - i * step - (end ? 0.04 : 0)) / (end ? last : one));
      if (x <= 0) return;
      const air = clamp01((x - CROUCH) / (LAND - CROUCH)), high = 4 * air * (1 - air) * height * (end ? finale : 1) * L.em;
      const sy = 1 + (along(x) - 1) * squash * (end && x > LAND ? 1.25 : 1);
      if (shade && x < 1) {
        const s = el.ownerDocument.createElement('span'), away = clamp01(high / (L.em * 1.4));
        s.className = 'mm-hop__shadow';
        const w = L.w * (1 - 0.5 * away), tall = L.em * 0.1;
        Object.assign(s.style, { left: `${L.x + (L.w - w) / 2}px`, top: `${L.base - tall * 0.3}px`, width: `${w}px`, height: `${tall}px`, filter: `blur(${(L.em * (0.04 + 0.08 * away)).toFixed(2)}px)`, opacity: String(0.28 * shade * (1 - 0.6 * away) * smooth(x / 0.15) * (1 - smooth((x - 0.82) / 0.18))) });
        el.append(s);
      }
      const s = stamp(el, L);
      s.style.transformOrigin = `50% ${L.base - L.y}px`;
      s.style.opacity = String(smooth(x / 0.14));
      s.style.translate = `0 ${(-high).toFixed(2)}px`;
      s.style.scale = `${(1 + (1 - sy) * 0.65).toFixed(4)} ${sy.toFixed(4)}`;
    });
  },
};
