// data/objection: a claim, what people say against it, and the answer. Three cards that come one after another, each lying a
// little over the last; the answer wears the accent and the objection steps back but stays readable.
import { box, cameIn, clamp01, clock, list, out3, paint, sizeOf, sounds } from '../../../runtime/kit/figure.js';

const WHEN = [0, 0.32, 0.66];

export default {
  name: 'objection',
  group: 'data',
  contactsOf: (prm, { d }) => sounds(d, [prm?.claim, prm?.but, prm?.answer].map((t, i) => (String(t ?? '').trim() ? [WHEN[i] + 0.05, i === 2 ? 'pop' : 'slide', i === 2 ? undefined : -4] : null)).filter(Boolean)),
  dur: 5,
  params: {
    claim: { type: 'string', default: '', meaning: 'what is claimed, in a few words' },
    but: { type: 'string', default: '', meaning: 'what is said against it, fairly' },
    answer: { type: 'string', default: '', meaning: 'the answer' },
    names: { type: 'string', default: 'The claim | But | So', meaning: 'the small names over the three cards' },
  },
  at(el, p, ctx) {
    const prm = ctx.params ?? {}, { W, H, em } = sizeOf(el), said = [prm.claim, prm.but, prm.answer].map((t) => String(t ?? '').trim()), names = list(prm.names ?? 'The claim | But | So');
    if (!W || !said.some(Boolean)) { el.replaceChildren(); return; }
    const q = clock(p, ctx), low = H < 10.5 * em, tight = H < 7.6 * em, lap = (low ? 0.1 : 0.5) * em, h = Math.min(5.2 * em, (H + 2 * lap) / 3), step = h - lap, y0 = Math.max(0, (H - 3 * h + 2 * lap) / 2), inset = W * 0.05, shapes = [], texts = [];
    said.forEach((t, i) => {
      const s = out3(clamp01((q - WHEN[i]) / 0.14)); if (!t || s <= 0) return;
      const x = i * inset, w = W - 2 * inset, y = y0 + i * step + (1 - s) * 1.6 * em, tone = i === 2 ? 'accent' : 'surface', ink = i === 2 ? 'accentInk' : 'surfaceInk';
      shapes.push({ kids: [{ d: box(x, y, w, h, 0.5 * em), fill: tone }], cast: true, op: s });
      // too low for two rows a card: the words alone, in the middle of it
      if (tight) { texts.push({ text: t, x: x + 0.9 * em, y: y + h / 2, ax: 0, face: i === 1 ? 'text' : 'display', role: ink, max: w - 1.8 * em, op: s }); return; }
      texts.push({ text: names[i] ?? '', x: x + 0.9 * em, y: y + (low ? 0.8 : 1.05) * em, ax: 0, face: 'mono', role: ink, op: s }, { text: t, x: x + 0.9 * em, y: y + (low ? 1.3 : 1.75) * em, ax: 0, ay: 0, face: i === 1 ? 'text' : 'display', role: ink, max: w - 1.8 * em, op: s });
    });
    paint(el, { shapes, texts }, { name: 'objection', come: cameIn(q, ctx) });
  },
};
