// ui/foil-card: a card tilts gently in the hand and a band of changing light, made of the brand's own roles with a fine
// texture in it, slides over its face; a small star of light rides the card's edge with the band.
import { elapsed, part, roomIn } from '../../../runtime/kit/ui.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const num = (v, d, lo, hi) => Math.min(hi, Math.max(lo, v !== '' && v != null && Number.isFinite(Number(v)) ? Number(v) : d));
const NS = 'http://www.w3.org/2000/svg';
const REST = 0.3;   // where across the card the band lies at rest

/** The card at share q of the beat: its two tilts (-1 to 1) and where the band stands across it (in card widths). */
export function poseAt(q, sweeps) {
  const env = Math.sin(Math.PI * clamp01(q)) ** 0.7, a = 2 * Math.PI * q * sweeps;
  const f = (q * sweeps + (REST + 0.5) / 2) % 1;
  return { ry: env * Math.sin(a), rx: env * 0.6 * Math.cos(a * 0.8 + 0.6), x: -0.5 + 2 * f };
}

// the kit's own emblem for a card without a picture: a rosette of turned ellipses
function rosette(into) {
  const doc = into.ownerDocument, svg = doc.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '-50 -50 100 100');
  const add = (tag, attrs) => { const n = doc.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); svg.append(n); };
  for (let i = 0; i < 18; i++) add('ellipse', { rx: 44, ry: 13, transform: `rotate(${i * 10})` });
  for (const r of [45.5, 48.5]) add('circle', { r });
  add('circle', { r: 11, class: 'mm-foil__heart' });
  into.append(svg);
}

export default {
  name: 'foil-card',
  group: 'ui',
  dur: 6,
  params: {
    title: { type: 'string', default: '', meaning: 'the card\'s main words; empty uses the slot text' },
    line: { type: 'string', default: '', meaning: 'a smaller line under the title' },
    mark: { type: 'string', default: '', meaning: 'a short word in the card\'s top corner' },
    tilt: { type: 'number', default: 11, meaning: 'how far the card tips, in degrees (0 to 18)' },
    sweeps: { type: 'number', default: 2, meaning: 'how many times the light crosses the card (1 to 4)' },
    shine: { type: 'number', default: 1, meaning: 'how strong the light is (0.3 to 1.5)' },
    texture: { type: 'enum(lines|dots|weave)', default: 'lines', meaning: 'the fine grain seen in the light' },
    size: { type: 'number', default: 1, meaning: 'the card\'s share of the room it stands in (0.5 to 1)' },
  },
  at(el, p, ctx) {
    const prm = ctx.params, title = String(prm.title || el.textContent.trim()), asset = el.dataset.asset;
    el.replaceChildren();
    roomIn(el);
    const root = part(el, 'mm-foil'), W = el.clientWidth, H = el.clientHeight;
    const cw = Math.min(W * 0.76, H * 0.9 / 1.38) * num(prm.size, 1, 0.5, 1), ch = cw * 1.38;
    const card = part(root, 'mm-foil__card');
    card.style.cssText = `width:${cw}px;height:${ch}px;font-size:${cw * 0.115}px`;
    const art = part(card, 'mm-foil__art');
    if (asset) {
      const img = el.ownerDocument.createElement('img');
      img.setAttribute('data-media', ''); img.alt = ''; img.src = asset;
      art.append(img);
      ctx.afterSettle?.(() => img.decode().catch(() => {}));
    } else rosette(art);

    const { ry, rx, x } = poseAt(ctx.d > 0 ? elapsed(p, ctx) / ctx.d : 1, Math.round(num(prm.sweeps, 2, 1, 4)));
    const shine = num(prm.shine, 1, 0.3, 1.5), tilt = num(prm.tilt, 11, 0, 18);
    const texture = ['dots', 'weave'].includes(prm.texture) ? prm.texture : 'lines';
    for (const [dx, wide, alpha] of [[0, 0.72, 1], [-0.52, 0.16, 0.65]]) {
      const band = part(card, 'mm-foil__band');
      band.dataset.texture = texture;
      band.style.cssText = `left:${((x + dx + ry * 0.06 - wide / 2) * cw).toFixed(2)}px;width:${(wide * cw).toFixed(2)}px;opacity:${Math.min(1, alpha * shine).toFixed(3)}`;
      // the light's colours change as the card turns
      band.style.setProperty('--mm-foil-shift', `${(ry * 24).toFixed(2)}%`);
      band.style.setProperty('--mm-foil-grain', `${Math.max(5, cw * 0.017).toFixed(2)}px`);
    }

    if (prm.mark) part(card, 'mm-foil__mark', String(prm.mark));
    const words = part(card, 'mm-foil__words');
    const head = part(words, 'mm-foil__title', title);
    if (prm.line) part(words, 'mm-foil__line', String(prm.line));
    for (let f = 1; head.scrollWidth > head.clientWidth + 1 && f > 0.55; f -= 0.08) head.style.fontSize = `${150 * f}%`;

    // the star sits on the top edge where the band meets it
    const star = part(card.parentElement, 'mm-foil__star'), sx = clamp01(x + 0.12), on = clamp01(1 - Math.abs(x - 0.38) / 0.62);
    const turn = `perspective(${(cw * 3.4).toFixed(0)}px) rotateX(${(rx * tilt).toFixed(3)}deg) rotateY(${(ry * tilt).toFixed(3)}deg)`;
    card.style.transform = `translate(-50%, -50%) ${turn}`;
    card.style.boxShadow = `${(-ry * cw * 0.05).toFixed(1)}px ${(cw * (0.07 + rx * 0.02)).toFixed(1)}px ${(cw * 0.16).toFixed(1)}px color-mix(in srgb, var(--mm-device-shade) 38%, transparent)`;
    const s = cw * 0.2 * (0.35 + 0.65 * on);
    star.style.cssText = `width:${s.toFixed(1)}px;height:${s.toFixed(1)}px;left:${(W / 2 + (sx - 0.5) * cw * Math.cos((ry * tilt * Math.PI) / 180)).toFixed(1)}px;top:${(H / 2 - ch / 2 - ry * 0).toFixed(1)}px;opacity:${(on * Math.min(1, shine)).toFixed(3)};transform:translate(-50%,-50%) rotate(${(x * 50).toFixed(2)}deg)`;
  },
};
