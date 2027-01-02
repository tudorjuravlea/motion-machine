// ui/unroll: a certificate or a poster unrolls from a cylinder held at the top: the roll runs down, turning and getting
// thinner as the page gets longer, springs once at the end and stays as a small curl; then its seal is pressed on.
import { elapsed, part, roomIn } from '../../../runtime/kit/ui.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const num = (v, d, lo, hi) => Math.min(hi, Math.max(lo, v !== '' && v != null && Number.isFinite(Number(v)) ? Number(v) : d));
const f2 = (x) => x.toFixed(2);
const NS = 'http://www.w3.org/2000/svg';

/** How much of the page is out (0 to 1) `t` seconds in: it gathers speed, lands, and gives back a little twice. */
export function lengthAt(t, wait, time) {
  const u = clamp01((t - wait) / time), after = t - wait - time;
  if (after <= 0) return u * u * (1.9 - 0.9 * u);
  return 1 - 0.035 * Math.abs(Math.sin(after * 11)) * Math.exp(-after * 5.5);
}

/** The roll's radius when a share `out` of the page is paid out: the paper left on it has the area between the radii. */
export const radiusAt = (out, full, core) => Math.sqrt(core * core + (1 - clamp01(out)) * (full * full - core * core));

// one end of the roll: the paper's spiral, seen nearly from the side
function end(doc, turn) {
  const svg = doc.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '-50 -50 100 100'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('class', 'mm-unroll__end');
  const add = (tag, attrs) => { const n = doc.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); svg.append(n); };
  add('circle', { r: 48 });
  let d = '';
  for (let i = 0; i <= 90; i++) { const a = (i / 90) * Math.PI * 6, r = 6 + (38 * i) / 90; d += `${i ? 'L' : 'M'}${f2(r * Math.cos(a + turn))} ${f2(r * Math.sin(a + turn))}`; }
  add('path', { d });
  return svg;
}

export default {
  name: 'unroll',
  group: 'ui',
  dur: 4.5,
  params: {
    title: { type: 'string', default: '', meaning: 'the large words, a name or a poster\'s headline; empty uses the slot text' },
    kicker: { type: 'string', default: '', meaning: 'a short line over them' },
    line: { type: 'string', default: '', meaning: 'a line under them' },
    seal: { type: 'string', default: '', meaning: 'a short word in the round seal pressed on at the end; empty has no seal' },
    wait: { type: 'number', default: 0.4, meaning: 'seconds the roll waits before it is let go (0 to 2)' },
    time: { type: 'number', default: 1.9, meaning: 'seconds the page takes to unroll (0.8 to 3)' },
    roll: { type: 'number', default: 1, meaning: 'how thick the roll is at the start (0.5 to 1.5)' },
    size: { type: 'number', default: 1, meaning: 'the page\'s share of the room it stands in (0.5 to 1)' },
  },
  at(el, p, ctx) {
    const prm = ctx.params, title = String(prm.title || el.textContent.trim()), asset = el.dataset.asset, doc = el.ownerDocument;
    el.replaceChildren();
    roomIn(el);
    const root = part(el, 'mm-unroll'), W = el.clientWidth, H = el.clientHeight;
    const ph = Math.min(H * 0.86, (W * 0.86) / 0.74) * num(prm.size, 1, 0.5, 1), pw = ph * 0.74;
    const x0 = (W - pw) / 2, y0 = (H - ph) / 2;
    const t = elapsed(p, ctx), wait = num(prm.wait, 0.4, 0, 2), time = num(prm.time, 1.9, 0.8, 3);
    const full = ph * 0.085 * num(prm.roll, 1, 0.5, 1.5), core = ph * 0.022;
    const out = lengthAt(t, wait, time), r = radiusAt(out, full, core), edge = core * 0.5 + (ph - core * 0.5) * out;

    const page = part(root, 'mm-unroll__page');
    page.style.cssText = `left:${f2(x0)}px;top:${f2(y0)}px;width:${f2(pw)}px;height:${f2(ph)}px;font-size:${f2(pw * 0.06)}px;clip-path:inset(-20% -20% ${f2(ph - edge)}px -20%)`;
    const sheet = part(page, 'mm-unroll__sheet'), frame = part(sheet, 'mm-unroll__frame');
    if (asset) {
      const art = part(frame, 'mm-unroll__art'), img = doc.createElement('img');
      img.setAttribute('data-media', ''); img.alt = ''; img.src = asset; art.append(img);
      ctx.afterSettle?.(() => img.decode().catch(() => {}));
    }
    if (prm.kicker) part(frame, 'mm-unroll__kicker', String(prm.kicker));
    const head = part(frame, 'mm-unroll__title', title);
    part(frame, 'mm-unroll__rule');
    if (prm.line) part(frame, 'mm-unroll__line', String(prm.line));
    for (let f = 1; head.scrollWidth > head.clientWidth + 1 && f > 0.5; f -= 0.08) head.style.fontSize = `${220 * f}%`;
    if (prm.seal) {
      const room = part(frame, 'mm-unroll__sealroom'), seal = part(room, 'mm-unroll__seal');
      part(seal, 'mm-unroll__word', String(prm.seal));
      const pressed = clamp01((t - wait - time - 0.35) / 0.35), hit = pressed * pressed;
      seal.style.opacity = f2(clamp01(pressed * 2.5));
      seal.style.transform = `rotate(${f2(-9 - 16 * (1 - hit))}deg) scale(${f2(1 + 0.7 * (1 - hit) - 0.06 * Math.sin(Math.PI * clamp01((t - wait - time - 0.7) / 0.2)))})`;
    }
    // the rod the page hangs from
    const rod = part(root, 'mm-unroll__rod');
    rod.style.cssText = `left:${f2(x0 - pw * 0.04)}px;top:${f2(y0 - ph * 0.018)}px;width:${f2(pw * 1.08)}px;height:${f2(ph * 0.03)}px`;

    const roll = part(root, 'mm-unroll__roll'), cy = y0 + edge + r * 0.25, over = pw * 0.012;
    roll.style.cssText = `left:${f2(x0 - over)}px;top:${f2(cy - r)}px;width:${f2(pw + over * 2)}px;height:${f2(r * 2)}px`;
    const turn = (edge / ((full + core) / 2)) % (Math.PI * 2);
    part(roll, 'mm-unroll__body');
    for (const side of ['left', 'right']) {
      const cap = end(doc, side === 'left' ? turn : -turn);
      cap.style.cssText = `${side}:${f2(-r * 0.32)}px;width:${f2(r * 0.64)}px;height:${f2(r * 2)}px`;
      roll.append(cap);
    }
  },
};
