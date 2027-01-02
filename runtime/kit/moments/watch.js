// Twenty-four smart-watch tiles: one glanceable thing each, on a rounded card, quietly alive.
// The card is 146 by 116 with its label top left; everything on it reads in `cardInk`, `mute` and `accent`.
import { CHECK, HEART, ICON, TAU, arc, at, box, circle, clamp, clip, ease, g, glow, hump, line, mix, n2, path, press, rect, rnd, seg, text, wave } from './core.js';

const card = () => box(0, 0, 146, 116, 26, { fill: 'card', stroke: 'line', w: 1.2 });
/** A word shrunk until it fits `max`. */
const say = (o, str, x, y, size, max, s = {}) => { const w = o.m(String(str), size, { face: s.face ?? 'display' }); return text(str, x, y, w > max ? (size * max) / w : size, { ax: 0, fill: 'cardInk', ...s }); };
const label = (o, str, x = -59, max = 118, fill = 'mute') => say(o, str, x, -44, 9, max, { face: 'text', fill });
const small = (o, str, x, y, max, s) => say(o, str, x, y, 8.5, max, { face: 'text', fill: 'mute', ...s });
const pill = (o, str, x, y, w, on, s = {}) => g({ x, y, ...s }, box(0, 0, w, 19, 9.5, { fill: on ? 'accent' : 'hush' }), say(o, str, 0, 0, 8.5, w - 8, { ax: 0.5, face: 'text', fill: on ? 'onAccent' : 'cardInk' }));
const tick = (x, y, s, w, role) => g({ x, y, s }, path(CHECK, { stroke: role, w: w / s }));
const two = (n) => String(n).padStart(2, '0');
const group = (n) => Math.round(n).toLocaleString('en-US');
/** The place in a loop, so that 1 is 0 again. */
const loop = (u) => u - Math.floor(u);
const smooth = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${n2(x)} ${n2(y)}`).join('');
const tile = (title, dur, words, hits, draw, rest = 0.6) => ({ title, dur, rest, words, hits, draw: (u, o) => card() + [draw(u, o)].flat(3).join('') });

const items = {
  'focus-timer': tile('Focus timer', 6, ['Focus · 25 min', 'Deep work'], [], (u, o) => {
    const s = Math.floor(loop(u) * 6), k = 0.72 - 0.1 * ease.out(loop(u)) * (1 - at(u, 0.94, 1, 'io'));
    return [label(o, o.w[0]), arc(0, 2, 32, 0, 1, { stroke: 'hush', w: 7 }), arc(0, 2, 32, 0, k, { stroke: 'accent', w: 7 }),
      text(`24:${two(59 - s)}`, 0, 2, 18, { fill: 'cardInk' }), small(o, o.w[1], 0, 46, 100, { ax: 0.5 })];
  }, 0),
  'activity-rings': tile('Activity rings', 6, ['Activity', 'kcal', 'min', 'hrs'], [[0.04, 'slide'], [0.3, 'check']], (u, o) => {
    const k = at(u, 0.02, 0.28, 'io') * (1 - at(u, 0.9, 0.99, 'io'));
    const rings = [[35, 'accent', 0.88], [25, 'cardInk', 0.68], [15, 'mute', 0.93]];
    return [label(o, o.w[0]), rings.map(([r, role, to], i) => [arc(0, -1, r, 0, 1, { stroke: 'hush', w: 8 }), arc(0, -1, r, 0, Math.max(0.01, to * clamp(k * (1.25 - i * 0.12)) + 0.04 * seg(u, 0.3, 0.9) * k), { stroke: role, w: 8 })]),
      [[530, 'accent'], [21, 'cardInk'], [11, 'mute']].map(([n, role], i) => small(o, `${Math.round(n * k)} ${o.w[i + 1]}`, (i - 1) * 42, 46, 40, { ax: 0.5, fill: role }))];
  }),
  weather: tile('Weather', 6, ['Lakeside', 'Sunny · H 33 L 24'], [], (u, o) => {
    const p = 1 + 0.05 * wave(u, 2);
    return [label(o, o.w[0]), text('31°', -59, -22, 27, { ax: 0, fill: 'cardInk' }), small(o, o.w[1], -59, -2, 96),
      g({ x: 39, y: 27, r: 60 * u }, circle(0, 0, 21 * p, { fill: 'soft' }), circle(0, 0, 15 * p, { fill: 'accent' }),
        Array.from({ length: 12 }, (_, i) => g({ r: i * 30 }, line(0, -21, 0, -28 - 1.5 * wave(u, 4, i / 2), { stroke: 'accent', w: 3.4 }))))];
  }),
  'heart-rate': tile('Heart rate', 3, ['Heart rate', 'BPM', 'Zone 2 · Easy'], [], (u, o) => {
    const beat = [[0, 0], [17, 0], [21, -5], [25, 0], [29, 0], [32, -24], [36, 16], [39, 0], [45, 0], [49, -5], [54, 0], [62, 0]];
    const pts = [-2, -1, 0, 1, 2, 3].flatMap((i) => beat.map(([x, y]) => [-73 + i * 62 + x - loop(u * 2) * 62, 20 + y])), id = o.id('c');
    const n = [74, 70, 68, 73][Math.floor(loop(u) * 4)];
    return [circle(-56, -44, 2.8 + 0.8 * Math.max(0, wave(u, 4)), { fill: 'accent' }), label(o, o.w[0], -49, 100),
      text(String(n), -59, -20, 27, { ax: 0, fill: 'cardInk' }), small(o, o.w[1], -59 + o.m(String(n), 27) + 3, -14, 40),
      clip(id, box(0, 20, 144, 56, 0)), g({ clip: id }, path(smooth(pts), { stroke: 'soft', w: 6 }), path(smooth(pts), { stroke: 'accent', w: 2.6 })), small(o, o.w[2], -59, 46, 100)];
  }),
  breathe: tile('Breathe', 4, ['Mindful', 'Breathe in', 'Breathe out'], [], (u, o) => {
    const k = 0.5 - 0.5 * Math.cos(TAU * u), id = o.id('g'), out = loop(u) >= 0.5;
    return [label(o, o.w[0]), glow(id, [[0, 'accent', 1], [0.55, 'accent', 0.65], [1, 'accent', 0]]), circle(0, -3, 35, { stroke: 'mute', w: 1.2, dash: '3 4' }), circle(0, -3, mix(23, 39, k), { fill: `url(#${id})` }),
      say(o, o.w[out ? 2 : 1], 0, 44, 12, 120, { ax: 0.5 })];
  }, 0.25),
  stopwatch: tile('Stopwatch', 4, ['Stopwatch', 'Lap', 'Stop'], [[0.5, 'click']], (u, o) => {
    const t = 14.06 + loop(u) * 4, lapped = u >= 0.5 && u < 0.98;
    const laps = lapped ? [[3, '00:16.06'], [2, '00:07.42']] : [[2, '00:07.42'], [1, '00:05.18']];
    return [label(o, o.w[0], -59, 118, 'accent'), text(`00:${two(Math.floor(t))}.${two(Math.floor(loop(t) * 100))}`, -59, -23, 23, { ax: 0, fill: 'cardInk', face: 'mono' }), line(-59, -7, 59, -7, { stroke: 'line', w: 1 }),
      laps.map(([n, v], i) => g({ y: 3 + i * 12 }, small(o, `${o.w[1]} ${n}`, -59, 0, 60), text(v, 59, 0, 8.5, { ax: 1, fill: 'mute', face: 'mono' }))),
      pill(o, o.w[1], -31, 40, 56, false, { s: 1 - 0.1 * press(u, 0.46, 0.1) }), pill(o, o.w[2], 31, 40, 56, false), box(31, 40, 56, 19, 9.5, { fill: 'soft' }), say(o, o.w[2], 31, 40, 8.5, 48, { ax: 0.5, face: 'text', fill: 'cardInk' })];
  }, 0.3),
  'now-playing': tile('Now playing', 4, ['Now playing', 'Slow rain', 'Quiet Rooftops'], [], (u, o) => {
    return [label(o, o.w[0]), say(o, o.w[1], -59, -29, 13, 118), small(o, o.w[2], -59, -17, 118),
      Array.from({ length: 12 }, (_, i) => { const h = 5 + 31 * (0.5 + 0.5 * wave(u, 2 + (i % 3), rnd('eq', i))) * (0.4 + 0.6 * rnd('top', i)); return rect(-58 + i * 9.9, 24 - h, 7, h, 2, { fill: 'accent', op: i > 7 ? 0.6 : 1 }); }),
      line(-57, 41, 22, 41, { stroke: 'hush', w: 3.4 }), line(-57, 41, mix(-36, -14, loop(u)), 41, { stroke: 'accent', w: 3.4 }), text(`1:0${4 + Math.floor(loop(u) * 4)}`, -59, 50, 7.5, { ax: 0, fill: 'mute', face: 'mono' }),
      circle(45, 40, 13, { fill: 'accent' }), box(41.5, 40, 3.4, 11, 1, { fill: 'onAccent' }), box(48.5, 40, 3.4, 11, 1, { fill: 'onAccent' })];
  }),
  'your-ride': tile('Your ride', 4, ['Your ride', 'Arriving in', 'min', 'Here!'], [[0.05, 'slide'], [0.72, 'check']], (u, o) => {
    const k = at(u, 0.05, 0.72, 'io'), left = k > 0.97 ? null : Math.max(1, 4 - Math.floor(k * 4)), off = at(u, 0.93, 1, 'io');
    const P = [[-55, 46], [-30, 16], [0, 66], [46, 5]], q = (t, a) => (1 - t) ** 3 * P[0][a] + 3 * (1 - t) ** 2 * t * P[1][a] + 3 * (1 - t) * t * t * P[2][a] + t ** 3 * P[3][a];
    const way = (to) => smooth(Array.from({ length: 31 }, (_, i) => [q((i / 30) * to, 0), q((i / 30) * to, 1)]));
    return [label(o, o.w[0]), say(o, o.w[1], -59, -28, 14, 118), say(o, left == null ? o.w[3] : `${left} ${o.w[2]}`, -59, -11, 14, 118, { fill: 'accent' }),
      path(way(1), { stroke: 'mute', w: 2, dash: '1 6' }), circle(46, 5, 5, { stroke: 'cardInk', w: 2.2, op: k > 0.97 ? 0 : 1 }), path(way(k), { stroke: 'accent', w: 3, op: k < 0.01 ? 0 : 1 - off }),
      circle(q(k, 0), q(k, 1), 10 + 3 * press(u, 0.72, 0.16), { fill: 'soft', op: 1 - off }), circle(q(k, 0), q(k, 1), 5.5, { fill: 'accent', op: 1 - off }), off > 0 ? circle(-55, 46, 5.5, { fill: 'accent', op: off }) : ''];
  }, 0.8),
  charging: tile('Charging', 3, ['Charging', 'Full by 9:40 pm'], [[0.66, 'check']], (u, o) => {
    const n = u >= 0.66 && u < 0.98 ? 77 : 76, w = 92 * (n / 100), id = o.id('c');
    return [label(o, o.w[0]), text(String(n), -59, -19, 29, { ax: 0, fill: 'cardInk' }), small(o, '%', -59 + o.m(String(n), 29) + 4, -13, 20),
      box(-3, 20, 104, 36, 11, { stroke: 'mute', w: 2.4 }), box(54, 20, 5, 13, 2, { fill: 'mute' }), clip(id, rect(-50, 7, w, 26, 6)), rect(-50, 7, w, 26, 6, { fill: 'accent' }),
      g({ clip: id }, path(`M${n2(mix(-75, 50, loop(u * 2)))} 40l12-40h14l-12 40z`, { fill: 'onAccent', op: 0.35 })),
      g({ x: -3, y: 20, s: 1.6 + 0.2 * press(u, 0.64, 0.14) }, path('M1.5-8L-5 1.5H-0.5L-1.5 8L5-1.5H0.5Z', { fill: 'cardInk', stroke: 'card', w: 0.8 })), small(o, o.w[1], -59, 48, 118)];
  }),
  meeting: tile('Meeting', 3, ['In 12 min · 3:30', 'Design', 'review', 'Studio · 4 people', 'Slide to join'], [[0.28, 'slide'], [0.6, 'check']], (u, o) => {
    const k = at(u, 0.25, 0.6, 'io') * (1 - at(u, 0.78, 0.92, 'io')), x = mix(-47, 47, k);
    return [circle(-56, -44, 2.6, { fill: 'accent' }), label(o, o.w[0], -50, 105), say(o, o.w[1], -59, -27, 16, 118), say(o, o.w[2], -59, -9, 16, 118), small(o, o.w[3], -59, 7, 118),
      box(0, 35, 120, 27, 13.5, { fill: 'hush' }), rect(-60, 21.5, x + 60 + 13.5, 27, 13.5, { fill: 'soft', op: clamp(k * 5) }), say(o, o.w[4], 6, 35, 9, 76, { ax: 0.5, face: 'text', fill: 'cardInk', op: 1 - 0.7 * k }),
      g({ x, y: 35 }, circle(0, 0, 11.5, { fill: 'accent' }), path(k > 0.97 ? CHECK : 'M-5 0H5M1-4L5 0L1 4', { stroke: 'onAccent', w: 2 }))];
  }, 0),
  compass: tile('Compass', 5, ['Compass'], [], (u, o) => {
    const deg = 33 + 14 * Math.sin(TAU * u) + 3 * Math.sin(TAU * u * 3);
    return [label(o, o.w[0]), circle(0, -2, 35, { stroke: 'line', w: 1.4 }),
      g({ y: -2, r: -deg }, Array.from({ length: 36 }, (_, i) => (i % 9 ? g({ r: i * 10 }, line(0, -34, 0, -31, { stroke: 'mute', w: 1 })) : '')),
        ['N', 'E', 'S', 'W'].map((c, i) => g({ r: i * 90 }, line(0, -34, 0, -29, { stroke: 'cardInk', w: 2 }), text(c, 0, -22, 8.5, { fill: i ? 'cardInk' : 'accent' })))),
      path('M-5-2L0-27L5-2Z', { fill: 'accent' }), path('M-5-2L0 23L5-2Z', { fill: 'dim' }), circle(0, -2, 3.4, { fill: 'cardInk' }),
      text(`NE · ${String(Math.round(deg)).padStart(3, '0')}°`, 0, 46, 10.5, { fill: 'cardInk' })];
  }, 0.25),
  water: tile('Water', 4, ['Water', '/ 2 L'], [[0.3, 'click'], [0.36, 'pop-in']], (u, o) => {
    const k = at(u, 0.34, 0.52, 'out') * (1 - at(u, 0.86, 0.98, 'io')), lv = mix(8, -8, k), id = o.id('c'), amp = 2.2 + 3 * hump(u, 0.34, 0.4, 0.5, 0.8);
    const surf = (shift, s) => path(`M4 60${Array.from({ length: 15 }, (_, i) => `L${4 + i * 4} ${n2(lv + amp * wave(u, 2, i / 9 + shift))}`).join('')}V60Z`, s);
    const glass = 'M10-24H58L53 44H15Z', n = k > 0.5 ? '1.6' : '1.4';
    return [label(o, o.w[0]), text(n, -59, -20, 28, { ax: 0, fill: 'cardInk' }), small(o, o.w[1], -59 + o.m(n, 28) + 3, -14, 30),
      clip(id, path(glass)), g({ clip: id }, surf(0.4, { fill: 'soft' }), surf(0, { fill: 'accent' })), path(glass, { stroke: 'mute', w: 2.4 }),
      g({ x: -46, y: 34, s: 1 - 0.15 * press(u, 0.27, 0.12) }, circle(0, 0, 13, { fill: 'accent' }), path('M-6 0H6M0-6V6', { stroke: 'onAccent', w: 2.4 }))];
  }, 0.7),
  'next-prayer': tile('Next prayer', 5, ['Next prayer', 'Asr', 'in 1h 12m · 3:42 pm', 'Dhuhr'], [], (u, o) => {
    const x = mix(0, 22, 0.5 - 0.5 * Math.cos(TAU * u)), br = 0.5 + 0.5 * wave(u, 2), id = o.id('g');
    return [label(o, o.w[0]), say(o, o.w[1], -59, -25, 20, 100), small(o, o.w[2], -59, -8, 88, { fill: 'accent' }),
      glow(id, [[0.3, 'accent', 0.5], [1, 'accent', 0]]), g({ x: 43, y: 11 }, circle(0, 0, 21 + 4 * br, { fill: `url(#${id})` }), g({ s: 2, r: 4 * wave(u) }, path(ICON.moon, { fill: 'accent' })), g({ x: 12, y: -9, s: 0.8 + 0.3 * br }, path('M0-7L1.8-2L7-1.8L2.9 1.5L4.4 6.6L0 3.6L-4.4 6.6L-2.9 1.5L-7-1.8L-1.8-2Z', { fill: 'cardInk' }))),
      line(-59, 34, 59, 34, { stroke: 'hush', w: 3 }), line(-59, 34, x, 34, { stroke: 'accent', w: 3 }), circle(x, 34, 5, { fill: 'cardInk' }), small(o, o.w[3], -59, 47, 50), small(o, o.w[1], 59, 47, 50, { ax: 1 })];
  }),
  'message-or-call': tile('Message or call', 4, ['Sam', 'Lunch at 1?', 'On my way!', 'Yes', 'Later', 'Call'], [[0.1, 'pop-in'], [0.4, 'click'], [0.46, 'pop-in']], (u, o) => {
    const a = at(u, 0.08, 0.18, 'over'), b = at(u, 0.44, 0.55, 'over'), off = at(u, 0.9, 0.98, 'io');
    const bubble = (str, side, y, k, on) => { const w = Math.min(104, o.m(String(str), 10, { face: 'text' }) + 18), x = side < 0 ? -59 : 59; return g({ y, ox: x, s: k, op: clamp(k * 2) * (1 - off) }, rect(side < 0 ? x : x - w, -11, w, 22, 10, { fill: on ? 'accent' : 'hush' }), say(o, str, side < 0 ? x + 9 : x - w + 9, 0, 10, w - 18, { face: 'text', fill: on ? 'onAccent' : 'cardInk' })); };
    return [circle(-56, -44, 2.8, { fill: 'accent' }), label(o, o.w[0], -49, 100), bubble(o.w[1], -1, -20, a), bubble(o.w[2], 1, 9, b, true),
      [3, 4, 5].map((i) => pill(o, o.w[i], (i - 4) * 41, 40, 37, false, { s: i === 3 ? 1 - 0.14 * press(u, 0.36, 0.12) : 1 }))];
  }),
  'price-chart': tile('Price chart', 4, ['Shares · today', '+2.4% today'], [[0.05, 'slide']], (u, o) => {
    const k = at(u, 0.02, 0.55, 'io') * (1 - at(u, 0.9, 1, 'io')), n = 13 + 5 * k, Y = [44, 47, 37, 31, 35, 27, 28, 36, 39, 30, 27, 33, 31, 15, 12, 25, 23, 14, 20];
    const at2 = (i) => [-59 + i * 6.5, Y[i]], full = Math.floor(n), f = n - full, last = full < 18 ? [mix(at2(full)[0], at2(full + 1)[0], f), mix(Y[full], Y[full + 1], f)] : at2(18);
    const pts = [...Array.from({ length: full + 1 }, (_, i) => at2(i)), last], id = o.id('g');
    return [label(o, o.w[0]), text(`$${group(1284 + (44 - last[1]) * 1.4)}`, -59, -23, 22, { ax: 0, fill: 'cardInk' }), path('M-59-3L-55.500-9L-52-3Z', { fill: 'accent' }), small(o, o.w[1], -48, -6, 100, { fill: 'accent' }),
      glow(id, [[0, 'accent', 0.35], [1, 'accent', 0.05]]), path(`${smooth(pts)}L${n2(last[0])} 52H-59Z`, { fill: 'soft', op: 0.7 }), path(smooth(pts), { stroke: 'accent', w: 2.4 }), circle(...last, 7, { fill: 'soft' }), circle(...last, 3.8, { fill: 'accent' })];
  }, 0.7),
  'do-not-disturb': tile('Do not disturb', 3.5, ['Do Not', 'Disturb', 'Off', 'On until 7:00 am'], [[0.24, 'click'], [0.74, 'click']], (u, o) => {
    const k = at(u, 0.24, 0.34, 'over') * (1 - at(u, 0.74, 0.84, 'io'));
    return [g({ x: -51, y: -40, r: -10 * k, s: 1.15 }, path(ICON.moon, { fill: k > 0.5 ? 'accent' : 'mute' })), say(o, o.w[0], -59, -18, 16, 118), say(o, o.w[1], -59, 0, 16, 118), small(o, o.w[k > 0.5 ? 3 : 2], -59, 16, 118),
      box(-33, 39, 52, 27, 13.5, { fill: 'hush' }), box(-33, 39, 52, 27, 13.5, { fill: 'accent', op: clamp(k) }), circle(mix(-46, -20, k), 39, 11, { fill: k > 0.5 ? 'onAccent' : 'cardInk' })];
  }, 0.5),
  sleep: tile('Sleep', 4, ['Last night', 'Slept 7h 42m', 'Light', 'Deep'], [[0.04, 'slide']], (u, o) => {
    const H = [14, 24, 33, 42, 28, 21, 39, 49, 31, 25, 42, 35, 21, 16, 28, 11], x = -57 + 114 * (0.5 - 0.5 * Math.cos(TAU * u)), near = clamp(Math.round((x + 55) / 7.3), 0, 15), tag = o.w[H[near] > 32 ? 3 : 2];
    return [label(o, o.w[0]), say(o, o.w[1], -59, -29, 14, 118),
      H.map((h, i) => box(-55 + i * 7.3, 40 - h / 2, 4.8, h, 2.4, { fill: h > 32 || i === near ? 'accent' : 'soft' })),
      line(x, -10, x, 40, { stroke: 'cardInk', w: 1.2 }), g({ x: clamp(x, -44, 44), y: -14 }, box(0, 0, 30, 12, 6, { fill: 'accent' }), say(o, tag, 0, 0, 7.5, 26, { ax: 0.5, face: 'text', fill: 'onAccent' })),
      text('11 pm', -59, 49, 7.5, { ax: 0, fill: 'mute', face: 'text' }), text('7 am', 59, 49, 7.5, { ax: 1, fill: 'mute', face: 'text' })];
  }, 0.5),
  'air-quality': tile('Air quality', 5, ['Air quality', 'Good'], [], (u, o) => {
    const v = 42 + 6 * Math.sin(TAU * u) + 2 * Math.sin(TAU * u * 3), a = mix(-0.25, 0.25, v / 100) * TAU * 1;
    return [label(o, o.w[0]), arc(0, 7, 39, -0.25, 0.25, { stroke: 'hush', w: 8 }), arc(0, 7, 39, -0.25, -0.02, { stroke: 'accent', w: 8 }), arc(0, 7, 39, 0.04, 0.12, { stroke: 'mute', w: 8 }), arc(0, 7, 39, 0.18, 0.25, { stroke: 'cardInk', w: 8 }),
      line(0, 7, 27 * Math.sin(a), 7 - 27 * Math.cos(a), { stroke: 'cardInk', w: 3.4 }), circle(0, 7, 5.5, { fill: 'cardInk' }), text(String(Math.round(v)), 0, 29, 19, { fill: 'cardInk' }), say(o, o.w[1], 0, 47, 9.5, 100, { ax: 0.5, face: 'text', fill: 'accent' })];
  }),
  'today-list': tile('Today', 5, ['Today', 'Morning run', 'Send the notes', 'Ship version 2', 'Read 10 pages'], [[0.16, 'check'], [0.34, 'check'], [0.52, 'check'], [0.7, 'check']], (u, o) => {
    const done = [0.16, 0.34, 0.52, 0.7].map((t) => at(u, t, t + 0.07, 'over') * (1 - at(u, 0.92, 0.98, 'io'))), n = done.filter((k) => k > 0.5).length;
    return [label(o, o.w[0]), text(String(n), -59, -24, 23, { ax: 0, fill: 'cardInk' }), small(o, '/ 4', -42, -20, 30),
      done.map((k, i) => { const y = -3 + i * 15, on = k > 0.5, str = String(o.w[i + 1]), w = Math.min(100, o.m(str, 9.5, { face: 'text' })); return [circle(-53, y, 5.5, { stroke: 'mute', w: 1.4 }), g({ x: -53, y, s: k }, circle(0, 0, 6, { fill: 'accent' }), tick(0, 0, 0.75, 1.8, 'onAccent')), say(o, str, -42, y, 9.5, 100, { face: 'text', fill: on ? 'mute' : 'cardInk' }), on ? line(-42, y, -42 + w * clamp(k), y, { stroke: 'mute', w: 1 }) : '']; })];
  }, 0.85),
  'world-clock': tile('World clock', 6, ['Home · Away'], [], (u, o) => {
    const hnd = (turn, len, w, role, tail = 0) => line(-tail * Math.sin(turn * TAU), -3 + tail * Math.cos(turn * TAU), len * Math.sin(turn * TAU), -3 - len * Math.cos(turn * TAU), { stroke: role, w });
    return [label(o, o.w[0]), circle(0, -3, 34, { stroke: 'line', w: 1.4 }), Array.from({ length: 12 }, (_, i) => g({ y: -3, r: i * 30 }, line(0, -31, 0, i % 3 ? -28 : -25, { stroke: i % 3 ? 'mute' : 'cardInk', w: i % 3 ? 1.4 : 2.4 }))),
      hnd(-0.152, 18, 3.6, 'cardInk'), hnd(0.155, 26, 2.6, 'cardInk'), hnd(loop(u + 0.22), 28, 1.2, 'accent', 7), circle(0, -3, 3.4, { fill: 'accent' }),
      text('10:09', -59, 45, 10.5, { ax: 0, fill: 'cardInk' }), text('4:09', 59, 45, 10.5, { ax: 1, fill: 'mute' })];
  }, 0),
  'wallet-pay': tile('Wallet', 3.6, ['Wallet', 'Hold near', 'reader to pay', 'Paid 12.50', 'Corner café'], [[0.46, 'check']], (u, o) => {
    const paid = u >= 0.46 && u < 0.92, k = at(u, 0.46, 0.56, 'over') * (1 - at(u, 0.88, 0.92)), y = -2 * wave(u, 2) * (paid ? 0 : 1);
    return [label(o, o.w[0]), g({ y: -6 + y, s: 1 - 0.06 * press(u, 0.42, 0.12) }, box(0, 0, 104, 52, 10, { fill: 'accent' }), rect(-44, -19, 18, 13, 3, { fill: 'onAccent', op: 0.35 }), text('•••• 2048', -44, 15, 9, { ax: 0, fill: 'onAccent', face: 'mono' }),
      g({ y: -6, s: k }, circle(0, 0, 13, { fill: 'card' }), tick(0, 0, 1.3, 2.8, 'accent'))),
      say(o, o.w[paid ? 3 : 1], 0, 34, 13, 120, { ax: 0.5, fill: paid ? 'accent' : 'cardInk' }), small(o, o.w[paid ? 4 : 2], 0, 47, 110, { ax: 0.5 })];
  }, 0.7),
  'voice-listening': tile('Listening', 5, ['Listening...', '"Set a timer for 10', 'minutes"'], [[0.1, 'key-phone'], [0.22, 'key-phone'], [0.34, 'key-phone'], [0.46, 'key-phone'], [0.58, 'key-phone'], [0.7, 'check']], (u, o) => {
    const a = String(o.w[1]), b = String(o.w[2]), n = Math.round((a.length + b.length) * seg(u, 0.06, 0.68)), off = at(u, 0.92, 0.99);
    return [circle(-56, -44, 2.6 + 0.9 * Math.max(0, wave(u, 5)), { fill: 'accent' }), label(o, o.w[0], -49, 100),
      Array.from({ length: 18 }, (_, i) => { const env = 1 - Math.abs(i - 8.5) / 10, h = 4 + 34 * env * env * Math.abs(wave(u, 4 + (i % 4), rnd('v', i))); return box(-52 + i * 6.1, -10, 3.8, h, 1.9, { fill: 'accent' }); }),
      g({ op: 1 - off }, say(o, a.slice(0, n), -59, 27, 11, 118), n > a.length ? say(o, b.slice(0, n - a.length), -59, 42, 11, 118) : '')];
  }, 0.8),
  alarm: tile('Alarm', 2, ['Alarm', 'Gym day', 'Snooze', 'Stop', 'AM'], [[0.06, 'pop-in']], (u, o) => {
    const ring = hump(u, 0.04, 0.12, 0.6, 0.76), r = 16 * ring * wave(u, 10);
    return [label(o, o.w[0]), text('6:30', -59, -20, 27, { ax: 0, fill: 'cardInk' }), small(o, o.w[4], -59 + o.m('6:30', 27) + 3, -14, 24), small(o, o.w[1], -59, 1, 70),
      g({ x: 41, y: -7, r, oy: -15 }, g({ s: 2.3 }, path('M-6.500 4.500C-4.500 2.500-5.200-1-4.600-3.400C-3.600-7.600 3.600-7.600 4.600-3.400C5.200-1 4.500 2.500 6.500 4.500Z', { fill: 'accent' }), circle(0, 7, 2, { fill: 'accent' }))),
      [-1, 1].map((s) => path(`M${41 + s * 21}-17q${s * 6} 9 0 18`, { stroke: 'accent', w: 2, op: ring * Math.abs(wave(u, 5)) })),
      pill(o, o.w[2], -31, 39, 56, false), pill(o, o.w[3], 31, 39, 56, true, { s: 1 + 0.04 * ring * wave(u, 5) })];
  }, 0),
  steps: tile('Steps', 5, ['Steps today', 'of 10,000', 'done'], [[0.04, 'slide'], [0.42, 'check']], (u, o) => {
    const k = at(u, 0.02, 0.4, 'io') * (1 - at(u, 0.9, 0.99, 'io')), n = 8430 * k + 24 * seg(u, 0.42, 0.88) * k, share = n / 10000;
    return [label(o, o.w[0]), arc(0, 1, 34, -0.375, 0.375, { stroke: 'hush', w: 8 }), share > 0.005 ? arc(0, 1, 34, -0.375, -0.375 + 0.75 * share, { stroke: 'accent', w: 8 }) : '',
      text(group(n), 0, 0, 16, { fill: 'cardInk' }), small(o, o.w[1], 0, 14, 52, { ax: 0.5 }), box(0, 43, 54, 16, 8, { fill: 'soft' }), say(o, `${Math.floor(share * 100)}% ${o.w[2]}`, 0, 43, 8.5, 48, { ax: 0.5, face: 'text' })];
  }, 0.7),
};
export default { name: 'watch', title: 'Watch tiles', box: [150, 120], items };
