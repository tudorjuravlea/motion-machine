// Eight skins for one button, each on the ground that makes it read, each with its own answer to the arrow.
import { TAU, at, blur, box, circle, clip, cursor, g, grad, hand, path, poly, press, seg, starPath, text, wave } from './core.js';

const D = 3.2;
const say = (o, i = 0) => String(o.w[i] ?? '');
const wide = (o, base, words, pad = 40) => Math.min(186, Math.max(base, ...words.map((w) => o.m(w, 17) + pad)));
const label = (o, str, w, fill, x = 0, y = 0, s, size = 17) => text(str, x, y, Math.min(size, (size * (w - 18)) / Math.max(1, o.m(str, size, s))), { fill, ...s });
const tile = (fill) => box(0, 0, 214, 108, 14, { fill });
const mouse = (t, k = 0) => { const p = hand(t, [[0, 72, 28], [0.55, 30, 8], [2, 32, 10], [2.6, 66, 28]]); return cursor(p.x, p.y, k, { s: 1.5, op: seg(t, 0.05, 0.25) * (1 - seg(t, 2.35, 2.65)) }); };
const mk = (title, words, hits, fn, rest = 0) => ({ title, dur: D, rest: rest / D, hits: hits.map(([t, c]) => [t / D, c]), words, draw: (u, o) => [fn(u * D, o, u)].flat(3).join('') });
const play = (x, fill) => path(`M${x - 6} -8L${x + 7} 0L${x - 6} 8Z`, { fill });
const on = (t) => at(t, 0.45, 0.75, 'io') * (1 - at(t, 2.05, 2.35, 'io'));
const click = [[0.65, 'click']];

const items = {
  // raised from its own ground by one dark and one light shadow; pressed, the shadows turn inwards
  'soft-ui': mk('Soft UI', ['Play', 'Pause'], [[0.65, 'click'], [2.5, 'click']], (t, o) => {
    const w = wide(o, 112, [say(o), say(o, 1)], 56), h = 48, is = t > 0.7 && t < 2.5, k = Math.max(press(t, 0.6, 0.55), press(t, 2.35, 0.4)), f = o.id('s'), id = o.id('c');
    const inner = (dx, dy, fill, op) => box(dx, dy, w + 5, h + 5, 14, { fill: 'none', stroke: fill, w: 7, op });
    return [tile('card'), blur(f, 4), g({ op: 1 - k, filter: f }, box(5, 6, w, h, 12, { fill: 'dim' }), box(-5, -5, w, h, 12, { fill: 'paper' })), box(0, 0, w, h, 12, { fill: 'card', stroke: 'line', w: 0.6 }),
      k > 0 ? clip(id, box(0, 0, w, h, 12)) + g({ clip: id, op: k }, inner(2, 3, 'dim'), inner(-2, -3, 'paper', 0.8)) : '',
      g({ s: 1 - 0.04 * k }, is ? box(-o.m(say(o, 1), 17) / 2 - 10, 0, 4.5, 15, 1, { fill: 'cardInk' }) + box(-o.m(say(o, 1), 17) / 2 - 2, 0, 4.5, 15, 1, { fill: 'cardInk' }) : play(-o.m(say(o), 17) / 2 - 7, 'cardInk'), label(o, say(o, is ? 1 : 0), w - 36, 'cardInk', 11)), mouse(t, k)];
  }),
  // frosted: a thin pane over two blurred lamps that drift
  glassmorphism: mk('Glassmorphism', ['Get started'], [[0.55, 'slide']], (t, o, u) => {
    const w = wide(o, 136, [say(o)], 54), f = o.id('b'), id = o.id('t'), k = on(t);
    return [tile('ink'), clip(id, box(0, 0, 214, 108, 14)), blur(f, 11), g({ clip: id }, g({ filter: f }, circle(-26 + 7 * wave(u), -12 + 5 * wave(u, 1, 0.25), 38, { fill: 'accent' }), circle(34 - 7 * wave(u), 16 - 5 * wave(u, 1, 0.25), 33, { fill: 'mute' }))),
      g({ s: 1 + 0.04 * k }, box(0, 0, w, 46, 23, { fill: 'paper', op: 0.18 + 0.18 * k }), box(0, 0, w, 46, 23, { fill: 'none', stroke: 'paper', w: 1, op: 0.55 }), label(o, say(o), w - 30, 'paper', -9), path(`M${Math.min(o.m(say(o), 17), w - 48) / 2 - 2} 0h11m-4-4l4 4l-4 4`, { fill: 'none', stroke: 'paper', w: 1.8 })), mouse(t)];
  }),
  // a hard black shadow that the button drops into when pressed
  'neo-brutalism': mk('Neo-brutalism', ['BUY NOW'], click, (t, o) => {
    const w = wide(o, 124, [say(o)], 48), k = press(t, 0.6, 0.45), tw = Math.min(o.m(say(o), 17), w - 40);
    return [tile('soft'), box(5, 6, w, 44, 5), g({ x: 5 * k, y: 6 * k }, box(0, 0, w, 44, 5, { fill: 'accent', stroke: 'ink', w: 3 }), label(o, say(o), w - 24, 'onAccent', -9), path(`M${tw / 2 - 3} 5l10-10m-7 0h7v7`, { fill: 'none', stroke: 'onAccent', w: 2.4 })), mouse(t, k)];
  }),
  // soft and fat: light from above, shade below, and it squashes like dough
  claymorphism: mk('Claymorphism', ['Join club'], [[0.4, 'click'], [0.55, 'pop-in']], (t, o) => {
    const w = wide(o, 116, [say(o)]), s = t - 0.4, j = s > 0 && s < 1.1 ? Math.exp(-s * 4) * Math.sin(s * 12) : 0, shade = o.id('g'), f = o.id('s');
    return [tile('soft'), blur(f, 6), g({ op: 0.6, filter: f }, box(0, 13, w - 16, 36, 18, { fill: 'accent' })), grad(shade, [[0, 'onAccent', 0.5], [0.4, 'onAccent', 0], [0.65, 'ink', 0], [1, 'ink', 0.22]]),
      g({ sx: 1 + 0.16 * j, sy: 1 - 0.26 * j, oy: 14 }, box(0, 0, w, 48, 24, { fill: 'accent' }), box(0, 0, w, 48, 24, { fill: `url(#${shade})` }), label(o, say(o), w, 'onAccent')), mouse(t, press(t, 0.35, 0.3))];
  }),
  // a ring of colour that turns round a dark pill for ever
  'gradient-border': mk('Gradient border', ['Generate'], [], (t, o, u) => {
    const w = wide(o, 132, [say(o)], 60), id = o.id('g'), f = o.id('b'), q = TAU * u * 2, k = on(t), tw = Math.min(o.m(say(o), 17), w - 46);
    const ends = [0.5 - 0.5 * Math.cos(q), 0.5 - 0.5 * Math.sin(q), 0.5 + 0.5 * Math.cos(q), 0.5 + 0.5 * Math.sin(q)].map((v) => v.toFixed(3));
    const ring = (sw, extra) => box(0, 0, w, 46, 23, { fill: 'none', stroke: `url(#${id})`, w: sw, ...extra });
    return [tile('ink'), grad(id, [[0, 'accent'], [0.35, 'accent', 0.5], [0.65, 'paper'], [1, 'mute']], ends), blur(f, 5), g({ op: 0.55 + 0.45 * k, filter: f }, ring(4 + 5 * k)), box(0, 0, w, 46, 23, { fill: 'ink' }), ring(2), g({ x: -tw / 2 - 5, r: 90 * at(t, 0.5, 1.2, 'io') }, path(starPath(8, 0.3, 4), { fill: 'paper' })), label(o, say(o), w - 40, 'paper', 11), mouse(t)];
  }, 1.4),
  // a thick key: the face travels down onto its darker side
  'tactile-3d': mk('Tactile 3D', ['Start'], click, (t, o) => {
    const w = wide(o, 112, [say(o)], 60), k = press(t, 0.6, 0.5), tw = Math.min(o.m(say(o), 17), w - 46);
    return [tile('hush'), box(0, 7, w, 46, 11, { fill: 'accent' }), box(0, 7, w, 46, 11, { fill: 'ink', op: 0.35 }), g({ y: -3 + 10 * k }, box(0, 0, w, 46, 11, { fill: 'accent' }), play(-tw / 2 - 5, 'onAccent'), label(o, say(o), w - 40, 'onAccent', 11)), mouse(t, k)];
  }),
  // only an outline until the arrow arrives
  'ghost-fill': mk('Ghost fill', ['Learn more'], [[0.5, 'slide'], [2.1, 'slide']], (t, o) => {
    const w = wide(o, 132, [say(o)], 52), k = on(t), tw = Math.min(o.m(say(o), 17), w - 44), x = tw / 2 - 2 + 4 * k;
    const words = (fill) => label(o, say(o), w - 30, fill, -9) + path(`M${x} 0h11m-4-4l4 4l-4 4`, { fill: 'none', stroke: fill, w: 1.8 });
    return [tile('card'), box(0, 0, w, 44, 22, { fill: 'none', stroke: 'cardInk', w: 2 }), words('cardInk'), g({ op: k }, box(0, 0, w, 44, 22, { fill: 'cardInk' }), words('card')), mouse(t)];
  }, 1.4),
  // stepped corners, a square shadow and a slow blink, as on an old game
  'retro-pixel': mk('Retro pixel', ['PRESS START'], [[0.75, 'click']], (t, o, u) => {
    const size = 15, mono = { face: 'mono', weight: 800, track: 0.06 }, w = Math.min(186, Math.max(134, o.m(say(o), size, mono) + say(o).length + 30)), a = w / 2, k = press(t, 0.7, 0.4), blink = (u * 4) % 1 < 0.5 && !(t > 0.6 && t < 1.2);
    const shape = (dx, dy, s) => poly([[-a + 4, -21], [a - 4, -21], [a - 4, -17], [a, -17], [a, 17], [a - 4, 17], [a - 4, 21], [-a + 4, 21], [-a + 4, 17], [-a, 17], [-a, -17], [-a + 4, -17]].map(([x, y]) => [x + dx, y + dy]), s);
    return [tile('ink'), shape(6, 7, { fill: 'mute' }), g({ x: 6 * k, y: 7 * k }, shape(0, 0, { fill: 'accent' }), blink ? shape(0, 0, { fill: 'paper', op: 0.28 }) : '', poly([[-a + 4, 15], [a - 4, 15], [a - 4, 19], [-a + 4, 19]], { fill: 'ink', op: 0.18 }), label(o, say(o), w, 'onAccent', 0, 0, mono, size)), mouse(t, k)];
  }),
};

export default { name: 'button-styles', title: 'Button styles', box: [220, 112], items };
