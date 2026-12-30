// What the drawn cuts share (transitions/dive, page-curl, fold-away, strips, liquid, tiles, panels, blink): the cut's own even
// clock, the box of a slot or of the speaker's head in frame pixels, and shapes drawn over both scenes for the length of the cut.
import { inOut, shapeNode } from './figure.js';
import { svgEl } from './diagram.js';

export const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
/** Slow, fast, slow, with more time at rest than `inOut` gives: for a thing with weight. */
export const heavy = (x) => { const t = clamp01(x); return t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2; };
export { inOut };
/** How far the cut is, in even time (its seconds over its length), so a cut can run phases of its own. */
export const cutClock = (p, ctx = {}) => (p >= 1 ? 1 : ctx.d > 0 && Number.isFinite(ctx.u) ? clamp01(ctx.u / ctx.d) : clamp01(p));

const OWN = ['clip-path', 'transform', 'transform-origin', 'opacity', 'visibility', 'z-index'];
/** Takes back what a cut wrote on the two sections. */
export function clean(...sections) {
  for (const el of sections) {
    if (!el) continue;
    for (const k of OWN) el.style.removeProperty(k);
    if (!el.getAttribute('style')) el.removeAttribute('style');
  }
}
export const hide = (el) => { if (el) { el.style.opacity = '0'; el.style.visibility = 'hidden'; } };

/** The box { x, y, w, h } of a slot of the section in its layout pixels, or of the speaker's head (`head`); null when it has none. */
export function boxOf(section, name) {
  if (!name || !section?.querySelector) return null;
  if (name === 'head') {
    const v = (k) => parseFloat(section.style.getPropertyValue(`--mm-face-${k}`)), b = { x: v('x'), y: v('y'), w: v('w'), h: v('h') };
    return Object.values(b).every(Number.isFinite) && b.w > 0 ? b : null;
  }
  const r = section.querySelector(`[data-slot="${name}"]`)?.getBoundingClientRect(), s = section.getBoundingClientRect();
  if (!r?.width || !r.height || !s.width) return null;
  const k = section.offsetWidth / s.width;
  return { x: (r.left - s.left) * k, y: (r.top - s.top) * k, w: r.width * k, h: r.height * k };
}

/** Draws shapes (as in figure.js) in frame pixels over both scenes; the kit takes them away on the next seek. */
export function over(section, shapes, name) {
  const stage = section?.parentElement;
  if (!stage || !shapes.length) return;
  const doc = section.ownerDocument, svg = svgEl(doc, 'svg'), W = section.offsetWidth, H = section.offsetHeight;
  svg.setAttribute('class', `mm-cut mm-cut--${name}`); svg.setAttribute('data-mm-overlay', ''); svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('width', String(W)); svg.setAttribute('height', String(H));
  const clips = { id: `cut-${name}`, n: 0 };
  for (const s of shapes) { const e = shapeNode(doc, s, clips); if (e) svg.append(e); }
  stage.append(svg);
}
/** Cuts the section to a path in frame pixels. */
export const cutTo = (section, d) => { if (section) section.style.clipPath = d ? `path("${d}")` : 'inset(50%)'; };
