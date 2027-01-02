// Thirty tiny phone interactions: one small thing answers one touch, then rests and goes round again.
// Each is measured in the film's own pixels about the drawing's middle, then brought down to the box by `fit`.
import { CHECK, HEART, TAU, arc, at, box, burst, circle, clamp, clip, ease, g, hump, line, mix, path, press, rect, seg, starPath, text, wave } from './core.js';

const K = 0.8;
const fit = (...kids) => g({ s: K }, ...kids);
const INK = (w = 4.5) => ({ stroke: 'ink', w });
const ACC = (w = 4.5) => ({ stroke: 'accent', w });
const FRAME = (x, y, w, h, r, s) => box(x, y, w, h, r, { fill: 'card', stroke: 'ink', w: 4.5, ...s });
const disc = (x, y, r, role = 'accent', s) => circle(x, y, r, { fill: role, ...s });
const bar = (x, y, w, h = 7, role = 'hush') => rect(x, y - h / 2, w, h, h / 2, { fill: role });
const tick = (x, y, s, w, role, k = 1) => (k <= 0 ? '' : g({ x, y, s }, path(CHECK, { stroke: role, w: w / s, ...(k < 1 ? { dash: `${k.toFixed(3)} 2`, extra: 'pathLength="1"' } : {}) })));
const heart = (x, y, s, role) => g({ x, y, s }, path(HEART, { fill: role }));
/** A word shrunk until it fits `max`. */
const word = (o, str, x, y, size, max, s) => { const opts = { face: s.face ?? 'display' }; const w = o.m(str, size, opts); return text(str, x, y, w > max ? (size * max) / w : size, s); };

const items = {
  'pull-to-refresh': {
    title: 'Pull to refresh', dur: 3, rest: 0, hits: [[0.08, 'slide'], [0.76, 'pop-in']],
    draw(u) {
      const pull = hump(u, 0.04, 0.17, 0.72, 0.86, 'out', 'io'), land = at(u, 0.74, 0.86, 'out'), gone = at(u, 0.9, 1, 'io');
      const row = (y, s) => box(0, y, 112, 19, 6, { fill: 'hush', ...s });
      // the new row drops into place and the old ones make room, then all settles back to two
      const y = pull * 12;
      return fit(arc(0, -28, 15, 0, 0.75 * clamp(pull * 1.2), { stroke: 'accent', w: 4.5 }) && g({ ox: 0, oy: -28, r: seg(u, 0.1, 0.75) * 900, op: pull * (1 - land) }, arc(0, -28, 15, 0, 0.8 * clamp(pull), ACC())),
        row(8 + y), row(36 + y), land > 0 ? g({ op: land * (1 - gone), y: mix(-24, 0, land) }, box(0, mix(-16, 8, gone), 112, 19, 6, { fill: 'accent' })) : '');
    },
  },
  'day-night': {
    title: 'Day / Night', dur: 4, rest: 0.4, hits: [[0.13, 'click'], [0.16, 'slide'], [0.63, 'click'], [0.66, 'slide']],
    draw(u, o) {
      const k = at(u, 0.12, 0.23, 'io') * (1 - at(u, 0.62, 0.73, 'io')), x = mix(-23, 23, k);
      const id = o.id('m');
      return fit(box(0, 0, 96, 50, 25, { fill: 'hush' }), box(0, 0, 96, 50, 25, { fill: 'ink', op: k }),
        g({ op: 1 - k }, bar(8, -6, 24, 5, 'mute'), bar(8, 7, 16, 5, 'mute')),
        g({ op: k }, disc(-27, -6, 2.6, 'paper'), disc(-12, 9, 2, 'paper'), disc(-31, 11, 1.6, 'paper')),
        disc(x, 0, 18, 'accent', { op: 1 - k }),
        k > 0 ? g({ op: k }, clip(id, path(`M${x - 30} -30H${x + 30}V30H${x - 30}ZM${x + 25} -7A15 15 0 1 0 ${x + 25} -6.9Z`, { rule: 'evenodd' })).replace('fill-rule', 'clip-rule'), g({ clip: id }, disc(x, 0, 17, 'paper'))) : '');
    },
  },
  passcode: {
    title: 'Passcode', dur: 4, rest: 0.45, words: ['4207'], hits: [[0.12, 'key-phone'], [0.18, 'key-phone'], [0.31, 'key-phone'], [0.37, 'key-phone'], [0.52, 'check']],
    draw(u, o) {
      const d = String(o.w[0] ?? '4207').slice(0, 4).padEnd(4, '0'), when = [0.12, 0.18, 0.31, 0.37], ok = u >= 0.5 && u < 0.93, out = at(u, 0.89, 0.93);
      return fit([0, 1, 2, 3].map((i) => {
        const on = u >= when[i] && u < 0.93, y = ok ? -8 * Math.sin(Math.PI * seg(u, 0.5 + i * 0.035, 0.6 + i * 0.035)) : 0, x = (i - 1.5) * 40;
        const next = !on && (i === 0 ? u < when[0] || u > 0.96 : u >= when[i - 1] && u < when[i]) && wave(u, 10) > -0.4;
        return g({ y }, box(x, 0, 33, 44, 9, { fill: 'card', stroke: on ? (ok ? 'accent' : 'ink') : 'hush', w: 4.5 }),
          on ? g({ op: 1 - out }, text(d[i], x, 0, 23, { fill: ok ? 'accent' : 'cardInk' })) : '', next ? line(x, -9, x, 9, ACC(3.5)) : '');
      }));
    },
  },
  'swipe-away': {
    title: 'Swipe away', dur: 3, rest: 0, hits: [[0.25, 'slide'], [0.55, 'whoosh'], [0.82, 'pop-in']],
    draw(u, o) {
      const pull = at(u, 0.16, 0.56, 'io'), back = at(u, 0.8, 0.94, 'out'), x = -pull * 136, id = o.id('c');
      const row = (dx) => g({ x: dx }, FRAME(0, 0, 128, 46, 12), disc(-42, 0, 8, 'mute'), bar(-26, -7, 52, 7, 'cardInk'), bar(-26, 9, 34, 6));
      const red = u > 0.18 ? (u < 0.8 ? 1 : 1 - back) : 0;
      return fit(clip(id, box(0, 0, 133, 51, 13)), box(0, 0, 130, 48, 12, { fill: 'accent', op: red }),
        g({ op: red }, path('M38-9H56M43-9V-13H51V-9M40-9L42 13H52L54-9', { stroke: 'onAccent', w: 3.2 })),
        g({ clip: id }, u < 0.8 ? row(x) : row(mix(136, 0, back))));
    },
  },
  'rate-it': {
    title: 'Rate it', dur: 4, rest: 0.6, hits: [[0.08, 'click'], [0.14, 'click'], [0.2, 'click'], [0.27, 'check']],
    draw(u) {
      const off = at(u, 0.84, 0.9);
      return fit([0, 1, 2, 3, 4].map((i) => {
        const a = 0.05 + i * 0.054, k = seg(u, a, a + 0.09), x = (i - 2) * 31;
        return g({ x, y: -5 * Math.sin(Math.PI * k) }, path(starPath(15.5, 0.48), { fill: 'hush' }), g({ s: ease.over(k), op: k > 0 ? 1 - off : 0 }, path(starPath(15.5, 0.48), { fill: 'accent' })));
      }));
    },
  },
  'hold-to-confirm': {
    title: 'Hold to confirm', dur: 3, rest: 0.75, hits: [[0.05, 'click'], [0.56, 'check']],
    draw(u) {
      const fill = seg(u, 0.05, 0.56), done = at(u, 0.55, 0.66, 'over'), off = at(u, 0.9, 0.97, 'io'), d = done * (1 - off);
      return fit(circle(0, 0, 33, { stroke: 'hush', w: 6 }), arc(0, 0, 33, 0, u < 0.93 ? fill : 0, ACC(6)),
        disc(0, 0, 23 - 3 * press(u, 0.03, 0.1), 'ink'), disc(0, 0, 8, 'paper', { op: 1 - d }),
        g({ s: d }, disc(0, 0, 29), tick(0, 0, 2.5, 5.5, 'onAccent', at(u, 0.57, 0.68))));
    },
  },
  'tab-bar': {
    title: 'Tab bar', dur: 6, rest: 0.1, hits: [[0.29, 'click'], [0.62, 'click'], [0.955, 'click']],
    draw(u) {
      const a = at(u, 0.27, 0.34, 'io'), b = at(u, 0.6, 0.67, 'io'), c = at(u, 0.93, 0.99, 'io');
      const x = -38 + 38 * a + 38 * b - 76 * c, sel = (X) => Math.abs(x - X) < 19;
      const shape = ['M-11 0L0-10L11 0V11H-11ZM-3 11V4H3V11', 'M-8 11V0M0 11V-10M8 11V-4', 'M-8-10H8V11L0 5L-8 11Z'];
      return fit(FRAME(0, -2, 132, 50, 25, { w: 5 }), disc(x, -2, 17, 'soft'),
        shape.map((d, i) => { const X = (i - 1) * 38, on = sel(X); return g({ x: X, y: -2 }, path(d, { stroke: on ? 'accent' : 'mute', fill: on && i !== 1 ? 'soft' : 'none', w: 3.6 })); }));
    },
  },
  'drop-a-file': {
    title: 'Drop a file', dur: 3, rest: 0.6, hits: [[0.06, 'slide'], [0.27, 'pop-in']],
    draw(u) {
      const come = at(u, 0.04, 0.27, 'io'), off = at(u, 0.86, 0.95, 'io'), over = seg(u, 0.16, 0.22) * (1 - off), land = press(u, 0.25, 0.14);
      const edge = (role, op) => box(0, 0, 92, 66, 15, { stroke: role, w: 4.5, dash: '9 9', cap: 'butt', op });
      return fit(g({ s: 1 + 0.06 * land }, edge('mute', 1 - over), edge('accent', over)),
        g({ y: mix(-44, 0, come), r: mix(-10, 0, come), op: Math.min(seg(u, 0.03, 0.12), 1 - off), s: 1 - 0.1 * land },
          path('M-15-20H6L16-10V20H-15Z', { fill: 'card' }), path('M-15-20H6L16-10V20H-15Z', { fill: 'soft', stroke: 'cardInk', w: 4 }), path('M5-20V-10H16M-7 2H8M-7 11H3', { stroke: 'cardInk', w: 3.4 })));
    },
  },
  'voice-note': {
    title: 'Voice note', dur: 4, rest: 0.95, hits: [[0.02, 'click']],
    draw(u) {
      const H = [10, 22, 30, 16, 26, 36, 20, 30, 14, 24, 34, 18, 28, 40, 16], p = seg(u, 0.02, 0.94);
      return fit(g({ x: -50, s: 1 - 0.14 * press(u, 0, 0.08) }, disc(0, 0, 16, 'ink'), path('M-4-7L8 0L-4 7Z', { fill: 'paper' })),
        H.map((h, i) => { const q = i / H.length, on = p > q, beat = on && p - q < 0.14 ? 1.18 : 1; return box(-23 + i * 5.9, 0, 3.6, h * beat, 1.8, { fill: on && u < 0.97 ? 'accent' : 'hush' }); }));
    },
  },
  dial: {
    title: 'Dial', dur: 4, rest: 0.5, hits: [[0.06, 'slide'], [0.47, 'click'], [0.56, 'slide']],
    draw(u) {
      const k = hump(u, 0.02, 0.48, 0.52, 0.98, 'io', 'io'), q = mix(-0.375, 0.375, k), a = q * TAU;
      const ring = (b, s) => arc(0, 0, 39, -0.375, b, s);
      return fit(ring(0.375, { stroke: 'hush', w: 6 }), ring(q, ACC(6)), circle(0, 0, 24, INK(5)), line(Math.sin(a) * 9, -Math.cos(a) * 9, Math.sin(a) * 18, -Math.cos(a) * 18, ACC(5)));
    },
  },
  toast: {
    title: 'Toast', dur: 3, rest: 0.5, words: ['Saved'], hits: [[0.07, 'pop-in'], [0.2, 'check']],
    draw(u, o) {
      const k = at(u, 0.05, 0.2, 'over'), off = at(u, 0.77, 0.85, 'in'), t = String(o.w[0] ?? 'Saved'), size = 19;
      const w = Math.max(104, Math.min(140, o.m(t, size) + 54)), x = -w / 2;
      return fit(box(0, -4, 98, 102, 13, { fill: 'card', stroke: 'hush', w: 4 }), bar(-34, -34, 42), bar(-34, -20, 62),
        g({ y: mix(38, 16, k) + off * 18, op: Math.min(seg(u, 0.05, 0.1), 1 - off), s: mix(0.85, 1, k) }, box(0, 0, w, 35, 18, { fill: 'ink' }),
          disc(x + 19, 0, 10 * at(u, 0.08, 0.2, 'over')), tick(x + 19, 0, 1.05, 3.2, 'onAccent', at(u, 0.16, 0.26)), word(o, t, x + 34, 0, size, w - 46, { ax: 0, fill: 'paper' })));
    },
  },
  typing: {
    title: 'Typing', dur: 1.5, rest: 0.3, hits: [],
    draw(u) {
      return fit(path('M-42-32H42Q54-32 54-20V8Q54 20 42 20H-18L-34 34V20H-42Q-54 20-54 8V-20Q-54-32-42-32Z', { fill: 'card', stroke: 'ink', w: 5 }),
        [0, 1, 2].map((i) => { const k = Math.sin(Math.PI * seg(u, i * 0.17, i * 0.17 + 0.42)); return g({ y: -6 - 10 * k }, disc((i - 1) * 21, 0, 6.5, 'mute'), disc((i - 1) * 21, 0, 6.5, 'accent', { op: clamp(k * 2.5) })); }));
    },
  },
  'fast-charge': {
    title: 'Fast charge', dur: 4, rest: 0.85, hits: [[0.03, 'slide'], [0.88, 'check']],
    draw(u) {
      const f = ease.sin(seg(u, 0, 0.86)), off = at(u, 0.92, 1, 'io');
      return fit(FRAME(-5, 0, 94, 50, 13, { w: 5.5 }), box(49, 0, 6, 20, 3, { fill: 'ink' }), rect(-43, -16, mix(5, 76, f * (1 - seg(u, 0.99, 1))), 32, 6, { fill: 'accent', op: 1 - 0.8 * off }),
        g({ x: -5, s: 2.4 * (1 + 0.16 * Math.sin(Math.PI * seg(u, 0.86, 0.94))) }, path('M2-8L-5 1.5H-0.5L-2 8L5-1.5H0.5Z', { fill: 'cardInk', stroke: 'card', w: 0.8 })));
    },
  },
  'show-password': {
    title: 'Show password', dur: 3, rest: 0.45, words: ['hello'], hits: [[0.17, 'click'], [0.69, 'click']],
    draw(u, o) {
      const k = at(u, 0.16, 0.25, 'io') * (1 - at(u, 0.68, 0.77, 'io')), t = String(o.w[0] ?? 'hello');
      const eye = g({ x: 40 }, g({ sy: 1 - 2 * Math.min(k, 0.5) + 0.001, op: k < 0.5 ? 1 : 0 }, path('M-14-1Q0 10 14-1M-8 5L-11 10M0 7V12M8 5L11 10', { stroke: 'mute', w: 3.4 })),
        g({ sy: Math.max(0, 2 * k - 1), op: k > 0.5 ? 1 : 0 }, path('M-15 0Q0-18 15 0Q0 18-15 0Z', { stroke: 'cardInk', w: 3.6 }), disc(0, 0, 5)));
      return fit(FRAME(0, 0, 136, 46, 13),
        g({ op: 1 - clamp(2 * k) }, [0, 1, 2, 3, 4].map((i) => disc(-50 + i * 12, 0, 4.3, 'cardInk'))),
        g({ op: clamp(2 * k - 1), y: 5 * (1 - clamp(2 * k - 1)) }, word(o, t, -53, 0, 24, 70, { ax: 0, fill: 'accent' })), eye);
    },
  },
  'drag-to-sort': {
    title: 'Drag to sort', dur: 6, rest: 0.4, hits: [[0.08, 'click'], [0.2, 'pop-in'], [0.61, 'click'], [0.73, 'pop-in']],
    draw(u) {
      const k = at(u, 0.08, 0.22, 'io') - at(u, 0.61, 0.75, 'io'), lift = Math.max(hump(u, 0.05, 0.1, 0.18, 0.24), hump(u, 0.58, 0.63, 0.71, 0.77));
      const card = (y, role, s = {}) => g({ y, ...s }, FRAME(0, 0, 106, 33, 9, { stroke: role, w: 4.2 }), path('M-42-7H-32M-42 0H-32M-42 7H-32', { stroke: role === 'accent' ? 'accent' : 'mute', w: 3 }), bar(-22, 0, 46, 6.5, role === 'accent' ? 'accent' : 'hush'));
      return fit(card(mix(19, -19, k), 'ink'), card(mix(-19, 19, k), 'accent', { r: 5 * lift, s: 1 + 0.06 * lift, x: 3 * lift }));
    },
  },
  'slide-to-unlock': {
    title: 'Slide to unlock', dur: 3, rest: 0.6, hits: [[0.2, 'slide'], [0.47, 'check'], [0.82, 'slide']],
    draw(u) {
      const k = at(u, 0.2, 0.44, 'io') * (1 - at(u, 0.82, 0.97, 'io')), x = mix(-40, 40, k), open = u > 0.46 && u < 0.84;
      return fit(box(0, 0, 130, 50, 25, { fill: 'card' }), box((x - 40) / 2, 0, x + 40 + 40, 40, 20, { fill: 'soft', op: clamp(k * 6) }),
        [0, 1, 2].map((i) => path(`M${-6 + i * 15} -7L${1 + i * 15} 0L${-6 + i * 15} 7`, { stroke: 'mute', w: 3.4, op: clamp(1 - k * 3 + i * 0.6) * (0.4 + 0.6 * Math.abs(wave(u, 3, -i * 0.15))) })),
        box(0, 0, 130, 50, 25, INK()), g({ x }, disc(0, 0, 18.5), box(0, 3.5, 15, 12, 2.5, { fill: 'onAccent' }), g({ x: open ? 3 : 0, y: open ? -1.5 : 0 }, path(open ? 'M-4.5-3V-6A4.5 4.5 0 0 1 4.5-6V-4.5' : 'M-4.5-2V-5A4.5 4.5 0 0 1 4.5-5V-2', { stroke: 'onAccent', w: 2.8 }))));
    },
  },
  'pick-a-color': {
    title: 'Pick a color', dur: 6, rest: 0.1, hits: [[0.21, 'click'], [0.46, 'click'], [0.71, 'click'], [0.94, 'slide']],
    draw(u) {
      const step = at(u, 0.19, 0.24, 'io') + at(u, 0.44, 0.49, 'io') + at(u, 0.69, 0.74, 'io') - 3 * at(u, 0.93, 0.99, 'io');
      const X = (i) => -45 + i * 31, ROLE = ['accent', 'ink', 'mute', 'accent'], x = -45 + step * 31, i = Math.round(clamp(step, 0, 3));
      const dot = (j, x0, y, r) => circle(x0, y, r, j === 3 ? { fill: 'soft', stroke: 'accent', w: 3 } : { fill: ROLE[j] });
      const hop = -6 * Math.abs(Math.sin(Math.PI * step));
      return fit([0, 1, 2, 3].map((j) => dot(j, X(j), 12, j === 3 ? 9.5 : 11)), circle(x, 12, 17, INK(4)),
        g({ x, y: -22 + hop }, path('M0 18C-6 9-13 3-13-5A13 13 0 0 1 13-5C13 3 6 9 0 18Z', { fill: i === 3 ? 'card' : ROLE[i], stroke: i === 3 ? 'accent' : ROLE[i], w: 3 }), disc(0, -5, 4.8, i === 3 ? 'accent' : 'paper')));
    },
  },
  'count-up': {
    title: 'Count up', dur: 4, rest: 0.75, hits: [[0.05, 'slide'], [0.66, 'check']],
    draw(u, o) {
      const k = ease.out(seg(u, 0.01, 0.8)) * (1 - at(u, 0.88, 0.99, 'io')), n = Math.round(1280 * k).toLocaleString('en-US');
      return fit(word(o, n, 0, -12 - 3 * Math.sin(Math.PI * seg(u, 0.3, 0.55)), 42, 140, { fill: 'ink' }), box(0, 28, 106, 7, 3.5, { fill: 'hush' }), rect(-53, 24.5, Math.max(5, 106 * 0.9 * k), 7, 3.5, { fill: 'accent' }));
    },
  },
  accordion: {
    title: 'Accordion', dur: 4, rest: 0.45, hits: [[0.12, 'click'], [0.14, 'slide'], [0.69, 'click'], [0.71, 'slide']],
    draw(u, o) {
      const k = at(u, 0.11, 0.24, 'over') * (1 - at(u, 0.68, 0.79, 'io')), h = mix(34, 90, k), top = -h / 2, id = o.id('c');
      const y = top + mix(17, 20, k);
      return fit(clip(id, box(0, 0, 116, h - 4, 9)), FRAME(0, 0, 120, h, 11), g({ clip: id }, bar(-44, y, 46, 7, 'cardInk'), g({ op: clamp(k * 1.6 - 0.4) }, bar(-44, y + 27, 84), bar(-44, y + 43, 58))),
        g({ x: 40, y, sy: 1 - 2 * clamp(k) || 0.01 }, path('M-7-3.5L0 3.5L7-3.5', ACC(4.2))));
    },
  },
  undo: {
    title: 'Undo', dur: 3, rest: 0, hits: [[0.07, 'click'], [0.1, 'whoosh']],
    draw(u) {
      const spin = at(u, 0.07, 0.45, 'io'), hot = seg(u, 0.07, 0.12) * (1 - seg(u, 0.4, 0.5));
      const arrow = (role, op) => g({ op }, path('M-19-19A28 28 0 1 1-27 6', { stroke: role, w: 6 }), path('M-6-30L-21-18L-10-8', { stroke: role, w: 6 }));
      return fit(g({ r: -360 * spin, s: 1 - 0.18 * press(u, 0.03, 0.2) }, arrow('ink', 1 - hot), arrow('accent', hot)));
    },
  },
  zoom: {
    title: 'Zoom', dur: 4, rest: 0, hits: [[0.08, 'slide'], [0.5, 'click'], [0.6, 'slide']],
    draw(u) {
      const k = hump(u, 0.04, 0.46, 0.54, 0.96, 'io', 'io'), s = mix(0.8, 1.22, k), minus = u > 0.48 && u < 0.97;
      return fit(g({ s }, circle(-6, -6, 27, { fill: 'soft', stroke: 'ink', w: 5.5 }), line(14, 14, 31, 31, INK(7)), line(-17, -6, 5, -6, ACC(5)), minus ? '' : line(-6, -17, -6, 5, ACC(5))));
    },
  },
  react: {
    title: 'React', dur: 3, rest: 0.6, hits: [[0.07, 'pop-in'], [0.3, 'click']],
    draw(u) {
      const k = at(u, 0.05, 0.17, 'over') * (1 - at(u, 0.8, 0.87, 'in'));
      const face = (x, i, wow) => g({ x, y: -6 * Math.sin(Math.PI * seg(u, 0.3 + i * 0.12, 0.46 + i * 0.12)), s: at(u, 0.08 + i * 0.05, 0.2 + i * 0.05, 'over') },
        circle(0, 0, 11, { fill: 'soft', stroke: 'accent', w: 2 }), disc(-4, -3, 1.8, 'cardInk'), disc(4, -3, 1.8, 'cardInk'), wow ? disc(0, 4.5, 3.2, 'cardInk') : path('M-5 3Q0 9 5 3', { stroke: 'cardInk', w: 2.2 }));
      return fit(g({ y: -14, oy: 16, s: k, op: clamp(k * 3) }, FRAME(0, 0, 122, 46, 23), g({ x: -35, y: -8 * hump(u, 0.14, 0.24, 0.34, 0.5), s: 1.5 }, heart(0, 0, 1, 'accent')), face(2, 1, false), face(36, 2, true)),
        g({ y: 27, s: 1 + 0.18 * press(u, 0.28, 0.14) }, box(0, 0, 44, 27, 14, { fill: 'hush' }), heart(0, 0, 0.9, 'ink')));
    },
  },
  'face-scan': {
    title: 'Face scan', dur: 4, rest: 0.75, hits: [[0.05, 'slide'], [0.62, 'check']],
    draw(u) {
      const ok = seg(u, 0.56, 0.63) * (1 - seg(u, 0.87, 0.93)), scan = seg(u, 0.02, 0.05) * (1 - seg(u, 0.52, 0.57)) + seg(u, 0.97, 1), y = 30 * Math.sin(TAU * seg(u, 0, 0.56) * 1.5);
      const corners = (role, op) => path('M-39-21V-31Q-39-39-31-39H-21M21-39H31Q39-39 39-31V-21M39 21V31Q39 39 31 39H21M-21 39H-31Q-39 39-39 31V21', { stroke: role, w: 5.5, op });
      return fit(corners('ink', 1 - ok), corners('accent', ok), g({ op: 1 - clamp(ok * 2), s: 1 - 0.4 * ok }, path('M-15-16V-7M15-16V-7M1-16V3H-5M-16 13Q0 27 16 13', INK(5))),
        line(-28, y, 28, y, { ...ACC(4.5), op: Math.min(1, scan) }), g({ s: 1 + 0.12 * press(u, 0.62, 0.12) }, tick(0, 2, 4.4, 6.5, 'accent', at(u, 0.58, 0.68) * (1 - at(u, 0.86, 0.92)))));
    },
  },
  'pick-a-date': {
    title: 'Pick a date', dur: 6, rest: 0.1, hits: [[0.17, 'click'], [0.42, 'click'], [0.67, 'click'], [0.92, 'click']],
    draw(u) {
      const S = [[0, 1], [1, 2], [2, 1], [1, 0]], P = ([c, r]) => [(c - 1.5) * 22, -6 + r * 19];
      const t = (u * 4 + 0.32) % 4, i = Math.floor(t), k = ease.io(seg(t - i, 0, 0.22)), a = P(S[(i + 3) % 4]), b = P(S[i]);
      const x = mix(a[0], b[0], k), y = mix(a[1], b[1], k);
      return fit(FRAME(0, 3, 104, 90, 12), line(-50, -24, 50, -24, INK(4)), line(-26, -50, -26, -37, INK(4.5)), line(26, -50, 26, -37, INK(4.5)),
        [0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => disc(...P([c, r]), 3.4, 'mute'))), disc(x, y, 10 * (1 - 0.25 * Math.sin(Math.PI * k))), disc(x, y, 3.4, 'onAccent'));
    },
  },
  'add-a-tag': {
    title: 'Add a tag', dur: 4, rest: 0.6, words: ['cute', 'tiny'], hits: [[0.07, 'pop-in'], [0.25, 'click'], [0.28, 'pop-in']],
    draw(u, o) {
      const a = at(u, 0.05, 0.17, 'over'), b = at(u, 0.24, 0.37, 'over'), off = at(u, 0.86, 0.93, 'io');
      const tag = (x, k, str, on) => g({ x, y: -14, s: k, op: Math.min(clamp(k * 3), 1 - off) }, box(0, 0, 55, 31, 16, on ? { fill: 'accent' } : { fill: 'card', stroke: 'ink', w: 4 }), word(o, str, 0, 0, 18, 44, { fill: on ? 'onAccent' : 'cardInk' }));
      return fit(tag(-31, a, String(o.w[0] ?? 'cute')), tag(31, b, String(o.w[1] ?? 'tiny'), true), g({ y: 22, s: 1 - 0.15 * press(u, 0.22, 0.1) }, box(0, 0, 52, 30, 15, { fill: 'card', stroke: 'mute', w: 4 }), path('M-7 0H7M0-7V7', ACC(4))));
    },
  },
  compare: {
    title: 'Compare', dur: 4, rest: 0, hits: [[0.05, 'slide'], [0.3, 'slide'], [0.78, 'slide']],
    draw(u, o) {
      const x = 30 * wave(u, 1, 0.01), id = o.id('w'), left = o.id('l');
      const hills = 'M-49 36L-20-6L2 20L18 4L49 36Z';
      return fit(clip(id, box(0, 0, 98, 72, 9)), clip(left, rect(-55, -45, 55 + x, 90, 0)),
        g({ clip: id }, box(0, 0, 100, 74, 0, { fill: 'card' }), box(0, 0, 100, 74, 0, { fill: 'hush' }), path(hills, { fill: 'mute' }), disc(25, -18, 8.5, 'mute'),
          g({ clip: left }, box(0, 0, 100, 74, 0, { fill: 'card' }), box(0, 0, 100, 74, 0, { fill: 'soft' }), path(hills, { fill: 'accent' }), disc(25, -18, 8.5, 'accent'))),
        box(0, 0, 98, 72, 9, INK()), line(x, -36, x, 36, INK(4)), g({ x }, disc(0, 0, 12.5, 'ink'), path('M-3-4L-7 0L-3 4M3-4L7 0L3 4', { stroke: 'paper', w: 2.4 })));
    },
  },
  'flip-card': {
    title: 'Flip card', dur: 4, rest: 0.45, hits: [[0.12, 'slide'], [0.19, 'pop-in'], [0.61, 'slide']],
    draw(u) {
      const k = at(u, 0.08, 0.2, 'io') + at(u, 0.57, 0.69, 'io'), c = Math.cos(Math.PI * k), back = c < 0;
      return fit(g({ sx: Math.max(0.08, Math.abs(c)), s: 1, sy: 1 + 0.08 * Math.sin(Math.PI * k) ** 2 },
        box(0, 0, 58, 80, 11, { fill: back ? 'accent' : 'card', stroke: 'ink', w: 4.5 }), back ? heart(0, 1, 2.1, 'onAccent') : text('?', 0, 0, 36, { fill: 'cardInk' })));
    },
  },
  'join-wifi': {
    title: 'Join Wi-Fi', dur: 3, rest: 0.75, hits: [[0.02, 'click'], [0.52, 'check']],
    draw(u) {
      const done = seg(u, 0.48, 0.54), search = u * 3 / 0.25;
      return fit(g({ y: 24, s: 1 + 0.08 * press(u, 0.5, 0.16) }, [1, 2, 3].map((i) => {
        const p = `M${-i * 14.5 * 0.94} ${-i * 14.5 * 0.72}Q0 ${-i * 14.5 * 1.62} ${i * 14.5 * 0.94} ${-i * 14.5 * 0.72}`;
        const lit = clamp(1 - Math.abs(((search % 3) + 1) - i));
        return path(p, { stroke: 'hush', w: 6 }) + path(p, { stroke: 'accent', w: 6, op: Math.max(done * (1 - at(u, 0.94, 1)), lit) });
      }), disc(0, 0, 6.5, 'ink'), disc(0, 0, 6.5, 'accent', { op: hump(u, 0.5, 0.56, 0.74, 0.86) })));
    },
  },
  'price-range': {
    title: 'Price range', dur: 4, rest: 0, hits: [[0.08, 'slide'], [0.58, 'slide']],
    draw(u) {
      const k = hump(u, 0.05, 0.45, 0.55, 0.95, 'io', 'io'), a = mix(-46, -20, k), b = mix(46, 22, k * k);
      const H = [8, 14, 24, 32, 40, 34, 26, 18, 12, 8];
      return fit(H.map((h, i) => { const x = -45 + i * 10; return rect(x - 3.2, 14 - h, 6.4, h, 3, { fill: x >= a && x <= b ? 'accent' : 'hush' }); }),
        line(-58, 24, 58, 24, { stroke: 'hush', w: 5 }), line(a, 24, b, 24, ACC(5)), [a, b].map((x) => circle(x, 24, 10, { fill: 'card', stroke: 'ink', w: 4.5 })));
    },
  },
  done: {
    title: 'Done', dur: 3, rest: 0.6, hits: [[0.08, 'pop-in'], [0.2, 'check']],
    draw(u) {
      const k = at(u, 0.05, 0.17, 'over') * (1 - at(u, 0.8, 0.9, 'io'));
      return fit(circle(0, 0, 30, { stroke: 'hush', w: 4, op: 1 - clamp(k * 2) }), g({ s: k }, disc(0, 0, 33), tick(0, 0, 3, 7, 'onAccent', at(u, 0.12, 0.25))),
        burst(14, 0, 0, 36, seg(u, 0.07, 0.4), 'done', (x, y, q, i) => circle(x + 28 * Math.cos((q * Math.PI) / 180), y + 28 * Math.sin((q * Math.PI) / 180), (i % 2 ? 3.6 : 2.6) * (1 - seg(u, 0.24, 0.4)), { fill: i % 2 ? 'accent' : 'ink' })));
    },
  },
};
export default { name: 'taps', title: 'Tiny taps', box: [130, 130], items };
