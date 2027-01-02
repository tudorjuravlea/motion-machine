// text/translation: a line and, below it, the same line in another language. Thin threads are drawn one by one from the
// middle of each word to the middle of its counterpart, one at a time, the earlier ones stepping back; where
// several words answer one, a small bracket gathers them. The words light up as their thread reaches them. A line too long to stand in one row turns into two
// columns, word beside word. The text is "line | translation"; the pairs are a param.
import { setDash } from '../../../runtime/kit/dash.js';
import { plainOf } from '../../../runtime/kit/split.js';

const NS = 'http://www.w3.org/2000/svg';
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const num = (v, d, lo, hi) => { const n = Number(v); return Math.min(hi, Math.max(lo, v !== '' && v != null && Number.isFinite(n) ? n : d)); };

/** "1-2, 2-1, 3-3+4" as [{ a: [words above], b: [words below] }], counted from 0; none given pairs them in order. */
export function linksOf(pairs, n, m) {
  const side = (s, max) => s.split('+').map((x) => Number(x) - 1).filter((i) => Number.isInteger(i) && i >= 0 && i < max);
  const out = String(pairs ?? '').split(/[,;]/).map((p) => p.split('-')).filter((p) => p.length === 2).map(([a, b]) => ({ a: side(a, n), b: side(b, m) })).filter((l) => l.a.length && l.b.length);
  if (out.length || !n || !m) return out;
  return Array.from({ length: Math.min(n, m) }, (_, i) => ({ a: [i], b: [i] })).map((l, i, all) => (i < all.length - 1 ? l : { a: Array.from({ length: n - i }, (_, k) => i + k), b: Array.from({ length: m - i }, (_, k) => i + k) }));
}

const count = (p) => String(p ?? '').split(/[,;]/).filter((x) => x.includes('-')).length || 4;

export default {
  name: 'translation',
  group: 'text',
  durationOf: (prm) => Math.min(8, Math.max(1.2, 1.2 + count(prm?.pairs) * num(prm?.each, 0.45, 0.15, 1.5))),
  params: {
    pairs: { type: 'string', default: '', meaning: 'which word answers which, counted from 1, e.g. "1-2, 2-1, 3-3+4"; empty pairs them in order' },
    each: { type: 'number', default: 0.45, meaning: 'seconds each thread takes its turn (0.15 to 1.5)' },
    gap: { type: 'number', default: 1.3, meaning: 'room for the threads between the lines, in type sizes (0.6 to 3)' },
    size: { type: 'number', default: 0.66, meaning: 'the translation\'s size against the line\'s (0.4 to 1)' },
    thread: { type: 'enum(accent|ink|muted)', default: 'accent', meaning: 'the colour of the threads and of a word as its thread arrives' },
    layout: { type: 'enum(auto|rows|columns)', default: 'auto', meaning: 'one line under the other, two columns side by side, or columns only when a line is too long' },
  },
  at(el, p, ctx) {
    const [line, other = ''] = String(el.textContent ?? '').split('|').map(plainOf);
    if (!line) return;
    const prm = ctx.params ?? {}, doc = el.ownerDocument, q = p >= 1 ? 1 : ctx.u != null && ctx.d > 0 ? clamp01(ctx.u / ctx.d) : clamp01(p);
    const make = (cls, parent, tag = 'span') => { const e = doc.createElement(tag); e.className = cls; parent?.append(e); return e; };
    const root = make('mm-tr'), rows = [make('mm-tr__line', root), make('mm-tr__line mm-tr__line--other', root)];
    const words = [line, other].map((text, r) => text.split(' ').filter(Boolean).map((w, i) => { if (i) rows[r].append(' '); const s = make('mm-tr__word', rows[r]); s.textContent = w; return s; }));
    el.textContent = ''; el.append(root);
    root.style.setProperty('--mm-tr-gap', `${num(prm.gap, 1.3, 0.6, 3)}em`);
    root.style.setProperty('--mm-tr-size', String(num(prm.size, 0.66, 0.4, 1)));
    root.style.setProperty('--mm-tr-ink', `var(--mm-color-${['ink', 'muted'].includes(prm.thread) ? prm.thread : 'accent'})`);

    // one row each while both lines fit (a little smaller if need be), else two columns
    const cs = doc.defaultView.getComputedStyle(el), outer = el.parentElement.clientWidth;
    const most = cs.maxWidth.endsWith('%') ? (outer * parseFloat(cs.maxWidth)) / 100 : outer;
    const wide = Math.max(...rows.map((r) => r.scrollWidth));
    const columns = prm.layout === 'columns' || (prm.layout !== 'rows' && most / wide < 0.56);
    if (columns) {
      root.classList.add('mm-tr--columns');
      for (const [r, row] of rows.entries()) row.replaceChildren(...words[r]);
      const over = root.scrollWidth / most;
      if (over > 1) root.style.fontSize = `${(1 / over).toFixed(3)}em`;
    } else if (wide > most) root.style.fontSize = `${(Math.floor((most / wide) * 990) / 1000).toFixed(3)}em`;

    const links = linksOf(prm.pairs, words[0].length, words[1].length), em = parseFloat(doc.defaultView.getComputedStyle(root).fontSize) || 40;
    const svg = doc.createElementNS(NS, 'svg'); svg.setAttribute('class', 'mm-tr__threads'); svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('width', String(root.offsetWidth)); svg.setAttribute('height', String(root.offsetHeight));
    const box = (s) => ({ x: s.parentElement.offsetLeft + s.offsetLeft, y: s.parentElement.offsetTop + s.offsetTop, w: s.offsetWidth, h: s.offsetHeight });
    const node = (tag, cls, parent, attrs) => { const e = doc.createElementNS(NS, tag); e.setAttribute('class', cls); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); parent.append(e); return e; };
    const path = (cls, d, parent, win) => setDash(node('path', cls, parent, { d }), win);
    const f = (v) => v.toFixed(1);
    // where a thread leaves one side of a link: the middle of its word, or the middle of the bracket that gathers
    // its words ({ at, bracket }); r is 0 for the line, 1 for the translation
    const end = (list, r) => {
      const bs = list.map(box), x0 = Math.min(...bs.map((b) => b.x)), x1 = Math.max(...bs.map((b) => b.x + b.w));
      const y0 = Math.min(...bs.map((b) => b.y)), y1 = Math.max(...bs.map((b) => b.y + b.h)), tick = em * 0.12, out = r ? -1 : 1;
      if (columns) {
        const x = r ? x0 - em * 0.14 : x1 + em * 0.14, y = (y0 + y1) / 2 + em * 0.04;
        if (list.length < 2) return { at: [x, y] };
        const top = y0 + (y1 - y0) * 0.12, low = y1 - (y1 - y0) * 0.08;
        return { at: [x + out * tick, y], bracket: `M${f(x)} ${f(top)}Q${f(x + out * tick)} ${f(top)} ${f(x + out * tick)} ${f(top + tick)}V${f(low - tick)}Q${f(x + out * tick)} ${f(low)} ${f(x)} ${f(low)}` };
      }
      const x = (x0 + x1) / 2, y = r ? y0 + em * 0.02 : y1 + em * 0.02;
      if (list.length < 2) return { at: [x, y] };
      const l = x0 + em * 0.06, rt = x1 - em * 0.06;
      return { at: [x, y + out * tick], bracket: `M${f(l)} ${f(y)}Q${f(l)} ${f(y + out * tick)} ${f(l + tick)} ${f(y + out * tick)}H${f(rt - tick)}Q${f(rt)} ${f(y + out * tick)} ${f(rt)} ${f(y)}` };
    };
    // one thread at a time: each link has its own turn, and steps back to a trace when the next one begins
    const start = 0.2, each = (0.94 - start) / Math.max(1, links.length), lit = new Map();
    links.forEach((l, i) => {
      const own = clamp01((q - start - i * each) / (each * 0.8)), draw = smooth(own);
      if (own <= 0) return;
      const A = end(l.a.map((a) => words[0][a]), 0), B = end(l.b.map((b) => words[1][b]), 1);
      const [x1, y1] = A.at, [x2, y2] = B.at, bx = columns ? (x2 - x1) * 0.5 : 0, by = columns ? 0 : (y2 - y1) * 0.55;
      const d = `M${f(x1)} ${f(y1)}C${f(x1 + bx)} ${f(y1 + by)} ${f(x2 - bx)} ${f(y2 - by)} ${f(x2)} ${f(y2)}`;
      path('mm-tr__halo', d, svg, { a: 0.04, b: Math.min(0.96, draw) });   // a thread that crosses passes over the ones before
      const past = smooth((q - start - (i + 1) * each) / (each * 0.3)), g = node('g', 'mm-tr__link', svg, { opacity: (1 - 0.65 * past).toFixed(3) });
      path('mm-tr__thread', d, g, { a: 0, b: draw });
      if (A.bracket) path('mm-tr__thread', A.bracket, g, { a: 0, b: smooth(own * 2.5) });
      else node('circle', 'mm-tr__dot', g, { cx: f(x1), cy: f(y1), r: (em * 0.055 * smooth(own * 4)).toFixed(2) });
      const land = smooth((own - 0.85) / 0.15);
      if (B.bracket) path('mm-tr__thread', B.bracket, g, { a: 0.5 - land / 2, b: 0.5 + land / 2 });
      else node('circle', 'mm-tr__dot', g, { cx: f(x2), cy: f(y2), r: (em * 0.055 * land).toFixed(2) });
      // the words take the thread's colour for their turn
      const glow = (from) => smooth((q - from) / 0.05) * (1 - past);
      for (const a of l.a) lit.set(words[0][a], Math.max(lit.get(words[0][a]) ?? 0, glow(start + i * each)));
      for (const b of l.b) lit.set(words[1][b], Math.max(lit.get(words[1][b]) ?? 0, glow(start + i * each + each * 0.6)));
    });
    root.append(svg);
    for (const [s, k] of lit) if (k > 0.001) s.style.color = `color-mix(in srgb, var(--mm-tr-ink) ${(k * 100).toFixed(1)}%, ${doc.defaultView.getComputedStyle(s).color})`;
    if (q < 1) words.forEach((list, r) => list.forEach((s, i) => {
      const k = smooth((q - r * 0.06 - (i / list.length) * 0.08) / 0.1);
      if (k < 1) { s.style.opacity = k.toFixed(3); s.style.position = 'relative'; s.style.top = `${((1 - k) * (r ? -0.2 : 0.2)).toFixed(3)}em`; }
    }));
  },
};
