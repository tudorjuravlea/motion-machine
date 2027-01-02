// Thirty-six ways one number turns into the next. Every cell holds two short words: the first stands, something happens to it,
// the second stands for at least a third of the loop, and a quick flip brings the first back. Only the letters after the shared
// start change (2026 to 2027 changes the last digit); what is new wears the accent.
import { TAU, at, box, circle, clamp, clip, drawn, ease, g, hump, letters, line, mix, n2, path, poly, rect, rnd, seg, text } from './core.js';

const DUR = 4, REST = 0.8, BACK = 0.92, CAP = 0.36, BIG = 54, WIDE = 134;
/** Where the two words stand. The shared start never moves; `c` is the middle of the part that changes. */
function lay(o, y = 0, wide = WIDE) {
  const w = [String(o.w[0] ?? ''), String(o.w[1] ?? '')], size = Math.min(BIG, (BIG * wide) / Math.max(1, ...w.map((s) => o.m(s, BIG))));
  let p = 0; while (p < Math.min(w[0].length, w[1].length) - 1 && w[0][p] === w[1][p]) p++;
  const full = w.map((s) => o.m(s, size)), head = o.m(w[0].slice(0, p), size), mean = (full[0] + full[1]) / 2;
  const left = full.map((f) => (p ? -mean / 2 : -f / 2)), tx = left.map((x) => x + head), tw = full.map((f) => f - head);
  const all = [0, 1].map((k) => letters(w[k], size, o, left[k] + full[k] / 2));
  const L = { w, p, size, y, full, left, tx, tw, all, h: size * CAP, c: (tx[0] + tw[0] / 2 + tx[1] + tw[1] / 2) / 2, cw: Math.max(...tw), W: Math.max(...full) };
  L.head = (s = {}, dy = 0) => (p ? text(w[0].slice(0, p), left[0], y + dy, size, { ax: 0, ...s }) : '');
  L.tail = (k, s = {}, dy = 0) => text(w[k].slice(p), tx[k], y + dy, size, { ax: 0, fill: k ? 'accent' : 'ink', ...s });
  L.word = (k, s = {}, t = {}) => L.head(s) + L.tail(k, { ...s, ...t });
  L.ch = (k, i, s = {}, dy = 0) => (all[k][i] ? text(all[k][i].c, all[k][i].x, y + dy, size, { fill: k && i >= p ? 'accent' : 'ink', ...s }) : '');
  L.n = Math.max(w[0].length, w[1].length);
  return L;
}
/** The quiet way home: the second squashes flat and the first opens in its place. */
const home = (u) => { if (u < BACK) return null; const k = seg(u, BACK, 0.985); return k < 0.5 ? { k: 1, sy: Math.max(0.02, 1 - 2 * k) } : { k: 0, sy: Math.min(1, 2 * k - 1 + 0.02) }; };
const flip = (L, r, s) => g({ oy: L.y, sy: r.sy }, L.tail(r.k, s));
/** Draws the way home for the moments whose ground stays put. */
const back = (u, L, deco = '', s) => { const r = home(u); return r && deco + L.head() + flip(L, r, s); };
const grown = (L, k, s, body) => g({ ox: L.tx[k] + L.tw[k] / 2, oy: L.y, ...s }, body);
const popIn = (L, u, a, b = a + 0.1) => (u < a ? '' : grown(L, 1, { s: ease.over(seg(u, a, b)) }, L.tail(1)));
const panel = (L, h = 58, pad = 10) => box(0, L.y, L.W + pad * 2, h, 7, { fill: 'ink' });
/** A number of seven bars, and a few letters; anything else is set in the mono face. */
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abfgcd', A: 'abcefg', B: 'cdefg', C: 'adef', D: 'bcdeg', E: 'adefg', F: 'aefg', H: 'bcefg', L: 'def', N: 'ceg', O: 'cdeg', P: 'abefg', R: 'eg', T: 'defg', U: 'bcdef', Y: 'bcdfg', ' ': '' };
const AT = { a: [0, -1, 1], g: [0, 0, 1], d: [0, 1, 1], f: [-1, -0.5, 0], b: [1, -0.5, 0], e: [-1, 0.5, 0], c: [1, 0.5, 0] };
/** A piece of a word cut to a small square, so any letter can break into pixels. */
const tile = (L, o, key, k, x, y, c, dx, dy, s) => { const id = o.id(`${key}`); return g({ x: dx, y: dy }, clip(id, rect(x, y, c, c, 0)), g({ clip: id }, L.tail(k, s))); };
const pixels = (L, o, k, move, s) => { const c = L.size / 9, x0 = L.tx[k], top = L.y - L.h - 1, out = [];
  for (let i = 0; i * c < L.tw[k]; i++) for (let j = 0; j * c < L.h * 2 + 2; j++) { const m = move(i, j); const x = x0 + i * c, y = top + j * c;
      if (m[2] < 0.25) out.push(tile(L, o, `p${k}-${i}-${j}`, k, x, y, c * 0.9, m[0], m[1], s)); else if (rnd('pf', i, j) < 0.6) out.push(rect(x + m[0], y + m[1], c * 0.86, c * 0.86, 0, { fill: k ? 'accent' : 'ink' })); }
  return out.join(''); };
/** Grains spread over a word's ground, blown sideways: `k` is how far each one has gone. */
const dust = (L, k, dir, role) => { let d = ''; for (let i = 0; i < 230; i++) { const x = (rnd('dx', i) - 0.5) * L.W, q = clamp(k * 1.7 - (x / L.W + 0.5) * 0.7); if (q <= 0 || q >= 1) continue;
  const a = (dir > 0 ? q : 1 - q), px = x + dir * a * a * (45 + 40 * rnd('dv', i)), py = L.y + (rnd('dy', i) - 0.5) * L.h * 2 + (rnd('dw', i) - 0.5) * 30 * a, r = 1 + 1.8 * rnd('dr', i) * (1 - a * 0.6); d += `M${n2(px)} ${n2(py)}h${n2(r)}v${n2(r)}h${n2(-r)}Z`; } return d ? path(d, { fill: role }) : ''; };

const item = (title, hits, draw) => ({ title, dur: DUR, rest: REST, words: ['2026', '2027'], hits, draw });

const items = {
  drop: item('Drop', [[0.3, 'pop-in'], [BACK, 'slide']], (u, o) => { const L = lay(o); const done = back(u, L); if (done) return done;
    const fall = at(u, 0.15, 0.3, 'in'), hit = seg(u, 0.3, 0.56), flat = at(u, 0.29, 0.34), hop = Math.abs(Math.sin(hit * Math.PI * 2)) * 7 * (1 - hit), sq = 1 - 0.3 * hump(u, 0.29, 0.33, 0.33, 0.42);
    return [L.head({}, 0), u < 0.44 ? g({ ox: L.c, oy: L.y + L.h, sx: 1 + 0.6 * flat, sy: 1 - 0.93 * flat, op: 1 - seg(u, 0.36, 0.44) }, L.tail(0)) : '', u > 0.15 ? g({ y: (fall - 1) * 70 - hop }, grown(L, 1, { r: 11 * (1 - at(u, 0.4, 0.58, 'io')), s: 1, sy: sq }, L.tail(1))) : ''].join(''); }),

  countdown: item('Countdown', [[0.17, 'pop-in'], [0.3, 'pop-in'], [0.43, 'pop-in'], [0.57, 'check']], (u, o) => { const L = lay(o); const done = back(u, L); if (done) return done;
    if (u < 0.17) return g({ s: 1 - at(u, 0.08, 0.17, 'in') }, L.word(0));
    if (u >= 0.56) return g({ s: 0.4 + 0.6 * ease.over(seg(u, 0.56, 0.66)) }, L.word(1));
    const t = (u - 0.17) / 0.13, i = Math.floor(t), s = ease.over(clamp((t - i) / 0.4)) * (1 - ease.in(clamp((t - i - 0.85) / 0.15)));
    return [g({ s: Math.max(0.01, s) }, text(String(3 - i), 0, 0, 66)), circle(0, 0, 41, { stroke: 'accent', w: 3.2, ...drawn(seg(u, 0.17, 0.55)), extra: `pathLength="1" transform="rotate(-90)"` })].join(''); }),

  balloon: item('Balloon', [[0.08, 'pop-in'], [0.22, 'slide'], [0.44, 'pop-in'], [BACK, 'slide']], (u, o) => { const L = lay(o); const done = back(u, L); if (done) return done;
    const on = at(u, 0.03, 0.12), up = at(u, 0.12, 0.5, 'io'), x = L.tx[0] + L.tw[0] / 2 + 10 * Math.sin(up * 4) + 8 * up, y = -100 * up, str = `M${n2(x)} ${n2(y + L.h)}q-5 7 0 13t-1 12`;
    return [L.head(), up < 1 ? g({ ox: x, oy: y, s: 1 + 0.16 * on, r: 8 * Math.sin(up * 9) }, on > 0 ? path(str, { stroke: 'mute', w: 1.4, ...drawn(on) }) : '', g({ x: x - L.tx[0] - L.tw[0] / 2, y }, L.tail(0), on > 0 ? g({ op: on }, L.tail(0, { fill: 'accent', stroke: 'accent', w: 4 }), shine(L.tx[0] + L.tw[0] * 0.3, -L.h * 0.5)) : '')) : '', u > 0.36 ? g({ oy: L.h, sy: ease.over(seg(u, 0.36, 0.52)) }, L.tail(1)) : ''].join(''); }),

  'slot-machine': item('Slot Machine', [[0.1, 'click'], [0.16, 'slide'], [0.5, 'pop-in'], [BACK, 'slide']], (u, o) => { const L = lay(o, 0, 124), h = 48, id = o.id('c'), pool = [...L.w.join('')], cw = L.W / L.n;
    const ground = box(0, 0, L.W + 14, h, 6, { fill: 'ink' }) + Array.from({ length: L.n - 1 }, (_, i) => line(-L.W / 2 + cw * (i + 1), -h / 2, -L.W / 2 + cw * (i + 1), h / 2, { stroke: 'mute', w: 0.8, op: 0.5 })).join('');
    const face = (k, i) => L.ch(k, i, { fill: k && i >= L.p ? 'accent' : 'paper' }), r = home(u);
    if (r) return ground + Array.from({ length: L.n }, (_, i) => (i < L.p ? face(0, i) : g({ sy: r.sy }, face(r.k, i)))).join('');
    const reels = Array.from({ length: L.n }, (_, i) => { const k = ease.io(seg(u, 0.1 + i * 0.015, 0.4 + i * 0.065)), N = 7 + i * 2, pos = k * N, j0 = Math.floor(pos);
      return [j0, j0 + 1].map((j) => { if (j > N) return ''; const y = (pos - j) * h; const what = j === 0 ? face(0, i) : j === N ? face(1, i) : text(pool[Math.floor(rnd('reel', i, j) * pool.length)] ?? '', (L.all[0][i] ?? L.all[1][i]).x, 0, L.size, { fill: 'paper' }); return g({ y }, what); }).join(''); });
    return ground + clip(id, box(0, 0, L.W + 14, h, 6)) + g({ clip: id }, reels); }),

  topple: item('Topple', [[0.1, 'slide'], [0.36, 'slide'], [0.54, 'pop-in'], [BACK, 'slide']], (u, o) => { const L = lay(o); const done = back(u, L); if (done) return done;
    const away = seg(u, 0.34, 0.56);
    return [Array.from({ length: L.p }, (_, i) => { const q = seg(u, 0.08 + i * 0.07, 0.3 + i * 0.07), a = L.all[0][i]; return g({ ox: a.x, oy: L.h, r: -24 * Math.sin(q * Math.PI * 2) * (1 - q * 0.4) }, L.ch(0, i)); }).join(''),
      away < 1 ? g({ x: 60 * ease.in(away), y: 70 * ease.in(clamp(away * 1.5 - 0.5)) }, grown(L, 0, { r: 300 * ease.in(away) }, L.tail(0))) : '', u > 0.48 ? g({ op: at(u, 0.48, 0.58), y: -22 * (1 - at(u, 0.48, 0.62, 'fall')) }, L.tail(1)) : ''].join(''); }),

  firework: item('Firework', [[0.1, 'slide'], [0.28, 'pop-in'], [0.46, 'pop-in'], [BACK, 'slide']], (u, o) => { const L = lay(o); const done = back(u, L); if (done) return done;
    const fly = seg(u, 0.12, 0.28), boom = seg(u, 0.28, 0.6), x0 = L.tx[0] + L.tw[0] / 2, bx = Math.min(68, x0 + 14), by = -31, e = ease.out(fly);
    return [L.head(), u < 0.28 ? g({ x: (bx - x0) * e, y: by * e }, grown(L, 0, { s: 1 - 0.62 * at(u, 0.06, 0.24, 'io') }, L.tail(0))) : '',
      fly > 0.1 && fly < 1 ? [1, 2, 3].map((i) => circle(mix(x0, bx, e - i * 0.09), by * (e - i * 0.09) + 6, 2.4 - i * 0.5, { fill: 'accent', op: 0.7 - i * 0.15 })).join('') : '',
      boom > 0 && boom < 1 ? Array.from({ length: 18 }, (_, i) => { const q = TAU * (i / 18), r1 = 7 + 25 * ease.out(boom) * (i % 2 ? 1 : 0.7), r0 = r1 - 7 * (1 - boom); return line(bx + r0 * Math.cos(q), by + r0 * Math.sin(q), bx + r1 * Math.cos(q), by + r1 * Math.sin(q) + 8 * boom * boom, { stroke: i % 3 ? 'accent' : 'ink', w: 2, op: 1 - ease.in(boom) }); }).join('') : '', popIn(L, u, 0.38, 0.54)].join(''); }),

  neon: item('Neon', [[0.24, 'click'], [0.44, 'click'], [0.5, 'check'], [BACK, 'click']], (u, o) => { const L = lay(o, 0, 112), tube = (body, role, op = 1) => g({ op }, body(role, 5, 0.12), body(role, 2, 0.22), body(role, 0, 1));
    const part = (str, x, role) => (rl, w, op) => text(str, x, 0, L.size, { ax: 0, fill: role, stroke: w ? role : null, w, op, track: 0 });
    const head = L.p ? tube(part(L.w[0].slice(0, L.p), L.left[0], 'paper'), 'paper') : '', tail = (k, op) => tube(part(L.w[k].slice(L.p), L.tx[k], k ? 'accent' : 'paper'), k ? 'accent' : 'paper', op), r = home(u);
    const flick = (a, n) => [1, 0.15, 0.8, 0.1, 0.5, 0.12][Math.min(5, Math.floor(seg(u, a, a + n) * 6))];
    const lit = r ? g({ sy: r.sy }, tail(r.k, 1)) : u < 0.2 ? tail(0, 1) : u < 0.34 ? tail(0, flick(0.2, 0.14)) : u < 0.44 ? tail(0, 0.12) : tail(1, u < 0.56 ? 1.12 - flick(0.44, 0.12) : 1);
    return panel(L, 58, 11) + head + lit; }),

  shatter: item('Shatter', [[0.18, 'click'], [0.26, 'pop-in'], [0.46, 'pop-in'], [BACK, 'slide']], (u, o) => { const L = lay(o); const done = back(u, L); if (done) return done;
    const x = L.tx[0] + L.tw[0] / 2, crack = seg(u, 0.12, 0.22), fly = seg(u, 0.24, 0.62), R = Math.max(L.tw[0], L.h * 2) * 0.75 + 3, N = 9;
    const shards = fly <= 0 ? '' : Array.from({ length: N * 2 }, (_, j) => { const i = j % N, out = j >= N ? 1 : 0, q0 = (TAU * i) / N, q1 = (TAU * (i + 1)) / N, qm = (q0 + q1) / 2, r0 = out ? R * 0.5 : 0, r1 = out ? R * 1.3 : R * 0.5, id = o.id(`s${j}`);
      const pt = (r, q) => [x + r * Math.cos(q), r * Math.sin(q)], d = (18 + 22 * rnd('sh', j)) * ease.out(fly);
      return g({ x: d * Math.cos(qm), y: d * Math.sin(qm) + 30 * fly * fly, op: 1 - ease.in(fly) }, grown(L, 0, { r: (rnd('sr', j) - 0.5) * 220 * fly, s: 1 - 0.45 * fly }, clip(id, poly([pt(r0, q0), pt(r1, q0), pt(r1, q1), pt(r0, q1)], {})) + g({ clip: id }, L.tail(0)))); }).join('');
    const cracks = crack > 0 && fly <= 0 ? Array.from({ length: 7 }, (_, i) => { const q = TAU * (i / 7 + 0.05); return line(x, 0, x + R * Math.cos(q) * crack, R * Math.sin(q) * crack, { stroke: 'paper', w: 1.3 }); }).join('') + circle(x, 0, R * 0.45 * crack, { stroke: 'paper', w: 1 }) : '';
    return [L.head(), fly <= 0 ? L.tail(0) : shards, cracks, popIn(L, u, 0.4, 0.56)].join(''); }),

  midnight: item('Midnight', [[0.12, 'slide'], [0.4, 'check'], [0.48, 'pop-in'], [BACK, 'slide']], (u, o) => { const L = lay(o), ci = L.p > 1 ? 1 : L.p - 1, q = at(u, 0.05, 0.42, 'io'), r = home(u);
    const a = L.all[0][ci], cx = a ? a.x : 0, cy = a ? 0 : -38, rad = a ? L.h * 0.9 : 13, hand = (turn, len, role, w) => line(cx, cy, cx + len * Math.sin(TAU * turn), cy - len * Math.cos(TAU * turn), { stroke: role, w });
    const t = u >= BACK ? mix(0, -0.3, seg(u, BACK, 1)) : mix(-0.3, 2, q), m = u >= BACK ? mix(0, 0.72, seg(u, BACK, 1)) : mix(0.72, 1, q);
    const clock = [circle(cx, cy, rad, { fill: 'card', stroke: 'ink', w: 3.6 }), hand(m, rad * 0.5, 'cardInk', 2.6), hand(t, rad * 0.72, 'accent', 2.2), circle(cx, cy, 1.8, { fill: 'cardInk' })].join('');
    const tail = r ? flip(L, r) : u < 0.44 ? L.tail(0) : u < 0.5 ? grown(L, 0, { sy: Math.max(0.02, 1 - seg(u, 0.44, 0.5)) }, L.tail(0)) : popIn(L, u, 0.5, 0.62);
    return [Array.from({ length: L.p }, (_, i) => (i === ci ? '' : L.ch(0, i))).join(''), clock, tail].join(''); }),

  melt: item('Melt', [[0.14, 'slide'], [0.42, 'slide'], [0.54, 'pop-in'], [BACK, 'slide']], (u, o) => { const L = lay(o); const done = back(u, L); if (done) return done;
    const down = at(u, 0.1, 0.34, 'io'), up = at(u, 0.44, 0.62, 'io'), red = seg(u, 0.36, 0.46), base = L.h;
    const pool = (k, role, op) => g({ op }, path(`M${n2(L.c - (8 + 24 * k))} ${n2(base + 1)}q4 ${n2(-7 * k)} ${n2(12 + 10 * k)} ${n2(-5 * k)}t${n2(14 + 16 * k)} ${n2(-1 * k)}t${n2(-10 + 22 * k)} ${n2(6 * k)}q-22 ${n2(4 * k)} ${n2(-(16 + 48 * k))} 0Z`, { fill: role }));
    const wob = (k) => 8 * Math.sin(k * 9) * k * (1 - k);
    return [L.head(), down < 1 ? g({ ox: L.c, oy: base, sy: 1 - 0.92 * down, sx: 1 + 0.5 * down, kx: wob(down) * 3 }, L.tail(0)) : '', down > 0.4 && up < 1 ? pool(clamp(down * 1.6 - 0.6) * (1 - up), 'ink', 1 - red) + pool(clamp(down * 1.6 - 0.6) * (1 - up), 'accent', red) : '', up > 0 ? g({ ox: L.c, oy: base, sy: 0.08 + 0.92 * ease.over(up), sx: 1.5 - 0.5 * up, kx: wob(up) * 4 }, L.tail(1)) : ''].join(''); }),

  turn: item('Turn', [[0.08, 'slide'], [0.24, 'slide'], [0.4, 'slide'], [0.54, 'pop-in'], [BACK, 'slide']], (u, o) => { const L = lay(o); const done = back(u, L); if (done) return done;
    return Array.from({ length: L.n }, (_, i) => { const k = seg(u, 0.07 + i * 0.09, 0.3 + i * 0.09), side = k > 0.5 ? 1 : 0, a = L.all[side][i] ?? L.all[1 - side][i], c = Math.max(0.04, Math.abs(Math.cos(TAU * k * (i < L.p ? 1 : 0.5))));
      return g({ ox: a.x, y: -5 * Math.sin(Math.PI * k), sx: c }, L.ch(side, i), c < 0.8 ? g({ op: 1 - c }, L.ch(side, i, { fill: 'soft' })) : ''); }).join(''); }),

  calendar: item('Calendar', [[0.16, 'click'], [0.22, 'slide'], [0.5, 'check'], [BACK, 'slide']], (u, o) => { const L = lay(o), w = L.cw + 7, h = L.h * 2 + 13, top = -h / 2;
    const page = (k, dy = 0) => box(L.c, dy + 2, w, h - 3, 2, { fill: 'card', stroke: 'line', w: 1 }) + g({ x: L.c - L.tx[k] - L.tw[k] / 2, y: dy + 1 }, L.tail(k, { fill: k ? 'accent' : 'cardInk' }));
    const bar = box(L.c, top - 1, w + 2, 8, 1, { fill: 'ink' }) + circle(L.c - w / 4, top - 1, 1.6, { fill: 'paper' }) + circle(L.c + w / 4, top - 1, 1.6, { fill: 'paper' }), r = home(u);
    if (r) return L.head() + page(1) + (r.k === 0 ? g({ oy: top, sy: r.sy }, page(0)) : '') + bar;
    const tear = seg(u, 0.14, 0.52);
    return [L.head(), page(1), tear < 1 ? g({ x: -14 * ease.io(tear), y: 78 * ease.in(tear), ox: L.c + w / 2, oy: top, r: 24 * ease.out(clamp(tear * 2.2)) }, page(0)) : '', bar].join(''); }),

  crane: item('Crane', [[0.1, 'slide'], [0.22, 'click'], [0.4, 'slide'], [0.54, 'pop-in'], [BACK, 'slide']], (u, o) => { const L = lay(o); const done = back(u, L); if (done) return done;
    const grip = -L.h - 5, y = u < 0.24 ? mix(-80, grip, at(u, 0.06, 0.22, 'io')) : u < 0.4 ? mix(grip, -90, at(u, 0.26, 0.39, 'io')) : u < 0.62 ? mix(-90, grip, at(u, 0.41, 0.6, 'io')) : mix(grip, -80, at(u, 0.68, 0.82, 'io'));
    const open = u < 0.24 ? 1 - at(u, 0.2, 0.25) : u < 0.62 ? 0 : at(u, 0.62, 0.68), s = 5 * open, lift = y - grip;
    const claw = line(L.c, -56, L.c, y - 6, { w: 1.4 }) + circle(L.c, y - 6, 2.6) + path(`M${n2(L.c - 11 - s)} ${n2(y + 7)}L${n2(L.c - 9 - s)} ${n2(y - 1)}L${n2(L.c)} ${n2(y - 6)}L${n2(L.c + 9 + s)} ${n2(y - 1)}L${n2(L.c + 11 + s)} ${n2(y + 7)}`, { stroke: 'ink', w: 2 });
    return [L.head(), u < 0.24 ? L.tail(0) : u < 0.4 ? g({ y: lift }, L.tail(0)) : g({ y: u < 0.62 ? lift : 0 }, L.tail(1)), y > -79 ? claw : ''].join(''); }),

  'fill-up': item('Fill Up', [[0.08, 'click'], [0.14, 'slide'], [0.56, 'check'], [BACK, 'slide']], (u, o) => { const L = lay(o), side = u >= 0.09 && u < 0.955 ? 1 : 0, id = o.id('f');
    const level = u >= BACK ? 1 - seg(u, BACK, 0.955) : at(u, 0.14, 0.58, 'io'), top = L.h + 2 - level * (L.h * 2 + 4), sw = level > 0 && level < 1 ? 3 : 0, x0 = -L.W / 2 - 8;
    const wave = `M${n2(x0)} ${n2(top)}q${n2(L.W / 8)} ${n2(-sw * Math.cos(u * 30))} ${n2(L.W / 4 + 4)} 0t${n2(L.W / 4 + 4)} 0t${n2(L.W / 4 + 4)} 0t${n2(L.W / 4 + 4)} 0V40H${n2(x0)}Z`;
    const both = (s) => L.head({ ...s }) + L.tail(side, { ...s });
    return [both({ fill: 'ink', stroke: 'ink', w: 4 }), both({ fill: 'paper' }), level > 0 ? clip(id, path(wave, {})) + g({ clip: id }, both({ fill: 'accent' })) : ''].join(''); }),

  slash: item('Slash', [[0.14, 'whoosh'], [0.28, 'slide'], [0.46, 'pop-in'], [BACK, 'slide']], (u, o) => { const L = lay(o); const done = back(u, L); if (done) return done;
    const x = L.tx[0] + L.tw[0] / 2, sl = 0.72, cut = seg(u, 0.12, 0.2), part = seg(u, 0.24, 0.5), gone = seg(u, 0.18, 0.3);
    const half = (dir, n) => { const id = o.id(`h${n}`); return g({ x: dir * 14 * part, y: (dir > 0 ? 34 : 24) * part * part, op: 1 - ease.in(part) }, grown(L, 0, { r: dir * 32 * part }, clip(id, poly([[x - 45, sl * 45], [x + 45, -sl * 45], [x + 45, -sl * 45 + dir * 60], [x - 45, sl * 45 + dir * 60]], {})) + g({ clip: id }, L.tail(0)))); };
    const swipe = cut > 0 && gone < 1 ? line(x - 38 + 76 * gone, sl * (38 - 76 * gone), x - 38 + 76 * cut, sl * (38 - 76 * cut), { stroke: 'accent', w: 2.2 }) : '';
    return [L.head(), u < 0.2 ? L.tail(0) : part < 1 ? half(-1, 0) + half(1, 1) : '', popIn(L, u, 0.34, 0.5), swipe].join(''); }),

  pixels: item('Pixels', [[0.12, 'click'], [0.22, 'whoosh'], [0.56, 'pop-in'], [BACK, 'slide']], (u, o) => { const L = lay(o); const done = back(u, L); if (done) return done;
    if (u < 0.08) return L.word(0);
    if (u >= 0.64) return L.word(1);
    const k = u < 0.36 ? 0 : 1, f = k ? 1 - at(u, 0.38, 0.62, 'io') : at(u, 0.15, 0.36, 'io');
    return L.head() + pixels(L, o, k, (i, j) => [(rnd('px', i, j) - 0.45) * 34 * f, (rnd('py', i, j) - 0.5) * 58 * f, f], {}); }),

  'split-flap': item('Split-Flap', [[0.12, 'click'], [0.22, 'click'], [0.32, 'click'], [0.44, 'pop-in'], [BACK, 'click']], (u, o) => { const L = lay(o, 0, 112), gap = 3, cw = L.W / L.n + 6, x0 = -(cw * L.n + gap * (L.n - 1)) / 2, h = 46, pool = [...new Set([...L.w.join(''), ...(/^\d+$/.test(L.w.join('')) ? '89013' : '')])];
    const r = u >= BACK ? seg(u, BACK, 0.985) : null;
    return Array.from({ length: L.n }, (_, i) => { const x = x0 + i * (cw + gap) + cw / 2, own = i >= L.p, ch = (k) => [...L.w[k]][i] ?? '', seq = own ? [ch(0), ...[1, 2, 3].map((j) => pool[Math.floor(rnd('flap', i, j) * pool.length)]), ch(1)] : [ch(0)];
      let from = seq[0], to = seq[0], k = 0, fresh = false, freshFrom = false;
      if (own) { if (r != null) { from = ch(1); to = ch(0); k = r; freshFrom = true; } else { const t = clamp((u - 0.08) / 0.1, 0, 4), j = Math.min(3, Math.floor(t)); from = seq[j]; to = seq[j + 1]; k = clamp(t - j); fresh = j === 3; freshFrom = false; if (t >= 4) { from = to; freshFrom = true; k = 0; } } }
      const face = (c, isNew) => box(x, 0, cw, h, 4, { fill: 'ink' }) + text(c, x, 0, L.size, { fill: isNew ? 'accent' : 'paper' });
      const half = (key, up, c, isNew, sy = 1) => { const id = o.id(`${key}${i}`); return sy <= 0.01 ? '' : g({ sy }, clip(id, rect(x - cw / 2, up ? -h / 2 : 0, cw, h / 2, 0)) + g({ clip: id }, face(c, isNew))); };
      const body = k <= 0 ? face(from, freshFrom) : half('t', true, to, fresh) + half('b', false, from, freshFrom) + (k < 0.5 ? half('f', true, from, freshFrom, 1 - 2 * k) : half('f', false, to, fresh, 2 * k - 1));
      return body + line(x - cw / 2, 0, x + cw / 2, 0, { stroke: 'paper', w: 1.2, cap: 'butt' }); }).join(''); }),

  confetti: item('Confetti', [[0.14, 'click'], [0.18, 'pop-in'], [0.22, 'whoosh'], [BACK, 'slide']], (u, o) => { const L = lay(o); const done = back(u, L); if (done) return done;
    const k = seg(u, 0.16, 0.8), flash = seg(u, 0.1, 0.2);
    const bits = k > 0 && k < 1 ? Array.from({ length: 46 }, (_, i) => { const q = TAU * rnd('cq', i), v = 30 + 55 * rnd('cv', i), e = ease.out(clamp(k * 1.6)), x = (rnd('cx', i) - 0.5) * 50 + v * Math.cos(q) * e, y = v * 0.65 * Math.sin(q) * e + 38 * k * k;
      return g({ x, y, r: 360 * (rnd('cr', i) + k * 2), op: 1 - ease.in(k) }, box(0, 0, 4.6, 2.8, 0.5, { fill: ['accent', 'ink', 'accent', 'mute'][i % 4] })); }).join('') : '';
    return [u < 0.18 ? g({ s: 1 + 0.07 * hump(u, 0.06, 0.14, 0.14, 0.2) }, L.word(0)) : L.head() + grown(L, 1, { s: 1 + 0.25 * (1 - at(u, 0.18, 0.34)) }, L.tail(1)),
      flash > 0 && flash < 1 ? box(0, 0, L.W * flash, 5 * (1 - flash), 2, { fill: 'accent' }) : '', bits].join(''); }),

  dust: item('Dust', [[0.12, 'whoosh'], [0.44, 'whoosh'], [0.64, 'check'], [BACK, 'slide']], (u, o) => { const L = lay(o); const done = back(u, L); if (done) return done;
    const out = seg(u, 0.07, 0.44), come = seg(u, 0.38, 0.68), id = o.id('d'), id2 = o.id('e'), edge = -L.W / 2 - 4, span = L.W + 8;
    if (u < 0.07) return L.word(0);
    if (u >= 0.7) return L.word(1);
    const left = clamp(out * 1.7), right = clamp(come * 1.5 - 0.35);
    return [u < 0.4 ? clip(id, rect(edge + span * left, -40, span * (1 - left), 80)) + g({ clip: id }, L.word(0)) + dust(L, out, 1, 'ink') : dust(L, out, 1, 'ink'),
      right > 0 ? clip(id2, rect(edge, -40, span * right, 80)) + g({ clip: id2 }, L.word(1)) : '', dust(L, come, -1, 'ink'), dust(L, come * 0.9, -1, 'accent')].join(''); }),

  'lift-doors': item('Lift Doors', [[0.14, 'slide'], [0.27, 'click'], [0.34, 'slide'], [0.47, 'check'], [BACK, 'slide']], (u, o) => { const L = lay(o, 0, 124), w = L.cw + 8, h = L.h * 2 + 13, id = o.id('l');
    const shut = u < BACK ? hump(u, 0.12, 0.25, 0.34, 0.48, 'io') : hump(u, BACK, 0.945, 0.955, 0.99, 'io'), side = u >= 0.3 && u < 0.95 ? 1 : 0, x = L.c + 3;
    const door = (dir) => { const dx = x + dir * (w / 4 + (1 - shut) * w / 2); return box(dx, 0, w / 2, h, 0, { fill: 'card' }) + box(dx, 0, w / 2, h, 0, { fill: 'dim', stroke: 'ink', w: 1 }); };
    const lamp = u > 0.3 && u < 0.62 ? 'ink' : 'accent';
    return [L.head(), box(x, 0, w, h, 1, { fill: 'card' }), g({ x: x - L.tx[side] - L.tw[side] / 2 }, L.tail(side, { fill: side ? 'accent' : 'cardInk' })), shut > 0 ? clip(id, box(x, 0, w, h, 0)) + g({ clip: id }, door(-1), door(1)) : '', box(x, 0, w, h, 1, { stroke: 'ink', w: 2.2 }), poly([[x - 4, -h / 2 - 4], [x, -h / 2 - 10], [x + 4, -h / 2 - 4]], { fill: lamp })].join(''); }),

  jump: item('Jump', [[0.08, 'slide'], [0.28, 'slide'], [0.4, 'whoosh'], [0.54, 'pop-in'], [BACK, 'slide']], (u, o) => { const L = lay(o); const done = back(u, L); if (done) return done;
    return Array.from({ length: L.n }, (_, i) => { const k = seg(u, 0.04 + i * 0.08, 0.32 + i * 0.08), side = i >= L.p && k > 0.5 ? 1 : 0, a = L.all[side][i] ?? L.all[1 - side][i], land = seg(u, 0.32 + i * 0.08, 0.4 + i * 0.08);
      return g({ ox: a.x, oy: L.h, y: -31 * Math.sin(Math.PI * k), r: (i < L.p ? -14 : 360) * (i < L.p ? Math.sin(TAU * k) : ease.io(k)), sy: 1 - 0.18 * Math.sin(Math.PI * land) }, L.ch(side, i)); }).join(''); }),

  'clock-digits': item('Clock Digits', [[0.18, 'click'], [0.26, 'slide'], [0.36, 'slide'], [0.5, 'check'], [BACK, 'click']], (u, o) => { const L = lay(o), n = L.n, cell = Math.min(34, 138 / n), w = cell * 0.66, h = Math.min(23, cell * 0.74), t = Math.min(4.8, cell * 0.14);
    const bar = (cx, s, role, dy = 0, dx = 0, r = 0, op = 1) => { const [px, py, flat] = AT[s], x = cx + px * w / 2, y = py * h, len = (flat ? w : h) - t * 0.9, q = t / 2;
      return g({ x: x + dx, y: y + dy, r: r + (flat ? 0 : 90), op }, poly([[-len / 2, 0], [-len / 2 + q, -q], [len / 2 - q, -q], [len / 2, 0], [len / 2 - q, q], [-len / 2 + q, q]], { fill: role })); };
    const r = u >= BACK, side = u >= 0.955 ? 0 : 1;
    return Array.from({ length: n }, (_, i) => { const x = (i - (n - 1) / 2) * cell, c = [0, 1].map((k) => ([...L.w[k]][i] ?? ' ').toUpperCase()), on = c.map((ch) => SEG[ch]), role = i >= L.p ? 'accent' : 'ink';
      if (on[0] == null || on[1] == null) return text(c[i < L.p || (u < 0.3 || (r && !side)) ? 0 : 1], x, 0, cell * 1.2, { face: 'mono', fill: u > 0.3 && i >= L.p && !(r && !side) ? 'accent' : 'ink' });
      if (i < L.p || u < 0.14 || (r && !side)) return [...on[0]].map((s) => bar(x, s, 'ink')).join('');
      return [...'abcdefg'].map((s, j) => { const was = on[0].includes(s), will = on[1].includes(s);
        if (will) return bar(x, s, was && u < 0.44 ? 'ink' : role, 0, 0, 0, was ? 1 : at(u, 0.3 + j * 0.03, 0.4 + j * 0.03));
        const k = seg(u, 0.16 + j * 0.035, 0.52 + j * 0.035); return was && k < 1 ? bar(x, s, 'ink', 48 * k * k, (rnd('sx', j) - 0.5) * 16 * k, (rnd('sr', j) - 0.5) * 160 * k, 1 - ease.in(k)) : ''; }).join(''); }).join(''); }),

  magnet: item('Magnet', [[0.14, 'slide'], [0.3, 'click'], [0.38, 'whoosh'], [0.52, 'pop-in'], [BACK, 'slide']], (u, o) => { const L = lay(o); const done = back(u, L); if (done) return done;
    const pull = at(u, 0.24, 0.32, 'in'), away = at(u, 0.36, 0.52, 'in'), my = mix(-75, -38, at(u, 0.06, 0.2, 'io')) - 55 * away, sh = u > 0.18 && u < 0.24 ? 1.5 * Math.sin(u * 300) : 0;
    const x = L.tx[0] + L.tw[0] / 2, arm = (s, role, y0, y1) => line(x + s * 9, my + y0, x + s * 9, my + y1, { stroke: role, w: 7, cap: 'butt' });
    const magnet = path(`M${n2(x - 9)} ${n2(my + 7)}V${n2(my)}A9 9 0 0 1 ${n2(x + 9)} ${n2(my)}V${n2(my + 7)}`, { stroke: 'accent', w: 7, cap: 'butt' }) + arm(-1, 'mute', 7, 12) + arm(1, 'mute', 7, 12);
    return [L.head(), away < 1 ? g({ x: sh, y: pull * (my + 12 + L.h) }, L.tail(0)) : '', my > -74 && away < 1 ? magnet : '', popIn(L, u, 0.44, 0.58)].join(''); }),

  peel: item('Peel', [[0.16, 'slide'], [0.34, 'whoosh'], [0.5, 'check'], [BACK, 'slide']], (u, o) => { const L = lay(o); const done = back(u, L); if (done) return done;
    const k = at(u, 0.1, 0.44, 'io'), fly = at(u, 0.42, 0.74, 'io'), x = L.tx[0] + L.tw[0] / 2, W = L.tw[0] / 2 + 8, H = L.h + 8, id = o.id('k'), edge = at(u, 0.02, 0.09), cut = mix(W + H, -W - H, k);
    const sticker = g({ op: edge }, L.tail(0, { fill: 'line', stroke: 'line', w: 10 }), L.tail(0, { fill: 'card', stroke: 'card', w: 7 })) + L.tail(0);
    const under = box(L.c, 0, L.cw + 6, H * 2, 0, { fill: 'paper' });
    const curl = path(`M${n2(x + W)} ${n2(cut - W)}Q${n2(x - 2)} ${n2(cut - H * 0.9)} ${n2(x - W)} ${n2(cut + W)}Z`, { fill: 'card', stroke: 'mute', w: 1 });
    return [L.head(), u >= 0.1 ? L.tail(1) : '', k < 1 ? clip(id, poly([[x - W - 9, -70], [x + W + 9, -70], [x + W + 9, cut - W - 9], [x - W - 9, cut + W + 9]], {})) + g({ clip: id }, under, sticker) : '',
      k > 0.08 && k < 0.92 ? clip(`${id}c`, box(x, 0, W * 2, H * 2, 12, {})) + g({ clip: `${id}c` }, curl) : '', u > 0.4 && fly < 1 ? g({ x: 10 * fly, y: -70 * fly, op: 0.7 * (1 - ease.in(fly)) }, grown(L, 0, { r: 18 * fly }, L.tail(0, { fill: 'dim', stroke: 'dim', w: 7 }))) : ''].join(''); }),

  loading: item('Loading', [[0.1, 'click'], [0.56, 'check'], [0.6, 'pop-in'], [BACK, 'slide']], (u, o) => { const L = lay(o, -8), k = u >= BACK ? 1 - seg(u, BACK, 0.98) : at(u, 0.08, 0.55, 'io'), w = L.W, r = home(u);
    const bar = box(0, 27, w, 6, 3, { fill: 'hush' }) + (k > 0 ? rect(-w / 2, 24, Math.max(6, w * k), 6, 3, { fill: 'accent' }) : '');
    return bar + L.head() + (r ? flip(L, r) : u < 0.56 ? L.tail(0) : grown(L, 1, { s: 1 + 0.3 * hump(u, 0.56, 0.62, 0.62, 0.74) }, L.tail(1))); }),

  bite: item('Bite', [[0.14, 'click'], [0.24, 'click'], [0.34, 'click'], [0.5, 'pop-in'], [BACK, 'slide']], (u, o) => { const L = lay(o); const done = back(u, L); if (done) return done;
    const right = L.tx[0] + L.tw[0], R = L.h * 0.62, bites = [[0.12, 2, -L.h * 0.55], [0.22, 0, L.h * 0.5], [0.3, -L.tw[0] * 0.45, -L.h * 0.25], [0.38, -L.tw[0] * 0.75, L.h * 0.55]];
    const holes = bites.filter(([t]) => u >= t).map(([, dx, y]) => [0, 1, 2].map((j) => circle(right + dx - j * 2.5, y + (j - 1) * R * 0.7, R * (j === 1 ? 0.95 : 0.65), { fill: 'paper' })).join('')).join('');
    const crumbs = bites.map(([t, dx, y], i) => { const k = seg(u, t, t + 0.22); return k > 0 && k < 1 ? [0, 1, 2, 3, 4].map((j) => circle(right + dx + 4 + 20 * k * (rnd('bx', i, j) - 0.2), y + 14 * k * (rnd('by', i, j) - 0.6) + 30 * k * k, 1 + 1.4 * rnd('br', i, j), { fill: 'ink', op: 1 - ease.in(k) })).join('') : ''; }).join('');
    return [u < 0.46 ? L.tail(0) + holes : '', L.head(), crumbs, popIn(L, u, 0.46, 0.6)].join(''); }),

  spotlight: item('Spotlight', [[0.04, 'slide'], [0.34, 'slide'], [0.58, 'check'], [BACK, 'slide']], (u, o) => { const L = lay(o, 0, 120), id = o.id('s'), side = u >= 0.42 && u < 0.965 ? 1 : 0, x0 = -L.W / 2 + L.size * 0.3, x1 = L.c;
    const x = u < 0.28 ? mix(x0, x1, at(u, 0.04, 0.26, 'io')) : u < 0.46 ? mix(x1, x0, at(u, 0.3, 0.45, 'io')) : u < BACK ? mix(x0, x1, at(u, 0.46, 0.62, 'io')) : mix(x1, x0, at(u, BACK, 0.99, 'io')), R = Math.max(19, L.h + 3);
    const show = (a, b) => L.head({ fill: a }) + L.tail(side, { fill: b });
    return [panel(L, 54, 12), g({ op: 0.2 }, show('paper', 'paper')), clip(id, circle(x, 0, R, {})), circle(x, 0, R, { fill: 'paper' }), g({ clip: id }, show('ink', side ? 'accent' : 'ink'))].join(''); }),

  trapdoor: item('Trapdoor', [[0.12, 'click'], [0.22, 'slide'], [0.46, 'click'], [0.56, 'pop-in'], [BACK, 'slide']], (u, o) => { const L = lay(o, -3), fl = L.y + L.h + 5; const open = hump(u, 0.1, 0.17, 0.4, 0.5, 'out', 'io'), w = L.cw / 2 + 2, x = L.c, x0 = -L.W / 2, x1 = L.W / 2;
    const flap = (hx, dir) => { const q = (open * 78 * Math.PI) / 180; return line(hx, fl, hx + dir * w * Math.cos(q), fl + w * Math.sin(q), { w: 2.6, cap: 'butt' }); };
    const floor = line(x0, fl, Math.max(x0, x - w), fl, { w: 2.6, cap: 'butt' }) + (x1 > x + w ? line(x + w, fl, x1, fl, { w: 2.6, cap: 'butt' }) : '') + flap(x - w, 1) + flap(x + w, -1), r = home(u);
    if (r) return floor + L.head() + flip(L, r);
    const fall = at(u, 0.16, 0.38, 'in'), up = seg(u, 0.5, 0.64);
    return [floor, L.head(), fall < 1 ? g({ y: 68 * fall }, grown(L, 0, { r: 16 * fall }, L.tail(0))) : '', u > 0.5 ? g({ y: -28 * Math.sin(Math.PI * up) * (1 - up * 0.3), op: seg(u, 0.5, 0.54) }, L.tail(1)) : ''].join(''); }),

  'fly-through': item('Fly Through', [[0.16, 'whoosh'], [0.46, 'pop-in'], [BACK, 'slide']], (u, o) => { const L = lay(o); const done = back(u, L); if (done) return done;
    if (u < 0.06) return L.word(0);
    if (u >= 0.6) return L.word(1);
    const k = at(u, 0.06, 0.56, 'io'), a = L.all[0][Math.min(1, L.all[0].length - 1)], id = o.id('z'), s = 14 ** k, cx = a.x * (1 - clamp(k * 1.6));
    return clip(id, box(0, 0, 163, 106, 4)) + g({ clip: id }, g({ s: 0.18 + 0.82 * ease.io(seg(u, 0.18, 0.6)), op: seg(u, 0.18, 0.3) }, L.word(1)), g({ x: cx, s, op: 1 - seg(u, 0.46, 0.56) }, g({ x: -a.x }, L.word(0)))); }),

  cube: item('Cube', [[0.14, 'slide'], [0.5, 'pop-in'], [BACK, 'slide']], (u, o) => { const L = lay(o, 0, 124), w = L.cw + 7, h = L.h * 2 + 12;
    const q = u >= BACK ? 1 - at(u, BACK, 0.985, 'io') : at(u, 0.12, 0.54, 'io'), a = (q * Math.PI) / 2, ha = h * Math.cos(a), hb = h * Math.sin(a), total = ha + hb, x = L.c + 3;
    const face = (k, top, hh) => (hh < 0.5 ? '' : g({ y: top + hh / 2, sy: hh / h }, box(x, 0, w, h, 1, { fill: k ? 'accent' : 'ink' }), g({ x: x - L.tx[k] - L.tw[k] / 2 }, L.tail(k, { fill: k ? 'onAccent' : 'paper' }))));
    const shade = (top, hh, op) => (hh < 0.5 || op <= 0.02 ? '' : rect(x - w / 2, top, w, hh, 1, { fill: 'ink', op }));
    return [L.head(), face(0, -total / 2, ha), shade(-total / 2, ha, 0.25 * q), face(1, -total / 2 + ha, hb), shade(-total / 2 + ha, hb, 0.4 * (1 - q))].join(''); }),

  morph: item('Morph', [[0.14, 'slide'], [0.36, 'pop-in'], [0.56, 'check'], [BACK, 'slide']], (u, o) => { const L = lay(o); const done = back(u, L); if (done) return done;
    const fat = at(u, 0.1, 0.32, 'io'), slim = at(u, 0.38, 0.62, 'io'), red = seg(u, 0.28, 0.44), W = L.size * 0.34;
    const blob = (k, role, w, op = 1) => (op <= 0 ? '' : g({ op }, L.tail(k, { fill: role, stroke: w > 0.2 ? role : null, w })));
    const dot = hump(u, 0.18, 0.32, 0.4, 0.54);
    const mass = (role, op) => box(L.c, 0, Math.min(L.tw[0], L.tw[1]) * 0.8 * dot, L.h * 1.9 * dot, L.h * 0.7, { fill: role, op });
    return [L.head(), red < 1 ? blob(0, 'ink', W * fat, 1) : blob(1, 'accent', W * (1 - slim)), red > 0 && red < 1 ? blob(1, 'accent', W, red) : '', dot > 0.05 ? mass('ink', 1 - red) + mass('accent', red) : ''].join(''); }),

  marker: item('Marker', [[0.12, 'slide'], [0.22, 'slide'], [0.42, 'slide'], [0.58, 'check'], [BACK, 'slide']], (u, o) => { const L = lay(o); const done = back(u, L); if (done) return done;
    const x = L.c, w = L.cw / 2 + 1, h = L.h, write = at(u, 0.38, 0.58, 'io'), fade = 1 - at(u, 0.3, 0.42), id = o.id('w');
    const stroke = (x0, y0, x1, y1, k) => (k > 0 && fade > 0 ? line(x0, y0, x1, y1, { stroke: 'accent', w: 3.4, op: fade, ...drawn(k) }) : '');
    return [L.head(), g({ op: 1 - (L.p ? 0.75 : 1) * at(u, 0.24, 0.4) }, L.tail(0)), stroke(x - w, -h * 0.8, x + w, h * 0.8, seg(u, 0.09, 0.18)), stroke(x + w, -h * 0.8, x - w, h * 0.8, seg(u, 0.19, 0.28)),
      write > 0 ? clip(id, rect(L.tx[1] - 12, -h - 10, L.tw[1] + 24, (h * 2 + 20) * write)) + grown(L, 1, { r: -7, s: 1.08 }, g({ clip: id }, L.tail(1))) : '', write > 0 && write < 1 ? circle(x - w * 0.6 + w * 1.2 * Math.abs(Math.sin(write * 5)), -h - 2 + (h * 2 + 4) * write, 3, { fill: 'accent' }) : ''].join(''); }),

  dial: item('Dial', [[0.14, 'slide'], [0.3, 'click'], [0.5, 'check'], [BACK, 'slide']], (u, o) => { const L = lay(o, 0, 122), a = L.w[0].slice(L.p), b = L.w[1].slice(L.p), digit = (s, d) => (/^\d$/.test(s) ? String((+s + d + 10) % 10) : null);
    const reel = [digit(a, -1) ?? b, a, b, digit(b, 1) ?? a], q = u >= BACK ? 1 - at(u, BACK, 0.99, 'io') : ease.over(seg(u, 0.12, 0.52)), gap = L.h + 20;
    return [L.head(), reel.map((s, i) => { const d = i - 1 - q, n = Math.min(1, Math.abs(d)), y = d * gap; if (Math.abs(d) > 1.6) return '';
      const op = 1 - clamp(Math.abs(d) - 1) * 1.6, size = L.size * (1 - 0.34 * n); return text(s, L.c, y, size, { fill: n > 0.5 ? 'dim' : i === 2 ? 'accent' : 'ink', op }); }).join('')].join(''); }),

  curtain: item('Curtain', [[0.1, 'whoosh'], [0.32, 'pop-in'], [0.42, 'whoosh'], [BACK, 'slide']], (u, o) => { const L = lay(o); const done = back(u, L); if (done) return done;
    const shut = hump(u, 0.08, 0.3, 0.38, 0.6, 'io'), W = L.W / 2 + 10, H = 47, y0 = -H, side = u >= 0.34 ? 1 : 0;
    const drape = (dir) => { const w = W * shut, x = dir < 0 ? -W : W - w, n = 5, sw = w / n; if (w < 1) return '';
      const d = `M${n2(x)} ${y0}h${n2(w)}V${H - 6}${Array.from({ length: n }, () => `q${n2(-sw / 2)} 8 ${n2(-sw)} 0`).join('')}Z`;
      return path(d, { fill: 'accent' }) + Array.from({ length: n - 1 }, (_, i) => line(x + sw * (i + 1), y0 + 2, x + sw * (i + 1), H - 7, { stroke: 'ink', w: Math.max(0.6, sw * 0.18), op: 0.22 })).join(''); };
    const rail = at(u, 0.04, 0.1) * (1 - at(u, 0.62, 0.68));
    return [L.word(side), drape(-1), drape(1), rail > 0 ? line(-W - 2, y0, W + 2, y0, { w: 2.6, op: rail }) : ''].join(''); }),

  stamp: item('Stamp', [[0.28, 'pop-in'], [0.38, 'slide'], [0.52, 'check'], [BACK, 'slide']], (u, o) => { const L = lay(o, 2, 124), x = L.c + 3, w = L.cw + 12, h = L.h * 2 + 12;
    const frame = (op) => g({ x, y: L.y, r: -7, op }, box(0, 0, w, h, 5, { stroke: 'accent', w: 2.4 })), mine = (k) => g({ x: x - L.tx[k] - L.tw[k] / 2 }, L.tail(k)), r = home(u);
    if (r) return L.head() + frame(r.k ? r.sy : 0) + g({ oy: L.y, sy: r.sy }, r.k ? grown(L, 1, { r: 0 }, mine(1)) : L.tail(0));
    const y = u < 0.28 ? mix(-92, 0, at(u, 0.1, 0.28, 'in')) : mix(0, -95, at(u, 0.38, 0.56, 'io')), sq = 1 - 0.18 * hump(u, 0.27, 0.3, 0.32, 0.38);
    const tool = g({ x, y: y + L.y, oy: L.h, sy: sq }, box(0, L.h - 10, w + 4, 22, 3, { fill: 'ink' }), box(0, -L.h - 7, 8, 24, 2, { fill: 'ink' }), circle(0, -L.h - 22, 9, { fill: 'ink' }));
    return [L.head(), u < 0.29 ? L.tail(0) : g({ oy: L.y, r: -7, ox: x }, mine(1)) + frame(1), y > -91 ? tool : ''].join(''); }),

  type: item('Type', [[0.08, 'key-desktop'], [0.14, 'key-desktop'], [0.2, 'key-desktop'], [0.26, 'key-desktop'], [0.38, 'key-desktop'], [0.43, 'key-desktop'], [0.48, 'key-desktop'], [0.53, 'key-desktop']], (u, o) => { const L = lay(o, 0, 124), n0 = L.w[0].length, n1 = L.w[1].length, r = home(u);
    const cur = (x, op = 1) => box(x + 5, 0, 3, L.h * 2 + 10, 1, { fill: 'accent', op }), blink = (u > 0.56 && u < BACK && Math.floor((u - 0.56) * 14) % 2) ? 0 : 1;
    if (r) return L.head() + flip(L, r) + cur(L.left[r.k] + L.full[r.k]);
    const del = Math.min(n0, Math.max(0, Math.floor((u - 0.08) / (0.24 / n0)) + 1)), typed = u < 0.36 ? 0 : Math.min(n1, Math.floor((u - 0.36) / (0.2 / n1)) + 1);
    const k = u < 0.34 ? 0 : 1, n = k ? typed : n0 - del, str = [...L.w[k]].slice(0, n);
    const x = str.length ? L.all[k][str.length - 1].x0 + L.all[k][str.length - 1].w : L.left[k];
    return str.map((_, i) => L.ch(k, i)).join('') + cur(x, blink); }),
};
/** The shine on a balloon. */
function shine(x, y) { return path(`M${n2(x - 2)} ${n2(y + 5)}q-1-7 5-9`, { stroke: 'onAccent', w: 2 }); }

export default { name: 'year-change', title: 'Year change', box: [167, 110], items };
