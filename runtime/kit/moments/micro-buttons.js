// Six buttons that say what happened: the spinner, the burst, the sky in the switch, the thing that flies to the basket,
// the note over the copied link and the progress inside the button. A fingertip presses each one.
import { CHECK, HEART, arc, at, box, burst, circle, clip, ease, finger, g, hump, mix, path, press, rect, seg, springy, starPath, text } from './core.js';

const say = (o, i) => String(o.w[i] ?? '');
const words = (o, str, x, y, size, max, s) => text(str, x, y, Math.min(size, (size * max) / Math.max(1, o.m(str, size))), s);
const wide = (o, base, list, pad = 30) => Math.min(180, Math.max(base, ...list.map((w) => o.m(w, 11) + pad)));
const pill = (w, fill, h = 30, y = 0, x = 0) => box(x, y, w, h, h / 2, { fill });
const tap = (t, c, x, y) => finger(x, y, press(t, c, 0.35), { r: 9, op: hump(t, c - 0.35, c - 0.1, c + 0.25, c + 0.45) });
const dip = (t, c) => 1 - 0.08 * press(t, c, 0.35);
const mk = (title, dur, rest, hits, list, fn) => ({ title, dur, rest: rest / dur, hits: hits.map(([t, c]) => [t / dur, c]), words: list, draw: (u, o) => [fn(u * dur, o)].flat(3).join('') });

const items = {
  submit: mk('Submit', 3.4, 2.2, [[0.6, 'click'], [0.9, 'slide'], [1.75, 'check']], ['Send message'], (t, o) => {
    const w = wide(o, 114, [say(o, 0)]), s = at(t, 0.8, 1.05, 'io') * (1 - at(t, 2.5, 2.8, 'io')), done = t > 1.7 && t < 2.55;
    return [g({ s: dip(t, 0.6) }, pill(mix(w, 30, s), 'accent'), done ? circle(0, 0, 16 * ease.over(seg(t, 1.7, 1.95)), { fill: 'ink' }) + path(CHECK, { stroke: 'paper', w: 2.2, extra: 'transform="scale(1.4)"', op: seg(t, 1.8, 1.9) }) : '',
      t > 0.95 && t < 1.7 ? g({ r: (t - 0.95) * 520 }, arc(0, 0, 8, 0, 0.72, { stroke: 'onAccent', w: 2.4 })) : '', words(o, say(o, 0), 0, 0, 11, w - 20, { fill: 'onAccent', face: 'text', op: t < 1.5 ? 1 - seg(t, 0.75, 0.9) : seg(t, 2.75, 3) })), tap(t, 0.6, 0, 2)];
  }),
  like: mk('Like', 3, 1.6, [[0.6, 'click'], [0.75, 'pop-in']], ['1,204 likes', '1,205 likes'], (t, o) => {
    const on = t > 0.75 && t < 2.35, k = seg(t, 0.75, 1.4), s = (on ? 1 + 0.35 * Math.sin(Math.PI * seg(t, 0.75, 1.1)) : dip(t, 0.6) ** 2) * 1.15;
    return [g({ y: -12 }, circle(0, 0, 25, { fill: 'none', stroke: 'line', w: 1.2 }), g({ y: 0.5, s }, path(HEART, on ? { fill: 'accent' } : { fill: 'none', stroke: 'ink', w: 1.8 })),
      k > 0 && k < 1 ? circle(0, 0, 16 + 24 * ease.out(k), { fill: 'none', stroke: 'accent', w: 2 * (1 - k), op: 1 - k }) : '', burst(12, 0, 0, 44, k, 'like', (x, y, q, i) => circle(x, y, (i % 2 ? 2 : 1.3) * (1 - k), { fill: 'accent' }))),
      words(o, say(o, on ? 1 : 0), 0, 34 + 2 * press(t, 0.75, 0.3), 12.5, 176, { fill: on ? 'accent' : 'ink' }), tap(t, 0.6, 0, -10)];
  }),
  toggle: mk('Toggle', 3.2, 1.6, [[0.6, 'click'], [0.75, 'slide'], [2.35, 'slide']], ['Light mode', 'Dark mode'], (t, o) => {
    const k = at(t, 0.65, 0.95, 'io') * (1 - at(t, 2.3, 2.65, 'io')), x = mix(-22, 22, k), id = o.id('t');
    const sun = g({ x, y: -8, r: 90 * k, s: 1 - k }, circle(0, 0, 5, { fill: 'accent' }), Array.from({ length: 8 }, (_, i) => path('M0-8V-11', { stroke: 'accent', w: 1.8, extra: `transform="rotate(${i * 45})"` })));
    return [box(0, -8, 86, 40, 20, { fill: 'hush' }), box(0, -8, 86, 40, 20, { fill: 'ink', op: k }), clip(id, box(0, -8, 86, 40, 20)),
      g({ clip: id, op: k }, [[-32, -18, 2.2], [-17, -2, 1.4], [-24, 5, 1], [-7, -20, 1.2], [-36, -2, 1]].map(([sx, sy, r], i) => g({ x: sx, y: sy, s: 0.8 + 0.3 * Math.sin(t * 5 + i * 2) }, path(starPath(r * 1.8, 0.35, 4), { fill: 'paper' })))),
      circle(x, -8, 17, { fill: 'paper', stroke: 'line', w: 1 }), sun, g({ x, y: -8, s: k * 0.9, r: 60 * k - 60 }, path('M3-7.5A7.8 7.8 0 1 0 7.5 3A6.2 6.2 0 0 1 3-7.5Z', { fill: 'mute' })),
      words(o, say(o, k > 0.5 ? 1 : 0), 0, 27, 11, 176, { fill: k > 0.5 ? 'ink' : 'mute', face: 'text' }), tap(t, 0.6, -2, -6)];
  }),
  'add-to-cart': mk('Add to cart', 3.4, 2.2, [[0.6, 'click'], [0.9, 'slide'], [1.5, 'pop-in'], [1.7, 'check']], ['Add to cart', 'Added'], (t, o) => {
    const w = wide(o, 104, [say(o, 0), say(o, 1)]), k = seg(t, 0.9, 1.5), on = t > 1.55 && t < 2.8, e = ease.io(k), badge = springy(t - 1.5, 0.45, 0.35) * (1 - at(t, 2.8, 3.05, 'io'));
    const cart = path('M-10-8H-6.5L-3.5 4H6.5L9.5-4.5H-5.5', { stroke: 'ink', w: 1.8 }) + circle(-2.5, 8.5, 2) + circle(5.5, 8.5, 2);
    return [box(0, -14, 36, 26, 5, { fill: 'accent' }), box(-6, -20, 18, 8, 4, { fill: 'onAccent', op: 0.25 }), g({ x: 62, y: -47, s: 1 + 0.18 * press(t, 1.5, 0.3) }, cart),
      k > 0 && k < 1 ? g({ x: mix(0, 62, e), y: mix(-14, -47, e) - Math.sin(Math.PI * e) * 14, r: 220 * e, s: 1 - 0.75 * e }, box(0, 0, 32, 24, 7, { fill: 'accent' })) : '',
      badge > 0 ? g({ x: 74, y: -56, s: badge }, circle(0, 0, 6.5, { fill: 'accent' }), text('1', 0, 0, 8, { fill: 'onAccent' })) : '',
      g({ s: dip(t, 0.6), y: 28 }, pill(w, on ? 'accent' : 'ink'), on ? g({ x: -o.m(say(o, 1), 11) / 2 - 8 }, path(CHECK, { stroke: 'onAccent', w: 1.8 })) : '', words(o, say(o, on ? 1 : 0), on ? 6 : 0, 0, 11, w - 30, { fill: on ? 'onAccent' : 'paper' })), tap(t, 0.6, 0, 22)];
  }),
  'copy-link': mk('Copy link', 3.2, 1.6, [[0.6, 'click'], [0.75, 'check'], [0.9, 'pop-in']], ['Copy', 'Copied', 'Link copied!', 'example.com/p/x7Q…'], (t, o) => {
    const on = t > 0.75 && t < 2.5, tip = springy(t - 0.85, 0.35, 0.35) * (1 - at(t, 2.4, 2.65, 'io')), tw = Math.min(110, o.m(say(o, 2), 10) + 22), bw = Math.min(76, Math.max(54, o.m(say(o, 1), 10) + 26));
    const bx = 82 - bw / 2;
    return [box(0, 4, 172, 32, 9, { fill: 'hush' }), words(o, say(o, 3), -76, 4, 9.5, 148 - bw, { ax: 0, fill: 'mute', face: 'text' }),
      g({ x: bx, y: 4, s: dip(t, 0.6) }, box(0, 0, bw, 24, 7, { fill: on ? 'ink' : 'accent' }), on ? g({ x: -o.m(say(o, 1), 10) / 2 - 5, s: 0.8 }, path(CHECK, { stroke: 'paper', w: 2.4 })) : '', words(o, say(o, on ? 1 : 0), on ? 5 : 0, 0, 10, bw - 18, { fill: on ? 'paper' : 'onAccent' })),
      tip > 0 ? g({ x: 86 - tw / 2, y: -28 + 6 * (1 - Math.min(1, tip)), s: tip }, box(0, 0, tw, 22, 6, { fill: 'ink' }), words(o, say(o, 2), 0, 0, 10, tw - 14, { fill: 'paper' })) : '', tap(t, 0.6, bx, 6)];
  }),
  download: mk('Download', 3.8, 2.5, [[0.6, 'click'], [0.9, 'slide'], [2.1, 'check']], ['Download', 'Done', 'kit.zip · 24 MB', 'Saved to Files'], (t, o) => {
    const w = wide(o, 114, [say(o, 0), say(o, 1)], 40), k = at(t, 0.85, 2, 'io'), busy = t > 0.8 && t < 2.05, done = t >= 2.05 && t < 3.15, id = o.id('d'), tw = o.m(say(o, 0), 11);
    const row = (fill, str, x) => g({ x, y: -8 }, path('M0-5V2M-3-1L0 2L3-1M-4.5 5H4.5', { stroke: fill, w: 1.6 })) + words(o, str, x + 10, -8, 11, w - 36, { ax: 0, fill });
    const caption = busy ? `${(24 * k).toFixed(1)} / 24 MB` : done ? say(o, 3) : say(o, 2);
    return [g({ s: dip(t, 0.6) }, done ? pill(w, 'accent', 30, -8) + words(o, say(o, 1), -7, -8, 11.5, w - 40, { fill: 'onAccent' }) + g({ x: o.m(say(o, 1), 11.5) / 2 + 3, y: -8, s: 0.9 * ease.over(seg(t, 2.05, 2.3)) }, path(CHECK, { stroke: 'onAccent', w: 2.2 }))
      : box(0, -8, w - 1.6, 28.4, 14.2, { fill: 'none', stroke: busy ? 'accent' : 'ink', w: 1.6 }) + row('ink', busy ? `${Math.round(100 * k)}%` : say(o, 0), -tw / 2 - 6)
        + (busy ? clip(id, rect(-w / 2, -23, w * k, 30, 0)) + clip(`${id}p`, pill(w, 'ink', 30, -8)) + g({ clip: `${id}p` }, g({ clip: id }, rect(-w / 2, -23, w, 30, 0, { fill: 'accent' }), row('onAccent', `${Math.round(100 * k)}%`, -tw / 2 - 6))) : '')),
      words(o, caption, 0, 22, 8.5, 176, { fill: 'mute', face: 'text' }), tap(t, 0.6, 0, -6)];
  }),
};

export default { name: 'micro-buttons', title: 'Micro-interactions', box: [190, 140], items };
