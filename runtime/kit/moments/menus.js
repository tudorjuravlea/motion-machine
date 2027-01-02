// Forty-two menu buttons that open and close. Each loop is the same sentence: shut, open, hold, shut.
// `k` is how far open it is (0 shut, 1 open); every drawing below says only what k does to it.
import { TAU, arc, at, box, circle, clamp, clip, ease, g, line, mix, n2, path, rect, seg, text, wave } from './core.js';

const OPEN = 0.08, SHUT = 0.58, L = 18, GAP = 10, W = 4.6, TURN = 0.4;
/** Open amount at u; `len` is how long a change takes, in seconds. */
const openness = (u, dur, e = 'io', len = TURN) => at(u, OPEN, OPEN + len / dur, e) * (1 - at(u, SHUT, SHUT + len / dur, e));
/** k of the way from ink to accent (or two other roles): roles cannot be mixed, so one fades over the other. */
const tint = (k, f, a = 'ink', b = 'accent') => (k <= 0 ? f(a) : k >= 1 ? f(b) : f(a) + g({ op: k }, f(b)));
const bar = (x0, y0, x1, y1, role, w = W, op) => line(x0, y0, x1, y1, { stroke: role, w, op });
/** A stroke as [middle x, middle y, half length, degrees], and the way from one to another. */
const stroke = ([x, y, h, a], role, w = W, op) => g({ x, y, r: a }, bar(-h, 0, h, 0, role, w, op));
const between = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
const LINES = [[0, -GAP, L, 0], [0, 0, L, 0], [0, GAP, L, 0]];
/** Three lines that become other strokes; `fade` is the one that goes. */
const morph = (to, k, role, w, fade) => LINES.map((from, i) => stroke(between(from, to[i] ?? from, k), role, w, i === fade ? 1 - clamp(k * 1.25) : undefined)).join('');
const cross = (r = 13.5) => [[0, 0, r * 1.41, 45], [0, 0, r * 1.41, 0], [0, 0, r * 1.41, -45]];
/** The small lines and cross inside a disc or a card: s is their size against the big ones. */
const mini = (k, role, s = 0.62, w = 5) => g({ s }, morph(cross(12), k, role, w, 1));

const item = (title, dur, draw, { e, len, hits, words, restAt = 0.45 } = {}) => ({
  title, dur, rest: restAt, words, hits: hits ?? [[OPEN, 'click'], [SHUT, 'click']],
  draw: (u, o) => draw(openness(u % 1, dur, e, len), o, u % 1),
});
/** A menu that turns into one open shape, both drawn by k. */
const toX = (title, dur, f, opts) => item(title, dur, (k) => tint(clamp(k), (role) => f(k, role)), opts);
const arrow = (dir) => (k, role) => g({ r: dir * k }, morph([[-10, -6.5, 10.5, -43], [0, 0, 18, 0], [-10, 6.5, 10.5, 43]], k, role));

// The little screen that the drawer menus open on
const screen = (w = 38, h = 52) => box(0, 0, w, h, 6, { fill: 'line' });
const tiny = (x, y, role = 'ink') => [-3.4, 0, 3.4].map((d) => bar(x - 4, y + d, x + 4, y + d, role, 1.8)).join('');
const rows = (x, y, w, n, gap, role = 'onAccent', h = 3) => Array.from({ length: n }, (_, i) => bar(x, y + i * gap, x + w * (i === n - 1 && n > 2 ? 0.75 : 1), y + i * gap, role, h)).join('');
const inside = (o, shape, body) => clip(o.id('c'), shape) + g({ clip: o.id('c') }, body);
const dots = (list) => list.map(([x, y, r, role]) => circle(x, y, r, { fill: role })).join('');
const slide = { len: 0.5, e: 'over', hits: [[OPEN, 'slide'], [SHUT, 'slide']] };
const quiet = { hits: [], restAt: 0 };

const items = {
  'classic-x': toX('Classic X', 2.8, (k, role) => morph(cross(), k, role, W, 1)),
  'spin-x': item('Spin X', 3.5, (k) => tint(k, (role) => g({ r: 180 * k }, morph(cross(), k, role, W, 1))), { len: 0.5 }),
  collapse: toX('Collapse', 2.8, (k, role) => { const y = clamp(k * 2), a = clamp(k * 2 - 1); return [-1, 0, 1].map((i) => stroke([0, i * GAP * (1 - y), mix(L, 19, a), 45 * i * a], role, W, i ? 1 : 1 - clamp(a * 2))).join(''); }),
  squeeze: toX('Squeeze', 2.8, (k, role) => g({ s: 1 - 0.4 * Math.sin(Math.PI * clamp(k)) }, morph(cross(), k, role, W, 1))),
  'slide-out': item('Slide Out', 3.5, (k) => tint(k, (role) => [stroke(between(LINES[0], cross()[0], k), role), stroke(between(LINES[2], cross()[2], k), role), g({ x: 40 * ease.in(k), op: 1 - k }, stroke(LINES[1], role))].join(''))),
  elastic: item('Elastic', 2.8, (k) => tint(clamp(k), (role) => [-1, 1].map((i) => stroke([0, i * GAP * (1 - clamp(k, 0, 1)), mix(L, 19, clamp(k)), -45 * i * k], role)).join('') + stroke(LINES[1], role, W, 1 - clamp(k * 1.3))), { e: 'ring', len: 0.75 }),
  'arrow-left': toX('Arrow Left', 2.8, arrow(0)),
  'arrow-right': toX('Arrow Right', 3.5, arrow(180)),
  'arrow-up': toX('Arrow Up', 2.8, arrow(90)),
  chevron: toX('Chevron', 2.8, (k, role) => morph([[-8.8, -0.5, 13, 38], [0, 0, 2, 0], [8.8, -0.5, 13, -38]], k, role, W, 1)),
  plus: toX('Plus', 3.5, (k, role) => morph([[0, 0, L, 90], [0, 0, L, 0], [0, 0, L, -90]], k, role)),
  minus: toX('Minus', 2.8, (k, role) => morph([[0, 0, L, 0], [0, 0, L, 0], [0, 0, L, 0]], k, role)),
  'two-lines': toX('Two Lines', 2.8, (k, role) => [-1, 1].map((i) => stroke(between([0, i * 6.5, L, 0], [0, 0, 19, -45 * i], k), role)).join('')),
  stairs: toX('Stairs', 3.5, (k, role) => LINES.map(([, y], i) => bar(-L, y, -L + 2 * L * mix(1, [0.45, 0.68, 1][i], k), y, role)).join('')),
  'short-long': toX('Short Long', 2.8, (k, role) => LINES.map(([, y], i) => { const a = [1, 1, 0.65][i], b = [0.65, 1, 1][i], w = 2 * L * mix(a, b, k), x = mix(-L, L - 2 * L * b, k); return bar(x, y, x + w, y, role); }).join('')),
  hairline: toX('Hairline', 2.8, (k, role) => morph(cross(), k, role, 1.7, 1)),
  bold: toX('Bold', 3.5, (k, role) => morph(cross(9.5), k, role, 8, 1), { e: 'over' }),
  zigzag: toX('Zigzag', 2.8, (k, role) => [-1, 0, 1].map((i) => path(`M${Array.from({ length: 4 }, (_, j) => `${-L + j * 12} ${n2(i * GAP + (j % 2 ? 1 : -1) * (i ? -i : -1) * 4.5 * k)}`).join('L')}`, { stroke: role, w: W })).join('')),
  kebab: item('Kebab', 2.8, (k) => tint(k, (role) => g({ r: 90 * k }, dots([-1, 0, 1].map((i) => [0, i * 10.5, 3.8, role]))))),
  meatballs: item('Meatballs', 2.8, (k, o, u) => [-1, 0, 1].map((i) => circle(i * 12, -5 * Math.max(0, wave(u, 3, -(i + 1) * 0.16)) ** 1.5 || 0, 4.2, { fill: i ? 'ink' : 'accent' })).join(''), quiet),
  'dots-to-x': item('Dots to X', 3.5, (k) => tint(k, (role) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => bar(x * mix(10, 13, k), y * mix(10, 13, k), x * mix(10, 0.5, k), y * mix(10, 0.5, k), role, mix(7, W, k))).join(''))),
  'nine-dots': item('Nine Dots', 2.8, (k) => [-1, 0, 1].flatMap((x) => [-1, 0, 1].map((y) => { const kept = (x + y) % 2 === 0; return kept ? tint(k, (role) => circle(x * mix(11, 13, k), y * mix(11, 13, k), mix(3.6, 4.2, k), { fill: role })) : circle(x * 11, y * 11, 3.6 * (1 - k), { fill: 'ink' }); })).join('')),
  'four-squares': item('Four Squares', 2.8, (k) => g({ r: 90 * k }, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y], i) => box(x * mix(11, 8.5, k), y * mix(11, 8.5, k), mix(14.4, 13.4, k), mix(14.4, 13.4, k), mix(7.2, 3, k), { fill: i % 2 ? 'accent' : 'ink' })).join('')), { len: 0.5 }),
  'dots-to-lines': item('Dots to Lines', 3.5, (k, o, u) => [-1, 0, 1].map((i) => { const a = seg(u, OPEN + (i + 1) * 0.018, OPEN + 0.1 + (i + 1) * 0.018), b = seg(u, SHUT + (i + 1) * 0.018, SHUT + 0.1 + (i + 1) * 0.018), q = ease.io(a) * (1 - ease.io(b)); return bar(-16, i * 10.5, -16 + 34 * q, i * 10.5, i ? 'ink' : 'accent'); }).join('')),
  'circle-fill': item('Circle Fill', 2.8, (k) => [circle(0, 0, 23, { fill: 'line' }), k < 1 ? mini(0, 'ink') : '', circle(0, 0, 23 * clamp(k * 1.15), { fill: 'accent' }), k > 0.35 ? mini(clamp((k - 0.35) * 1.6), 'onAccent') : ''].join('')),
  square: item('Square', 2.8, (k) => [tint(k, (role) => box(0, 0, 45, 45, mix(9, 22.5, k), { fill: role })), mini(k, k < 0.5 ? 'paper' : 'onAccent')].join('')),
  label: item('Label', 3.5, (k, o) => {
    const words = [String(o.w[0] ?? ''), String(o.w[1] ?? '')], room = 52;
    const size = Math.min(15, ...words.map((w) => (15 * room) / Math.max(1, o.m(w, 15))));
    const half = (w, i) => { const q = i ? clamp(k * 2 - 1) : clamp(1 - k * 2); return q > 0 ? text(w, 10, (i ? 1 : -1) * 8 * (1 - q), size, { ax: 1, fill: i ? 'accent' : 'ink', op: q }) : ''; };
    return [half(words[0], 0), half(words[1], 1), tint(k, (role) => g({ x: 28 }, mini(k, role, 0.75)))].join('');
  }, { words: ['Menu', 'Close'] }),
  pill: item('Pill', 2.8, (k, o) => {
    const word = String(o.w[0] ?? ''), size = Math.min(13, (13 * 50) / Math.max(1, o.m(word, 13))), full = o.m(word, size) + 38;
    const w = mix(32, full, k), x = -w / 2 + 16;
    return [box(0, 0, w, 32, 16, { fill: 'ink' }), g({ x: mix(0, x - 1, k) }, mini(k, k > 0.5 ? 'accent' : 'paper', 0.55)), k > 0.4 ? text(word, -full / 2 + 28, 0, size, { ax: 0, fill: 'paper', op: clamp((k - 0.5) * 2) }) : ''].join('');
  }, { words: ['Close'] }),
  badge: item('Badge', 3.5, (k, o) => [tint(k, (role) => morph(cross(), k, role, W, 1)), g({ x: 18, y: -18, s: 1 - ease.out(clamp(k * 1.6)) }, circle(0, 0, 8, { fill: 'accent' }), text(String(o.w[0] ?? ''), 0, 0, 10, { fill: 'onAccent' }))].join(''), { words: ['3'] }),
  'ring-draw': item('Ring Draw', 2.8, (k) => [circle(0, 0, 25, { stroke: 'line', w: 2.6 }), arc(0, 0, 25, 0, clamp(k), { stroke: 'accent', w: 2.6 }), tint(k, (role) => mini(k, role, 0.7, 4.4))].join(''), { len: 0.5 }),
  'side-drawer': item('Side Drawer', 2.8, (k, o) => [screen(), tiny(-11, -18), inside(o, box(0, 0, 38, 52, 6), g({ x: -21 * (1 - k) }, rect(-19, -26, 21, 52, 0, { fill: 'accent' }), rows(-15, -12, 12, 3, 8)))].join(''), slide),
  dropdown: item('Dropdown', 3.5, (k, o) => { const h = 32 * clamp(k, 0, 1.08); return [box(0, -22, 54, 14, 5, { fill: 'ink' }), tiny(18, -22, 'paper'), h > 1 ? [rect(-27, -11, 54, h, 5, { fill: 'accent' }), inside(o, rect(-27, -11, 54, h, 5), rows(-20, -45 + h + 10, 38, 3, 9))].join('') : ''].join(''); }, slide),
  'full-screen': item('Full Screen', 2.8, (k, o) => [screen(), tiny(11, -18), inside(o, box(0, 0, 38, 52, 6), [circle(11, -18, 62 * k, { fill: 'accent' }), k > 0.5 ? g({ op: clamp((k - 0.6) * 2.5) }, rows(-10, -10, 20, 3, 10, 'onAccent', 3.6)) : ''].join(''))].join(''), { len: 0.55, hits: [[OPEN, 'whoosh'], [SHUT, 'whoosh']] }),
  'bottom-sheet': item('Bottom Sheet', 2.8, (k, o) => [screen(), tiny(-11, -18), inside(o, box(0, 0, 38, 52, 6), g({ y: 30 * (1 - k) }, box(0, 13, 36, 28, 6, { fill: 'accent' }), bar(-4, 4, 4, 4, 'onAccent', 2.4), rows(-12, 12, 24, 2, 8, 'onAccent', 3.4)))].join(''), slide),
  radial: item('Radial', 3.5, (k) => [[[-23, -8], [0, -21], [23, -8]].map(([x, y]) => (k > 0.02 ? circle(x * k, mix(12, y, k), 6.6 * clamp(k * 1.5), { fill: 'ink' }) : '')).join(''), circle(0, 12, 12, { fill: 'accent' }), g({ y: 12 }, mini(k, 'onAccent', 0.38, 6.5))].join(''), { e: 'over', len: 0.5, hits: [[OPEN, 'pop-in'], [SHUT, 'slide']] }),
  push: item('Push', 2.8, (k, o) => [inside(o, box(0, 0, 54, 42, 6), [k > 0.01 ? rect(-27, -21, 27, 42, 5, { fill: 'accent' }) + rows(-23, -8, 11, 3, 8) : '', g({ x: 19 * k }, box(0, 0, 54, 42, 6, { fill: 'line' }), tiny(-18, -12), bar(-18, 2, 14, 2, 'ink', 4), bar(-18, 11, 4, 11, 'ink', 4))].join(''))].join(''), slide),
  'real-burger': item('Real Burger', 2.8, (k) => [
    g({ y: -6 * k }, path('M-18-8C-18-28 18-28 18-8Z', { fill: 'accent' }), dots([[-7, -17, 1.4, 'onAccent'], [1, -20, 1.4, 'onAccent'], [8, -15, 1.4, 'onAccent']])),
    g({ y: -2 * k }, path('M-18-3Q-13.5-8-9-3T0-3T9-3T18-3', { stroke: 'line', w: 3.6 })), box(0, 6, 36, 7, 3.5, { fill: 'ink' }), g({ y: 6 * k }, box(0, 16, 36, 8, 4, { fill: 'accent' }))].join(''), { e: 'over', len: 0.6, hits: [[OPEN, 'pop-in'], [SHUT, 'click']] }),
  smile: item('Smile', 3.5, (k) => [[-9, 9].map((x) => box(x, -11, 5, mix(5, 9, k), 2.5, { fill: 'ink' })).join(''), tint(k, (role) => path(`M-16 ${n2(mix(9, 5, k))}C-9 ${n2(mix(9, 21, k))} 9 ${n2(mix(9, 21, k))} 16 ${n2(mix(9, 5, k))}`, { stroke: role, w: W }))].join('')),
  wave: item('Wave', 2.8, (k, o, u) => [-1, 0, 1].map((i) => { const a = 3.6 * (0.6 + 0.4 * wave(u, 4, i * 0.31)); return path(`M${Array.from({ length: 19 }, (_, j) => `${-L + j * 2} ${n2(i * 11 + a * Math.sin(TAU * (j / 14 - u * 3 - i * 0.2)))}`).join('L')}`, { stroke: i ? 'ink' : 'accent', w: W }); }).join(''), quiet),
  bounce: item('Bounce', 2.8, (k, o, u) => { const t = (u * 3) % 1, s = t < 0.65 ? Math.sin(Math.PI * t / 0.65) ** 2 : 0, y = [mix(-14, -8, s), mix(0, 3, s), mix(13, 12, s)]; return y.map((v, i) => bar(-L, v, L, v, i ? 'ink' : 'accent')).join(''); }, quiet),
  blinds: item('Blinds', 3.5, (k) => [0, 1, 2, 3].map((i) => box(0, -16.5 + i * 11, 38, mix(11.2, 3.4, k), 0, { fill: i % 2 ? 'accent' : 'ink' })).join('')),
  drawer: item('Drawer', 2.8, (k) => [box(0, 0, 46, 56, 7, { fill: 'ink' }), [-17, 17].map((y) => box(0, y, 38, 13, 3, { fill: 'paper' }) + bar(-4, y, 4, y, 'ink', 2.6)).join(''), box(0, 0, 38 + 16 * k, 13 + 1.5 * k, 3, { fill: 'accent' }), bar(-4, 0, 4, 0, 'onAccent', 2.6)].join(''), slide),
};
export default { name: 'menus', title: 'Menus', box: [100, 100], items };
