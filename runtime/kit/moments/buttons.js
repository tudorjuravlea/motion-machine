// Thirty-six ways a button answers a press: one pill, a mouse arrow, and a different reaction each time.
// Every item is written in seconds (t), as it was timed by eye, and `mk` turns that into its place in the loop.
import { CHECK, HEART, ICON, TAU, arc, at, box, burst, circle, clamp, clip, cursor, drawn, ease, g, hand, hump, letters, line, mix, path, poly, press, rect, rnd, seg, springy, starPath, text } from './core.js';

const H = 52;
const mk = (title, dur, rest, hits, words, fn) => ({ title, dur, rest: rest / dur, hits: hits.map(([t, c]) => [t / dur, c]), words, draw: (u, o) => [fn(u * dur, o)].flat(3).join('') });
/** The arrow comes in, walks its stops [[t, x, y]], presses at `clicks` and drifts away at `out`. */
const mouse = (t, stops, clicks, out) => {
  const op = seg(t, stops[0][0], stops[0][0] + 0.2) * (1 - seg(t, out, out + 0.3)); if (op <= 0) return '';
  const p = hand(t, stops), d = seg(t, out, out + 0.3);
  return cursor(p.x + 14 * d, p.y + 16 * d, Math.max(0, ...clicks.map((c) => press(t, c, 0.3))), { s: 1.5, op });
};
const std = (t, clicks, out, x = 40, y = 14) => mouse(t, [[0, x + 16, y + 22], [0.35, x, y]], clicks, out);
const dip = (t, c) => 1 - 0.07 * press(t, c, 0.35);
const say = (o, i = 0) => String(o.w[i] ?? '');
/** A width that holds the longest of the words, never past the cell; and a size that fits the width. */
const wide = (o, base, words, pad = 44) => Math.min(156, Math.max(base, ...words.map((w) => o.m(w, 20) + pad)));
const fit = (o, str, max, size = 20) => Math.min(size, (size * max) / Math.max(1, o.m(str, size)));
const label = (o, str, w, fill = 'paper', x = 0, y = 0, extra = {}) => text(str, x, y, fit(o, str, w - 20), { fill, ...extra });
const pill = (w, s = {}, h = H, x = 0, y = 0) => box(x, y, w, h, h / 2, s);
const ringed = (w, stroke = 'ink', sw = 2.4) => pill(w - sw, { fill: 'none', stroke, w: sw }, H - sw);
const inside = (o, name, w, h, ...kids) => { const id = o.id(name); return clip(id, pill(w, {}, h)) + g({ clip: id }, ...kids); };
const star4 = (x, y, r) => (r <= 0 ? '' : g({ x, y }, path(starPath(r, 0.28, 4), { fill: 'accent' })));
const tick = (x, y, s, stroke, k = 1) => g({ x, y, s }, path(CHECK, { stroke, w: 2.6, ...drawn(k) }));

const items = {
  'press-down': mk('Press Down', 3.4, 0, [[0.5, 'click'], [1.3, 'click']], ['Press'], (t, o) => {
    const w = wide(o, 126, [say(o)]), k = Math.max(press(t, 0.35, 0.55), press(t, 1.15, 0.55));
    return [pill(w, { fill: 'accent' }, H, 0, 6), g({ y: -5 + 11 * k }, pill(w), label(o, say(o), w)), std(t, [0.45, 1.25], 2.1, 40, 18)];
  }),
  ripple: mk('Ripple', 3.4, 0, [[0.4, 'click'], [1.35, 'click']], ['Tap'], (t, o) => {
    const w = wide(o, 126, [say(o)]), waves = [[0.4, 'accent'], [0.95, 'ink'], [1.35, 'accent'], [1.75, 'ink']];
    return [g({ s: Math.min(dip(t, 0.35), dip(t, 1.3)) }, pill(w), inside(o, 'r', w, H, waves.map(([a, fill]) => (t > a ? circle(32, 8, (w / 2 + 40) * at(t, a, a + 0.45), { fill }) : ''))),
      label(o, say(o), w, t > 0.52 && t < 1.15 ? 'onAccent' : t > 1.5 && t < 1.95 ? 'onAccent' : 'paper')), std(t, [0.35, 1.3], 2.1)];
  }),
  jelly: mk('Jelly', 3, 0, [[0.45, 'click'], [0.55, 'pop-in']], ['Boing'], (t, o) => {
    const w = wide(o, 126, [say(o)]), s = t - 0.45, k = s > 0 && s < 1.1 ? Math.exp(-s * 3.6) * Math.sin(s * 13) : 0, on = t > 0.45 && t < 1.35;
    return [g({ sx: 1 + 0.32 * k, sy: 1 - 0.46 * k, oy: 10, y: 0 }, pill(w, { fill: on ? 'accent' : 'ink' }), label(o, say(o), w, on ? 'onAccent' : 'paper')), std(t, [0.4], 1.35)];
  }),
  magnetic: mk('Magnetic', 3, 1, [[0.3, 'slide'], [1, 'slide'], [1.7, 'slide']], ['Pull'], (t, o) => {
    const w = wide(o, 106, [say(o)]), path_ = [[0, 55, 10], [0.2, 32, -14], [0.5, 38, -16], [0.7, 30, 10], [0.9, -8, 24], [1.1, -40, -16], [1.35, -2, -32], [1.6, 24, -26], [1.85, 34, -18], [2.1, 38, -16]];
    const p = hand(t, path_), pull = hump(t, 0.1, 0.4, 2.05, 2.4);
    return [pill(w + 2, { fill: 'none', stroke: 'accent', w: 1.4, dash: '4 4', op: hump(t, 0.25, 0.5, 2, 2.25) }), g({ x: p.x * 0.36 * pull, y: p.y * 0.4 * pull }, pill(w), label(o, say(o), w)), mouse(t, path_, [], 2.15)];
  }),
  '3d-tilt': mk('3D Tilt', 3.2, 0.9, [[0.4, 'slide'], [1.3, 'slide']], ['Tilt'], (t, o) => {
    const w = wide(o, 126, [say(o)]), path_ = [[0, -30, 34], [0.3, -38, 12], [0.75, -26, 20], [1.05, 4, 16], [1.35, 36, 12], [2, 42, 16]];
    const lean = hump(t, 0.15, 0.45, 2, 2.35), q = (hand(t, path_).x / 40) * lean, a = w / 2 - H / 2;
    const shape = (dx, dy, fill) => { const l = H / 2 + 4 * Math.min(0, q), r = H / 2 - 4 * Math.max(0, q); return path(`M${-a} ${-l}L${a} ${-r}A${r} ${r} 0 0 1 ${a} ${r}L${-a} ${l}A${l} ${l} 0 0 1 ${-a} ${-l}Z`, { fill, extra: `transform="translate(${dx} ${dy})"` }); };
    return [g({ r: -6 * q, sx: 1 - 0.05 * Math.abs(q) }, shape(-7 * q, 7 * lean, 'accent'), shape(0, 0, 'ink'), g({ x: -3 * q }, label(o, say(o), w))), mouse(t, path_, [], 2.1)];
  }),
  'echo-ring': mk('Echo Ring', 3, 0, [[0.45, 'click'], [0.65, 'pop-in']], ['Ping'], (t, o) => {
    const w = wide(o, 92, [say(o)]);
    return [[0.55, 0.72, 0.9].map((a) => { const k = seg(t, a, a + 1.3), e = ease.out(k); return k > 0 && k < 1 ? pill(w + 6 + Math.min(62, 166 - w) * e, { fill: 'none', stroke: 'accent', w: 2.4 * (1 - 0.6 * k), op: 1 - k ** 2 }, H + 6 + 42 * e) : ''; }),
      g({ s: dip(t, 0.35) * dip(t, 0.45) }, pill(w), label(o, say(o), w)), std(t, [0.4], 1.25, 28)];
  }),
  'fill-sweep': mk('Fill Sweep', 3.2, 1.2, [[0.4, 'slide'], [1.85, 'slide']], ['Hover'], (t, o) => {
    const w = wide(o, 126, [say(o)]), a = at(t, 0.35, 0.65, 'io'), b = at(t, 1.8, 2.05, 'io'), edge = (k) => mix(-w / 2 - 14, w / 2 + 14, k);
    return [ringed(w), a > 0 && b < 1 ? inside(o, 'f', w, H, poly([[edge(b) - 7, H], [edge(b) + 7, -H], [edge(a) + 7, -H], [edge(a) - 7, H]], { fill: 'accent' })) : '', label(o, say(o), w, a > 0.5 && b < 0.5 ? 'onAccent' : 'ink'), std(t, [], 1.75)];
  }),
  'border-draw': mk('Border Draw', 3.4, 1.4, [[0.4, 'slide'], [2.2, 'slide']], ['Explore'], (t, o) => {
    const w = wide(o, 124, [say(o)]), h = H - 3, r = h / 2, a = (w - 3) / 2 - r, k = at(t, 0.4, 1.1, 'io') * (1 - at(t, 2, 2.4, 'io'));
    const half = (s) => path(`M${s * a} ${-s * r}A${r} ${r} 0 0 1 ${s * a} ${s * r}H${-s * a}`, { stroke: 'accent', w: 3.6, ...drawn(k) });
    return [pill(w - 2, { fill: 'none', stroke: 'line', w: 2 }, h), half(1), half(-1), label(o, say(o), w, 'ink'), std(t, [], 2)];
  }),
  shine: mk('Shine', 3.2, 0, [[0.55, 'whoosh'], [1, 'pop-in']], ['Go Pro'], (t, o) => {
    const w = wide(o, 126, [say(o)]), x = mix(-w / 2 - 40, w / 2 + 30, seg(t, 0.55, 1.05));
    const band = (dx, bw) => poly([[x + dx - 13, H], [x + dx + 13, -H], [x + dx + 13 + bw, -H], [x + dx - 13 + bw, H]], { fill: 'accent' });
    return [pill(w), t > 0.55 && t < 1.05 ? inside(o, 's', w, H, band(0, 17), band(23, 5)) : '', label(o, say(o), w),
      [[-w / 2 + 6, -34, 0.8], [w / 2 - 2, -33, 1], [w / 2 + 10, 16, 1.25], [-w / 2 - 6, -18, 1.4]].map(([sx, sy, a], i) => star4(sx, sy, (i % 2 ? 10 : 8) * Math.sin(Math.PI * seg(t, a, a + 0.8)))), std(t, [], 1.8)];
  }),
  'pixel-fill': mk('Pixel Fill', 3.6, 1.4, [[0.45, 'pop-in'], [1.85, 'slide']], ['Start'], (t, o) => {
    const w = wide(o, 126, [say(o)]), n = Math.ceil(w / 8), full = t > 1.05 && t < 1.8;
    const bits = Array.from({ length: n * 7 }, (_, i) => { const c = i % n, r = (i / n) | 0, q = 0.6 * (c / n) + 0.4 * rnd('px', i), k = seg(t, 0.4 + 0.5 * q, 0.55 + 0.5 * q) * (1 - seg(t, 1.8 + 0.4 * q, 1.95 + 0.4 * q)); return box(-w / 2 + 4 + c * 8, -H / 2 + 3 + r * 8, 8.6 * k, 8.6 * k, 0, { fill: 'accent' }); });
    return [pill(w, { fill: full ? 'accent' : 'ink' }), full ? '' : inside(o, 'p', w, H, bits), label(o, say(o), w, t > 0.75 && t < 2.1 ? 'onAccent' : 'paper'), std(t, [], 1.8)];
  }),
  spotlight: mk('Spotlight', 3.4, 1, [[0.3, 'slide'], [1.2, 'slide']], ['Look'], (t, o) => {
    const w = wide(o, 126, [say(o)]), path_ = [[0, -40, 30], [0.25, -36, 12], [0.6, -34, 8], [0.8, 0, 4], [1, 32, 6], [1.4, 38, 10], [1.8, 6, 4], [2, -18, 8], [2.3, 4, 16]], p = hand(t, path_);
    return [pill(w), inside(o, 'l', w, H, circle(p.x, p.y - 6, 27 * at(t, 0.05, 0.4) * (1 - at(t, 2.1, 2.45, 'io')), { fill: 'accent' })), label(o, say(o), w), mouse(t, path_, [], 2.25)];
  }),
  'liquid-fill': mk('Liquid Fill', 3.8, 1.8, [[0.45, 'click'], [0.8, 'slide'], [2.65, 'slide']], ['Fill up'], (t, o) => {
    const w = wide(o, 126, [say(o)]), k = at(t, 0.8, 1.35, 'io') * (1 - at(t, 2.55, 3.05, 'io')), iw = w - 8, ih = H - 8, y = ih / 2 + 7 - (ih + 14) * k;
    const sea = `M${-w / 2} ${H}L${-w / 2} ${y}${Array.from({ length: 13 }, (_, i) => `L${-w / 2 + (i * w) / 12} ${(y + 4.5 * Math.sin(i * 0.9 + t * 9)).toFixed(2)}`).join('')}L${w / 2} ${H}Z`;
    const id = o.id('q'), over = o.id('v');
    return [g({ s: dip(t, 0.4) }, ringed(w), k > 0 ? inside(o, 'i', iw, ih, path(sea, { fill: 'accent' })) : '', label(o, say(o), w, 'ink'), k > 0 ? clip(over, path(sea)) + clip(id, pill(iw, {}, ih)) + g({ clip: id }, g({ clip: over }, label(o, say(o), w, 'onAccent'))) : ''), std(t, [0.4], 1.15)];
  }),
  'text-roll': mk('Text Roll', 3, 1.1, [[0.4, 'slide'], [1.65, 'slide']], ["Let's go"], (t, o) => {
    const w = wide(o, 126, [say(o)]), size = fit(o, say(o), w - 24), id = o.id('t');
    return [pill(w), clip(id, box(0, 0, w, 28)), g({ clip: id }, letters(say(o), size, o).map(({ c, x, i }) => {
      const a = at(t, 0.4 + i * 0.05, 0.65 + i * 0.05, 'io'), b = at(t, 1.6 + i * 0.05, 1.85 + i * 0.05, 'io');
      return [text(c, x, -30 * a, size, { fill: 'paper' }), text(c, x, 30 * (1 - a) - 30 * b, size, { fill: 'accent' }), b > 0 ? text(c, x, 30 * (1 - b), size, { fill: 'paper' }) : ''].join('');
    })), std(t, [], 1.9)];
  }),
  'arrow-slide': mk('Arrow Slide', 2.8, 1.1, [[0.45, 'slide'], [1.7, 'slide']], ['Next'], (t, o) => {
    const w = wide(o, 126, [say(o)], 70), k = springy(t - 0.45, 0.4, 0.4) * (1 - at(t, 1.65, 1.95, 'io')), size = fit(o, say(o), w - 60);
    return [ringed(w), text(say(o), -13 - 4 * k, 0, size, { fill: 'ink' }), g({ x: (o.m(say(o), size) / 2) + 2 + 8 * k, y: 0, s: 1.5 }, path(ICON.arrow, { stroke: k > 0.3 ? 'accent' : 'ink', w: 2 })), std(t, [], 1.6, 24)];
  }),
  flip: mk('Flip', 3.4, 1.4, [[0.45, 'click'], [0.7, 'whoosh'], [2.15, 'slide']], ['Buy', 'Thanks!'], (t, o) => {
    const w = wide(o, 126, [say(o), say(o, 1)]), a = seg(t, 0.6, 0.95), b = seg(t, 2.1, 2.45), on = a > 0.5 && b < 0.5;
    return [g({ sy: Math.max(0.06, Math.abs(Math.cos(Math.PI * a)) * Math.abs(Math.cos(Math.PI * b))) }, pill(w, { fill: on ? 'accent' : 'ink' }), label(o, say(o, on ? 1 : 0), w, on ? 'onAccent' : 'paper')), std(t, [0.4], 1.15)];
  }),
  peel: mk('Peel', 3, 1.3, [[0.45, 'slide'], [0.75, 'pop-in'], [2, 'slide']], ['Peel'], (t, o) => {
    const w = wide(o, 126, [say(o)]), k = at(t, 0.35, 0.85, 'io') * (1 - at(t, 1.95, 2.3, 'io')), x = w / 2 - 56 * k, y = H / 2;
    const under = k > 0 ? inside(o, 'u', w, H, poly([[x, y], [x + 22, -y], [w, -y], [w, y]], { fill: 'accent' }), g({ x: w / 2 - 22, y: 1, s: 1.15 * k }, path(HEART, { fill: 'onAccent' }))) : '';
    const flap = k > 0 ? g({ x, y, s: k }, path('M0 0L-19-36A21 21 0 1 1 22-52Z', { fill: 'card', stroke: 'ink', w: 2 }), path('M0 0L-19-36A21 21 0 1 1 22-52Z', { fill: 'dim' })) : '';
    return [pill(w), label(o, say(o), w), under, flap, std(t, [], 1.9, 46, 16)];
  }),
  tooltip: mk('Tooltip', 3, 1.4, [[0.6, 'pop-in'], [2.2, 'slide']], ['Save', 'Ctrl + S'], (t, o) => {
    const w = wide(o, 126, [say(o)]), k = springy(t - 0.55, 0.35, 0.35) * (1 - at(t, 2.1, 2.35, 'io')), tw = Math.min(156, o.m(say(o, 1), 17) + 24);
    return [g({ y: 12 }, ringed(w), label(o, say(o), w, 'ink'), std(t, [], 2.1)), g({ y: -20, s: k, op: clamp(k * 2) }, box(0, -18, tw, 30, 7, { fill: 'accent' }), path('M-7-4L0 4L7-4Z', { fill: 'accent' }), text(say(o, 1), 0, -18, fit(o, say(o, 1), tw - 16, 17), { fill: 'onAccent' }))];
  }),
  'gooey-split': mk('Gooey Split', 3.4, 1.4, [[0.45, 'click'], [0.7, 'pop-in'], [2.2, 'slide']], ['New'], (t, o) => {
    const w = wide(o, 122, [say(o)]), k = springy(t - 0.5, 0.25, 0.5) * (1 - at(t, 2.05, 2.45, 'io')), bw = mix(w, Math.max(86, Math.min(100, o.m(say(o), 20) + 34)), k), bx = -31 * k, cx = mix(w / 2 - 26, 52, k), tip = bx + bw / 2 - 20;
    const neck = k > 0.05 && cx - tip < 50 ? path(`M${tip} -24Q${(tip + cx) / 2} ${-22 + 24 * clamp(k)} ${cx} -20L${cx} 20Q${(tip + cx) / 2} ${22 - 24 * clamp(k)} ${tip} 24Z`, { fill: 'ink' }) : '';
    return [neck, pill(bw, {}, H, bx), k > 0.02 ? circle(cx, 0, 26, { fill: 'accent', op: clamp(k * 6) }) + g({ x: cx, s: clamp(k) * 1.6, r: 90 * k - 90 }, path(ICON.plus, { stroke: 'onAccent', w: 2 })) : '', label(o, say(o), bw, 'paper', bx), std(t, [0.4], 1.35, 24)];
  }),
  'load-to-check': mk('Load to Check', 4.2, 2.6, [[0.6, 'click'], [0.9, 'slide'], [2.3, 'check']], ['Submit'], (t, o) => {
    const w = wide(o, 126, [say(o)]), s = at(t, 0.85, 1.15, 'io') * (1 - at(t, 3.1, 3.4, 'io')), on = t > 2.2 && t < 3.05, run = t > 1 && t < 2.2;
    return [g({ s: dip(t, 0.55) }, pill(mix(w, 56, s), { fill: on ? 'accent' : 'ink' }, mix(H, 56, s)), g({ op: t < 2 ? 1 - seg(t, 0.8, 0.95) : seg(t, 3.3, 3.5) }, label(o, say(o), w)),
      run ? circle(0, 0, 17, { stroke: 'mute', w: 4, op: 0.5 }) + arc(0, 0, 17, 0, at(t, 1.15, 2.15, 'io'), { stroke: 'accent', w: 4 }) : '', on ? tick(0, 0, 2.3 * ease.over(seg(t, 2.2, 2.5)), 'onAccent') : ''), std(t, [0.55], 1.2)];
  }),
  download: mk('Download', 3.8, 2.4, [[0.45, 'click'], [1, 'slide'], [2.05, 'check']], ['Get', 'Got it'], (t, o) => {
    const w = wide(o, 126, [say(o), say(o, 1)], 70), k = at(t, 0.9, 2, 'io'), done = t > 2 && t < 2.9, out = at(t, 2.9, 3.15, 'io'), busy = t > 0.8 && t <= 2, x = -w / 2 + 29;
    const arrow = g({ x, y: 0, s: 1.15 }, path('M0-9V3M-5-2L0 3L5-2M-8 4V9H8V4', { stroke: done ? 'onAccent' : 'paper', w: 2.2 }));
    return [g({ s: dip(t, 0.4) }, pill(w), inside(o, 'd', w, H, t > 0.9 && out < 1 ? rect(-w / 2 + w * out, -H / 2, w * (k - out), H, 0, { fill: 'accent' }) : ''),
      done ? tick(x, 0, 1.7, 'onAccent', seg(t, 2, 2.2)) + label(o, say(o, 1), w - 30, 'onAccent', 12) : arrow + label(o, busy ? `${Math.round(1 + 98 * k)}%` : say(o), w - 30, 'paper', 14, 0, { op: t > 2.9 ? seg(t, 3, 3.3) : 1 })), std(t, [0.4], 1.05)];
  }),
  'hold-to-confirm': mk('Hold to Confirm', 3.8, 2.3, [[0.4, 'click'], [0.65, 'slide'], [1.9, 'check']], ['Hold'], (t, o) => {
    const w = wide(o, 112, [say(o)]), R = 38, a = Math.min(80, w / 2 + 16) - R, k = seg(t, 0.65, 1.85), op = at(t, 0.55, 0.75) * (1 - at(t, 2.65, 2.95, 'io')), done = t > 1.85 && t < 2.7;
    const ring = `M0 ${-R}H${a}A${R} ${R} 0 0 1 ${a} ${R}H${-a}A${R} ${R} 0 0 1 ${-a} ${-R}Z`;
    return [g({ op }, path(ring, { stroke: 'hush', w: 4 }), path(ring, { stroke: 'accent', w: 4, ...drawn(k) })), g({ s: 1 - 0.09 * hump(t, 0.35, 0.6, 1.85, 2.05) }, pill(w, {}, 50), done ? tick(0, 0, 2.2 * ease.over(seg(t, 1.85, 2.1)), 'accent') : label(o, say(o), w, 'paper', 0, 0, { op: t > 2.7 ? seg(t, 2.7, 2.95) : 1 })), std(t, [0.35], 2.35, 34)];
  }),
  'slide-to-unlock': mk('Slide to Unlock', 3.6, 2, [[0.4, 'click'], [0.85, 'slide'], [1.5, 'check'], [2.5, 'slide']], ['Slide', 'Open'], (t, o) => {
    const w = wide(o, 128, [say(o), say(o, 1)], 70), k = at(t, 0.8, 1.35, 'io') * (1 - at(t, 2.45, 2.85, 'io')), x0 = -w / 2 + 26, x = mix(x0, -x0, k), open = t > 1.5 && t < 2.5;
    return [pill(w), inside(o, 'a', w, H, k > 0 ? rect(-w / 2, -H / 2, x + 24 + w / 2, H, H / 2, { fill: 'accent' }) : ''), label(o, say(o), w - 52, 'paper', 20, 0, { op: 1 - clamp(k * 2) }), label(o, say(o, 1), w - 52, 'onAccent', -22, 0, { op: clamp(k * 2.5 - 1.5) }),
      circle(x, 0, 21, { fill: 'paper' }), g({ x, y: -0.5, s: 1.25 }, path('M-6-1H6V8H-6Z', { fill: 'ink', stroke: 'ink', w: 2 }), path(open ? 'M-1-1V-5A3.6 3.6 0 0 1 6.2-5' : 'M-3.8-1V-4.2A3.8 3.8 0 0 1 3.8-4.2V-1', { stroke: 'ink', w: 2.2 })), mouse(t, [[0, -20, 44], [0.35, x0 + 6, 10], [0.8, x0 + 6, 10], [1.35, -x0 + 6, 10]], [0.4], 1.85)];
  }),
  copied: mk('Copied', 3.2, 1.4, [[0.45, 'click'], [0.65, 'check']], ['Copy', 'Copied'], (t, o) => {
    const w = wide(o, 126, [say(o), say(o, 1)], 62), a = at(t, 0.55, 0.85, 'io'), b = at(t, 2.15, 2.45, 'io'), size = Math.min(fit(o, say(o), w - 52), fit(o, say(o, 1), w - 52));
    const row = (i, y) => { const s = say(o, i), tw = o.m(s, size), x = -(tw + 26) / 2; return g({ y }, i ? tick(x + 9, 0, 1.9, 'accent') : g({ x: x + 9 }, box(-2.5, -2.5, 12, 13, 3, { fill: 'none', stroke: 'ink', w: 2.2 }), box(2.5, 2.5, 12, 13, 3, { fill: 'paper', stroke: 'ink', w: 2.2 })), text(s, x + 26, 0, size, { ax: 0, fill: 'ink' })); };
    return [g({ s: dip(t, 0.4) }, ringed(w), inside(o, 'c', w - 5, H - 5, b <= 0 ? [row(0, -46 * a), a > 0 ? row(1, 46 * (1 - a)) : ''] : [row(1, -46 * b), row(0, 46 * (1 - b))])), std(t, [0.4], 1.2)];
  }),
  'error-shake': mk('Error Shake', 3.4, 1.4, [[0.45, 'click'], [0.7, 'pop-in']], ['Log in', 'Nope'], (t, o) => {
    const w = wide(o, 126, [say(o), say(o, 1)]), s = seg(t, 0.65, 1.35), on = t > 0.72 && t < 2.5;
    return [g({ x: 11 * Math.sin(s * TAU * 3.5) * (1 - s) }, g({ s: dip(t, 0.4) }, pill(w), pill(w, { fill: 'accent', op: at(t, 0.6, 0.8) * (1 - at(t, 2.4, 2.65, 'io')) }), label(o, say(o, on ? 1 : 0), w, on ? 'onAccent' : 'paper'))), std(t, [0.4], 1.25)];
  }),
  'like-burst': mk('Like Burst', 3.6, 1.8, [[0.45, 'click'], [0.65, 'pop-in']], ['128', '129'], (t, o) => {
    const w = wide(o, 126, [say(o)], 70), on = t > 0.6 && t < 2.6, x = -o.m(say(o), 20) / 2 - 7, tx = x + 17, up = at(t, 0.65, 0.9, 'io'), id = o.id('n');
    return [g({ s: dip(t, 0.4) }, pill(w), g({ x, s: on ? 1.3 * (1 + 0.7 * Math.sin(Math.PI * seg(t, 0.6, 0.95))) : 1.3 }, path(HEART, on ? { fill: 'accent' } : { fill: 'none', stroke: 'paper', w: 2 })),
      clip(id, rect(tx - 2, -13, w, 26)), g({ clip: id }, t > 0.6 && t < 2.6 ? [text(say(o), tx, -26 * up, 20, { ax: 0, fill: 'paper' }), text(say(o, 1), tx, 26 * (1 - up), 20, { ax: 0, fill: 'paper' })] : text(say(o), tx, 0, 20, { ax: 0, fill: 'paper' }))),
      burst(16, x, 0, 46, seg(t, 0.62, 1.4), 'like', (px, py, q, i) => circle(px, py, (i % 2 ? 3.4 : 2.2) * (1 - seg(t, 1, 1.4)), { fill: 'accent' })),
      [0, 1, 2].map((i) => { const k = seg(t, 0.65 + i * 0.1, 1.6 + i * 0.1); return k > 0 && k < 1 ? g({ x: x + (i - 1) * 15 * k + 4, y: -16 - 30 * ease.out(k) + i * 3, s: 0.75, op: 1 - k ** 3 }, path(HEART, { fill: 'accent' })) : ''; }), std(t, [0.4], 1.25, x + 22, 14)];
  }),
  'add-to-cart': mk('Add to Cart', 3.8, 2.4, [[0.45, 'click'], [0.65, 'slide'], [1.35, 'pop-in'], [2.05, 'check']], ['Add', 'Added'], (t, o) => {
    const w = wide(o, 126, [say(o), say(o, 1)]), lift = at(t, 0.55, 0.75), x = mix(-w, 0, at(t, 0.6, 0.95)) + mix(0, w, at(t, 1.75, 2.1, 'in')), drop = at(t, 1.15, 1.45, 'in');
    return [g({ s: dip(t, 0.4) }, ringed(w), inside(o, 'c', w - 5, H - 5,
      t < 0.8 ? label(o, say(o), w, 'ink', 0, -20 * lift, { op: 1 - lift }) : '',
      t > 0.6 && t < 2.1 ? g({ x, y: 2 * press(t, 1.4, 0.25) }, t > 1.15 ? box(2, mix(-36, -3, drop), 15, 13, 3, { fill: 'accent' }) : '', path('M-15-9H-10L-6 7H10L13-3H-8', { stroke: 'ink', w: 2.6 }), circle(-4, 13, 2.8), circle(8, 13, 2.8)) : '',
      t >= 2 && t < 3 ? label(o, say(o, 1), w, 'accent', 0, 12 * (1 - at(t, 2, 2.25)), { op: seg(t, 2, 2.2) * (1 - seg(t, 2.8, 3)) }) : '',
      t >= 3 ? label(o, say(o), w, 'ink', 0, 0, { op: seg(t, 3, 3.25) }) : '')), std(t, [0.4], 1.15)];
  }),
  send: mk('Send', 3.4, 1.9, [[0.45, 'click'], [0.8, 'whoosh'], [1.2, 'check']], ['Send', 'Sent!'], (t, o) => {
    const w = wide(o, 126, [say(o), say(o, 1)], 62), size = fit(o, say(o), w - 54), px = o.m(say(o), size) / 2 + 2, fly = at(t, 0.75, 1.55, 'io'), sent = t > 1.05 && t < 2.5;
    return [g({ s: dip(t, 0.4) }, pill(w), sent ? label(o, say(o, 1), w, 'paper', 0, 0, { op: seg(t, 1.05, 1.3) * (1 - seg(t, 2.3, 2.5)) }) : g({ op: t > 2.4 ? seg(t, 2.5, 2.75) : 1 }, text(say(o), -13, 0, size, { fill: 'paper' }), fly <= 0 || t > 2 ? g({ x: px + 1, y: 0.5, s: 1.15, r: 25 }, path(ICON.send, { fill: 'paper' })) : '')),
      fly > 0 && fly < 1 ? g({ x: mix(px, w / 2 + 12, fly), y: mix(0, -40, ease.in(fly)), s: 1.3, op: 1 - seg(fly, 0.8, 1) }, path(ICON.send, { fill: 'accent' })) : '', std(t, [0.4], 1.1)];
  }),
  delete: mk('Delete', 3, 0, [[0.45, 'click'], [0.75, 'slide'], [1.75, 'pop-in']], ['Delete'], (t, o) => {
    const w = wide(o, 126, [say(o)], 62), x = -w / 2 + 27, size = fit(o, say(o), w - 60), lid = hump(t, 0.55, 0.8, 1.6, 1.85);
    return [g({ s: dip(t, 0.4) }, pill(w), g({ x, y: 1 }, path('M-7-5L-5.5 10H5.5L7-5M-2.5-1V6M2.5-1V6', { stroke: 'paper', w: 2.2 }), g({ r: -38 * lid, ox: -9, oy: -6 }, path('M-9-6H9M-3-6V-9.5H3V-6', { stroke: 'paper', w: 2.2 }))),
      t < 2 ? letters(say(o), size, o, 15).map(({ c, x: lx, i }) => { const k = at(t, 0.75 + i * 0.09, 1.2 + i * 0.09, 'io'); return k < 1 ? text(c, mix(lx, x, k), -Math.sin(Math.PI * k) * 20, size * (1 - 0.6 * k), { fill: k > 0 ? 'accent' : 'paper' }) : ''; }) : text(say(o), 15, 6 * (1 - at(t, 2, 2.35)), size, { fill: 'paper', op: seg(t, 2, 2.35) })), std(t, [0.4], 1.05)];
  }),
  'bell-ring': mk('Bell Ring', 3.8, 2.2, [[0.6, 'click'], [0.8, 'slide'], [1.35, 'pop-in']], ['Notify', '3'], (t, o) => {
    const w = wide(o, 126, [say(o)], 62), s = seg(t, 0.7, 1.8), badge = springy(t - 1.35, 0.4, 0.35) * (1 - at(t, 2.9, 3.15, 'io'));
    return [g({ s: dip(t, 0.6) }, pill(w), g({ x: -w / 2 + 27, y: 0, r: 26 * Math.sin(s * TAU * 3) * (1 - s), oy: -8, s: 1.4 }, path(ICON.bell, { fill: 'paper', stroke: 'paper', w: 1.4 })), label(o, say(o), w - 40, 'paper', 14)),
      badge > 0 ? g({ x: w / 2 - 6, y: -24, s: badge }, circle(0, 0, 13, { fill: 'accent', stroke: 'paper', w: 2 }), text(say(o, 1), 0, 0, 14, { fill: 'onAccent' })) : '', std(t, [0.6], 1.6, 30, 16)];
  }),
  confetti: mk('Confetti', 3.4, 1.6, [[0.45, 'click'], [0.65, 'pop-in']], ['Claim', 'Yay!'], (t, o) => {
    const w = wide(o, 126, [say(o), say(o, 1)]), s = t - 0.6, on = t > 0.6 && t < 2.3;
    const bits = s > 0 && s < 1.7 ? Array.from({ length: 40 }, (_, i) => { const vx = (rnd('cx', i) - 0.5) * 150, vy = 100 + 80 * rnd('cy', i), x = vx * (1 - Math.exp(-s * 2.2)), y = -14 - vy * (1 - Math.exp(-s * 3.5)) * 0.34 + 34 * s * s, r = 3 + 3 * rnd('cr', i); return g({ x: clamp(x, -80, 80), y: Math.max(-52, y), r: s * 400 * (rnd('ct', i) - 0.5), op: 1 - seg(s, 1.1, 1.7) }, box(0, 0, r, r * (i % 3 ? 1 : 0.5), i % 5 ? 0.5 : 3, { fill: i % 3 ? 'accent' : 'ink' })); }) : '';
    return [g({ s: dip(t, 0.4) }, pill(w), label(o, say(o, on ? 1 : 0), w, 'paper', 0, 0, { op: t > 2.3 ? seg(t, 2.35, 2.6) : 1 })), bits, std(t, [0.4], 1.2)];
  }),
  'day-night': mk('Day/Night', 3.6, 1.6, [[0.55, 'click'], [0.75, 'slide'], [2.45, 'slide']], [], (t, o) => {
    const w = 126, k = at(t, 0.65, 0.95, 'io') * (1 - at(t, 2.35, 2.7, 'io')), x = mix(-37, 37, k);
    const cloud = g({ y: 26 * k, op: 1 - k }, [[14, 22, 11], [28, 17, 12], [42, 12, 13], [56, 10, 14]].map(([cx, cy, r]) => circle(cx, cy, r, { fill: 'line' })));
    const stars = [[-42, -11, 5], [-16, -13, 3], [-30, 3, 3.5], [-6, 2, 4], [-40, 16, 2.5], [-18, 15, 3]].map(([sx, sy, r], i) => g({ x: sx, y: sy, s: k * (0.8 + 0.2 * Math.sin(t * 6 + i)) }, path(starPath(r, 0.3, 4), { fill: 'paper' })));
    return [g({ s: dip(t, 0.5) }, pill(w, { fill: 'paper' }), inside(o, 'n', w, H, cloud, pill(w, { fill: 'ink', op: k }), k > 0 ? stars : ''), ringed(w),
      circle(x, 0, 20, { fill: k > 0.5 ? 'paper' : 'accent' }), k > 0.5 ? [[-5, -6, 4.5], [6, 4, 6], [-6, 9, 3]].map(([cx, cy, r]) => circle(x + cx, cy, r, { fill: 'dim' })) : ''), std(t, [0.5], 2.5, -10, 12)];
  }),
  'play-pause': mk('Play/Pause', 3.6, 1.6, [[0.45, 'click'], [0.7, 'pop-in'], [2.5, 'slide']], ['Play'], (t, o) => {
    const w = wide(o, 126, [say(o)], 66), m = seg(t, 0.55, 0.85), n = seg(t, 2.4, 2.7), on = m > 0.5 && n < 0.5, x = -w / 2 + 30, turn = 90 * (m < 1 ? m - (m > 0.5 ? 1 : 0) : n - (n > 0.5 ? 1 : 0));
    const mark = on ? box(-5, 0, 7, 24, 1.5) + box(6, 0, 7, 24, 1.5) : path('M-8-12L12 0L-8 12Z');
    return [g({ s: dip(t, 0.4) }, ringed(w), g({ x, r: turn }, mark), on ? Array.from({ length: 8 }, (_, i) => box(-w / 2 + 52 + i * 8, 0, 3.6, 7 + 19 * Math.abs(Math.sin(t * 7 + i * 1.9)), 1.8, { fill: 'accent', op: seg(t, 0.7, 0.9) * (1 - seg(t, 2.3, 2.55)) })) : label(o, say(o), w - 44, 'ink', 14, 0, { op: t < 1 ? 1 - seg(t, 0.5, 0.65) : seg(t, 2.55, 2.75) })), std(t, [0.4], 2.45, x + 10, 14)];
  }),
  stepper: mk('Stepper', 3.6, 2.4, [[0.45, 'click'], [1.35, 'click'], [1.95, 'click']], ['Add'], (t, o) => {
    const w = wide(o, 96, [say(o)]), k = springy(t - 0.65, 0.3, 0.4) * (1 - at(t, 2.75, 3, 'io')), n = t < 1.4 ? 1 : t < 2 ? 2 : 3, up = n > 1 ? at(t, n === 2 ? 1.4 : 2, n === 2 ? 1.6 : 2.2, 'io') : 1, id = o.id('n');
    const plus = [1.35, 1.95].reduce((s, c) => s * (1 - 0.15 * press(t, c, 0.25)), 1);
    return [g({ s: dip(t, 0.4) }, pill(mix(w, 132, k)), k < 0.5 ? label(o, say(o), w, 'paper', 0, 0, { op: 1 - clamp(k * 3) }) : g({ op: clamp(k * 2 - 1) }, circle(-43, 0, 19, { fill: 'paper' }), line(-50, 0, -36, 0, { w: 3 }), g({ x: 43, s: plus }, circle(0, 0, 19, { fill: 'accent' }), path('M-7 0H7M0-7V7', { stroke: 'onAccent', w: 3 })),
      clip(id, box(0, 0, 30, 26)), g({ clip: id }, up < 1 ? text(String(n - 1), 0, -26 * up, 20, { fill: 'paper' }) : '', text(String(n), 0, 26 * (1 - up), 20, { fill: 'paper' })))), mouse(t, [[0, 50, 40], [0.35, 30, 14], [0.9, 30, 14], [1.15, 46, 10]], [0.4, 1.35, 1.95], 2.6)];
  }),
  'share-split': mk('Share Split', 3.4, 1.8, [[0.45, 'click'], [0.75, 'pop-in'], [2.45, 'slide']], ['Share'], (t, o) => {
    const w = wide(o, 126, [say(o)]), k = springy(t - 0.6, 0.35, 0.45) * (1 - at(t, 2.4, 2.75, 'io')), split = clamp(k * 3);
    const marks = ['M-2 2L2-2M-4-1L-6 1A3.5 3.5 0 0 0-1 6L1 4M4 1L6-1A3.5 3.5 0 0 0 1-6L-1-4', 'M-8-5.5H8V5.5H-8ZM-7.5-5L0 1L7.5-5', 'M-8-6H8V4H-1L-6 8V4H-8Z'];
    return [g({ s: dip(t, 0.4) }, split < 1 ? pill(mix(w, 52, split)) : '', marks.map((d, i) => k > 0.02 ? circle((i - 1) * 53 * k, 0, 23 * clamp(k * 2.5), { fill: 'ink' }) + g({ x: (i - 1) * 53 * k, s: 1.35 * ease.over(seg(t, 0.75 + i * 0.1, 1.05 + i * 0.1)) * clamp(k) }, path(d, { stroke: 'accent', w: 2 })) : ''),
      label(o, say(o), w, 'paper', 0, 0, { op: 1 - split })), std(t, [0.4], 1.35)];
  }),
  'search-expand': mk('Search Expand', 3.6, 2.3, [[0.45, 'click'], [0.65, 'slide'], [1.3, 'key-desktop'], [1.5, 'key-desktop'], [1.7, 'key-desktop']], ['cats'], (t, o) => {
    const k = at(t, 0.6, 0.95, 'io') * (1 - at(t, 2.6, 2.9, 'io')), w = mix(56, 142, k), x = -w / 2 + 25, fw = w - 52, fx = -w / 2 + 45, word = [...say(o)];
    const typed = word.slice(0, Math.round(seg(t, 1.2, 2) * word.length)).join(''), size = fit(o, say(o), 70, 18), id = o.id('s');
    return [g({ s: dip(t, 0.4) }, pill(w, {}, 56), g({ x, y: 0, s: 1.35 }, path(ICON.search, { stroke: 'paper', w: 2 })),
      k > 0.05 ? rect(fx, -21, Math.max(0, fw), 42, 21, { fill: 'paper', op: clamp(k * 2) }) + clip(id, rect(fx, -21, fw, 42, 21)) + g({ clip: id }, text(typed, fx + 14, 0, size, { ax: 0, fill: 'ink' }), t % 0.7 < 0.45 ? box(fx + 16 + o.m(typed, size), 0, 2.6, 22, 1, { fill: 'accent' }) : '') : ''), std(t, [0.4], 1.05, 16)];
  }),
  reactions: mk('Reactions', 3.8, 2.4, [[0.45, 'click'], [0.65, 'pop-in'], [1.75, 'click']], ['React'], (t, o) => {
    const w = wide(o, 126, [say(o)]), k = springy(t - 0.6, 0.35, 0.4) * (1 - at(t, 2, 2.25, 'io')), picked = t > 2.05 && t < 3.05, big = 1 + 0.35 * hump(t, 1.15, 1.35, 1.9, 2.1);
    const face = (x, y, s) => g({ x, y, s }, circle(0, 0, 13, { fill: 'accent' }), circle(-4.5, -3, 2, { fill: 'onAccent' }), circle(4.5, -3, 2, { fill: 'onAccent' }), path('M-6 3Q0 10 6 3', { stroke: 'onAccent', w: 2.4 }));
    const pop = (i) => springy(t - 0.7 - i * 0.1, 0.4, 0.35);
    return [g({ y: 14 }, g({ s: dip(t, 0.4) }, pill(w), picked ? face(0, 0, 1.25 * ease.over(seg(t, 2.05, 2.35))) : label(o, say(o), w, 'paper', 0, 0, { op: t > 3 ? seg(t, 3.05, 3.3) : 1 }))),
      k > 0.02 ? g({ y: -35, s: k, oy: 18, op: clamp(k * 2) }, box(0, 0, 118, 36, 18, { fill: 'paper', stroke: 'ink', w: 2 }), g({ x: -36, s: 1.35 * pop(0) }, path(HEART, { fill: 'accent' })), face(0, -2 * (big - 1) * 8, pop(1) * big), g({ x: 36, s: 1.25 * pop(2) }, path(starPath(11, 0.48), { fill: 'ink' }))) : '',
      mouse(t, [[0, 56, 44], [0.35, 38, 24], [0.95, 38, 24], [1.4, 8, -30]], [0.4, 1.75], 2.05)];
  }),
};

export default { name: 'buttons', title: 'Button reactions', box: [167, 110], items };
