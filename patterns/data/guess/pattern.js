// data/guess: a question the viewer answers first. The choices come in, a ring empties while they think, then the right one
// fills with the accent and the others step back. The one most people pick can be named with what is wrong with it.
import { box, cameIn, circle, clamp01, clock, inOut, mixN, list, out3, paint, sizeOf, sounds, turn } from '../../../runtime/kit/figure.js';
import { arc } from '../stake-ring/pattern.js';

export const IN = 0.2, SHOW = 0.72;   // the choices are in by 0.2 of the beat; the answer shows at 0.72
export const choicesOf = (text) => list(text).slice(0, 4);

export default {
  name: 'guess',
  group: 'data',
  contactsOf: (prm, { d }) => { const n = choicesOf(prm?.choices).length, wait = (SHOW - IN) * d, ticks = Math.max(1, Math.round(wait)); return n ? sounds(d, Array.from({ length: n }, (_, i) => [(IN * (i + 0.5)) / n, 'tick']), Array.from({ length: ticks }, (_, i) => [IN + ((SHOW - IN) * (i + 0.5)) / ticks, 'tick', -10]), [[SHOW + 0.03, 'pop']]) : []; },
  dur: 5,
  params: {
    choices: { type: 'string', default: '', meaning: 'two to four answers: `One | Three | Nine`' },
    answer: { type: 'number', default: 1, meaning: 'which one is right, counted from 1' },
    why: { type: 'string', default: '', meaning: 'a few words under the right answer when it shows' },
  },
  at(el, p, ctx) {
    const prm = ctx.params ?? {}, c = choicesOf(prm.choices), { W, H, em } = sizeOf(el), n = c.length;
    if (!W || !n) { el.replaceChildren(); return; }
    const q = clock(p, ctx), right = Math.min(n, Math.max(1, Math.round(Number(prm.answer ?? 1)) || 1)) - 1, show = inOut(clamp01((q - SHOW) / 0.07)), why = String(prm.why ?? '').trim(), R = Math.min(1.5 * em, H * 0.13), side = W > H * 1.5, col = side ? W - 2 * R - 1.4 * em : W, top = side ? 0 : 2 * R + 0.9 * em, gap = 0.4 * em, slim = col < 13 * em, rh = Math.min((slim ? 5 : 3.4) * em, (H - top - gap * (n - 1)) / n), over = Math.max(0, (H - top - n * (rh + gap) + gap) / 2), y0 = top + over, tx = Math.min(rh, slim ? 2.6 * em : 3.4 * em) * 0.95, shapes = [], texts = [];
    // in a narrow slot the others give their room to the right answer as it is shown, so the reason fits under it
    const open = slim && why ? show : 0, least = mixN(rh, Math.min(rh, 1.7 * em), open), most = mixN(rh, Math.min(n * rh - (n - 1) * least, 4.8 * em), open);
    c.forEach((t, i) => {
      const s = out3(turn(q, i, n, 0, IN, 0.3)); if (s <= 0) return;
      const hit = i === right, high = hit ? most : least, y = y0 + i * (least + gap) + (i > right ? most - least : 0) + high / 2 + (1 - s) * em, on = hit && show > 0;
      shapes.push({ d: box(0, y - high / 2, col, high, 0.4 * em), fill: 'surface', op: s });
      if (on) shapes.push({ d: box(0, y - high / 2, Math.max(em, col * show), high, 0.4 * em), fill: 'accent' });
      const lit = on && show > 0.6, role = lit ? 'accentInk' : show > 0.5 ? 'muted' : 'surfaceInk';
      texts.push({ text: 'ABCD'[i], x: tx * 0.52, y, face: 'display', role: lit ? 'accentInk' : show > 0.5 ? 'muted' : 'accent', op: s }, { text: lit && why && !slim ? `${t}: ${why}` : t, x: tx, y: lit && why && slim ? y - 1.1 * em : y, ax: 0, face: lit ? 'display' : 'text', role, max: col - tx - 0.4 * em, op: s });
      if (lit && why && slim) texts.push({ text: why, x: tx, y: y + 0.55 * em, ax: 0, role, max: col - tx - 0.3 * em });
    });
    const left = clamp01((SHOW - q) / (SHOW - IN)), rx = side ? W - R - 0.1 * em : W / 2, ry = side ? H / 2 : over + R + 0.1 * em, see = clamp01(q / 0.06);
    shapes.push({ d: circle(rx, ry, R * 0.9), stroke: 'hush', w: R * 0.16, op: see });
    if (left > 0.002) shapes.push({ d: left >= 1 ? circle(rx, ry, R * 0.9) : arc(rx, ry, R * 0.9, 1 - left, left), stroke: 'accent', w: R * 0.16, op: see });
    const secs = Math.ceil(left * (SHOW - IN) * (ctx.d || 5));
    texts.push({ text: q >= SHOW ? 'ABCD'[right] : String(secs), x: rx, y: ry, face: 'display', op: see });
    paint(el, { shapes, texts }, { name: 'guess', come: cameIn(q, ctx) });
  },
};
