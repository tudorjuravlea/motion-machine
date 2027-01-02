// text/melt: words melt into each other like drops of one liquid, letter by letter from left to right: each
// letter softens, runs together with the one that takes its place and sharpens as it, a thin drop sagging from
// the front of the wave. The rest of the line stays readable, and between changes it is the plain, crisp text.
import { hash, random } from '../../../runtime/kit/random.js';
import { clamp01, smooth, linear, lettersOf, stamp, phrases } from '../../../runtime/kit/letters.js';

const NS = 'http://www.w3.org/2000/svg';
const params = {
  sep: { type: 'string', default: '|', meaning: 'what separates the words in the beat text' },
  seconds: { type: 'number', default: 5, meaning: 'length of the whole run in seconds (1 to 20)' },
  change: { type: 'number', default: 0.7, meaning: 'share of each turn spent melting (0.3 to 0.9)' },
  soft: { type: 'number', default: 1, meaning: 'how soft the liquid gets at its softest (0.3 to 2)' },
  drips: { type: 'number', default: 2, meaning: 'thin drops that sag from the melting letters (0 to 2)' },
};
const DEFAULTS = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.default]));
const num = (v, lo, hi) => Math.min(hi, Math.max(lo, Number(v) || 0));
const WIDE = 0.3;   // the share of the change one letter takes, so most of the line is sharp at any instant

// blur, then steepen the alpha round one half: that keeps an edge where it was, so stems keep their weight, and
// soft shapes that touch join like drops. At slope 1 it is only the blur.
function goo(doc, id, sigma, slope) {
  const svg = doc.createElementNS(NS, 'svg'), f = doc.createElementNS(NS, 'filter');
  const set = (n, o) => { for (const [k, v] of Object.entries(o)) n.setAttribute(k, String(v)); return n; };
  set(svg, { width: 0, height: 0, 'aria-hidden': 'true' }).style.position = 'absolute';
  set(f, { id, x: '-30%', y: '-80%', width: '160%', height: '260%', 'color-interpolation-filters': 'sRGB' });
  f.append(set(doc.createElementNS(NS, 'feGaussianBlur'), { in: 'SourceGraphic', stdDeviation: sigma.toFixed(3) }),
    set(doc.createElementNS(NS, 'feColorMatrix'), { type: 'matrix', values: `1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 ${slope.toFixed(3)} ${(0.5 * (1 - slope)).toFixed(3)}` }));
  svg.append(f);
  return svg;
}

export default {
  name: 'melt',
  group: 'text',
  durationOf: (prm) => num(prm?.seconds ?? DEFAULTS.seconds, 1, 20),
  params,
  at(el, p, ctx) {
    const prm = { ...DEFAULTS, ...ctx.params };
    const spans = phrases(el, prm.sep), n = spans.length;
    if (!n) return;
    const lin = linear(ctx, p), i = Math.min(n - 1, Math.floor(lin * n));
    const k = lin >= 1 ? 1 : clamp01((lin * n - i) / num(prm.change, 0.3, 0.9));
    if (k >= 1) { spans[i].style.visibility = ''; return; }
    // the first word has nothing to melt from: it comes up crisp
    if (!i) { Object.assign(spans[0].style, { visibility: '', opacity: String(smooth(k / 0.5)) }); return; }
    const doc = el.ownerDocument, A = lettersOf(spans[i - 1], el), B = lettersOf(spans[i], el);
    if (!A.length || !B.length) return;
    const em = B[0].em, soft = num(prm.soft, 0.3, 2), drips = Math.round(num(prm.drips, 0, 2));
    const key = hash(`${el.closest('[data-scene]')?.dataset.scene}/${el.dataset.slot}`).toString(36);
    const partner = A.map((_, j) => (A.length > 1 ? Math.round((j * (B.length - 1)) / (A.length - 1)) : 0));
    // letters the wave has not reached stand aside as the new word grows to their left
    const front = clamp01(k / (1 - WIDE));
    const edge = (L) => { const x = front * L.length, j = Math.min(L.length - 1, Math.floor(x)), to = j + 1 < L.length ? L[j + 1].x : L[j].x + L[j].w; return L[j].x + (to - L[j].x) * (x - j); };
    const aside = (edge(B) - edge(A)) * smooth(k / 0.1);
    const place = (into, L, dx, dy, alpha) => {
      const s = stamp(into, L);
      s.style.translate = `${dx.toFixed(2)}px ${dy.toFixed(2)}px`;
      s.style.opacity = alpha.toFixed(4);
    };
    B.forEach((b, j) => {
      const local = clamp01((k - (B.length > 1 ? j / (B.length - 1) : 0) * (1 - WIDE)) / WIDE);
      const olds = A.filter((_, n) => partner[n] === j), go = smooth(local), bell = Math.sin(Math.PI * local);
      if (local <= 0) { olds.forEach((a) => place(el, a, Math.abs(a.y - b.y) < em / 2 ? aside : 0, 0, 1)); return; }
      if (local >= 1) { place(el, b, 0, 0, 1); return; }
      const id = `mm-melt-${key}-${j}`, pool = doc.createElement('span');
      pool.setAttribute('aria-hidden', 'true');
      Object.assign(pool.style, { position: 'absolute', inset: '0', filter: `url(#${id})` });
      el.append(goo(doc, id, soft * 0.075 * em * bell, 1 + 15 * smooth(bell * 2)), pool);
      const first = olds[0], off = first && Math.abs(first.y - b.y) < em / 2 ? aside : 0;
      olds.forEach((a) => place(pool, a, off * (1 - go) + (b.x + b.w / 2 - a.x - a.w / 2) * go, (b.y - a.y) * go, 1 - smooth((local - 0.45) / 0.35)));
      place(pool, b, first ? (first.x + off - b.x) * (1 - go) : 0, first ? (first.y - b.y) * (1 - go) : 0, smooth((local - (first ? 0.2 : 0)) / 0.35));
    });
    const rnd = random(`${key}-${i}`);
    for (let d = 0; d < drips; d++) {
      const j = Math.min(B.length - 1, Math.floor(((d + 0.25 + rnd() * 0.5) / drips) * B.length)), b = B[j];
      const local = clamp01((k - (B.length > 1 ? j / (B.length - 1) : 0) * (1 - WIDE)) / (WIDE * 1.4)), hang = Math.sin(Math.PI * local);
      if (hang <= 0) continue;
      const dot = doc.createElement('span'), w = 0.07 * em * Math.sqrt(hang);
      dot.setAttribute('aria-hidden', 'true');
      Object.assign(dot.style, { position: 'absolute', borderRadius: '50%', background: b.cs.color, opacity: String(smooth(hang * 2)), width: `${w}px`, height: `${w * 2}px`, left: `${b.x + b.w * (0.3 + rnd() * 0.4) - w / 2}px`, top: `${b.base + 0.24 * em * local * local}px` });
      el.append(dot);
    }
  },
};
