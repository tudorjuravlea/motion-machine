// ui/one-shape: one shape that is never cut. It is a button, then a loader, then a player, a slider, a switch, a chart:
// always the same element, which changes its size, its corners and its colour while what is in it swaps through a short
// blur, the old out before the new comes. A cursor causes the changes with clicks, a drag and typing, and the picture
// keeps the shape large in the frame whatever it is. The script names the states in order, one a line.
// Everything is read from the beat's own clock, so any frame can be reached from any other.
import { FEEL, cursorAt, drawCursor, elapsed, enters, heard, keysAt, listOf, part, pointIn, pops, pressAt, rollFigure } from '../../../runtime/kit/ui.js';
import { spring } from '../../../runtime/kit/springs.js';

const clamp01 = (x) => Math.min(1, Math.max(0, x)), smooth = (x) => x * x * (3 - 2 * x), mix = (a, b, k) => a + (b - a) * k, r2 = (x) => Math.round(x * 100) / 100;
/** How one state becomes the next: the width leads and the height trails, so the shape stretches on its way. */
const MORPH = { w: { ...FEEL.lead, bounce: 0.12, period: 0.34 }, h: { ...FEEL.trail, bounce: 0.1, period: 0.46 }, view: { bounce: 0, period: 0.5 } };
const go = (t, job) => (t <= 0 ? 0 : t > 2 ? 1 : spring(t, MORPH[job]));
const KEY = 0.075, TYPE_AT = 0.45;

/**
 * What each state is. `hand`: the cursor does something in it. `dur`: how long it holds the shape, in seconds from the moment the shape starts to become it.
 * `heard`: its sounds, from the same moment. `tone`: the shape's colour. `build(box, state, s)`: draws it `s` seconds in, in em, and
 * returns the cursor's `stops` in it (`{ el, fx, fy, at, press }`, `press` when the whole shape is what is pressed) and `grip`, what holds the cursor while it drags.
 */
export const STATES = {
  button: { hand: true, dur: () => 1.5, tone: 'accent', heard: () => [{ t: 1.38 }],
    build(box, { args: [label] }) { const b = part(box, 'mm-one__button', label); return { stops: [{ el: b, at: 1.38, press: true }] }; } },
  loader: { dur: () => 1.35, tone: 'accent', heard: () => [],
    build(box, _, s) { const r = part(box, 'mm-one__ring'), k = smooth(clamp01((s - 0.2) / 0.95)); r.innerHTML = `<svg viewBox="0 0 40 40"><circle class="mm-one__track" cx="20" cy="20" r="14"/><circle class="mm-one__arc" cx="20" cy="20" r="14" pathLength="1" stroke-dasharray="${r2(k)} 1" transform="rotate(-90 20 20)"/></svg>`; return {}; } },
  done: { dur: () => 1.5, tone: 'accent', heard: () => [{ t: 0.3, cue: 'check' }],
    build(box, { args: [label] }, s) { const b = part(box, 'mm-one__button'), k = clamp01((s - 0.28) / 0.26); const m = part(b, 'mm-one__tick'); m.innerHTML = `<svg viewBox="0 0 20 20"><path d="M4 10.6 8.4 15 16 5.8" pathLength="1" stroke-dasharray="${r2(smooth(k))} 1"${k <= 0 ? ' visibility="hidden"' : ''}/></svg>`; part(b, 'mm-one__word', label); return {}; } },
  player: { hand: true, dur: () => 2.7, heard: () => [{ t: 0.95 }, { t: 2.58 }],
    build(box, { args: [title, by = ''] }, s) {
      const c = part(box, 'mm-one__player'), art = part(c, 'mm-one__art'), txt = part(c, 'mm-one__text'), on = s >= 0.95, k = clamp01((s - 0.95) / 6);
      for (let i = 0; i < 4; i++) part(art, 'mm-one__level').style.height = `${r2(0.5 + (on ? 0.9 * Math.abs(Math.sin((s - 0.95) * (3.1 + i * 0.7) + i)) * clamp01((s - 0.95) / 0.3) : 0))}em`;
      part(txt, 'mm-one__title', title); if (by) part(txt, 'mm-one__sub', by);
      const bar = part(txt, 'mm-one__bar'); part(bar, 'mm-one__fill').style.width = `${r2(18 + k * 60)}%`;
      const play = part(c, 'mm-one__round'), next = part(c, 'mm-one__icon');
      play.innerHTML = `<svg viewBox="0 0 20 20"><path d="${on ? 'M6 4h3v12H6zM11 4h3v12h-3z' : 'M6.5 3.6 16 10 6.5 16.4z'}"/></svg>`; play.style.transform = `scale(${r2(pressAt(s, 0.95))})`;
      next.innerHTML = '<svg viewBox="0 0 20 20"><path d="M4 4l8 6-8 6zM13.5 4h2.5v12h-2.5z"/></svg>'; next.style.transform = `scale(${r2(pressAt(s, 2.58))})`;
      return { stops: [{ el: play, at: 0.95 }, { el: next, at: 2.58 }] };
    } },
  slider: { hand: true, dur: () => 2.3, heard: () => [{ t: 0.72, cue: 'tap' }, { t: 0.8, cue: 'slide', levelDb: -4 }, { t: 1.6, cue: 'tap', levelDb: -3 }],
    build(box, { args: [label, range = '20 > 80'] }, s) {
      const [a, b] = range.split('>').map((x) => Math.min(100, Math.max(0, Number.parseFloat(x) || 0))), held = smooth(clamp01((s - 0.8) / 0.75)), v = mix(a, b ?? a, held);
      const c = part(box, 'mm-one__slider'), top = part(c, 'mm-one__row'); part(top, 'mm-one__title', label); part(top, 'mm-one__figure', String(Math.round(v)));
      const rail = part(c, 'mm-one__rail'); part(rail, 'mm-one__fill').style.width = `${r2(v)}%`; const knob = part(rail, 'mm-one__knob'); knob.style.left = `${r2(v)}%`;
      knob.style.scale = String(r2(1 + 0.18 * (smooth(clamp01((s - 0.7) / 0.1)) - smooth(clamp01((s - 1.6) / 0.16)))));
      return { stops: [{ el: knob, at: 0.72 }], grip: { el: knob, from: 0.72, to: 1.6 } };
    } },
  switch: { hand: true, dur: () => 2, heard: () => [{ t: 0.95, cue: 'toggle-on' }],
    build(box, { args: [label] }, s) {
      const c = part(box, 'mm-one__row mm-one__row--card'); part(c, 'mm-one__title', label);
      const t = part(c, 'mm-one__switch'), on = part(t, 'mm-one__on'), k = part(t, 'mm-one__thumb'), x = s - 1, lead = x <= 0 ? 0 : Math.min(1, spring(x, FEEL.lead)), trail = x <= 0 ? 0 : Math.min(1, spring(x, FEEL.trail));
      on.style.opacity = String(r2(clamp01(x / 0.16))); k.style.left = `${r2(0.2 + trail * 1.7)}em`; k.style.right = `${r2(0.2 + (1 - lead) * 1.7)}em`;   // its front edge runs ahead of its back one
      return { stops: [{ el: t, at: 0.95 }] };
    } },
  tabs: { hand: true, dur: () => 2.1, heard: () => [{ t: 0.95 }, { t: 1.02, cue: 'slide', levelDb: -5 }],
    build(box, { args }, s) {
      const last = /^(.*?)\s*>\s*(\d+)$/.exec(args.at(-1) ?? ''), names = last ? [...args.slice(0, -1), last[1]] : args, to = Math.min(names.length, last ? +last[2] : names.length) - 1;
      const c = part(box, 'mm-one__tabs'), ind = part(c, 'mm-one__ind'), els = names.map((n) => part(c, 'mm-one__tab', n)), x = s - 0.98, lead = x <= 0 ? 0 : Math.min(1, spring(x, FEEL.lead)), trail = x <= 0 ? 0 : Math.min(1, spring(x, FEEL.trail)), A = els[0], B = els[Math.max(0, to)];
      const L = mix(A.offsetLeft, B.offsetLeft, trail), R = mix(A.offsetLeft + A.offsetWidth, B.offsetLeft + B.offsetWidth, lead); ind.style.left = `${r2(L)}px`; ind.style.width = `${r2(R - L)}px`;
      els.forEach((e, i) => { if (i === (x > 0.06 ? to : 0)) e.classList.add('is-on'); });
      return { stops: [{ el: B, at: 0.95 }] };
    } },
  chart: { hand: true, dur: () => 2.6, heard: ({ args }) => numbersOf(args[1]).map((_, i) => pops(0.3 + i * 0.12, -8)).filter((_, i) => i % 2 === 0).concat([{ t: 1.8 }]),
    build(box, { args: [title, data] }, s) {
      const v = numbersOf(data), top = Math.max(...v, 1e-9), hit = v.indexOf(Math.max(...v)), c = part(box, 'mm-one__chart'); part(c, 'mm-one__title', title);
      const plot = part(c, 'mm-one__plot'); let best = plot;
      v.forEach((n, i) => { const col = part(plot, 'mm-one__col'), b = part(col, `mm-one__pillar${i === hit ? ' is-hit' : ''}`), k = s <= 0.26 + i * 0.12 ? 0 : spring(s - 0.26 - i * 0.12, { bounce: 0.12, period: 0.4 }); b.style.height = `${r2(Math.max(0.02, (n / top) * k) * 100)}%`; if (i === hit) { best = b; const tag = part(col, 'mm-one__tag', String(n)); tag.style.opacity = String(r2(clamp01((s - 1.84) / 0.14))); } });
      return { stops: [{ el: best, fy: 0.3, at: 1.8 }] };
    } },
  search: { hand: true, dur: ({ args: [q = ''] }) => TYPE_AT + [...q].length * KEY + 1.5, heard: ({ args: [q = ''] }) => { const e = TYPE_AT + [...q].length * KEY; return [...keysAt(TYPE_AT, e, q), pops(e + 0.1, -6), { t: e + 1.32 }]; },
    build(box, { args: [q = '', ...rows] }, s) {
      const chars = [...q], n = Math.max(0, Math.min(chars.length, Math.floor((s - TYPE_AT) / KEY + 1))), end = TYPE_AT + chars.length * KEY, c = part(box, 'mm-one__search'), f = part(c, 'mm-one__field');
      f.insertAdjacentHTML('beforeend', '<svg class="mm-one__lens" viewBox="0 0 20 20"><circle cx="8.6" cy="8.6" r="5.2"/><path d="M12.6 12.6 17 17"/></svg>'); part(f, 'mm-one__typed', s < TYPE_AT ? '' : chars.slice(0, n).join('')); if (s < end + 0.6) part(f, 'mm-one__caret');
      const els = rows.map((r, i) => { const e = part(c, 'mm-one__hit', r), k = smooth(clamp01((s - end - 0.1 - i * 0.07) / 0.22)); e.style.opacity = String(r2(k)); if (i === 0 && s > end + 0.95) e.classList.add('is-on'); return e; });
      return { stops: [{ el: els[0] ?? f, fx: 0.4, at: end + 1.32 }] };
    } },
  note: { hand: true, dur: () => 2, heard: () => [{ t: 0.24, cue: 'ding', levelDb: -6 }, { t: 1.88 }],
    build(box, { args: [title, text = ''] }) { const c = part(box, 'mm-one__note'), m = part(c, 'mm-one__badge'); m.innerHTML = '<svg viewBox="0 0 20 20"><path d="M10 3a5 5 0 0 1 5 5v3.4l1.4 2.2H3.6L5 11.4V8a5 5 0 0 1 5-5zM8.2 15.4h3.6a1.8 1.8 0 0 1-3.6 0z"/></svg>'; const t = part(c, 'mm-one__text'); part(t, 'mm-one__title', title); if (text) part(t, 'mm-one__sub', text); return { stops: [{ el: c, fx: 0.72, fy: 0.6, at: 1.88, press: true }] }; } },
  number: { dur: () => 2.2, heard: () => [{ t: 0.45, cue: 'counter', levelDb: -4 }],
    build(box, { args: [label, range = ''] }, s) { const [a, b = a] = range.split('>').map((x) => x.trim()), c = part(box, 'mm-one__number'), f = part(c, 'mm-one__big'); rollFigure(f, a, b, s - 0.45); part(c, 'mm-one__sub', label); return {}; } },
  word: { dur: () => 2, tone: 'accent', heard: () => [pops(0.16, -3)],
    build(box, { args: [text] }) { part(box, 'mm-one__name', text); return {}; } },
};
const numbersOf = (s) => String(s ?? '').split(',').map(Number).filter(Number.isFinite).slice(0, 8);

/** The states a script names, in time: `{ kind, args, from, to }` each, seconds into the beat. A line whose kind is unknown is left out; with `loop` the first state comes back at the end. */
export function statesOf(prm) {
  const out = []; let t = 0;
  for (const raw of String(prm?.states ?? '').split('\n')) {
    const m = /^\s*([a-z]+)\s*(.*)$/.exec(raw); if (!m || !STATES[m[1]]) continue;
    const st = { kind: m[1], args: listOf(m[2]) }, d = STATES[st.kind].dur(st);
    out.push({ ...st, from: t, to: t + d }); t += d;
  }
  if (prm?.loop && out.length > 1) out.push({ ...out[0], from: t, to: t + BACK, back: true });
  return out;
}
const BACK = 1.5;   // the first state again, still: long enough for the shape and the cursor to be where they began
/** How long a script lasts, in seconds. */
export const durationOf = (prm) => Math.round((statesOf(prm).at(-1)?.to ?? 1) * 1000) / 1000;

export default {
  name: 'one-shape',
  group: 'ui',
  durationOf,
  stepsOf: (prm) => statesOf(prm).slice(1).map((s) => s.from),
  // what is heard: each press takes the beat's cue; the shape's own change is a soft low swoosh, and what moves in it has its own sound
  contactsOf: (prm) => heard(statesOf(prm).flatMap((s, i) => [enters(s.from + (i ? 0.04 : 0), -6), ...(s.back ? [] : STATES[s.kind].heard(s).map((c) => ({ ...c, t: s.from + c.t })))])),
  params: {
    states: { type: 'string', default: '', meaning: 'the script, one state a line, in order: "button Label", "loader", "done Label", "player Title | By", "slider Label | 20 > 80", "switch Label", "tabs One | Two | Three > 3", "chart Title | 3, 5, 9, 6", "search words | result | result", "note Title | text", "number Label | 120 > 480", "word Name"' },
    loop: { type: 'boolean', default: false, meaning: 'the first state comes back at the end, so the last frame is the first' },
    fill: { type: 'number', default: 1, meaning: 'how large the shape stands in the frame, 0.6 to 1.2' },
  },
  at(el, p, ctx) {
    const prm = ctx.params ?? {}, states = statesOf(prm), doc = el.ownerDocument;
    if (el.dataset.mmLabel === undefined) el.dataset.mmLabel = el.textContent.trim();
    el.replaceChildren(); if (!states.length) return;
    const root = part(el, el.matches('.mm-screen-fx') ? 'mm-ui mm-one' : 'mm-one'), W = root.clientWidth, H = root.clientHeight, em = Number.parseFloat(doc.defaultView.getComputedStyle(root).fontSize), t = Math.min(elapsed(p, ctx), states.at(-1).to);
    if (!W || !H) return;
    let i = states.length - 1; while (i > 0 && t < states[i].from) i--;
    const shape = part(root, 'mm-one__shape'), tint = part(shape, 'mm-one__tint'), size = Math.min(1.2, Math.max(0.6, Number(prm.fill ?? 1)));
    // a state drawn at the time `at`, with the size it has at rest and the scale `v` that makes it large in this frame
    const draw = (n, at) => {
      const st = states[n], kind = STATES[st.kind], box = part(shape, `mm-one__state mm-one__state--${st.kind}`), got = kind.build(box, st, st.back ? 0 : at - st.from);
      const w = box.offsetWidth, h = box.offsetHeight, v = Math.min((W * 0.8 * size) / w, (H * 0.6 * size) / h, (Math.min(W, H) * 0.115 * size) / em), r = Math.min(Number.parseFloat(doc.defaultView.getComputedStyle(box).borderTopLeftRadius) || 0, w / 2, h / 2);
      const place = (e, fx = 0.5, fy = 0.5) => { const q = pointIn(e, box, fx, fy); return { x: (q.x - w / 2) * v, y: (q.y - h / 2) * v }; };
      const stops = st.back ? [] : (got.stops ?? []).map((q) => ({ ...place(q.el, q.fx, q.fy), at: st.from + q.at, press: q.press })), g = st.back ? null : got.grip;
      if (!kind.hand && !st.back) stops.push({ x: Math.min(W * 0.42, (w * v) / 2 + em * 1.4), y: Math.min(H * 0.42, (h * v) / 2 + em * 1.4), at: st.from + 0.7, still: true });   // nothing to press: it waits beside the shape, off its words
      if (g && at >= st.from + g.to) stops.push({ ...place(g.el), at: st.from + g.to, still: true });   // where it let go
      return { st, box, w: w * v, h: h * v, r: r * v, v, accent: kind.tone === 'accent' ? 1 : 0, stops, held: g && at >= st.from + g.from && at < st.from + g.to ? place(g.el) : null };
    };
    const now = draw(i, t), was = i > 0 ? draw(i - 1, Math.min(t, states[i].from + 0.5)) : null, a = was ?? now, x = t - now.st.from, k = (job) => (was ? go(x, job) : 1);
    const kh = k('h'), w = mix(a.w, now.w, k('w')), h = mix(a.h, now.h, kh), presses = [...a.stops, ...(was ? now.stops : [])].filter((q) => !q.still);
    shape.style.width = `${r2(w)}px`; shape.style.height = `${r2(h)}px`; shape.style.borderRadius = `${r2(Math.min(w / 2, h / 2, mix(a.r, now.r, clamp01(kh))))}px`;
    shape.style.scale = String(presses.filter((q) => q.press).reduce((m, q) => m * pressAt(t, q.at, 0.95), 1));   // a press on the shape itself is felt by the whole of it
    const tone = was ? mix(a.accent, now.accent, clamp01(x / 0.22)) : now.accent;
    if (tone >= 1) { shape.classList.add('is-accent'); tint.style.display = 'none'; } else tint.style.opacity = String(r2(tone));
    // what is in it swaps through a short blur: the old is gone before the new is there
    const show = (d, on, grow = 1) => { d.box.style.transform = `translate(-50%, -50%) scale(${Math.round(d.v * grow * 10000) / 10000})`; if (on <= 0) d.box.style.display = 'none'; else if (on < 1) { d.box.style.opacity = String(r2(on)); d.box.style.filter = `blur(${r2((1 - on) * 0.28)}em)`; } };
    if (was) show(was, 1 - smooth(clamp01(x / 0.13)));
    show(now, was ? smooth(clamp01((x - 0.12) / 0.24)) : 1, mix(0.94, 1, k('view')));
    if (!states.some((s) => STATES[s.kind].hand)) return;
    // the cursor goes from stop to stop and is held by what it drags; it waits beside the first state, and a loop ends there
    const home = { x: W * 0.3, y: H * 0.3 }, first = was ? i - 1 : i; let from = { ...home, at: -1 };
    if (first > 0) { const d = draw(first - 1, states[first - 1].to); from = d.stops.at(-1); d.box.remove(); }
    const c = now.held ?? was?.held ?? cursorAt(t, [from, ...a.stops, ...(was ? now.stops : []), ...(now.st.back ? [{ ...home, at: now.st.to - 0.3 }] : [])], em / 15);
    drawCursor(part(root, 'mm-one__hand'), { x: W / 2 + c.x, y: H / 2 + c.y }, { press: presses.reduce((m, q) => m * pressAt(t, q.at, 0.84), 1), opacity: now.st.kind === 'word' ? r2(1 - clamp01((x - 0.1) / 0.2)) : 1 });
  },
};
