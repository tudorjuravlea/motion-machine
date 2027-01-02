// Four things a phone keyboard does while someone writes: the key that pops up, the word drawn in one slide, the typo that
// mends itself and the word picked from three. What is typed is always the word the brand gave.
import { CHECK, at, box, circle, clamp, drawn, ease, finger, g, hump, letters, mix, n2, path, seg, text } from './core.js';

const wrap = (u) => ((u % 1) + 1) % 1;
const word = (o, i) => String(o.w[i] ?? '');
const fit = (o, str, size, room, opts) => Math.min(size, (size * room) / Math.max(1, o.m(str, size, opts)));
/** The short board of the film; a word that needs other letters gets the whole one. */
function board(str, top) {
  const up = String(str).toUpperCase(), short = ['QWERTY', 'ASDFGH', 'ZXCVB'], rows = [...up].every((c) => c === ' ' || short.join('').includes(c)) ? short : ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
  const pitch = Math.min(32, 198 / rows[0].length), keys = rows.flatMap((row, j) => [...row].map((c, i) => ({ c, x: (i - (row.length - 1) / 2) * pitch, y: top + j * 35 })));
  return { keys, w: pitch - 4, h: 30, of: (c) => keys.find((k) => k.c === c) ?? keys[0] };
}
const key = (b, k, lit = 0, dy = 0) => box(k.x, k.y + dy, b.w, b.h, 5, { fill: 'card', stroke: 'mute', w: 1.1 }) + (lit > 0 ? box(k.x, k.y + dy, b.w, b.h, 5, { fill: 'soft', stroke: 'accent', w: 1.4, op: lit }) : '') + text(k.c, k.x, k.y + dy, Math.min(13, b.w * 0.6), { fill: 'cardInk' });
const typed = (str) => [...String(str).toUpperCase()].filter((c) => c !== ' ').slice(0, 8);

const keyPop = {
  title: 'Key Pop', dur: 3.6, rest: 0.15, words: ['SEA'], hits: [[0.07, 'key-phone'], [0.4, 'key-phone'], [0.74, 'key-phone']],
  draw(u, o) {
    const w = typed(word(o, 0)), n = w.length || 1, i = Math.min(n - 1, Math.floor(u * n)), t = u * n - i, b = board(w.join(''), -15), k = b.of(w[i]);
    const down = hump(t, 0.16, 0.22, 0.72, 0.8), up = at(t, 0.2, 0.34, 'over') * (1 - at(t, 0.74, 0.82)), ww = b.w * 1.55, top = k.y - 58;
    const bubble = g({ ox: k.x, oy: k.y + 12, s: up }, path(`M${n2(k.x - ww / 2 + 6)} ${n2(top)}H${n2(k.x + ww / 2 - 6)}l6 6V${n2(k.y - 20)}L${n2(k.x + b.w / 2)} ${n2(k.y - 8)}V${n2(k.y + 14)}H${n2(k.x - b.w / 2)}V${n2(k.y - 8)}L${n2(k.x - ww / 2)} ${n2(k.y - 20)}V${n2(top + 6)}Z`, { fill: 'accent', stroke: 'accent', w: 2 }), text(w[i], k.x, top + 21, 25, { fill: 'onAccent' }));
    return b.keys.map((q) => key(b, q, q === k ? down : 0, q === k ? 2 * down : 0)).join('') + (up > 0.02 ? bubble : '') + finger(k.x + 6, k.y + 16 + 8 * (1 - at(t, 0, 0.18)), down, { r: 9, op: seg(t, 0, 0.12) * (1 - seg(t, 0.84, 0.96)) });
  },
};

const slideTyping = {
  title: 'Slide Typing', dur: 4, rest: 0.8, words: ['dear'], hits: [[0.09, 'key-phone'], [0.18, 'slide'], [0.57, 'pop-in']],
  draw(u, o) {
    const say = word(o, 0), w = typed(say), b = board(w.join(''), -11), pts = (w.length ? w : ['A']).map((c) => b.of(c)), n = pts.length - 1;
    const where = (t) => { const q = clamp((t - 0.14) / 0.4) * n, i = Math.min(n - 1, Math.floor(q)); if (n < 1) return [pts[0].x, pts[0].y]; const k = ease.io(q - i), a = pts[i], z = pts[i + 1], bow = Math.sin(Math.PI * k) * 0.14; return [mix(a.x, z.x, k) - (z.y - a.y) * bow, mix(a.y, z.y, k) - Math.abs(z.x - a.x) * bow]; };
    const clear = 1 - seg(u, 0.9, 0.98), passed = (i) => (u >= 0.09 + (0.4 * i) / Math.max(1, n) ? 1 - seg(u, 0.72, 0.84) : 0);
    // the tail: where the finger was, thinner the longer ago
    const fade = 1 - seg(u, 0.6, 0.76), now = Math.min(u, 0.56), tail = u > 0.14 && fade > 0 ? Array.from({ length: 40 }, (_, i) => { const a = where(now - i * 0.008), z = where(now - (i + 1) * 0.008); return Math.hypot(a[0] - z[0], a[1] - z[1]) < 0.3 ? '' : path(`M${n2(a[0])} ${n2(a[1])}L${n2(z[0])} ${n2(z[1])}`, { stroke: 'accent', w: 6.5 * (1 - i / 44), op: fade * (1 - i / 60) }); }).join('') : '';
    const show = at(u, 0.56, 0.64, 'over') * clear, [x, y] = where(u);
    return box(0, -57, 150, 28, 8, { fill: 'card', stroke: 'mute', w: 1.3 }) + g({ oy: -57, s: show }, text(say, 0, -57, fit(o, say, 18, 136), { fill: 'accent' })) + b.keys.map((q) => key(b, q, Math.max(0, ...pts.map((p, i) => (p === q ? passed(i) : 0))))).join('') + tail + finger(x, y + 2, 0, { r: 8.5, op: seg(u, 0.03, 0.09) * (1 - seg(u, 0.58, 0.66)) });
  },
};

const autoFix = {
  title: 'Auto Fix', dur: 4, rest: 0.8, words: ['teh', 'the', 'sea'], hits: [[0.05, 'key-phone'], [0.12, 'key-phone'], [0.19, 'key-phone'], [0.44, 'slide'], [0.62, 'check']],
  draw(u, o) {
    const bad = word(o, 0), good = word(o, 1), next = word(o, 2), size = fit(o, `${bad.length > good.length ? bad : good} ${next}`, 30, 140), gap = size * 0.12;
    const spread = (s) => { const l = letters(s, size, o), w = (l.at(-1)?.x0 ?? 0) + (l.at(-1)?.w ?? 0) - (l[0]?.x0 ?? 0) + gap * (l.length - 1); return { w, at: l.map((q, i) => q.x - (l[0]?.x0 ?? 0) + gap * i) }; };
    const a = spread(bad), z = spread(good), total = Math.max(a.w, z.w) + size * 0.4 + o.m(next, size), x0 = -total / 2, k = at(u, 0.42, 0.56, 'io'), clear = 1 - seg(u, 0.91, 0.98);
    const used = new Set(), to = [...bad].map((c) => { const j = [...good].findIndex((d, i) => d === c && !used.has(i)); used.add(j); return j; }), swaps = bad.length === good.length && !to.includes(-1);
    const show = (i) => seg(u, 0.04 + 0.07 * i, 0.06 + 0.07 * i), hot = u > 0.38 && u < 0.6;
    const mine = swaps
      ? [...bad].map((c, i) => { const moved = to[i] !== i, q = moved ? k : 0; return g({ op: show(i) }, text(c, x0 + mix(a.at[i], z.at[to[i]], q), -1 - (moved ? Math.sign(to[i] - i) * 11 * Math.sin(Math.PI * q) : 0), size, { fill: moved && hot ? 'accent' : 'cardInk' })); }).join('')
      : [...bad].map((c, i) => g({ op: show(i) * (1 - k) }, text(c, x0 + a.at[i], -1, size, { fill: 'cardInk' }))).join('') + [...good].map((c, i) => g({ op: k }, text(c, x0 + z.at[i], -1, size, { fill: 'cardInk' }))).join('');
    const y = size * 0.62, wavy = `M${n2(x0)} ${n2(y)}` + Array.from({ length: Math.max(2, Math.round(a.w / 6)) }, (_, i) => `l3 ${i % 2 ? 3 : -3}l3 ${i % 2 ? -3 : 3}`).join('');
    const red = seg(u, 0.26, 0.36), under = at(u, 0.55, 0.64), tick = at(u, 0.6, 0.7, 'over');
    return box(0, 0, 184, 60, 12, { fill: 'card', stroke: 'mute', w: 1.5 }) + g({ op: clear }, mine, g({ op: seg(u, 0.1, 0.14) }, text(next, x0 + total, -1, size, { ax: 1, fill: 'mute' })),
      u < 0.52 && red > 0 ? path(wavy, { stroke: 'accent', w: 1.6, ...drawn(red) }) : '',
      under > 0 ? box(x0 + (z.w * under) / 2, y, z.w * under, 3.4, 1.7, { fill: 'accent', op: 1 - seg(u, 0.82, 0.9) }) : '',
      g({ x: 88, y: -29, s: tick }, circle(0, 0, 12, { fill: 'accent', stroke: 'paper', w: 2 }), path(CHECK, { stroke: 'onAccent', w: 2.4 })));
  },
};

const wordPicks = {
  title: 'Word Picks', dur: 6, rest: 0.92, words: ['The sea is', 'blue', 'deep', 'calm'], hits: [[0.07, 'click'], [0.12, 'slide'], [0.4, 'click'], [0.73, 'click'], [0.79, 'slide']],
  draw(u, o) {
    const lead = word(o, 0), picks = [word(o, 1), word(o, 2), word(o, 3)], i = Math.min(2, Math.floor(u * 3)), t = u * 3 - i, say = picks[i];
    const long = picks.reduce((a, b) => (o.m(b, 10) > o.m(a, 10) ? b : a)), size = fit(o, `${lead} ${long}`, 17, 158), chip = fit(o, long, 15, 44);
    const end = -84 + o.m(lead, size) + size * 0.5, to = end + o.m(say, size) / 2, from = (i - 1) * 61, fly = at(t, 0.24, 0.5, 'io'), done = seg(t, 0.5, 0.52), gone = 1 - seg(t, 0.9, 0.99), taken = hump(t, 0.22, 0.26, 0.62, 0.74);
    const chips = picks.map((p, j) => box((j - 1) * 61, 28, 55, 32, 8, { fill: 'card', stroke: 'mute', w: 1.3 }) + (j === i ? box(from, 28, 55, 32, 8, { fill: 'soft', stroke: 'accent', w: 1.4, op: taken }) : '') + g({ op: j === i ? 1 - taken : 1 }, text(p, (j - 1) * 61, 28, chip, { fill: 'cardInk' }))).join('');
    const x = mix(from, to, fly), y = mix(28, -29, fly) - 14 * Math.sin(Math.PI * fly), caret = done ? end + o.m(say, size) + 6 : end;
    const blink = t < 0.24 || (t > 0.52 && Math.floor(t * 12) % 3 !== 0);
    return box(0, -29, 186, 40, 10, { fill: 'card', stroke: 'mute', w: 1.5 }) + text(lead, -84, -29, size, { ax: 0, fill: 'cardInk' }) + chips + (t >= 0.23 ? g({ op: gone }, text(say, x, y, mix(chip, size, fly), { fill: 'accent' })) : '') + (blink ? box(caret, -29, 1.8, size * 1.35, 0.9, { fill: 'accent' }) : '') + finger(from + 10, 40 + 12 * (1 - at(t, 0, 0.2)), hump(t, 0.18, 0.22, 0.27, 0.32), { r: 9, op: seg(t, 0, 0.1) * (1 - seg(t, 0.34, 0.46)) });
  },
};

const items = { 'key-pop': keyPop, 'slide-typing': slideTyping, 'auto-fix': autoFix, 'word-picks': wordPicks };
// the loop closes because u is read round and round
for (const it of Object.values(items)) { const own = it.draw; it.draw = (u, o) => own(wrap(u), o); }
export default { name: 'keyboards', title: 'Keyboards', box: [200, 170], items };
