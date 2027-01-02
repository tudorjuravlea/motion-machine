// Six ways a tab bar says where you are. One bar, four tabs, and a light that goes round them: 1 → 3 → 2 → 4 → 1.
// `mark` gives the measures a drawing board writes beside them (ui/spec-sheet): dimension lines, radii and the path of a hop. Its graph is a
// `curve`, `bars`, a small picture a step (`stages`, each in 74 by 26) or one that moves with the moment (`inset`, in 120 by 92).
import { ICON, blur, box, circle, clamp, clip, ease, finger, g, goo, icon, mix, n2, path, rnd, springy, text } from './core.js';

const X = [-54, -18, 18, 54], GO = [0, 2, 1, 3, 0], KEYS = ['home', 'search', 'heart', 'user'], W = 144, H = 32, DUR = 6.4;
/** The light's step now: from tab a to tab b, s seconds since the tap, k the step. */
const now = (u) => { const t = u * 4, k = Math.min(3, Math.floor(t)), s = (t - k) * (DUR / 4) - 0.35; return { k, a: GO[k], b: GO[k + 1], s, tap: clamp(1 - Math.abs(s) / 0.3) }; };
const bar = (h = H, r = 12) => box(0, 0, W, h, r, { fill: 'card', stroke: 'ink', w: 1.6 });
const tabs = (f = () => ({})) => KEYS.map((k, i) => { const { x = 0, y = 0, s = 1, role = 'cardInk', op = 1 } = f(i) ?? {}; return g({ op }, icon(k, X[i] + x, y, 11 * s, { stroke: role, w: 2.6 })); });
const touch = (o, q) => (o.bare ? '' : q.tap > 0 && q.s < 0.12 ? finger(X[q.b], 2, q.tap, { r: 8, op: q.tap * 0.9 }) : '');
const spot = (q) => ({ x: mix(X[q.a], X[q.b], springy(q.s, 0.45, 0.62)), v: Math.abs(springy(q.s + 0.02, 0.45, 0.62) - springy(q.s - 0.02, 0.45, 0.62)) * Math.abs(X[q.b] - X[q.a]) });
/** A bar whose top edge rises (up < 0) or sinks (up > 0) round x. */
function swell(x, up, half, r = 12) {
  const l = -82, t = -H / 2, b = H / 2, a = clamp(x - half, l + r, -l - r), z = clamp(x + half, l + r, -l - r), m = (x - a) * 0.46, q = (z - x) * 0.46;
  return `M${n2(l + r)} ${t}L${n2(a)} ${t}C${n2(a + m)} ${t} ${n2(x - m)} ${n2(t + up)} ${n2(x)} ${n2(t + up)}C${n2(x + q)} ${n2(t + up)} ${n2(z - q)} ${t} ${n2(z)} ${t}L${n2(-l - r)} ${t}A${r} ${r} 0 0 1 ${-l} ${t + r}V${b - r}A${r} ${r} 0 0 1 ${n2(-l - r)} ${b}H${n2(l + r)}A${r} ${r} 0 0 1 ${l} ${b - r}V${t + r}A${r} ${r} 0 0 1 ${n2(l + r)} ${t}Z`;
}
const blobs = () => box(0, 4, 58, 9, 4.5, { fill: 'accent' }) + circle(0, -3, 7, { fill: 'accent' });
const hits = [0.055, 0.305, 0.555, 0.805].flatMap((u) => [[u, 'click'], [u + 0.02, 'slide']]);
const hop = (q) => { const k = clamp(q.s / 0.55), e = ease.io(k); return { x: mix(X[q.a], X[q.b], e), y: -Math.sin(Math.PI * k) * 15, k }; };

const items = {
  'sliding-pill': {
    title: 'Sliding pill', steps: ['A tap sets the new place', 'A spring pulls the pill there', 'Speed makes it wide'], tech: 'spring · stretch',
    curve: [['place', (s) => springy(s, 0.45, 0.62)], ['width', (s) => Math.abs(springy(s + 0.02, 0.45, 0.62) - springy(s - 0.02, 0.45, 0.62)) * 2.6]],
    draw(u, o) { const q = now(u), p = spot(q), w = 32 + Math.min(40, p.v * 3.4); return [bar(), box(clamp(p.x, -W / 2 + w / 2 + 3, W / 2 - w / 2 - 3), 0, w, H - 7, 11, { fill: 'soft', stroke: 'accent', w: 1.4 }), tabs((i) => ({ role: i === (q.s > 0.1 ? q.b : q.a) ? 'accent' : 'cardInk' })), touch(o, q)].join(''); },
    mark(u) { const q = now(u), p = spot(q), w = 32 + Math.min(40, p.v * 3.4), x = clamp(p.x, -W / 2 + w / 2 + 3, W / 2 - w / 2 - 3); return [{ dim: [x - w / 2, x + w / 2], y: H / 2 + 9, name: 'w', value: Math.round(w * 2.2) }, { hop: [X[q.a], X[q.b]], y: -H / 2 - 4, k: clamp(q.s / 0.4) }]; },
  },
  'liquid-bulge': {
    title: 'Liquid bulge', steps: ['Start with a bar and a circle', 'Blur both of them', 'Sharpen: now they are one'], tech: 'blur + threshold', stages: [() => blobs(), (o) => blur(o.id('sb'), 2.2) + g({ filter: o.id('sb') }, blobs()), (o) => goo(o.id('sg'), 2.2) + g({ filter: o.id('sg') }, blobs())],
    draw(u, o) { const q = now(u), x = mix(X[q.a], X[q.b], springy(q.s, 0.3, 0.7)), up = -10 * (1 - 0.45 * Math.sin(Math.PI * clamp(q.s / 0.5))); return [path(swell(x, up, 25), { fill: 'soft', stroke: 'accent', w: 1.6 }), tabs((i) => { const near = clamp(1 - Math.abs(x - X[i]) / 26); return { y: up * 0.72 * ease.io(near), role: near > 0.6 ? 'accent' : 'ink' }; }), touch(o, q)].join(''); },
    mark(u) { const q = now(u), x = mix(X[q.a], X[q.b], springy(q.s, 0.3, 0.7)), up = -10 * (1 - 0.45 * Math.sin(Math.PI * clamp(q.s / 0.5))); return [{ rise: [-H / 2 + up, -H / 2], x: x + (x > 30 ? -20 : 20), side: x > 30 ? -1 : 1, name: 'h', value: Math.round(-up * 2.2) }, { note: 'R 26', from: [-W / 2 + 4, H / 2 - 3], to: [-W / 2 + 12, H / 2 + 8] }]; },
  },
  'floating-notch': {
    title: 'Floating notch', steps: ['The ball jumps in an arc', 'The notch follows its place', 'The label lands last'], tech: 'ball hops on a notch path', inset(u) { const q = now(u), p = hop(q), x = p.x * 0.9, y = p.y * 1.9 + 4; return path(`M${n2(X[q.a] * 0.9)} 4Q${n2((X[q.a] + X[q.b]) * 0.45)} -56 ${n2(X[q.b] * 0.9)} 4`, { stroke: 'mute', w: 1.2, dash: '4 3' }) + path(`M-60 16H${n2(Math.max(-60, x - 20))}C${n2(x - 11)} 16 ${n2(x - 12)} 32 ${n2(x)} 32C${n2(x + 12)} 32 ${n2(x + 11)} 16 ${n2(Math.min(60, x + 20))} 16H60`, { stroke: 'ink', w: 1.4 }) + circle(x, y + 8, 11, { fill: 'paper' }) + circle(x, y + 8, 11, { fill: 'soft', stroke: 'accent', w: 1.4 }); }, words: ['Home', 'Find', 'Likes', 'Me'],
    draw(u, o) { const q = now(u), p = hop(q), q2 = clamp((q.s - 0.5) / 0.25), i = q.s > 0.3 ? q.b : q.a, dip = 11 * (1 - 0.35 * Math.sin(Math.PI * p.k)); return [path(swell(p.x, dip, 22), { fill: 'card', stroke: 'ink', w: 1.6 }), tabs((j) => { const near = clamp(1 - Math.abs(p.x - X[j]) / 15); return { y: mix(3, -14 + p.y * 0.5, near), role: 'cardInk', op: 1 - near }; }), circle(p.x, -H / 2 - 2 + p.y, 9.5, { fill: 'accent' }), g({ op: q.s < 0 || p.k >= 0.75 ? 1 : 1 - Math.sin(Math.PI * p.k / 0.75) * 0.9 }, icon(KEYS[i], p.x, -H / 2 - 2 + p.y, 9, { stroke: 'onAccent', w: 2.8 })), g({ op: q.s < 0 ? clamp(-q.s / 0.1) : q2, y: q.s < 0 ? 0 : 4 * (1 - ease.out(q2)) }, text(String(o.w[q.s < 0 ? q.a : q.b] ?? ''), X[q.s < 0 ? q.a : q.b], 9.5, 6.4, { face: 'text', fill: 'cardInk' })), touch(o, q)].join(''); },
    mark(u) { const q = now(u), p = hop(q); return [{ hop: [X[q.a], X[q.b]], y: -H / 2 - 13, k: p.k }, { note: 'R 19', from: [p.x + 7, -H / 2 - 8 + p.y], to: [p.x + (p.x > 20 ? -22 : 20), -H / 2 - 18 + p.y * 0.4] }]; },
  },
  'icon-fill': {
    title: 'Icon fill', steps: ['A round mask starts at nothing', 'It grows and shows the fill', 'The icon swells and settles'], tech: 'radial fill · pop 1.3×', inset(u, o) { const q = now(u), k = clamp(q.s / 0.4), pop = 1 + 0.3 * Math.sin(Math.PI * clamp(q.s / 0.45)), id = o.id('big'), on = q.s < 0 ? 1 : ease.out(k); return clip(id, circle(0, 0, 13 * on)) + g({ y: -6, s: 3 * pop }, g({ clip: id }, path(ICON.heart, { fill: 'soft', stroke: 'none' })), path(ICON.heart, { stroke: 'accent', w: 0.9 }), circle(0, 0, 13 * on, { stroke: 'mute', w: 0.35, dash: '1.2 1', op: on < 1 ? 1 : 0 })) + text(`scale ${pop.toFixed(2)}×`, 0, 44, 10.4, { face: 'mono', fill: 'mute' }); },
    draw(u, o) { const q = now(u), k = clamp(q.s / 0.4), pop = 1 + 0.3 * Math.sin(Math.PI * clamp(q.s / 0.45)); return [bar(), KEYS.map((n, i) => { const on = i === q.b ? ease.out(k) : i === q.a ? 1 - ease.out(clamp(q.s / 0.18)) : 0, s = (i === q.b ? pop : 1) * 11 / 24, id = o.id(`m${i}`); return g({ x: X[i], s }, path(ICON[n], { fill: 'none', stroke: 'cardInk', w: 2.6 }), on > 0 ? clip(id, circle(0, 0, 13 * on)) + g({ clip: id }, path(ICON[n], { fill: n === 'search' ? 'soft' : 'accent', stroke: 'accent', w: 2.6 })) : ''); }), box(mix(X[q.a], X[q.b], q.s > 0.2 ? 1 : 0), 11.4, 9 * (q.s < 0 ? 1 : q.s < 0.2 ? 1 - ease.out(clamp(q.s / 0.18)) : ease.over(clamp((q.s - 0.25) / 0.3))), 2.4, 1.2, { fill: 'accent' }), touch(o, q)].join(''); },
    mark(u) { const q = now(u), k = ease.out(clamp(q.s / 0.4)); return k > 0 && k < 1 ? [{ ring: [X[q.b], 0], r: 20 * k, name: 'r', value: Math.round(k * 44) }] : []; },
  },
  'expanding-label': {
    title: 'Expanding label', steps: ['The pill gets wider', 'The neighbours slide over', 'The name comes in last'], tech: 'pill grows · label slides in', words: ['Home', 'Search', 'Likes', 'Profile'], bars: [['pill', 0, 0.62], ['others', 0.05, 0.6], ['name', 0.3, 0.7]],
    draw(u, o) { const q = now(u), e = springy(q.s, 0.18, 0.5), size = 8.4, wide = KEYS.map((_, i) => 21 + o.m(String(o.w[i] ?? ''), size) + 5), full = W - 12, grow = KEYS.map((_, i) => (i === q.b && i !== q.a ? e : i === q.a ? 1 - clamp(e) : 0)), spare = KEYS.map((_, i) => grow[i] * (wide[i] - 20)), gap = (full - 80 - spare.reduce((a, b) => a + b, 0)) / 3; let x = -full / 2; const id = o.id('l');
      return [bar(), KEYS.map((n, i) => { const w = 20 + spare[i], x0 = x; x += w + gap; const on = clamp(grow[i]), say = i === q.b ? clamp((q.s - 0.22) / 0.25) : 1 - clamp(q.s / 0.12); return [on > 0.02 ? box(x0 + w / 2, 0, w, 20, 10, { fill: 'soft', stroke: 'accent', w: 1.3, op: on }) : '', icon(n, x0 + 10, 0, 10.5, { stroke: on > 0.5 ? 'accent' : 'cardInk', w: 2.7 }), on > 0.05 ? clip(`${id}${i}`, box(x0 + w / 2, 0, w - 3, 20, 9)) + g({ clip: `${id}${i}` }, text(String(o.w[i] ?? ''), x0 + 18 + 6 * (1 - ease.out(say)), 0, size, { ax: 0, fill: 'cardInk', op: say })) : ''].join(''); }), touch(o, q)].join(''); },
    mark(u, o) { const q = now(u), e = springy(q.s, 0.18, 0.5), on = q.s > 0.25 ? q.b : null; if (on == null) return []; const wide = 26 + o.m(String(o.w[on] ?? ''), 8.4), w = 20 + clamp(e) * (wide - 20), full = W - 12, x0 = -full / 2 + on * (20 + (full - 80 - (w - 20)) / 3); return [{ dim: [x0, x0 + w], y: -H / 2 - 8, name: '', value: Math.round(w * 2.2) }]; },
  },
  'bubble-float': {
    title: 'Bubble float', steps: ['Seven circles start at the icon', 'Each one sets off a little later', 'They grow a little, then pop'], tech: '7 bubbles · rise 0.6 s · pop', bars: Array.from({ length: 7 }, (_, i) => [String(i + 1), 0.06 * i, 0.06 * i + 0.6]),
    draw(u, o) { const q = now(u), pop = 1 + 0.25 * Math.sin(Math.PI * clamp(q.s / 0.35)); return [Array.from({ length: 7 }, (_, i) => { const k = clamp((q.s - 0.06 * i) / 0.75), a = rnd('bubble', i, q.k) - 0.5, r = 2 + 3 * rnd('size', i), y = -6 - ease.out(k) * (18 + 16 * rnd('up', i)), x = X[q.b] + a * 34 * ease.io(k); if (k <= 0 || k >= 1) return ''; const end = clamp((k - 0.86) / 0.14); return g({ op: 1 - end }, circle(x, y, r * (0.5 + 0.5 * k) * (1 + 0.5 * end), { fill: end ? 'none' : 'soft', stroke: 'accent', w: 1 })); }), bar(), KEYS.map((n, i) => icon(n, X[i], 0, 11 * (i === q.b ? pop : 1), { stroke: i === (q.s > 0 ? q.b : q.a) ? 'accent' : 'cardInk', fill: i === (q.s > 0 ? q.b : q.a) && n !== 'search' ? 'accent' : 'none', w: 2.6 })), circle(X[q.s > 0 ? q.b : q.a], 11.4, 1.5, { fill: 'accent' }), touch(o, q)].join(''); },
  },
};
/** The tap as a drawing board marks it, and how long ago it was: the place a graph's marker stands at. */
const taps = (u) => { const q = now(u); return q.tap > 0 ? [{ tap: [X[q.b], 0], k: q.tap }] : []; };
for (const it of Object.values(items)) { const own = it.mark ?? (() => []); it.mark = (u, o) => [...own(u, o), ...taps(u)]; it.since = (u) => now(u).s; }
for (const it of Object.values(items)) Object.assign(it, { dur: DUR, rest: 0.999, hits: it.hits ?? hits });
export default { name: 'tab-bars', title: 'Tab bars', box: [170, 90], items };
