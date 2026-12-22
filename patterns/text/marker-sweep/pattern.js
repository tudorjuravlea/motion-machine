// text/marker-sweep: a phrase that is already on the page, and a marker stroke drawn behind it from left to right as it is
// said: its head follows the voice, word by word, along each line of the phrase, so the stroke is as far as the speaker is.
// The stroke is a band with uneven edges and slanted ends, in the accent role mixed pale (never a strong colour), and it
// stays once drawn. The phrase is the slot's text; its words are matched as a phrase in the words said inside the scene
// (as text/spoken does); a word the voice does not say is reached with the word before it. With `done: true` the stroke is
// whole from the first frame (an earlier phrase of the article); with no voice the stroke is drawn evenly over the entrance.
// Words are spans in the flow, nothing moves but the stroke. A function of the film's clock alone.
// Writes one SVG behind the text and wraps the words in spans (position: relative and isolation: isolate on the slot).
import { spokenTimes } from '../../../runtime/kit/footage.js';

const NS = 'http://www.w3.org/2000/svg';
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const r1 = (x) => Math.round(x * 10) / 10;

const params = {
  strength: { type: 'number', default: 0.34, meaning: 'accent mixed into the marker, 0.15 to 0.5: never a strong colour' },
  roughness: { type: 'number', default: 1, meaning: 'how uneven the stroke\'s edges are, 0 (a clean band) to 2' },
  leadMs: { type: 'number', default: 80, meaning: 'milliseconds before its word that the stroke reaches it, 0 to 300' },
  done: { type: 'boolean', default: false, meaning: 'the stroke is whole from the first frame' },
  pending: { type: 'boolean', default: false, meaning: 'no stroke yet: a phrase that is marked later in the film' },
};
const DEFAULTS = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.default]));
const LAST_WORD_S = 0.45;   // the head's last word takes at most this long to cross

/**
 * Where the head of the stroke is at `t`. `words` are `{ s, e, line, left, right }` in reading order: when the word starts
 * and ends being said, its line and its horizontal extent. The head crosses each word from its left to its right edge while
 * it is said, and between words moves from the right edge of one to the left edge of the next (down a line when they differ).
 * Returns `{ line, x }`, or null before the first word starts. Pure.
 */
export function head(words, t) {
  if (!words.length || t < words[0].s) return null;
  for (let i = 0; i < words.length; i++) {
    const w = words[i], next = words[i + 1];
    if (t < w.e || (!next && t >= w.e)) {
      const k = w.e > w.s ? clamp01((t - w.s) / (w.e - w.s)) : 1;
      return { line: w.line, x: w.left + (w.right - w.left) * k };
    }
    if (next && t < next.s) {   // between the two words
      if (next.line !== w.line) return { line: w.line, x: w.right };
      const k = next.s > w.e ? clamp01((t - w.e) / (next.s - w.e)) : 1;
      return { line: w.line, x: w.right + (next.left - w.right) * k };
    }
  }
  const last = words[words.length - 1];
  return { line: last.line, x: last.right };
}

/** The extent of the stroke on each line when the head is at `h` ({ line, x }, or null for none, or 'all' for done): [{ x0, x1 }] by line. Pure. */
export function strokes(lines, h) {
  return lines.map((L, i) => {
    if (h === 'all') return { x0: L.x0, x1: L.x1 };
    if (!h || i > h.line) return null;
    if (i < h.line) return { x0: L.x0, x1: L.x1 };
    return h.x > L.x0 ? { x0: L.x0, x1: Math.min(L.x1, h.x) } : null;
  });
}

/** The unevenness of one line's stroke edges: a height for each cell along the full line, top and bottom, from the seeded source `rnd`. The same numbers whatever part of the line is drawn, so the edge does not shimmer as the stroke grows. Pure given `rnd`. */
export function jitter(width, height, rnd) {
  const cell = Math.max(1, height * 1.6), n = Math.ceil(width / cell) + 1;
  return { cell, top: Array.from({ length: n + 1 }, () => rnd() - 0.5), bot: Array.from({ length: n + 1 }, () => rnd() - 0.5) };
}

/** The band for a line's stroke from x0 to x1 (x0 is the line's own left), top y0 to bottom y1: a closed path with uneven top and bottom edges and slanted ends. `j` is jitter() of that line; `rough` scales it. Pure. */
export function band(x0, x1, y0, y1, j, rough = 1) {
  const h = y1 - y0, w = x1 - x0;
  if (w <= 0) return '';
  const wob = h * 0.14 * rough, slant = h * 0.22;
  const at = (arr, x) => { const u = (x - x0) / j.cell, i = Math.min(arr.length - 2, Math.floor(u)), f = u - i; return arr[i] * (1 - f) + arr[i + 1] * f; };
  const xs = [x0];
  for (let x = x0 + j.cell; x < x1 - j.cell * 0.25; x += j.cell) xs.push(x);
  xs.push(x1);
  const top = xs.map((x, i) => [x, y0 + at(j.top, x) * wob + (i === 0 ? slant : 0)]);
  const bot = xs.map((x, i) => [x, y1 + at(j.bot, x) * wob - (i === xs.length - 1 ? slant : 0)]);
  const pts = [...top, ...bot.reverse()];
  return `M ${pts.map(([x, y]) => `${r1(x)} ${r1(y)}`).join(' L ')} Z`;
}

function layout(el) {
  // the words of the slot, as spans, and where each lies in the slot, by line
  const doc = el.ownerDocument, text = (el.textContent || '').split(/\s+/).filter(Boolean);
  el.textContent = '';
  const spans = text.map((w, i) => {
    const s = doc.createElement('span');
    s.className = 'mm-marker-sweep__w';
    s.textContent = w;
    if (i) el.append(' ');
    el.append(s);
    return s;
  });
  const box = el.getBoundingClientRect(), k = box.width / (el.offsetWidth || 1) || 1;
  const rects = spans.map((s) => { const r = s.getBoundingClientRect(); return { left: (r.left - box.left) / k, right: (r.right - box.left) / k, top: (r.top - box.top) / k, bottom: (r.bottom - box.top) / k }; });
  const lines = [];
  rects.forEach((r, i) => {
    let li = lines.findIndex((L) => Math.abs((L.y0 + L.y1) / 2 - (r.top + r.bottom) / 2) < (r.bottom - r.top) * 0.5);
    if (li < 0) { lines.push({ x0: r.left, x1: r.right, y0: r.top, y1: r.bottom, words: [] }); li = lines.length - 1; }
    const L = lines[li];
    L.x0 = Math.min(L.x0, r.left); L.x1 = Math.max(L.x1, r.right); L.y0 = Math.min(L.y0, r.top); L.y1 = Math.max(L.y1, r.bottom); L.words.push(i);
  });
  lines.sort((a, b) => a.y0 - b.y0);
  const lineOf = (i) => lines.findIndex((L) => L.words.includes(i));
  return { text, rects, lines, lineOf, w: el.offsetWidth, h: el.offsetHeight };
}

export default {
  name: 'marker-sweep',
  group: 'text',
  dur: 'slow',
  words: true,   // the kit loads the voice's words for a piece that uses this pattern
  params,
  at(el, p, ctx) {
    const prm = { ...DEFAULTS, ...ctx.params };
    const L = layout(el);
    if (!L.text.length || !L.w) return;
    if (prm.pending === true || prm.pending === 'true') return;
    const strength = Math.min(0.5, Math.max(0.15, Number(prm.strength) || DEFAULTS.strength));
    const rough = Math.min(2, Math.max(0, Number(prm.roughness)));
    const lead = Math.min(0.3, Math.max(0, Number(prm.leadMs) || 0)) / 1000;
    // the pad the stroke takes beyond the text: a little at each end, and the body of the line
    const lines = L.lines.map((l) => {
      const h = l.y1 - l.y0;
      return { x0: l.x0 - h * 0.12, x1: l.x1 + h * 0.12, y0: l.y0 + h * 0.3, y1: l.y1 - h * 0.04 };
    });
    let h;
    const clock = ctx.footage?.words?.length ? ctx.footage : ctx.voice?.words?.length ? ctx.voice : null;
    if (prm.done === true || prm.done === 'true') h = 'all';
    else if (!clock || !ctx.span) {   // nothing is said to follow: the stroke is drawn evenly over the entrance
      const q = clamp01(p), total = lines.reduce((s, l) => s + (l.x1 - l.x0), 0);
      let at = q * total, line = 0, x = lines[0].x0;
      for (let i = 0; i < lines.length; i++) { line = i; x = lines[i].x0 + Math.min(at, lines[i].x1 - lines[i].x0); at -= lines[i].x1 - lines[i].x0; if (at <= 0) break; }
      h = q <= 0 ? null : { line, x };
    } else {
      const t = clock.t, start = ctx.u != null ? t - ctx.u : ctx.span[0];
      const said = spokenTimes(L.text, clock.words, ctx.span, Math.max(ctx.span[0], start));
      const words = L.text.map((_, i) => {
        const w0 = said[i] - lead, nx = i + 1 < said.length ? said[i + 1] - lead : Infinity;
        return { s: w0, e: Math.max(w0, Math.min(nx, w0 + LAST_WORD_S)), line: L.lineOf(i), left: L.rects[i].left, right: L.rects[i].right };
      });
      h = t >= ctx.span[1] ? 'all' : head(words, t);
    }
    const ext = strokes(lines, h);
    if (!ext.some(Boolean)) return;
    const doc = el.ownerDocument;
    const svg = doc.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'mm-marker-sweep__svg');
    svg.setAttribute('width', String(L.w)); svg.setAttribute('height', String(L.h));
    svg.setAttribute('aria-hidden', 'true');
    svg.style.setProperty('--mm-ms-strength', String(strength));
    const rnd = ctx.random;
    const jit = lines.map((l) => jitter(l.x1 - l.x0, l.y1 - l.y0, rnd));   // for every line, drawn or not, so a line's numbers do not depend on how far the stroke is
    ext.forEach((e, i) => {
      if (!e) return;
      const path = doc.createElementNS(NS, 'path');
      path.setAttribute('d', band(lines[i].x0, e.x1, lines[i].y0, lines[i].y1, jit[i], rough));
      svg.append(path);
    });
    el.prepend(svg);
  },
};
