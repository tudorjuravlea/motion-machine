// ui/deck-shuffle: a small stack of cards. The front card slides out to one side while the stack leans the other way to make
// room, tips, slips in at the back, and the next card comes forward; once per card, so the deck ends as it began.
import { elapsed, listOf, part, roomIn } from '../../../runtime/kit/ui.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x) => { const t = clamp01(x); return t * t * t * (t * (t * 6 - 15) + 10); };
const num = (v, d, lo, hi) => Math.min(hi, Math.max(lo, v !== '' && v != null && Number.isFinite(Number(v)) ? Number(v) : d));
const mix = (a, b, k) => a + (b - a) * k;
const HOLD = 0.34;   // share of each card's turn that it is read in front

/** Where the card `k` places from the front lies, in card widths (x, y), its scale and its turn in degrees. */
export function placeOf(k, side, fan) {
  return { x: -side * 0.045 * k * fan, y: -0.085 * k, s: 1 - 0.05 * k, r: -side * 2.4 * k * fan };
}

export default {
  name: 'deck-shuffle',
  group: 'ui',
  dur: 7,
  params: {
    cards: { type: 'string', default: '', meaning: 'the words on each card, separated by |, two to five cards; empty uses the slot text' },
    notes: { type: 'string', default: '', meaning: 'a second, smaller line for each card, separated by |' },
    side: { type: 'enum(right|left)', default: 'right', meaning: 'the side the front card goes round' },
    fan: { type: 'number', default: 1, meaning: 'how much the cards behind are turned and stepped aside (0 to 2)' },
    size: { type: 'number', default: 1, meaning: 'the deck\'s share of the room it stands in (0.5 to 1)' },
    front: { type: 'enum(surface|accent)', default: 'surface', meaning: 'the colour of the cards: the surface role or the accent' },
  },
  at(el, p, ctx) {
    const prm = ctx.params, own = el.textContent.trim();
    const words = listOf(prm.cards || own).slice(0, 5), notes = listOf(prm.notes);
    el.replaceChildren();
    const n = words.length;
    if (!n) return;
    roomIn(el);
    const root = part(el, 'mm-deck'), W = el.clientWidth, H = el.clientHeight;
    const cw = Math.min(W / 2.15, H / 1.7) * num(prm.size, 1, 0.5, 1), ch = cw * 1.32;
    const side = prm.side === 'left' ? -1 : 1, fan = num(prm.fan, 1, 0, 2);
    root.dataset.front = prm.front === 'accent' ? 'accent' : 'surface';
    root.style.fontSize = `${cw * 0.125}px`;

    const t = elapsed(p, ctx), turn = n > 1 ? ctx.d / n : ctx.d, done = n > 1 ? Math.min(n - 1, Math.floor(t / turn)) : 0;
    const m = n > 1 ? clamp01((t / turn - done - HOLD) / (1 - HOLD)) : 0;
    const out = smooth(m / 0.5), back = smooth((m - 0.5) / 0.5), swing = m < 0.5 ? out : 1 - back;
    const lean = -side * cw * 0.53 * swing;

    words.forEach((word, i) => {
      const k = (i - done + n) % n, card = part(root, 'mm-deck__card');
      part(card, 'mm-deck__band');
      const body = part(card, 'mm-deck__body');
      const head = part(body, 'mm-deck__words', word);
      if (notes[i]) part(body, 'mm-deck__note', notes[i]);
      part(card, 'mm-deck__index', `${i + 1} / ${n}`);
      card.style.width = `${cw}px`; card.style.height = `${ch}px`;
      for (let f = 1; head.scrollWidth > head.clientWidth + 1 && f > 0.6; f -= 0.08) head.style.fontSize = `${132 * f}%`;

      let a = placeOf(k, side, fan), z = n - k, x = a.x * cw + lean, y = a.y * ch, s = a.s, r = a.r, tip = 0;
      if (k === 0 && m > 0) {
        const b = placeOf(n - 1, side, fan), e = smooth(m);
        x = mix(x, b.x * cw + lean, back) + side * cw * 1.13 * swing;
        y = mix(a.y, b.y, e) * ch - ch * 0.07 * Math.sin(Math.PI * m);
        s = mix(a.s, b.s, e) * (1 + 0.04 * Math.sin(Math.PI * m)); r = mix(a.r, b.r, e) + side * 9 * swing; tip = -side * 26 * swing;
        z = m < 0.5 ? n + 1 : 0;
      } else if (k > 0) {
        const b = placeOf(k - 1, side, fan), e = smooth((m - 0.34) / 0.66);
        x = mix(a.x, b.x, e) * cw + lean; y = mix(a.y, b.y, e) * ch; s = mix(a.s, b.s, e); r = mix(a.r, b.r, e);
      }
      const lift = k === 0 ? Math.sin(Math.PI * m) : 0;
      // the stack as a whole sits centred: half of its upward steps come back down
      y += ch * 0.0425 * (n - 1);
      card.style.zIndex = z;
      card.style.transform = `translate(-50%, -50%) translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) perspective(${(cw * 4).toFixed(0)}px) rotate(${r.toFixed(3)}deg) rotateY(${tip.toFixed(3)}deg) scale(${s.toFixed(4)})`;
      card.style.boxShadow = `0 ${(cw * (0.035 + 0.08 * lift)).toFixed(1)}px ${(cw * (0.09 + 0.12 * lift)).toFixed(1)}px color-mix(in srgb, var(--mm-device-shade) ${(30 + 6 * lift).toFixed(0)}%, transparent)`;
    });
  },
};
