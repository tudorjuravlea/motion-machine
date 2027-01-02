// ui/icon-states: one drawn icon goes from waiting (a clock) to working (two arcs turning against each other) to done
// (a tick) or failed (a cross). It is always the same three lines, reshaped; the word beside it changes with them.
import { spring } from '../../../runtime/kit/springs.js';
import { elapsed, listOf, part } from '../../../runtime/kit/ui.js';

const N = 36, TAU = Math.PI * 2, MORPH = 0.6, REST = 1;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const num = (v, a, b, d) => (Number.isFinite(Number(v)) ? clamp(Number(v), a, b) : d);
const io = (x) => x * x * (3 - 2 * x);
const mix = (a, b, k) => a + (b - a) * k;
const pts = (f) => Array.from({ length: N + 1 }, (_, i) => f(i / N));
const line = (a, b) => pts((u) => [mix(a[0], b[0], u), mix(a[1], b[1], u)]);
const arc = (r, from, sweep) => pts((u) => { const a = TAU * (from + sweep * u) - TAU / 4; return [r * Math.cos(a), r * Math.sin(a)]; });
const blend = (a, b, k) => a.map(([x, y], i) => [mix(x, b[i][0], k), mix(y, b[i][1], k)]);
// a clock hand becomes an arc by curling out around the middle: its length bends into the sweep, so the line never tears
const curl = (from, length, o, spin, k) => {
  const way = ((TAU * o - TAU / 4 - from) % TAU + TAU * 1.5) % TAU - Math.PI;
  return pts((u) => { const r = mix(u * length, 22, k), q = from + k * (way + TAU * 0.3 * u - TAU * spin); return [r * Math.cos(q), r * Math.sin(q)]; });
};
const d = (p) => `M${p.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}`;
const END = { done: [line([-20, 1], [-6, 15]), line([-6, 15], [22, -14])], failed: [line([-15, -15], [15, 15]), line([15, -15], [-15, 15])] };

export default {
  name: 'icon-states',
  group: 'ui',
  dur: 5,
  params: {
    words: { type: 'string', default: '', meaning: 'the three words, separated by |: waiting, working, the end; empty uses Waiting, Working, Done or Failed' },
    outcome: { type: 'enum(done|failed)', default: 'done', meaning: 'how the work ends' },
    waiting: { type: 'number', default: 1.2, meaning: 'seconds it waits before the work starts (0.3 to 6)' },
    working: { type: 'number', default: 1.8, meaning: 'seconds the work takes (0.5 to 8)' },
    weight: { type: 'number', default: 1, meaning: 'how thick the lines are (0.5 to 1.8)' },
    size: { type: 'number', default: 1, meaning: 'its share of the room it stands in (0.3 to 1)' },
  },
  at(el, p, ctx) {
    const prm = ctx.params ?? {}, fail = prm.outcome === 'failed', wait = num(prm.waiting, 0.3, 6, 1.2), work = num(prm.working, 0.5, 8, 1.8);
    const total = wait + work + 2 * MORPH + REST, t = elapsed(p, ctx) * Math.max(1, total / ctx.d);
    const a = clamp((t - wait) / MORPH), b = clamp((t - wait - MORPH - work) / MORPH), after = Math.max(0, t - wait - MORPH - work - MORPH * 0.5);
    const k1 = io(a), k2 = b <= 0 ? 0 : spring(b * MORPH, { bounce: 0.35, period: 0.45 });
    // the clock's long hand goes once round while it waits, and the working arcs turn whole turns, so each change starts from rest
    const tick = clamp(t / wait), hand = tick - Math.sin(TAU * 2 * tick) / (TAU * 2);
    const x = clamp((t - wait - MORPH * 0.5) / (work + MORPH * 0.5)), spin = Math.max(1, Math.round(work / 0.9)) * (x - Math.sin(TAU * x) / TAU * 0.8);
    const ring = arc(42, spin, mix(mix(1, 0.7, k1), 1, io(b)));
    const hands = [[TAU * hand - TAU / 4, 27, 0], [0, 19, 0.5]];
    const marks = hands.map(([from, length, o], i) => blend(curl(from, length, o, spin, k1), END[fail ? 'failed' : 'done'][i], k2));
    el.replaceChildren();
    const root = part(el, 'mm-ui-icon-states');
    root.style.setProperty('--size', String(num(prm.size, 0.3, 1, 1)));
    const ns = 'http://www.w3.org/2000/svg', svg = root.appendChild(root.ownerDocument.createElementNS(ns, 'svg'));
    svg.setAttribute('viewBox', '-60 -60 120 120');
    svg.setAttribute('aria-hidden', 'true');
    const live = Math.round(100 * (k1 * (fail ? 1 - io(b) : 1))), shake = fail && after > 0 ? Math.sin(after * 28) * 6 * Math.exp(-after * 6) : 0;
    const pop = fail ? 1 : 1 + 0.07 * Math.sin(Math.PI * clamp(after / 0.4));
    const coat = clamp(after / 0.35), ripple = clamp(after / 0.7), w = 7 * num(prm.weight, 0.5, 1.8, 1);
    svg.innerHTML = `<g transform="translate(${shake.toFixed(2)} 0) scale(${pop.toFixed(3)})">`
      + (coat > 0 ? `<circle class="${fail ? 'dull' : 'coat'}" r="${(42 * spring(after, { bounce: 0.2, period: 0.45 })).toFixed(2)}" opacity="${coat.toFixed(3)}"/>` : '')
      + (!fail && ripple > 0 && ripple < 1 ? `<circle class="ripple" r="${(44 + 15 * (1 - (1 - ripple) ** 3)).toFixed(2)}" stroke-width="${(w * 0.6 * (1 - ripple)).toFixed(2)}"/>` : '')
      + `<g class="lines" stroke-width="${w.toFixed(2)}" style="stroke:color-mix(in srgb, var(--mm-color-accent) ${live}%, var(--mm-color-ink))">`
      + (k1 < 1 ? `<circle class="pin" r="${(w * 0.75 * (1 - k1)).toFixed(2)}"/>` : '') + `<path d="${d(ring)}"/><path class="mark" d="${d(marks[0])}"/><path class="mark" d="${d(marks[1])}"/></g></g>`;

    const given = listOf(prm.words), words = ['Waiting', 'Working', fail ? 'Failed' : 'Done'].map((s, i) => given[i] ?? s);
    const box = part(root, 'mm-ui-icon-states__words');
    const shown = [1 - clamp(a / 0.5), clamp((a - 0.4) / 0.6) * (1 - clamp(b / 0.4)), clamp((b - 0.3) / 0.6)];
    words.forEach((s, i) => {
      const n = part(box, 'mm-ui-icon-states__word', s), v = shown[i], passed = i === 0 ? a > 0 : i === 1 ? b > 0 : false;
      n.style.opacity = v.toFixed(3);
      if (v < 1) n.style.transform = `translateY(${((passed ? -0.5 : 0.5) * (1 - v)).toFixed(3)}em)`;
    });
  },
};
