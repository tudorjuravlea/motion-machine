// data/pencil-chart: a chart drawn by a pencil you can see. One slot (`chart`) draws the axes, the line or the bars and the pencil;
// each value label is its own slot (`mark-1` .. `mark-8`) whose beat arrives on the word that says the figure, so the sound cues
// and the words come from the beats, and this pattern reads their arrival times and lands the line on each of them.
// The pencil is drawn here (barrel, wooden cone, lead) with its tip at the origin of its own drawing, and the tip is moved to the
// end of the stroke being drawn, so the two are one point. Every stroke is a function of the instant alone: the axis, then for each mark
// a short stroke that ends exactly at the mark's landing; between strokes the pencil is lifted and carried to the next start.
// The scale starts at zero always. At rest everything is drawn, the pencil lies on the end of the last stroke, and nothing moves.
// Writes the SVG of the chart slot; on a mark slot it writes left, top, translate, scale and opacity and stacks the figure twice
// (muted under, ink over) so the figure falls back from ink to muted by opacity alone.
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const r2 = (x) => Math.round(x * 100) / 100;
const num = (v, d, lo, hi) => { const n = Number(v); return Math.min(hi, Math.max(lo, Number.isFinite(n) && v !== '' && v != null ? n : d)); };

/** The line reaches a mark this long after the mark's beat starts, and the figure shows from then. */
export const LAND_S = 0.1;
/** Seconds a figure takes to pop in, and to fall back from ink to muted after it has landed (the wait, then the fade). */
export const POP_S = 0.2;
export const FALL_WAIT_S = 0.5;
export const FALL_S = 0.6;
/** The least time between two marks: marks said closer than this land late, in turn. */
export const MIN_GAP_S = 0.55;
const AXIS_FROM_S = 0.12;
const PUT_DOWN_S = 0.5;   // seconds the pencil rests on its last mark
const LIFT_OFF_S = 0.3;   // seconds it takes to leave the page
const TILT = 24;   // degrees the pencil leans to the right of upright

const params = {
  type: { type: 'enum(line|bars)', default: 'line', meaning: 'a line through the marks, or one bar for each' },
  values: { type: 'string', default: '', meaning: 'the figures, a comma list, zero or more (a scale always starts at zero), up to eight' },
  labels: { type: 'string', default: '', meaning: 'one short name for each figure under the axis, separated by |' },
  pick: { type: 'number', default: 0, meaning: 'the mark picked out in the accent, counted from 1; 0 is the last' },
  weight: { type: 'number', default: 1, meaning: 'how thick the pencil line is, a multiple of its own size, 0.5 to 2' },
  rough: { type: 'number', default: 1, meaning: 'how much the hand shakes along a stroke, 0 (ruled) to 2' },
  grid: { type: 'boolean', default: true, meaning: 'two faint rules across the plot at half and at the top of the scale' },
  role: { type: 'enum(chart|mark)', default: 'chart', meaning: 'chart for the slot that draws; mark is read from the slot name `mark-<n>` and needs no setting' },
};

/** The virtual box the chart is drawn in, [width, height]; the layout gives the slot the same shape. */
export const FRAMES = { '9x16': [1000, 1250], '1x1': [1000, 540], '4x5': [1000, 880], '16x9': [1700, 640] };
export const boxOf = (format) => FRAMES[format] ?? FRAMES['9x16'];

/** The figures: numbers at or above zero, at most eight. */
export function parseValues(s) {
  return String(s ?? '').split(/[,;\s]+/).filter(Boolean).map(Number).filter(Number.isFinite).map((v) => Math.max(0, v)).slice(0, 8);
}

/** The top of a scale that holds `m`: 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8 or 10 times a power of ten. */
export function niceMax(m) {
  if (!(m > 0)) return 1;
  const e = 10 ** Math.floor(Math.log10(m));
  for (const k of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (k * e >= m * (1 - 1e-9)) return k * e;
  return 10 * e;
}

/** Where everything stands in a box W by H: the axes, the scale (from zero), and each mark. */
export function geometry(type, values, W, H) {
  const n = values.length;
  const x0 = W * 0.13, x1 = W * 0.9, y0 = H * 0.86, y1 = H * 0.07;
  const vmax = niceMax(Math.max(...values, 0) * 1.2);
  const pitch = (x1 - x0) / (n + 0.35);
  const xs = values.map((_, i) => x0 + (i + 1) * pitch);   // the first point stands a whole step in from the axis: its figure fits between
  const ys = values.map((v) => y0 - (v / vmax) * (y0 - y1));
  return { type, W, H, n, x0, x1, y0, y1, vmax, pitch, xs, ys, barW: pitch * 0.56 };
}

const ease = (x) => { const q = clamp01(x); return q * q * (3 - 2 * q); };
const lenOf = (path) => path.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - path[i][0], p[1] - path[i][1]), 0);
const leg = (kind, draw, path, t0, t1, idx, seed) => ({ kind, draw, path, len: lenOf(path), t0, t1, idx, seed });

/**
 * The strokes in order, each with the seconds it is drawn in: the axis; then for a line, a carry to the first mark and a stroke
 * from each mark to the next; for bars, a carry to the foot of each bar and the bar's stroke up. Every stroke ends on the mark's
 * landing (`lands`, scene seconds, one for each figure). Marks closer than MIN_GAP_S land late, in turn. The legs never overlap.
 * Returns { legs, lands (as used), axisEnd, end }.
 */
export function timeline(geo, lands) {
  const n = geo.n;
  const L = [];
  const first = AXIS_FROM_S;
  const axisS = Math.min(1, Math.max(0.45, (lands[0] ?? 2) - first - 1.0));
  const axisEnd = first + axisS;
  lands.forEach((m, i) => { L[i] = Math.max(m, i === 0 ? axisEnd + 0.85 : L[i - 1] + MIN_GAP_S); });
  const legs = [leg('axis', true, [[geo.x0, geo.y1], [geo.x0, geo.y0], [geo.x1, geo.y0]], first, axisEnd, -1, 0)];
  let pos = [geo.x1, geo.y0], prevEnd = axisEnd;
  for (let i = 0; i < n; i++) {
    const m = L[i], avail = m - prevEnd;
    if (geo.type === 'bars') {
      const dS = Math.min(0.8, Math.max(0.2, avail * 0.62)), mv = Math.max(0.08, Math.min(0.3, avail - dS));
      legs.push(leg('move', false, [pos, [geo.xs[i], geo.y0]], m - dS - mv, m - dS, i, 0));
      legs.push(leg('bar', true, [[geo.xs[i], geo.y0], [geo.xs[i], geo.ys[i]]], m - dS, m, i, i + 1));
      pos = [geo.xs[i], geo.ys[i]];
    } else if (i === 0) {
      legs.push(leg('move', false, [pos, [geo.xs[0], geo.ys[0]]], m - 0.4, m, 0, 0));
      pos = [geo.xs[0], geo.ys[0]];
    } else {
      const dS = Math.min(1.2, Math.max(0.2, avail * 0.8));
      legs.push(leg('seg', true, [pos, [geo.xs[i], geo.ys[i]]], m - dS, m, i, i + 1));
      pos = [geo.xs[i], geo.ys[i]];
    }
    prevEnd = m;
  }
  return { legs, lands: L, axisEnd, end: (L[n - 1] ?? axisEnd) + FALL_WAIT_S + FALL_S };
}

/** The point a fraction `e` (0..1) of the way along a stroke, with the hand's shake across the line; exactly the ends at 0 and 1. */
export function pointOn(lg, e, shake = 1, size = 1000) {
  const q = clamp01(e);
  let s = q * lg.len, a = lg.path[0], b = lg.path[1], k = 0;
  for (let i = 1; i < lg.path.length; i++) {
    a = lg.path[i - 1]; b = lg.path[i];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    k = d ? Math.min(1, s / d) : 0;
    if (s <= d) break;
    s -= d;
  }
  const x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k;
  if (!lg.draw || !shake || lg.len === 0) return [x, y];
  const run = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / run, ny = (b[0] - a[0]) / run;
  const along = q * lg.len, sd = lg.seed;
  const noise = Math.sin(along * 0.045 + sd * 1.7) * 0.6 + Math.sin(along * 0.113 + sd * 3.1) * 0.4;
  const amp = size * 0.0032 * shake * Math.sin(Math.PI * q) * (lg.kind === 'bar' ? 0.35 : lg.kind === 'axis' ? 0.35 : 1);
  return [x + nx * amp * noise, y + ny * amp * noise];
}

/** What is true at scene second T: each stroke's progress, the pencil's tip and whether it is drawing, which marks have landed. */
export function stateAt(model, T) {
  const { legs, lands } = model;
  const prog = legs.map((l) => ease((T - l.t0) / (l.t1 - l.t0)));
  let k = -1;
  legs.forEach((l, i) => { if (T >= l.t0) k = i; });
  const cur = legs[Math.max(0, k)];
  return { prog, leg: Math.max(0, k), drawing: k >= 0 && cur.draw && T < cur.t1, landed: lands.map((m) => T >= m), cur, curE: k < 0 ? 0 : prog[k] };
}

/** The pencil's tip, in the chart's box. */
export function tipAt(model, T, shake = 1, size = 1000) {
  const st = stateAt(model, T);
  return pointOn(st.cur, st.curE, shake, size);
}

/** 1 while the pencil is on the page, falling to 0 when it has finished: it is put down for a moment, then lifted off. */
export const pencilK = (T, model) => 1 - clamp01((T - model.legs.at(-1).t1 - PUT_DOWN_S) / LIFT_OFF_S);

/** 0 fresh (ink) to 1 fallen back (muted), for a mark landed at `land`. */
export const fallK = (T, land) => clamp01((T - land - FALL_WAIT_S) / FALL_S);

const polyline = (pts) => pts.map(([x, y]) => `${r2(x)},${r2(y)}`).join(' ');
function partial(lg, e, shake, size) {
  if (e <= 0) return null;
  const n = Math.max(2, Math.ceil((lg.len * e) / 12));
  const pts = [];
  for (let k = 0; k <= n; k++) pts.push(pointOn(lg, (e * k) / n, shake, size));
  return pts;
}

// the pencil, tip at its origin and its body going up (negative y): the lead, the wood, the painted barrel in three facets,
// the ferrule and the eraser. The light is from the upper left: the right facet is the dark one, the shadow falls down and right.
function pencilSvg(w, L) {
  const t = L - w; // the top of the barrel under the ferrule
  const wood = `0,0 ${r2(-0.5 * w)},${r2(-1.4 * w)} ${r2(0.5 * w)},${r2(-1.4 * w)}`;
  const barrel = `${r2(-0.5 * w)},${r2(-1.4 * w)} ${r2(-0.25 * w)},${r2(-1.8 * w)} 0,${r2(-1.4 * w)} ${r2(0.25 * w)},${r2(-1.8 * w)} ${r2(0.5 * w)},${r2(-1.4 * w)} ${r2(0.5 * w)},${r2(-t)} ${r2(-0.5 * w)},${r2(-t)}`;
  return `<polygon class="mm-pencil__wood" points="${wood}"/>`
    + `<polygon class="mm-pencil__shade" points="0,0 ${r2(0.5 * w)},${r2(-1.4 * w)} ${r2(0.12 * w)},${r2(-1.4 * w)}"/>`
    + `<polygon class="mm-pencil__lead" points="0,0 ${r2(-0.15 * w)},${r2(-0.5 * w)} ${r2(0.15 * w)},${r2(-0.5 * w)}"/>`
    + `<polygon class="mm-pencil__barrel" points="${barrel}"/>`
    + `<rect class="mm-pencil__facet" x="${r2(-0.17 * w)}" y="${r2(-t)}" width="${r2(0.34 * w)}" height="${r2(t - 1.5 * w)}"/>`
    + `<rect class="mm-pencil__dark" x="${r2(0.17 * w)}" y="${r2(-t)}" width="${r2(0.33 * w)}" height="${r2(t - 1.45 * w)}"/>`
    + `<rect class="mm-pencil__ferrule" x="${r2(-0.5 * w)}" y="${r2(-(L - 0.3 * w))}" width="${w}" height="${r2(0.7 * w)}"/>`
    + `<line class="mm-pencil__ridge" x1="${r2(-0.5 * w)}" y1="${r2(-(L - 0.5 * w))}" x2="${r2(0.5 * w)}" y2="${r2(-(L - 0.5 * w))}"/>`
    + `<line class="mm-pencil__ridge" x1="${r2(-0.5 * w)}" y1="${r2(-(L - 0.75 * w))}" x2="${r2(0.5 * w)}" y2="${r2(-(L - 0.75 * w))}"/>`
    + `<rect class="mm-pencil__eraser" x="${r2(-0.5 * w)}" y="${r2(-L)}" width="${w}" height="${r2(0.3 * w)}" rx="${r2(0.15 * w)}"/>`
    + `<polygon class="mm-pencil__edge" points="0,0 ${r2(-0.5 * w)},${r2(-1.4 * w)} ${r2(-0.5 * w)},${r2(-L + 0.3 * w)} ${r2(0.5 * w)},${r2(-L + 0.3 * w)} ${r2(0.5 * w)},${r2(-1.4 * w)}"/>`;
}

function readSpec(get) {
  const type = get('type') === 'bars' ? 'bars' : 'line';
  const values = parseValues(get('values'));
  const pickIn = Math.round(num(get('pick'), 0, 0, 8));
  return { type, values, pick: pickIn >= 1 ? Math.min(pickIn, values.length) - 1 : values.length - 1, labels: splitLabels(get('labels')) };
}

/** A list of names given as one text: split at `|`, or at `,` when there is no `|`; one name for each figure. */
export function splitLabels(text) {
  const t = String(text ?? '');
  return t.split(t.includes('|') ? '|' : ',').map((x) => x.trim());
}

/** The landing times with every one inside the scene: none later than `endS` less a short rest, each at least MIN_GAP_S after the one before. */
export function fitLands(lands, endS) {
  const out = lands.slice();
  if (!Number.isFinite(endS)) return out;
  const cap = Math.max(0.5, endS - 0.5);
  for (let i = out.length - 1; i >= 0; i--) out[i] = Math.min(out[i], i === out.length - 1 ? cap : out[i + 1] - MIN_GAP_S);
  return out.map((v, i) => Math.max(v, i * 0.05));
}

/** The scene seconds the marks' beats start, from the `data-at` of their slots, plus the landing delay; null for a missing mark. */
function landsOf(root, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const at = root?.querySelector(`[data-slot="mark-${i + 1}"]`)?.dataset.at;
    out.push(at == null || at === '' ? null : Number(at) + LAND_S);
  }
  const filled = out.map((v, i) => v ?? (out.slice(0, i).filter((x) => x != null).pop() ?? 1.4) + 1);
  return filled;
}

function drawChart(el, p, ctx) {
  const prm = { ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.default])), ...ctx.params };
  const spec = readSpec((k) => prm[k]);
  const [W, H] = boxOf(ctx.format);
  const size = Math.min(W, H);
  el.replaceChildren();
  if (!spec.values.length) return;
  const geo = geometry(spec.type, spec.values, W, H);
  const root = el.closest('[data-scene]');
  const span = ctx.span;
  const model = timeline(geo, fitLands(landsOf(root, geo.n), span ? span[1] - span[0] : Infinity));
  const T = span ? (ctx.t >= span[1] - 1e-6 ? 1e6 : ctx.t - span[0]) : 1e6;
  const st = stateAt(model, T);
  const shake = num(prm.rough, 1, 0, 2), weight = num(prm.weight, 1, 0.5, 2), sw = size * 0.0095 * weight;
  const axisE = st.prog[0], axisK = fallK(T, model.axisEnd - 0.1);
  const gridK = clamp01((T - model.axisEnd) / 0.4);
  let out = '';
  if (prm.grid && gridK > 0) for (const f of [0.5, 1]) out += `<line class="mm-pencil__grid" x1="${r2(geo.x0)}" x2="${r2(geo.x1)}" y1="${r2(geo.y0 - f * (geo.y0 - geo.y1))}" y2="${r2(geo.y0 - f * (geo.y0 - geo.y1))}" stroke-width="${r2(sw * 0.3)}" opacity="${r2(gridK)}"/>`;
  if (gridK > 0) out += `<text class="mm-pencil__tick" x="${r2(geo.x0 - sw * 5)}" y="${r2(geo.y0)}" text-anchor="end" dominant-baseline="middle" opacity="${r2(gridK)}">0</text>`
    + `<text class="mm-pencil__tick" x="${r2(geo.x0 - sw * 5)}" y="${r2(geo.y1)}" text-anchor="end" dominant-baseline="middle" opacity="${r2(gridK)}">${geo.vmax}</text>`;
  const ax = partial(model.legs[0], axisE, shake, size);
  if (ax) out += `<polyline class="mm-pencil__muted" points="${polyline(ax)}" stroke-width="${r2(sw)}"/><polyline class="mm-pencil__ink" points="${polyline(ax)}" stroke-width="${r2(sw)}" opacity="${r2(1 - axisK)}"/>`;
  model.legs.forEach((lg, i) => {
    if (!lg.draw || i === 0) return;
    const pts = partial(lg, st.prog[i], shake, size);
    if (!pts) return;
    const k = fallK(T, model.lands[lg.idx]), picked = lg.idx === spec.pick;
    const bar = lg.kind === 'bar', w = bar ? geo.barW : sw;
    const cap = bar ? 'butt' : 'round';
    const attrs = `points="${polyline(pts)}" stroke-width="${r2(w)}" stroke-linecap="${cap}" stroke-linejoin="round"`;
    out += picked ? `<polyline class="mm-pencil__accent" ${attrs}/>` : `<polyline class="mm-pencil__muted" ${attrs}/><polyline class="mm-pencil__ink" ${attrs} opacity="${r2(1 - k)}"/>`;
  });
  geo.xs.forEach((x, i) => {
    if (!st.landed[i]) return;
    const q = clamp01((T - model.lands[i]) / 0.2), k = fallK(T, model.lands[i]);
    if (spec.type === 'line') {
      const r = sw * (i === spec.pick ? 2.1 : 1.5);
      out += i === spec.pick ? `<circle class="mm-pencil__accentfill" cx="${r2(x)}" cy="${r2(geo.ys[i])}" r="${r2(r * ease(q))}"/><circle class="mm-pencil__ring" cx="${r2(x)}" cy="${r2(geo.ys[i])}" r="${r2(r * 2 * ease(q))}" stroke-width="${r2(sw * 0.45)}"/>`
        : `<circle class="mm-pencil__mutedfill" cx="${r2(x)}" cy="${r2(geo.ys[i])}" r="${r2(r * ease(q))}"/><circle class="mm-pencil__inkfill" cx="${r2(x)}" cy="${r2(geo.ys[i])}" r="${r2(r * ease(q))}" opacity="${r2(1 - k)}"/>`;
    }
    if (spec.labels[i]) out += `<text class="mm-pencil__tick" x="${r2(x)}" y="${r2(geo.y0 + sw * 7)}" text-anchor="middle" dominant-baseline="hanging" opacity="${r2(q)}">${spec.labels[i].replace(/[<&>]/g, '')}</text>`;
  });
  // the pencil: the shadow first (a hard shape, down and to the right: one light for the whole film), then the pencil itself
  const tip = pointOn(st.cur, st.curE, shake, size);
  const pw = Math.min(0.042 * W, 0.068 * H), pl = Math.min(0.34 * H, 0.32 * W), lift = st.drawing ? 0.28 : 0.6;
  const body = pencilSvg(pw, pl);
  const here = pencilK(T, model);
  if (here > 0) out += `<g opacity="${r2(here)}"><g transform="translate(${r2(tip[0] + pw * lift)} ${r2(tip[1] + pw * lift)}) rotate(${TILT})" class="mm-pencil__cast"><polygon points="0,0 ${r2(-0.5 * pw)},${r2(-1.4 * pw)} ${r2(-0.5 * pw)},${r2(-pl)} ${r2(0.5 * pw)},${r2(-pl)} ${r2(0.5 * pw)},${r2(-1.4 * pw)}"/></g>`
    + `<g class="mm-pencil__body" data-tip="${r2(tip[0])},${r2(tip[1])}" transform="translate(${r2(tip[0])} ${r2(tip[1])}) rotate(${TILT})" stroke-width="${r2(pw * 0.045)}">${body}</g></g>`;
  const k = el.clientWidth > 0 ? W / el.clientWidth : 1;   // viewBox units a screen px spans: the labels keep their size on screen
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true" style="--mm-plot-k:${r2(k)}">${out}</svg>`;
}

function drawMark(el, p, ctx) {
  const root = el.closest('[data-scene]');
  const chart = root?.querySelector('[data-slot="chart"]');
  const i = Number(/mark-(\d+)/.exec(el.dataset.slot ?? '')?.[1]) - 1;
  if (!chart || !(i >= 0)) return;
  const get = (k) => chart.getAttribute(`data-p-${k}`);
  const spec = readSpec(get);
  if (i >= spec.values.length) return;
  const [W, H] = boxOf(ctx.format);
  const geo = geometry(spec.type, spec.values, W, H);
  const text = el.dataset.text ?? el.textContent ?? '';
  el.dataset.text = text;
  const picked = i === spec.pick;
  el.classList.toggle('mm-pencil__mark--pick', picked);
  el.style.left = `${r2((geo.xs[i] / W) * 100)}%`;
  el.style.top = `${r2((geo.ys[i] / H) * 100)}%`;
  el.style.translate = 'calc(-100% - var(--mm-space-3)) calc(-100% - var(--mm-space-3))';   // up and left of its mark, a space step clear of the line and the axis
  const q = p >= 1 ? 1 : clamp01((p * (ctx.d || POP_S) - LAND_S) / POP_S);
  el.style.opacity = String(r2(q));
  if (q < 1) el.style.scale = String(r2(0.82 + 0.18 * ease(q)));
  const safe = String(text).replace(/[<&>]/g, '');
  el.innerHTML = `<span class="mm-pencil__fig${picked ? ' mm-pencil__fig--accent' : ''}">${safe}</span>`;
}

export default {
  name: 'pencil-chart',
  group: 'data',
  dur: 'standard',
  params,
  at(el, p, ctx) {
    const role = ctx.params?.role === 'mark' || /^mark-\d+$/.test(el.dataset?.slot ?? '') ? 'mark' : 'chart';
    if (role === 'mark') drawMark(el, p, ctx); else drawChart(el, p, ctx);
  },
};
