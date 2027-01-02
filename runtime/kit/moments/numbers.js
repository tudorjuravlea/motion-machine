// Thirty-six ways to change a number. Every cell shows one value going somewhere and coming back, in a six second loop.
import { HEART, TAU, arc, at, blur, box, burst, circle, clamp, clip, ease, g, line, mix, n2, path, poly, oval, rnd, seg, starPath, text, wave } from './core.js';

const DUR = 6;
/** A value through stops [[u, value]], eased from each to the next; equal neighbours are a hold. */
const kf = (u, stops, e = 'io') => { for (let i = 1; i < stops.length; i++) { const [b, y] = stops[i], [a, x] = stops[i - 1]; if (u < b) return mix(x, y, ease[e](seg(u, a, b))); } return stops.at(-1)[1]; };
/** There at a, away at b. */
const on = (u, a, b) => u >= a && u < b;
/** A bump, 0 → 1 → 0, between a and b. */
const bump = (u, a, b) => Math.sin(Math.PI * seg(u, a, b));
const T = (s, x, y, size, fill = 'ink', more) => text(s, x, y, size, { fill, ...more });
const comma = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, ',');
/** Digits in places of one width, so a changing number does not shuffle sideways. */
const row = (s, y, size, pitch, fill, x = 0) => { const a = [...String(s)]; return a.map((c, i) => T(c, x + (i - (a.length - 1) / 2) * pitch, y, size, typeof fill === 'function' ? fill(i) : fill)).join(''); };
/** A window one line tall: the old word leaves upwards as the new one comes from below (dir -1 the other way). */
const roll = (id, x, y, size, a, b, k, fill = 'ink', dir = 1, wide = size * 1.4) => {
  if (k <= 0 || k >= 1 || a === b) return T(k >= 0.5 ? b : a, x, y, size, fill);
  const h = size * 1.05;
  return clip(id, box(x, y, wide, h, 0)) + g({ clip: id }, T(a, x, y - dir * h * k, size, fill, { op: 1 - k * 0.6 }), T(b, x, y + dir * h * (1 - k), size, fill, { op: 0.4 + k * 0.6 }));
};
/** A wheel of digits at a fraction between two of them. */
const wheel = (id, x, y, size, v, fill) => { const a = Math.floor(v); return roll(id, x, y, size, String(a % 10), String((a + 1) % 10), v - a, fill); };
const shrink = (o, s, size, max) => Math.min(size, (size * max) / Math.max(1, o.m(String(s), size)));
const tri = (x, y, r, up, fill = 'accent') => poly([[x - r, y + (up ? r : -r) * 0.7], [x + r, y + (up ? r : -r) * 0.7], [x, y - (up ? r : -r) * 0.8]], { fill });

// Dot shapes for the matrix (5 by 7) and the strokes the particles stand on.
const FONT = { 0: '01110 10001 10011 10101 11001 10001 01110', 1: '00100 01100 00100 00100 00100 00100 01110', 2: '01110 10001 00001 00010 00100 01000 11111', 3: '11110 00001 00001 01110 00001 00001 11110', 4: '00010 00110 01010 10010 11111 00010 00010', 5: '11111 10000 11110 00001 00001 10001 01110', 6: '00110 01000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 01000 01000 01000', 8: '01110 10001 10001 01110 10001 10001 01110', 9: '01110 10001 10001 01111 00001 00010 01100' };
const matrix = (d, cx, k) => FONT[d].split(' ').flatMap((r, y) => [...r].map((c, x) => { const px = cx + (x - 2) * 8, py = (y - 3) * 8, lit = c === '1' && rnd('dot', d, x, y) < k; return circle(px, py, lit ? 3.2 : 2.6, { fill: lit ? 'ink' : 'hush' }); })).join('');
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
const seven = (d, cx) => [['a', 0, -21, 1], ['b', 11, -10.5, 0], ['c', 11, 10.5, 0], ['d', 0, 21, 1], ['e', -11, 10.5, 0], ['f', -11, -10.5, 0], ['g', 0, 0, 1]].map(([s, x, y, flat]) => box(cx + x, y, flat ? 16 : 5.5, flat ? 5.5 : 16, 2.7, { fill: SEG[d].includes(s) ? 'accent' : 'hush' })).join('');
const STROKE = { 1: [[[-9, -16], [2, -27], [2, 27]]], 2: [[[-13, -14], [-8, -25], [4, -27], [13, -17], [11, -6], [-13, 26], [14, 26]]], 3: [[[-12, -22], [0, -27], [12, -20], [11, -8], [-2, -1], [11, 5], [13, 18], [1, 27], [-13, 21]]], 6: [[[11, -24], [0, -27], [-10, -17], [-13, 2], [-11, 19], [0, 27], [12, 20], [13, 7], [3, -1], [-12, 6]]] };
/** Places for `n` dots along a digit's strokes, two abreast. */
const dots = (str, n) => {
  const segs = [...str].flatMap((d, i) => STROKE[d].flatMap((p) => p.slice(1).map((b, j) => [p[j], b, (i - (str.length - 1) / 2) * 36]))), len = segs.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1])), all = len.reduce((s, l) => s + l, 0);
  return Array.from({ length: n }, (_, i) => { let d = (Math.floor(i / 2) / (n / 2)) * all, j = 0; while (d > len[j] && j < segs.length - 1) d -= len[j++]; const [a, b, x] = segs[j], k = d / len[j], nx = -(b[1] - a[1]) / len[j], ny = (b[0] - a[0]) / len[j], side = (i % 2 ? 2.6 : -2.6) + (rnd(str, i) - 0.5) * 2; return [x + mix(a[0], b[0], k) + nx * side, mix(a[1], b[1], k) + ny * side]; });
};
const P12 = dots('12', 150), P36 = dots('36', 150);

const dice = { 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
const BELL = 'M-15 12C-9 7-11-2-9.5-8C-8-14-4-15-2.5-15.5C-3-20 3-20 2.5-15.5C4-15 8-14 9.5-8C11-2 9 7 15 12Z';

const items = {
  'count-up': { title: 'Count Up', rest: 0, hits: [[0.14, 'slide'], [0.66, 'slide'], [0.82, 'check']], draw(u) { const v = kf(u, [[0, 36], [0.13, 36], [0.34, 18], [0.64, 18], [0.85, 36], [1, 36]]); return [T(String(Math.round(v)), 0, -7, 56), box(0, 29, 94, 3, 1.5, { fill: 'hush' }), box(-47 + (94 * v) / 72, 29, (94 * v) / 36, 3, 1.5, { fill: 'accent' })].join(''); } },
  'odometer': { title: 'Odometer', rest: 0, hits: [[0.07, 'slide'], [0.57, 'slide'], [0.76, 'check']], draw(u, o) {
    const v = kf(u, [[0, 136], [0.06, 136], [0.3, 128], [0.53, 128], [0.76, 136], [1, 136]]), ones = v % 10, tens = Math.floor(v / 10) % 10 + clamp(ones - 9);
    return [box(0, 0, 132, 55, 9, { fill: 'none', stroke: 'ink', w: 2.4 }), [0, 1, 2, 3].map((i) => { const x = -46.5 + i * 31; return box(x, 0, 27, 42, 4, { fill: i === 3 ? 'accent' : 'ink' }) + (i === 3 ? wheel(o.id('o'), x, 0, 27, v, 'onAccent') : i === 2 ? wheel(o.id('t'), x, 0, 27, tens, 'paper') : T(String(i), x, 0, 27, 'paper')); })].join(''); } },
  'flip-card': { title: 'Flip Card', rest: 0.6, hits: [[0.35, 'click'], [0.86, 'click']], draw(u, o) {
    const up = u < 0.6, k = up ? seg(u, 0.34, 0.43) : seg(u, 0.85, 0.94), from = up ? '09' : '10', to = up ? '10' : '09';
    return [0, 1].map((i) => { const x = i ? 27 : -27, a = from[i], b = to[i], j = clamp(k * 1.25 - i * 0.25), half = (d, top, id, sy = 1) => g({ oy: 0, sy }, clip(id, box(x, top ? -16.5 : 16.5, 48, 33, 0)) + g({ clip: id }, box(x, 0, 48, 66, 8, { fill: 'ink' }), T(d, x, 0, 44, 'paper')));
      return [half(j > 0 ? b : a, true, o.id(`a${i}`)), half(j < 1 ? a : b, false, o.id(`b${i}`)), j > 0 && j < 0.5 ? half(a, true, o.id(`c${i}`), 1 - j * 2) : '', j >= 0.5 && j < 1 ? half(b, false, o.id(`d${i}`), j * 2 - 1) : '', line(x - 24, 0, x + 24, 0, { stroke: 'paper', w: 1.6 })].join(''); }).join(''); } },
  'slot-machine': { title: 'Slot Machine', rest: 0.55, hits: [[0.17, 'whoosh'], [0.4, 'check'], [0.68, 'whoosh'], [0.86, 'click']], draw(u, o) {
    const win = on(u, 0.43, 0.68);
    return [box(0, 0, 125, 57, 11, { fill: 'none', stroke: 'ink', w: 2.4 }), line(-19, -22, -19, 22, { stroke: 'line', w: 1.2 }), line(19, -22, 19, 22, { stroke: 'line', w: 1.2 }), clip(o.id('w'), box(0, 0, 120, 52, 8)), g({ clip: o.id('w') }, [0, 1, 2].map((i) => {
      // Each reel runs a whole number of places and stops a beat after the one to its left.
      const a = [1, 2, 8][i], go = 10 + (7 - a + 10) % 10, back = 10 + (a - 7 + 10) % 10, v = a + go * ease.io(seg(u, 0.17, 0.34 + i * 0.035)) + back * ease.io(seg(u, 0.67, 0.81 + i * 0.035)), n = Math.floor(v), f = v - n, x = (i - 1) * 38, role = win ? 'accent' : 'ink';
      return T(String(n % 10), x, -f * 34, 33, role, { op: 1 - f * 0.6 }) + (f > 0.02 ? T(String((n + 1) % 10), x, (1 - f) * 34, 33, role, { op: 0.4 + f * 0.6 }) : ''); }))].join(''); } },
  'digit-roll': { title: 'Digit Roll', rest: 0.4, words: ['$'], hits: [[0.03, 'slide'], [0.55, 'slide']], draw(u, o) {
    const cur = String(o.w[0] ?? '$'), pitch = o.m('0', 34), sep = o.m(',', 34), size = Math.min(34, (34 * 150) / (o.m(cur, 34) + 4 * pitch + sep)), q = size / 34, cw = o.m(cur, size), full = cw + (4 * pitch + sep) * q, k0 = -full / 2, A = '2480', B = '3150';
    return [T(cur, k0, -2, size, 'accent', { ax: 0 }), [0, 1, 2, 3].map((i) => { const x = k0 + cw + ((i + 0.5) * pitch + (i ? sep : 0)) * q, j = ease.io(seg(u, 0.02 + i * 0.03, 0.14 + i * 0.03)), b = ease.io(seg(u, 0.54 + i * 0.03, 0.66 + i * 0.03)), v = mix(+A[i], +A[i] + (i === 3 ? 0 : 10 + +B[i] - +A[i]), j) + (i === 3 ? 0 : b * (10 + +A[i] - +B[i])); return wheel(o.id(`d${i}`), x, -2, size, v % 10, 'ink'); }), T(',', k0 + cw + (pitch + sep / 2) * q, -2, size)].join(''); } },
  'scramble': { title: 'Scramble', rest: 0, hits: [[0.31, 'slide'], [0.47, 'check'], [0.81, 'slide'], [0.97, 'check']], draw(u) {
    const back = u >= 0.65, k = back ? seg(u, 0.8, 0.98) : seg(u, 0.3, 0.48), from = back ? '8341' : '2026', to = back ? '2026' : '8341', tick = Math.floor(u * 90);
    return [0, 1, 2, 3].map((i) => { const x = (i - 1.5) * 31, done = k >= 0.4 + i * 0.2 || (k >= 1), busy = k > 0 && !done, c = busy ? String(Math.floor(rnd('s', i, tick) * 10)) : done ? to[i] : from[i]; return T(c, x, -5, 40, busy ? 'accent' : 'ink') + box(x, 22, 23, 2, 1, { fill: 'line' }); }).join(''); } },
  'motion-blur': { title: 'Motion Blur', rest: 0.6, hits: [[0.37, 'whoosh'], [0.88, 'whoosh']], draw(u, o) {
    const up = u < 0.65, k = up ? seg(u, 0.35, 0.47) : seg(u, 0.86, 0.98), s = Math.sin(Math.PI * k), v = (k > 0.5) === up ? '47' : '42', y = -4 + (k < 0.5 ? 1 : -1) * 12 * s, id = o.id('b');
    return k <= 0 || k >= 1 ? T(v, 0, -4, 55) : blur(id, 0, 6 * s) + g({ filter: id }, T(v, 0, y, 55), T(v, 0, y + 12 * s, 55, 'ink', { op: 0.35 })); } },
  'push-up': { title: 'Push Up', rest: 0.4, hits: [[0.18, 'slide'], [0.68, 'slide']], draw(u, o) {
    const up = u < 0.45, k = up ? at(u, 0.18, 0.27, 'io') : at(u, 0.68, 0.77, 'io'), a = up ? '7' : '8', b = up ? '8' : '7', now = on(u, 0.2, 0.7);
    return [roll(o.id('p'), -6, -3, 62, a, b, k, 'ink', up ? 1 : -1), tri(32, -3, 5, now)].join(''); } },
  'pop': { title: 'Pop', rest: 0.4, hits: [[0.05, 'pop-in'], [0.55, 'pop-in']], draw(u) {
    const v = on(u, 0.05, 0.55) ? '25' : '24', t = u < 0.5 ? 0.05 : 0.55, k = seg(u, t, t + 0.15), s = 1 + 0.24 * bump(u, t, t + 0.09);
    return [k > 0 && k < 1 ? circle(0, -5, 26 + 18 * ease.out(k), { fill: 'none', stroke: 'accent', w: 1.8, op: 1 - k }) : '', g({ oy: -5, s }, T(v, 0, -5, 54))].join(''); } },
  'retype': { title: 'Retype', rest: 0, hits: [[0.35, 'key-desktop'], [0.39, 'key-desktop'], [0.43, 'key-desktop'], [0.47, 'key-desktop'], [0.85, 'key-desktop'], [0.89, 'key-desktop'], [0.93, 'key-desktop'], [0.97, 'key-desktop']], draw(u, o) {
    const A = '2048', B = '1024', typed = (a, b, t) => { const k = seg(u, t, t + 0.16); if (k >= 1) return b; const n = Math.floor(k * 9); return n <= 4 ? a.slice(0, 4 - n) : b.slice(0, n - 4); }, v = u < 0.6 ? typed(A, B, 0.33) : typed(B, A, 0.83), size = 37, x = -o.m(A, size) / 2 - 3, busy = on(u, 0.33, 0.49) || u > 0.83;
    return [T(v, x, -3, size, 'ink', { ax: 0 }), box(x + (v ? o.m(v, size) : 0) + 4, -3, 2.4, 36, 1, { fill: 'accent', op: busy || wave(u, 8, 0.25) > -0.3 ? 1 : 0 })].join(''); } },
  'stagger': { title: 'Stagger', rest: 0.5, hits: [[0.22, 'slide'], [0.72, 'slide']], draw(u) {
    const up = u < 0.5, t = up ? 0.21 : 0.71, a = up ? '256' : '128', b = up ? '128' : '256';
    return [0, 1, 2].map((i) => { const k = seg(u, t + i * 0.025, t + 0.1 + i * 0.025), x = (i - 1) * 28; return k <= 0 ? T(a[i], x, -4, 44) : T(b[i], x, -4 + 22 * (1 - ease.over(k)), 44, 'ink', { op: clamp(k * 1.6) }); }).join(''); } },
  'dot-matrix': { title: 'Dot Matrix', rest: 0.8, hits: [[0.06, 'click'], [0.55, 'click']], draw(u) {
    const a = on(u, 0.1, 0.58) ? '19' : '36', t = u < 0.35 ? 0.1 : 0.58, k = Math.min(1, Math.abs(u - t) / 0.06 + 0.35);
    return matrix(a[0], -24, k) + matrix(a[1], 24, k); } },
  'seven-segment': { title: '7-Segment', rest: 0.4, hits: [[0.02, 'slide'], [0.26, 'check'], [0.56, 'slide'], [0.76, 'click']], draw(u) { const v = String(Math.round(kf(u, [[0, 28], [0.02, 28], [0.27, 36], [0.54, 36], [0.76, 28], [1, 28]], 'sin'))); return seven(v[0], -17) + seven(v[1], 17); } },
  'countdown': { title: 'Countdown', rest: 0.65, hits: [[0.34, 'slide'], [0.5, 'check'], [0.86, 'slide']], draw(u) {
    // The run down crosses the end of the loop, so it is read on a clock that starts at 0.84.
    const t = (u + 0.16) % 1, v = kf(t, [[0, 10], [0.22, 3], [0.48, 3], [0.66, 10], [1, 10]], 'sin');
    return [circle(0, -2, 31, { fill: 'none', stroke: 'hush', w: 4.5 }), arc(0, -2, 31, 0, v / 10, { stroke: 'accent', w: 4.5 }), T(String(Math.round(v)), 0, -2, 27)].join(''); } },
  'progress': { title: 'Progress', rest: 0, hits: [[0.24, 'slide'], [0.73, 'slide'], [0.93, 'check']], draw(u) {
    const v = kf(u, [[0, 100], [0.22, 100], [0.43, 24], [0.71, 24], [0.94, 100], [1, 100]]), end = -60 + 1.22 * v;
    return [box(1, 15, 122, 8, 4, { fill: 'hush' }), box((-60 + end) / 2, 15, end + 60, 8, 4, { fill: 'accent' }), T(`${Math.round(v)}%`, clamp(end, -34, 38), -17, 22)].join(''); } },
  'ring': { title: 'Ring', rest: 0, hits: [[0.07, 'slide'], [0.6, 'slide'], [0.75, 'check']], draw(u) { const v = kf(u, [[0, 72], [0.05, 72], [0.25, 18], [0.58, 18], [0.74, 72], [1, 72]]); return [circle(0, -1, 33, { fill: 'none', stroke: 'hush', w: 7 }), arc(0, -1, 33, 0, v / 100, { stroke: 'accent', w: 7 }), T(`${Math.round(v)}%`, 0, -1, 19)].join(''); } },
  'gauge': { title: 'Gauge', rest: 0.65, hits: [[0.36, 'whoosh'], [0.86, 'slide']], draw(u) {
    // The needle is on a spring: it passes 120 and comes back.
    const v = u < 0.6 ? mix(40, 120, ease.ring(seg(u, 0.34, 0.56))) : mix(120, 40, ease.io(seg(u, 0.83, 0.98))), q = v / 320 - 0.25, y = 14, a = TAU * q;
    return [arc(0, y, 42, -0.25, 0.25, { stroke: 'line', w: 2 }), arc(0, y, 42, -0.25, q, { stroke: 'accent', w: 2.6 }), Array.from({ length: 9 }, (_, i) => { const t = TAU * (i / 16 - 0.25); return line(34 * Math.sin(t), y - 34 * Math.cos(t), 41 * Math.sin(t), y - 41 * Math.cos(t), { stroke: 'mute', w: 1.4 }); }).join(''), line(0, y, 31 * Math.sin(a), y - 31 * Math.cos(a), { stroke: 'ink', w: 2.8 }), circle(0, y, 5, { fill: 'accent' }), T(String(Math.round(v)), 0, 39, 18)].join(''); } },
  'stopwatch': { title: 'Stopwatch', rest: 0.6, hits: [[0.24, 'click'], [0.45, 'click'], [0.75, 'whoosh']], draw(u) {
    const v = kf(u, [[0, 0], [0.24, 0], [0.45, 45], [0.72, 45], [0.94, 0], [1, 0]]), a = TAU * (v / 60), y = -8;
    return [box(0, y - 35, 13, 8, 2.5, { fill: 'ink' }), circle(0, y, 31, { fill: 'none', stroke: 'ink', w: 2.8 }), Array.from({ length: 12 }, (_, i) => { const t = (TAU * i) / 12; return line(25 * Math.sin(t), y - 25 * Math.cos(t), 28 * Math.sin(t), y - 28 * Math.cos(t), { stroke: 'mute', w: 1.2 }); }).join(''), arc(0, y, 17, 0, v / 60, { stroke: 'soft', w: 4 }), line(-6 * Math.sin(a), y + 6 * Math.cos(a), 25 * Math.sin(a), y - 25 * Math.cos(a), { stroke: 'accent', w: 2.2 }), circle(0, y, 3.4, { fill: 'ink' }), T(`0:${String(Math.round(v)).padStart(2, '0')}`, 0, 42, 18)].join(''); } },
  'price-drop': { title: 'Price Drop', rest: 0, words: ['$29', '$19'], hits: [[0.37, 'slide'], [0.76, 'slide'], [0.84, 'pop-in']], draw(u, o) {
    const was = String(o.w[0] ?? '$29'), now = String(o.w[1] ?? '$19'), one = Math.min(at(u, 0.4, 0.47, 'io'), 1 - at(u, 0.74, 0.82, 'io')), s2 = shrink(o, now, 40, 80), s1 = shrink(o, was, 46, 130), small = s1 * 0.5, w1 = o.m(was, small), w2 = o.m(now, s2), left = -(w1 + 7 + w2) / 2, x = mix(left + w1 / 2, 0, one), size = mix(small, s1, one), w = o.m(was, size), gone = at(u, 0.36, 0.43, 'io') * (u < 0.6 ? 1 : 0), show = u < 0.6 ? 1 - gone : at(u, 0.83, 0.91, 'over'), strike = 1 - clamp(one * 2.5);
    return [T(was, x, -4, size, one > 0.6 ? 'ink' : 'mute'), strike > 0 ? line(x - w / 2 - 2, -4, x - w / 2 - 2 + (w + 4) * strike, -4, { stroke: 'ink', w: 1.8 }) : '', show > 0 ? g({ ox: left + w1 + 7 + w2 / 2, oy: -4, s: Math.max(0.2, show), op: clamp(show) }, T(now, left + w1 + 7, -4, s2, 'accent', { ax: 0 })) : ''].join(''); } },
  'delta-badge': { title: 'Delta Badge', rest: 0, words: ['12%'], hits: [[0.2, 'slide'], [0.57, 'slide'], [0.75, 'pop-in']], draw(u, o) {
    const v = kf(u, [[0, 1284], [0.18, 1284], [0.4, 1146], [0.54, 1146], [0.74, 1284], [1, 1284]]), full = u < 0.19 ? 1 : at(u, 0.75, 0.82, 'over'), say = String(o.w[0] ?? '12%'), tw = o.m(say, 12), w = Math.max(52, tw + 24);
    return [T(comma(v), 0, -13, 33), box(0, 18, w, 18, 9, { fill: 'none', stroke: 'line', w: 1.4 }), full > 0 ? g({ oy: 18, s: full }, box(0, 18, w, 18, 9, { fill: 'accent' }), tri(-tw / 2 - 5, 18, 4, true, 'onAccent'), T(say, -tw / 2 + 3, 18, 12, 'onAccent', { ax: 0 })) : ''].join(''); } },
  'bar-labels': { title: 'Bar Labels', rest: 0.75, hits: [[0.44, 'slide'], [0.93, 'slide']], draw(u) {
    const A = [20, 34, 26, 40], B = [38, 30, 56, 70];
    return [line(-56, 39.5, 57, 39.5, { stroke: 'line', w: 1.4 }), A.map((a, i) => { const back = u < 0.08 ? 1 - ease.out(seg(u + 1, 0.93 + i * 0.03, 1.04 + i * 0.03)) : u > 0.9 ? 1 - ease.out(seg(u, 0.93 + i * 0.03, 1.04 + i * 0.03)) : at(u, 0.42 + i * 0.03, 0.54 + i * 0.03, 'over'), v = mix(a, B[i], back), x = -42 + i * 28; return box(x, 39 - v / 2, 18, v, 1, { fill: i === 3 ? 'accent' : 'ink' }) + T(String(Math.round(v)), x, 39 - v - 8, 10, 'mute'); }).join('')].join(''); } },
  'sparkline': { title: 'Sparkline', rest: 0.65, hits: [[0.34, 'slide'], [0.48, 'check'], [0.86, 'slide']], draw(u) {
    const A = [13, 4, 8, 0, 5, -3, 2, -1], B = [13, 6, 9, 1, -6, -1, -13, -23], k = at(u, 0.33, 0.49, 'io') * (1 - at(u, 0.85, 0.98, 'io')), pts = A.map((a, i) => [-66 + i * 13.2, mix(a, B[i], k)]), [x, y] = pts.at(-1), d = pts.map(([px, py]) => `${n2(px)} ${n2(py)}`).join('L');
    return [path(`M${d}L${n2(x)} 35L-66 35Z`, { fill: 'hush', op: 0.6 }), path(`M${d}`, { stroke: 'ink', w: 2 }), circle(x, y, 4.2, { fill: 'accent' }), T(String(Math.round(mix(36, 58, k))), x + 9, y, 18, 'ink', { ax: 0 })].join(''); } },
  'big-count': { title: 'Big Count', rest: 0.45, words: ['followers'], hits: [[0.02, 'slide'], [0.33, 'check'], [0.56, 'slide']], draw(u, o) {
    const v = kf(u, [[0, 980], [0.33, 12480], [0.54, 12480], [0.82, 980], [1, 980]]), say = String(o.w[0] ?? 'followers');
    return [T(comma(v), 0, -10, 35), T(say, 0, 15, shrink(o, say, 12, 150), 'mute', { face: 'text' })].join(''); } },
  'stepper': { title: 'Stepper', rest: 0.25, hits: [[0.06, 'click'], [0.44, 'click'], [0.5, 'click'], [0.56, 'click'], [0.94, 'click']], draw(u, o) {
    const T0 = [[0, 5, 6, 1], [0.44, 6, 5, -1], [0.5, 5, 4, -1], [0.56, 4, 3, -1], [0.94, 3, 4, 1]], P = [[0.04, 1], [0.43, -1], [0.49, -1], [0.55, -1], [0.93, 1], [0.99, 1]];
    // Before the first press of the loop the last one still stands.
    const i = T0.findLastIndex((s) => u >= (s[0] || 0.04)), [t, a, b, d] = i < 0 ? [0.94, 4, 5, 1] : T0[i], from = i < 0 ? 1 : at(u, t || 0.04, (t || 0.04) + 0.045, 'io'), lit = (side) => P.some(([s, w]) => w === side && on(u, s - 0.005, s + 0.05)) || (side === 1 && u < 0.02);
    const id = o.id('p');
    return [clip(id, box(0, 0, 130, 42, 21)), g({ clip: id }, lit(-1) ? box(-43.5, 0, 43, 42, 0, { fill: 'soft' }) : '', lit(1) ? box(43.5, 0, 43, 42, 0, { fill: 'soft' }) : ''), box(0, 0, 130, 42, 21, { fill: 'none', stroke: 'ink', w: 2.4 }), line(-22, -20, -22, 20, { stroke: 'line', w: 1.2 }), line(22, -20, 22, 20, { stroke: 'line', w: 1.2 }), line(-49, 0, -38, 0, { w: 2.4 }), line(38, 0, 49, 0, { w: 2.4 }), line(43.5, -5.5, 43.5, 5.5, { w: 2.4 }), roll(o.id('n'), 0, 0, 22, String(a), String(b), from, 'ink', d)].join(''); } },
  'like-plus-one': { title: 'Like +1', rest: 0.75, hits: [[0.08, 'click'], [0.42, 'pop-in']], draw(u, o) {
    const liked = !on(u, 0.1, 0.42), k = u < 0.3 ? at(u, 0.08, 0.15, 'io') : at(u, 0.47, 0.54, 'io'), s = 1.4 * (1 + (u < 0.3 ? 0 : 0.3 * bump(u, 0.42, 0.52))), b = seg(u, 0.41, 0.55);
    return [g({ x: -25, y: -5, s }, path(HEART, liked ? { fill: 'accent' } : { fill: 'none', stroke: 'ink', w: 1.7 })), burst(7, -25, -5, 28, b, 'like', (x, y) => circle(x, y, 2 * (1 - b), { fill: 'accent' })), roll(o.id('n'), 13, -5, 24, u < 0.3 ? '100' : '99', u < 0.3 ? '99' : '100', k, 'ink', u < 0.3 ? -1 : 1, 46)].join(''); } },
  'badge': { title: 'Badge', rest: 0.6, hits: [[0.3, 'pop-in'], [0.87, 'click']], draw(u) {
    const four = on(u, 0.31, 0.88), t = u - 0.23, r = t > 0 && t < 0.25 ? 14 * Math.sin(t * 60) * (1 - t / 0.25) : 0, s = 1 + 0.3 * bump(u, 0.3, 0.4) + 0.2 * bump(u, 0.87, 0.94);
    return [g({ oy: -14, r }, path(BELL, { fill: 'ink' }), circle(0, 16, 4.6, { fill: 'ink' })), g({ ox: 13, oy: -14, s }, circle(13, -14, 9.5, { fill: 'accent', stroke: 'paper', w: 2 }), T(four ? '4' : '3', 13, -14, 11, 'onAccent'))].join(''); } },
  'rating': { title: 'Rating', rest: 0.45, hits: [[0.18, 'slide'], [0.33, 'check'], [0.64, 'slide']], draw(u, o) {
    const v = kf(u, [[0, 3.2], [0.15, 3.2], [0.32, 4.8], [0.62, 4.8], [0.8, 3.2], [1, 3.2]]), star = starPath(8.6, 0.48);
    return [T(v.toFixed(1), 0, -16, 32), [0, 1, 2, 3, 4].map((i) => { const x = (i - 2) * 16.5, k = clamp(v - i), id = o.id(`s${i}`); return g({ x, y: 16 }, path(star, { fill: 'hush' }), k > 0 ? clip(id, box(-8.6 + 8.6 * k, 0, 17.2 * k, 20, 0)) + g({ clip: id }, path(star, { fill: 'accent' })) : ''); }).join('')].join(''); } },
  'dice': { title: 'Dice', rest: 0.75, hits: [[0.12, 'pop-in'], [0.4, 'whoosh'], [0.6, 'pop-in'], [0.9, 'whoosh']], draw(u) {
    // Two throws a loop: one lands on 3, the next, across the end of the loop, on 6 in the loud colour.
    const t = (u + 0.1) % 1, second = t >= 0.5, k = second ? seg(t, 0.5, 0.72) : seg(t, 0, 0.22), fly = Math.sin(Math.PI * k), r = k < 1 ? ease.out(k) * 360 : 0, face = k <= 0 ? (second ? 6 : 3) : k < 1 ? (k > 0.82 ? (second ? 3 : 6) : [2, 5, 3][Math.floor(k * 3.6)]) : second ? 3 : 6;
    const y = -2 - 20 * fly;
    return [oval(0, 31, 17 - 7 * fly, 4 - 1.5 * fly, { fill: 'hush' }), g({ y, r }, box(0, 0, 45, 45, 10, { fill: 'ink' }), dice[face].map(([x, py]) => circle(x * 10, py * 11.5, 4, { fill: face === 6 ? 'accent' : 'paper' })).join(''))].join(''); } },
  'abacus': { title: 'Abacus', rest: 0, hits: [[0.31, 'slide'], [0.4, 'click'], [0.81, 'slide'], [0.94, 'click']], draw(u) {
    const tens = kf(u, [[0, 3], [0.3, 3], [0.36, 1], [0.8, 1], [0.86, 3], [1, 3]]), ones = kf(u, [[0, 6], [0.34, 6], [0.43, 4], [0.84, 4], [0.93, 6], [1, 6]]);
    const beads = (y, n, role, faint) => Array.from({ length: 9 }, (_, i) => { const k = clamp(n - (8 - i)), x = -57 + i * 10.6 + 30 * ease.io(k); return box(x, y, 10, 16, 4.5, { fill: k > 0.5 ? role : faint }); }).join('');
    return [line(-64, -17, 66, -17, { stroke: 'line', w: 1.6 }), line(-64, 10, 66, 10, { stroke: 'line', w: 1.6 }), line(-66, -34, -66, 24, { w: 3 }), line(68, -34, 68, 24, { w: 3 }), beads(-17, tens, 'ink', 'dim'), beads(10, ones, 'accent', 'soft'), T(String(Math.round(tens) * 10 + Math.round(ones)), 0, 40, 15)].join(''); } },
  'tally': { title: 'Tally', rest: 0, hits: [[0.1, 'slide'], [0.62, 'click'], [0.68, 'click'], [0.75, 'check']], draw(u) {
    const v = kf(u, [[0, 13], [0.08, 13], [0.2, 7], [0.57, 7], [0.76, 13], [1, 13]], 'sin');
    const strokes = Array.from({ length: 13 }, (_, i) => { const k = clamp(v - i), grp = Math.floor(i / 5), j = i % 5, x0 = -55 + grp * 40; return k <= 0 ? '' : j === 4 ? line(x0 - 6, 1, x0 - 6 + 33 * k, 1 - 22 * k, { stroke: 'accent', w: 2.8 }) : line(x0 + j * 7, -26, x0 + j * 7, -26 + 32 * k, { w: 2.8 }); });
    return [...strokes, T(String(Math.round(v)), 0, 31, 15)].join(''); } },
  'scoreboard': { title: 'Scoreboard', rest: 0.5, words: ['HOME', 'AWAY'], hits: [[0.13, 'slide'], [0.2, 'check'], [0.75, 'slide']], draw(u, o) {
    const up = u < 0.5, k = up ? at(u, 0.11, 0.18, 'io') : at(u, 0.74, 0.81, 'io'), under = at(u, 0.18, 0.31) * (1 - at(u, 0.67, 0.76, 'io'));
    return [[-30, 30].map((x, i) => { const say = String(o.w[i] ?? ['HOME', 'AWAY'][i]); return T(say, x, -40, shrink(o, say, 10, 54), 'mute', { face: 'text' }) + box(x, -5, 46, 52, 8, { fill: 'ink' }); }).join(''), roll(o.id('h'), -30, -5, 34, up ? '2' : '3', up ? '3' : '2', k, 'paper', up ? 1 : -1), T('1', 30, -5, 34, 'paper'), circle(0, -13, 2.8, { fill: 'ink' }), circle(0, 3, 2.8, { fill: 'ink' }), under > 0 ? box(-53 + 23 * under, 28, 46 * under, 3, 1.5, { fill: 'accent' }) : ''].join(''); } },
  'calendar': { title: 'Calendar', rest: 0.3, words: ['DEC'], hits: [[0.47, 'slide'], [0.94, 'slide']], draw(u, o) {
    const t = (u + 0.07) % 1, k = t < 0.5 ? seg(t, 0, 0.16) : seg(t, 0.52, 0.68), top = t < 0.5 ? '21' : '22', under = t < 0.5 ? '22' : '21', say = String(o.w[0] ?? 'DEC');
    const page = (d) => box(0, 11, 68, 48, 2, { fill: 'card', stroke: 'line', w: 1.4 }) + T(d, 0, 11, 34, 'cardInk');
    return [page(k > 0 ? under : top), box(0, -24, 68, 22, 2, { fill: 'accent' }), T(say, 0, -24, shrink(o, say, 11, 58), 'onAccent'), circle(-15, -36, 3.2, { fill: 'ink' }), circle(15, -36, 3.2, { fill: 'ink' }), k > 0 && k < 1 ? g({ x: -6 * k, y: 30 * ease.in(k), r: -22 * k, oy: -12, op: 1 - ease.in(k) }, page(top)) : ''].join(''); } },
  'elevator': { title: 'Elevator', rest: 0.6, hits: [[0.31, 'slide'], [0.52, 'check'], [0.79, 'slide'], [0.99, 'check']], draw(u, o) {
    const down = on(u, 0.31, 0.75), v = kf(u, [[0, 8], [0.31, 8], [0.52, 1], [0.76, 1], [0.99, 8], [1, 8]], 'sin'), n = Math.floor(v), f = v - n;
    return [box(0, -1, 88, 68, 11, { fill: 'ink' }), tri(-22, -1, 7, !down), roll(o.id('f'), 12, -1, 34, String(n), String(Math.min(9, n + 1)), f, 'paper')].join(''); } },
  'dial': { title: 'Dial', rest: 0.45, hits: [[0.1, 'slide'], [0.31, 'click'], [0.65, 'slide'], [0.84, 'click']], draw(u) {
    const v = u < 0.5 ? mix(7, 3, ease.over(seg(u, 0.08, 0.32))) : mix(3, 7, ease.over(seg(u, 0.63, 0.85))), top = Math.round(v);
    return [tri(0, -40, 5.5, false), circle(0, 5, 40, { fill: 'ink' }), circle(0, 5, 15, { fill: 'paper', op: 0.16 }), Array.from({ length: 10 }, (_, i) => { const q = (TAU * (i - v)) / 10; return T(String(i), 30 * Math.sin(q), 5 - 30 * Math.cos(q), 10.5, i === top ? 'accent' : 'paper', i === top ? {} : { op: 0.7 }); }).join('')].join(''); } },
  'ruler': { title: 'Ruler', rest: 0.85, words: ['cm'], hits: [[0.01, 'slide'], [0.2, 'click'], [0.52, 'slide'], [0.72, 'click']], draw(u, o) {
    const v = kf(u, [[0, 175], [0.2, 160], [0.5, 160], [0.72, 175], [1, 175]]), unit = String(o.w[0] ?? 'cm'), n = String(Math.round(v)), w = o.m(n, 25), uw = o.m(unit, 11), x = -(w + 4 + uw) / 2;
    const ticks = Array.from({ length: 24 }, (_, i) => { const m = Math.ceil(v - 11) + i, px = (m - v) * 6.4, op = clamp((70 - Math.abs(px)) / 30), big = m % 5 === 0; return op <= 0 ? '' : line(px, big ? 2 : 6, px, big ? 22 : 18, { stroke: 'mute', w: 1.3, op }) + (m % 10 === 0 ? T(String(m), px, 31, 9, 'mute', { op }) : ''); }).join('');
    return [T(n, x, -22, 25, 'ink', { ax: 0 }), T(unit, x + w + 4, -18, 11, 'mute', { ax: 0, face: 'text' }), ticks, line(0, 0, 0, 25, { stroke: 'accent', w: 2.6 })].join(''); } },
  'particles': { title: 'Particles', rest: 0.65, hits: [[0.38, 'whoosh'], [0.87, 'whoosh']], draw(u) {
    const k = at(u, 0.37, 0.52, 'io') * (1 - at(u, 0.85, 0.99, 'io')), fly = Math.sin(Math.PI * k);
    return P12.map(([x, y], i) => { const [bx, by] = P36[(i * 7) % 150], dx = (rnd('px', i) - 0.5) * 44, dy = (rnd('py', i) - 0.5) * 36; return circle(mix(x, bx, k) + dx * fly, mix(y, by, k) + dy * fly - 2, 2.3, { fill: k > rnd('pc', i) * 0.6 + 0.2 ? 'accent' : 'ink' }); }).join(''); } },
};
for (const it of Object.values(items)) Object.assign(it, { dur: DUR });
export default { name: 'numbers', title: 'Numbers', box: [167, 110], items };
