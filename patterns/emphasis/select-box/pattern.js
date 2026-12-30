// emphasis/select-box: the words are selected the way a designer selects a thing on a canvas: a thin frame snaps round them with
// a round handle on two opposite corners, holds while the eye lands, then lets go. Given a `phrase`, it frames only those words.
// Writes an SVG inside the slot (and position: relative on a static one); at p = 0 and p = 1 it writes nothing.
import { svgEl } from '../../../runtime/kit/diagram.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), r1 = (x) => Math.round(x * 10) / 10;
const DRAW = 0.16, LIFT = 0.88;

/** The first run of the element's text that reads `phrase` (any case), as a range; null when it is not there. */
export function rangeOf(el, phrase) {
  const doc = el.ownerDocument, all = doc.createRange(); all.selectNodeContents(el);
  if (!phrase) return all;
  const walk = doc.createTreeWalker(el, 4), at = []; let text = '';
  for (let n = walk.nextNode(); n; n = walk.nextNode()) { for (let i = 0; i < n.data.length; i++) at.push([n, i]); text += n.data; }
  const i = text.toLowerCase().indexOf(phrase.toLowerCase()); if (i < 0) return null;
  const r = doc.createRange(), [a, ai] = at[i], [b, bi] = at[i + phrase.length - 1]; r.setStart(a, ai); r.setEnd(b, bi + 1); return r;
}

export default {
  name: 'select-box',
  group: 'emphasis',
  dur: 'slow',
  params: {
    phrase: { type: 'string', default: '', meaning: 'the words to frame, as they stand in the line; empty frames the whole line' },
    color: { type: 'enum(accent|ink)', default: 'accent', meaning: 'the colour of the frame' },
    pad: { type: 'number', default: 0.12, meaning: 'how far the frame clears the words, in their height, 0 to 0.4' },
  },
  at(el, p, ctx) {
    const q = ctx.u != null && ctx.d > 0 ? clamp01(ctx.u / ctx.d) : clamp01(p);
    if (q <= 0 || q >= 1 || p <= 0 || p >= 1 || !el.offsetWidth) return;
    const phrase = String(ctx.params?.phrase ?? '').trim(), range = rangeOf(el, phrase);
    if (!range) { const w = el.ownerDocument.defaultView?.mm?.warnings, m = `emphasis/select-box: "${phrase}" is not in the line`; if (Array.isArray(w) && !w.includes(m)) w.push(m); return; }
    const box = el.getBoundingClientRect(), k = box.width / el.offsetWidth || 1, rs = [...range.getClientRects()].filter((r) => r.width > 0);
    if (!rs.length) return;
    const lh = Math.min(...rs.map((r) => r.height)) / k, pad = Math.min(0.4, Math.max(0, Number(ctx.params?.pad ?? 0.12) || 0)) * lh;
    // one frame round the whole line; a phrase that breaks over two lines gets one on each, so no other word is ever inside
    const lines = []; for (const r of rs) { const l = phrase ? lines.find((x) => Math.abs(x.y0 - (r.top - box.top) / k) < lh * 0.5) : lines[0], b = { x0: (r.left - box.left) / k, x1: (r.right - box.left) / k, y0: (r.top - box.top) / k, y1: (r.bottom - box.top) / k }; if (l) Object.assign(l, { x0: Math.min(l.x0, b.x0), x1: Math.max(l.x1, b.x1), y0: Math.min(l.y0, b.y0), y1: Math.max(l.y1, b.y1) }); else lines.push(b); }
    const s = ctx.ease('enter', clamp01(q / DRAW)), grow = (1 - s) * lh * 0.28, w = Math.max(2, lh * 0.035), r = lh * 0.09, doc = el.ownerDocument, svg = svgEl(doc, 'svg');
    svg.setAttribute('class', `mm-select-box mm-select-box--${ctx.params?.color === 'ink' ? 'ink' : 'accent'}`); svg.setAttribute('width', String(el.offsetWidth)); svg.setAttribute('height', String(el.offsetHeight)); svg.setAttribute('aria-hidden', 'true');
    const put = (tag, at) => { const e = svgEl(doc, tag); for (const [n, v] of Object.entries(at)) e.setAttribute(n, String(r1(v))); e.style.strokeWidth = `${r1(w)}px`; svg.append(e); };
    const out = pad + grow, tall = (lines.length > 1 ? -0.07 * lh : pad * 0.4) + grow, first = lines[0], last = lines.at(-1);
    for (const l of lines) put('rect', { x: l.x0 - out, y: l.y0 - tall, width: l.x1 - l.x0 + 2 * out, height: l.y1 - l.y0 + 2 * tall });
    put('circle', { cx: first.x0 - out, cy: first.y0 - tall, r: r * s }); put('circle', { cx: last.x1 + out, cy: last.y1 + tall, r: r * s });
    svg.style.opacity = (Math.min(1, s * 2) * (q > LIFT ? 1 - (q - LIFT) / (1 - LIFT) : 1)).toFixed(4);
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    el.append(svg);
  },
};
