// What the drawn pictures share (data/race, lineup, receipt and atlas; entrances/exploded, blueprint, stick-cast, dominoes,
// play-board and case-board): a picture is a list of shapes and labels worked out from the progress alone, and `paint` puts it
// in the slot. Shapes are SVG in the slot's own pixels, labels are real text over them, so every legibility check reads them.
// A shape: { d, fill, stroke, w, op, draw (0 to 1 of the line), dash, cast (a soft shadow), m (an SVG transform) }, or a group
// { kids, m, op, clip (a path the kids are cut to) }. A label: { text, x, y, ax and ay (0 to 1: the point of the label's box that
// stands on x, y), size (s, m, l, xl), face (text, display, mono), role, plate (a role behind it), max (its width in px), rot, op }.
import { svgEl } from './diagram.js';
import { heard, pops } from './ui.js';
export { clamp01, clock, span } from './diagram.js';

/** Tones that are a role laid thin: they stand on a coat of canvas, so what is behind them never shows through. */
const THIN = new Set(['soft', 'hush']);
const f = (x) => Math.round(x * 100) / 100;
export const out3 = (x) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;
export const inOut = (x) => { const q = Math.min(1, Math.max(0, x)); return q * q * (3 - 2 * q); };
export const mixN = (a, b, k) => a + (b - a) * k;
/** The items of a list written `a|b|c`, trimmed; empty ones stay out. */
export const list = (s) => String(s ?? '').split('|').map((x) => x.trim()).filter(Boolean);
/** The numbers of a list written `1, 2, 3`. */
export const numbers = (s) => String(s ?? '').split(/[,;\s]+/).filter(Boolean).map(Number).filter(Number.isFinite);
/** When item i of n sets off and how long it takes, in the span a..b, each a little after the one before: { from, each }. */
export const slotOf = (i, n, a = 0, b = 1, over = 0.5) => { const each = (b - a) / (1 + (n - 1) * (1 - over)); return { from: a + i * each * (1 - over), each }; };
/** How far item i of n has arrived at q, in those slots: 0 to 1. */
export const turn = (q, i, n, a, b, over) => { const s = slotOf(i, n, a, b, over); return q >= 1 ? 1 : Math.min(1, Math.max(0, (q - s.from) / s.each)); };
/** The moments a drawing is heard, for a pattern's `contactsOf`: a share of the beat and a cue each (none takes the beat's own). */
export const sounds = (d, ...parts) => heard(parts.flatMap((p) => (Array.isArray(p[0]?.[0]) ? p.flat() : p)).filter(Boolean).map(([q, cue, levelDb]) => (cue === 'pop' ? pops(q * d, levelDb) : { t: q * d, ...(cue ? { cue } : {}), ...(levelDb ? { levelDb } : {}) })));

export const poly = (pts, closed = true) => `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}${closed ? 'Z' : ''}`;
export const line = (x0, y0, x1, y1) => `M${f(x0)} ${f(y0)}L${f(x1)} ${f(y1)}`;
export const circle = (x, y, r) => `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;
export const box = (x, y, w, h, r = 0) => {
  const k = Math.min(r, w / 2, h / 2);
  return k <= 0 ? `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}Z`
    : `M${f(x + k)} ${f(y)}h${f(w - 2 * k)}a${f(k)} ${f(k)} 0 0 1 ${f(k)} ${f(k)}v${f(h - 2 * k)}a${f(k)} ${f(k)} 0 0 1 ${f(-k)} ${f(k)}h${f(2 * k - w)}a${f(k)} ${f(k)} 0 0 1 ${f(-k)} ${f(-k)}v${f(2 * k - h)}a${f(k)} ${f(k)} 0 0 1 ${f(k)} ${f(-k)}Z`;
};
/** An arrow from a to b as two shapes, its line drawn k of the way and its head there from the first moment. */
export function arrow(x0, y0, x1, y1, { k = 1, role = 'accent', w = 4, head = 4 } = {}) {
  if (k <= 0) return [];
  const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0) * k, h = Math.min(head * w, L), x = x0 + Math.cos(a) * L, y = y0 + Math.sin(a) * L;
  const p = (n, s) => [x - Math.cos(a) * n - Math.sin(a) * s, y - Math.sin(a) * n + Math.cos(a) * s];
  return [{ d: line(x0, y0, ...p(h * 0.8, 0)), stroke: role, w }, { d: poly([[x, y], p(h, h * 0.52), p(h, -h * 0.52)]), fill: role }];
}

/** One shape (or a group) as an SVG node; `clips` numbers the clip paths: { id, n }. */
export function shapeNode(doc, s, clips) {
  if (s.kids) {
    const g = svgEl(doc, 'g');
    if (s.m) g.setAttribute('transform', s.m);
    if (s.op != null && s.op < 1) g.setAttribute('opacity', String(f(s.op)));
    if (s.cast) g.setAttribute('class', 'fig__cast');
    for (const k of s.kids) { const e = shapeNode(doc, k, clips); if (e) g.append(e); }
    if (!s.clip) return g;
    const id = `${clips.id}-${clips.n++}`, c = svgEl(doc, 'clipPath'), p = svgEl(doc, 'path'), o = svgEl(doc, 'g');
    p.setAttribute('d', s.clip); c.setAttribute('id', id); c.append(p); o.setAttribute('clip-path', `url(#${id})`); o.append(c, g);
    return o;
  }
  if (!s.d || (s.draw != null && s.draw <= 0) || (s.op != null && s.op <= 0)) return null;
  const fill = s.fill ?? 'none', mk = (cls) => { const e = svgEl(doc, 'path'); e.setAttribute('d', s.d); e.setAttribute('fill-rule', 'evenodd'); e.setAttribute('class', cls); return e; };
  let e = mk(`fig-f-${fill}${s.stroke ? ` fig-s-${s.stroke}` : ''}`);
  if (s.w) e.style.strokeWidth = `${f(s.w)}px`;
  if (s.dash) e.style.strokeDasharray = s.dash.map((n) => `${f(n)}px`).join(' ');
  if (s.draw != null && s.draw < 1) { e.setAttribute('pathLength', '1'); e.style.strokeDasharray = '1'; e.style.strokeDashoffset = String(1 - s.draw); }
  if (THIN.has(fill)) { const g = svgEl(doc, 'g'); g.append(mk('fig-f-canvas'), e); e = g; }
  if (s.m) e.setAttribute('transform', s.m);
  if (s.op != null && s.op < 1) e.setAttribute('opacity', String(f(s.op)));
  if (s.cast) e.classList.add('fig__cast');
  return e;
}

/** How far a picture that lies on a card has come in: a quarter of a second, whatever the length of its beat. */
export const cameIn = (q, ctx) => (q >= 1 || !(ctx.d > 0) ? 1 : out3((q * ctx.d) / 0.28));

/** The picture's own size in the slot `el`, in px, and the unit its lines are drawn in: a hundredth of the short side. */
export const sizeOf = (el) => { const W = el.clientWidth, H = el.clientHeight; return { W, H, u: Math.min(W, H) / 100, em: parseFloat(el.ownerDocument.defaultView.getComputedStyle(el).fontSize) || 0 }; };

/** Puts the picture { shapes, texts } in the slot, rebuilt every frame. `clip` cuts it at the slot's edge; `come` (0 to 1) brings the whole of it in. */
export function paint(el, { shapes = [], texts = [] }, { name = 'fig', clip = false, come = 1 } = {}) {
  const doc = el.ownerDocument, W = el.clientWidth, H = el.clientHeight, root = doc.createElement('div'), svg = svgEl(doc, 'svg');
  root.className = `fig fig--${name}${clip ? ' fig--clip' : ''}`;
  if (come < 1) { root.style.opacity = String(f(come)); root.style.transform = `translateY(${f((1 - come) * 2.4 * Math.min(W, H) / 100)}px)`; }
  svg.setAttribute('class', 'fig__svg'); svg.setAttribute('width', String(W)); svg.setAttribute('height', String(H)); svg.setAttribute('aria-hidden', 'true');
  const scene = el.closest('[data-scene]')?.dataset.scene ?? 's', clips = { id: `fig-${name}-${scene}-${el.dataset.slot ?? ''}`, n: 0 };
  for (const s of shapes) { const e = shapeNode(doc, s, clips); if (e) svg.append(e); }
  root.append(svg);
  for (const t of texts) {
    if (t.op != null && t.op <= 0) continue;
    const e = doc.createElement('span');
    e.className = `fig__text fig__text--${t.size ?? 'm'} fig__text--${t.face ?? 'text'} ${t.plate ? `fig-p-${t.plate}` : `fig-t-${t.role ?? 'ink'}`}`;
    e.textContent = t.text;
    if (t.max) e.style.maxWidth = `${f(t.max)}px`;
    e.style.left = `${f(t.x)}px`; e.style.top = `${f(t.y)}px`;
    e.style.translate = `${-100 * (t.ax ?? 0.5)}% ${-100 * (t.ay ?? 0.5)}%`;
    e.style.textAlign = (t.ax ?? 0.5) === 0 ? 'left' : (t.ax ?? 0.5) === 1 ? 'right' : 'center';
    if (t.rot) e.style.rotate = `${f(t.rot)}deg`;
    if (t.op != null && t.op < 1) { e.style.opacity = String(f(t.op)); if (!t.plate) e.style.background = 'none'; }   // its coat would show through a shape that is still coming in
    root.append(e);
  }
  el.replaceChildren(root);
}
