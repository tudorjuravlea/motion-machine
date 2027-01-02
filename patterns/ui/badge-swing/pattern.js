// ui/badge-swing: a name badge drops on its strap, is caught with a small bounce and swings to rest like a pendulum: the
// strap hangs loose while it falls and bows as it swings, and the card lags a little behind, twisting on its clip.
import { elapsed, part, roomIn } from '../../../runtime/kit/ui.js';
import { graphemesOf } from '../../../runtime/kit/split.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const num = (v, d, lo, hi) => Math.min(hi, Math.max(lo, v !== '' && v != null && Number.isFinite(Number(v)) ? Number(v) : d));
const f2 = (x) => x.toFixed(2);
const NS = 'http://www.w3.org/2000/svg';
const FALL = 0.5;   // seconds from the peg to the end of the strap

/** How far down the strap the clip is (1 taut), `t` seconds after the badge is let go. */
export function dropAt(t) {
  if (t <= 0) return 0.16;
  if (t < FALL) return 0.16 + 0.84 * (t / FALL) ** 2;
  const a = t - FALL;
  return 1 - 0.07 * Math.abs(Math.sin(a * 12)) * Math.exp(-a * 6);
}

/** The swing's angle in degrees: a damped pendulum, `period` seconds a swing, losing half its width every `half` seconds. */
export const swingAt = (t, from, period, half) => from * Math.cos((2 * Math.PI * Math.max(0, t)) / period) * 0.5 ** (Math.max(0, t) / half);

export default {
  name: 'badge-swing',
  group: 'ui',
  dur: 5,
  params: {
    name: { type: 'string', default: '', meaning: 'the large words on the badge; empty uses the slot text' },
    role: { type: 'string', default: '', meaning: 'a smaller line under the name' },
    mark: { type: 'string', default: '', meaning: 'the words across the top of the badge' },
    strap: { type: 'string', default: '', meaning: 'words printed along the strap; empty repeats the mark' },
    swing: { type: 'number', default: 20, meaning: 'how far to one side it starts, in degrees (0 to 30)' },
    calm: { type: 'number', default: 0.9, meaning: 'seconds for the swing to lose half its width (0.4 to 2)' },
    size: { type: 'number', default: 1, meaning: 'the badge\'s share of the room it stands in (0.5 to 1)' },
  },
  at(el, p, ctx) {
    const prm = ctx.params, name = String(prm.name || el.textContent.trim()), asset = el.dataset.asset, doc = el.ownerDocument;
    el.replaceChildren();
    roomIn(el);
    const root = part(el, 'mm-badge'), W = el.clientWidth, H = el.clientHeight, size = num(prm.size, 1, 0.5, 1);
    const bw = Math.min(W * 0.55, H * 0.6 / 1.36) * size, bh = bw * 1.36, L = Math.max(bw * 0.35, Math.min(H * 0.92 - bh, bw * 0.95));
    const ax = W / 2, ay = Math.max(bw * 0.05, (H - L - bh - bw * 0.1) / 2), t = elapsed(p, ctx) - 0.15;

    const from = num(prm.swing, 20, 0, 30), calm = num(prm.calm, 0.9, 0.4, 2), period = 1.5;
    // the swing is over by the end of the beat, whatever `calm` asks
    const quiet = 1 - smooth((t + 0.15 - ctx.d * 0.7) / (ctx.d * 0.3));
    const angle = swingAt(t - FALL * 0.4, from, period, calm) * quiet;
    const lag = swingAt(t - FALL * 0.4 - 0.16, from, period, calm) * quiet - angle;
    const fall = dropAt(t), len = L * fall, rad = (angle * Math.PI) / 180;
    const cx = ax + Math.sin(rad) * len, cy = ay + Math.cos(rad) * len;
    const seen = smooth((t + 0.15) / 0.14);

    // the strap: two bands from the peg to the clip, loose while it falls, bowed by the swing
    const svg = doc.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'mm-badge__strap'); svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('width', W); svg.setAttribute('height', H); svg.style.opacity = f2(seen);
    root.append(svg);
    const add = (tag, attrs) => { const n = doc.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); svg.append(n); return n; };
    const slack = (1 - Math.min(1, fall)) * L * 0.28, bow = (lag * Math.PI) / 180 * L * 0.9, wide = bw * 0.1;
    const words = String(prm.strap || prm.mark || '').trim(), id = `mm-badge-${el.closest('[data-scene]')?.dataset.scene ?? 's'}-${el.dataset.slot ?? ''}`;
    for (const side of [-1, 1]) {
      const sx = ax + side * bw * 0.2, mx = (sx + cx) / 2 + side * slack + bow, my = (ay + cy) / 2 + slack * 0.3;
      const d = `M${f2(sx)} ${f2(ay)} Q${f2(mx)} ${f2(my)} ${f2(cx + side * bw * 0.02)} ${f2(cy)}`;
      add('path', { d, class: 'mm-badge__band', 'stroke-width': f2(wide), id: `${id}-${side}` });
      if (words) {
        const text = add('text', { class: 'mm-badge__print', 'font-size': f2(wide * 0.55), dy: f2(wide * 0.19), 'data-micro': '' });
        const tp = doc.createElementNS(NS, 'textPath');
        tp.setAttribute('href', `#${id}-${side}`);
        tp.setAttribute('startOffset', side < 0 ? '12%' : '20%');
        tp.textContent = Array(Math.max(1, Math.floor(40 / (graphemesOf(words).length + 3)))).fill(words).join('  ·  ');
        text.append(tp);
      }
    }
    for (const side of [-1, 1]) add('circle', { cx: f2(ax + side * bw * 0.2), cy: f2(ay), r: f2(wide * 0.62), class: 'mm-badge__peg' });

    const card = part(root, 'mm-badge__card');
    const tilt = angle * 0.8 - lag * 0.9, twist = 34 * Math.sin(Math.max(0, t) * 5.2) * 0.5 ** (Math.max(0, t) / (calm * 0.8)) * quiet * (from / 20);
    card.style.cssText = `left:${f2(cx - bw / 2)}px;top:${f2(cy + bw * 0.07)}px;width:${f2(bw)}px;height:${f2(bh)}px;font-size:${f2(bw * 0.085)}px;opacity:${f2(seen)};transform-origin:50% ${f2(-bw * 0.07)}px;transform:perspective(${f2(bw * 4)}px) rotate(${f2(-tilt)}deg) rotateY(${f2(twist)}deg)`;
    part(card, 'mm-badge__clip');
    const face = part(card, 'mm-badge__face');
    part(face, 'mm-badge__top', String(prm.mark ?? ''));
    const photo = part(face, 'mm-badge__photo');
    if (asset) {
      const img = doc.createElement('img');
      img.setAttribute('data-media', ''); img.alt = ''; img.src = asset; photo.append(img);
      ctx.afterSettle?.(() => img.decode().catch(() => {}));
    } else part(photo, 'mm-badge__initials', name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => graphemesOf(w)[0].toUpperCase()).join(''));
    const head = part(face, 'mm-badge__name', name);
    if (prm.role) part(face, 'mm-badge__role', String(prm.role));
    for (let f = 1; head.scrollWidth > head.clientWidth + 1 && f > 0.55; f -= 0.08) head.style.fontSize = `${160 * f}%`;
  },
};
