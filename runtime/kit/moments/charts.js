// Twelve charts, each on a soft raised card. Three sets of data a loop: every two seconds the shapes travel to the next one.
// Everything is laid out in the film's own measures (a card 260 by 292, its middle at 0, 0) and shrunk once to fit the box.
import { TAU, arc, box, circle, clamp, ease, g, glow, line, mix, n2, path, poly, rnd, seg, text } from './core.js';

const DUR = 6, S = 0.39;
/** Where the data is at u: from the set before to this one, `lag` seconds after the change, over `len`. */
const step = (u, lag = 0, len = 0.7, e = 'over') => { const t = (u % 1) * 3, k = Math.floor(t), p = ease[e](seg((t - k) * 2, lag, lag + len)); return (sets) => mix(sets[(k + 2) % 3], sets[k], p); };
const pick = (sets, i) => sets.map((s) => s[i]);
const T = (s, x, y, size, fill, ax = 0.5, more) => text(s, x, y, size, { fill, ax, face: 'text', ...more });
/** A shape lifted off the card: its shadow twice, thin and wide then close, and the shape itself. */
const lifted = (x, y, w, h, r, fill = 'card', k = 1) => box(x + 5 * k, y + 9 * k, w + 6 * k, h + 4 * k, r + 3, { fill: 'hush', op: 0.5 }) + box(x + 3 * k, y + 5 * k, w, h, r, { fill: 'hush' }) + box(x, y, w, h, r, { fill, stroke: fill === 'card' ? 'line' : null, w: 1.2 });
const disc = (x, y, r) => circle(x + 7, y + 12, r + 3, { fill: 'hush', op: 0.5 }) + circle(x + 3, y + 6, r, { fill: 'hush' }) + circle(x, y, r, { fill: 'card', stroke: 'line', w: 1.2 });
const ball = (id, x, y, r, fill) => circle(x + r * 0.3, y + r * 0.55, r * 0.95, { fill: 'hush', op: 0.8 }) + circle(x, y, r, { fill }) + circle(x, y, r, { fill: `url(#${id})` }) + circle(x - r * 0.34, y - r * 0.38, r * 0.14, { fill: 'paper', op: 0.85 });
const shine = (id) => `<radialGradient id="${id}" cx="0.35" cy="0.3" r="0.75"><stop offset="0" stop-color="var(--mo-paper)" stop-opacity="0.6"/><stop offset="0.55" stop-color="var(--mo-paper)" stop-opacity="0"/></radialGradient>`;
/** The card, its name, and what the chart reads. */
const card = (o, body, name, value) => {
  const say = String(o.w[0] ?? name), size = Math.min(27, (27 * 140) / Math.max(1, o.m(say, 27, { face: 'text' })));
  return g({ s: S }, box(9, 14, 262, 292, 46, { fill: 'hush', op: 0.5 }), box(5, 8, 260, 292, 44, { fill: 'hush' }), box(0, 0, 260, 292, 42, { fill: 'card', stroke: 'line', w: 1.5 }), body, T(say, -102, 112, size, 'cardInk', 0), value ? T(value, 102, 112, 25, 'accent', 1) : '');
};
const smooth = (p) => p.slice(1).reduce((d, b, i) => { const a = p[i], h = (b[0] - a[0]) / 2; return `${d}C${n2(a[0] + h)} ${n2(a[1])} ${n2(b[0] - h)} ${n2(b[1])} ${n2(b[0])} ${n2(b[1])}`; }, `M${n2(p[0][0])} ${n2(p[0][1])}`);

const BARS = [[57, 115, 80, 145, 98], [142, 90, 60, 95, 55], [45, 62, 82, 104, 140]], LIT = [3, 0, 4];
const LINE = [[17, -18, 2, -39, -24, -40], [6, -22, -10, -62, -42, -70], [-28, 0, -20, 20, -8, 4]];
const RINGS = [[0.49, 0.27, 0.34], [0.45, 0.78, 0.38], [0.91, 0.4, 0.68]];
const HEAT = [[2, 2, 0, 0, 0, 2, 0, 0, 1, 0, 1, 0, 1, 0, 2, 0, 1, 0, 2, 0], [1, 1, 2, 2, 2, 0, 2, 2, 2, 0, 2, 2, 0, 0, 0, 2, 2, 1, 0, 0], [0, 0, 2, 2, 2, 0, 2, 2, 2, 0, 2, 2, 2, 2, 0, 2, 2, 2, 0, 2]];
const CANDLES = [[[-15, 25], [-65, 11], [-34, 16], [-76, -14], [-47, -15], [-90, -9]], [[2, 58], [-40, 18], [-30, -2], [-76, -22], [-46, -14], [-70, 6]], [[-8, 36], [-60, 2], [-22, 8], [-44, -6], [-34, -6], [-72, -4]]];
const CINK = [[0, 0, 1, 0, 0, 1], [0, 1, 0, 0, 1, 0], [1, 0, 0, 1, 0, 1]];
const RADAR = [[0.85, 0.48, 0.62, 0.34, 0.74], [0.6, 0.95, 0.52, 0.9, 0.62], [0.92, 0.7, 0.55, 0.62, 0.95]];
const RACE = [[182, 134, 96, 62], [140, 190, 70, 100], [125, 100, 180, 66]];
const BUB = [[[47, -27, 51], [-28, -53, 23], [-24, 12, 30]], [[26, 6, 40], [30, -38, 28], [-18, -14, 44]], [[-14, -8, 48], [40, -28, 40], [4, -64, 27]]];
const SCAT = [[[-67, 18], [-50, -14], [-31, 28], [44, -42], [75, -68], [71, -20]], [[-76, 34], [-54, 14], [-32, 2], [12, -28], [40, -46], [68, -64]], [[-66, -62], [-46, -34], [-14, -56], [20, 10], [52, 26], [66, -2]]];
const mixXY = (u, sets, i, j, lag) => step(u, lag)(sets.map((s) => s[i][j]));

const items = {
  'bars': { title: 'Bars', words: ['Bars'], draw(u, o) { const lit = LIT[Math.floor((u % 1) * 3)], v = [90, 96, 92];
    return card(o, [0, 1, 2, 3, 4].map((i) => { const h = step(u, i * 0.05)(pick(BARS, i)), x = -85 + i * 42; return lifted(x, 47 - h / 2, 29, h, 14.5, i === lit ? 'accent' : 'card'); }).join(''), 'Bars', String(Math.round(step(u, 0, 0.6, 'io')(v)))); } },
  'line': { title: 'Line', words: ['Line'], draw(u, o) {
    const pts = [0, 1, 2, 3, 4, 5].map((i) => [-98 + i * 34, step(u, i * 0.04)(pick(LINE, i))]), d = smooth(pts), t = (u * 3) % 1, j = Math.min(4, Math.floor(t * 5)), f = t * 5 - j, x = mix(pts[j][0], pts[j + 1][0], f), y = mix(pts[j][1], pts[j + 1][1], (1 - Math.cos(Math.PI * f)) / 2), fade = clamp(Math.min(t, 1 - t) / 0.05);
    return card(o, [[-94, -24, 46].map((yy) => line(-100, yy, 100, yy, { stroke: 'line', w: 1.5 })).join(''), path(`${d}L72 42L-98 42Z`, { fill: 'soft', op: 0.45 }), path(d, { stroke: 'accent', w: 7 }), g({ op: fade }, circle(x + 2, y + 5, 15, { fill: 'hush' }), circle(x, y, 14, { fill: 'card', stroke: 'line', w: 1.2 }), circle(x, y, 7, { fill: 'accent' }))].join(''), 'Line', String(Math.round(clamp((40 - y) * 0.9, 12, 99)))); } },
  'rings': { title: 'Rings', words: ['Rings'], draw(u, o) {
    const r = [78, 55, 33];
    return card(o, disc(0, -24, 94) + r.map((rr, i) => { const v = step(u, i * 0.08, 0.9)(pick(RINGS, i)); return circle(0, -24, rr, { fill: 'none', stroke: 'hush', w: 15 }) + arc(0, -24, rr, 0, v, { stroke: ['accent', 'ink', 'accent'][i], w: 15, op: i === 2 ? 0.55 : 1 }); }).join(''), 'Rings', `${Math.round(step(u, 0, 0.6, 'io')([70, 45, 91]))}%`); } },
  'donut': { title: 'Donut', words: ['Donut'], draw(u, o) {
    const v = step(u, 0, 0.8, 'io')([32, 63, 45]), s = step(u, 0, 0.9)([0.06, 0.16, 0.3]), len = v * 0.0075;
    return card(o, [disc(0, -24, 94), circle(0, -24, 48, { fill: 'hush' }), circle(1, -21, 44, { fill: 'card' }), arc(0, -24, 70, s, s + len, { stroke: 'accent', w: 27 }), arc(0, -24, 70, s + len + 0.12, s + 0.9, { stroke: 'ink', w: 27 }), arc(0, -24, 75, s + 0.01, s + len - 0.01, { stroke: 'paper', w: 3, op: 0.35 }), T(String(Math.round(v)), 0, -23, 44, 'cardInk')].join(''), 'Donut'); } },
  'heatmap': { title: 'Heatmap', words: ['Heatmap'], draw(u, o) {
    let lit = 0;
    const cells = Array.from({ length: 20 }, (_, i) => { const c = i % 5, r = Math.floor(i / 5), v = step(u, (c + r) * 0.07, 0.3, 'io')(pick(HEAT, i)), x = -84 + c * 42, y = -83 + r * 42; if (v > 1.5) lit++; return lifted(x, y, 34, 34, 9, 'card', 0.6) + (v > 0.02 ? box(x, y, 34, 34, 9, { fill: 'accent', op: v > 1 ? mix(0.3, 1, v - 1) : v * 0.3 }) : ''); }).join('');
    return card(o, cells, 'Heatmap', `${lit}/20`); } },
  'gauge': { title: 'Gauge', words: ['Gauge'], draw(u, o) {
    const v = step(u, 0, 0.8)([20, 74, 93]), q = -0.375 + 0.75 * (v / 100), a = TAU * q, y = -15;
    return card(o, [disc(0, y, 93), arc(0, y, 72, -0.375, 0.375, { stroke: 'hush', w: 15 }), arc(0, y, 72, -0.375, q, { stroke: 'accent', w: 15 }), Array.from({ length: 11 }, (_, i) => { const t = TAU * (-0.34 + i * 0.068); return line(46 * Math.sin(t), y - 46 * Math.cos(t), 56 * Math.sin(t), y - 56 * Math.cos(t), { stroke: 'mute', w: 2.5 }); }).join(''), line(0, y, 60 * Math.sin(a), y - 60 * Math.cos(a), { stroke: 'ink', w: 8 }), circle(0, y, 15, { fill: 'ink' }), circle(0, y, 6, { fill: 'card' })].join(''), 'Gauge', String(Math.round(v))); } },
  'bubbles': { title: 'Bubbles', words: ['Bubbles'], draw(u, o) {
    const id = o.id('s'), fills = ['accent', 'soft', 'ink'], now = Math.floor((u % 1) * 3);
    const b = [0, 1, 2].map((i) => { const [x, y, r] = [0, 1, 2].map((j) => mixXY(u, BUB, i, j, i * 0.06)); return { i, x: x + 3 * Math.sin(TAU * (u * 3 + i / 3)), y: y + 3 * Math.cos(TAU * (u * 3 + i / 3)), r }; });
    const order = [[2, 1, 0], [0, 2, 1], [2, 0, 1]][now];
    return card(o, shine(id) + order.map((i) => ball(id, b[i].x, b[i].y, b[i].r, fills[i])).join(''), 'Bubbles'); } },
  'candles': { title: 'Candles', words: ['Candles'], draw(u, o) {
    const now = Math.floor((u % 1) * 3);
    return card(o, [0, 1, 2, 3, 4, 5].map((i) => { const top = mixXY(u, CANDLES, i, 0, i * 0.05), low = mixXY(u, CANDLES, i, 1, i * 0.05), x = -88 + i * 35, fill = CINK[now][i] ? 'ink' : 'accent'; return line(x, top - 18, x, low + 18, { stroke: fill, w: 4 }) + lifted(x, (top + low) / 2, 23, low - top, 8, fill, 0.7); }).join(''), 'Candles', `${step(u, 0, 0.6, 'io')([1.2, 3.4, 4.9]).toFixed(1)}%`); } },
  'radar': { title: 'Radar', words: ['Radar'], draw(u, o) {
    const y = -18, at = (i, r) => [r * Math.sin((TAU * i) / 5), y - r * Math.cos((TAU * i) / 5)], pent = (r) => [0, 1, 2, 3, 4].map((i) => at(i, r)), pts = [0, 1, 2, 3, 4].map((i) => at(i, 84 * step(u, i * 0.05, 0.9)(pick(RADAR, i))));
    return card(o, [disc(0, y, 96), [84, 57, 30].map((r) => poly(pent(r), { stroke: 'line', w: 2, fill: 'none' })).join(''), poly(pts, { fill: 'soft', op: 0.75 }), poly(pts, { stroke: 'accent', w: 6, fill: 'none' }), pts.map(([px, py]) => circle(px, py, 7.5, { fill: 'card' }) + circle(px, py, 3.5, { fill: 'accent' })).join('')].join(''), 'Radar'); } },
  'bar-race': { title: 'Bar race', words: ['Bar race'], draw(u, o) {
    const rank = RACE.map((s) => s.map((v) => s.filter((w) => w > v).length));
    return card(o, ['accent', 'ink', 'soft', 'mute'].map((fill, i) => { const w = step(u, 0, 0.8, 'io')(pick(RACE, i)), y = -84 + 42 * step(u, 0.15, 0.6, 'io')(pick(rank, i)); return lifted(-98 + w / 2, y, w, 28, 14, fill, 0.7) + box(-98 + w / 2, y - 7, w - 24, 4, 2, { fill: 'paper', op: 0.2 }); }).join(''), 'Bar race'); } },
  'stream': { title: 'Stream', words: ['Stream'], draw(u, o) {
    // A loud patch runs along the wave and back, twice a loop; the bars inside it take the accent.
    const c = 7 - 4 * Math.cos(TAU * u * 2);
    return card(o, Array.from({ length: 15 }, (_, i) => { const near = Math.exp(-(((i - c) / 2.6) ** 2)), h = 20 + 16 * rnd('w', i) * (1 + 0.5 * Math.sin(TAU * (u * 6 + rnd('p', i)))) + 132 * near, x = -97 + i * 13.9; return box(x + 3, -17, 9, h, 4.5, { fill: 'hush' }) + box(x, -22, 9, h, 4.5, { fill: near > 0.3 ? 'accent' : 'ink', op: near > 0.3 ? 1 : 0.8 }); }).join(''), 'Stream'); } },
  'scatter': { title: 'Scatter', words: ['Scatter'], draw(u, o) {
    const id = o.id('s'), R = [15, 11, 11, 11, 9, 9];
    return card(o, [shine(id), [-60, -20, 20].map((y) => line(-98, y, 98, y, { stroke: 'line', w: 1.5 })).join(''), path('M-98 -99V54H98', { stroke: 'line', w: 4 }), R.map((r, i) => ball(id, mixXY(u, SCAT, i, 0, i * 0.08), mixXY(u, SCAT, i, 1, i * 0.08), r, i < 3 ? 'accent' : 'ink')).join('')].join(''), 'Scatter'); } },
};
for (const it of Object.values(items)) Object.assign(it, { dur: DUR, rest: 0.25, hits: [[0.01, 'slide'], [0.34, 'slide'], [0.67, 'slide']] });
export default { name: 'charts', title: 'Charts', box: [130, 120], items };
