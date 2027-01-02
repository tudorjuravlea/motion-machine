// emphasis/outline-echo: outlines of the words, or of the button or card they sit on, step outward one after another in
// rhythm, each further out, thinner and fainter, while the thing itself gives a small tap for every one that leaves.
// They are true outlines at a distance (they round the letters and merge between them), not bigger copies, and they are
// cut away around the other words of the scene. Writes an SVG inside the slot; at p = 0 and p = 1 it writes nothing.
import { hash } from '../../../runtime/kit/random.js';

const NS = 'http://www.w3.org/2000/svg';
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const num = (v, d, lo, hi) => { const n = Number(v); return Math.min(hi, Math.max(lo, v !== '' && v != null && Number.isFinite(n) ? n : d)); };
const r1 = (x) => Math.round(x * 10) / 10;

const params = {
  count: { type: 'number', default: 4, meaning: 'how many outlines step out (2 to 7)' },
  reach: { type: 'number', default: 1.1, meaning: 'how far the last one gets, in type sizes (0.3 to 2.5)' },
  weight: { type: 'number', default: 0.07, meaning: 'how thick an outline starts, in type sizes (0.02 to 0.15)' },
  rhythm: { type: 'number', default: 0.14, meaning: 'the time between two outlines, as a share of the beat (0.05 to 0.2)' },
  color: { type: 'enum(accent|glow|ink|muted)', default: 'accent', meaning: 'the colour of the outlines' },
  tap: { type: 'boolean', default: true, meaning: 'the words give a small tap as each outline leaves' },
};
const DEFAULTS = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.default]));

/** What is outlined, as SVG shapes in the element's px: the plate's box when it has one, else each word as it is set. */
function shapes(el, cs, box, k) {
  const doc = el.ownerDocument;
  const plate = cs.backgroundImage !== 'none' || !/^(transparent|rgba\(.*,\s*0\))$/.test(cs.backgroundColor) || parseFloat(cs.borderTopWidth) > 0;
  if (plate) return [['rect', { x: 0, y: 0, width: el.offsetWidth, height: el.offsetHeight, rx: Math.min(parseFloat(cs.borderTopLeftRadius) || 0, el.offsetHeight / 2) }]];
  const g = doc.createElement('canvas').getContext('2d');
  g.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const m = g.measureText('Hg'), walk = doc.createTreeWalker(el, 4), range = doc.createRange(), out = [];
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    for (const word of n.data.matchAll(/\S+/g)) {
      range.setStart(n, word.index); range.setEnd(n, word.index + word[0].length);
      for (const r of range.getClientRects()) {
        const base = (r.top - box.top) / k + (r.height / k - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent;
        const text = cs.textTransform === 'uppercase' ? word[0].toUpperCase() : word[0];
        out.push(['text', { x: r1((r.left - box.left) / k), y: r1(base), textLength: r1(r.width / k), text }]);
      }
    }
  }
  // the body of each line and the join between lines are solid, so no little outline is left in a gap between words or lines
  const size = parseFloat(cs.fontSize) || 40, lines = [];
  for (const [, t] of out) {
    const l = lines.find((l) => Math.abs(l.y - t.y) < size * 0.4);
    if (l) { l.x0 = Math.min(l.x0, t.x); l.x1 = Math.max(l.x1, t.x + t.textLength); } else lines.push({ y: t.y, x0: t.x, x1: t.x + t.textLength });
  }
  lines.sort((a, b) => a.y - b.y).forEach((l, i) => {
    const prev = lines[i - 1], top = prev ? prev.y - size * 0.2 : l.y - size * 0.55;
    out.push(['rect', { x: l.x0 + size * 0.08, y: l.y - size * 0.55, width: Math.max(1, l.x1 - l.x0 - size * 0.16), height: size * 0.4 }]);
    if (prev) out.push(['rect', { x: Math.max(l.x0, prev.x0) + size * 0.08, y: top, width: Math.max(1, Math.min(l.x1, prev.x1) - Math.max(l.x0, prev.x0) - size * 0.16), height: l.y - size * 0.2 - top }]);
  });
  return out;
}

export default {
  name: 'outline-echo',
  group: 'emphasis',
  dur: 2.6,
  params,
  at(el, p, ctx) {
    const q = ctx.u != null && ctx.d > 0 ? clamp01(ctx.u / ctx.d) : clamp01(p);
    if (q <= 0 || q >= 1 || p <= 0 || p >= 1) return;
    const w = el.offsetWidth, h = el.offsetHeight;
    if (!w || !h) return;
    const prm = { ...DEFAULTS, ...ctx.params }, doc = el.ownerDocument, cs = doc.defaultView.getComputedStyle(el);
    const em = parseFloat(cs.fontSize) || 40, box = el.getBoundingClientRect(), k = box.width / w || 1;
    const list = shapes(el, cs, box, k);
    if (!list.length) return;
    // the last outline stays inside the frame
    const f = el.closest('[data-scene]')?.getBoundingClientRect() ?? box, all = doc.createRange();
    all.selectNodeContents(el);
    const ink = list[0][0] === 'text' ? all.getBoundingClientRect() : box, room = Math.min(ink.left - f.left, f.right - ink.right, ink.top - f.top, f.bottom - ink.bottom) / k - em * 0.25;
    const n = Math.round(num(prm.count, 4, 2, 7)), reach = Math.max(em * 0.3, Math.min(room, num(prm.reach, 1.1, 0.3, 2.5) * em)), thick = num(prm.weight, 0.07, 0.02, 0.15) * em;
    const gap = num(prm.rhythm, 0.14, 0.05, 0.2), life = Math.max(0.3, 1 - (n - 1) * gap);
    const colour = `var(--mm-color-${['glow', 'ink', 'muted'].includes(prm.color) ? prm.color : 'accent'})`;
    const make = (tag, into, attrs) => { const e = doc.createElementNS(NS, tag); for (const a in attrs) e.setAttribute(a, attrs[a]); into.append(e); return e; };
    // where the other words of the scene stand: no outline may run through them
    const keep = [...(el.closest('[data-scene]')?.querySelectorAll('[data-slot]') ?? [])].filter((o) => o !== el && !o.contains(el) && !el.contains(o) && o.textContent.trim()).map((o) => {
      const range = doc.createRange(); range.selectNodeContents(o);
      const b = range.getBoundingClientRect();
      return { x: (b.left - box.left) / k - em * 0.18, y: (b.top - box.top) / k - em * 0.04, width: b.width / k + em * 0.36, height: b.height / k + em * 0.08 };
    });
    const svg = make('svg', el, { class: 'mm-outline-echo', width: w, height: h, 'aria-hidden': 'true' });
    const id = `mm-oe-${hash(`${ctx.scene} ${el.dataset.slot} ${el.textContent}`)}`, far = 4000;
    const region = { x: -far, y: -far, width: w + far * 2, height: h + far * 2 };
    const outline = (into, paint, sw) => list.forEach(([tag, { text, ...at }]) => {
      const e = make(tag, into, at);
      e.style.cssText = `fill:${paint};stroke:${paint};stroke-width:${r1(sw)}px;stroke-linejoin:round`;
      if (tag === 'text') { e.textContent = text; e.setAttribute('lengthAdjust', 'spacing'); e.style.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; e.style.letterSpacing = cs.letterSpacing; }
    });
    let tap = 0;
    for (let i = 0; i < n; i++) {
      const u = (q - i * gap) / life;
      if (u > 0 && u < 0.28) tap = Math.max(tap, Math.sin((u / 0.28) * Math.PI));
      if (u <= 0 || u >= 1) continue;
      // out fast then easing; the later ones stop a little short, so they never catch each other
      const d = em * 0.13 + (reach - em * 0.13) * (1 - (1 - u) ** 2.2), t = thick * (1 - 0.72 * u);
      const mask = make('mask', svg, { id: `${id}-${i}`, maskUnits: 'userSpaceOnUse', ...region });
      outline(mask, 'white', 2 * (d + t));
      outline(mask, 'black', 2 * d);
      for (const o of keep) make('rect', mask, { ...o, rx: em * 0.12, fill: 'black' });
      const ring = make('rect', svg, { ...region, mask: `url(#${id}-${i})` });
      ring.style.fill = colour;
      ring.style.opacity = (clamp01(u * 8) * (1 - u) ** 1.15).toFixed(3);
    }
    if (cs.position === 'static') el.style.position = 'relative';
    if (prm.tap !== false && prm.tap !== 'false' && tap > 0) el.style.scale = (1 + 0.028 * tap).toFixed(4);
  },
};
