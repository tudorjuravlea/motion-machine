// text/edit-line: a spoken line shown as an edit. Each word appears large at the moment it is said, with a row of
// sound bars under it; a word marked for cutting in the line, `So {um} we start {we start} now`, is struck through in
// the accent as the sound is cut, its bars fall to nothing, and the rest of the line closes up on springs into the
// clean sentence. The bars are seeded from the word and as wide as the word (the engine gives a pattern the words
// and their times, not the level of the voice), the playhead grows them as the word is said.
// Every frame is a pure function of the film's clock: each word's place is the sum of the steps the cuts before the
// frame have taken, so words never jump, and any seek order draws the same picture.
import { spokenTimes } from '../../../runtime/kit/footage.js';
import { spring } from '../../../runtime/kit/springs.js';
import { randomAt } from '../../../runtime/kit/maths.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x) => x * x * (3 - 2 * x);
const r3 = (x) => Math.round(x * 1000) / 1000;

// em of the slot's font: the row a word and its bars take, the bar's width and its tallest height, the space between words
export const FIRST_S = 0.45;   // a line's first word, said within this many seconds of the line's start, is there from its first frame
export const ROW = 1.3, BAR_W = 0.075, BAR_H = 0.36, GAP = 0.34, WORD_IN = 0.13, STRIKE_S = 0.18, COLLAPSE_S = 0.3, MARK_S = 0.16, DEFAULT_WORD_S = 0.25;
export const STRIP_H = 0.62, STRIP_GAP = 0.18;   // em: the waveform strip under the text, and the space above it

const params = {
  line: { type: 'string', default: '', meaning: 'the line, with the words to cut in braces: `So {um} we start {we start} now`; empty uses the slot\'s text' },
  enter: { type: 'enum(pop|rise|fade)', default: 'rise', meaning: 'how a word arrives: pop (from a little large), rise (a short travel up) or fade' },
  close: { type: 'number', default: 0.55, meaning: 'seconds the line takes to close up over a cut word (a spring that does not overshoot), 0.2 to 1.2' },
  bars: { type: 'enum(wave|none)', default: 'wave', meaning: 'wave: one waveform strip across the width under the text, a playhead on the spoken word, a cut word\'s piece cut at both ends; none: only the words and the strike' },
  pace: { type: 'number', default: 0.32, meaning: 'with no voice: seconds between the words, 0.15 to 0.8' },
};
const DEFAULTS = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.default]));

/** The line as words, each with the number of the cut it belongs to (-1 for a kept word); cuts are numbered 0, 1 ... in order. */
export function parseLine(src) {
  const raw = [];
  let open = -1, groups = 0, buf = '';
  const push = () => { if (buf) { raw.push({ text: buf, cut: open }); buf = ''; } };
  for (const ch of String(src ?? '')) {
    if (ch === '{' && open < 0) { push(); open = groups++; } else if (ch === '}' && open >= 0) { push(); open = -1; } else if (/\s/.test(ch)) push(); else buf += ch;
  }
  push();
  const used = [...new Set(raw.filter((w) => w.cut >= 0).map((w) => w.cut))].sort((a, b) => a - b);
  return { words: raw.map((w) => ({ text: w.text, cut: w.cut < 0 ? -1 : used.indexOf(w.cut) })), cuts: used.length };
}

/** Greedy lines for the words not in `gone`: [{ row, x } | null], and how many rows. `measure` is the line's width; `align` start or center. */
export function flow(widths, measure, gap, gone, align = 'start') {
  const out = widths.map(() => null), lines = [[]];
  let x = 0;
  widths.forEach((w, i) => {
    if (gone.has(i)) return;
    if (x > 0 && x + w > measure + 1e-6) { lines.push([]); x = 0; }
    lines.at(-1).push(i);
    out[i] = { row: lines.length - 1, x };
    x += w + gap;
  });
  if (align === 'center') {
    for (const ln of lines) {
      if (!ln.length) continue;
      const end = ln.at(-1), span = out[end].x + widths[end];
      for (const i of ln) out[i].x += (measure - span) / 2;
    }
  }
  return { pos: out, rows: lines.filter((l) => l.length).length || 1 };
}

/** The line laid out once for every state: state 0 with every word, state j with the first j cuts gone. */
export function states(words, cuts, widths, measure, gap, align) {
  const out = [];
  for (let j = 0; j <= cuts; j++) {
    const gone = new Set(words.flatMap((w, i) => (w.cut >= 0 && w.cut < j ? [i] : [])));
    out.push(flow(widths, measure, gap, gone, align));
  }
  return out;
}

/** Where a word is and how many rows the line has, while cut j has closed up by k[j] (0 to 1): the sum of the steps taken so far. */
export function placeAt(words, laid, k) {
  const pos = words.map((w, i) => {
    let { row, x } = laid[0].pos[i];
    for (let j = 1; j < laid.length; j++) {
      if (w.cut >= 0 && w.cut < j) break;   // gone from here on: it stays where it was
      const a = laid[j - 1].pos[i], b = laid[j].pos[i];
      row += k[j - 1] * (b.row - a.row);
      x += k[j - 1] * (b.x - a.x);
    }
    return { row, x };
  });
  let rows = laid[0].rows;
  for (let j = 1; j < laid.length; j++) rows += k[j - 1] * (laid[j].rows - laid[j - 1].rows);
  return { pos, rows };
}

/** Seeded bar heights, 0 to 1: an envelope that rises and falls over the word, the seed (the word and its place) giving each bar its own. */
export function barHeights(seed, n) {
  return Array.from({ length: n }, (_, i) => {
    const env = Math.sin((Math.PI * (i + 0.5)) / n) ** 0.6;
    return r3(Math.max(0.14, env * (0.3 + 0.7 * randomAt(seed, i))));
  });
}

/** How many bars fit under a word of `w` px at font size `px`: equal bars, the room between them taking up the rest. */
export const barCount = (w, px) => Math.max(3, Math.floor((w + px * BAR_W) / (px * BAR_W * 2)));

/**
 * Each word's seconds { at, end } on the film's clock: from the voice's words when the line is said in the scene, else `pace`
 * apart from `start`. A word the voice does not say arrives with the word before it.
 */
export function wordTimes(texts, clock, span, start, pace) {
  if (!clock || !span) return texts.map((_, i) => ({ at: start + i * pace, end: start + i * pace + pace * 0.8 }));
  const said = spokenTimes(texts, clock.words, span, Math.max(span[0], start));
  return said.map((at, i) => {
    const w = clock.words.find((x) => x.at === at);
    return { at, end: Math.max(at + 0.12, w?.end ?? at + DEFAULT_WORD_S) };
  });
}

/** When each cut happens: the strike as its last word ends, the line closing up as the strike has been drawn. */
export function cutTimes(words, cuts, times) {
  return Array.from({ length: cuts }, (_, j) => {
    const own = words.flatMap((w, i) => (w.cut === j ? [times[i]] : []));
    const strike = Math.max(...own.map((x) => x.end));
    return { strike, close: strike + STRIKE_S + MARK_S };
  });
}


/** The largest font size (px) at which the line's tallest state, with the strip, stands inside `room` px; `w0` are the word widths at `px0`. */
export function fitPx(words, cuts, w0, px0, measure, align, room) {
  const tall = (px) => {
    const k = px / px0;
    return states(words, cuts, w0.map((w) => w * k), measure, px * GAP, align)[0].rows * ROW * px + (STRIP_H + STRIP_GAP) * px;
  };
  let lo = px0 * 0.4, hi = px0 * 4;
  if (tall(lo) > room) return lo;
  for (let i = 0; i < 16; i++) { const mid = (lo + hi) / 2; if (tall(mid) <= room) lo = mid; else hi = mid; }
  return lo;
}

/**
 * The strip: `n` bars across the scene's speech, each in the word said at its moment (a low level between words). Bar i has the time `ti`, the
 * word `word` (-1 in a silence), its level `h` (0 to 1, seeded) and the cut its word belongs to (`cut`, -1 for none).
 */
export function stripBars(words, times, n) {
  const t0 = Math.min(...times.map((x) => x.at)) - 0.05, t1 = Math.max(...times.map((x) => x.end)) + 0.1;
  const out = Array.from({ length: n }, (_, i) => {
    const ti = t0 + ((i + 0.5) / n) * (t1 - t0);
    const wi = times.findIndex((x) => ti >= x.at - 0.02 && ti <= x.end + 0.02);
    if (wi < 0) return { i, ti, word: -1, h: 0.1, cut: -1 };
    const u = clamp01((ti - times[wi].at) / Math.max(0.05, times[wi].end - times[wi].at));
    const env = Math.sin(Math.PI * (0.1 + 0.8 * u)) ** 0.6;
    return { i, ti, word: wi, h: r3(Math.max(0.16, env * (0.35 + 0.65 * randomAt(`${words[wi].text}:${wi}`, i)))), cut: words[wi].cut };
  });
  return { bars: out, t0, t1 };
}

/** Where the strip's bars stand while the cuts have closed by `k` (0 to 1 each): slot widths, their running sum, and the stretch that keeps the strip across its width. */
export function stripLayout(bars, k) {
  const g = bars.map((b) => (b.cut >= 0 ? 1 - smooth(k[b.cut] ?? 0) : 1));
  const x = [];
  let acc = 0;
  for (const w of g) { x.push(acc); acc += w; }
  const stretch = acc > 0 ? bars.length / acc : 1;
  return { g, x, total: acc, stretch };
}

const closeSpring = (u, s) => (u <= 0 ? 0 : clamp01(spring(u, { bounce: 0, period: s })));

/**
 * Everything the line shows at time t: for every word how far it has arrived, its strike, its bars' collapse and playhead, how far it has faded
 * out, where it stands; and how many rows the line takes. t = Infinity is the rest: the clean sentence.
 */
export function frame(model, t) {
  const { words, laid, times, cutAt, closeS, start = -Infinity } = model;
  const k = cutAt.map((c) => closeSpring(t - c.close, closeS));
  const { pos, rows } = placeAt(words, laid, k);
  const lastEnd = Math.max(...times.map((x) => x.end));
  const clean = cutAt.length ? k.at(-1) : smooth(clamp01((t - lastEnd) / 0.4));
  return {
    rows, clean,
    words: words.map((w, i) => {
      const c = w.cut >= 0 ? cutAt[w.cut] : null;
      return {
        i, x: pos[i].x, row: pos[i].row,
        arrive: i === 0 && times[0].at - start < FIRST_S ? 1 : smooth(clamp01((t - times[i].at + 0.06) / WORD_IN)),
        play: clamp01((t - times[i].at) / Math.max(0.12, times[i].end - times[i].at)),
        strike: c ? smooth(clamp01((t - c.strike) / STRIKE_S)) : 0,
        collapse: c ? smooth(clamp01((t - c.strike - STRIKE_S) / COLLAPSE_S)) : 0,
        gone: c ? k[w.cut] : 0,
      };
    }),
  };
}

function build(host, model, f, prm, t) {
  const doc = host.ownerDocument;
  host.textContent = '';
  const wave = prm.bars !== 'none';
  host.style.height = `${r3(f.rows * ROW + (wave ? STRIP_H + STRIP_GAP : 0))}em`;
  for (const w of f.words) {
    const word = model.words[w.i], cut = word.cut >= 0;
    const a = prm.enter === 'fade' ? w.arrive : (w.arrive > 0.001 ? 1 : 0);   // a word is at full strength or not there: no half-visible text
    if (a <= 0.001 || w.gone >= 0.9) continue;
    const el = doc.createElement('span');
    el.className = `mm-edit__w${cut ? ' mm-edit__w--cut' : ''}`;
    const tx = doc.createElement('span');
    tx.className = 'mm-edit__t';
    tx.textContent = word.text;
    if (cut) tx.style.color = `color-mix(in srgb, var(--mm-accent-text) ${r3(w.strike * 100)}%, var(--mm-color-ink))`;
    el.append(tx);
    if (cut && w.strike > 0) {
      const s = doc.createElement('span');
      s.className = 'mm-edit__strike';
      s.style.width = `${r3(w.strike * 100)}%`;
      el.append(s);
    }
    const lift = prm.enter === 'rise' ? (1 - w.arrive) * 0.12 : 0;
    const drop = cut ? w.collapse * 0.3 : 0;
    el.style.transform = `translate(${r3(w.x)}px, ${r3(w.row * ROW + lift + drop)}em)${prm.enter === 'pop' ? ` scale(${r3(1 + 0.15 * (1 - w.arrive))})` : ''}${w.gone > 0 ? ` scaleX(${r3(Math.max(0.001, 1 - smooth(w.gone)))})` : ''}`;
    if (w.gone > 0) el.style.transformOrigin = '0 0';
    el.style.opacity = String(r3(a));
    host.append(el);
  }
  if (wave) buildStrip(host, model, f, t);
}

/** The waveform strip: bars across the width, lit up to the playhead; a cut's bars turn accent, are marked at both ends, drop out and the rest closes up. */
function buildStrip(host, model, f, t) {
  const doc = host.ownerDocument;
  const strip = doc.createElement('span');
  strip.className = 'mm-edit__strip';
  strip.style.top = `${r3(f.rows * ROW + STRIP_GAP)}em`;
  strip.style.height = `${STRIP_H}em`;
  const { bars, t0, t1 } = model.strip, n = bars.length, k = model.cutAt.map((c) => closeSpring(t - c.close, model.closeS));
  const L = stripLayout(bars, k), pct = (x) => r3((x * L.stretch * 100) / n);
  const cutLook = model.cutAt.map((c) => ({ strike: smooth(clamp01((t - c.strike) / STRIKE_S)), drop: smooth(clamp01((t - c.strike - STRIKE_S) / COLLAPSE_S)) }));
  const first = {}, last = {};
  bars.forEach((b) => { if (b.cut >= 0) { first[b.cut] ??= b.i; last[b.cut] = b.i; } });
  bars.forEach((b) => {
    if (L.g[b.i] < 0.02) return;
    const bar = doc.createElement('i');
    const look = b.cut >= 0 ? cutLook[b.cut] : null;
    const level = b.h * (look ? 1 - 0.6 * look.drop : 1);
    bar.style.left = `${pct(L.x[b.i])}%`;
    bar.style.width = `${r3((L.g[b.i] * L.stretch * 100) / n * 0.5)}%`;
    bar.style.height = `${r3(level * 100)}%`;
    bar.style.top = `${r3(50 - level * 50 + (look ? look.drop * 60 : 0))}%`;
    if (look && look.strike > 0.01) bar.dataset.cut = '';
    bar.style.opacity = String(t >= b.ti ? 1 : 0.32);
    strip.append(bar);
  });
  model.cutAt.forEach((c, j) => {
    const look = cutLook[j];
    if (look.strike < 0.01 || k[j] > 0.9 || first[j] === undefined) return;
    for (const [at, edge] of [[first[j], 0], [last[j] + 1, 0]]) {
      const m = doc.createElement('i');
      m.className = 'mm-edit__mark';
      m.style.left = `${pct(L.x[Math.min(at, n - 1)] + (at >= n ? L.g[n - 1] : 0))}%`;
      m.style.transform = `scaleY(${r3(look.strike)})`;
      void edge;
      strip.append(m);
    }
  });
  // the playhead stands where the speech has got to
  const q = clamp01((t - t0) / (t1 - t0)) * n, qi = Math.min(n - 1, Math.floor(q));
  const head = doc.createElement('i');
  head.className = 'mm-edit__head';
  head.style.left = `${pct(L.x[qi] + (q - qi) * L.g[qi])}%`;
  strip.append(head);
  host.append(strip);
}

export default {
  name: 'edit-line',
  group: 'text',
  dur: 'quick',
  words: true,   // the kit loads the voice's words (`<track>.words.json`) for a piece that uses this pattern
  params,
  at(el, p, ctx) {
    const prm = { ...DEFAULTS, ...ctx.params };
    const host = el.querySelector(':scope > .mm-edit') ?? el;
    const { words, cuts } = parseLine(String(prm.line || el.textContent || ''));
    if (!words.length) return;
    const doc = el.ownerDocument, win = doc.defaultView;
    host.dataset.fs0 ??= host.style.fontSize;   // the size the slot was given (the kit's headline fit), kept to start each pass from
    host.style.fontSize = host.dataset.fs0;
    const px0 = parseFloat(win.getComputedStyle(host).fontSize) || 16;
    const align = win.getComputedStyle(el).textAlign === 'center' ? 'center' : 'start';
    const root = win.getComputedStyle(doc.documentElement);
    const frameH = parseFloat(root.getPropertyValue('--mm-frame-h')) || 0, safe = parseFloat(root.getPropertyValue('--mm-safe')) || 0;
    const room = frameH ? (frameH - safe * 3) * 0.92 : Infinity;   // the tallest state of the line, with its strip, fills the safe box and no more
    host.textContent = '';
    const w0 = words.map((w) => {
      const m = doc.createElement('span');
      m.className = 'mm-edit__t mm-edit__probe';
      m.textContent = w.text;
      host.append(m);
      return m.offsetWidth;
    });
    host.textContent = '';
    const measure = host.clientWidth || el.clientWidth;
    let px = px0;
    if (Number.isFinite(room)) { px = fitPx(words, cuts, w0, px0, measure, align, room); px = px0 * 1.15 ** Math.floor(Math.log(px / px0) / Math.log(1.15) + 1e-9);   // a few steps of size, so the lines of a film share them
      host.style.fontSize = `${r3(px)}px`; }
    const widths = w0.map((w) => w * (px / px0)), gap = px * GAP;
    const laid = states(words, cuts, widths, measure, gap, align);
    const clock = ctx.footage?.words?.length ? ctx.footage : ctx.voice?.words?.length ? ctx.voice : null;
    const film = ctx.u != null && ctx.t != null && !ctx.deck;
    const pace = Math.min(0.8, Math.max(0.15, Number(prm.pace) || 0.32));
    const times = wordTimes(words.map((w) => w.text), clock, ctx.span, film ? ctx.t - ctx.u : 0, pace);
    const cutAt = cutTimes(words, cuts, times);
    let closeS = Math.min(1.2, Math.max(0.2, Number(prm.close) || 0.55));
    // the last cut must have closed up before the scene ends, so the line is whole at its last frame
    if (film && ctx.span && cutAt.length) closeS = Math.max(0.2, Math.min(closeS, ctx.span[1] - 0.06 - Math.max(...cutAt.map((c) => c.close))));
    const strip = stripBars(words, times, Math.max(40, Math.min(110, Math.round(measure / (px * 0.17)))));
    const model = { start: film ? ctx.t - ctx.u : -Infinity, words, laid, times, cutAt, closeS, strip, bars: widths.map((w, i) => barHeights(`${words[i].text}:${i}`, barCount(w, px))) };
    const last = Math.max(...times.map((x) => x.end), ...cutAt.map((c) => c.close + model.closeS * 2));
    const t = film ? (ctx.span && ctx.t >= ctx.span[1] - 1e-6 ? Infinity : ctx.t) : (p >= 1 ? Infinity : p * last);
    build(host, model, frame(model, t), prm, t);
  },
};
