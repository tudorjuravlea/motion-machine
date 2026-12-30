// data/step-stack: an argument that stays on screen. Each step is a numbered row; the newest one comes in wearing the accent,
// the ones before stand back, and at the end every number turns into a tick. The rows keep their places from the first scene.
import { box, cameIn, circle, clamp01, clock, line, list, mixN, out3, paint, poly, sizeOf, sounds, turn } from '../../../runtime/kit/figure.js';

export const MAX_ROWS = 7;
/** What is there before the beat and what it adds, from the rows, `have` and `upto`. */
export const span2 = (prm) => { const n = Math.min(MAX_ROWS, list(prm?.rows).length), to = Math.min(n, Math.max(0, Math.round(Number(prm?.upto) || 0)) || n), have = Math.min(to, Math.max(0, Math.round(Number(prm?.have) || 0))); return { n, have, to }; };

export default {
  name: 'step-stack',
  group: 'data',
  contactsOf: (prm, { d }) => { const { have, to } = span2(prm), k = to - have; return sounds(d, Array.from({ length: k }, (_, i) => [(0.8 * (i + 0.5)) / Math.max(1, k), 'pop']), ...(prm?.done ? [Array.from({ length: to }, (_, i) => [0.35 + (0.5 * i) / Math.max(1, to), 'tick', -4])] : [])); },
  dur: 1.2,
  params: {
    rows: { type: 'string', default: '', meaning: 'all the steps of the film, in order: `Ask | Draft | Show it`, up to seven; the same text in every scene' },
    have: { type: 'number', default: 0, meaning: 'how many are there already when the beat starts' },
    upto: { type: 'number', default: 0, meaning: 'how many are there when it ends; 0 is all of them' },
    done: { type: 'boolean', default: false, meaning: 'turn every number into a tick' },
  },
  at(el, p, ctx) {
    const prm = ctx.params ?? {}, rows = list(prm.rows).slice(0, MAX_ROWS), { W, H, u, em } = sizeOf(el), { n, have, to } = span2(prm);
    if (!W || !n) { el.replaceChildren(); return; }
    const q = clock(p, ctx), gap = 0.32 * em, rh = Math.min(3.2 * em, (H - gap * (n - 1)) / n), y0 = Math.max(0, (H - (rh + gap) * n + gap) / 2), r = Math.min(rh * 0.34, 0.9 * em), shapes = [], texts = [];
    for (let i = 0; i < to; i++) {
      const k = i < have ? 1 : turn(q, i - have, to - have, 0, 0.8, 0.35); if (k <= 0) continue;
      const s = out3(k), y = y0 + i * (rh + gap) + rh / 2, x = (1 - s) * em, tick = prm.done ? clamp01((q - 0.35 - (0.5 * i) / Math.max(1, to)) / 0.15) : 0, next = i < to - 1 ? turn(q, i + 1 - have, to - have, 0, 0.8, 0.35) : 0, hero = !prm.done && next < 0.5 && i === (q >= 1 ? to - 1 : i);
      shapes.push({ d: box(x, y - rh / 2, W, rh, 0.4 * em), fill: hero ? 'accent' : 'surface', op: s }, { d: circle(x + rh * 0.55, y, r), fill: hero ? 'accentInk' : tick > 0 ? 'accent' : 'surfaceInk', op: s });
      if (tick > 0) shapes.push({ d: poly([[x + rh * 0.55 - r * 0.45, y + r * 0.02], [x + rh * 0.55 - r * 0.1, y + r * 0.36], [x + rh * 0.55 + r * 0.48, y - r * 0.34]], false), stroke: 'accentInk', w: r * 0.22, draw: tick });
      else texts.push({ text: String(i + 1), x: x + rh * 0.55, y, face: 'display', role: hero ? 'accent' : 'canvas', op: s });
      texts.push({ text: rows[i], x: x + rh * 1.15, y, ax: 0, face: hero ? 'display' : 'text', role: hero ? 'accentInk' : 'surfaceInk', max: W - rh * 1.3, op: s });
    }
    paint(el, { shapes, texts }, { name: 'step-stack', come: have ? 1 : cameIn(q, ctx) });
  },
};
