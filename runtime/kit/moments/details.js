// Fifty-six tiny details, in rows of eight: loaders, dots, pulses, bounces, controls, signals and icons.
// Each sits about (0, 0) in a box of 100 and is drawn heavy enough to read very small. Loaders loop in silence.
import { CHECK, HEART, ICON, TAU, arc, at, box, circle, clamp, drawn, ease, g, glow, hump, line, mix, n2, oval, path, poly, press, rect, seg, starPath, text, wave } from './core.js';

const frac = (x) => ((x % 1) + 1) % 1;
const R = 26, W = 6;
const track = () => circle(0, 0, R, { fill: 'none', stroke: 'soft', w: W });
const ring = (a, b, s) => arc(0, 0, R, a, b, { stroke: 'accent', w: W, ...s });
const on = (q, r = R) => [r * Math.sin(TAU * q), -r * Math.cos(TAU * q)];
const dot = (x, y, r = 6.5, s = { fill: 'accent' }) => circle(x, y, r, s);
const row = (f) => [-1, 0, 1].map((d, i) => f(d * 19, i)).join('');
const floor = (y, w, op = 1) => oval(0, 24, w, 2.6, { fill: 'mute', op: 0.35 * op });
const pen = (d, s) => path(d, { stroke: 'accent', w: 5, ...s });
const ping = (k, from, to, w = 3) => circle(0, 0, mix(from, to, k), { stroke: 'accent', w, op: Math.min(1, 2.4 * (1 - k), 8 * k) });
/** An icon from the shared 24 box, drawn big with a heavy line. */
const big = (d, s) => g({ s: 2.9 }, path(d, { stroke: 'accent', w: 1.9, ...s }));
const beat = (u) => hump(u, 0.1, 0.24, 0.26, 0.42);
/** An ink blot that a clear middle turns into a ring. */
const radio = (k) => [circle(0, 0, 24, { stroke: k > 0.05 ? 'accent' : 'line', w: 5 }), circle(0, 0, 12.5 * k, { fill: 'accent' })].join('');

const items = {
  // Loaders
  sweep: { title: 'Sweep', dur: 2, rest: 0.35, draw: (u) => { const len = 0.5 - 0.35 * Math.cos(TAU * (u + 0.05)), mid = u + 0.08; return track() + ring(mid, mid + len); } },
  chase: { title: 'Chase', dur: 1, rest: 0.2, draw: (u) => track() + ring(u + 0.3, u + 0.55) },
  orbit: { title: 'Orbit', dur: 2, rest: 0.1, draw: (u) => { const h = ease.io(frac(u + 0.1)) - 0.08; return track() + ring(h - 0.32, h) + dot(...on(h), 5.8); } },
  split: { title: 'Split', dur: 2, rest: 0.25, draw: (u) => { const a = u + 0.05 * Math.sin(TAU * u * 2) - 0.1; return ring(a, a + 0.28) + ring(a + 0.5, a + 0.78); } },
  spinner: { title: 'Spinner', dur: 1, rest: 0.2, draw: (u) => { const head = Math.floor(u * 12 + 0.001) % 12; return Array.from({ length: 12 }, (_, i) => line(...on(i / 12, 13), ...on(i / 12, 27), { stroke: 'accent', w: 5, op: 1 - 0.075 * ((head - i + 12) % 12) })).join(''); } },
  trail: { title: 'Trail', dur: 1, rest: 0.25, draw: (u) => Array.from({ length: 16 }, (_, i) => ring(u + i * 0.045, u + i * 0.045 + 0.047, { op: (i + 1) / 16, cap: i === 15 ? 'round' : 'butt' })).join('') },
  dash: { title: 'Dash', dur: 2, rest: 0.1, draw: (u) => { const len = 0.072 + 0.018 * wave(u); return g({ r: 180 * u }, Array.from({ length: 8 }, (_, i) => ring(i / 8, i / 8 + len))); } },
  spark: { title: 'Spark', dur: 1, rest: 0.3, draw: (u) => Array.from({ length: 12 }, (_, i) => { const near = (1 + Math.cos(TAU * (i / 12 - u - 0.25))) / 2; return dot(...on(i / 12), 2 + 3.6 * near, { fill: 'accent', op: 0.35 + 0.65 * near }); }).join('') },
  // Dots
  wave: { title: 'Wave', dur: 1, rest: 0.05, draw: (u) => row((x, i) => dot(x, -10 * Math.sin(Math.PI * seg(frac(u - i * 0.13), 0.05, 0.4)))) },
  fade: { title: 'Fade', dur: 1, rest: 0.1, draw: (u) => row((x, i) => dot(x, 0, 6.5, { fill: 'accent', op: 0.25 + 0.75 * (0.5 + 0.5 * Math.cos(TAU * (u - i / 3))) ** 1.5 })) },
  steps: { title: 'Steps', dur: 1, rest: 0.1, draw: (u) => row((x, i) => dot(x, 11 - i * 11 - 6 * Math.max(0, Math.sin(TAU * (u - i * 0.16))), 6)) },
  scale: { title: 'Scale', dur: 1, rest: 0.4, draw: (u) => row((x, i) => dot(x, 0, 3.2 + 5.6 * Math.max(0, Math.cos(TAU * (u - 0.1 - i * 0.22))))) },
  merge: { title: 'Merge', dur: 1, rest: 0.05, draw: (u) => { const d = 3 + 17 * (0.5 + 0.5 * Math.cos(TAU * u)) ** 1.2, neck = clamp((13 - d) / 10); return [neck ? box(0, 0, 2 * d, 13 + 4 * neck, 0, { fill: 'accent' }) : '', dot(-d, 0, 9), dot(d, 0, 9)].join(''); } },
  trio: { title: 'Trio', dur: 2, rest: 0.05, draw: (u) => { const a = (2 / 3) * ease.io(frac(u * 1.999)) + (2 / 3) * Math.floor(u * 2); return [0, 1, 2].map((i) => dot(...on(i / 3 + a, 15))).join(''); } },
  shuffle: { title: 'Shuffle', dur: 2, rest: 0.05, draw: (u) => { const t = frac(u + 0.02) * 3, k = Math.floor(t), e = ease.io(seg(t - k, 0.35, 1)), r = 17 - 7 * Math.sin(Math.PI * e), a = (k + e) / 3; return [0, 1, 2].map((i) => dot(...on(i / 3 - a - 1 / 3, r), 6, { fill: i ? 'accent' : 'ink', op: i ? 0.5 : 1 })).join(''); } },
  switch: { title: 'Switch', dur: 2, rest: 0.02, draw: (u) => { const a = (Math.floor(u * 2) + ease.io(seg(frac(u * 2), 0.1, 0.85))) / 2, x = -15 * Math.cos(TAU * a), y = -13 * Math.sin(TAU * a); return dot(x, y, 7) + dot(-x, -y, 7, { fill: 'ink' }); } },
  // Pulses
  pulse: { title: 'Pulse', dur: 1, rest: 0.35, draw: (u) => circle(0, 0, mix(10, 30, ease.out(u)), { fill: 'accent', op: 0.4 * (1 - u) }) + dot(0, 0, 11.5) },
  bloom: { title: 'Bloom', dur: 2, rest: 0.2, draw: (u, o) => { const id = o.id('g'), r = 27 + 11 * wave(u, 1, 0.07); return `<defs>${glow(id, [[0, 'accent', 1], [0.45, 'accent', 0.7], [1, 'accent', 0]])}</defs>` + circle(0, 0, r, { fill: `url(#${id})` }); } },
  hollow: { title: 'Hollow', dur: 1, rest: 0.7, draw: (u) => { const w = 7.5 - 4 * Math.cos(TAU * (u - 0.18)); return circle(0, 0, 25 - w / 2, { stroke: 'accent', w }); } },
  zoom: { title: 'Zoom', dur: 1, rest: 0.02, draw: (u) => dot(0, 0, 15 + 9 * Math.cos(TAU * (u + 0.03))) },
  halo: { title: 'Halo', dur: 1, rest: 0.25, draw: (u) => circle(0, 0, 23 + 2.5 * wave(u), { stroke: 'accent', w: 4.5, op: 0.65 + 0.35 * wave(u) }) + dot(0, 0, 13) },
  beat: { title: 'Beat', dur: 1, rest: 0.6, draw: (u) => { const k = beat(u); return circle(0, 0, 18 + 5 * k, { stroke: 'accent', w: 4.5 }) + dot(0, 0, 7.5 + 3 * k); } },
  ripple: { title: 'Ripple', dur: 1, rest: 0.3, draw: (u) => [0, 0.5].map((p) => ping(frac(u + p), 6, 28)).join('') + dot(0, 0, 6 + 2.5 * hump(frac(u * 2), 0.7, 1, 1, 1) + 2.5 * (1 - seg(frac(u * 2), 0, 0.5))) },
  echo: { title: 'Echo', dur: 1, rest: 0.3, draw: (u) => [0, 1 / 3, 2 / 3].map((p) => ping(frac(u + p), 5, 34, 4)).join('') },
  // Bounces
  bounce: { title: 'Bounce', dur: 1, rest: 0.4, hits: [[0.02, 'pop-in']], draw: (u) => { const h = 4 * u * (1 - u); return floor(0, 10 - 4 * h, 1.3 - h) + dot(0, 14 - 35 * h, 8); } },
  drop: { title: 'Drop', dur: 1, rest: 0.7, hits: [[0.62, 'pop-in']], draw: (u) => { const k = seg(u, 0.05, 0.62), sq = hump(u, 0.6, 0.68, 0.7, 0.84), y = -26 + 42 * ease.in(k); return floor(0, 6 + 5 * k, 0.4 + k) + g({ op: seg(u, 0, 0.06), y: y + 3 * sq, sx: 1 + 0.5 * sq, sy: 1 - 0.35 * sq }, dot(0, 0, 8)); } },
  hop: { title: 'Hop', dur: 1, rest: 0.2, draw: (u) => { const y = u < 0.6 ? Math.sin(Math.PI * u / 0.6) * 24 : Math.sin(Math.PI * (u - 0.6) / 0.4) * 8; return floor(0, 10 - y / 6, 1.2 - y / 30) + dot(0, 13 - y, 8); } },
  float: { title: 'Float', dur: 2, rest: 0.25, draw: (u) => { const k = 0.5 + 0.5 * wave(u, 1, -0.06); return floor(0, 12 - 5 * k, 1.2 - 0.6 * k) + dot(0, 3 - 14 * k, 9.5); } },
  squash: { title: 'Squash', dur: 1, rest: 0.45, hits: [[0.02, 'pop-in']], draw: (u) => { const h = 4 * u * (1 - u), sq = clamp(1 - Math.min(u, 1 - u) / 0.13), st = clamp(h * (1 - h) * 3) * 0.12; return floor(0, 11 - 4 * h, 1.3 - h) + g({ y: 15 + 5 * sq - 36 * h, sx: 1 + 0.7 * sq - st, sy: 1 - 0.4 * sq + st }, dot(0, 0, 8.5)); } },
  spin: { title: 'Spin', dur: 2, rest: 0.1, draw: (u) => dot(0, 0, 19) + circle(...on(u + 0.15, 9), 5.5, { fill: 'onAccent', op: 0.65 }) },
  roll: { title: 'Roll', dur: 2, rest: 0.25, draw: (u) => { const x = 20 * wave(u); return line(-29, 16, 29, 16, { stroke: 'line', w: 2.4 }) + g({ x, y: 1, r: (x / 13) * (180 / Math.PI) }, dot(0, 0, 13), line(0, 0, 0, -11, { stroke: 'onAccent', w: 3 })); } },
  twin: { title: 'Twin', dur: 1, rest: 0.3, draw: (u) => [-1, 1].map((d, i) => dot(d * 12, 8 - 22 * Math.max(0, d < 0 ? wave(u) : -wave(u)) + 3 * Math.abs(wave(u, 1, 0.25)), 8, { fill: 'accent', op: i ? 1 : 0.55 })).join('') },
  // Controls
  toggle: { title: 'Toggle', dur: 2, rest: 0.4, hits: [[0.1, 'click'], [0.6, 'click']], draw: (u) => { const k = hump(u, 0.1, 0.24, 0.6, 0.74, 'io'), x = mix(-12, 12, k); return [box(0, 0, 52, 30, 15, { fill: 'mute', op: 0.35 }), box(0, 0, 52, 30, 15, { fill: 'accent', op: k }), circle(x, 0, 10.5, { fill: k > 0.5 ? 'onAccent' : 'card' })].join(''); } },
  check: { title: 'Check', dur: 2, rest: 0.5, hits: [[0.05, 'click'], [0.16, 'check']], draw: (u) => { const k = at(u, 0.04, 0.1) * (1 - seg(u, 0.72, 0.74)); return [box(0, 0, 44, 44, 11, { stroke: 'line', w: 4 }), g({ s: 1 - 0.08 * press(u, 0.03), op: k }, box(0, 0, 48, 48, 12, { fill: 'accent' }), g({ s: 2.8 }, path(CHECK, { stroke: 'onAccent', w: 2, ...drawn(seg(u, 0.1, 0.22)) })))].join(''); } },
  radio: { title: 'Radio', dur: 2, rest: 0.5, hits: [[0.04, 'click']], draw: (u) => radio(ease.over(seg(u, 0.03, 0.22)) * (1 - seg(u, 0.68, 0.84))) },
  slider: { title: 'Slider', dur: 2, rest: 0.02, hits: [[0.1, 'slide'], [0.6, 'slide']], draw: (u) => { const x = 20 - 40 * hump(u, 0.05, 0.44, 0.52, 0.94, 'io'); return [line(-29, 0, 29, 0, { stroke: 'mute', w: 6, op: 0.35 }), line(-29, 0, x, 0, { stroke: 'accent', w: 6 }), circle(x, 0, 10.5, { fill: 'card', stroke: 'accent', w: 5 })].join(''); } },
  counter: { title: 'Counter', dur: 2, rest: 0.15, words: ['1', '2', '3', '4'], hits: [[0.01, 'click'], [0.26, 'click'], [0.51, 'click'], [0.76, 'click']], draw: (u, o) => { const k = Math.floor(u * 4) % 4, e = ease.out(seg(frac(u * 4), 0, 0.22)), say = (i, y, op) => { const w = String(o.w[i] ?? ''), size = Math.min(40, (40 * 70) / Math.max(1, o.m(w, 40))); return text(w, 0, y, size, { fill: 'accent', op }); }; return (e < 1 ? say((k + 3) % 4, -28 * e, 1 - e) : '') + say(k, 28 * (1 - e), e); } },
  heart: { title: 'Heart', dur: 1, rest: 0.6, hits: [[0.12, 'pop-in']], draw: (u) => g({ s: 2.7 * (1 + 0.18 * beat(u) + 0.08 * hump(u, 0.38, 0.46, 0.48, 0.6)) }, path(HEART, { fill: 'accent' })) },
  star: { title: 'Star', dur: 2, rest: 0.3, hits: [[0.04, 'pop-in']], draw: (u) => { const fill = 1 - hump(u, 0.4, 0.52, 0.64, 0.66), s = 1 + 0.22 * Math.sin(Math.PI * seg(u, 0.02, 0.4)); return g({ s }, path(starPath(28, 0.48), { fill: 'accent', op: 0.25 + 0.75 * fill }), path(starPath(28, 0.48), { stroke: 'accent', w: 4 })); } },
  bell: { title: 'Bell', dur: 1, rest: 0.9, draw: (u) => g({ r: 20 * Math.sin(TAU * seg(u, 0, 0.6) * 1.5) * (1 - seg(u, 0, 0.6)) * 1.4, oy: -22 }, big('M-6.5 4.5C-4.5 2.5-5.2-1-4.6-3.4C-3.6-7.6 3.6-7.6 4.6-3.4C5.2-1 4.5 2.5 6.5 4.5Z'), circle(0, 23, 4, { fill: 'accent' })) },
  // Signals
  'wi-fi': { title: 'Wi-Fi', dur: 2, rest: 0.9, draw: (u) => [dot(0, 17, 5.5), [16, 29, 42].map((r, i) => arc(0, 17, r, -0.125, 0.125, { stroke: 'accent', w: 6.5, op: 0.22 + 0.78 * at(u, 0.22 * (i + 1), 0.22 * (i + 1) + 0.08) })).join('')].join('') },
  battery: { title: 'Battery', dur: 2, rest: 0.9, draw: (u) => { const k = seg(u, 0.04, 0.75); return [box(-3, 0, 50, 30, 8, { stroke: 'accent', w: 4.5 }), rect(25, -6, 5, 12, 2, { fill: 'accent' }), k > 0 ? rect(-23, -10, 40 * k, 20, 3, { fill: 'accent', op: 0.6 + 0.4 * k }) : ''].join(''); } },
  signal: { title: 'Signal', dur: 2, rest: 0.9, draw: (u) => [0, 1, 2, 3].map((i) => rect(-26 + i * 14.5, 20 - 13 - i * 9, 9, 13 + i * 9, 3, { fill: 'accent', op: 0.2 + 0.8 * at(u, 0.16 + i * 0.19, 0.22 + i * 0.19) })).join('') },
  pin: { title: 'Pin', dur: 1, rest: 0.1, hits: [[0.6, 'pop-in']], draw: (u) => { const up = u < 0.55 ? Math.sin(Math.PI * u / 0.55) * 13 : 0, k = seg(u, 0.55, 0.95); return [oval(0, 27, 7 + 15 * k, 2 + 4 * k, { stroke: 'accent', w: 2.5, op: k > 0 ? 1 - k : 0 }), g({ y: -up }, path('M0 27C-9 15-17 6-17-6A17 17 0 0 1 17-6C17 6 9 15 0 27Z', { fill: 'accent' }), circle(0, -7, 6, { fill: 'paper' }))].join(''); } },
  volume: { title: 'Volume', dur: 1, rest: 0.6, draw: (u) => [poly([[-26, -9], [-17, -9], [-5, -21], [-5, 21], [-17, 9], [-26, 9]], { fill: 'accent', stroke: 'accent', w: 3 }), [11, 20, 29].map((r, i) => arc(-3, 0, r, 0.14, 0.36, { stroke: 'accent', w: 4.5, op: 0.18 + 0.82 * hump(u, i * 0.17, i * 0.17 + 0.12, 0.6, 0.6 + i * 0.1 + 0.18) })).join('')].join('') },
  mic: { title: 'Mic', dur: 1, rest: 0.25, draw: (u) => [box(0, -8, 16, 30, 8, { fill: 'accent' }), pen('M-15-6C-15 14 15 14 15-6M0 10V22M-8 23H8'), [-1, 1].map((d) => [[23, 0], [31, 0.3]].map(([x, p]) => { const h = 7 + 13 * Math.abs(wave(u, 1, p + 0.08 * d)); return line(d * x, -h / 2 - 3, d * x, h / 2 - 3, { stroke: 'accent', w: 4, op: 0.55 }); }).join('')).join('')].join('') },
  radar: { title: 'Radar', dur: 2, rest: 0.45, draw: (u) => { const h = u + 0.27; return [circle(0, 0, 29, { stroke: 'accent', w: 2.5, op: 0.4 }), circle(0, 0, 16, { stroke: 'accent', w: 2, op: 0.25 }), Array.from({ length: 9 }, (_, i) => { const a = h - (i + 1) * 0.022; return path(`M0 0L${on(a, 28).map(n2)}A28 28 0 0 1 ${on(a + 0.023, 28).map(n2)}Z`, { fill: 'accent', op: 0.4 * (1 - i / 9) }); }).join(''), line(0, 0, ...on(h, 28), { stroke: 'accent', w: 4 }), dot(12, 12, 4.5, { fill: 'accent', op: 0.25 + 0.75 * (1 - frac(h - 0.375)) })].join(''); } },
  broadcast: { title: 'Broadcast', dur: 1, rest: 0.55, draw: (u) => [line(0, -4, 0, 28, { stroke: 'accent', w: 5 }), dot(0, -8, 7), [14, 25].map((r, i) => { const op = 0.15 + 0.85 * hump(u, 0.1 + i * 0.2, 0.25 + i * 0.2, 0.5 + i * 0.2, 0.7 + i * 0.25); return arc(0, -8, r, 0.16, 0.34, { stroke: 'accent', w: 4.5, op }) + arc(0, -8, r, 0.66, 0.84, { stroke: 'accent', w: 4.5, op }); }).join('')].join('') },
  // Icons
  search: { title: 'Search', dur: 2, rest: 0.02, draw: (u) => { const k = hump(u, 0.05, 0.15, 0.85, 0.95), a = TAU * seg(u, 0.1, 0.9) * 2; return g({ x: 5 * k * Math.sin(a), y: 5 * k * (Math.cos(a) - 1) * 0.6 }, big(ICON.search, { w: 2.4 })); } },
  mail: { title: 'Mail', dur: 2, rest: 0.5, hits: [[0.18, 'slide']], draw: (u) => { const shut = hump(u, 0.15, 0.38, 0.72, 0.92, 'io'), tip = mix(-33, 7, shut); return [box(0, 4, 54, 36, 7, { stroke: 'accent', w: 4.5 }), path(`M-26-12L0 ${n2(tip)}L26-12Z`, { fill: 'soft', op: 1 - shut }), pen(`M-25-12L0 ${n2(tip)}L25-12`, { w: 4.5 })].join(''); } },
  send: { title: 'Send', dur: 2, rest: 0.999, hits: [[0.06, 'whoosh']], draw: (u) => { const out = at(u, 0.04, 0.34, 'in'), back = at(u, 0.4, 0.68), plane = big(ICON.send, { w: 1.8 }); return u < 0.4 ? g({ x: 44 * out, y: -44 * out, op: 1 - seg(u, 0.18, 0.34) }, plane) : g({ x: -44 * (1 - back), y: 30 * (1 - back), op: seg(u, 0.4, 0.62) }, plane); } },
  home: { title: 'Home', dur: 2, rest: 0.6, hits: [[0.28, 'pop-in']], draw: (u) => { const k = ease.over(seg(u, 0.05, 0.28)) * (1 - seg(u, 0.97, 1)); return big('M-9-0.5L0-9L9-0.5M-6.8-2.5V8H6.8V-2.5') + rect(-6.5, 23 - 18 * k, 13, 18 * k, 2, { fill: 'accent' }); } },
  download: { title: 'Download', dur: 2, rest: 0.4, hits: [[0.2, 'pop-in']], draw: (u) => { const k = ease.in(seg(u, 0.02, 0.2)), dip = 3 * hump(u, 0.2, 0.26, 0.28, 0.44); return [g({ y: dip }, pen('M-26 10V22Q-26 26-22 26H22Q26 26 26 22V10')), g({ y: -12 + 12 * k + dip, op: at(u, 0, 0.08) * (1 - seg(u, 0.84, 0.98)) }, pen('M0-18V12M-12 0L0 12L12 0'))].join(''); } },
  trash: { title: 'Trash', dur: 2, rest: 0.9, hits: [[0.06, 'slide'], [0.46, 'pop-in']], draw: (u) => { const k = hump(u, 0.04, 0.2, 0.36, 0.5, 'over'); return [pen('M-18-12L-15 22Q-15 26-11 26H11Q15 26 15 22L18-12M-6-3V16M6-3V16', { w: 4.5 }), g({ y: -7 * k, r: -16 * k, ox: -22, oy: -15 }, pen('M-23-15H23M-8-16V-23H8V-16', { w: 4.5 }))].join(''); } },
  cart: { title: 'Cart', dur: 1, rest: 0.1, draw: (u) => { const y = 3 * wave(u); return [g({ y: Math.max(0, y) * 0.4 }, pen('M-29-18H-19L-11 11H17L24-9H-16', { w: 4.5 }), circle(-8, 22, 4.5, { stroke: 'accent', w: 4 }), circle(14, 22, 4.5, { stroke: 'accent', w: 4 })), dot(5, -22 - y * 1.6, 5)].join(''); } },
  lock: { title: 'Lock', dur: 2, rest: 0.45, hits: [[0.24, 'click']], draw: (u) => { const open = 1 - hump(u, 0.1, 0.25, 0.68, 0.84, 'in'); return [pen(`M-12 ${n2(-1 - 10 * open)}V${n2(-12 - 10 * open)}A12 12 0 0 1 12 ${n2(-12 - 10 * open)}V${n2(-1 - (open < 0.02 ? 0 : 10 * open + 6 * open))}`, { w: 5.5 }), box(0, 12, 40, 30, 7, { fill: 'accent' }), circle(0, 11, 4.5, { fill: 'onAccent' })].join(''); } },
};
for (const it of Object.values(items)) it.hits ??= [];
export default { name: 'details', title: 'Tiny details', box: [100, 100], items };
