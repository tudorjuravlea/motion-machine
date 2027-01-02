// Eight things a button does while the arrow rests on it. One arrow comes in, holds, and leaves; the button answers and lets go.
import { ICON, at, blur, box, clip, cursor, drawn, ease, g, hand, mix, path, poly, rect, seg, springy, text } from './core.js';

const D = 3.2, H = 46;
const say = (o) => String(o.w[0] ?? '');
const wide = (o, base, pad = 40) => Math.min(190, Math.max(base, o.m(say(o), 17) + pad));
const label = (o, w, fill, x = 0, y = 0, s) => text(say(o), x, y, Math.min(17, (17 * (w - 24)) / Math.max(1, o.m(say(o), 17))), { fill, ...s });
const pill = (w, s, x = 0, y = 0) => box(x, y, w, H, H / 2, s);
/** How long the arrow has been on the button, 0 to 1 in and out. */
const over = (t, a = 0.45, b = 2) => at(t, a, a + 0.35, 'io') * (1 - at(t, b, b + 0.35, 'io'));
const STOPS = [[0, 72, 30], [0.55, 28, 8], [1.8, 30, 10], [2.5, 66, 28]];
const mouse = (t, stops = STOPS) => { const p = hand(t, stops); return cursor(p.x, p.y, 0, { s: 1.5, op: seg(t, 0.05, 0.25) * (1 - seg(t, 2.25, 2.55)) }); };
const mk = (title, words, hits, fn, rest = 1.4) => ({ title, dur: D, rest: rest / D, hits: hits.map(([t, c]) => [t / D, c]), words, draw: (u, o) => [fn(u * D, o)].flat(3).join('') });
const both = [[0.5, 'slide'], [2.05, 'slide']];

const items = {
  lift: mk('Lift', ['Get started'], both, (t, o) => {
    const w = wide(o, 112), k = over(t), f = o.id('b');
    return [blur(f, 7), g({ op: 0.45 * k, filter: f }, box(0, 17, w - 14, 22, 11)), g({ y: -8 * k }, pill(w), label(o, w, 'paper')), mouse(t)];
  }),
  'arrow-slide': mk('Arrow slide', ['Next'], both, (t, o) => {
    const w = wide(o, 102, 62), k = springy(t - 0.5, 0.35, 0.4) * (1 - over(t, 2, 9)), tw = Math.min(o.m(say(o), 17), w - 52);
    return [g({ s: 1 + 0.03 * over(t) }, pill(w, { fill: 'accent' }), label(o, w - 26, 'onAccent', -11), g({ x: tw / 2 + 5 + 8 * k }, path(ICON.arrow, { stroke: 'onAccent', w: 1.8 }))), mouse(t)];
  }),
  'underline-grow': mk('Underline grow', ['Read the docs'], both, (t, o) => {
    const size = Math.min(22, (22 * 190) / Math.max(1, o.m(say(o), 22))), tw = o.m(say(o), size), k = at(t, 0.45, 0.85, 'io'), out = at(t, 2, 2.35, 'io');
    return [text(say(o), 0, -3, size, { fill: 'ink' }), text(say(o), 0, -3, size, { fill: 'accent', op: over(t) }), k > out ? rect(-tw / 2 + tw * out, 13, tw * (k - out), 3, 1.5, { fill: 'accent' }) : '', mouse(t)];
  }),
  'shine-sweep': mk('Shine sweep', ['Go premium'], [[0.5, 'whoosh'], [1.3, 'whoosh']], (t, o) => {
    const w = wide(o, 116), id = o.id('c'), streak = (a) => { const k = seg(t, a, a + 0.6), x = mix(-w / 2 - 40, w / 2 + 30, ease.io(k)); return k > 0 && k < 1 ? [[0, 26, 0.22], [8, 10, 0.3]].map(([dx, bw, op]) => poly([[x + dx - 10, H], [x + dx + 10, -H], [x + dx + 10 + bw, -H], [x + dx - 10 + bw, H]], { fill: 'paper', op })) : ''; };
    return [g({ s: 1 + 0.04 * over(t) }, pill(w), label(o, w, 'accent'), clip(id, pill(w)), g({ clip: id }, streak(0.5), streak(1.3))), mouse(t)];
  }),
  'border-draw': mk('Border draw', ['Contact us'], both, (t, o) => {
    const w = wide(o, 118), h = H - 2, r = h / 2, a = w / 2 - r, k = at(t, 0.4, 1, 'io') * (1 - at(t, 2, 2.3, 'io'));
    const ring = `M0 ${-r}H${a}A${r} ${r} 0 0 1 ${a} ${r}H${-a}A${r} ${r} 0 0 1 ${-a} ${-r}Z`;
    return [box(0, 0, w, h, r, { fill: 'card', stroke: 'line', w: 1.8 }), path(ring, { stroke: 'accent', w: 2.4, ...drawn(k) }), label(o, w, 'cardInk'), mouse(t)];
  }),
  'fill-rise': mk('Fill rise', ['Subscribe'], both, (t, o) => {
    const w = wide(o, 110), k = over(t, 0.45, 1.95), y = H / 2 - H * k, id = o.id('f'), top = o.id('t');
    return [pill(w, { fill: 'none', stroke: 'ink', w: 2 }), label(o, w, 'ink'), k > 0 ? [clip(id, pill(w)), clip(top, box(0, y + H, 400, 2 * H)), g({ clip: id }, g({ clip: top }, box(0, 0, w, H, 0), label(o, w, 'paper')))] : '', mouse(t)];
  }),
  glow: mk('Glow', ['Join now'], [[0.5, 'pop-in']], (t, o) => {
    const w = wide(o, 104), k = over(t, 0.3, 1.5), f = o.id('g');
    return [blur(f, 11), g({ op: 0.35 + 0.6 * k, filter: f }, box(0, 5 - 4 * k, w - 10 + 16 * k, H - 14 + 16 * k, 24, { fill: 'accent' })), g({ s: 1 + 0.06 * k }, pill(w, { fill: 'accent' }), label(o, w, 'onAccent')), mouse(t)];
  }),
  magnetic: mk('Magnetic', ['Explore'], [[0.4, 'slide'], [1.2, 'slide']], (t, o) => {
    const w = wide(o, 100), path_ = [[0, 72, 30], [0.45, 10, 20], [0.9, 34, -6], [1.35, -14, 8], [1.8, 20, 16], [2.5, 66, 28]], p = hand(t, path_), k = over(t, 0.25, 1.9);
    return [g({ x: 0.3 * p.x * k, y: 0.35 * p.y * k }, pill(w, { fill: 'soft' }), label(o, w, 'accent')), mouse(t, path_)];
  }),
};

export default { name: 'hovers', title: 'Hover effects', box: [220, 112], items };
