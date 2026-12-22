// ui/widget: one component, one action, seen close: a plan switch, a button held until it is sure, a button
// that works and then says so, a copied line, a like, a one-time code, a wallet, a streak, a price tag cut
// from its thread. Every travel is a spring chosen for its job (FEEL in runtime/kit/ui.js), every change of
// words is two layers crossing, every figure rolls in windows that keep their width. A pure function of the
// beat's time.
import { cursorAt, drawCursor, elapsed, feel, enters, heard, keysOn, listOf, panel, part, pointIn, pressAt, rollFigure, scaleOf, swapAt } from '../../../runtime/kit/ui.js';
import { glass } from '../../../runtime/kit/surface.js';

const NS = 'http://www.w3.org/2000/svg';
const r3 = (x) => Math.round(x * 1000) / 1000;
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const mix = (a, b, x) => a + (b - a) * x;
const TICK = 'M5 10.5 L8.8 14.2 L15.4 6.4';
const HEART = 'M10 17 C3 12 1.6 8.6 2.4 6.1 C3.3 3.2 7.4 2.3 10 5.6 C12.6 2.3 16.7 3.2 17.6 6.1 C18.4 8.6 17 12 10 17 Z';
const COPY = 'M7.5 7.5 H16.5 V16.5 H7.5 Z M12.5 7.5 V3.5 H3.5 V12.5 H7.5';

function icon(parent, cls, paths, attrs = {}) {
  const s = parent.ownerDocument.createElementNS(NS, 'svg');
  s.setAttribute('class', `mm-uw__icon ${cls}`);
  s.setAttribute('viewBox', '0 0 20 20');
  for (const d of [].concat(paths)) {
    const n = parent.ownerDocument.createElementNS(NS, 'path');
    n.setAttribute('d', d);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    s.append(n);
  }
  parent.append(s);
  return s;
}
/** A tick drawn from its short end, x from 0 to 1. */
function tick(parent, x, cls = '') {
  const s = icon(parent, `mm-uw__tick ${cls}`, TICK, { pathLength: 1 });
  s.firstChild.style.strokeDashoffset = String(r3(1 - clamp01(x)));
  if (x <= 0) s.style.opacity = '0';
  return s;
}
const op = (n, o) => { n.style.opacity = String(r3(clamp01(o))); return n; };
const scale = (n, s) => { n.style.transform = `scale(${r3(s)})`; return n; };
/** Two texts in one place, the old crossing to the new. */
function cross(parent, cls, a, b, t) {
  const box = part(parent, `mm-uw__cross ${cls}`), s = swapAt(t);
  op(part(box, '', a), s.out);
  op(part(box, '', b), s.in);
  return box;
}
/** The hand: in from beside the panel, on `target` at `at`, away after `leave` (it stays when none is given). */
function hand(root, t, target, at, { leave = null, depth = 0.86, held = 0 } = {}) {
  if (leave != null && t >= leave + 0.7) return;   // gone
  const size = parseFloat(root.ownerDocument.defaultView.getComputedStyle(root).fontSize);
  const away = { x: root.offsetWidth + size * 2, y: target.y + size * 3 };
  const stops = [{ ...away, at: 0 }, { ...target, at }];
  if (leave != null) stops.push({ ...target, at: leave }, { ...away, at: leave + 0.7 });
  const press = held && t > at + 0.1 && t < at + held ? depth : t >= at + held ? pressAt(t - held, at - 0.1, depth) : pressAt(t, at, depth);
  const c = cursorAt(t, stops, scaleOf(root));
  drawCursor(root, { x: r3(c.x), y: r3(c.y) }, { type: 'pointer', press: r3(press) });
}

/** A one-time code's digits, eight at most, and when the i-th of n is typed. */
const digitsOf = (label) => [...String(label ?? '').replace(/\s/g, '')].slice(0, 8);
const digitAt = (i, n) => 0.7 + i * (1.1 / Math.max(1, n - 1));

const KINDS = {
  /** A two-way switch: the pill stretches as it crosses, the price rolls, the saving pops. */
  plan: { total: 3.6, steps: [1.4], draw(root, prm, t, calm) {
    const [a = '', b = ''] = listOf(prm.options);
    const at = 1.4, u = t - at;
    if (prm.title) part(root, 'mm-uw__title', prm.title);
    const sw = part(root, 'mm-uw__switch'), cells = [a, b].map((x) => part(sw, 'mm-uw__cell', x));
    const lit = part(sw, 'mm-uw__switch mm-uw__switch--on');   // the same switch in the chosen colours, seen through the pill
    lit.setAttribute('aria-hidden', 'true');
    for (const x of [a, b]) part(lit, 'mm-uw__cell', x);
    const left = mix(cells[0].offsetLeft, cells[1].offsetLeft, feel(u, 'trail', calm));
    const right = mix(cells[0].offsetLeft + cells[0].offsetWidth, cells[1].offsetLeft + cells[1].offsetWidth, feel(u, 'lead', calm));
    const edge = cells[0].offsetTop;
    lit.style.clipPath = `inset(${edge}px ${r3(Math.max(0, sw.offsetWidth - right))}px ${edge}px ${r3(Math.max(0, left))}px round calc(var(--uw-in) - var(--uw-gap)))`;
    const row = part(root, 'mm-uw__figure');
    if (prm.prefix) part(row, 'mm-uw__unit', prm.prefix);
    rollFigure(row, prm.from, prm.to, u - 0.08);
    if (prm.suffix) part(row, 'mm-uw__small', prm.suffix);
    if (prm.badge) { const k = feel(u - 0.3, 'pop', calm); op(scale(part(root, 'mm-uw__badge', prm.badge), 0.6 + 0.4 * k), (u - 0.3) / 0.1); }
    hand(root, t, pointIn(cells[1], root, 0.6, 0.6), at, { leave: 2.2 });
  } },
  /** Held until it is sure: the fill is the time held, the tick is the answer. */
  confirm: { total: 4, steps: [1.1, 2.3], draw(root, prm, t, calm) {
    const at = 1.1, held = 1.2, done = t - at - held;
    if (prm.title) part(root, 'mm-uw__title', prm.title);
    const btn = part(root, 'mm-uw__button mm-uw__button--quiet');
    part(btn, 'mm-uw__layer', prm.label);
    const fill = part(btn, 'mm-uw__layer mm-uw__layer--fill');
    fill.style.clipPath = `inset(0 ${r3((1 - clamp01((t - at) / held)) * 100)}% 0 0)`;
    const s = swapAt(done);
    op(part(fill, 'mm-uw__on', prm.label), s.out);
    const ok = op(part(fill, 'mm-uw__on'), s.in);
    tick(ok, done / 0.28);
    part(ok, '', prm.done);
    scale(btn, 1 - 0.035 * (feel(t - at, 'track', calm) - feel(done, 'pop', calm)));
    hand(root, t, pointIn(btn, root, 0.72, 0.66), at, { held, leave: at + held + 0.5 });
  } },
  /** It narrows to its work, then opens on the answer. */
  submit: { total: 4, steps: [1.1, 2.3], draw(root, prm, t, calm) {
    const at = 1.1, back = 2.3;
    if (prm.title) part(root, 'mm-uw__title', prm.title);
    const row = part(root, 'mm-uw__center'), btn = part(row, 'mm-uw__button');
    const words = part(btn, 'mm-uw__on', prm.label), ok = part(btn, 'mm-uw__on');
    const mark = tick(ok, (t - back - 0.12) / 0.3);
    part(ok, '', prm.done);
    const pad = btn.offsetHeight, w0 = words.offsetWidth + pad, w1 = ok.offsetWidth + pad;
    mark.setAttribute('aria-hidden', 'true');
    const target = pointIn(btn, root, 0.5, 0.64);
    const shut = feel(t - at - 0.1, 'panel', calm), open = feel(t - back, 'panel', calm);
    btn.style.width = `${r3(w0 + (pad - w0) * shut + (w1 - pad) * open)}px`;
    op(words, 1 - (t - at - 0.1) / 0.14);
    op(ok, (t - back - 0.12) / 0.2);
    const arc = icon(btn, 'mm-uw__arc', 'M10 3 A7 7 0 0 1 17 10');
    op(arc, Math.min((t - at - 0.22) / 0.15, 1 - (t - back) / 0.12));
    arc.style.transform = `rotate(${r3(Math.max(0, t - at) * 400)}deg)`;
    scale(btn, pressAt(t, at, 0.96));
    hand(root, t, target, at, { leave: 1.6 });
  } },
  /** A line copied: the two sheets cross to a tick, the word pops beside it. */
  copy: { total: 3.2, steps: [1.1], draw(root, prm, t, calm) {
    const at = 1.1, u = t - at;
    if (prm.title) part(root, 'mm-uw__title', prm.title);
    const row = part(root, 'mm-uw__field');
    part(row, 'mm-uw__value', prm.label);
    const btn = part(row, 'mm-uw__square'), s = swapAt(u - 0.06, 0.18);
    op(icon(btn, 'mm-uw__line', COPY), s.out);
    tick(btn, (u - 0.1) / 0.28);
    scale(btn, pressAt(t, at, 0.88));
    const k = feel(u - 0.16, 'pop', calm);
    op(scale(part(root, 'mm-uw__badge mm-uw__said', prm.done), 0.7 + 0.3 * k), (u - 0.16) / 0.1);
    hand(root, t, pointIn(btn, root, 0.62, 0.7), at, { leave: 2 });
  } },
  /** A like: the heart gives under the press, bursts, and the count turns over. */
  like: { total: 3, steps: [1.1], draw(root, prm, t, calm) {
    const at = 1.1, u = t - at;
    const row = part(root, 'mm-uw__like'), well = part(row, 'mm-uw__heart');
    for (let i = 0; i < 8 && u > 0.06 && u < 0.8; i++) {
      const x = 1 - (1 - clamp01((u - 0.06) / 0.6)) ** 3, a = ((i + 0.5) / 8) * Math.PI * 2;
      const dot = part(well, 'mm-uw__spark');
      dot.style.transform = `translate(${r3(Math.cos(a) * mix(0.7, 1.75, x))}em, ${r3(Math.sin(a) * mix(0.7, 1.75, x))}em) scale(${r3(1 - clamp01((u - 0.25) / 0.45))})`;
    }
    icon(well, 'mm-uw__line', HEART);
    op(icon(well, 'mm-uw__solid', HEART), (u - 0.04) / 0.1);
    scale(well, u <= 0 ? 1 : u < 0.08 ? 1 - 0.22 * (u / 0.08) : 0.78 + 0.22 * feel(u - 0.08, 'pop', calm));
    rollFigure(part(row, 'mm-uw__count'), prm.from, prm.to, u - 0.1);
    hand(root, t, pointIn(well, root, 0.66, 0.74), at, { leave: 1.7 });
  } },
  /** A one-time code: each digit lands in its box, then a wave says it is right. */
  code: { total: 3.8, steps: [0.8, 2.2], draw(root, prm, t, calm) {
    const digits = digitsOf(prm.label), gap = digitAt(1, digits.length) - digitAt(0, digits.length), good = 2.2;
    cross(root, 'mm-uw__title', prm.title, prm.done, t - good - 0.15);
    const row = part(root, 'mm-uw__code');
    digits.forEach((d, i) => {
      const u = t - digitAt(i, digits.length), w = t - good - i * 0.045, box = part(row, 'mm-uw__box');
      const lit = op(part(box, 'mm-uw__box-on'), w / 0.16);
      const ch = part(box, 'mm-uw__digit');
      op(part(ch, '', d), Math.min(u / 0.06, 1 - w / 0.16));
      op(part(lit, '', d), 1);
      scale(ch, 0.6 + 0.4 * feel(u, 'pop', calm));
      if (u <= 0 && u > -gap) box.dataset.next = '';
      box.style.transform = `translateY(${r3(w > 0 ? -0.22 * Math.sin(Math.PI * clamp01(w / 0.36)) : 0)}em)`;
    });
  } },
  /** A wallet: the cards rise fanned out of the pocket and the one that is wanted comes up. */
  wallet: { total: 3.8, steps: [0.7, 2], draw(root, prm, t, calm) {
    const rows = listOf(prm.rows).slice(0, 4), n = rows.length, pick = Math.min(n, Math.max(1, Math.round(prm.pick))) - 1, at = 2;
    const well = part(root, 'mm-uw__wallet');
    const cards = rows.map((line, i) => {
      const [name, amount = ''] = line.split(':').map((x) => x.trim());
      const c = part(well, 'mm-uw__card');
      c.dataset.tone = String(i % 3);
      part(c, '', name);
      part(c, 'mm-uw__amount', amount);
      const up = feel(t - 0.7 - i * 0.07, 'land', calm), lift = i === pick ? feel(t - at, 'land', calm) * 0.7 : i < pick ? feel(t - at - 0.03, 'land', calm) * 0.7 : 0, side = i - (n - 1) / 2;
      c.style.transform = `translateY(${r3(-(1.75 * (n - i)) * up - lift)}em) rotate(${r3(side * 1.6 * up * (i === pick ? Math.max(0, 1 - lift / 0.7) : 1))}deg)`;
      return c;
    });
    const pocket = part(well, 'mm-uw__pocket');
    if (prm.title) part(pocket, 'mm-uw__pocket-name', prm.title);
    const lead = pointIn(cards[pick], root, 0.7, 0);
    const em = parseFloat(root.ownerDocument.defaultView.getComputedStyle(root).fontSize);
    hand(root, t, { x: lead.x, y: lead.y + em * (1 - 1.75 * (n - pick)) }, at, { leave: 2.6 });
  } },
  /** A streak: today is filled, and the number turns over. */
  streak: { total: 3.2, steps: [1.2], draw(root, prm, t, calm) {
    const days = listOf(prm.rows).slice(0, 7), on = Math.min(days.length, Math.max(1, Math.round(prm.pick))) - 1, u = t - 1.2;
    const row = part(root, 'mm-uw__figure');
    rollFigure(row, prm.from, prm.to, u - 0.1);
    if (prm.title) part(row, 'mm-uw__small', prm.title);
    const line = part(root, 'mm-uw__days');
    days.forEach((d, i) => {
      const day = part(line, 'mm-uw__day'), well = part(day, 'mm-uw__dot');
      const x = i < on ? 1 : i === on ? feel(u, 'pop', calm) : 0;
      if (x > 0) { const lit = scale(part(well, 'mm-uw__dot-on'), x); tick(lit, i < on ? 1 : (u - 0.12) / 0.28); }
      part(day, 'mm-uw__day-name', d);
    });
  } },
  /** A price on a thread: it swings to rest, the thread is cut, it falls, and the new price hangs behind it. */
  tag: { total: 4, steps: [1.7], draw(root, prm, t, calm) {
    const cut = 1.7, u = t - cut;
    const stage = root.closest('.mm-stage');
    const swing = (x, amp) => (x <= 0 ? amp : amp * Math.exp(-1.9 * x) * Math.cos(4.6 * x));
    const hang = (price, deg, cls) => {
      const h = part(root, `mm-uw__hang ${cls}`);
      part(h, 'mm-uw__thread');
      const c = part(h, 'mm-uw__tag');
      part(c, 'mm-uw__eye');
      if (prm.title) part(c, 'mm-uw__tag-name', prm.title);
      const f = part(c, 'mm-uw__figure');
      if (prm.prefix) part(f, 'mm-uw__unit', prm.prefix);
      part(f, 'mm-uw__price', price);
      if (prm.suffix) part(f, 'mm-uw__small', prm.suffix);
      h.style.transform = `rotate(${r3(deg)}deg)`;
      return { h, c };
    };
    const next = hang(prm.to, swing(t - 0.15, calm ? 4 : 9) - (u > 0 ? 3 * Math.exp(-1.9 * u) * Math.sin(4.6 * u) * (calm ? 0.4 : 1) : 0), 'mm-uw__hang--new');
    if (u <= 0) next.h.style.visibility = 'hidden';
    if (prm.badge) op(scale(part(next.c, 'mm-uw__badge mm-uw__corner', prm.badge), 0.6 + 0.4 * feel(u - 0.55, 'pop', calm)), (u - 0.55) / 0.1);
    const fall = u > 0 ? 0.5 * (stage?.offsetHeight ?? 1080) * 2.6 * u * u : 0;
    if (fall < (stage?.offsetHeight ?? 1080) * 1.2) {
      const old = hang(prm.from, swing(t - 0.15, calm ? 4 : 9), 'mm-uw__hang--old');
      if (u > 0) {
        old.c.style.transform = `translateY(${r3(fall)}px) rotate(${r3(16 * u)}deg)`;
        old.h.firstChild.style.transform = `scaleY(${r3(0.5 - 0.1 * feel(u, 'land', calm))})`;
      }
    }
    if (t > 1 && t < 2.5) {   // the scissors: in from the side, one snip, out
      const come = feel(t - 1, 'panel', true), go = clamp01((t - 1.95) / 0.5) ** 2;
      const s = icon(root, 'mm-uw__scissors', []);
      const gape = 24 * (1 - clamp01((t - cut + 0.09) / 0.09)) + 24 * clamp01((t - cut - 0.12) / 0.16);
      for (const dir of [1, -1]) {
        const g = root.ownerDocument.createElementNS(NS, 'g');
        g.innerHTML = '<path d="M10 10 L1.4 9.2 L1 10 Z"/><path class="mm-uw__grip" d="M10 10 L14.4 11.6"/><circle class="mm-uw__grip" cx="16.4" cy="12.4" r="2.1"/>';
        g.setAttribute('transform', `rotate(${r3(dir * gape * 0.5)} 10 10) translate(0 10) scale(1 ${dir}) translate(0 -10)`);
        s.append(g);
      }
      s.style.transform = `translateX(${r3((1 - come + go) * 9)}em)`;
      op(s, Math.min((t - 1) / 0.12, 1 - (go - 0.7) / 0.3));
    }
  } },
};

export default {
  name: 'widget',
  group: 'ui',
  durationOf: (prm) => (KINDS[prm?.kind] ?? KINDS.plan).total,
  stepsOf: (prm) => (KINDS[prm?.kind] ?? KINDS.plan).steps,
  // what is heard: each press takes the beat's cue; a checkmark, a card that moves and a typed digit have their own
  contactsOf: (prm) => {
    const kind = KINDS[prm?.kind] ? prm.kind : 'plan', [a, b] = KINDS[kind].steps, digits = digitsOf(prm?.label), cards = listOf(prm?.rows).slice(0, 4).length;
    const check = (t) => ({ t, cue: 'check' }), slide = (t, levelDb = 0) => ({ t, cue: 'slide', levelDb });
    return heard(enters(), ({
      plan: [{ t: a }, slide(a + 0.1, -6)],
      confirm: [{ t: a }, check(b + 0.05)],
      submit: [{ t: a }, check(b + 0.12)],
      copy: [{ t: a }, check(a + 0.12)],
      code: [keysOn(digits.map((_, i) => digitAt(i, digits.length)), prm?.keyboard), check(b)],
      wallet: [slide(a), cards > 2 ? slide(a + 0.26, -4) : [], { t: b }, slide(b + 0.08)],
      streak: [check(a + 0.12)],
      tag: [{ t: a }, slide(a + 0.12, -4)],
    })[kind] ?? KINDS[kind].steps.map((t) => ({ t })));
  },
  params: {
    kind: { type: 'enum(plan|confirm|submit|copy|like|code|wallet|streak|tag)', default: 'plan', meaning: 'the component and its one action: plan, a two-way switch that changes a price; confirm, a button held until it is sure; submit, a button that works and then says so; copy, a line copied; like, a heart and its count; code, a one-time code accepted; wallet, cards fanned out of a pocket; streak, today filled in; tag, an old price cut from its thread' },
    title: { type: 'string', default: '', meaning: 'a few words over the component (streak: beside the number; wallet: on the pocket; tag: on the tag)' },
    label: { type: 'string', default: '', meaning: 'confirm and submit: the words on the button; copy: the line copied; code: the digits, eight at most; empty uses the slot text' },
    done: { type: 'string', default: '', meaning: 'the words once it is done (confirm, submit, copy, code)' },
    options: { type: 'string', default: 'Monthly|Yearly', meaning: 'plan: the two options, split on "|"' },
    from: { type: 'string', default: '', meaning: 'plan, like, streak and tag: the figure before' },
    to: { type: 'string', default: '', meaning: 'plan, like, streak and tag: the figure after' },
    prefix: { type: 'string', default: '', meaning: 'plan and tag: what stands before the figure, such as a currency sign' },
    suffix: { type: 'string', default: '', meaning: 'plan and tag: what stands after the figure, small' },
    badge: { type: 'string', default: '', meaning: 'plan and tag: a short claim that pops in once the figure has changed' },
    rows: { type: 'string', default: '', meaning: 'wallet: the cards, "name: amount", split on "|", four at most; streak: the days, split on "|", seven at most' },
    pick: { type: 'number', default: 1, meaning: 'wallet: which card is taken; streak: which day is today (the ones before it are filled)' },
    keyboard: { type: 'enum(desktop|phone)', default: 'desktop', meaning: 'whose keys are heard: a keyboard on a desk, or the one on a phone\'s screen' },
    bounce: { type: 'enum(lively|calm)', default: 'lively', meaning: 'lively: a part that lands goes a little past its place and back; calm: the same timing, no part goes past' },
    surface: { type: 'enum(flat|glass)', default: 'flat', meaning: 'flat: the surface role; glass: the brand\'s glass surface' },
  },
  at(el, p, ctx) {
    const kind = KINDS[ctx.params.kind] ?? KINDS.plan;
    const t = p >= 1 ? kind.total : elapsed(p, ctx);
    const root = panel(el, `mm-uw mm-uw--${ctx.params.kind ?? 'plan'}`);
    const prm = { ...ctx.params, label: ctx.params.label || el.dataset.mmLabel, from: String(ctx.params.from ?? ''), to: String(ctx.params.to ?? '') };
    const calm = prm.bounce === 'calm';
    if (ctx.params.kind !== 'tag') glass(root, prm.surface);
    kind.draw(root, prm, t, calm);
    op(root, t / 0.12);
    if (ctx.params.kind !== 'tag') root.style.transform = `scale(${r3(0.9 + 0.1 * feel(t, 'panel', calm))})`;
  },
};
