// moves/ring: what stands on the layout's ring (its [data-seat] elements) goes round, behind the speaker
// and in front of them again. It writes three numbers and a layer on each seat and the layout's own CSS
// places it: --mm-ring-x and --mm-ring-y, -1 to 1 along the two axes of the flat ellipse (y = 1 nearest
// the viewer), --mm-ring-near, 0 at the back and 1 at the front, and z-index 1 (behind the speaker) or 3
// (in front of them). With the music it can step, one seat on a beat, instead of running. The camera itself is left alone.
const num = (v, d, lo, hi) => Math.min(hi, Math.max(lo, Number.isFinite(Number(v)) ? Number(v) : d));
const r4 = (x) => Math.round(x * 1e4) / 1e4;

const params = {
  turns: { type: 'number', default: 0.12, meaning: 'turns a second when it runs (0.02 to 0.5)' },
  way: { type: 'enum(left|right)', default: 'left', meaning: 'the way the near half travels' },
  on: { type: 'enum(time|beat)', default: 'time', meaning: 'time: it runs evenly; beat: it moves one seat forward on a beat and waits (needs the piece\'s music)' },
  beats: { type: 'number', default: 2, meaning: 'with on = beat: beats from one step to the next (1, 2 or 4)' },
};

/** Where seat i of n stands after `turned` turns: { x, y, near, front }. */
export function seatAt(i, n, turned, way = 'left') {
  const a = 2 * Math.PI * (i / n + (way === 'right' ? -turned : turned)), x = -Math.sin(a), y = Math.cos(a);
  return { x: r4(x), y: r4(y), near: r4((y + 1) / 2), front: y >= 0 };
}

/** Turns made `u` seconds into the scene. */
export function turnedAt(u, n, prm, music, start = 0) {
  if (prm.on === 'beat' && music) {
    const every = num(prm.beats, 2, 1, 8), from = Math.ceil(music(start).beat - 1e-6), k = (music(start + u).beat - from) / every;
    if (k < 0) return 0;
    const q = Math.min(1, (k - Math.floor(k)) * every / 0.6), c = 1.4;   // a step lasts six tenths of a beat and goes a little past
    return (Math.floor(k) + 1 + (c + 1) * (q - 1) ** 3 + c * (q - 1) ** 2) / n;
  }
  return u * num(prm.turns, 0.12, 0.02, 0.5);
}

export default {
  name: 'ring',
  group: 'moves',
  music: 'maybe',
  params,
  at(camera, p, ctx) {
    const prm = { ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.default])), ...ctx.params };
    const seats = [...camera.querySelectorAll('[data-seat]')].filter((s) => !s.querySelector('[data-empty]')), n = seats.length;
    if (!n) return;
    const [a, b] = ctx.span ?? [0, 4], u = ctx.deck ? 0 : Math.max(0, (ctx.t ?? a) - a);
    const turned = turnedAt(u, n, prm, ctx.music, a);
    seats.forEach((el, i) => {
      const s = seatAt(i, n, turned, prm.way);
      el.style.setProperty('--mm-ring-x', String(s.x));
      el.style.setProperty('--mm-ring-y', String(s.y));
      el.style.setProperty('--mm-ring-near', String(s.near));
      el.style.zIndex = s.front ? '3' : '1';
    });
  },
};
