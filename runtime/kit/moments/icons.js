// Thirty-six icons that move the way they work: a bell rings, a bin lifts its lid, a cart takes its parcel.
// Every icon is written in seconds of its own loop (3 or 6 s), so its events read in the order they happen.
import { HEART, TAU, arc, at, box, burst, circle, clamp, clip, drawn, ease, g, hump, line, mix, n2, path, poly, rect, seg, starPath, text } from './core.js';

const W = 4.2;
const S = (role = 'ink', s = {}) => ({ stroke: role, w: W, ...s });
const ink = (d, s) => path(d, S('ink', s));
const acc = (d, s) => path(d, S('accent', s));
const dot = (x, y, r, role = 'accent', s) => circle(x, y, r, { fill: role, ...s });
/** Two looks of one shape, k of the way from ink to accent: roles cannot be mixed, so one fades over the other. */
const tint = (k, f) => (k <= 0 ? f('ink') : k >= 1 ? f('accent') : f('ink') + g({ op: k }, f('accent')));
/** A swing that dies down, from s seconds after it set off. */
const shake = (s, len, turns) => (s <= 0 || s >= len ? 0 : Math.sin(TAU * turns * (s / len)) * (1 - s / len));
/** There, with a little overshoot. */
const pop = (t, a, b) => ease.over(seg(t, a, b));
const item = (title, dur, restAt, hits, draw) => ({ title, dur, rest: restAt / dur, hits: hits.map(([t, c]) => [n2(t / dur), c]), draw: (u, o) => draw((u % 1) * dur, o) });

const heart = (s, fill, stroke) => g({ s: 2.6 * s, y: -3 }, path(HEART, { fill, stroke, w: W / 2.6 }));
const BELL = 'M-19 12C-13 7-15-2-13-8C-11-19 11-19 13-8C15-2 13 7 19 12Z';
const bookmark = 'M-15-23H15V23L0 12L-15 23Z';
const GEAR = (() => { const p = (r, q) => `${n2(r * Math.sin(TAU * q))} ${n2(-r * Math.cos(TAU * q))}`; return `M${Array.from({ length: 8 }, (_, i) => [[17, -0.34], [23, -0.2], [23, 0.2], [17, 0.34]].map(([r, d]) => p(r, (i + d * 0.9) / 8)).join('L')).join('L')}Z`; })();

const items = {
  like: item('Like', 6, 5.5, [[1, 'click'], [4.15, 'pop-in']], (t) => {
    const off = at(t, 0.9, 1.2, 'io'), on = seg(t, 4.08, 4.28), dip = 1 - 0.3 * hump(t, 3.85, 4.06, 4.08, 4.25);
    const filled = t < 1.2 ? 1 - off : ease.over(on);
    const lined = t < 4.28;
    return [lined ? heart(dip, 'none', 'ink') : '', filled > 0.02 ? heart(filled * (t > 1.2 ? 1 + 0.15 * hump(t, 4.15, 4.25, 4.28, 4.45) : 1), 'accent', 'accent') : '',
      burst(8, 0, 0, 16, seg(t, 4.1, 4.75), 'like', (x, y, a, i) => dot(x + 23 * Math.cos((a * TAU) / 360), y + 23 * Math.sin((a * TAU) / 360), 2.4 * (1 - seg(t, 4.3, 4.75)), i % 2 ? 'ink' : 'accent'))].join('');
  }),
  alert: item('Alert', 3, 2, [[0.25, 'slide'], [0.75, 'pop-in']], (t, o) => {
    const r = 14 * shake(t - 0.1, 1.5, 3), gone = t > 0.2 && t < 0.65, k = t < 0.65 ? 1 : pop(t, 0.65, 0.95), id = o.id('bite');
    // the ring opens where the red dot sits, and closes again while the dot is away
    const bell = [ink(BELL), ink('M0-17V-22'), ink('M-6 18C-3 24 3 24 6 18')].join('');
    return [gone ? g({ r, oy: -20 }, bell) : `<mask id="${id}" maskUnits="userSpaceOnUse" x="-55" y="-55" width="110" height="110">${rect(-55, -55, 110, 110, 0, { fill: 'onAccent', extra: 'style="fill:white"' })}${circle(17, -15, 11.5, { extra: 'style="fill:black"' })}</mask>${g({ mask: id }, g({ r, oy: -20 }, bell))}`, gone ? '' : dot(17, -15, 7.5 * k)].join('');
  }),
  'menu-close': item('Menu / Close', 6, 4, [[2.5, 'click'], [5.4, 'click']], (t) => {
    const shut = at(t, 2.45, 2.62, 'io') * (1 - at(t, 5.52, 5.72, 'io')), turn = at(t, 2.6, 2.85, 'io') * (1 - at(t, 5.32, 5.52, 'io'));
    const y = 13 * (1 - shut), a = 45 * turn;
    return tint(turn, (role) => [g({ y: -y, r: a }, line(-18 + 2 * turn, 0, 18 - 2 * turn, 0, S(role))), turn < 0.05 ? line(-18, 0, 18, 0, S(role)) : '', g({ y, r: -a }, line(-18 + 2 * turn, 0, 18 - 2 * turn, 0, S(role)))].join(''));
  }),
  delete: item('Delete', 3, 0.5, [[1.5, 'click'], [1.9, 'pop-in']], (t) => {
    const open = at(t, 1.45, 1.68, 'over') * (1 - at(t, 2.1, 2.35, 'io')), drop = seg(t, 1.68, 2);
    return [ink('M-15-10L-13 20Q-12.6 23-9.5 23H9.5Q12.6 23 13 20L15-10'), ink('M-5-2V14M5-2V14'),
      drop > 0 && drop < 1 ? dot(mix(17, 5, drop), mix(-22, -4, ease.in(drop)), 5 * (1 - seg(drop, 0.8, 1))) : '',
      g({ x: -3 * open, y: -6 * open, r: -34 * open, ox: -19, oy: -13 }, ink('M-19-13H19M-7-13V-19Q-7-21-5-21H5Q7-21 7-19V-13'))].join('');
  }),
  lock: item('Lock', 6, 2, [[0.95, 'click'], [3.7, 'slide']], (t) => {
    const shut = at(t, 0.75, 1.05, 'io') * (1 - at(t, 3.65, 3.95, 'over'));
    return [g({ y: -8 * (1 - shut), r: 14 * (1 - shut), ox: 10, oy: -2 }, ink('M-10 0V-11C-10-25 10-25 10-11V0')), box(0, 12, 36, 28, 6, S()), tint(shut, (role) => dot(0, 9, 4, role) + line(0, 10, 0, 17, S(role, { w: 3.4 })))].join('');
  }),
  search: item('Search', 3, 2, [[0.1, 'slide'], [0.8, 'pop-in']], (t) => {
    // the glass looks about, then finds its mark
    const k = seg(t, 0, 0.75), x = -5 * Math.sin(TAU * k), y = -7 * Math.sin(TAU * k * 1.5) * (1 - 0.3 * k), seen = t < 0.75 ? 1 - seg(t, 0, 0.06) : pop(t, 0.75, 1.05);
    return g({ x, y }, circle(-4, -4, 17, S()), ink('M9 9L21 21', { w: 5 }), dot(-4, -4, 7.5 * seen));
  }),
  'play-pause': item('Play / Pause', 6, 2, [[0.1, 'click'], [3.15, 'click']], (t) => {
    const k = at(t, 3.1, 3.35, 'io') + 1 - at(t, 0, 0.22, 'io'), p = clamp(k), squeeze = 1 - 0.18 * Math.sin(Math.PI * p);
    const q = (a, b) => a.map(([x, y], i) => [mix(x, b[i][0], p), mix(y, b[i][1], p)]);
    const half = [q([[-14, -19], [1.5, -10], [1.5, 10], [-14, 19]], [[-15, -20], [-4, -20], [-4, 20], [-15, 20]]), q([[1, -10.3], [19, 0], [19, 0], [1, 10.3]], [[5, -20], [16, -20], [16, 20], [5, 20]])];
    return g({ s: squeeze }, tint(p, (role) => half.map((h) => poly(h, { fill: role, stroke: role, w: 3 })).join('')));
  }),
  download: item('Download', 3, 1, [[2.25, 'slide'], [2.7, 'pop-in']], (t, o) => {
    const down = at(t, 2.12, 2.4, 'in'), back = at(t, 2.4, 2.75, 'out'), id = o.id('tray'), gone = t >= 2.4;
    const y = gone ? -26 * (1 - back) : 18 * down;
    return [clip(id, rect(-30, -55, 60, 73)), g({ clip: id }, g({ y, op: gone ? back : 1 }, acc('M0-22V7M-11-3L0 8L11-3'))), ink('M-19 11V15Q-19 21-13 21H13Q19 21 19 15V11')].join('');
  }),
  upload: item('Upload', 3, 0.8, [[1.38, 'whoosh'], [1.95, 'pop-in']], (t, o) => {
    const up = at(t, 1.32, 1.58, 'in'), back = at(t, 1.6, 1.95, 'out'), id = o.id('sky'), late = t >= 1.6;
    const y = late ? 24 * (1 - back) : -24 * up, hop = -4 * hump(t, 1.35, 1.52, 1.55, 1.85);
    return [clip(id, rect(-30, -13 + hop, 60, 80)), g({ y: hop }, ink('M-11 14H-14C-28 14-29-7-15-8C-14-24 11-26 15-9C28-9 29 14 14 14H11')), g({ clip: id }, g({ y, op: late ? back : 1 }, acc('M0 22V-2M-9 7L0-2L9 7')))].join('');
  }),
  copied: item('Copied', 6, 2, [[0.35, 'slide'], [0.75, 'check'], [3.7, 'slide']], (t, o) => {
    const apart = at(t, 0.3, 0.65, 'over') * (1 - at(t, 3.6, 3.95, 'io')), tick = at(t, 0.65, 0.95, 'io') * (1 - at(t, 3.3, 3.6, 'io')), id = o.id('under');
    const d = 8 * apart, front = box(d, d, 28, 28, 6, S());
    return [`<mask id="${id}" maskUnits="userSpaceOnUse" x="-55" y="-55" width="110" height="110">${rect(-55, -55, 110, 110, 0, { extra: 'style="fill:white"' })}${box(d, d, 32, 32, 8, { extra: 'style="fill:black"' })}</mask>`,
      apart > 0.03 ? g({ mask: id }, box(-d, -d, 28, 28, 6, S())) : '', front, path('M-6 0.5L-1.5 5L7-4.5', S('accent', { ...drawn(tick) })) ].map((s, i) => (i === 3 ? g({ x: d, y: d }, s) : s)).join('');
  }),
  send: item('Send', 3, 1.5, [[2.8, 'whoosh']], (t) => {
    const v = (t + 0.4) % 3, go = at(v, 0.2, 0.55, 'back'), come = at(v, 0.62, 0.95, 'out'), away = v >= 0.62;
    const k = away ? come - 1 : Math.max(-0.15, go), x = 34 * k, y = -34 * k, lines = hump(v, 0.25, 0.4, 0.55, 0.75);
    const plane = ink('M21-21L-22-5L-3 3L5 22ZM21-21L-3 3');
    return [g({ x, y, op: away ? come : 1 - seg(v, 0.42, 0.56) }, plane), g({ op: lines }, acc('M-20 9L-13 2M-16 17L-7 8M-8 20L-4 16'))].join('');
  }),
  'open-mail': item('Open mail', 6, 1, [[1.95, 'slide'], [5.15, 'pop-in']], (t) => {
    const letter = (1 - at(t, 1.75, 2.08, 'io')) + at(t, 5.15, 5.45, 'over'), flap = (1 - at(t, 2.02, 2.25, 'io')) + at(t, 4.95, 5.2, 'io');
    const open = clamp(flap), tip = mix(9, -21, open), lift = clamp(letter, 0, 1.15);
    // a shut envelope has a straight top edge; an open one shows its flap above
    return [ink(`M-21-7L0 ${n2(tip)}L21-7`), line(-19, -7, 19, -7, S('ink', { op: 1 - seg(open, 0, 0.3) })), lift > 0.04 ? [rect(-13, 8 - 30 * lift, 26, 30 * lift, 3, S('ink', { fill: 'paper' })), lift > 0.6 ? acc(`M-7 ${n2(15 - 30 * lift)}H7M-7 ${n2(23 - 30 * lift)}H2`, { w: 3.4 }) : ''].join('') : '',
      path('M-21-7L0 9L21-7V17Q21 21 17 21H-17Q-21 21-21 17Z', S('ink', { fill: 'paper' }))].join('');
  }),
  'light-dark': item('Light / Dark', 6, 1, [[2.15, 'click'], [5.2, 'click']], (t, o) => {
    const night = at(t, 2.05, 2.4, 'io') * (1 - at(t, 5.1, 5.35, 'io')), rays = clamp(1 - night * 2), grow = clamp(night * 2 - 0.5), id = o.id('moon');
    const r = mix(10.5, 19, night), back = at(t, 5.25, 5.55, 'over'), len = t > 5.1 ? back : rays;
    const spokes = Array.from({ length: 8 }, (_, i) => { const a = (TAU * i) / 8; return line(16 * Math.sin(a), -16 * Math.cos(a), (16 + 7 * len) * Math.sin(a), -(16 + 7 * len) * Math.cos(a), S()); }).join('');
    return [len > 0.05 ? g({ r: 45 * night }, spokes) : '', `<mask id="${id}" maskUnits="userSpaceOnUse" x="-55" y="-55" width="110" height="110">${rect(-55, -55, 110, 110, 0, { extra: 'style="fill:white"' })}${circle(mix(40, 11, grow), mix(-40, -9, grow), 16, { extra: 'style="fill:black"' })}</mask>`,
      g({ mask: id }, tint(1 - night, (role) => dot(0, 0, r, role)))].join('');
  }),
  'show-hide': item('Show / Hide', 6, 0.5, [[1.2, 'click'], [4.2, 'click']], (t) => {
    const open = 1 - at(t, 1.1, 1.32, 'io') + at(t, 4.12, 4.35, 'over');
    const k = clamp(open, 0, 1.1), top = mix(14, -19, k);
    const lashes = g({ op: 1 - seg(k, 0, 0.25) }, ink('M-14 7.5L-18 13M0 11V18M14 7.5L18 13'));
    return [lashes, ink(`M-23-1C-10 ${n2(top)} 10 ${n2(top)} 23-1`), ink('M-23-1C-10 15 10 15 23-1'), dot(0, -1, 7 * clamp((k - 0.4) * 1.7))].join('');
  }),
  mute: item('Mute', 6, 2, [[0.4, 'slide'], [3.2, 'click']], (t, o) => {
    const cut = at(t, 0.3, 0.55, 'io') * (1 - at(t, 3.2, 3.45, 'io')), level = hump(t, 3.45, 3.65, 3.68, 3.85) * 0.55 + hump(t, 3.9, 4.1, 4.2, 4.6) * 0.9, id = o.id('mic');
    return [level > 0.02 ? clip(id, rect(-8, 8 - 30 * level, 16, 30 * level)) + g({ clip: id }, box(0, -8, 16, 30, 8, { fill: 'accent' })) : '', box(0, -8, 16, 30, 8, S()), ink('M-16-3C-16 19 16 19 16-3M0 13.5V23M-9 23H9'),
      cut > 0.02 ? line(-20, -21, -20 + 40 * cut, -21 + 42 * cut, S('paper', { w: 10 })) + line(-20, -21, -20 + 40 * cut, -21 + 42 * cut, S('accent')) : ''].join('');
  }),
  volume: item('Volume', 3, 1, [[2.75, 'pop-in']], (t) => {
    const one = 1 - at(t, 2.55, 2.75, 'io') + at(t, 2.75, 2.9, 'over'), two = 1 - at(t, 2.4, 2.6, 'io') + at(t, 2.86, 3, 'over');
    const waveAt = (r, k) => (k > 0.03 ? g({ x: -2, s: 0.75 + 0.25 * k, op: clamp(k) }, arc(0, 0, r, 0.14, 0.36, S('accent'))) : '');
    return [ink('M-22-8H-14L-3-18V18L-14 8H-22Z'), waveAt(11, one), waveAt(22, two)].join('');
  }),
  'wi-fi': item('Wi-Fi', 3, 0.8, [[1.75, 'slide'], [2.5, 'check']], (t) => {
    const v = (t + 0.25) % 3, part = [2.15, 2.35, 2.55, 2.72], home = at(v, 0.0, 0.3, 'io') + at(v, 3.0, 3.25, 'io'), dim = v >= 1.95;
    const shape = (i, s) => (i === 0 ? dot(0, 16, 4.2, s.stroke, { op: s.op }) : arc(0, 16, [0, 11, 21, 31][i], -0.135, 0.135, s));
    return [0, 1, 2, 3].map((i) => {
      if (dim) { const on = seg(v, part[i], part[i] + 0.15); return shape(i, S('dim', { op: 1 - on })) + (on > 0 ? shape(i, S('accent', { op: on })) : ''); }
      return shape(i, S('ink')) + (home < 1 ? shape(i, S('accent', { op: 1 - home })) : '');
    }).join('');
  }),
  charging: item('Charging', 6, 5.5, [[4.2, 'slide'], [4.7, 'check']], (t) => {
    const full = 1 - at(t, 1.0, 1.7, 'io') + at(t, 4.0, 4.75, 'io'), k = clamp(full), bolt = 'M3-13L-9 2H-1L-3 13L9-2H1Z', beat = 1 + 0.12 * hump(t, 4.7, 4.85, 4.9, 5.1);
    return g({ s: beat }, box(-2, 0, 46, 28, 7, S()), ink('M25-5V5', { w: 5 }), rect(-20, -9, mix(5, 36, k), 18, 2.5, { fill: 'accent' }), path(bolt, { fill: 'ink', stroke: 'paper', w: 2.6 }));
  }),
  settings: item('Settings', 3, 2, [[0.95, 'slide']], (t) => g({ r: 90 * at(t, 0.9, 1.65, 'io') }, path(GEAR, S()), circle(0, 0, 8, S('accent')))),
  refresh: item('Refresh', 3, 2, [[0.3, 'whoosh']], (t) => {
    const r = 360 * at(t, 0.25, 1.05, 'io');
    return g({ r }, arc(0, 0, 18, -0.22, 0.2, S()), ink('M19-17L17.5-5L6-8'), arc(0, 0, 18, 0.28, 0.7, S('accent')), acc('M-19 17L-17.5 5L-6 8'));
  }),
  bookmark: item('Bookmark', 6, 1.5, [[2.45, 'click'], [5.3, 'pop-in']], (t) => {
    const full = 1 - at(t, 2.38, 2.6, 'io') + seg(t, 5.25, 5.6), k = t > 4 ? pop(t, 5.25, 5.65) : full;
    return g({ s: 1 - 0.1 * hump(t, 2.3, 2.45, 2.5, 2.7) }, path(bookmark, S(t > 4 && k > 0.9 || t < 2.4 ? 'accent' : 'ink')), k > 0.03 ? g({ s: k }, path(bookmark, { fill: 'accent', stroke: 'accent', w: W })) : '');
  }),
  favorite: item('Favorite', 6, 1, [[1.5, 'click'], [4.65, 'pop-in']], (t) => {
    const star = starPath(25, 0.48), shape = (role, fill) => path(star, { fill, stroke: role, w: W });
    let s = 1, r = 0, on = true;
    if (t >= 1.35 && t < 1.68) { s = 1 - 0.45 * at(t, 1.35, 1.65, 'io'); r = 40 * seg(t, 1.35, 1.68); }
    else if (t >= 1.68 && t < 4.6) { on = false; s = t < 4.3 ? 0.55 + 0.45 * pop(t, 1.68, 2) : 1 - 0.4 * at(t, 4.3, 4.58, 'io'); r = t < 2.2 ? 40 - 40 * at(t, 1.68, 2.1, 'out') : -20 * seg(t, 4.3, 4.6); }
    else if (t >= 4.6) { s = 1 + 0.32 * hump(t, 4.6, 4.75, 4.8, 5.1); r = -20 * (1 - at(t, 4.6, 5.05, 'over')); }
    return g({ s, r, y: 1 }, on ? shape('accent', 'accent') : shape('ink', 'none'));
  }),
  location: item('Location', 3, 2.2, [[0.75, 'slide'], [1.25, 'pop-in']], (t) => {
    const y = -13 * hump(t, 0.6, 0.95, 0.98, 1.25, 'out', 'in'), ring = seg(t, 1.22, 1.75);
    return [ring > 0 && ring < 1 ? `<g opacity="${n2(1 - ring)}"><ellipse cx="0" cy="23" rx="${n2(8 + 14 * ring)}" ry="${n2(2.5 + 4 * ring)}" fill="none" stroke="var(--mo-accent)" stroke-width="2.6"/></g>` : '',
      g({ y, sy: 1 - 0.1 * hump(t, 1.2, 1.28, 1.3, 1.45), oy: 22 }, ink('M0 22C-8 13-17 4-17-6C-17-28 17-28 17-6C17 4 8 13 0 22Z'), dot(0, -6, 6.5))].join('');
  }),
  date: item('Calendar page', 6, 4, [[2.9, 'slide'], [5.75, 'slide']], (t, o) => {
    const next = at(t, 2.75, 3.15, 'io'), id = o.id('page');
    // the wrap is one slide from 25 back to 24, half before the end and half after
    const w = t > 5 ? seg(t, 5.8, 6.2) : seg(t + 6, 5.8, 6.2);
    const say = (str, y, role) => text(str, 0, y, 19, { fill: role, face: 'display' });
    const day = t > 2 && t < 5.8 ? say('24', 7 - 30 * next, 'ink') + say('25', 37 - 30 * next, 'accent') : say('25', 7 - 30 * ease.io(w), 'accent') + say('24', 37 - 30 * ease.io(w), 'ink');
    return [path('M-22-10V-14Q-22-19-16-19H16Q22-19 22-14V-10Z', { fill: 'ink', stroke: 'ink', w: W }), rect(-22, -12, 44, 35, 5, S()), ink('M-11-24V-16M11-24V-16'), clip(id, rect(-19, -8, 38, 28)), g({ clip: id }, day)].join('');
  }),
  clock: item('Clock', 6, 2, [[0.1, 'whoosh'], [3.25, 'whoosh']], (t) => {
    const a = at(t, 0.05, 0.95, 'io'), b = at(t, 3.2, 4.05, 'io'), hour = 300 + 180 * a + 180 * b, min = 360 * (a + b);
    return [circle(0, 0, 23, S()), g({ r: hour }, line(0, 0, 0, -10, S())), g({ r: min }, line(0, 0, 0, -15, S('accent')))].join('');
  }),
  waiting: item('Waiting', 3, 1.3, [[2.15, 'slide']], (t, o) => {
    const v = (t + 0.5) % 3, k = seg(v, 0, 1.55), turn = at(v, 2.55, 3, 'io'), id = o.id('glass');
    const glass = 'M-14-22C-14-9-3-6-3 0C-3 6-14 9-14 22H14C14 9 3 6 3 0C3-6 14-9 14-22Z';
    const top = 14 * (1 - k), low = 14 * k;
    return g({ r: 180 * turn }, clip(id, path(glass)), g({ clip: id }, top > 0.2 ? rect(-16, -3 - top, 32, top, 0, { fill: 'accent' }) : '', rect(-16, 22 - low, 32, low, 0, { fill: 'accent' }), k > 0.01 && k < 0.98 ? line(0, -3, 0, 22, S('accent', { w: 2.4 })) : ''),
      path(glass, S()), ink('M-18-23H18M-18 23H18'));
  }),
  camera: item('Camera', 3, 0.8, [[1.5, 'click']], (t) => {
    const shut = hump(t, 1.42, 1.52, 1.62, 1.76), flash = seg(t, 1.45, 1.95);
    return g({ y: 3, s: 1 - 0.05 * hump(t, 1.38, 1.46, 1.5, 1.62) }, ink('M-23-9Q-23-14-18-14H-12L-8-20H8L12-14H18Q23-14 23-9V14Q23 19 18 19H-18Q-23 19-23 14Z'), circle(0, 2, 10, S()), dot(0, 2, 4.5), dot(0, 2, 11 * shut, 'ink'), dot(16, -18.5, 2.6, 'ink'),
      flash > 0 && flash < 1 ? acc(`M0 ${n2(-26 - 4 * flash)}V${n2(-31 - 7 * flash)}M${n2(-12 - 3 * flash)} ${n2(-25 - 3 * flash)}L${n2(-16 - 6 * flash)} ${n2(-29 - 6 * flash)}M${n2(12 + 3 * flash)} ${n2(-25 - 3 * flash)}L${n2(16 + 6 * flash)} ${n2(-29 - 6 * flash)}`, { op: 1 - seg(flash, 0.7, 1), w: 3.4 }) : '');
  }),
  photo: item('Photo', 3, 2, [[0.4, 'slide'], [1.05, 'pop-in']], (t, o) => {
    const down = at(t, 0.35, 0.72, 'io'), up = at(t, 0.85, 1.35, 'over'), sunk = down * (1 - up), id = o.id('view');
    const sunUp = at(t, 0.95, 1.4, 'over'), sy = t < 0.8 ? -6 + 30 * at(t, 0.3, 0.68, 'in') : 24 - 30 * sunUp;
    return [clip(id, box(0, 0, 47, 37, 6)), g({ clip: id }, g({ y: 26 * sunk }, ink('M-26 14L-10-3L6 13M1 8L9 0L26 17')), dot(9, sy, 5)), box(0, 0, 47, 37, 7, S())].join('');
  }),
  typing: item('Typing', 3, 2, [[2.6, 'pop-in']], (t) => {
    const v = (t + 0.4) % 3;
    return [ink('M-16-19H16Q23-19 23-12V7Q23 14 16 14H-2L-13 23V14H-16Q-23 14-23 7V-12Q-23-19-16-19Z'), [0, 1, 2].map((i) => {
      const a = v - i * 0.16, k = Math.max(a > 0 && a < 0.45 ? Math.sin((Math.PI * a) / 0.45) : 0, a > 0.75 && a < 1.2 ? Math.sin((Math.PI * (a - 0.75)) / 0.45) : 0);
      return g({ y: -5 * k }, tint(clamp(k * 2), (role) => dot(-10 + 10 * i, -2.5, 3.4, role)));
    }).join('')].join('');
  }),
  'add-to-cart': item('Add to cart', 6, 3.5, [[2.2, 'pop-in'], [5.05, 'whoosh']], (t) => {
    const fall = at(t, 1.85, 2.22, 'in'), dip = 4 * hump(t, 2.2, 2.32, 2.35, 2.65), off = at(t, 4.95, 5.35, 'back'), come = at(t, 5.4, 5.85, 'out'), back = t >= 5.4;
    const x = back ? -55 * (1 - come) : 75 * off, loaded = t >= 1.85 && !back;
    return g({ x }, loaded ? box(2, mix(-34, -6, fall) + dip, 14, 13, 2.5, { fill: 'accent' }) : '', g({ y: dip }, ink('M-24-17H-17L-11 9H15L21-9H-14'), circle(-8, 19, 3.6, S()), circle(12, 19, 3.6, S())));
  }),
  folder: item('Folder', 6, 1, [[2, 'slide'], [5.05, 'pop-in']], (t) => {
    const open = 1 - at(t, 2.05, 2.3, 'io') + at(t, 4.95, 5.2, 'io'), paper = 1 - at(t, 1.8, 2.1, 'io') + at(t, 5.1, 5.45, 'over');
    const k = clamp(open), p = clamp(paper, 0, 1.15), top = mix(-7, 0, k), lean = 7 * k;
    return [ink(`M-22 16V-16Q-22-19-19-19H-8L-3-13H16Q19-13 19-10V${n2(top)}`), p > 0.04 && k > 0.1 ? rect(-12, 4 - 27 * p, 24, 27 * p, 3, S('accent', { fill: 'paper' })) + (p > 0.6 ? acc(`M-6 ${n2(11 - 27 * p)}H5`, { w: 3.4 }) : '') : '',
      path(`M${n2(-22 + lean)} ${n2(top)}H${n2(22 + lean * 0.5)}Q${n2(25 + lean * 0.5)} ${n2(top)} ${n2(23.5 + lean * 0.4)} ${n2(top + 3)}L${n2(19)} 17Q18 20 15 20H-19Q-22 20-22 17Z`, S('ink', { fill: 'paper' }))].join('');
  }),
  done: item('Done', 6, 5.5, [[4.25, 'slide'], [4.65, 'check']], (t) => {
    const ring = 1 - at(t, 1.3, 1.65, 'io') + at(t, 4.15, 4.55, 'io'), tick = 1 - at(t, 1.05, 1.3, 'io') + at(t, 4.5, 4.8, 'out');
    return g({ s: 1 + 0.1 * hump(t, 4.7, 4.85, 4.9, 5.15) }, ring < 1 ? circle(0, 0, 22, S('dim', { op: 0.7 })) : '', arc(0, 0, 22, 0, clamp(ring), S()), path('M-10 1L-3 8L11-7', S('accent', { ...drawn(clamp(tick)) })));
  }),
  link: item('Link', 6, 5, [[0.4, 'slide'], [3.35, 'click']], (t) => {
    const apart = at(t, 0.35, 0.6, 'over') * (1 - at(t, 3.2, 3.42, 'in')), spark = seg(t, 3.42, 3.95), d = 8 * apart;
    return g({ r: -45 }, g({ x: -d }, ink('M4-9H-9A9 9 0 0 0-9 9H-4')), g({ x: d }, ink('M-4-9H9A9 9 0 0 1 9 9H4')), g({ op: 1 - seg(apart, 0, 0.4) }, line(-8, 0, 8, 0, S('accent'))),
      spark > 0 && spark < 1 ? g({ op: 1 - spark }, acc(`M0 ${n2(-14 - 6 * spark)}v-5M0 ${n2(14 + 6 * spark)}v5M${n2(-9 - 4 * spark)} ${n2(-13 - 4 * spark)}l-3-4M${n2(9 + 4 * spark)} ${n2(13 + 4 * spark)}l3 4`, { w: 3.2 })) : '');
  }),
  edit: item('Edit', 6, 4.5, [[2.75, 'slide']], (t) => {
    const write = at(t, 2.7, 3.55, 'io'), erase = t > 3 ? at(t, 5.7, 6, 'io') : 1, rub = t < 1 ? 1 - at(t, 0, 0.25, 'out') : 0;
    const k = t < 1 ? 0.25 * rub : write * (1 - 0.75 * erase * (t > 3 ? 1 : 0));
    const nx = -24 + 34 * k, ny = 16 + 3 * Math.sin(k * TAU * 3.5);
    const tipX = t > 2.5 || t < 0.25 ? mix(-8, nx, t < 0.25 ? rub : at(t, 2.5, 2.75, 'io')) : -8, tipY = t > 2.5 || t < 0.25 ? mix(13, ny, t < 0.25 ? rub : at(t, 2.5, 2.75, 'io')) : 13;
    const trail = Array.from({ length: 29 }, (_, i) => { const q = (k * i) / 28; return `${n2(-24 + 34 * q)} ${n2(16 + 3 * Math.sin(q * TAU * 3.5))}`; }).join('L');
    return [k > 0.03 ? acc(`M${trail}`, { w: 3.6 }) : '', g({ x: tipX, y: tipY }, ink('M0 0L2-8L19-25Q21-27 23-25L25-23Q27-21 25-19L8-2ZM15-21L21-15'))].join('');
  }),
  chart: item('Chart', 6, 3, [[1.65, 'slide'], [4.65, 'slide']], (t) => {
    const A = [28, 18, 34, 24], B = [16, 24, 19, 36];
    return A.map((a, i) => { const k = at(t, 1.55 + 0.05 * i, 2 + 0.05 * i, 'over') * (1 - at(t, 4.55 + 0.05 * i, 5 + 0.05 * i, 'over')), h = mix(a, B[i], k), hot = i === 2 ? 1 - clamp(k) : i === 3 ? clamp(k) : 0;
      return tint(hot, (role) => box(-18 + 12 * i, 19 - h / 2, 6, h, 3, { fill: role })); }).join('');
  }),
  gift: item('Gift', 3, 2.4, [[0.75, 'slide'], [1.05, 'pop-in']], (t) => {
    const r = 6 * shake(t - 0.6, 0.45, 2), lift = at(t, 0.95, 1.2, 'over') * (1 - at(t, 1.45, 1.7, 'io')), spark = seg(t, 1.15, 1.85);
    const glint = (x, y, s) => (s <= 0.3 ? '' : acc(`M${n2(x - s)} ${n2(y)}H${n2(x + s)}M${n2(x)} ${n2(y - s)}V${n2(y + s)}`, { w: 2.6 }));
    return [g({ r, oy: 22 }, rect(-18, -2, 36, 24, 3, S()), line(0, -2, 0, 22, S('accent')),
      g({ y: -11 * lift, r: -9 * lift, oy: -5 }, box(0, -6, 44, 10, 3, S('ink', { fill: 'paper' })), line(0, -11, 0, -1, S('accent')), acc('M0-12C-6-14-14-17-11-22C-7-27-1-18 0-12C1-18 7-27 11-22C14-17 6-14 0-12'))),
    spark > 0 && spark < 1 ? [[-27, -20], [27, -22], [-30, -6], [31, -5]].map(([x, y], i) => glint(x * (0.7 + 0.4 * spark), y * (0.8 + 0.3 * spark), (i % 2 ? 4.5 : 5.5) * Math.sin(Math.PI * spark))).join('') : ''].join('');
  }),
};
export default { name: 'icons', title: 'Icons', box: [110, 110], items };
