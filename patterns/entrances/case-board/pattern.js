// entrances/case-board: the wall of someone working something out: paper cards pinned a little crooked, each with a small drawing, a
// name and a note, and a thread pulled from pin to pin behind the cards until the picture is whole. One card is the answer, in the accent.
import { box, circle, clamp01, clock, inOut, list, out3, paint, poly, sizeOf, slotOf, sounds, turn } from '../../../runtime/kit/figure.js';
import { random } from '../../../runtime/kit/random.js';
import { FORMS } from '../../data/lineup/pattern.js';

export const MAX_CARDS = 6;
/** Cards written `person The buyer: never seen | house The shop`: an optional drawing (a form of `data/lineup`), a name, a note. */
export const cardsOf = (text) => list(text).map((r) => { const m = /^(\w+)\s+(.+)$/.exec(r), form = m && FORMS[m[1]] ? m[1] : null, rest = form ? m[2] : r, at = rest.indexOf(':'); return { form, name: (at < 0 ? rest : rest.slice(0, at)).trim(), note: at < 0 ? '' : rest.slice(at + 1).trim() }; }).slice(0, MAX_CARDS);
/** Threads written `1-2, 2-4`; none given ties each card to the next. */
export const threadsOf = (text, n) => { const v = [...String(text ?? '').matchAll(/(\d+)\s*-\s*(\d+)/g)].map((m) => [m[1] - 1, m[2] - 1]).filter(([a, b]) => a !== b && a >= 0 && b >= 0 && a < n && b < n); return v.length ? v : Array.from({ length: n - 1 }, (_, i) => [i, i + 1]); };
/** The middles of n cards in a room W by H and the size they may have: rows that fill the shape of the frame, set off from each other. */
export function wall(n, W, H) {
  let best = null;
  for (let c = 1; c <= n; c++) { const r = Math.ceil(n / c), h = Math.min((H / r) * 0.84, (W / c) * 0.81), w = Math.min((W / c) * 0.84, h * 1.35); if (!best || w * h > best.w * best.h) best = { c, r, w, h }; }
  const { c, r, w, h } = best, at = [];
  for (let i = 0; i < n; i++) { const y = Math.floor(i / c), inRow = Math.min(c, n - y * c), x = i % c, turned = y % 2 ? inRow - 1 - x : x; at.push([(W * (turned + 0.5)) / inRow, (H * (y + 0.5)) / r + (inRow > 1 ? (turned % 2 ? 1 : -1) * (H / r - h) * 0.22 : 0)]); }
  return { w, h, at };
}

export default {
  name: 'case-board',
  group: 'entrances',
  // what is heard: each card as it is pinned, then each pull of the thread
  contactsOf: (prm, { d }) => { const n = cardsOf(prm?.cards).length, m = n ? threadsOf(prm.threads, n).length : 0; return sounds(d, Array.from({ length: n }, (_, i) => { const s = slotOf(i, n, 0, 0.55, 0.55); return [s.from + s.each * 0.45, 'tap', -3]; }), Array.from({ length: m }, (_, i) => [slotOf(i, m, 0.5, 0.98, 0.15).from + 0.01, 'slide', -7])); },
  dur: 3.2,
  params: {
    cards: { type: 'string', default: '', meaning: 'what is pinned: `person The buyer: never seen | house The shop: shut at noon`; an optional drawing (block, tower, peak, person, ball, tree, house), a name, a note, up to six' },
    threads: { type: 'string', default: '', meaning: 'which cards are tied together, in the order the thread is pulled: `1-2, 2-4`; empty ties each to the next' },
    pick: { type: 'number', default: 0, meaning: 'the card that is the answer, in the accent, counted from 1; 0 for none' },
    crooked: { type: 'number', default: 1, meaning: 'how crooked the cards hang, 0 (straight) to 2' },
  },
  at(el, p, ctx) {
    const prm = ctx.params ?? {}, cards = cardsOf(prm.cards), n = cards.length, { W, H, u } = sizeOf(el);
    if (!W || !n) { el.replaceChildren(); return; }
    const q = clock(p, ctx), pick = Math.round(Number(prm.pick ?? 0)) - 1, { w, h, at } = wall(n, W, H), rnd = random(n * 7 + 3), shapes = [], texts = [], pins = at.map(([x, y]) => [x, y - h * 0.46]), crooked = Math.min(2, Math.max(0, Number(prm.crooked ?? 1)));
    // the thread runs behind the cards, so it never crosses a word
    const ties = threadsOf(prm.threads, n);
    ties.forEach(([a, b], i) => { const k = q >= 1 ? 1 : inOut(turn(q, i, ties.length, 0.5, 0.98, 0.15)), A = pins[a], B = pins[b], sag = 2 * u; shapes.push({ d: `M${A[0].toFixed(2)} ${A[1].toFixed(2)}Q${((A[0] + B[0]) / 2).toFixed(2)} ${((A[1] + B[1]) / 2 + sag).toFixed(2)} ${B[0].toFixed(2)} ${B[1].toFixed(2)}`, stroke: 'accent', w: 0.55 * u, draw: k, cast: true }); });
    cards.forEach((c, i) => {
      const tilt = (rnd() - 0.5) * 7 * crooked, k = turn(q, i, n, 0, 0.55, 0.55), e = out3(k), [cx, cy] = at[i], hero = i === pick, drop = (1 - e) * 5 * u, pin = pins[i], rad = (tilt * Math.PI) / 180, place = (x, y) => [pin[0] + (x - pin[0]) * Math.cos(rad) - (y - pin[1]) * Math.sin(rad), pin[1] + (x - pin[0]) * Math.sin(rad) + (y - pin[1]) * Math.cos(rad) - drop];
      if (k <= 0) return;
      const x0 = cx - w / 2, y0 = cy - h / 2, ph = c.form ? h * 0.52 : 0, ink = hero ? 'accentInk' : 'surfaceInk', kids = [{ d: box(x0, y0, w, h), fill: hero ? 'accent' : 'surface' }];
      if (c.form) { const m = w * 0.07, f = FORMS[c.form], s = Math.min(ph * 0.74, (w * 0.7) / f.w), base = y0 + m + ph; kids.push({ d: box(x0 + m, y0 + m, w - 2 * m, ph), fill: 'canvas' }, { clip: box(x0 + m, y0 + m, w - 2 * m, ph), kids: [{ d: f.d((a) => cx + a * s, (b) => base - b * s, s), fill: 'ink' }] }); }
      shapes.push({ kids: [{ kids, cast: true }], op: clamp01(k * 3), m: `translate(0 ${(-drop).toFixed(2)}) rotate(${tilt.toFixed(3)} ${pin[0].toFixed(2)} ${pin[1].toFixed(2)})` });
      const from = y0 + (c.form ? ph + w * 0.07 : h * 0.12), low = y0 + h, mid = (from + low) / 2, t = clamp01(k * 3 - 1.4);
      const [nx, ny] = place(cx, c.note ? mid : mid), [tx, ty] = place(cx, mid + 0.6 * u);
      texts.push({ text: c.name, x: nx, y: c.note ? ny : ny, ay: c.note ? 1 : 0.5, face: 'display', role: ink, max: w * 0.9, rot: tilt, op: t });
      if (c.note) texts.push({ text: c.note, x: tx, y: ty, ay: 0, role: ink, max: w * 0.9, rot: tilt, op: t });
    });
    pins.forEach((c, i) => { const k = clamp01(turn(q, i, n, 0, 0.55, 0.55) * 3 - 2); if (k > 0) shapes.push({ d: circle(...c, 1.35 * u * k), fill: 'ink' }, { d: circle(c[0] - 0.4 * u, c[1] - 0.4 * u, 0.4 * u * k), fill: 'canvas' }); });
    paint(el, { shapes, texts }, { name: 'case-board' });
  },
};
