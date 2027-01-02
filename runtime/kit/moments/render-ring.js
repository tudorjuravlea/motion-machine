// A glass card for a film being rendered: a comet of small dots runs round the ring, longer the faster it goes, slows in one heavy
// scene, and at 100 % a wave of dots rolls out and the card turns to "ready".
import { CHECK, TAU, arc, at, box, circle, clamp, clip, ease, g, glow, grad, line, mix, n2, path, rnd, seg, text } from './core.js';

const DUR = 10, S = 0.84, CY = 14, R = 61;
// u, share done, frames a second, seconds left: read off the beats of the run.
const RUN = [[0, 0, 0, 14], [0.06, 0, 0, 14], [0.083, 0.01, 19, 13], [0.125, 0.1, 30, 12], [0.167, 0.19, 28, 11], [0.208, 0.25, 15, 10], [0.25, 0.31, 19, 9], [0.292, 0.33, 3, 9], [0.333, 0.34, 5, 9], [0.375, 0.37, 24, 9], [0.417, 0.48, 41, 7], [0.458, 0.58, 24, 6], [0.5, 0.67, 37, 5], [0.542, 0.79, 41, 3], [0.583, 0.93, 44, 1], [0.625, 1, 0, 0], [1, 1, 0, 0]];
const read = (u, j) => { const i = Math.max(1, RUN.findIndex((r) => r[0] >= u)), a = RUN[i - 1], b = RUN[i]; return mix(a[j], b[j], seg(u, a[0], b[0])); };
const on = (q) => [R * Math.sin(TAU * q), CY - R * Math.cos(TAU * q)];
const T = (o, s, x, y, size, max, fill = 'cardInk', ax = 0, more) => text(s, x, y, Math.min(size, (size * max) / Math.max(1, o.m(s, size, { face: 'text' }))), { face: 'text', fill, ax, ...more });

/** The head, its tail of light and the dots it sheds; `v` is its speed, 0 to 1. */
function comet(o, u, p, v) {
  const [x, y] = on(p), long = 0.04 + 0.14 * v, id = o.id('h'), halo = o.id('n');
  const tail = [1, 0.62, 0.34, 0.16].map((k) => arc(0, CY, R, p - long * k, p, { stroke: k < 0.3 ? 'cardInk' : 'accent', w: 3 + 3.5 * (1 - k), op: 0.35 + 0.4 * (1 - k) })).join('');
  const dots = Array.from({ length: 80 }, (_, i) => { const life = (u * 14 + rnd('life', i)) % 1, back = life * (0.05 + 0.15 * v) * rnd('back', i), r = R + (rnd('off', i) - 0.5) * (6 + 26 * life * v), a = TAU * (p - Math.min(back, p)); return i / 80 > 0.15 + v ? '' : circle(r * Math.sin(a), CY - r * Math.cos(a), 2 * (1 - life) + 0.5, { fill: i % 4 ? 'accent' : 'cardInk', op: 0.9 * (1 - life) }); }).join('');
  return [glow(halo, [[0, 'accent', 0.5], [1, 'accent', 0]]), circle(x, y, 40 + 40 * v, { fill: `url(#${halo})`, op: 0.35 + 0.5 * v }), tail, dots, glow(id, [[0, 'cardInk', 1], [0.3, 'accent', 0.9], [1, 'accent', 0]]), circle(x, y, 10 + 4 * v, { fill: `url(#${id})` }), circle(x, y, 3, { fill: 'cardInk' })].join('');
}
/** A ring of small squares on a grid, as far out as r: one path, however many there are. */
const wave = (r, wide) => { let d = ''; for (let x = -126; x <= 126; x += 5.5) for (let y = -134; y <= 134; y += 5.5) { const far = Math.abs(Math.hypot(x, y - CY) - r); if (far < wide) { const s = n2(2.4 * (1 - far / wide) + 0.4); d += `M${n2(x)} ${n2(y)}h${s}v${s}h-${s}Z`; } } return d; };

const items = {
  'render-ring': {
    title: 'Render ring', dur: DUR, rest: 0.8,
    words: ['Brand Film', 'Rendering', 'Preparing', 'Scene 04 · Ray tracing', 'Ready · 4K HDR · 1:00', 'Exported · Just now', 'Play film'],
    hits: [[0.07, 'click'], [0.29, 'slide'], [0.625, 'pop-in'], [0.69, 'check'], [0.9, 'click']],
    draw(u, o) {
      const [name, doing, prep, slow, ready, out, play] = ['Brand Film', 'Rendering', 'Preparing', 'Scene 04 · Ray tracing', 'Ready · 4K HDR · 1:00', 'Exported · Just now', 'Play film'].map((d, i) => String(o.w[i] ?? d));
      const p = read(u, 1), fps = read(u, 2), v = clamp(fps / 44), done = u >= 0.665, k = at(u, 0.67, 0.72, 'over'), shock = seg(u, 0.622, 0.7), show = Math.min(at(u, 0, 0.045), 1 - at(u, 0.955, 1, 'io'));
      const comma = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ','), pct = String(Math.floor(p * 100 + 0.001)), left = u < 0.075 ? '—' : `${Math.round(read(u, 3))} s`;
      const pw = o.m(pct, 33, { face: 'text' }), id = o.id('c'), sheen = o.id('s'), ring = o.id('g');
      const head = [box(-97, -109, 30, 30, 9, { fill: 'hush', stroke: 'line', w: 1 }), box(-97, -109, 13, 10, 2.5, { fill: 'none', stroke: 'cardInk', w: 1.2 }), path('M-99-112L-94-109L-99-106Z', { fill: 'cardInk' }),
        T(o, name, -76, -114, 12, 150), T(o, done ? ready : `${doing} · ${comma(Math.round(p * 1440))} of 1,440 frames`, -76, -101, 8, 172, 'mute'),
        done ? '' : circle(100, -109, 12, { fill: 'hush' }) + line(97.5, -113, 97.5, -105, { stroke: 'cardInk', w: 1.6 }) + line(102.5, -113, 102.5, -105, { stroke: 'cardInk', w: 1.6 })].join('');
      const track = [circle(0, CY, R, { fill: 'none', stroke: 'hush', w: 4.5 }), grad(ring, [[0, 'accent'], [1, 'accent', 0.6]], [0, 0, 1, 1]), p >= 1 ? circle(0, CY, R, { fill: 'none', stroke: 'accent', w: done ? 5 : 4.5 }) : arc(0, CY, R, 0, p, { stroke: 'accent', w: 4.5 }), done ? circle(0, CY, R, { fill: 'none', stroke: 'accent', w: 12, op: 0.18 + 0.06 * Math.sin(TAU * u * 10) }) : '', p > 0.002 && !done ? circle(0, CY - R, 2.4, { fill: 'cardInk' }) : ''].join('');
      const middle = done
        ? g({ oy: CY, s: k }, circle(0, CY, 22, { fill: 'soft', stroke: 'accent', w: 1.4 }), g({ x: 0, y: CY, s: 1.5 }, path(CHECK, { stroke: 'cardInk', w: 1.6 })))
        : u < 0.65 ? text(pct, -5, CY - 4, 33, { face: 'text', fill: 'cardInk' }) + text('%', -5 + pw / 2 + 1, CY + 1, 12, { face: 'text', fill: 'mute', ax: 0 }) + T(o, u < 0.075 ? prep : u >= 0.28 && u < 0.36 ? slow : doing, 0, CY + 20, 8, 100, 'mute', 0.5) : circle(0, CY, 20, { fill: 'soft', op: seg(u, 0.65, 0.67) });
      const foot = done
        ? [T(o, out, -108, 110, 8, 130, 'mute'), g({ ox: 80, oy: 109, s: k * (1 - 0.06 * at(u, 0.89, 0.91) * (1 - at(u, 0.91, 0.94))) }, box(80, 109, 66, 25, 12.5, { fill: u >= 0.89 && u < 0.94 ? 'accent' : 'soft', stroke: 'accent', w: 1.2 }), path('M55 105.5L61 109L55 112.5Z', { fill: u >= 0.89 && u < 0.94 ? 'onAccent' : 'cardInk' }), T(o, play, 84, 109, 9, 42, u >= 0.89 && u < 0.94 ? 'onAccent' : 'cardInk', 0.5))].join('')
        : [T(o, `${fps.toFixed(1)} fps`, -108, 110, 8.5, 48), T(o, `${left} left`, -55, 110, 8.5, 60)].join('');
      return g({ s: S, op: 0.12 + 0.88 * show },
        box(5, 10, 246, 266, 22, { fill: 'hush' }), box(0, 0, 252, 268, 22, { fill: 'card' }),
        grad(sheen, [[0, 'cardInk', 0.09], [0.5, 'cardInk', 0]], [0, 0, 0.4, 1]), box(0, 0, 252, 268, 22, { fill: `url(#${sheen})`, stroke: 'line', w: 1.4 }),
        clip(id, box(0, 0, 250, 266, 21)), g({ clip: id }, track, u > 0.07 && u < 0.64 ? comet(o, u, p, v) : '', shock > 0 && shock < 1 ? path(wave(R + 100 * ease.out(shock), 14 + 16 * shock), { fill: 'accent', op: 1 - ease.in(shock) }) : ''),
        head, middle, foot);
    },
  },
};
export default { name: 'render-ring', title: 'Render ring', box: [220, 240], items };
