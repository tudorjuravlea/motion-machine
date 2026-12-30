// entrances/loupe: look closer. A ring marks one spot of a picture, a round glass grows out of it to the side, joined to the
// spot by two lines, and in the glass that spot is seen large. The picture itself never moves, so the whole stays in view.
import { circle, clamp01, clock, inOut, line, mixN, out3, shapeNode, sounds } from '../../../runtime/kit/figure.js';
import { svgEl } from '../../../runtime/kit/diagram.js';

const num = (v, d, lo, hi) => { const n = Number(v); return Math.min(hi, Math.max(lo, v !== '' && v != null && Number.isFinite(n) ? n : d)); };
/** The two lines that touch both circles from outside: [[x0, y0, x1, y1], ...]; none when one holds the other. */
export function tangents(ax, ay, ar, bx, by, br) {
  const d = Math.hypot(bx - ax, by - ay); if (d <= Math.abs(br - ar) + 1e-6) return [];
  const a = Math.atan2(by - ay, bx - ax), o = Math.acos((ar - br) / d);
  return [1, -1].map((s) => { const c = Math.cos(a + s * o), n = Math.sin(a + s * o); return [ax + c * ar, ay + n * ar, bx + c * br, by + n * br]; });
}
/** Where the glass stands: in the corner farthest from the spot, whole inside the slot. */
export const glassAt = (x, y, R, W, H) => [x < W / 2 ? W - R : R, y < H / 2 ? H - R : R];

export default {
  name: 'loupe',
  group: 'entrances',
  contactsOf: (prm, { d }) => sounds(d, [[0.14, 'tick'], [0.34, 'open', -4], [0.62, 'pop']]),
  dur: 2.4,
  fragment: true,
  params: {
    spot: { type: 'string', default: '50, 50', meaning: 'the spot to look at, in per cent of the picture from its left and top: `62, 30`' },
    zoom: { type: 'number', default: 3, meaning: 'how much larger it is in the glass, 1.5 to 8' },
    size: { type: 'number', default: 0.42, meaning: 'the glass across, as a share of the slot\'s short side, 0.2 to 0.7' },
  },
  at(el, p, ctx) {
    const img = el.querySelector('img'), prm = ctx.params ?? {}, W = el.clientWidth, H = el.clientHeight, doc = el.ownerDocument; if (!img || !W || !img.naturalWidth) return;
    // the picture as it is drawn: whole inside the slot
    const s = Math.min(W / img.naturalWidth, H / img.naturalHeight), iw = img.naturalWidth * s, ih = img.naturalHeight * s, ix = (W - iw) / 2, iy = (H - ih) / 2, [a = 50, b = 50] = String(prm.spot ?? '').split(/[,;\s]+/).filter(Boolean).map(Number);
    Object.assign(img.style, { position: 'absolute', left: `${ix}px`, top: `${iy}px`, width: `${iw}px`, height: `${ih}px`, maxWidth: 'none', maxHeight: 'none' });
    if (doc.defaultView.getComputedStyle(el).position === 'static') el.style.position = 'relative';
    const q = clock(p, ctx), z = num(prm.zoom, 3, 1.5, 8), R = (Math.min(W, H) * num(prm.size, 0.42, 0.2, 0.7)) / 2, x = ix + (iw * num(a, 50, 0, 100)) / 100, y = iy + (ih * num(b, 50, 0, 100)) / 100, r = R / z, [gx, gy] = glassAt(x, y, R, W, H), look = out3(clamp01(q / 0.16)), go = inOut(clamp01((q - 0.26) / 0.36)), cx = mixN(x, gx, go), cy = mixN(y, gy, go), cr = mixN(r, R, go), zz = mixN(1, z, go), u = Math.min(W, H) / 100;
    if (look <= 0) return;
    const over = svgEl(doc, 'svg'); over.setAttribute('class', 'mm-loupe__lines'); over.setAttribute('width', String(W)); over.setAttribute('height', String(H)); over.setAttribute('aria-hidden', 'true');
    const put = (o) => { const e = shapeNode(doc, o, { id: 'loupe', n: 0 }); if (e) over.append(e); };
    if (go > 0.02) for (const t of tangents(x, y, r, cx, cy, cr)) { put({ d: line(...t), stroke: 'canvas', w: 0.9 * u, op: 0.8 }); put({ d: line(...t), stroke: 'accent', w: 0.45 * u }); }
    put({ d: circle(x, y, r * (1.5 - 0.5 * look)), stroke: 'canvas', w: 1.3 * u, op: look * 0.8 }); put({ d: circle(x, y, r * (1.5 - 0.5 * look)), stroke: 'accent', w: 0.7 * u, op: look });
    el.append(over);
    if (go <= 0) return;
    const glass = doc.createElement('div'), big = img.cloneNode(); glass.className = 'mm-loupe__glass';
    Object.assign(glass.style, { left: `${cx - cr}px`, top: `${cy - cr}px`, width: `${2 * cr}px`, height: `${2 * cr}px`, borderWidth: `${0.9 * u}px` });
    big.alt = ''; Object.assign(big.style, { left: `${cr - (x - ix) * zz - 0.9 * u}px`, top: `${cr - (y - iy) * zz - 0.9 * u}px`, width: `${iw * zz}px`, height: `${ih * zz}px` });
    glass.append(big); el.append(glass);
  },
};
