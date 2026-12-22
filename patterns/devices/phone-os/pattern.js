// devices/phone-os: the generic handset of devices/phone showing the phone's own screens, drawn from
// simple shapes: a lock screen with the time, a home screen of rounded icons and a dock with the brand's
// own app among them, a settings list with chevrons and toggles, a notification banner. One action a
// beat: the screen wakes, unlocks, a banner drops, the brand's icon is found, lifted (the icons wiggle and
// end still), moved to the dock or badged, a row is tapped and the next screen pushes in from the right,
// a toggle flips. A tap ring lands before anything changes. The body, its rise, its cutout, status bar
// and frame option are devices/phone's own (its module and its stylesheet). Pure in the beat's time: the
// kit restores the slot before every seek and the screen is rebuilt at its final geometry each time.
import PHONE from '../phone/pattern.js';
import { elapsed, feel, cursorAt, enters, heard, listOf, part, pointIn } from '../../../runtime/kit/ui.js';

const NS = 'http://www.w3.org/2000/svg';
const r3 = (x) => Math.round(x * 1000) / 1000;
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const mix = (a, b, x) => a + (b - a) * x;
const smooth = (x) => { const c = clamp01(x); return c * c * (3 - 2 * c); };

/** The handset's rise when `rise` is on, seconds; the action starts a little before it has settled. */
export const RISE = 1.0;
const LEAD = 0.85;
/** Each action's length, seconds, from its start. */
export const ACTIONS = { none: 0.4, wake: 1.25, unlock: 1.9, banner: 1.6, find: 1.7, lift: 2.6, move: 3.0, badge: 1.5, push: 2.1, toggle: 1.8 };
/** When the finger touches, seconds into the action (what a cue sounds on). */
export const TOUCH = { unlock: 0.35, banner: 0.3, find: 0.75, lift: 0.5, move: 0.5, badge: 0.55, push: 0.6, toggle: 0.6 };
/** A spring for a job, exactly 1 once it has had time to settle, so every rest is still. */
const fe = (t, job, calm = false) => (t >= 1.6 ? 1 : feel(t, job, calm));

/** The beat's timing: when the action starts and how long the whole beat lasts. */
export function planOf(prm = {}) {
  const action = ACTIONS[prm.action] != null ? prm.action : 'none';
  const rise = prm.rise === true || prm.rise === 'true';
  const start = rise ? LEAD : 0;
  return { action, rise, start, total: r3(start + ACTIONS[action]) };
}

/**
 * The tap ring at `t`: it arrives 0.25 s before the touch (shrinking onto the point), presses for 0.18 s,
 * or is held until `hold` (a long press), then lets go and ripples out, gone 0.45 s after. Pure.
 */
export function ringAt(t, at, hold = 0) {
  const up = at + Math.max(0.18, hold);
  if (t < at - 0.25 || t >= up + 0.45) return { o: 0, s: 1, ripple: 0 };
  if (t < at) { const k = smooth((t - (at - 0.25)) / 0.25); return { o: r3(k), s: r3(1.3 - 0.3 * k), ripple: 0 }; }
  if (t < up) return { o: 1, s: r3(1 - 0.14 * smooth((t - at) / 0.08)), ripple: 0 };
  const k = clamp01((t - up) / 0.45);
  return { o: r3(1 - smooth(k)), s: r3(0.86 + 0.14 * smooth(k / 0.3)), ripple: r3(smooth(k)) };
}

/**
 * The wiggle of icon `i` while the home screen is being arranged: degrees, a quick small rock whose phase
 * differs per icon, rising over 0.15 s from `from` and dying to exactly 0 at `to`. Pure.
 */
export function wiggleAt(t, i, from, to) {
  if (t <= from || t >= to) return 0;
  const env = smooth((t - from) / 0.15) * smooth((to - t) / Math.min(0.6, (to - from) / 2));
  return r3(2.6 * env * Math.sin(2 * Math.PI * 3.1 * (t - from) + i * 1.9));
}

/** Rows of a settings list: `Label`, `Label:on` or `Label:off` (a toggle), split on `|`. */
export function rowsOf(v) {
  return listOf(v).map((s) => {
    const m = /^(.*?):(on|off)$/i.exec(s);
    return m ? { label: m[1].trim(), toggle: m[2].toLowerCase() === 'on' } : { label: s, toggle: null };
  });
}

/** The home grid: `cols` columns, rows to fit, the last two places left empty, the brand's app at `place` (1-based) unless docked. */
export function gridOf(cols, place, docked) {
  const c = [3, 4, 5].includes(Number(cols)) ? Number(cols) : 4;
  const rows = { 3: 4, 4: 5, 5: 6 }[c];
  const n = c * rows - 2;
  const brand = docked ? -1 : Math.min(n, Math.max(1, Math.round(Number(place) || 1))) - 1;
  return { cols: c, rows, n, brand };
}

const TONES = ['surface', 'muted', 'line', 'canvas'];
const toneOf = (i) => TONES[(i * 7 + 3) % TONES.length];
const glyphOf = (i) => (i * 5 + 1) % 6;

function svg(parent, cls, d) {
  const s = parent.ownerDocument.createElementNS(NS, 'svg');
  s.setAttribute('class', cls);
  s.setAttribute('viewBox', '0 0 16 16');
  s.setAttribute('aria-hidden', 'true');
  const p = parent.ownerDocument.createElementNS(NS, 'path');
  p.setAttribute('d', d);
  s.append(p);
  parent.append(s);
  return s;
}
const op = (n, o) => { n.style.opacity = String(r3(clamp01(o))); return n; };

/** An icon tile: the brand's (accent, its mark) or an abstract one (a tone and a glyph). */
function icon(parent, i, prm, brand) {
  const n = part(parent, `pos__icon ${brand ? 'pos__icon--brand' : `pos__icon--${toneOf(i)}`}`);
  if (brand) markOf(n, prm);
  else part(n, `pos__g pos__g--${glyphOf(i)}`);
  return n;
}
/** The brand's mark on its icon: its one or two letters, or a ring and a dot. */
function markOf(n, prm) {
  const mark = String(prm.mark ?? '').trim().slice(0, 2);
  if (mark) part(n, 'pos__mark', mark).setAttribute('data-micro', '');
  else { part(n, 'pos__mark-ring'); part(n, 'pos__mark-dot'); }
}
/** A label hung under an icon's centre `p`, the icon `size` px tall. */
const hang = (n, p, size) => { n.style.left = `${r3(p.x)}px`; n.style.top = `${r3(p.y + size * 0.62)}px`; n.style.transform = 'translateX(-50%)'; };
const place = (n, p, s = 1, rot = 0) => {
  n.style.left = `${r3(p.x)}px`;
  n.style.top = `${r3(p.y)}px`;
  n.style.transform = `translate(-50%, -50%)${rot ? ` rotate(${rot}deg)` : ''}${s !== 1 ? ` scale(${r3(s)})` : ''}`;
};
function ring(pos, p, r) {
  if (r.o <= 0) return;
  const n = part(pos, 'pos__ring');
  place(n, p, r.s);
  op(n, r.o);
  if (r.ripple > 0) { const w = part(pos, 'pos__ripple'); place(w, p, 1 + 0.9 * r.ripple); op(w, 0.7 * (1 - r.ripple)); }
}
function banner(parent, prm, cls = '') {
  const b = part(parent, `pos__banner ${cls}`.trim());
  icon(b, 0, prm, true).classList.add('pos__icon--small');
  const words = part(b, 'pos__banner-words');
  part(words, 'pos__banner-title', prm.app);
  if (prm.note) part(words, 'pos__banner-note', prm.note);
  return b;
}

/** The home screen: wall, grid, dock and the brand's icon; the action finds, lifts, moves or badges it. */
function home(pos, prm, u, action) {
  part(pos, 'pos__wall');
  const g = gridOf(prm.columns, prm.place, prm.docked === true || prm.docked === 'true');
  pos.style.setProperty('--pos-cols', String(g.cols));
  pos.style.setProperty('--pos-rows', String(g.rows));
  const grid = part(pos, 'pos__grid');
  const cells = Array.from({ length: g.cols * g.rows }, () => part(grid, 'pos__cell'));
  const dock = part(pos, 'pos__dock');
  const dcells = Array.from({ length: 4 }, () => part(dock, 'pos__cell pos__cell--dock'));
  part(pos, 'pos__bar');
  const at = (c, fy) => pointIn(c, pos, 0.5, fy);
  const gridP = (k) => at(cells[k], 0.4), dockP = (k) => at(dcells[k], 0.5);
  const moving = action === 'move';
  const T = TOUCH[action] ?? 0;
  const lifted = action === 'lift' || moving;
  const wig = (i) => (lifted ? wiggleAt(u, i, T + 0.45, ACTIONS[action] - 0.15) : 0);
  const dimmed = action === 'find' ? smooth((u - 0.35) / 0.5) : 0;
  const docked = g.brand < 0;
  // the abstract apps in the grid; when the brand's leaves for the dock, the ones after it close the gap in turn
  let k = 0;
  for (let i = 0; i < g.n; i++) {
    if (i === g.brand) continue;
    const own = k++;
    const from = i, to = moving && g.brand >= 0 && i > g.brand ? i - 1 : i;
    const q = from === to ? 1 : fe(u - 1.25 - 0.035 * (i - g.brand), 'trail');
    const a = gridP(from), b = gridP(to);
    const n = icon(pos, own + 3, prm, false);
    place(n, { x: mix(a.x, b.x, q), y: mix(a.y, b.y, q) }, 1, wig(i));
    op(n, 1 - 0.55 * dimmed);
    const lab = part(pos, 'pos__label pos__label--bar');
    hang(lab, { x: mix(a.x, b.x, q), y: mix(a.y, b.y, q) }, n.offsetHeight);
    op(lab, 1 - 0.55 * dimmed);
  }
  for (let j = 0; j < 3; j++) { const n = icon(pos, 40 + j, prm, false); place(n, dockP(j), 1, wig(30 + j)); op(n, 1 - 0.55 * dimmed); }
  // the brand's own app
  let p = docked ? dockP(3) : gridP(g.brand), s = 1, rot = wig(g.brand);
  if (lifted) {
    const up = fe(u - T - 0.45, 'pop');
    const drop = moving ? fe(u - 2.0, 'land') : fe(u - (ACTIONS.lift - 0.7), 'land', true);
    s = 1 + 0.16 * up - 0.16 * drop;
    rot = s > 1.001 ? 0 : rot;
  }
  if (moving && !docked) p = cursorAt(u, [{ ...gridP(g.brand), at: 1.05 }, { ...dockP(3), at: 1.95 }], 3);
  const brand = icon(pos, 0, prm, true);
  if (s > 1.001) brand.classList.add('pos__icon--lifted');
  place(brand, p, s, rot);
  const label = part(pos, 'pos__label', prm.app);
  label.setAttribute('data-micro', '');
  if (docked || (moving && u > 1.05)) label.remove(); else hang(label, p, brand.offsetHeight);
  if (prm.badge && (action !== 'badge' || u > TOUCH.badge)) {
    const bd = part(brand, 'pos__badge', String(prm.badge));
    bd.setAttribute('data-micro', '');
    const q = action === 'badge' ? fe(u - TOUCH.badge, 'pop') : 1;
    bd.style.transform = `scale(${r3(Math.max(0, q))})`;
  }
  // the finger: on the icon; in a move it carries the icon to the dock and lets go there
  if (action === 'find') ring(pos, p, ringAt(u, T));
  if (action === 'lift') ring(pos, p, ringAt(u, T, 0.9));
  if (moving) ring(pos, p, ringAt(u, T, 1.95 - T));
  if (action === 'banner') banner(pos, prm, 'pos__banner--top').style.transform = `translateY(${r3(-140 * (1 - fe(u - TOUCH.banner, 'panel')))}%)`;
}

/** The lock screen: the time, the two round keys, a notification; wake lights it, unlock lifts it off the home screen. */
function lock(pos, prm, u, action) {
  if (action === 'unlock') {
    const k = smooth((u - TOUCH.unlock - 0.15) / 0.7);
    if (k > 0) {
      home(pos, { ...prm }, -1, 'none');
      for (const [i, n] of [...pos.querySelectorAll('.pos__icon, .pos__label')].entries()) {
        const e = fe(u - TOUCH.unlock - 0.45 - 0.012 * (i % 12), 'panel', true);
        op(n, e);
        n.style.transform += ` scale(${r3(1.12 - 0.12 * e)})`;
      }
    }
    const veil = part(pos, 'pos__lock');
    veil.style.transform = `translateY(${r3(-100 * k)}%)`;
    lockFace(veil, prm, 1, action === 'unlock' && prm.note ? 1 : 0, 0);
    const y0 = 0.955, y1 = 0.6;
    const ys = u < TOUCH.unlock ? y0 : mix(y0, y1, smooth((u - TOUCH.unlock) / 0.5));
    ring(pos, { x: pos.offsetWidth / 2, y: pos.offsetHeight * ys }, ringAt(u, TOUCH.unlock, 0.5));
    return;
  }
  const veil = part(pos, 'pos__lock');
  const wake = action === 'wake' ? fe(u - 0.55, 'land', true) : 1;
  const note = action === 'banner' ? fe(u - TOUCH.banner, 'panel') : prm.note ? 1 : 0;
  lockFace(veil, prm, wake, note, action === 'banner' ? 1 : 0);
  if (action === 'wake') op(part(pos, 'pos__off'), 1 - smooth((u - 0.2) / 0.45));
}
function lockFace(veil, prm, wake, note, drop) {
  part(veil, 'pos__wall');
  const time = part(veil, 'pos__time', String(prm.time || '10:00'));
  time.style.transform = `translateY(${r3((1 - wake) * 18)}%)`;
  op(time, wake);
  for (const side of ['start', 'end']) part(veil, `pos__key pos__key--${side}`);
  part(veil, 'pos__bar');
  if (note > 0 && prm.note) {
    const b = banner(veil, prm, 'pos__banner--lock');
    if (drop) { b.style.transform = `translateY(${r3(-60 * (1 - note))}%)`; op(b, Math.min(1, note * 2.5)); }
  }
}

/** One settings pane: its back link, title and rows. */
function pane(parent, title, rows, prm, { back = '', toggles = {} } = {}) {
  const p = part(parent, 'pos__pane');
  if (back) { const b = part(p, 'pos__back'); svg(b, 'pos__back-chevron', 'M10 2 L4 8 L10 14'); const w = part(b, 'pos__back-words', back); w.setAttribute('data-micro', ''); }
  part(p, 'pos__title', title);
  const list = part(p, 'pos__rows');
  const out = rows.map((r, i) => {
    const row = part(list, 'pos__row');
    const own = r.label === prm.app;
    const ic = part(row, `pos__ri ${own ? 'pos__ri--brand' : `pos__ri--${['ink', 'muted'][i % 2]}`}`);
    if (own) markOf(ic, prm); else part(ic, `pos__g pos__g--${glyphOf(i + 2)}`);
    part(row, 'pos__row-label', r.label);
    let sw = null;
    if (r.toggle == null) svg(row, 'pos__chevron', 'M5 2 L11 8 L5 14');
    else {
      const on = toggles[i] ?? (r.toggle ? 1 : 0);
      sw = part(row, 'pos__toggle');
      op(part(sw, 'pos__toggle-on'), on);
      const knob = part(sw, 'pos__knob');
      knob.style.transform = `translateX(${r3(on * 0.7)}em)`;
    }
    return { row, sw };
  });
  return { p, rows: out };
}

/** The settings list: a row is tapped and the next screen pushes in from the right, or a toggle flips. */
function settings(pos, prm, u, action) {
  const rows = rowsOf(prm.rows);
  const tap = Math.min(rows.length, Math.max(1, Math.round(Number(prm.tap) || 1))) - 1;
  const T = TOUCH[action] ?? 0;
  if (action === 'toggle' && rows[tap]?.toggle != null) {
    const from = rows[tap].toggle ? 1 : 0;
    const k = fe(u - T - 0.06, 'land', true);
    const { rows: drawn } = pane(pos, prm.title, rows, prm, { back: prm.back, toggles: { [tap]: mix(from, 1 - from, k) } });
    const sw = drawn[tap].sw;
    ring(pos, pointIn(sw, pos, 0.5 + (from ? -0.22 : 0.22) * (1 - k), 0.5), ringAt(u, T));
    return;
  }
  if (action === 'push' && rows.length) {
    const k = fe(u - T - 0.3, 'panel', true);
    const cur = pane(pos, prm.title, rows, prm, { back: prm.back });
    const hit = cur.rows[tap].row;
    op(part(hit, 'pos__press'), u < T - 0.02 ? 0 : 1 - smooth((u - T - 0.45) / 0.3));
    ring(pos, pointIn(hit, pos, 0.42, 0.5), ringAt(u, T));
    if (k > 0) {
      if (k < 1) cur.p.dataset.bleed = '';   // in transit the screen's own edge cuts the lists, as glass does
      cur.p.style.transform = `translateX(${r3(-28 * k)}%)`;
      op(part(cur.p, 'pos__shade'), k);
      const next = pane(pos, prm.next || rows[tap].label, rowsOf(prm.nextRows), prm, { back: prm.title });
      next.p.classList.add('pos__pane--next');
      if (k < 1) next.p.dataset.bleed = '';
      next.p.style.transform = `translateX(${r3(100 * (1 - k))}%)`;
    }
    if (k >= 0.995) cur.p.remove();   // covered: gone, so nothing hidden under the new list is read
    return;
  }
  pane(pos, prm.title, rows, prm, { back: prm.back });
  if (action === 'banner') banner(pos, prm, 'pos__banner--top').style.transform = `translateY(${r3(-140 * (1 - fe(u - TOUCH.banner, 'panel')))}%)`;
}

const KNOBS = ['model', 'status', 'size'];

const PHONE_OS = {
  name: 'phone-os',
  group: 'devices',
  fragment: true,   // devices/phone's markup, without its placeholder title and rows; this module draws the screen
  durationOf: (prm) => planOf(prm).total,
  stepsOf: (prm) => { const pl = planOf(prm); return TOUCH[pl.action] != null ? [r3(pl.start + TOUCH[pl.action])] : []; },
  contactsOf: (prm) => {   // the touch takes the beat's cue; the list that slides in and the icon carried to the dock are heard too, and a notification dropping in
    const { action, start } = planOf(prm), slides = { push: TOUCH.push + 0.15, move: 1.2 }[action];
    return heard(PHONE_OS.stepsOf(prm).map((t) => ({ t })), slides ? { t: start + slides, cue: 'slide', levelDb: -2 } : [], action === 'banner' ? enters(start + TOUCH.banner) : [], prm.rise ? enters() : []);
  },
  params: {
    screen: { type: 'enum(lock|home|settings)', default: 'home', meaning: 'the system screen shown: the lock screen with the time, the home screen of icons and a dock, or a settings list' },
    action: { type: 'enum(none|wake|unlock|banner|find|lift|move|badge|push|toggle)', default: 'none', meaning: 'the one thing that happens: wake (lock), unlock (lock to home), banner (a notification drops), find, lift, move (to the dock) or badge the brand\'s icon (home), push (a row tapped, the next list slides in) or toggle (settings)' },
    rise: { type: 'boolean', default: false, meaning: 'the handset first rises into frame with devices/phone\'s own entrance; the opening scene only, so the phone stays put across the steps' },
    app: { type: 'string', default: 'Your app', meaning: 'the brand\'s app: its label on the home screen, its row in a list, the banner\'s title' },
    mark: { type: 'string', default: '', meaning: 'one or two letters on the brand\'s icon; empty draws a ring and a dot' },
    place: { type: 'number', default: 7, meaning: 'the brand\'s icon\'s place in the home grid, 1-based, row by row' },
    docked: { type: 'boolean', default: false, meaning: 'the brand\'s icon already sits in the dock (the result of a move)' },
    badge: { type: 'string', default: '', meaning: 'a count on the brand\'s icon; badge pops it, other actions show it as it is' },
    title: { type: 'string', default: 'Settings', meaning: 'the settings list\'s title' },
    back: { type: 'string', default: '', meaning: 'the list one level up, written as the back link over the title' },
    rows: { type: 'string', default: 'Notifications|Sounds|Display|Privacy|Battery', meaning: 'the list\'s rows split on "|": "Label" has a chevron, "Label:on" or "Label:off" a toggle; a row named as `app` wears the brand\'s icon' },
    tap: { type: 'number', default: 1, meaning: 'push and toggle: the row touched, 1-based' },
    next: { type: 'string', default: '', meaning: 'push: the title of the list that slides in; empty uses the tapped row' },
    nextRows: { type: 'string', default: '', meaning: 'push: the rows of the list that slides in, as `rows`' },
    note: { type: 'string', default: '', meaning: 'the banner\'s line under the app\'s name; on the lock screen it shows as a notification' },
    time: { type: 'string', default: '10:00', meaning: 'the time on the lock screen and in the status bar' },
    columns: { type: 'number', default: 4, meaning: 'the home grid\'s columns: 3, 4 or 5' },
    corner: { type: 'number', default: 0.26, meaning: 'the icons\' corner radius as a share of their side, 0.1 (squarer) to 0.5 (round)' },
    wallpaper: { type: 'enum(blobs|plain)', default: 'blobs', meaning: 'the lock and home wallpaper: soft blobs of the accent and the muted role over the ink role, or the ink role alone' },
    model: { type: 'enum(island|punch|notch|plain)', default: 'island', meaning: 'devices/phone\'s cutout' },
    status: { type: 'enum(auto|true|false)', default: 'auto', meaning: 'devices/phone\'s status bar; auto shows it' },
    size: { type: 'enum(regular|large)', default: 'large', meaning: 'devices/phone\'s height when the layout gives it none: 0.6 or 0.74 of the frame' },
    frame: { type: 'string', default: '', meaning: 'devices/phone\'s own frame image (assets/frames/<n>); the screens draw inside its hole' },
  },
  at(el, p, ctx) {
    const root = el.querySelector(':scope > [data-device]');
    const screen = root?.querySelector('[data-screen]');
    if (!screen) return;
    const prm = { ...ctx.params };
    for (const k of KNOBS) if (prm[k] != null && !el.hasAttribute(`data-p-${k}`)) el.setAttribute(`data-p-${k}`, String(prm[k]));   // a brand's knob reaches devices/phone's stylesheet as a beat's would
    const plan = planOf(prm);
    const t = elapsed(p, ctx);
    const rp = plan.rise && t < RISE ? 1 - (1 - t / RISE) ** 3 : 1;
    PHONE.at(el, rp, { ...ctx, params: { ...prm, statusTime: prm.time || '10:00' } });
    const pos = part(screen, 'pos');
    pos.dataset.view = prm.screen === 'lock' || prm.screen === 'settings' ? prm.screen : 'home';
    pos.dataset.wallpaper = prm.wallpaper === 'plain' ? 'plain' : 'blobs';
    pos.style.setProperty('--pos-corner', String(Math.min(0.5, Math.max(0.1, Number(prm.corner) || 0.26))));
    screen.dataset.osView = pos.dataset.view;
    const u = t - plan.start;
    const action = plan.action;
    if (pos.dataset.view === 'lock') lock(pos, prm, u, action);
    else if (pos.dataset.view === 'settings') settings(pos, prm, u, action);
    else home(pos, prm, u, action);
    if (action === 'unlock' && u > TOUCH.unlock + 0.5) screen.dataset.osView = 'home';
  },
};
export default PHONE_OS;
