// exits/shred: a row or card is drawn down into a slot that opens under it, and comes out below as thin strips that curl,
// hang for a moment and drop away one by one. A bare line of words first gets a card to stand on. The first frame is the
// plain element; the last is the empty place.
import { takeCard } from '../../../runtime/kit/cardcopy.js';
import { linearOf } from '../../../runtime/kit/lift.js';
import { random, hash } from '../../../runtime/kit/random.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const num = (v, d, lo, hi) => Math.min(hi, Math.max(lo, v !== '' && v != null && Number.isFinite(Number(v)) ? Number(v) : d));
const f2 = (x) => x.toFixed(2);
const SEG = 7;   // pieces each strip bends in

export default {
  name: 'shred',
  group: 'exits',
  dur: 2.8,
  params: {
    strips: { type: 'number', default: 12, meaning: 'how many strips it comes out as (6 to 20)' },
    curl: { type: 'number', default: 1, meaning: 'how much the strips curl (0 to 2)' },
    drop: { type: 'number', default: 1, meaning: 'how far the strips fall before they are gone (0.3 to 2)' },
    slot: { type: 'enum(line|accent|muted)', default: 'accent', meaning: 'the colour role of the slot\'s lip' },
    seed: { type: 'number', default: 1, meaning: 'which way each strip curls and falls (0 to 99)' },
  },
  at(el, p, ctx) {
    if (p <= 0) return;
    if (p >= 1) { el.style.visibility = 'hidden'; return; }
    const q = linearOf(ctx, p), prm = ctx.params ?? {};
    if (q <= 0) return;
    const { box: { x: bx, y: by, w, h }, copy, em } = takeCard(el, { pad: [0.35, 0.12], plate: 'mm-shred__plate' });
    const doc = el.ownerDocument, N = Math.round(num(prm.strips, 12, 6, 20)), curl = num(prm.curl, 1, 0, 2), fallFar = num(prm.drop, 1, 0.3, 2);
    const rnd = random(hash(`shred:${num(prm.seed, 1, 0, 99)}`));
    const barH = Math.max(14, Math.min(h * 0.16, em * 0.4)), gap = barH * 0.7, mouth = by + h + gap;
    const plate = smooth(q / 0.1), feed = clamp01((q - 0.14) / 0.5), travel = h + gap;
    // a motor's pull: even, with a small catch at every tooth
    const s = travel * clamp01(feed - Math.sin(feed * Math.PI * 14) / (Math.PI * 22));
    const out = Math.max(0, Math.min(h, s - gap));

    if (out < h) {
      const whole = copy(plate);
      whole.style.transform = `translateY(${f2(s)}px)`;
      el.append(whole);
      // clipped at the slot's mouth, in the copy's own coordinates
      whole.style.clipPath = `inset(-100px -100px ${f2(Math.max(-100, el.offsetHeight - (mouth - s)))}px -100px)`;
    }

    if (out > 0) {
      const exit = mouth + barH * 0.5, wide = w / N, ds = out / SEG;
      for (let i = 0; i < N; i++) {
        const r = [rnd(), rnd(), rnd(), rnd()];
        const loose = clamp01((q - 0.66 - r[0] * 0.12) / 0.22), fade = 1 - smooth((loose - 0.45) / 0.55);
        if (fade <= 0) continue;
        const bend = (r[1] < 0.5 ? -1 : 1) * (0.35 + 0.65 * r[2]) * curl * 1.5;
        const off = (i - (N - 1) / 2) / N, x0 = bx + wide * i;
        let px = x0 + wide / 2, py = exit;
        const fx = off * loose * w * 0.1 + (r[3] - 0.5) * loose * em, fy = loose * loose * (h + em * 2) * fallFar, turn = (r[3] - 0.5) * 1.3 * loose;
        const strip = doc.createElement('div');
        strip.setAttribute('aria-hidden', 'true');
        strip.style.cssText = `position:absolute;left:0;top:0;width:${el.offsetWidth}px;height:${el.offsetHeight}px;pointer-events:none;opacity:${fade.toFixed(3)};transform-origin:${f2(x0 + wide / 2)}px ${f2(exit)}px;transform:translate(${f2(fx)}px,${f2(fy)}px) rotate(${turn.toFixed(4)}rad);filter:drop-shadow(var(--mm-space-0) 0 0 color-mix(in srgb, var(--mm-color-muted) 34%, transparent))`;
        el.append(strip);
        for (let j = 0; j < SEG; j++) {
          // the far end, out longest, is the most curled
          const d = (j + 0.5) * ds, a = bend * ((d + h - out) / h) * (d / h) + off * 0.12 * (d / h);
          const top = by + h - out + j * ds, piece = copy(plate);
          piece.style.clipPath = `inset(${f2(top - 0.6)}px ${f2(el.offsetWidth - x0 - wide * 0.9)}px ${f2(el.offsetHeight - top - ds - 0.6)}px ${f2(x0)}px)`;
          piece.style.transformOrigin = `${f2(x0 + wide / 2)}px ${f2(top)}px`;
          piece.style.transform = `translate(${f2(px - x0 - wide / 2)}px,${f2(py - top)}px) rotate(${(-a).toFixed(4)}rad)`;
          // a strip turned towards or away from the light
          piece.style.filter = `brightness(${(1 - 0.22 * Math.abs(Math.sin(a * 1.4))).toFixed(3)})`;
          strip.append(piece);
          px += Math.sin(a) * ds; py += Math.cos(a) * ds;
        }
      }
    }

    // the slot: it opens as the card gets its footing, shudders while it eats, and closes once the strips are loose
    const open = smooth(q / 0.12) * (1 - smooth((q - 0.84) / 0.14));
    const bar = doc.createElement('div');
    bar.className = 'mm-shred__slot';
    bar.dataset.lip = ['line', 'muted'].includes(prm.slot) ? prm.slot : 'accent';
    const shake = feed > 0 && feed < 1 ? Math.sin(q * 190) * em * 0.012 : 0;
    bar.style.cssText = `left:${f2(bx - barH)}px;top:${f2(mouth - barH * 0.1)}px;width:${f2(w + barH * 2)}px;height:${f2(barH)}px;opacity:${Math.min(1, open * 1.6).toFixed(3)};transform:translateX(${f2(shake)}px) scaleX(${(0.3 + 0.7 * open).toFixed(3)})`;
    el.append(bar);
  },
};
