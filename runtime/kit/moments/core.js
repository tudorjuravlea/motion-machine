// What the small interface moments share (runtime/kit/moments/<set>.js, drawn by ui/moment, ui/moment-wall and ui/spec-sheet).
// A moment is one pure function, draw(u, o) -> SVG markup: u is its place in its own loop, 0 to 1, and o holds what it says and the
// size of its words in the brand's face. Nothing is kept between two frames, so any frame can be drawn alone.
// Colours are the brand's roles and nothing else: `ink`, `paper`, `accent`, `onAccent`, `card`, `cardInk`, `mute`, `line`, and the
// thin coats `soft` (the accent laid thin), `hush` (the ink laid thin) and `dim` (thicker than hush). Write them as paint('ink').
import { spring } from '../springs.js';
import { random } from '../random.js';

export const paint = (role) => (role === 'none' || role.startsWith('url(') ? role : `var(--mo-${role})`);
export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const mix = (a, b, k) => a + (b - a) * k;
export const n2 = (x) => Math.round(x * 100) / 100;
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** How far u is through a..b, 0 to 1. */
export const seg = (u, a, b) => (b <= a ? (u >= b ? 1 : 0) : clamp((u - a) / (b - a)));
/** Eases, 0 to 1. `over` passes its mark once and returns; `ring` rings like a spring; `fall` bounces on a floor. */
export const ease = {
  in: (x) => x ** 3, out: (x) => 1 - (1 - x) ** 3, io: (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2), sin: (x) => 0.5 - Math.cos(Math.PI * x) / 2,
  over: (x) => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2, back: (x) => 2.7 * x ** 3 - 1.7 * x ** 2,
  ring: (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 2 ** (-9 * x) * Math.sin((x * 9 - 0.75) * (TAU / 3)) + 1),
  fall: (x) => { const n = 7.5625, d = 2.75; return x < 1 / d ? n * x * x : x < 2 / d ? n * (x - 1.5 / d) ** 2 + 0.75 : x < 2.5 / d ? n * (x - 2.25 / d) ** 2 + 0.9375 : n * (x - 2.625 / d) ** 2 + 0.984375; },
};
/** seg with an ease: how far from a to b, eased. */
export const at = (u, a, b, e = 'out') => ease[e](seg(u, a, b));
/** There and back: 0, up between a and b, 1, down between c and d, 0. */
export const hump = (u, a, b, c, d, up = 'out', down = 'io') => at(u, a, b, up) * (1 - at(u, c, d, down));
/** A press: 0, 1 while held, 0 again, from `t` for `len` of the loop. */
export const press = (u, t, len = 0.08) => hump(u, t, t + len * 0.35, t + len * 0.6, t + len);
/** A spring in the seconds since it set off, past its mark by `bounce`. */
export const springy = (s, bounce = 0.3, period = 0.4) => (s <= 0 ? 0 : spring(s, { bounce, period }));
/** A wave that closes on itself: -1 to 1, `k` turns a loop. */
export const wave = (u, k = 1, shift = 0) => Math.sin(TAU * (u * k + shift));
/** A number between 0 and 1 that is always the same for the same words. */
export const rnd = (...key) => random(key.join('|'))();

const attrs = (a = {}) => Object.entries(a).filter(([, v]) => v != null && v !== false).map(([k, v]) => ` ${k}="${typeof v === 'number' ? n2(v) : v}"`).join('');
/** Shared looks: { fill, stroke, w (line width), op, dash, cap, join, clip, mask, filter, extra }. A shape with a stroke and no fill is open. */
function look(s = {}) {
  const fill = s.fill ?? (s.stroke ? 'none' : 'ink');
  return attrs({ fill: paint(fill), stroke: s.stroke ? paint(s.stroke) : null, 'stroke-width': s.stroke ? s.w ?? 2 : null, 'stroke-linecap': s.stroke ? s.cap ?? 'round' : null, 'stroke-linejoin': s.stroke ? s.join ?? 'round' : null,
    opacity: s.op != null && s.op < 1 ? Math.max(0, Math.round(s.op * 1000) / 1000) : null, 'stroke-dasharray': s.dash, 'stroke-dashoffset': s.off, 'clip-path': s.clip ? `url(#${s.clip})` : null, mask: s.mask ? `url(#${s.mask})` : null, filter: s.filter ? `url(#${s.filter})` : null, 'fill-rule': s.rule }) + (s.extra ? ` ${s.extra}` : '');
}
/** How much of an open line is drawn: spread into a look, `line(..., { stroke: 'ink', ...drawn(0.4) })`. */
export const drawn = (k, from = 0) => (k >= 1 && from <= 0 ? {} : k <= 0 ? { op: 0 } : { dash: `${n2(k * 1000) / 1000} 2`, off: -from, extra: 'pathLength="1"' });
export const path = (d, s) => `<path d="${d}"${look(s)}/>`;
export const circle = (x, y, r, s) => (r <= 0 ? '' : `<circle cx="${n2(x)}" cy="${n2(y)}" r="${n2(r)}"${look(s)}/>`);
export const oval = (x, y, rx, ry, s) => (rx <= 0 || ry <= 0 ? '' : `<ellipse cx="${n2(x)}" cy="${n2(y)}" rx="${n2(rx)}" ry="${n2(ry)}"${look(s)}/>`);
/** A box by its middle. */
export const box = (x, y, w, h, r = 0, s) => (w <= 0 || h <= 0 ? '' : `<rect x="${n2(x - w / 2)}" y="${n2(y - h / 2)}" width="${n2(w)}" height="${n2(h)}" rx="${n2(Math.min(r, w / 2, h / 2))}"${look(s)}/>`);
/** A box by its left top corner. */
export const rect = (x, y, w, h, r = 0, s) => box(x + w / 2, y + h / 2, w, h, r, s);
export const line = (x0, y0, x1, y1, s) => path(`M${n2(x0)} ${n2(y0)}L${n2(x1)} ${n2(y1)}`, { stroke: 'ink', ...s });
export const poly = (pts, s, closed = true) => path(`M${pts.map(([x, y]) => `${n2(x)} ${n2(y)}`).join('L')}${closed ? 'Z' : ''}`, s);
/** Part of a ring, from angle a to b in turns from the top, clockwise. */
export function arc(x, y, r, a, b, s) {
  if (b - a <= 0.0005) return '';
  if (b - a >= 0.9995) return circle(x, y, r, { stroke: 'ink', fill: 'none', ...s });
  const p = (q) => [x + r * Math.sin(TAU * q), y - r * Math.cos(TAU * q)], [x0, y0] = p(a), [x1, y1] = p(b);
  return path(`M${n2(x0)} ${n2(y0)}A${n2(r)} ${n2(r)} 0 ${b - a > 0.5 ? 1 : 0} 1 ${n2(x1)} ${n2(y1)}`, { stroke: 'ink', ...s });
}
/** A group moved, turned (degrees), grown and faded about the point (ox, oy), which it is drawn around. */
export function g({ x = 0, y = 0, r = 0, s = 1, sx, sy, kx = 0, ox = 0, oy = 0, op, clip, mask, filter, blend } = {}, ...kids) {
  if (op != null && op <= 0) return '';
  const a = sx ?? s, b = sy ?? s, m = [];
  if (x + ox || y + oy) m.push(`translate(${n2(x + ox)} ${n2(y + oy)})`);
  if (r) m.push(`rotate(${n2(r)})`);
  if (kx) m.push(`skewX(${n2(kx)})`);
  if (a !== 1 || b !== 1) m.push(`scale(${Math.round(a * 1000) / 1000} ${Math.round(b * 1000) / 1000})`);
  if (ox || oy) m.push(`translate(${n2(-ox)} ${n2(-oy)})`);
  return `<g${attrs({ transform: m.join(' ') || null, opacity: op != null && op < 1 ? Math.round(op * 1000) / 1000 : null, 'clip-path': clip ? `url(#${clip})` : null, mask: mask ? `url(#${mask})` : null, filter: filter ? `url(#${filter})` : null, style: blend ? `mix-blend-mode:${blend}` : null })}>${kids.flat(3).join('')}</g>`;
}
/** Words. `size` in the moment's own units; `face` display (default), text or mono; `ax` 0 left, 0.5 middle, 1 right; y is the middle of a capital. */
export const text = (str, x, y, size, { ax = 0.5, face = 'display', weight, track, ...s } = {}) => `<text x="${n2(x)}" y="${n2(y + size * 0.355)}" font-size="${n2(size)}" style="font-family:var(--mm-font-${face});font-weight:${weight ?? `var(--mm-weight-${face === 'mono' ? 'text' : face})`};letter-spacing:${track != null ? `${track}em` : '0'}" text-anchor="${ax === 0 ? 'start' : ax === 1 ? 'end' : 'middle'}"${look(s)}>${esc(str)}</text>`;
/** The letters of a word, each with its own place: [{ c, i, x (its middle), w, x0 }], the word centred on `cx`. */
export function letters(str, size, o, cx = 0, opts) {
  const s = [...String(str)], full = o.m(s.join(''), size, opts), cut = s.map((_, i) => o.m(s.slice(0, i).join(''), size, opts));
  return s.map((c, i) => { const x0 = cut[i], w = (cut[i + 1] ?? full) - x0; return { c, i, w, x0: cx - full / 2 + x0, x: cx - full / 2 + x0 + w / 2 }; });
}
/** Definitions: an id is made the moment's own with o.id('name'), so two moments on one page never share one. */
export const clip = (id, ...kids) => `<clipPath id="${id}">${kids.flat(3).join('')}</clipPath>`;
export const mask = (id, ...kids) => `<mask id="${id}" maskUnits="userSpaceOnUse" x="-500" y="-500" width="1000" height="1000">${kids.flat(3).join('')}</mask>`;
/** Two shapes that melt into each other where they meet: a blur, then a steep edge. */
export const goo = (id, r = 4) => `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="${r}"/><feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 22 -9"/></filter>`;
export const blur = (id, x, y = x) => `<filter id="${id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${n2(x)} ${n2(y)}"/></filter>`;
/** A gradient of roles: stops [[place, role, opacity]], from (x0, y0) to (x1, y1) as shares of the shape. */
export const grad = (id, stops, [x0, y0, x1, y1] = [0, 0, 0, 1]) => `<linearGradient id="${id}" x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}">${stops.map(([p, r, op = 1]) => `<stop offset="${n2(p)}" stop-color="${paint(r)}" stop-opacity="${n2(op)}"/>`).join('')}</linearGradient>`;
export const glow = (id, stops) => `<radialGradient id="${id}">${stops.map(([p, r, op = 1]) => `<stop offset="${n2(p)}" stop-color="${paint(r)}" stop-opacity="${n2(op)}"/>`).join('')}</radialGradient>`;

// Small drawings many moments need, each about (0, 0) in a box of 24 by 24 unless it takes a size.
export const HEART = 'M0 8.5C-9 2.5-10-2.5-7.8-5.6-5.6-8.6-1.6-8 0-4.6 1.6-8 5.6-8.6 7.8-5.6 10-2.5 9 2.5 0 8.5Z';
export const starPath = (r = 9, k = 0.46, n = 5) => `M${Array.from({ length: n * 2 }, (_, i) => { const q = (Math.PI * i) / n, l = i % 2 ? r * k : r; return `${n2(l * Math.sin(q))} ${n2(-l * Math.cos(q))}`; }).join('L')}Z`;
export const CHECK = 'M-5 0.4L-1.5 4L5.2-3.8';
export const ICON = {
  home: 'M-8-0.5L0-8L8-0.5M-6-2V7.5H-2.2V2H2.2V7.5H6V-2', search: 'M5-1.5A6.5 6.5 0 1 1-8-1.5A6.5 6.5 0 1 1 5-1.5ZM3.2 3.2L8.5 8.5', heart: HEART,
  user: 'M4-4.2A4 4 0 1 1-4-4.2A4 4 0 1 1 4-4.2ZM-7.5 8C-7.5 0.8 7.5 0.8 7.5 8Z', bell: 'M-6.5 4.5C-4.5 2.5-5.2-1-4.6-3.4C-3.6-7.6 3.6-7.6 4.6-3.4C5.2-1 4.5 2.5 6.5 4.5ZM-2 7.2C-1 8.8 1 8.8 2 7.2', plus: 'M0-6V6M-6 0H6', cross: 'M-5-5L5 5M5-5L-5 5',
  lock: 'M-6-1H6V8H-6ZM-3.8-1V-4.2A3.8 3.8 0 0 1 3.8-4.2V-1', play: 'M-4.5-6.5L6.5 0L-4.5 6.5Z', send: 'M-8-0.5L8.5-8L2.5 8L-0.5 1.5Z', arrow: 'M-6.5 0H6.5M2-4.5L6.5 0L2 4.5', bolt: 'M1.5-8L-5 1.5H-0.5L-1.5 8L5-1.5H0.5Z', moon: 'M3-7.5A7.8 7.8 0 1 0 7.5 3A6.2 6.2 0 0 1 3-7.5Z',
};
export const icon = (name, x, y, size = 24, s) => g({ x, y, s: size / 24 }, path(ICON[name], { stroke: 'ink', w: 2, ...s }));
/** The arrow of a mouse, its tip at (x, y), pressed by k (0 to 1). */
export const cursor = (x, y, k = 0, { s = 1, op = 1, fill = 'paper', stroke = 'ink' } = {}) => g({ x, y, s: s * (1 - 0.16 * k), op }, path('M0 0V15.2L3.9 11.7L6.6 17.6L9.4 16.3L6.8 10.6H12Z', { fill, stroke, w: 1.5 }));
/** A fingertip on a screen. */
export const finger = (x, y, k = 0, { r = 7, op = 1 } = {}) => g({ x, y, op }, circle(0, 0, r * (1 - 0.2 * k), { fill: 'dim', stroke: 'mute', w: 1 }));
/** Where a hand is at u: stops [[u, x, y]], eased from each to the next, bowed a little by `bow`. */
export function hand(u, stops, bow = 0.08) {
  if (u <= stops[0][0]) return { x: stops[0][1], y: stops[0][2] };
  for (let i = 1; i < stops.length; i++) {
    const [b, x1, y1] = stops[i], [a, x0, y0] = stops[i - 1];
    if (u < b) { const k = ease.io(seg(u, a, b)), q = Math.sin(Math.PI * k) * bow; return { x: mix(x0, x1, k) - (y1 - y0) * q, y: mix(y0, y1, k) + (x1 - x0) * q }; }
  }
  return { x: stops.at(-1)[1], y: stops.at(-1)[2] };
}
/** n bits thrown out from (x, y), k of the way (0 to 1): confetti, sparks, dust. `to` [x, y, angle, i] draws one. */
export const burst = (n, x, y, r, k, key, to) => (k <= 0 || k >= 1 ? '' : Array.from({ length: n }, (_, i) => { const q = TAU * ((i + 0.6 * rnd(key, i)) / n), l = r * (0.65 + 0.5 * rnd(key, i, 'r')) * ease.out(k); return to(x + l * Math.cos(q), y + l * Math.sin(q), (q * 360) / TAU, i); }).join(''));

/** How wide words are when no page can measure them (in a test): a letter's usual share of its size. */
export const roughly = (str, size) => [...String(str)].reduce((w, c) => w + size * (/[ilI.,:;'|!]/.test(c) ? 0.3 : /[mwMW@]/.test(c) ? 0.9 : /[A-Z0-9]/.test(c) ? 0.66 : c === ' ' ? 0.27 : 0.56), 0);
