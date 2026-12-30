// text/shout: a word called out beside the speaker's head: what a friend would say at that moment, never the transcript. The
// letters pop up one after another in heavy type with two outlines, short strokes burst round it, and it rocks once and rests.
import { svgEl } from '../../../runtime/kit/diagram.js';
import { clamp01, clock, line, out3 } from '../../../runtime/kit/figure.js';

export default {
  name: 'shout',
  group: 'text',
  dur: 0.9,
  params: {
    side: { type: 'enum(left|right|top)', default: 'left', meaning: 'where it stands in `layouts/talking-info`: left or right of the head, or over it' },
    burst: { type: 'boolean', default: true, meaning: 'short strokes round the word as it lands' },
    tilt: { type: 'number', default: -6, meaning: 'how it leans, in degrees, -15 to 15' },
  },
  at(el, p, ctx) {
    const text = (el.textContent || '').trim(), prm = ctx.params ?? {}, doc = el.ownerDocument, q = clock(p, ctx), n = [...text].length;
    if (!n) return;
    const tilt = Math.min(15, Math.max(-15, Number(prm.tilt ?? -6) || 0)), rock = q >= 1 ? 0 : 5 * Math.sin((q - 0.4) * 21) * clamp01((q - 0.4) / 0.05) * (1 - clamp01((q - 0.4) / 0.6)) ** 2, root = doc.createElement('span');
    root.className = 'mm-shout'; root.style.rotate = `${(tilt + rock).toFixed(2)}deg`;
    // two layers of the same word: the wide outline under, the word over it; both are laid out whole from the first frame
    for (const layer of ['rim', 'word']) {
      const w = doc.createElement('span'); w.className = `mm-shout__${layer}`; if (layer === 'rim') w.setAttribute('aria-hidden', 'true');
      let i = 0;
      for (const part of text.split(/(\s+)/)) {
        if (!part.trim()) { w.append(' '); continue; }
        const g = doc.createElement('span'); g.className = 'mm-shout__group';
        for (const ch of part) { const k = clamp01((q - (0.32 * i++) / n) / 0.26), s = k >= 1 ? 1 : k < 0.6 ? 1.16 * out3(k / 0.6) : 1.16 - 0.16 * out3((k - 0.6) / 0.4), c = doc.createElement('span'); c.className = 'mm-shout__c'; c.textContent = ch; if (k < 1) { c.style.transform = `scale(${s.toFixed(4)})`; if (k <= 0) c.style.visibility = 'hidden'; } g.append(c); }
        w.append(g);
      }
      root.append(w);
    }
    el.replaceChildren(root);
    if (prm.burst === false) return;
    const W = root.offsetWidth, H = root.offsetHeight, b = clamp01((q - 0.3) / 0.36), svg = svgEl(doc, 'svg');
    if (b <= 0) return;
    svg.setAttribute('class', 'mm-shout__burst'); svg.setAttribute('width', String(W)); svg.setAttribute('height', String(H)); svg.setAttribute('aria-hidden', 'true');
    const em = parseFloat(doc.defaultView.getComputedStyle(el).fontSize) || 40, up = prm.side !== 'right';
    // five strokes fanned off the corner that points away from the head; they shoot out and stay short
    for (let i = 0; i < 5; i++) { const a = ((up ? -160 : -80) + i * 15) * (Math.PI / 180) + (up ? 0 : 0), x = up ? W * 0.04 : W * 0.96, y = H * 0.12, r0 = em * (0.42 + 0.22 * out3(b)), len = em * (i % 2 ? 0.2 : 0.34) * Math.min(1, b * 2) * (1 - 0.35 * out3(b)), e = svgEl(doc, 'path'); e.setAttribute('d', line(x + Math.cos(a) * r0, y + Math.sin(a) * r0, x + Math.cos(a) * (r0 + len), y + Math.sin(a) * (r0 + len))); e.style.strokeWidth = `${(em * 0.075).toFixed(1)}px`; svg.append(e); }
    root.append(svg);
  },
};
