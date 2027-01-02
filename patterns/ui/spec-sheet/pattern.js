// ui/spec-sheet: one small interface moment taken apart on a drawing board. The moment plays large with its measures written beside it
// while they change; under it stand its number, its name and how it is made, three steps that light up in turn, and a graph of what moves.
import { find, heardAs, loops, opts } from '../../../runtime/kit/moments/index.js';
import { box, clamp, drawn, ease, g, line, mix, n2, path, seg, text } from '../../../runtime/kit/moments/core.js';
import { hatch, marks } from '../../../runtime/kit/moments/board.js';
import { elapsed, heard, part } from '../../../runtime/kit/ui.js';

const list = (s) => String(s ?? '').split('|').map((x) => x.trim()).filter(Boolean);
/** When step i of n lights, as a share of the beat: the moment is seen alone first, and the last step has time to be read. */
export const lightsAt = (i, n) => 0.14 + (0.56 * i) / Math.max(1, n - 1 || 1);
const W = 120, H = 88, SMALL = 10.4;
const axes = (x, y) => line(-W / 2, H / 2, W / 2, H / 2, { stroke: 'ink', w: 0.9 }) + line(-W / 2, -H / 2, -W / 2, H / 2, { stroke: 'ink', w: 0.9 }) + [0.25, 0.5, 0.75].map((k) => line(-W / 2, H / 2 - H * k, W / 2, H / 2 - H * k, { stroke: 'line', w: 0.5 })).join('') + text(x, W / 2, H / 2 + 9, SMALL, { face: 'mono', ax: 1, fill: 'mute' }) + text(y, -W / 2, -H / 2 - 8, SMALL, { face: 'mono', ax: 0, fill: 'mute' });
/** Curves over time: the first is drawn with the second step, the next with the last; a small pill rides the first as the moment moves. */
function curves(it, q, u, on) {
  const S = 1.3, X = (s) => mix(-W / 2, W / 2, s / S), Y = (v) => H / 2 - v * H * 0.68, n = 64;
  const draw = ([name, f], i) => { const k = ease.io(seg(q, on(i + 1), on(i + 1) + 0.12)), v = Array.from({ length: n + 1 }, (_, j) => f((j / n) * S)); return k <= 0 ? '' : path(`M${v.map((y, j) => `${n2(X((j / n) * S))} ${n2(Y(y))}`).join('L')}`, { stroke: i ? 'mute' : 'accent', w: i ? 1 : 1.7, ...drawn(k) }) + text(name, W / 2, i ? Y(0.13) : Y(v[n]) + 10, SMALL, { face: 'mono', ax: 1, fill: i ? 'mute' : 'accent', op: k }); };
  const s = clamp(it.since?.(u) ?? 0, 0, S), f = it.curve[0][1];
  return axes('time', it.curve[0][0]) + line(-W / 2, Y(1), W / 2, Y(1), { stroke: 'mute', w: 0.7, dash: '3 2.4' }) + it.curve.map(draw).reverse().join('') + (q > on(1) + 0.12 ? box(X(s), Y(f(s)), 13, 7, 3.5, { fill: 'paper' }) + box(X(s), Y(f(s)), 13, 7, 3.5, { fill: 'soft', stroke: 'accent', w: 1 }) : '');
}
/** What runs when, a bar a part; without bars of its own a moment shows when it is heard. */
function bars(rows, q, u, on, head) {
  const end = Math.max(...rows.map((r) => r[2])) * 1.08, left = -W / 2 + 4 + Math.max(...rows.map((r) => r[0].length)) * SMALL * 0.62, X = (s) => mix(left, W / 2, s / end), h = Math.min(13, H / rows.length);
  return rows.map(([name, a, b], i) => { const y = -H / 2 + h * (i + 0.5) + (H - h * rows.length) / 2, k = ease.out(seg(q, on(1) + i * 0.025, on(1) + 0.14 + i * 0.025)), full = X(b) - X(a), on2 = head >= a && head <= b; return text(name, left - 4, y, SMALL, { face: 'mono', ax: 1, fill: 'mute' }) + box(X(a) + (full * k) / 2, y, full * k, h * 0.56, 2, { fill: on2 ? 'accent' : 'soft', stroke: 'accent', w: 0.8 }); }).join('') + line(left, H / 2 + 1, W / 2, H / 2 + 1, { stroke: 'ink', w: 0.9 }) + text('time', W / 2, H / 2 + 9, SMALL, { face: 'mono', ax: 1, fill: 'mute' }) + (q > on(1) && head >= 0 && head <= end ? line(X(head), -H / 2, X(head), H / 2 + 1, { stroke: 'ink', w: 0.8, dash: '2 1.6' }) : '');
}
/** One small picture a step, each coming out of the grey with its step. */
const stages = (rows, q, on, o) => rows.map((f, i) => { const k = ease.out(seg(q, on(i), on(i) + 0.04)); return g({ y: (i - (rows.length - 1) / 2) * 32, op: 0.25 + 0.75 * k }, box(0, 0, 92, 28, 4, { fill: 'paper', stroke: 'line', w: 1 }), f(o)); }).join('');
function graph(it, q, u, on, o) {
  if (it.stages) return stages(it.stages, q, on, o);
  if (it.inset) return it.inset(u, o);
  if (it.curve) return curves(it, q, u, on);
  if (it.bars) return bars(it.bars, q, u, on, it.since?.(u) ?? u * it.dur);
  const own = it.hits.slice(0, 7).map(([at, cue], i) => [String(i + 1), at * it.dur, Math.min(it.dur, at * it.dur + (/slide|whoosh/.test(cue) ? 0.5 : 0.22))]);
  return bars(own.length ? own : [['loop', 0, it.dur]], q, u, on, u * it.dur);
}

export default {
  name: 'spec-sheet',
  group: 'ui',
  dur: 8,
  contactsOf: (prm, { d }) => { const it = find(prm.kind ?? 'tab-bars/sliding-pill'), n = (list(prm.steps).length || it.steps?.length || 0); return heard(loops(it, d, prm.pace).times().map(heardAs), Array.from({ length: n }, (_, i) => ({ t: lightsAt(i, n) * d, cue: 'tick', levelDb: -9 }))); },
  params: {
    kind: { type: 'string', default: 'tab-bars/sliding-pill', meaning: 'the moment taken apart, as set/name' },
    title: { type: 'string', default: '', meaning: 'its name on the sheet; empty keeps its own' },
    tech: { type: 'string', default: '', meaning: 'one line on how it is made; empty keeps its own' },
    steps: { type: 'string', default: '', meaning: 'two to four steps, separated by |; empty keeps its own' },
    words: { type: 'string', default: '', meaning: 'the words in the moment, separated by |' },
    number: { type: 'number', default: 1, meaning: 'which sheet this is' },
    of: { type: 'number', default: 1, meaning: 'how many sheets the film has; 1 shows no progress' },
    hatch: { type: 'boolean', default: true, meaning: 'thin coats are drawn as diagonal hatching, as on a drawing board' },
    pace: { type: 'number', default: 1, meaning: 'how fast the moment plays' },
  },
  at(el, p, ctx) {
    const prm = ctx.params, it = find(prm.kind), t = elapsed(p, ctx), q = p >= 1 ? 1 : t / ctx.d, u = loops(it, ctx.d, prm.pace).u(t), key = `${el.closest('[data-scene]')?.dataset.scene ?? 's'}-sheet`, steps = list(prm.steps).length ? list(prm.steps).slice(0, 4) : it.steps ?? [];
    const on = (i) => (i < steps.length ? lightsAt(i, steps.length) : 2), [w, h] = it.box, o = opts(el, it, key, prm.words, { bare: !!it.mark }), pad = Math.max(w, h) * 0.01;
    el.replaceChildren();
    const root = part(el, 'mm-ui-sheet mo-field'), top = part(root, 'mm-ui-sheet__top');
    if (prm.of > 1) {
      const dashes = part(top, 'mm-ui-sheet__dashes');
      for (let i = 1; i <= prm.of; i++) part(part(dashes, 'mm-ui-sheet__dash'), 'mm-ui-sheet__done').style.width = `${n2(100 * (i < prm.number ? 1 : i > prm.number ? 0 : q))}%`;
      part(top, 'mm-ui-sheet__count', `${prm.number} / ${prm.of}`);
    }
    const stage = part(root, 'mm-ui-sheet__stage'), pic = part(stage, 'mm-ui-sheet__pic'), name = part(stage, 'mm-ui-sheet__name');
    pic.innerHTML = `<svg class="mo" viewBox="${n2(-w / 2 - pad)} ${n2(-h / 2 - pad)} ${n2(w + 2 * pad)} ${n2(h + 2 * pad)}" data-micro>${prm.hatch ? hatch(pic, key) : ''}${it.draw(u, o)}${it.mark ? marks(it.mark(u, o), w * 0.038) : ''}</svg>`;
    part(name, 'mm-ui-sheet__no', String(prm.number).padStart(2, '0'));
    part(name, 'mm-ui-sheet__title', prm.title || it.title);
    const tech = prm.tech || it.tech || `${n2(it.dur)} s · ${it.hits.length} moves`;
    part(stage, 'mm-ui-sheet__tech', tech);
    const foot = part(root, 'mm-ui-sheet__foot'), rows = part(foot, 'mm-ui-sheet__steps');
    let now = -1;
    steps.forEach((_, i) => { if (q >= on(i)) now = i; });
    steps.forEach((s, i) => {
      const k = ease.out(seg(q, on(i) - 0.02, on(i) + 0.02)), row = part(rows, `mm-ui-sheet__step${i === now ? ' is-now' : ''}`);
      row.style.opacity = String(n2(0.3 + 0.7 * k));
      part(row, 'mm-ui-sheet__letter', 'ABCD'[i]);
      part(row, 'mm-ui-sheet__say', s);
    });
    const plot = part(foot, 'mm-ui-sheet__graph');
    plot.innerHTML = `<svg class="mo" viewBox="-66 -61 132 122" data-micro>${graph(it, q, u, steps.length ? on : (i) => 0.1 + 0.25 * i, o)}</svg>`;
  },
};
