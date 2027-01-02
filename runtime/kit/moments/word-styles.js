// Thirty-six looks for one word, each with a small motion of its own. Every look is made from the brand's own display face: strokes,
// clips, patterns, layers and letter-by-letter turns. The word comes from o.w and is set smaller when it is longer.
import { TAU, at, box, circle, clamp, clip, ease, g, glow, grad, hump, letters, line, mix, n2, paint, path, poly, press, rect, rnd, seg, text, wave } from './core.js';

const word = (o, d = 'LOOK') => String(o.w[0] ?? d);
const frac = (x) => ((x % 1) + 1) % 1;
/** The word, its size, its width and its letters; `gap` opens or closes the letters by that share of the size. */
function set(o, { max = 128, size = 48, gap = 0, d } = {}) {
  const w = word(o, d), n = [...w].length, s = Math.min(size, (size * max) / Math.max(1, o.m(w, size) + gap * size * (n - 1))), tw = o.m(w, s) + gap * s * (n - 1);
  const L = letters(w, s, o).map((l) => ({ ...l, x: l.x + gap * s * (l.i - (n - 1) / 2), x0: l.x0 + gap * s * (l.i - (n - 1) / 2) }));
  return { w, n, s, tw, L, top: -s * 0.37, bot: s * 0.37, q: Math.min(1, s / 42) };
}
/** The word letter by letter, so spacing and looks are the same in every layer. */
const say = (f, s = {}, dx = 0, dy = 0) => f.L.map((l) => text(l.c, l.x + dx, dy, f.s, s)).join('');
/** Anything drawn, kept inside the letters. */
const inside = (o, name, f, ...kids) => { const id = o.id(name); return clip(id, say(f)) + g({ clip: id }, ...kids); };
const within = (o, name, shape, ...kids) => { const id = o.id(name); return clip(id, shape) + g({ clip: id }, ...kids); };
const fat = (role, w, op) => ({ fill: role, stroke: role, w, op });
const edge = (role, w, op, extra, cap) => ({ fill: 'none', stroke: role, w, op, extra, cap });
const dash = (a, b, off = 0) => `stroke-dasharray="${n2(a)} ${n2(b)}" stroke-dashoffset="${n2(off)}"`;
/** Specks thrown about a box by fixed chance, for grain and spray. */
const specks = (key, n, w, h, r, s) => Array.from({ length: n }, (_, i) => circle((rnd(key, i) - 0.5) * w, (rnd(key, i, 'y') - 0.5) * h, r * (0.5 + rnd(key, i, 'r')), s)).join('');
const tile = (id, step, r, role, op = 1) => `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${step}" height="${step}"><circle cx="${step / 2}" cy="${step / 2}" r="${r}" fill="${paint(role)}" opacity="${op}"/></pattern>`;
const its = (rest, hits, draw, words = ['LOOK']) => ({ dur: 3, rest, hits, words, draw });

const items = {
  halftone: { title: 'Halftone', ...its(0.25, [[0.45, 'slide']], (u, o) => { const f = set(o), k = 1 - at(u, 0.03, 0.14, 'io') + at(u, 0.4, 0.54, 'io'), step = Math.max(3.8, f.tw / 30), cols = Math.ceil(f.tw / step) + 2, y0 = -f.s * 0.08, rows = Math.ceil((f.bot - y0) / step) + 1;
    const dots = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => circle(-f.tw / 2 + c * step + (r % 2) * step * 0.5 - step / 2, y0 + r * step + step / 2, step * (0.76 - k * (0.22 + (0.24 * r) / rows)), { fill: 'ink' })).join('')).join('');
    return inside(o, 'w', f, rect(-90, -40, 180, 40 + y0 + 0.5, 0, { fill: 'ink' }), dots); }) },

  sticker: { title: 'Sticker', ...its(0.5, [[0.1, 'slide'], [0.87, 'slide']], (u, o) => { const f = set(o, { max: 120, size: 44 }), k = 1 - at(u, 0.08, 0.36, 'io') + at(u, 0.84, 1, 'io'), c = f.tw / 2 + 12 - 34 * k;
    const ax = c + 9, ay = -30, bx = c - 11, by = 30, len = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / len, dy = (by - ay) / len, a = 2 * dx * dx - 1, b = 2 * dx * dy, d = 2 * dy * dy - 1, e = ax - a * ax - b * ay, h = ay - b * ax - d * ay;
    const left = poly([[-120, -60], [ax + 11, -60], [bx - 11, 60], [-120, 60]]), right = poly([[ax + 11, -60], [140, -60], [140, 60], [bx - 11, 60]]);
    const flap = within(o, 'r', right, say(f, fat('card', 11)), say(f, fat('mute', 11, 0.42)));
    return g({ r: -7 }, within(o, 'l', left, say(f, fat('ink', 11, 0.16), 1.5, 3), say(f, fat('card', 10)), say(f, { fill: 'accent' })), `<g transform="matrix(${[a, b, b, d].map((v) => Math.round(v * 1000) / 1000).join(' ')} ${n2(e)} ${n2(h)})">${flap}</g>`); }) },

  inline: { title: 'Inline', ...its(0.5, [[0.12, 'slide']], (u, o) => { const f = set(o, { max: 126, size: 46, gap: 0.085 }), v = frac(u + 0.07), k = at(v, 0.04, 0.3, 'io') * (1 - at(v, 0.78, 0.96, 'io'));
    return say(f, fat('ink', f.s * 0.2)) + (k > 0.01 ? say(f, edge('paper', 1.7, 1, dash(46 * k, 46 * (1 - k) + 0.01))) : ''); }) },

  liquid: { title: 'Liquid', ...its(0.5, [], (u, o) => { const f = set(o), v = frac(u + 0.17), level = f.bot - f.s * 0.76 * 0.55 * hump(v, 0, 0.42, 0.58, 0.9, 'io', 'io');
    const surf = Array.from({ length: 33 }, (_, i) => { const x = -80 + i * 5; return `${i ? 'L' : 'M'}${x} ${n2(level + 2.2 * Math.sin(TAU * (x / 36 + u * 2)))}`; }).join('');
    return say(f, edge('ink', 3.4)) + say(f, { fill: 'paper' }) + inside(o, 'w', f, path(`${surf}V50H-80Z`, { fill: 'accent' })); }) },

  '8-bit': { title: '8-Bit', ...its(0.25, [[0.52, 'whoosh'], [0.8, 'pop-in']], (u, o) => { const f = set(o, { max: 131, size: 46, gap: 0.04 }), t = Math.max(4.4 * f.q, (f.tw + 10) / 30), cols = Math.ceil((f.tw + 10) / t), rows = Math.ceil((f.s * 0.9) / t), gone = at(u, 0.47, 0.68), back = at(u, 0.72, 0.99);
    const cells = [], bits = []; for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) { const x = -f.tw / 2 - 5 + c * t, y = -f.s * 0.45 + r * t, q = (c / cols) * 0.75 + 0.25 * rnd('px', c, r);
      const out = clamp((gone * 1.3 - q) * 3.3), here = clamp((back * 1.3 - q) * 3.3), lost = out * (1 - here); if (lost < 0.08) cells.push(rect(x, y, t - 0.22 * f.q, t - 0.22 * f.q, 0, {}));
      else if (lost < 0.95 && (c * 3 + r) % 2 === 0) bits.push(rect(x + lost * 20 * (0.4 + rnd('fx', c, r)), y + lost * 14 * (rnd('fy', c, r) - 0.35), t * (1 - 0.65 * lost), t * (1 - 0.65 * lost), 0, { fill: (c + r) % 3 ? 'ink' : 'accent', op: 1 - lost })); }
    const id = o.id('g'); return clip(id, cells) + g({ clip: id }, say(f, { fill: 'accent', stroke: 'accent', w: 2 * f.q, extra: 'stroke-linejoin="miter"' }, 3 * f.q, 3 * f.q), say(f, fat('ink', 1.6 * f.q))) + bits.join(''); }) },

  bubble: { title: 'Bubble', ...its(0.2, [[0.52, 'pop-in']], (u, o) => { const f = set(o, { max: 124, size: 46, gap: 0.09 }), k = 1 - at(u, 0.32, 0.42, 'io') + at(u, 0.52, 0.66, 'over'), w = Math.max(0.5, f.s * 0.24 * k);
    return say(f, fat('accent', w + 2), 0.5, 2) + say(f, fat('ink', w + 2, 0.22), 0.5, 2) + say(f, fat('accent', w)) + say(f, fat('onAccent', w * 0.28, 0.14), -1.1, -1.7)
      + f.L.map((l) => g({ x: l.x - l.w * 0.27, y: -f.s * 0.28, r: -38 }, box(0, 0, f.s * 0.17 * k, f.s * 0.08 * k, f.s * 0.04, { fill: 'onAccent', op: 0.8 }))).join(''); }) },

  keycaps: { title: 'Keycaps', ...its(0.5, [0.93, 0.02, 0.11, 0.25].map((u) => [u, 'click']), (u, o) => { const f = set(o), n = f.n, kw = 30, pitch = 33, hot = Math.min(n - 1, Math.floor(n * 0.55)), at0 = [0.93, 0.02, 0.1, 0.25];
    return g({ s: Math.min(1, 137 / (n * pitch)) }, [...f.w].map((c, i) => { const x = (i - (n - 1) / 2) * pitch, t = at0[i] ?? 0.25 + (i - 3) * 0.09, d = press(frac(u - t + 0.04), 0, 0.14) * 3.4, on = i === hot;
      return box(x, 2.5, kw, 36, 6, { fill: on ? 'accent' : 'card', stroke: 'ink', w: 1.4 }) + box(x, 2.5, kw - 1.4, 34.6, 5, { fill: on ? 'ink' : 'mute', op: 0.42 }) + box(x, -3.5 + d, kw - 4, 28, 5, { fill: on ? 'accent' : 'card' }) + text(c, x, -3.5 + d, 17, { fill: on ? 'onAccent' : 'cardInk' }); }).join('')); }) },

  contour: { title: 'Contour', ...its(0.5, [[0.06, 'pop-in'], [0.72, 'slide']], (u, o) => { const f = set(o, { max: 120, size: 43 }), k = at(u, 0.02, 0.34) - at(u, 0.66, 0.85, 'io');
    return [4, 3, 2, 1].map((i) => { const r = (1.5 + i * 3.1) * k; return r > 0.8 ? say(f, edge('accent', 2 * r, 1.15 - i * 0.2)) + say(f, edge('paper', Math.max(0, 2 * r - 2.6))) : ''; }).join('') + say(f, { fill: 'ink' }); }) },

  script: { title: 'Script', ...its(0.35, [[0.03, 'slide']], (u, o) => { const f = set(o, { max: 110, size: 50, gap: -0.015, d: 'Look' }), v = frac(u + 0.17), a = at(v, 0.01, 0.22, 'io') - at(v, 0.67, 0.75, 'io'), W = f.tw + 34, y = f.s * 0.43;
    const swash = `M${n2(-f.tw / 2 - 12)} ${n2(y - 2)}C${n2(-f.tw / 2 - 2)} ${n2(y + 9)} ${n2(-f.tw / 6)} ${n2(y - 1)} ${n2(f.tw / 6)} ${n2(y)}S${n2(f.tw / 2)} ${n2(y + 3)} ${n2(f.tw / 2 + 9)} ${n2(y - 6)}`;
    return a > 0.005 ? within(o, 'w', rect(-W / 2, -45, W * a, 90), g({ kx: -17 }, say(f, { fill: 'accent', stroke: 'accent', w: 1, weight: 500 }, 0, -1), f.L.slice(0, -1).map((l) => path(`M${n2(l.x + l.w * 0.2)} ${n2(f.bot - 4)}q${n2(l.w * 0.22)} 4 ${n2(l.w * 0.42)} ${n2(-f.s * 0.2)}`, { stroke: 'accent', w: 2.6 })).join('')), path(swash, { stroke: 'accent', w: 3.2 })) : ''; }, ['Look']) },

  patch: { title: 'Patch', ...its(0.25, [[0.5, 'slide'], [0.76, 'key-desktop'], [0.82, 'key-desktop'], [0.88, 'key-desktop']], (u, o) => { const f = set(o, { max: 120, size: 42, gap: 0.02 }), r = u < 0.6 ? 1 - at(u, 0.47, 0.56, 'io') : at(u, 0.74, 0.98), W = f.tw + 24, id = o.id('w');
    const stitches = Array.from({ length: 48 }, (_, i) => line(-90 + i * 4, 24, -66 + i * 4, -24, { stroke: 'ink', w: 0.7, op: 0.55 })).join('');
    return box(0, 2, W, 49, 9, { fill: 'ink', op: 0.18 }) + box(0, 0, W, 49, 9, { fill: 'ink' }) + box(0, 0, W - 7, 42, 6, { fill: 'none', stroke: 'paper', w: 1.2, dash: '4 3' })
      + (r > 0.01 ? within(o, 'r', rect(-f.tw / 2 - 2, -30, (f.tw + 4) * r, 60), say(f, fat('accent', 1.4)), inside(o, 'w', f, stitches)) : ''); }) },

  'long-shadow': { title: 'Long Shadow', ...its(0.2, [[0.38, 'slide'], [0.6, 'slide']], (u, o) => { const f = set(o, { max: 120, size: 44 }), k = 1 - at(u, 0.3, 0.46, 'io') + at(u, 0.54, 0.76, 'io'), far = 24 * k;
    return g({ x: -far * 0.3, y: -far * 0.3 }, Array.from({ length: 18 }, (_, i) => { const q = (18 - i) / 18; return far > 0.5 ? say(f, { fill: 'accent', op: q > 0.5 ? 0.16 + (1 - q) * 0.9 : 1 }, far * q, far * q) : ''; }).join(''), say(f, { fill: 'accent' }, 1, 1), say(f, { fill: 'ink' })); }) },

  stencil: { title: 'Stencil', ...its(0.35, [[0.56, 'whoosh']], (u, o) => { const f = set(o, { max: 134, size: 47, gap: 0.03 }), k = 1 - at(u, 0.14, 0.3) + at(u, 0.5, 0.68);
    return say(f, { fill: 'ink' }) + f.L.map((l) => box(l.x, 0, Math.max(2, f.s * 0.065), f.s * 0.94, 0, { fill: 'paper' })).join('')
      + inside(o, 'w', f, specks('hole', 90, f.tw, f.s * 0.8, 0.9 * k, { fill: 'paper' })) + g({ op: clamp(k) }, specks('spray', 110, f.tw + 8, 8, 0.7, { fill: 'ink' }).replace(/^/, `<g transform="translate(0 ${n2(f.bot - 1)})">`) + '</g>', `<g transform="translate(0 ${n2(f.top + 1)})">${specks('mist', 60, f.tw + 6, 7, 0.6, { fill: 'ink' })}</g>`); }) },

  'low-poly': { title: 'Low Poly', ...its(0.4, [[0.08, 'pop-in']], (u, o) => { const f = set(o), k = at(u, 0.04, 0.26, 'io') - at(u, 0.68, 0.78, 'io'), cols = Math.max(6, Math.round(f.tw / 13)), cw = (f.tw + 8) / cols, rows = 3, rh = (f.s * 0.8) / rows;
    const pt = (c, r) => [-f.tw / 2 - 4 + c * cw + (c % cols ? (rnd('px', c, r) - 0.5) * cw * 0.8 : 0), -f.s * 0.4 + r * rh + (r % rows ? (rnd('py', c, r) - 0.5) * rh * 0.8 : 0)];
    const tri = []; for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) [[pt(c, r), pt(c + 1, r), pt(c, r + 1)], [pt(c + 1, r), pt(c + 1, r + 1), pt(c, r + 1)]].forEach((p, j) => { const q = rnd('shade', c, r, j), glint = 0.16 * wave(u, 1, q); tri.push(poly(p, { fill: 'accent' }) + poly(p, q > 0.5 ? { fill: 'ink', op: (q - 0.5) * 1.8 + glint * 0.5 } : { fill: 'paper', op: q * 0.55 + glint * 0.4 })); });
    return say(f, { fill: 'ink' }) + (k > 0.01 ? g({ op: k }, inside(o, 'w', f, tri)) : ''); }) },

  chalk: { title: 'Chalk', ...its(0.35, [[0.02, 'slide'], [0.6, 'whoosh'], [0.86, 'slide']], (u, o) => { const f = set(o, { max: 120, size: 43, gap: 0.08 }), v = frac(u + 0.18), W = Math.max(134, f.tw + 24);
    const chalk = f.L.map((l, i) => { const t = (i * 0.1) / f.n, k = at(v, 0.01 + t, 0.2 + t, 'io') - at(v, 0.75 + t, 0.86 + t, 'io'); return k > 0.01 ? text(l.c, l.x, 0, f.s, { weight: 500, ...edge('paper', 2.6, 1, dash(150 * k, 200)) }) + (k > 0.6 ? text(l.c, l.x, 0, f.s, { weight: 500, fill: 'paper', op: (k - 0.6) * 2.2 }) : '') : ''; }).join('');
    return box(0, 0, W, 62, 7, { fill: 'ink' }) + chalk + specks('chalk', 220, f.tw + 6, f.s * 0.85, 0.55, { fill: 'ink', op: 0.75 }); }) },

  drip: { title: 'Drip', ...its(0.25, [[0.47, 'slide'], [0.84, 'slide']], (u, o) => { const f = set(o, { max: 133, size: 46, gap: 0.03 }), k = 1 - at(u, 0.44, 0.6, 'io') + at(u, 0.78, 1, 'io');
    const drop = (x, len, w) => (len * k < 0.5 ? '' : line(x, f.bot - 5, x, f.bot - 2 + len * k, { stroke: 'accent', w }) + circle(x, f.bot - 2 + len * k, w * 0.74, { fill: 'accent' }));
    return f.L.map((l, i) => drop(l.x + l.w * (i % 2 ? 0.02 : -0.3), 11 + 12 * rnd('drip', i), 4.6) + (i % 2 ? '' : drop(l.x + l.w * 0.16, 4 + 6 * rnd('drop', i), 3.6))).join('') + say(f, { fill: 'accent' }, 0, -3); }) },

  chrome: { title: 'Chrome', ...its(0.5, [], (u, o) => { const f = set(o, { max: 128, size: 46, gap: 0.03 }), id = o.id('m'), m = 0.56 + 0.07 * wave(u), x = mix(-f.tw, f.tw, frac(u + 0.3));
    return grad(id, [[0, 'mute', 0.5], [m - 0.26, 'paper'], [m - 0.03, 'mute'], [m, 'ink'], [m + 0.1, 'accent'], [m + 0.22, 'paper'], [1, 'mute']]) + say(f, edge('ink', 4)) + say(f, { fill: 'paper' }) + say(f, { fill: `url(#${id})` })
      + inside(o, 'w', f, g({ x, kx: -28 }, box(0, 0, 13, 60, 0, { fill: 'paper', op: 0.75 }), box(13, 0, 4, 60, 0, { fill: 'paper', op: 0.6 }))); }) },

  ransom: { title: 'Ransom', ...its(0.75, [[0.16, 'slide'], [0.46, 'pop-in'], [0.62, 'pop-in']], (u, o) => { const f = set(o, { max: 112, size: 33, gap: 0.22 }), looks = [['ink', 'paper', -7, 0], ['accent', 'onAccent', 4, 0], ['card', 'cardInk', -3, -12], ['mute', 'accent', 8, 10]];
    return f.L.map((l, i) => { const [bg, fg, turn, lean] = looks[i % 4], t = (i * 0.27) / f.n, out = at(u, 0.13 + t, 0.21 + t, 'in'), back = at(u, 0.42 + t * 0.9, 0.5 + t * 0.9, 'over'), here = clamp(1 - out + back), w = Math.max(l.w + 7, f.s * 0.62), h = f.s * (i % 2 ? 1.08 : 1.2);
      return here > 0.01 ? g({ x: l.x - 14 * out * (1 - clamp(back)), y: (i % 2 ? 2 : -1) + 7 * (u > 0.4 ? 1 - back : 0), r: turn, op: here }, box(1.2, 2, w, h, 1, { fill: 'ink', op: 0.18 }), box(0, 0, w, h, 1, { fill: bg }), g({ kx: lean }, text(l.c, 0, 0, f.s * [1, 0.94, 0.82, 1.04][i % 4], { fill: fg, weight: i % 4 === 2 ? 500 : undefined }))) : ''; }).join(''); }) },

  vector: { title: 'Vector', ...its(0.75, [[0.34, 'click'], [0.44, 'click']], (u, o) => { const f = set(o, { max: 133, size: 46, gap: 0.025 }), shown = (q) => clamp(1 - at(u, 0.05, 0.09) + at(u, 0.31 + q * 0.14, 0.36 + q * 0.14, 'over'));
    const pts = f.L.flatMap((l) => [[-0.4, -1], [0.4, -1], [0.44, 0], [0.4, 1], [-0.4, 1], [-0.44, 0], [0, l.i % 2 ? -1 : 1]].map(([a, b]) => [l.x + a * l.w, b * f.bot * 0.92, l.i / f.n]));
    const l = f.L[Math.min(1, f.n - 1)], sway = 2.4 * wave(u, 1), hx = l.x - 11, hy = f.top - 2 + sway, ix = l.x + 11, iy = f.top - 2 - sway, h = shown(0.4);
    return say(f, edge('ink', 2.6)) + say(f, { fill: 'paper' }) + say(f, { fill: 'hush' }) + pts.map(([x, y, q]) => { const k = shown(q); return k > 0.02 ? box(x, y, 4.8 * k, 4.8 * k, 0.6, { fill: 'paper', stroke: 'accent', w: 1.1 }) : ''; }).join('')
      + g({ op: h }, line(hx, hy, ix, iy, { stroke: 'accent', w: 1 }), circle(hx, hy, 2.4, { fill: 'accent' }), circle(ix, iy, 2.4, { fill: 'accent' }), box(l.x, f.top - 2, 5.4, 5.4, 0, { fill: 'accent' })); }) },

  stamp: { title: 'Stamp', ...its(0.25, [[0.75, 'pop-in']], (u, o) => { const f = set(o, { max: 116, size: 41 }), op = 1 - at(u, 0.55, 0.68) + at(u, 0.72, 0.78), s = u > 0.68 ? 1 + 0.2 * (1 - at(u, 0.72, 0.8, 'in')) : 1, W = f.tw + 24;
    return g({ r: -8, s, op }, box(0, 0, W, 52, 5, { fill: 'none', stroke: 'accent', w: 3.4 }), box(0, 0, W - 9, 43, 3, { fill: 'none', stroke: 'accent', w: 1.2 }), say(f, { fill: 'accent' }), specks('ink', 260, W + 4, 56, 0.85, { fill: 'paper' })); }) },

  stripes: { title: 'Stripes', ...its(0.62, [[0.45, 'slide']], (u, o) => { const f = set(o), k = 1 - at(u, 0.38, 0.56, 'io') + at(u, 0.7, 0.94, 'io'), y0 = -f.s * 0.12, step = f.s * 0.105;
    const bands = [rect(-90, -45, 180, 45 + y0, 0, {})]; for (let i = 0; i < 6; i++) bands.push(rect(-90, y0 + i * step, 180, step * (1.04 - k * (0.22 + i * 0.09)), 0, {}));
    return within(o, 'b', bands.join(''), say(f, { fill: 'ink' })); }) },

  bulge: { title: 'Bulge', ...its(0.1, [[0.3, 'slide'], [0.66, 'pop-in']], (u, o) => { const f = set(o, { max: 120, size: 41 }), b = 1 - at(u, 0.24, 0.4, 'io') + at(u, 0.56, 0.72, 'io'), R = 44, id = o.id('s'), in_ = mix(1, Math.min(1, 100 / f.tw), b), c = o.id('c');
    const lens = f.L.map((l) => { const x = l.x * in_, near = clamp(1 - Math.abs(x) / (R * 1.25)); return g({ x, sx: mix(1, in_ * (0.68 + 0.46 * near), b), sy: mix(1, 0.95 + 0.65 * near, b) }, text(l.c, 0, 0, f.s, { fill: 'ink' })); }).join('');
    return (b > 0.01 ? g({ op: b }, circle(3, 4, R, { fill: 'ink', op: 0.14 }), circle(0, 0, R, { fill: 'accent' }), glow(id, [[0, 'paper', 0.4], [0.5, 'paper', 0], [0.78, 'ink', 0], [1, 'ink', 0.36]]), circle(0, 0, R, { fill: `url(#${id})` })) : '') + clip(c, circle(0, 0, mix(110, R, b))) + g({ clip: c }, lens); }) },

  fuzzy: { title: 'Fuzzy', ...its(0.75, [[0.14, 'slide'], [0.52, 'pop-in']], (u, o) => { const f = set(o, { max: 131, size: 46, gap: 0.035 }), k = 1 - at(u, 0.13, 0.21, 'io') + at(u, 0.46, 0.6, 'over'), off = 0.7 * wave(u, 6);
    const fur = k > 0.03 ? say(f, edge('accent', 11 * k * f.q, 0.95, dash(0.75 * f.q, 2.2 * f.q, off), 'butt')) + say(f, edge('accent', 7 * k * f.q, 1, dash(0.7 * f.q, 1.4 * f.q, -off + 0.9), 'butt')) : '';
    return fur + say(f, fat('accent', 1.6 * f.q)) + inside(o, 'w', f, specks('tuft', 200, f.tw, f.s * 0.8, 0.9, { fill: 'ink', op: mix(0.62, 0.2, clamp(k)) }), specks('lit', 120, f.tw, f.s * 0.8, 0.8, { fill: 'paper', op: 0.35 * clamp(k) })); }) },

  led: { title: 'LED', ...its(0.75, [[0.2, 'click'], [0.27, 'click'], [0.34, 'click']], (u, o) => { const f = set(o, { max: 124, size: 45, gap: 0.08 }), v = frac(u + 0.08), k = 1 - at(v, 0, 0.17, 'io') + at(v, 0.26, 0.54), W = Math.max(138, f.tw + 18), step = 4.2, a = o.id('a'), b = o.id('b');
    return tile(a, step, 1.15, 'paper', 0.2) + tile(b, step, 1.9, 'accent') + box(0, 0, W, 58, 7, { fill: 'ink' }) + box(0, 0, W - 8, 50.4, 2, { fill: `url(#${a})` })
      + (k > 0.01 ? within(o, 'r', rect(-f.tw / 2 - 3, -30, (f.tw + 6) * clamp(k), 60), say(f, { fill: `url(#${b})`, stroke: `url(#${b})`, w: 1, weight: 500 })) : ''); }) },

  scribble: { title: 'Scribble', ...its(0.6, [[0.1, 'slide'], [0.87, 'whoosh']], (u, o) => { const f = set(o, { max: 131, size: 46, gap: 0.03 }), k = at(u, 0.05, 0.46, 'io') - at(u, 0.86, 0.99, 'io'), n = Math.ceil((f.tw + 20) / 6.5);
    const zig = Array.from({ length: n }, (_, i) => { const x = -f.tw / 2 - 12 + i * 6.5; return `${i ? 'L' : 'M'}${n2(x)} ${n2(f.bot + 3 + rnd('a', i) * 3)}L${n2(x + 13 + rnd('b', i) * 4)} ${n2(f.top - 3 - rnd('c', i) * 3)}`; }).join('');
    return say(f, edge('ink', 4)) + say(f, { fill: 'paper' }) + (k > 0.005 ? inside(o, 'w', f, path(zig, { stroke: 'ink', w: 2.1, dash: `${n2(k * 1000) / 1000} 2`, extra: 'pathLength="1"' })) : ''); }) },

  blackletter: { title: 'Blackletter', ...its(0.2, [[0.41, 'whoosh'], [0.7, 'slide']], (u, o) => { const f = set(o, { max: 118, size: 50, gap: 0.015, d: 'Look' }), k = 1 - at(u, 0.36, 0.47, 'io') + at(u, 0.66, 0.9, 'io'), sharp = { fill: 'ink', weight: 500 };
    // Every letter is squeezed, drawn twice along the slant of a broad pen, then faceted: flat cuts for curves, diamonds for feet.
    const gem = (x, y, r, fill = 'ink') => poly([[x, y - r], [x + r * 0.75, y], [x, y + r], [x - r * 0.75, y]], { fill });
    const one = (l, i) => { const tall = /\p{Lu}|[bdfhklt]/u.test(l.c), y0 = tall ? f.top - 2 : -f.s * 0.2, y1 = f.bot + 2, hw = l.w * 0.4 + 2, c = Math.min(hw * 0.6, f.s * 0.17);
      const facet = poly([[l.x - hw + c, y0], [l.x + hw - c, y0], [l.x + hw, y0 + c], [l.x + hw, y1 - c], [l.x + hw - c, y1], [l.x - hw + c, y1], [l.x - hw, y1 - c], [l.x - hw, y0 + c]]);
      return within(o, `f${i}`, facet, [0, 1.2, 2.4].map((d) => g({ x: l.x, sx: 0.86 }, text(l.c, (d - 1.2) * f.q, (1.2 - d) * f.q, f.s, sharp))).join(''))
        + line(l.x - l.w * 0.2, -f.s * 0.14, l.x - l.w * 0.2, f.s * 0.2, { stroke: 'paper', w: 1.1 * f.q, cap: 'butt' }) + gem(l.x - l.w * 0.26, y0 + 2, 5.2 * f.q) + (/[oceaàâăGOCQ0]/.test(l.c) ? gem(l.x, y1 - 2.5, 3.6 * f.q) : gem(l.x + l.w * 0.26, y1 - 2, 5.2 * f.q)) + gem(l.x - l.w * 0.2, -f.s * 0.14, 2.1 * f.q, 'paper'); };
    return k > 0.005 ? within(o, 'r', rect(-f.tw / 2 - 12, -40, (f.tw + 24) * clamp(k), 80), f.L.map(one).join('')) : ''; }, ['Look']) },

  marquee: { title: 'Marquee', ...its(0.1, [[0.32, 'slide'], [0.6, 'check']], (u, o) => { const f = set(o, { max: 126, size: 46, gap: 0.08 }), step = Math.max(5.4 * f.q, f.tw / 22), cols = Math.ceil(f.tw / step) + 2, rows = Math.ceil((f.s * 0.8) / step);
    const bulbs = Array.from({ length: cols }, (_, c) => { const q = c / cols, lit = clamp(1 - at(u, 0.26 + q * 0.16, 0.32 + q * 0.16) + at(u, 0.56 + q * 0.18, 0.62 + q * 0.18)); return Array.from({ length: rows }, (_, r) => { const x = -f.tw / 2 + c * step, y = (r - (rows - 1) / 2) * step; return circle(x, y, step * 0.33, { fill: 'ink', op: 0.45 }) + (lit > 0.02 ? circle(x, y, step * (0.3 + 0.07 * wave(u, 4, (c + r) / 3)), { fill: 'onAccent', op: lit }) : ''); }).join(''); }).join('');
    return say(f, fat('accent', 8 * f.q), 1.5, 2.5) + say(f, fat('ink', 8 * f.q, 0.3), 1.5, 2.5) + say(f, fat('accent', 6 * f.q)) + say(f, edge('ink', 1, 0.28)) + inside(o, 'w', f, bulbs); }) },

  'reeded-glass': { title: 'Reeded Glass', ...its(0.3, [[0.14, 'slide'], [0.46, 'slide']], (u, o) => { const f = set(o, { max: 126, size: 45 }), k = 1 - at(u, 0.09, 0.22, 'io') + at(u, 0.42, 0.57, 'io'), W = f.tw + 14, rib = W / 20, half = Math.ceil(f.n / 2);
    const two = f.L.map((l) => text(l.c, l.x, 0, f.s, { fill: l.i < half ? 'ink' : 'accent' })).join('');
    if (k < 0.02) return two;
    return Array.from({ length: 20 }, (_, i) => { const x = -W / 2 + i * rib; return within(o, `r${i}`, rect(x, -32, rib + 0.15, 64), g({ x: k * (1.7 * Math.sin(TAU * (u * 2 + i / 9)) + (i % 2 ? 1 : -1)) }, two)) + rect(x, -31, rib * 0.4, 62, 0, { fill: 'paper', op: 0.28 * k }) + line(x, -31, x, 31, { stroke: 'line', w: 0.7, op: k }); }).join(''); }) },

  isometric: { title: 'Isometric', ...its(0.65, [[0.24, 'slide'], [0.45, 'pop-in'], [0.9, 'slide']], (u, o) => { const f = set(o, { max: 126, size: 45 }), k = at(u, 0.22, 0.46, 'io') - at(u, 0.88, 1, 'io');
    return g({ r: -27 * k, kx: -18 * k, y: -8 * k, sx: 1 - 0.06 * k }, [7, 6, 5, 4, 3, 2, 1].map((i) => (k * i * 3 > 0.6 ? say(f, edge('accent', 2), i * 1.1 * k, i * 3 * k) + say(f, { fill: 'paper' }, i * 1.1 * k, i * 3 * k) : '')).join(''), say(f, { fill: 'ink' })); }) },

  emboss: { title: 'Emboss', ...its(0.5, [[0.17, 'pop-in']], (u, o) => { const f = set(o), k = at(u, 0.08, 0.3, 'io') - at(u, 0.8, 0.96, 'io');
    return g({}, [3.4, 2.4, 1.3].map((d) => say(f, { fill: 'ink', op: 0.16 * k }, d, d * 1.1)).join(''), say(f, { fill: 'card', op: k }, -1.6, -1.8), say(f, { fill: 'paper', op: k }), say(f, { fill: 'hush', op: k }), k < 0.99 ? say(f, { fill: 'ink', op: 1 - k }) : ''); }) },

  bauhaus: { title: 'Bauhaus', ...its(0.4, [[0.06, 'slide'], [0.74, 'slide']], (u, o) => { const f = set(o, { max: 126, size: 48, gap: 0.03 }), k = 1 - at(u, 0.02, 0.24, 'io') + at(u, 0.66, 0.86, 'io'), roles = ['ink', 'accent', 'ink', 'mute', 'accent', 'ink'];
    return f.L.map((l, i) => { const turn = 180 * (at(u, 0.05 + i * 0.03, 0.34 + i * 0.03, 'io') + at(u, 0.64 + i * 0.03, 0.93 + i * 0.03, 'io')) + [0, 90, -45, 180][i % 4], x = l.x + (i - (f.n - 1) / 2) * 5 * k, id = o.id(`l${i}`);
      return clip(id, text(l.c, x, 0, f.s)) + g({ clip: id }, box(x, 0, l.w + 4, f.s, 0, { fill: roles[(i * 2) % 6] }), g({ x, r: turn }, rect(-f.s, 0, f.s * 2, f.s, 0, { fill: roles[(i * 2 + 1) % 6] }))) + (i === 0 ? box(x - l.w * 0.1, f.bot - 3 + 8 * k, 7.5, 7.5, 0, { fill: 'accent' }) : ''); }).join(''); }) },

  misprint: { title: 'Misprint', ...its(0.35, [[0.2, 'click'], [0.52, 'slide']], (u, o) => { const f = set(o, { max: 128, size: 46, gap: 0.02 }), d = 5.4 * (1 - at(u, 0.19, 0.3, 'io') + at(u, 0.48, 0.64, 'io')), id = o.id('h');
    return tile(id, 3.4, 0.85, 'paper', 0.75) + say(f, { fill: 'accent' }, -d * 0.8, d * 0.45) + say(f, { fill: `url(#${id})` }, -d * 0.8, d * 0.45) + say(f, edge('ink', 1.9), d * 0.2, -d * 0.15); }) },

  varsity: { title: 'Varsity', ...its(0.75, [[0.1, 'slide'], [0.45, 'pop-in']], (u, o) => { const f = set(o, { max: 122, size: 44, gap: 0.05 }), k = 1 - at(u, 0.04, 0.17, 'io') + at(u, 0.36, 0.54, 'over'), half = f.tw / 2 || 1;
    const layer = (s) => f.L.map((l) => { const q = l.x / half; return g({ x: l.x * (1 + 0.04 * k), y: k * (q * q * 13 - 6), r: k * q * 19 }, text(l.c, 0, 0, f.s * (1 + 0.06 * k), s)); }).join('');
    return (k > 0.05 ? layer(edge('accent', 10 * k)) + layer(edge('paper', 6.4 * k)) : '') + layer({ fill: 'ink', stroke: 'ink', w: 2.4, extra: 'stroke-linejoin="miter"' }); }) },

  gradient: { title: 'Gradient', ...its(0.4, [], (u, o) => { const f = set(o), a = o.id('a'), b = o.id('b'), m = 0.4 + 0.2 * wave(u, 1, -0.2);
    return grad(a, [[0, 'ink', 1], [m * 0.4, 'ink', 0.9], [m + 0.18, 'ink', 0]], [0, 0, 1, 0.25]) + grad(b, [[m, 'paper', 0], [1, 'paper', 0.56]], [0, 0, 1, 0.25])
      + within(o, 'w', say(f), box(0, 0, f.tw + 4, f.s, 0, { fill: 'accent' }), box(0, 0, f.tw + 4, f.s, 0, { fill: `url(#${a})` }), box(0, 0, f.tw + 4, f.s, 0, { fill: `url(#${b})` })); }) },

  label: { title: 'Label', ...its(0.5, [[0.03, 'slide'], [0.82, 'whoosh']], (u, o) => { const f = set(o, { max: 90, size: 26, gap: 0.27 }), k = at(u, 0.02, 0.36, 'io') - at(u, 0.78, 0.9, 'io'), W = f.tw + 26, x0 = -W / 2, shown = Math.max(5, W * k), h = 17;
    const teeth = (x, d) => [0, 1, 2, 3, 4, 5, 6].map((i) => [x + (i % 2 ? d : 0), -h + (i * h) / 3]);
    const tape = poly([...teeth(x0, 3), ...teeth(x0 + shown, -3).reverse()], { fill: 'accent' });
    return g({ r: -4 }, box(x0 + shown / 2 + 1, 2.4, shown, h * 2, 0, { fill: 'ink', op: 0.22 }), tape, within(o, 'w', rect(x0, -h, shown, h * 2), say(f, { fill: 'ink', op: 0.25 }, 1, 1.2), say(f, { fill: 'onAccent' }), line(x0, -h + 2.5, x0 + W, -h + 2.5, { stroke: 'onAccent', w: 1, op: 0.35 }))); }) },

  cutout: { title: 'Cutout', ...its(0.25, [[0.64, 'slide']], (u, o) => { const f = set(o), k = 1 - at(u, 0.58, 0.72, 'io') + at(u, 0.88, 1, 'io');
    return say(f, { fill: 'accent' }) + (k > 0.01 ? inside(o, 'w', f, [[9, 0.14], [6, 0.2], [3.5, 0.3], [1.6, 0.35]].map(([w, op]) => say(f, edge('ink', w * k, op * 1.25 * k), 2.6 * k, 3.4 * k)).join('')) : ''); }) },

  overprint: { title: 'Overprint', ...its(0.25, [[0.55, 'slide'], [0.86, 'pop-in']], (u, o) => { const k = hump(u, 0.5, 0.63, 0.78, 0.94, 'io', 'over'), f = set(o, { max: 126, size: 48, gap: -0.085 }), s = f.s * (1 - 0.16 * k);
    const L = f.L.map((l) => ({ ...l, x: l.x * (1 + 0.03 * k), y: (l.i % 2 ? 1 : -1) * 1.2 * (1 - k) })), one = (l, x) => text(l.c, l.x, l.y, s, x);
    return L.map((l) => one(l, { fill: l.i % 2 ? 'mute' : 'accent' })).join('') + L.slice(1).map((l, i) => { const id = o.id(`o${i}`); return clip(id, one(L[i])) + g({ clip: id }, one(l, { fill: 'accent' }), one(l, { fill: 'ink', op: 0.4 })); }).join(''); }) },
};
export default { name: 'word-styles', title: 'One word, many looks', box: [167, 110], items };
