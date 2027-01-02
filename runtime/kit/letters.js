// Letters where the plain line sets them: each grapheme is measured on the laid-out text (kerning, wrapping
// and accents included), so a copy stamped there lies exactly on the plain letter. The plain text stays in
// the slot, hidden, and holds the layout. Shared by the word animations that move single letters.
import { graphemesOf } from './split.js';

export const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const smooth = (x) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
export const linear = (ctx, p) => (p >= 1 ? 1 : ctx.u != null && ctx.d > 0 ? clamp01(ctx.u / ctx.d) : clamp01(p));

const PROPS = ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'fontStretch', 'fontVariationSettings', 'letterSpacing', 'textTransform', 'color'];
const ascents = new Map();
const ascentOf = (doc, font) => {
  if (!ascents.has(font)) {
    const g = doc.createElement('canvas').getContext('2d');
    g.font = font;
    const m = g.measureText('x');
    ascents.set(font, m.fontBoundingBoxAscent / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent));
  }
  return ascents.get(font);
};

/** The visible letters under `root`, boxed in `el`'s own pixels: { ch, x, y, w, h, base, em, cs }. */
export function lettersOf(root, el = root) {
  const doc = el.ownerDocument, box = el.getBoundingClientRect(), k = box.width / (el.offsetWidth || 1) || 1;
  const walk = doc.createTreeWalker(root, 4), range = doc.createRange(), out = [];
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const cs = getComputedStyle(n.parentElement), share = ascentOf(doc, `${cs.fontStyle} ${cs.fontWeight} 100px ${cs.fontFamily}`);
    let i = 0;
    for (const ch of graphemesOf(n.data)) {
      range.setStart(n, i); i += ch.length; range.setEnd(n, i);
      const r = range.getClientRects()[0];
      if (!ch.trim() || !r || !r.width) continue;
      const x = (r.left - box.left) / k - el.clientLeft, y = (r.top - box.top) / k - el.clientTop, w = r.width / k, h = r.height / k;
      out.push({ ch, x, y, w, h, base: y + h * share, em: parseFloat(cs.fontSize), cs });
    }
  }
  return out;
}

/** A copy of one measured letter, appended to `into` at its place. */
export function stamp(into, L) {
  const s = into.ownerDocument.createElement('span');
  s.textContent = L.ch;
  s.setAttribute('aria-hidden', 'true');
  for (const k of PROPS) s.style[k] = L.cs[k];
  Object.assign(s.style, { position: 'absolute', left: `${L.x}px`, top: `${L.y}px`, height: `${L.h}px`, lineHeight: `${L.h}px`, margin: '0', padding: '0', whiteSpace: 'pre', textIndent: '0' });
  into.append(s);
  return s;
}

/** Wraps the slot's content in a box that keeps its layout, and makes the slot the copies' origin. */
export function hold(el, display = 'inline') {
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  const s = el.ownerDocument.createElement('span');
  s.style.display = display;
  while (el.firstChild) s.append(el.firstChild);
  el.append(s);
  return s;
}

/** The phrases of a list, each on its own layer of one grid cell, so the slot keeps the tallest one's room. */
export function phrases(el, sep) {
  const doc = el.ownerDocument, list = (el.textContent || '').split(String(sep)).map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
  if (!list.length) return [];
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  const grid = doc.createElement('span');
  grid.style.display = 'grid';
  const out = list.map((t) => {
    const s = doc.createElement('span');
    s.textContent = t;
    Object.assign(s.style, { gridArea: '1 / 1', alignSelf: 'center', visibility: 'hidden' });
    grid.append(s);
    return s;
  });
  el.textContent = '';
  el.append(grid);
  return out;
}
