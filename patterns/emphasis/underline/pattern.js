// emphasis/underline: a hand-drawn stroke writes itself under the text in the accent role, holds, then lifts away.
// The stroke runs under the laid-out text, one stroke for each line of it (the union of the content's line boxes,
// as marker-circle takes it). Its wobble is seeded from the text, so every seek draws the same stroke. Writes an SVG
// inside the slot (and position: relative on a static slot); at p = 0 and p = 1 it writes nothing.
import { hash, random } from '../../../runtime/kit/random.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const NS = 'http://www.w3.org/2000/svg';
const LIFT = 0.85, STEP = 14;   // the stroke is held to 85 % of the beat, then fades; a point every STEP px
const r1 = (x) => Math.round(x * 10) / 10;

const params = {
  weight: { type: 'number', default: 0.08, meaning: 'the stroke\'s width in em of the text, 0.02 to 0.3' },
  wobble: { type: 'number', default: 0.5, meaning: 'how far the stroke strays from a straight line, 0 to 1; 0 is straight' },
  drawMs: { type: 'number', default: 360, meaning: 'milliseconds the stroke takes to write itself, 80 to 3000' },
  start: { type: 'enum(line|bar)', default: 'line', meaning: 'line: written as it stays; bar: wipes in as a fat bar behind the words, then thins to the line under them' },
};

export default {
  name: 'underline',
  group: 'emphasis',
  dur: 'slow',
  params,
  at(el, p, ctx) {
    const d = ctx.d > 0 ? ctx.d : 1;
    const q = ctx.u != null && ctx.d > 0 ? clamp01(ctx.u / ctx.d) : clamp01(p);
    if (q <= 0 || q >= 1 || p <= 0 || p >= 1) return;
    const w = el.offsetWidth, h = el.offsetHeight;
    if (!w || !h) return;
    const prm = { ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.default])), ...ctx.params };
    const weight = Math.min(0.3, Math.max(0.02, Number(prm.weight)));
    const wobble = Math.min(1, Math.max(0, Number(prm.wobble)));
    const drawS = Math.min(3, Math.max(0.08, Number(prm.drawMs) / 1000), d * LIFT);   // never longer than the held part of the beat
    const doc = el.ownerDocument;
    const em = parseFloat(getComputedStyle(el).fontSize) || 16;
    // the laid-out text, one rect for each line: the stroke goes under each
    const box = el.getBoundingClientRect(), k = box.width / w || 1;
    const range = doc.createRange(); range.selectNodeContents(el);
    const rs = [...range.getClientRects()].filter((r) => r.width > 0).sort((a, b) => a.top - b.top);
    const lines = [];
    for (const r of rs) {
      const l = lines.at(-1);
      if (l && r.top < l.bottom - r.height / 2) { l.left = Math.min(l.left, r.left); l.right = Math.max(l.right, r.right); l.bottom = Math.max(l.bottom, r.bottom); } else lines.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom });
    }
    if (!lines.length) lines.push({ left: box.left, right: box.right, top: box.top, bottom: box.bottom });
    const rnd = random(hash(el.textContent || ''));
    const svg = doc.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'mm-underline');
    svg.setAttribute('width', String(w)); svg.setAttribute('height', String(h));
    svg.setAttribute('aria-hidden', 'true');
    svg.style.setProperty('--mm-underline-weight', `${r1(weight * em)}px`);
    const bar = prm.start === 'bar';
    // a bar: 0 fat behind the words, 1 the line under them
    // in shares of the beat, so the line is there before the stroke lifts: wiped in by 30 %, thinned from 38 % to 70 %
    const thin = bar ? ctx.ease('move', clamp01((q - 0.38) / 0.32)) : 1;
    const paths = lines.map((l) => {
      const mid = ((l.top + l.bottom) / 2 - box.top) / k, tall = ((l.bottom - l.top) / k) * 0.8;
      const x0 = (l.left - box.left) / k, x1 = (l.right - box.left) / k, y = (l.bottom - box.top) / k - em * 0.04 + weight * em * 0.5;
      const n = Math.max(2, Math.round((x1 - x0) / STEP));
      const ph = [rnd(), rnd(), rnd()].map((x) => x * Math.PI * 2);
      const tilt = (rnd() - 0.5) * 0.06 * em * wobble;
      const pts = [];
      for (let i = 0; i <= n; i++) {
        const u = i / n, wave = Math.sin(u * 5.2 + ph[0]) * 0.5 + Math.sin(u * 11 + ph[1]) * 0.25 + Math.sin(u * 2.1 + ph[2]) * 0.4;
        const yy = y + tilt * u + wave * 0.05 * em * wobble;
        pts.push(`${r1(x0 + (x1 - x0) * u)} ${r1(bar ? mid + (yy - mid) * thin : yy)}`);
      }
      const path = doc.createElementNS(NS, 'path');
      path.setAttribute('d', `M ${pts.join(' L ')}`);
      if (bar && thin < 1) { path.style.strokeWidth = `${r1(tall + (weight * em - tall) * thin)}px`; path.style.strokeLinecap = 'butt'; path.style.opacity = (0.4 + 0.6 * thin ** 2).toFixed(4); }
      svg.append(path);
      return path;
    });
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    if (bar) { el.style.isolation = 'isolate'; svg.style.zIndex = '-1'; }   // behind the words, still over the scene
    el.append(svg);
    const t = clamp01((q * d) / (bar ? Math.min(drawS, d * 0.3) : drawS));
    for (const path of paths) {
      const len = r1(path.getTotalLength() + 1);
      path.style.strokeDasharray = String(len);
      path.style.strokeDashoffset = String(r1(len * (1 - ctx.ease('move', t))));
    }
    if (q > LIFT) svg.style.opacity = (1 - (q - LIFT) / (1 - LIFT)).toFixed(4);
  },
};
