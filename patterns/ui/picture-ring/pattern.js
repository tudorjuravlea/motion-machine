// ui/picture-ring: pictures stand on a ring that turns one place at a time: the one in front is large and clear with its
// name under it, the others go round behind, smaller, higher, dimmer and a little soft, each over its own shadow.
import { elapsed, feel, listOf, part, roomIn } from '../../../runtime/kit/ui.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const num = (v, d, lo, hi) => Math.min(hi, Math.max(lo, v !== '' && v != null && Number.isFinite(Number(v)) ? Number(v) : d));
const f2 = (x) => x.toFixed(2);
const NS = 'http://www.w3.org/2000/svg';

/** How many places the ring has turned `t` seconds into a beat of `d`: `steps` turns, each after its picture has been looked at. */
export function turnedAt(t, d, steps) {
  if (steps < 1) return 0;
  const each = (d - 0.6) / steps;
  let pos = 0;
  for (let i = 0; i < steps; i++) pos += Math.min(1, feel(t - each * i - each * 0.42, 'panel', true));
  return pos;
}

// the kit's own plates, for a ring without pictures: six flat compositions in three roles
const PLATES = [
  [['circle', 'b', { cx: 68, cy: 34, r: 16 }], ['path', 'a', { d: 'M0 100 V72 Q28 40 56 72 T100 62 V100 Z' }], ['path', 'c', { d: 'M0 100 V88 Q40 66 100 90 V100 Z' }]],
  [['circle', 'a', { cx: 50, cy: 100, r: 62 }], ['circle', 'c', { cx: 50, cy: 100, r: 42 }], ['circle', 'b', { cx: 50, cy: 100, r: 22 }]],
  [['rect', 'c', { x: 16, y: 52, width: 18, height: 48 }], ['rect', 'a', { x: 41, y: 30, width: 18, height: 70 }], ['rect', 'b', { x: 66, y: 16, width: 18, height: 84 }]],
  [['path', 'a', { d: 'M0 0 H100 L0 100 Z' }], ['circle', 'b', { cx: 62, cy: 62, r: 24 }], ['circle', 'c', { cx: 30, cy: 30, r: 11 }]],
  [['path', 'c', { d: 'M50 12 L90 82 H10 Z' }], ['circle', 'a', { cx: 50, cy: 62, r: 24 }], ['rect', 'b', { x: 10, y: 82, width: 80, height: 6 }]],
  [['rect', 'a', { x: 12, y: 12, width: 36, height: 36, rx: 18 }], ['rect', 'c', { x: 52, y: 12, width: 36, height: 36 }], ['rect', 'b', { x: 12, y: 52, width: 36, height: 36 }], ['rect', 'a', { x: 52, y: 52, width: 36, height: 36, rx: 18 }]],
];
function plate(into, i) {
  const doc = into.ownerDocument, svg = doc.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  for (const [tag, tone, attrs] of PLATES[i % PLATES.length]) {
    const n = doc.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    n.setAttribute('class', `mm-ring__${tone}`);
    svg.append(n);
  }
  into.append(svg);
}

export default {
  name: 'picture-ring',
  group: 'ui',
  dur: 8,
  params: {
    words: { type: 'string', default: '', meaning: 'a name for each picture, separated by |; empty uses the slot text' },
    pictures: { type: 'string', default: '', meaning: 'picture files, separated by |, three to eight; empty draws plain plates' },
    turns: { type: 'number', default: 0, meaning: 'how many places the ring turns; 0 goes all the way round (0 to 16)' },
    rise: { type: 'number', default: 1, meaning: 'how much higher the far side stands, as if seen from above (0 to 2)' },
    dim: { type: 'number', default: 1, meaning: 'how much the far pictures fade and soften (0 to 1.4)' },
    size: { type: 'number', default: 1, meaning: 'the ring\'s share of the room it stands in (0.5 to 1)' },
  },
  at(el, p, ctx) {
    const prm = ctx.params, doc = el.ownerDocument;
    const words = listOf(prm.words || el.textContent.trim()), pictures = listOf(prm.pictures || el.dataset.asset);
    el.replaceChildren();
    const n = Math.min(8, Math.max(3, pictures.length || words.length));
    roomIn(el);
    const root = part(el, 'mm-ring'), W = el.clientWidth, H = el.clientHeight;
    const size = num(prm.size, 1, 0.5, 1), cw = Math.min(W * 0.42, H * 0.48) * size, ch = cw * 1.08;
    const rx = Math.min(W * 0.5 * size - cw * 0.3, cw * 1.12), rise = ch * 0.56 * num(prm.rise, 1, 0, 2), dim = num(prm.dim, 1, 0, 1.4);
    const turns = Math.round(num(prm.turns, 0, 0, 16)) || n;
    const pos = turnedAt(elapsed(p, ctx), ctx.d, turns);
    const cx = W / 2, above = rise + ch * 0.22, cy = (H - above - ch / 2 - cw * 0.45) / 2 + above;
    root.style.fontSize = `${f2(cw * 0.105)}px`;

    // the ring itself, drawn on the floor the pictures stand on
    const floor = part(root, 'mm-ring__floor');
    floor.style.cssText = `left:${f2(cx - rx)}px;top:${f2(cy - rise + ch * 0.21)}px;width:${f2(rx * 2)}px;height:${f2(rise + ch * 0.29)}px`;

    const loads = [];
    for (let i = 0; i < n; i++) {
      const a = ((i - pos) * 2 * Math.PI) / n, z = Math.cos(a), far = (1 - z) / 2, s = 1 / (1 + far * 1.35);
      const x = cx + Math.sin(a) * rx, y = cy - far * rise, depth = Math.round((z + 1) * 500);
      const shadow = part(root, 'mm-ring__shadow');
      shadow.style.cssText = `left:${f2(x - cw * s * 0.48)}px;top:${f2(y + ch * s * 0.5 - cw * s * 0.03)}px;width:${f2(cw * s * 0.96)}px;height:${f2(cw * s * 0.13)}px;z-index:${depth}`;
      const card = part(root, 'mm-ring__card');
      card.style.cssText = `left:${f2(x - cw / 2)}px;top:${f2(y - ch / 2)}px;width:${f2(cw)}px;height:${f2(ch)}px;z-index:${depth + 1};transform:perspective(${f2(cw * 3)}px) scale(${s.toFixed(4)}) rotateY(${f2(-Math.sin(a) * 26)}deg);filter:blur(${f2(far * far * dim * cw * 0.008)}px)`;
      const face = part(card, 'mm-ring__face');
      if (pictures[i % pictures.length]) {
        const img = doc.createElement('img');
        img.setAttribute('data-media', ''); img.alt = ''; img.src = pictures[i % pictures.length]; face.append(img); loads.push(img);
      } else plate(face, i);
      // dimmer by a veil of the ground, never by seeing through one picture to the next
      part(card, 'mm-ring__veil').style.opacity = f2(Math.min(0.82, far * 0.72 * dim));
    }
    if (loads.length) ctx.afterSettle?.(() => Promise.all(loads.map((img) => img.decode().catch(() => {}))));

    // one name at a time: the old one is gone before the next comes
    const near = Math.round(pos), name = words[near % n] ?? '';
    const caption = part(root, 'mm-ring__name', name);
    caption.style.top = `${f2(cy + ch * 0.5 + cw * 0.16)}px`;
    caption.style.opacity = f2(clamp01(1 - (Math.abs(pos - near) - 0.08) * 3.4));
    const dots = part(root, 'mm-ring__dots');
    dots.style.top = `${f2(cy + ch * 0.5 + cw * 0.36)}px`;
    for (let i = 0; i < n; i++) if (near % n === i) part(dots, 'mm-ring__dot').dataset.on = ''; else part(dots, 'mm-ring__dot');
  },
};
