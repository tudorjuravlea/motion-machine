// Thirty-six ways a word behaves. Every cell is one word (or two) about (0, 0) in a box of 167 by 110, set in the brand's display face.
// The words come from o.w, and the size shrinks with their length, so a longer word still fits its cell.
import { CHECK, TAU, at, box, burst, circle, clamp, clip, cursor, drawn, ease, g, hand, hump, letters, line, mix, n2, path, press, rect, seg, text, wave, blur } from './core.js';

const word = (o, i = 0, d = 'DESIGN') => String(o.w[i] ?? d);
const fit = (o, s, max = 104, size = 27) => Math.min(size, (size * max) / Math.max(1, o.m(s, size)));
const chars = (o, s, size, x = 0) => letters(s, size, o, x);
const frac = (x) => ((x % 1) + 1) % 1;
/** A letter in ink with the accent laid over it by k: the way a letter changes colour. */
const ch = (c, x, y, size, k = 0, s = {}) => text(c, x, y, size, { fill: 'ink', ...s }) + (k > 0.02 ? text(c, x, y, size, { fill: 'accent', ...s, op: clamp(k) * (s.op ?? 1) }) : '');
const full = (o, w = word(o), max, size) => { const s = fit(o, w, max, size); return { w, s, tw: o.m(w, s), L: chars(o, w, s) }; };
/** The film's pointer, in the loud colour with a rim of the ground. */
const arrow = (x, y, k = 0, op = 1) => cursor(x, y, k, { s: 1.05, op, fill: 'accent', stroke: 'paper' });
const its = (dur, rest, hits, draw, words = ['DESIGN']) => ({ dur, rest, hits, words, draw });

const items = {
  'roll-over': { title: 'Roll Over', ...its(4, 0.4, [[0.1, 'slide'], [0.62, 'slide']], (u, o) => { const { s, tw, L } = full(o), id = o.id('c'), h = s * 1.1, n = L.length;
    return clip(id, box(0, 0, tw + 12, s * 0.96, 0)) + g({ clip: id }, L.map(({ c, x, i }) => { const d = (i * 0.14) / n, a = at(u, 0.09 + d, 0.2 + d, 'io'), b = at(u, 0.6 + d, 0.71 + d, 'io');
      return b > 0 ? text(c, x, -b * h, s, { fill: 'accent' }) + text(c, x, h * (1 - b), s) : text(c, x, -a * h, s) + text(c, x, h * (1 - a), s, { fill: 'accent' }); })); }) },

  'ai-stream': { title: 'AI Stream', ...its(4, 0.5, [0, 1, 2, 3, 4, 5].map((i) => [0.88 + i * 0.019, 'key-desktop']).concat([[0.08, 'key-desktop'], [0.2, 'key-desktop']]), (u, o) => {
    const a = word(o, 0, "HERE'S"), b = word(o, 1, 'ANSWER'), s = Math.min(fit(o, a, 100, 26), fit(o, b, 100, 26)), left = -Math.max(o.m(a, s), o.m(b, s)) / 2 - 4, v = frac(u + 0.13), all = [...a, ...b], na = [...a].length;
    const when = (i) => 0.03 + (0.5 * i) / all.length, n = all.filter((_, i) => v >= when(i)).length, fade = 1 - at(v, 0.81, 0.92, 'io');
    const row = (str, y, from) => [...str].map((c, j) => { const i = from + j; return i < n ? ch(c, left + o.m(str.slice(0, j), s), y, s, 1 - (v - when(i)) / 0.1, { ax: 0, op: fade }) : ''; }).join('');
    const second = n > na, cut = second ? o.m(b.slice(0, n - na), s) : o.m(a.slice(0, n), s);
    return row(a, -s * 0.5, 0) + row(b, s * 0.5, na) + circle(left + cut + (n ? 8 : 4), second ? s * 0.5 : -s * 0.5, 3.4, { fill: 'accent', op: v < 0.54 ? 1 : 1 - at(v, 0.54, 0.62) }); }, ["HERE'S", 'ANSWER']) },

  dock: { title: 'Dock', ...its(4, 0.65, [[0.18, 'slide'], [0.47, 'slide']], (u, o) => { const { s, tw, L } = full(o, word(o), 92, 24), cx = hand(u, [[0, 0.4, 0], [0.19, 0.86, 0], [0.48, -0.72, 0], [0.75, -0.72, 0], [1, 0.4, 0]], 0).x * (tw / 2), p = 1 - at(u, 0.52, 0.6) + at(u, 0.75, 0.82);
    const near = L.map((l) => p * clamp(1 - Math.abs(l.x - cx) / (s * 1.15)) ** 1.3), k = near.map((q) => 1 + 0.65 * q), wide = L.reduce((a, l, i) => a + l.w * k[i], 0); let x = -wide / 2;
    return L.map((l, i) => { const mid = x + (l.w * k[i]) / 2; x += l.w * k[i]; return g({ x: mid, oy: s * 0.36, s: k[i] }, ch(l.c, 0, 0, s, near[i] * 2)); }).join('') + arrow(cx, s * 0.55, 0, clamp(p)); }) },

  autocorrect: { title: 'Autocorrect', ...its(4, 0.3, [[0.93, 'slide'], [0.08, 'check']], (u, o) => { const { w, s, tw, L } = full(o), n = L.length, j = Math.max(1, n - 2), i = j - 1, swapped = [...w]; [swapped[i], swapped[j]] = [swapped[j] ?? swapped[i], swapped[i]];
    const B = chars(o, swapped.join(''), s), k = u >= 0.93 ? (u - 0.93) / 0.15 : u < 0.08 ? (u + 0.07) / 0.15 : u < 0.5 ? 1 : 0, e = ease.io(k), op = u < 0.52 ? 1 - at(u, 0.43, 0.52, 'io') : at(u, 0.52, 0.57);
    const ink = L.map((l, q) => { const moves = (q === i || q === j) && n > 1, from = q === i ? j : q === j ? i : q; return ch(l.c, mix(B[from]?.x ?? l.x, l.x, e), moves ? (q === j ? 1 : -1) * Math.sin(Math.PI * k) * s * 0.34 : 0, s, moves ? Math.sin(Math.PI * k) * 1.5 : 0); }).join('');
    const len = u >= 0.6 ? at(u, 0.6, 0.76, 'io') : u < 0.17 ? 1 : 0, off = u < 0.5 ? at(u, 0.03, 0.17, 'io') : 0, zig = Array.from({ length: Math.ceil((tw - 2) / 3) + 1 }, (_, q) => `${q ? 'L' : 'M'}${n2(-tw / 2 + 1 + q * 3)} ${n2(s * 0.56 + (q % 2 ? 1.9 : -0.3))}`).join('');
    return g({ op }, ink) + (len - off > 0.01 ? path(zig, { stroke: 'accent', w: 1.5, ...drawn(len - off, off) }) : ''); }) },

  'word-wheel': { title: 'Word Wheel', ...its(4, 0.2, [0.07, 0.32, 0.57, 0.82].map((u) => [u, 'slide']), (u, o) => { const list = ['DESIGN', 'BUILD', 'TEST', 'SHIP'].map((d, i) => word(o, i, d)), s = Math.min(...list.map((w) => fit(o, w, 96, 23)));
    const pos = 2 + [0, 1, 2, 3].reduce((a, k) => a + at(u, 0.05 + k * 0.25, 0.15 + k * 0.25, 'io'), 0), base = Math.floor(pos);
    return [-2, -1, 0, 1, 2, 3].map((q) => { const k = base + q, d = k - pos, far = Math.abs(d), op = far < 1 ? mix(1, 0.24, far) : 0.24 * clamp((1.6 - far) / 0.6); return op > 0.01 ? ch(list[((k % 4) + 4) % 4], 0, d * 24, s, 1 - far * 1.8, { op }) : ''; }).join(''); }, ['DESIGN', 'BUILD', 'TEST', 'SHIP']) },

  'to-tag': { title: 'To Tag', ...its(4, 0.9, [[0.18, 'click'], [0.33, 'key-desktop'], [0.38, 'key-desktop'], [0.43, 'key-desktop'], [0.48, 'key-desktop'], [0.53, 'key-desktop'], [0.68, 'pop-in']], (u, o) => {
    const w = word(o), s = fit(o, w, 72, 19), tw = o.m(w, s), W = tw + 38, n = [...w].length;
    const tag = (k, x, cross) => box(0, 0, mix(tw + 8, W, k), mix(20, 32, k), 16, { fill: 'accent' }) + text(w, x, 0, s, { fill: 'onAccent' }) + (cross > 0 ? path('M-3.4-3.4L3.4 3.4M3.4-3.4L-3.4 3.4', { stroke: 'onAccent', w: 1.8, op: cross, extra: `transform="translate(${n2(W / 2 - 13)} 0)"` }) : '');
    if (u < 0.28) { const k = at(u, 0.15, 0.25, 'in'); return g({ s: 1 - 0.55 * k, op: 1 - at(u, 0.2, 0.27) }, tag(1, -7, 1)); }
    if (u < 0.65) { const m = clamp(Math.floor(((u - 0.31) / 0.25) * n) + 1, 0, n), part = [...w].slice(0, u < 0.31 ? 0 : m).join(''), x = -tw / 2 + o.m(part, s); return text(part, -tw / 2, 0, s, { ax: 0 }) + line(x + 3, -10, x + 3, 10, { stroke: 'accent', w: 2, op: u < 0.56 || frac(u * 16) < 0.5 ? 1 : 0 }); }
    const k = at(u, 0.65, 0.73, 'over'); return tag(k, mix(0, -7, at(u, 0.73, 0.8)), at(u, 0.74, 0.8)); }) },

  underline: { title: 'Underline', ...its(4, 0.3, [[0.94, 'slide'], [0.49, 'slide']], (u, o) => { const { w, s, tw } = full(o), b = u >= 0.9 ? (u - 0.9) / 0.23 : u < 0.13 ? (u + 0.1) / 0.23 : 1, a = at(u, 0.47, 0.64, 'io'), z = u > 0.65 && u < 0.9 ? a : ease.out(clamp(b)), y = s * 0.59;
    return text(w, 0, 0, s) + (z - a > 0.005 ? rect(-tw / 2 + a * tw, y, (z - a) * tw, 3, 1, { fill: 'accent' }) : ''); }) },

  magnetic: { title: 'Magnetic', ...its(4, 0.55, [[0.02, 'slide'], [0.85, 'slide']], (u, o) => { const { w, s } = full(o), c = hand(u, [[0, -18, 12], [0.13, -6, -6], [0.24, 20, -2], [0.38, 66, 28], [0.76, 66, 28], [0.88, 24, 14], [1, -18, 12]], 0.12), p = 1 - at(u, 0.3, 0.4, 'io') + at(u, 0.79, 0.9, 'io');
    return text(w, c.x * 0.45 * p, c.y * 0.9 * p, s) + arrow(c.x, c.y + 4, 0, 1 - at(u, 0.38, 0.46) + at(u, 0.74, 0.8)); }) },

  unmask: { title: 'Unmask', ...its(4, 0.15, [[0.3, 'slide'], [0.78, 'slide']], (u, o) => { const { s, L } = full(o), n = L.length;
    return L.map(({ c, x, i }) => { const h = at(u, 0.29 + (i * 0.14) / n, 0.34 + (i * 0.14) / n) - at(u, 0.75 + (i * 0.2) / n, 0.8 + (i * 0.2) / n), mid = Math.sin(Math.PI * clamp(h)); return (h < 0.98 ? g({ x, s: 1 - 0.6 * h }, ch(c, 0, 0, s, mid * 1.6, { op: 1 - h })) : '') + circle(x, 0.5, s * 0.14 * clamp(h), { fill: 'ink' }); }).join(''); }) },

  'tab-slide': { title: 'Tab Slide', ...its(4, 0.3, [[0.04, 'click'], [0.6, 'click']], (u, o) => { const a = word(o, 0, 'ON'), b = word(o, 1, 'OFF'), s = Math.min(fit(o, a, 50, 18), fit(o, b, 50, 18)), on = at(u, 0.03, 0.12, 'io') - at(u, 0.59, 0.69, 'io'), x = mix(34, -34, on), grow = 16 * Math.sin(Math.PI * clamp(on)), id = o.id('p');
    const both = (fill) => text(a, -34, 0, s, { fill }) + text(b, 34, 0, s, { fill });
    return box(0, 0, 148, 40, 20, { fill: 'hush' }) + both('mute') + box(x, 0, 72 + grow, 32, 16, { fill: 'ink' }) + clip(id, box(x, 0, 72 + grow, 32, 16)) + g({ clip: id }, both('paper')); }, ['ON', 'OFF']) },

  'width-wave': { title: 'Width Wave', ...its(4, 0.4, [], (u, o) => { const { s, L } = full(o, word(o), 104, 25), n = L.length, k = L.map((_, i) => 0.42 + 2 * ((1 + Math.cos(TAU * (u - (i * 0.75) / n - 0.2))) / 2) ** 2.2), all = L.reduce((a, l, i) => a + l.w * k[i], 0), f = 112 / all; let x = -56;
    return L.map((l, i) => { const w = l.w * k[i] * f, mid = x + w / 2; x += w; return g({ x: mid, sx: k[i] * f }, ch(l.c, 0, 0, s, k[i] - 0.9)); }).join(''); }) },

  'circle-it': { title: 'Circle It', ...its(4, 0.65, [[0.2, 'slide'], [0.45, 'check']], (u, o) => { const { w, s, tw } = full(o), rx = tw / 2 + 12, d = Array.from({ length: 49 }, (_, i) => { const t = (i / 48) * 1.14, q = TAU * (t - 0.27), grow = 0.94 + 0.09 * t, x = rx * grow * Math.cos(q), y = 20 * grow * Math.sin(q); return `${i ? 'L' : 'M'}${n2(x + y * 0.06)} ${n2(y - x * 0.035)}`; }).join('');
    const b = at(u, 0.17, 0.46, 'io'), a = at(u, 0.83, 0.99, 'io'); return text(w, 0, 0, s) + (b - a > 0.004 ? path(d, { stroke: 'accent', w: 2.2, ...drawn(b - a, a) }) : ''); }) },

  repel: { title: 'Repel', ...its(4, 0.62, [[0.27, 'whoosh'], [0.8, 'whoosh']], (u, o) => { const { s, L } = full(o), cx = u < 0.22 ? 72 : u < 0.47 ? mix(72, -66, ease.sin(seg(u, 0.22, 0.47))) : u < 0.74 ? -66 : mix(-66, 72, ease.sin(seg(u, 0.74, 1)));
    const op = u < 0.14 ? 1 - at(u, 0.03, 0.12) : u < 0.5 ? at(u, 0.18, 0.26) : u < 0.66 ? 1 - at(u, 0.5, 0.6) : at(u, 0.72, 0.8);
    return L.map(({ c, x, i }) => { const d = x - cx, f = clamp(1 - Math.abs(d) / 32) * op, side = i % 2 ? 1 : -1; return g({ x: x + Math.sign(d) * f * 9, y: side * f * 22, r: side * f * 42 }, ch(c, 0, 0, s, f * 2.2)); }).join('') + arrow(cx, 5, 0, op); }) },

  'soft-reveal': { title: 'Soft Reveal', ...its(4, 0.1, [[0.26, 'slide'], [0.62, 'slide']], (u, o) => { const { s, L } = full(o), n = L.length;
    return L.map(({ c, x, i }) => { const out = at(u, 0.24 + (i * 0.13) / n, 0.31 + (i * 0.13) / n, 'io'), back = at(u, 0.58 + (i * 0.2) / n, 0.72 + (i * 0.2) / n), op = clamp(1 - out + back); return ch(c, x, 6 * (u > 0.5 ? 1 - back : 0), s, Math.sin(Math.PI * op) * 1.3, { op }); }).join(''); }) },

  reflow: { title: 'Reflow', ...its(4, 0.3, [[0.04, 'slide'], [0.56, 'slide']], (u, o) => { const a = word(o, 0, 'TEXT'), b = word(o, 1, 'FITS'), s = fit(o, `${a} ${b}`, 100, 19), wa = o.m(a, s), wb = o.m(b, s), all = o.m(`${a} ${b}`, s), k = at(u, 0.02, 0.15, 'io') - at(u, 0.54, 0.68, 'io');
    const narrow = Math.max(wa, wb), W = mix(narrow + 18, all + 18, k), H = mix(50, 33, k);
    return box(0, 0, W, H, 5, { fill: 'none', stroke: 'mute', w: 1.2 }) + box(W / 2, 0, 5, 17, 2.5, { fill: 'accent' }) + text(a, mix(-narrow / 2, -all / 2, k), mix(-10.5, 0, k), s, { ax: 0 }) + ch(b, mix(-narrow / 2, all / 2 - wb, k), mix(10.5, 0, k), s, Math.sin(Math.PI * k) * 1.4, { ax: 0 }); }, ['TEXT', 'FITS']) },

  brackets: { title: 'Brackets', ...its(4, 0.6, [[0.33, 'pop-in']], (u, o) => { const { w, s, tw } = full(o, word(o), 100); let op = 0, d = 0; const snug = tw / 2 + 5;
    if (u < 0.06 || u >= 0.9) { const out = u >= 0.9 ? (u - 0.9) / 0.16 : (u + 0.1) / 0.16; op = 1 - out; d = snug + 5 + 11 * out; } else if (u >= 0.28) { op = at(u, 0.28, 0.36); d = mix(snug + 14, snug, at(u, 0.28, 0.4, 'over')) + 5 * at(u, 0.46, 0.66, 'io'); }
    const side = (q) => path(`M${n2(q * (d - 0.5) - q * -0)} -15h${q * 6}v30h${-q * 6}`, { stroke: 'accent', w: 2.6, op, join: 'miter', cap: 'butt' });
    return text(w, 0, 0, s) + (op > 0.01 ? side(1) + side(-1) : ''); }) },

  copied: { title: 'Copied', ...its(4, 0.6, [[0.3, 'click'], [0.42, 'check']], (u, o) => { const a = word(o, 0, 'COPY'), b = word(o, 1, 'COPIED'), s = Math.min(fit(o, a, 66, 17), fit(o, b, 66, 17)), k = at(u, 0.34, 0.45, 'io') - at(u, 0.86, 0.96, 'io');
    let same = 0; while (same < a.length - 1 && a[same] === b[same]) same++;
    const head = a.slice(0, same), ta = a.slice(same), tb = b.slice(same), x = -mix(o.m(a, s), o.m(b, s), k) / 2, xt = x + o.m(head, s), id = o.id('c'), W = Math.max(80, o.m(b, s) + 24, o.m(a, s) + 24), on = clamp(k * 1.6);
    const label = (fill, op) => g({ op }, text(head, x, 0, s, { ax: 0, fill }), g({ clip: id }, text(ta, xt, -k * 20, s, { ax: 0, fill, op: 1 - k }), text(tb, xt, 20 * (1 - k), s, { ax: 0, fill, op: k })));
    const c = hand(u, [[0, 58, 38], [0.1, 52, 34], [0.25, 20, 10], [0.5, 24, 11], [0.62, 40, 30], [1, 58, 38]]);
    return clip(id, box(0, 0, W, s * 1.15)) + g({ s: 1 - 0.07 * press(u, 0.28, 0.1) }, box(0, 0, W, 34, 17, { fill: 'ink' }), box(0, 0, W, 34, 17, { fill: 'accent', op: on }), label('paper', 1), on > 0 ? label('onAccent', on) : '') + arrow(c.x, c.y, press(u, 0.28, 0.1), at(u, 0.12, 0.19) * (1 - at(u, 0.56, 0.65))); }, ['COPY', 'COPIED']) },

  slices: { title: 'Slices', ...its(4, 0.8, [[0.08, 'whoosh']], (u, o) => { const { w, s, tw } = full(o), env = hump(u, 0.04, 0.16, 0.45, 0.57, 'out', 'io'), cuts = [-s, -s * 0.13, s * 0.11, s];
    return g({ kx: -12 * hump(u, 0.02, 0.09, 0.5, 0.58) }, [0, 1, 2].map((k) => { const id = o.id(`b${k}`), x = env * 11 * wave(u, [7, 9, 8][k], [0, 0.4, 0.7][k]); return clip(id, rect(-90, cuts[k], 180, cuts[k + 1] - cuts[k] - (k < 2 ? env * 1.2 : 0), 0)) + g({ clip: id }, g({ x }, ch(w, 0, 0, s, k === 1 ? env * 2 : 0))); }).join('')); }) },

  'case-shift': { title: 'Case Shift', ...its(4, 0.48, [[0.12, 'slide'], [0.62, 'slide']], (u, o) => { const base = word(o), up = base.toUpperCase(), low = base.toLowerCase(), s = fit(o, up, 104, 27), U = chars(o, up, s), D = chars(o, low, s), n = U.length;
    return U.map((l, i) => { const d = (i * 0.24) / n, t = at(u, 0.09 + d, 0.17 + d, 'io') - at(u, 0.62 + d, 0.7 + d, 'io'), flip = Math.abs(Math.cos(Math.PI * t)); return g({ x: mix(D[i]?.x ?? l.x, l.x, t), oy: s * 0.36, sy: Math.max(0.08, flip) }, ch(t > 0.5 ? l.c : D[i]?.c ?? l.c, 0, 0, s, Math.sin(Math.PI * t) * 1.3)); }).join(''); }) },

  resize: { title: 'Resize', ...its(4, 0.7, [[0.13, 'slide'], [0.57, 'slide'], [0.82, 'slide']], (u, o) => { const { w, s, tw } = full(o, word(o), 86, 22), k = 0.82 + 0.18 * at(u, 0.11, 0.21, 'over') + 0.2 * at(u, 0.54, 0.66, 'over') - 0.38 * at(u, 0.8, 0.93, 'io'), W = (tw + 12) * k, H = (s + 14) * k;
    return box(0, 0, W, H, 0, { fill: 'none', stroke: 'accent', w: 1.2 }) + g({ s: k }, text(w, 0, 0, s)) + [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => box((a * W) / 2, (b * H) / 2, 5.4, 5.4, 0.8, { fill: 'paper', stroke: 'accent', w: 1.3 })).join('') + arrow(W / 2 + 0.5, H / 2 + 0.5); }) },

  'typing-dots': { title: 'Typing Dots', ...its(4, 0.9, [[0.13, 'pop-in'], [0.69, 'pop-in']], (u, o) => { const { w, s } = full(o), d = at(u, 0.09, 0.15, 'io') - at(u, 0.66, 0.73, 'io');
    const dots = [-1, 0, 1].map((q, i) => circle(q * 13.5, -9 * Math.max(0, Math.sin(TAU * (u * 4 - i * 0.16))) * hump(u, 0.22, 0.27, 0.58, 0.63), 4.3 * clamp(d), { fill: 'accent', op: d })).join('');
    return (d < 1 ? g({ s: 1 - 0.3 * d }, ch(w, 0, 0, s, Math.sin(Math.PI * clamp(d)) * 1.4, { op: 1 - d })) : '') + (d > 0 ? dots : ''); }) },

  compare: { title: 'Compare', ...its(4, 0.45, [[0.2, 'slide'], [0.55, 'slide'], [0.86, 'slide']], (u, o) => { const { w, s, tw } = full(o, word(o), 96), x = hand(u, [[0, -0.08, 0], [0.16, -0.08, 0], [0.38, 1, 0], [0.5, 1, 0], [0.72, -1, 0], [0.83, -1, 0], [1, -0.08, 0]], 0).x * (tw / 2 + 5), a = o.id('a'), b = o.id('b');
    return clip(a, rect(-90, -40, 90 + x, 80)) + clip(b, rect(x, -40, 90 - x, 80)) + g({ clip: a }, text(w, 0, 0, s)) + g({ clip: b }, text(w, 0, 0, s, { fill: 'none', stroke: 'ink', w: 0.9 })) + line(x, -21, x, 20, { stroke: 'accent', w: 2 }) + circle(x, 21, 4.4, { fill: 'accent' }); }) },

  focus: { title: 'Focus', ...its(4, 0.4, [[0.18, 'slide'], [0.64, 'slide']], (u, o) => { const a = word(o, 0, 'READ'), b = word(o, 1, 'THIS'), s = Math.min(fit(o, a, 90, 23), fit(o, b, 90, 23)), f = at(u, 0.16, 0.26, 'io') - at(u, 0.61, 0.72, 'io'), id = o.id('b');
    const soft = Math.abs(f - 0.5) * 2, one = (w, y, on) => (on >= 0.5 ? text(w, 0, y, s, { op: 0.4 + 0.6 * on }) : text(w, 0, y, s, { op: 0.4 + 0.6 * on, filter: soft > 0.05 ? id : null }));
    const W = mix(o.m(a, s), o.m(b, s), f) / 2 + 7, cy = mix(-13, 13, f), corner = (p, q) => path(`M${n2(p * W)} ${n2(cy + q * 6)}V${n2(cy + q * 13)}H${n2(p * (W - 7))}`, { stroke: 'accent', w: 2.2, cap: 'butt', join: 'miter' });
    return blur(id, 2.1 * soft + 0.01) + one(a, -13, 1 - f) + one(b, 13, f) + corner(-1, -1) + corner(1, -1) + corner(-1, 1) + corner(1, 1); }, ['READ', 'THIS']) },

  'cursor-trail': { title: 'Cursor Trail', ...its(4, 0.62, [[0.48, 'pop-in'], [0.76, 'whoosh']], (u, o) => { const { s, L } = full(o, word(o), 92, 23), n = L.length, way = (t) => ({ x: 52 * Math.sin(TAU * (2 * t + 0.08)), y: 30 * Math.sin(TAU * (3 * t + 0.4)) });
    const k = at(u, 0.44, 0.54, 'io') - at(u, 0.72, 0.82, 'io'), head = way(u);
    return L.map(({ c, x, i }) => { const p = way(u - ((i + 1) * 0.22) / (n * 4) - (i + 1) * 0.006); return text(c, mix(p.x, x, k), mix(p.y, 0, k), mix(s * 0.72, s, k)); }).join('') + arrow(head.x, head.y, 0, 1 - k * 1.4 > 0 ? 1 - k * 1.4 : 0); }) },

  find: { title: 'Find', ...its(4, 0.9, [[0.45, 'key-desktop'], [0.55, 'key-desktop'], [0.63, 'key-desktop'], [0.73, 'key-desktop'], [0.8, 'check']], (u, o) => { const { w, s, tw, L } = full(o), n = L.length, from = Math.min(2, n - 1), len = n - from;
    const q = u < 0.19 ? 4 : u < 0.43 ? 0 : [0.43, 0.53, 0.62, 0.71].reduce((a, t) => a + at(u, t, t + 0.05), 0), c = (q / 4) * len, shown = u < 0.43 ? 1 - at(u, 0.16, 0.21) : at(u, 0.43, 0.46);
    const x0 = (L[from]?.x0 ?? 0) - 1.5, whole = Math.floor(c), end = (L[from + whole]?.x0 ?? tw / 2) + (L[from + whole]?.w ?? 0) * (c - whole) + 1.5, W = u < 0.19 || c > 0 ? Math.max(0, end - x0) : 0, id = o.id('c');
    const ghost = text(w, 0, 0, s, { fill: 'ink', op: 1 - 0.68 * shown * clamp(q / 2) });
    return ghost + (shown > 0.01 && W > 2 ? g({ op: shown }, rect(x0, -s * 0.62, W, s * 1.24, 3, { fill: 'accent' }), clip(id, rect(x0, -s * 0.62, W, s * 1.24, 3)), g({ clip: id }, text(w, 0, 0, s, { fill: 'onAccent' }))) : ''); }) },

  'on-a-path': { title: 'On a Path', ...its(4, 0.57, [], (u, o) => { const { s, L } = full(o, word(o), 84, 19), n = L.length, span = 250, y = (x) => 10 + 9 * Math.cos((TAU * (x + 45)) / 104), id = o.id('c'), wide = Math.min(1.25, 104 / (n * s * 0.7));
    const way = Array.from({ length: 43 }, (_, i) => `${i ? 'L' : 'M'}${-84 + i * 4} ${n2(y(-84 + i * 4))}`).join('');
    return clip(id, box(0, 0, 167, 110)) + g({ clip: id }, path(way, { stroke: 'accent', w: 1, op: 0.8 }), L.map((l) => { const x = frac((l.x * wide + (u - 0.57) * span) / span + 0.5) * span - span / 2, slope = Math.atan2(y(x + 2) - y(x - 2), 4), lift = s * 0.62; return g({ x: x + Math.sin(slope) * lift, y: y(x) - Math.cos(slope) * lift, r: (slope * 180) / Math.PI }, text(l.c, 0, 0, s)); }).join('')); }) },

  edits: { title: 'Edits', ...its(4, 0.75, [[0.17, 'slide'], [0.42, 'key-desktop'], [0.45, 'key-desktop'], [0.49, 'key-desktop'], [0.53, 'key-desktop'], [0.57, 'check']], (u, o) => { const a = word(o, 0, 'GOOD'), b = word(o, 1, 'GREAT'), s = Math.min(fit(o, a, 96, 23), fit(o, b, 96, 23)), v = frac(u + 0.04);
    const show = at(v, 0, 0.08) * (1 - at(v, 0.93, 0.99)), up = at(v, 0.4, 0.49, 'io'), tw = o.m(a, s), k = at(v, 0.2, 0.36, 'io'), n = [...b].length, B = chars(o, b, s);
    return g({ op: show }, g({ y: -14 * up, s: 1 - 0.14 * up }, text(a, 0, 0, s, { op: 1 - 0.55 * up }), k > 0 ? rect(-tw / 2 - 2, -1.4, (tw + 4) * k, 2.8, 1, { fill: 'accent' }) : ''),
      B.map(({ c, x, i }) => { const t = 0.44 + (i * 0.17) / n, p = at(v, t, t + 0.05, 'over'); return p > 0 ? g({ x, y: 10 + 8 * (1 - p) }, ch(c, 0, 0, s, 1 - (v - t - 0.07) / 0.14, { op: clamp(p) })) : ''; }).join('')); }, ['GOOD', 'GREAT']) },

  'hover-fill': { title: 'Hover Fill', ...its(4, 0.4, [[0.12, 'slide'], [0.62, 'slide']], (u, o) => { const { w, s, tw } = full(o, word(o), 86, 18), W = Math.max(110, tw + 30), pill = o.id('p'), dot = o.id('d');
    const leaving = u > 0.5, r = (leaving ? 1 - at(u, 0.58, 0.72, 'io') : at(u, 0.07, 0.21, 'io')) * (W + 16), cx = leaving ? W / 2 - 10 : -W / 2 + 14, cy = leaving ? 13 : 15, c = hand(u, [[0, -42, 24], [0.12, -34, 9], [0.55, 40, 9], [0.64, 62, 30], [0.65, -46, 34], [1, -42, 24]], 0);
    return box(0, 0, W, 36, 18, { fill: 'none', stroke: 'ink', w: 1.8 }) + text(w, 0, 0, s) + clip(pill, box(0, 0, W + 1.8, 37.8, 19)) + clip(dot, circle(cx, cy, r)) + (r > 0.5 ? g({ clip: pill }, circle(cx, cy, r, { fill: 'accent' })) + g({ clip: dot }, text(w, 0, 0, s, { fill: 'onAccent' })) : '') + arrow(c.x, c.y, 0, 1 - at(u, 0.58, 0.64) + at(u, 0.92, 0.98)); }) },

  voice: { title: 'Voice', ...its(4, 0.6, [], (u, o) => { const { s, L } = full(o), env = u < 0.5 ? 1 - at(u, 0.3, 0.42, 'io') : at(u, 0.84, 0.94, 'io');
    return L.map(({ c, x, i }) => { const v = env * (0.62 * wave(u, 11, i * 0.31) + 0.2 * wave(u, 7, i * 0.67)), sy = 1 + v; return g({ x, sy }, ch(c, 0, 0, s, env * (v * 2.4 + 0.25))); }).join(''); }) },

  'open-up': { title: 'Open Up', ...its(4, 0.15, [[0.4, 'slide'], [0.8, 'slide']], (u, o) => { const { w, s, tw } = full(o, word(o), 96), d = (tw / 2 + 8) * (1 - at(u, 0.36, 0.5, 'io') + at(u, 0.76, 0.96, 'io')), h = 31 * (1 - at(u, 0.5, 0.61, 'io') + at(u, 0.65, 0.76, 'io')), id = o.id('c');
    return clip(id, box(0, 0, 2 * d, 44)) + (d > 0.5 ? g({ clip: id }, text(w, 0, 0, s)) : '') + [-1, 1].map((q) => box(q * d, 0, 2.6, h, 1.3, { fill: 'accent' })).join(''); }) },

  lean: { title: 'Lean', ...its(4, 0.55, [[0.25, 'slide'], [0.7, 'slide']], (u, o) => { const { s, L } = full(o), n = L.length;
    return L.map(({ c, x, i }) => { const d = (i * 0.18) / n, t = at(u, 0.22 + d, 0.3 + d, 'io') - at(u, 0.69 + d, 0.79 + d, 'io'); return g({ x, oy: s * 0.36, kx: -15 * t }, ch(c, 0, 0, s, Math.sin(Math.PI * t) * 1.5)); }).join(''); }) },

  skeleton: { title: 'Skeleton', ...its(4, 0.7, [[0.44, 'slide'], [0.57, 'check']], (u, o) => { const { w, s, tw } = full(o), W = tw + 4, k = at(u, 0.43, 0.57, 'io'), x = -W / 2 + W * k, out = at(u, 0.87, 0.99, 'io'), a = o.id('a'), b = o.id('b'), c = o.id('c'), band = -W / 2 - 22 + frac(u * 3) * (W + 44);
    const bar = box(0, 0, W, 20, 4, { fill: 'hush' }) + clip(c, box(0, 0, W, 20, 4)) + g({ clip: c }, [[26, 0.25], [17, 0.25], [8, 0.3]].map(([bw, op]) => box(band, 0, bw, 20, 0, { fill: 'paper', op })).join(''));
    return clip(a, rect(-90, -30, 90 + x, 60)) + clip(b, rect(x, -30, 90 - x, 60)) + (k > 0 ? g({ clip: a }, text(w, 0, 0, s, { op: 1 - out })) : '') + (k < 1 ? g({ clip: b }, bar) : '') + (out > 0 ? g({ op: out }, bar) : '') + (k > 0 && k < 1 ? line(x, -13, x, 13, { stroke: 'accent', w: 2 }) : ''); }) },

  ripple: { title: 'Ripple', ...its(4, 0.5, [[0.05, 'click'], [0.09, 'pop-in']], (u, o) => { const { s, L } = full(o), cx = L[1]?.x ?? 0, r = at(u, 0.05, 0.24), op = 1 - at(u, 0.25, 0.33) + at(u, 0.87, 0.95);
    return (r > 0 && r < 1 ? circle(cx, 5, 4 + 44 * r, { fill: 'none', stroke: 'accent', w: 2.4 * (1 - r) + 0.4, op: 1 - r }) : '') + L.map((l) => { const t = 0.055 + Math.abs(l.x - cx) * 0.0021, h = Math.sin(Math.PI * seg(u, t, t + 0.12)); return g({ x: l.x, y: -15 * h, s: 1 + 0.16 * h }, ch(l.c, 0, 0, s, h * 1.8)); }).join('') + arrow(cx - 2, 5, press(u, 0.03, 0.08), op); }) },

  expand: { title: 'Expand', ...its(4, 0.2, [[0.47, 'slide'], [0.86, 'slide']], (u, o) => { const { s, L } = full(o), k = at(u, 0.44, 0.6, 'io') - at(u, 0.83, 0.98, 'io'), vowel = (l) => /[aeiouăâîéèáàóöüäí]/i.test(l.c), any = L.some(vowel), gone = L.map((l) => (any ? vowel(l) : l.i % 2 === 1));
    const W = L.map((l, i) => l.w * (gone[i] ? 1 - k : 1)); let x = -W.reduce((a, b) => a + b, 0) / 2;
    return L.map((l, i) => { const mid = x + W[i] / 2; x += W[i]; return gone[i] ? (k < 0.98 ? g({ x: mid, s: 1 - 0.6 * k, sx: 1 - k }, text(l.c, 0, 0, s, { fill: 'accent', op: 1 - k })) : '') : text(l.c, mid, 0, s); }).join(''); }) },

  repeat: { title: 'Repeat', ...its(4, 0.1, [[0.31, 'slide'], [0.73, 'pop-in']], (u, o) => { const { w, s } = full(o, word(o), 92, 24), k = 1 - at(u, 0.3, 0.42, 'io') + at(u, 0.68, 0.86, 'over');
    return (k > 0.02 ? [2, 1].map((q) => [-1, 1].map((d) => text(w, 0, d * q * 17.5 * k, s, { fill: 'none', stroke: 'accent', w: 0.9, op: clamp(k * 1.5) * (q === 1 ? 0.95 : 0.45) })).join('')).join('') : '') + box(0, 0, o.m(w, s) + 2, s * 0.76, 0, { fill: 'paper', op: clamp(k * 2) * 0.75 }) + text(w, 0, 0, s); }) },

  'scroll-fill': { title: 'Scroll Fill', ...its(4, 0.1, [[0.3, 'slide'], [0.62, 'slide']], (u, o) => { const a = word(o, 0, 'KEEP'), b = word(o, 1, 'SCROLL'), s = Math.min(fit(o, a, 100, 24), fit(o, b, 100, 24)), p = 1 - at(u, 0.27, 0.43, 'io') + at(u, 0.6, 0.86, 'io'), x = -Math.max(o.m(a, s), o.m(b, s)) / 2 - 7, na = [...a].length, all = na + [...b].length;
    const row = (str, y, from) => [...str].map((c, j) => { const at0 = x + o.m(str.slice(0, j), s), on = clamp(p * all - from - j); return text(c, at0, y, s, { ax: 0, op: 0.2 }) + (on > 0 ? text(c, at0, y, s, { ax: 0, op: on }) : ''); }).join('');
    return row(a, -s * 0.52, 0) + row(b, s * 0.52, na) + box(61, 0, 3.4, 52, 1.7, { fill: 'hush' }) + box(61, mix(-18, 18, p), 3.4, 16, 1.7, { fill: 'accent' }); }, ['KEEP', 'SCROLL']) },
};
export default { name: 'text-effects', title: 'Words that behave', box: [167, 110], items };
