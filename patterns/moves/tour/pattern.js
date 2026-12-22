// moves/tour: one camera travels across one board, stop by stop. The board is a layout whose cards (the layout's
// [data-card] slots, in the order they arrive) sit on one surface; the camera is close on the first, travels along a
// line to the next, and so on, then draws back to see the whole. The camera eases out of one stop and into the next on
// the curve that joins the two cards, with a slight pull back in the middle of a long trip; a line is drawn along that
// curve as the camera goes, under the cards, and stays.
// Times come from the cards themselves: a card's `data-at` (seconds into the scene, set by the kit from its beat) is when
// it arrives and the camera lands on it a moment later, never leaving a stop before `dwell` seconds have gone, so the
// words at each stop can be read. Everything is a pure function of the scene's seconds: any seek order draws the same frame.
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const clamp01 = (x) => clamp(x, 0, 1);
const lerp = (a, b, k) => a + (b - a) * k;
const r2 = (x) => Math.round(x * 100) / 100;
const r3 = (x) => Math.round(x * 1000) / 1000;
const NS = 'http://www.w3.org/2000/svg';
const SAMPLES = 40;

const params = {
  fill: { type: 'number', default: 0.7, meaning: 'how much of the frame a card takes at its stop, in its tighter direction, 0.45 to 0.9' },
  travel: { type: 'number', default: 1.1, meaning: 'seconds a trip of one frame width takes, 0.5 to 2.5; longer trips take a little longer, shorter ones a little less' },
  dwell: { type: 'number', default: 1.2, meaning: 'the least seconds the camera stays on a stop so its words can be read, 0.6 to 4' },
  land: { type: 'number', default: 0.45, meaning: 'seconds after a card arrives that the camera lands on it, 0 to 1.5' },
  out: { type: 'number', default: 1.6, meaning: 'seconds the camera takes to draw back to the whole board at the end, 0.6 to 3; 0 stays on the last card' },
  pull: { type: 'number', default: 0.5, meaning: 'how far the camera draws back in the middle of a long trip, 0 to 1 (0 none)' },
  push: { type: 'number', default: 0.04, meaning: 'the slow push in on a stop while the camera stays, as a share of its size, 0 to 0.1' },
  line: { type: 'enum(draw|none)', default: 'draw', meaning: 'draw: a line along each trip, under the cards; none: no line' },
  ink: { type: 'enum(accent|ink|muted)', default: 'accent', meaning: 'the palette role the line is drawn in' },
  weight: { type: 'number', default: 0.006, meaning: 'the line\'s weight as a share of the frame\'s short side, 0.002 to 0.02' },
};
const DEFAULTS = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.default]));

/** The numbers the plan is made from, from the beat's params, each held inside its range. */
export function optionsOf(prm = {}) {
  const p = { ...DEFAULTS, ...prm }, num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
  return {
    fill: clamp(num(p.fill, 0.7), 0.45, 0.9), travel: clamp(num(p.travel, 1.1), 0.5, 2.5), dwell: clamp(num(p.dwell, 1.2), 0.6, 4),
    land: clamp(num(p.land, 0.45), 0, 1.5), out: p.out === 0 || p.out === '0' ? 0 : clamp(num(p.out, 1.6), 0.6, 3),
    pull: clamp(num(p.pull, 0.5), 0, 1), push: clamp(num(p.push, 0.04), 0, 0.1), line: p.line === 'none' ? 'none' : 'draw',
    ink: ['accent', 'ink', 'muted'].includes(p.ink) ? p.ink : 'accent', weight: clamp(num(p.weight, 0.006), 0.002, 0.02),
  };
}

/** The pose that frames a card box { cx, cy, w, h } so that it takes `fill` of the frame in its tighter direction: { cx, cy, s }. */
export function framing(box, view, fill) {
  return { cx: box.cx, cy: box.cy, s: Math.min((fill * view.W) / box.w, (fill * view.H) / box.h) };
}

/** The pose that shows every card, centred, inside the margin; never smaller than the frame and never over 1.6 x. */
export function whole(boxes, view) {
  const x0 = Math.min(...boxes.map((b) => b.cx - b.w / 2)), x1 = Math.max(...boxes.map((b) => b.cx + b.w / 2));
  const y0 = Math.min(...boxes.map((b) => b.cy - b.h / 2)), y1 = Math.max(...boxes.map((b) => b.cy + b.h / 2));
  const m = view.margin ?? 0;
  const s = clamp(Math.min((view.W - 2 * m) / (x1 - x0), (view.H - 2 * m) / (y1 - y0)), 1, 1.6);
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, s };
}

/** Whether the line between two cards leaves sideways (true) or up and down, by which way the cards lie compared with their own size. */
export const sideways = (a, b) => Math.abs(b.cx - a.cx) / ((a.w + b.w) / 2) >= Math.abs(b.cy - a.cy) / ((a.h + b.h) / 2);

/** The curve from one card's centre to the next's: an S that leaves along the axis the cards lie on. A cubic { p: [p0, p1, p2, p3] }. */
export function curveBetween(a, b) {
  const side = sideways(a, b), dx = b.cx - a.cx, dy = b.cy - a.cy;
  const p0 = { x: a.cx, y: a.cy }, p3 = { x: b.cx, y: b.cy };
  const p1 = side ? { x: a.cx + dx / 2, y: a.cy } : { x: a.cx, y: a.cy + dy / 2 };
  const p2 = side ? { x: b.cx - dx / 2, y: b.cy } : { x: b.cx, y: b.cy - dy / 2 };
  return { p: [p0, p1, p2, p3], side };
}

/** The point of a cubic at u (0 to 1). */
export function pointAt(curve, u) {
  const [a, b, c, d] = curve.p, v = 1 - u;
  const w = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u];
  return { x: a.x * w[0] + b.x * w[1] + c.x * w[2] + d.x * w[3], y: a.y * w[0] + b.y * w[1] + c.y * w[2] + d.y * w[3] };
}

/** The cubic sampled: [{ u, x, y, at }] where `at` is the length so far, and the whole length. */
export function sample(curve, n = SAMPLES) {
  const pts = [];
  let len = 0, prev = null;
  for (let i = 0; i <= n; i++) {
    const u = i / n, q = pointAt(curve, u);
    if (prev) len += Math.hypot(q.x - prev.x, q.y - prev.y);
    pts.push({ u, ...q, at: len });
    prev = q;
  }
  return { pts, length: len };
}

const inside = (q, box, pad = 0) => Math.abs(q.x - box.cx) <= box.w / 2 + pad && Math.abs(q.y - box.cy) <= box.h / 2 + pad;

/** The part of the curve that shows: from where it leaves the first card to where it reaches the second: { from, to } as u. */
export function visibleSpan(curve, a, b, pad = 0) {
  const s = sample(curve, 64);
  let from = 0, to = 1;
  for (const q of s.pts) { if (inside(q, a, pad)) from = q.u; else break; }
  for (let i = s.pts.length - 1; i >= 0; i--) { if (inside(s.pts[i], b, pad)) to = s.pts[i].u; else break; }
  return { from, to: Math.max(from, to) };
}

/**
 * The tour in time. `cards`: [{ box: { cx, cy, w, h }, at }] in the order they arrive, `d` the scene's seconds, `view`: { W, H, margin }.
 * Each card is landed on `land` s after it arrives, not before the stop before it has lasted `dwell` s and the trip has taken
 * its time; the camera draws back to the whole board after the last. If all that does not fit in the scene it is all
 * compressed evenly, so the end is always the whole board and never a jump.
 */
export function plan(allCards, d, view, opt) {
  const o = { ...optionsOf(), ...opt };
  // a card with `stop: false` is not visited: it arrives while the camera is drawing back and is joined to the last stop by a line
  const stopCards = allCards.filter((c) => c.stop !== false), extras = allCards.filter((c) => c.stop === false);
  const cards = [...stopCards, ...extras];
  const poses = stopCards.map((c) => framing(c.box, view, o.fill));
  const nStops = stopCards.length;
  const trips = [], stops = [];
  let arrive = 0;
  stopCards.forEach((c, k) => {
    if (k === 0) { stops.push({ A: Math.max(0, c.at), pose: poses[0] }); arrive = stops[0].A; return; }
    const dist = Math.hypot(c.box.cx - stopCards[k - 1].box.cx, c.box.cy - stopCards[k - 1].box.cy) * Math.min(poses[k - 1].s, poses[k].s) / view.W;
    const T = clamp(o.travel * (0.7 + 0.5 * dist), 0.6, 2.4);
    const A = Math.max(c.at + o.land, arrive + o.dwell + T);   // the word's time, or as soon as the stop before has been read
    trips.push({ from: k - 1, to: k, D: A - T, A, curve: curveBetween(stopCards[k - 1].box, c.box) });
    stops.push({ A, pose: poses[k] });
    arrive = A;
  });
  extras.forEach((c, e) => trips.push({ from: nStops - 1, to: nStops + e, line: true, D: Math.max(c.at, 0), A: Math.max(c.at, 0) + 0.7, curve: curveBetween(stopCards[nStops - 1].box, c.box) }));
  const final = whole(cards.map((c) => c.box), view);
  const lastStay = arrive + o.dwell;
  const out = o.out > 0 ? { D: lastStay, A: lastStay + o.out, from: poses.at(-1), to: final } : null;
  let end = out ? out.A : arrive + o.dwell;
  // the scene is shorter than the tour: every time is scaled so the whole board is reached a little before the end
  const k = end > d - 0.15 && d > 0.5 ? (d - 0.15) / end : 1;
  const scaled = (x) => r3(x * k);
  return {
    compress: k, opt: o, final, poses, view, cards, nCam: trips.filter((t) => !t.line).length,
    stops: stops.map((s) => ({ ...s, A: scaled(s.A) })),
    trips: trips.map((t) => ({ ...t, D: scaled(t.D), A: scaled(t.A) })),
    out: out ? { ...out, D: scaled(out.D), A: scaled(out.A) } : null,
    lastStay: scaled(lastStay),
  };
}

const logMix = (a, b, e) => Math.exp(lerp(Math.log(a), Math.log(b), e));
const bump = (e) => Math.sin(Math.PI * clamp01(e));
const pushed = (pose, push) => ({ ...pose, s: pose.s * (1 + push) });
const smooth3 = (q) => q * q * (3 - 2 * q);

/**
 * The camera at second t: { cx, cy, s } and where it is: `trip` (the trip it is on, or null) and `e` (how far, 0 to 1, eased).
 * `ease` shapes a trip and the push (the style's move easing); the same t always gives the same pose.
 */
export function poseAt(tour, t, ease = smooth3) {
  const { trips, stops, out, opt, view } = tour;
  // staying on a stop: its pose, pushed in a little more each moment until the camera leaves
  const stay = (k) => {
    const from = stops[k].A, to = k < tour.nCam ? trips[k].D : out ? out.D : tour.lastStay;
    return { ...pushed(stops[k].pose, opt.push * ease(clamp01((t - from) / Math.max(0.01, to - from)))), trip: null, e: 0 };
  };
  for (let i = 0; i < tour.nCam; i++) {
    const tr = trips[i];
    if (t < tr.D) return stay(i);
    if (t >= tr.A) continue;
    const e = ease(clamp01((t - tr.D) / (tr.A - tr.D)));
    const a = pushed(stops[tr.from].pose, opt.push), b = stops[tr.to].pose, c = pointAt(tr.curve, e);
    const far = (Math.hypot(b.cx - a.cx, b.cy - a.cy) * Math.min(a.s, b.s)) / view.W;
    const back = opt.pull * Math.min(0.6, 0.1 + 0.5 * far) * bump(e);
    return { cx: c.x, cy: c.y, s: logMix(a.s, b.s, e) * Math.exp(-back), trip: i, e };
  }
  const last = stops.length - 1;
  if (!out || t < out.D) return stay(last);
  const e = ease(clamp01((t - out.D) / (out.A - out.D))), a = pushed(out.from, opt.push);
  return { cx: lerp(a.cx, out.to.cx, e), cy: lerp(a.cy, out.to.cy, e), s: logMix(a.s, out.to.s, e), trip: null, e: 0, out: e };
}

/** How much of trip i's line is drawn at t, 0 to 1: it runs ahead of the camera and is whole before the camera lands. */
export function drawnAt(tour, i, t, ease = smooth3) {
  const tr = tour.trips[i];
  if (t <= tr.D) return 0;
  if (t >= tr.A) return 1;
  return ease(clamp01(((t - tr.D) / (tr.A - tr.D)) * 1.35));
}

// ---------------------------------------------------------------------------------------------------------------
// the page

/** A card's box in the camera's own pixels, from layout offsets (a transform on it or on the camera does not move it). */
function boxIn(camera, el) {
  let x = 0, y = 0, n = el;
  while (n && n !== camera) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
  return { cx: x + el.offsetWidth / 2, cy: y + el.offsetHeight / 2, w: el.offsetWidth, h: el.offsetHeight };
}

const cardsOf = (camera) => [...camera.querySelectorAll('[data-card]:not([data-empty])')]
  .map((el, i) => ({ el, i, at: Number(el.dataset.at) || 0, stop: el.dataset.pStop !== 'none' }))
  .sort((a, b) => a.at - b.at || a.i - b.i);

function drawLines(camera, field, tour, t, ease, W, H) {
  const doc = camera.ownerDocument, o = tour.opt;
  const svg = doc.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'mm-tour__lines');
  svg.setAttribute('data-mm-overlay', '');
  svg.setAttribute('viewBox', `0 0 ${r2(W)} ${r2(H)}`);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('data-keep', '');
  const wt = Math.min(W, H) * o.weight;
  svg.style.setProperty('--mm-tour-weight', r3(wt));
  svg.dataset.ink = o.ink;
  tour.trips.forEach((tr, i) => {
    const h = drawnAt(tour, i, t, ease);
    if (h <= 0) return;
    const a = tour.cards[tr.from].box, b = tour.cards[tr.to].box;
    const span = visibleSpan(tr.curve, a, b, wt), head = lerp(span.from, span.to, h);
    const pts = Array.from({ length: 25 }, (_, k) => pointAt(tr.curve, lerp(span.from, head, k / 24)));
    const path = doc.createElementNS(NS, 'path');
    path.setAttribute('d', pts.map((q, k) => `${k ? 'L' : 'M'}${r2(q.x)} ${r2(q.y)}`).join(' '));
    svg.append(path);
    const dot = (q) => { const c = doc.createElementNS(NS, 'circle'); c.setAttribute('cx', r2(q.x)); c.setAttribute('cy', r2(q.y)); c.setAttribute('r', r2(wt * 1.7)); svg.append(c); };
    dot(pts[0]);
    if (h >= 1) dot(pts.at(-1));
  });
  field.prepend(svg);
}

export default {
  name: 'tour',
  group: 'moves',
  dur: 'slow',
  afterItems: false,
  params,
  at(camera, p, ctx) {
    const W = camera.offsetWidth, H = camera.offsetHeight;
    const cards = cardsOf(camera);
    if (!W || !H || !cards.length) return;
    const opt = optionsOf(ctx.params ?? {});
    const d = ctx.d > 0 ? ctx.d : 1;
    const t = ctx.u != null ? ctx.u : clamp01(p) * d;
    // with no clock to read (a deck), the cards are landed on evenly across the scene
    const timed = cards.map((c, i) => ({ ...c, at: ctx.u != null ? c.at : (i / cards.length) * d }));
    const safe = parseFloat(camera.ownerDocument.defaultView.getComputedStyle(camera.ownerDocument.documentElement).getPropertyValue('--mm-safe')) || 0;
    const view = { W, H, margin: safe * 1.15 };
    const tour = plan(timed.map((c) => ({ box: boxIn(camera, c.el), at: c.at, stop: c.stop })), d, view, opt);
    const ease = (q) => (ctx.ease ? ctx.ease('move', q) : smooth3(q));
    const pose = poseAt(tour, p >= 1 && ctx.u == null ? Infinity : t, ease);
    const field = cards[0].el.closest('[data-field]') ?? camera;
    if (opt.line === 'draw') drawLines(camera, field, tour, p >= 1 && ctx.u == null ? Infinity : t, ease, field.offsetWidth || W, field.offsetHeight || H);
    camera.style.transformOrigin = '0 0';
    camera.style.transform = `translate(${r2(W / 2 - pose.s * pose.cx)}px, ${r2(H / 2 - pose.s * pose.cy)}px) scale(${r3(pose.s)})`;
  },
};
