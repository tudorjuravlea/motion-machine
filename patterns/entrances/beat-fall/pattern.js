// entrances/beat-fall: objects fall into the element and land on the beat, each with a hop or two that
// also come down on the beat's halves, until they lie in a heap. One object a beat (or two). Every place
// in the heap is worked out beforehand (discs lie in each other's gaps, tiles on each other), a place is
// only filled when what carries it is there, and the fall is a plain throw: so nothing is simulated and
// any instant is the same in any seek order. The lying heap jumps a little with the kick. Writes the
// element's own content (one drawing); in a deck, or with no music, the heap is simply there.
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const num = (v, d, lo, hi) => clamp(Number.isFinite(Number(v)) ? Number(v) : d, lo, hi);
const ROLES = ['accent', 'ink', 'muted', 'accent', 'line'];

const params = {
  shape: { type: 'enum(disc|tile)', default: 'disc', meaning: 'what falls: discs that settle in each other\'s gaps, or square tiles that stack' },
  across: { type: 'number', default: 5, meaning: 'how many lie side by side in the bottom row (3 to 12): fewer is larger' },
  fill: { type: 'number', default: 0.45, meaning: 'how high the heap may grow, as a share of the element\'s height (0.15 to 0.9)' },
  every: { type: 'enum(beat|half)', default: 'beat', meaning: 'one object a beat, or one every half beat' },
  bounce: { type: 'enum(low|high)', default: 'high', meaning: 'high: the first hop lasts a whole beat and its landing is on the next; low: half a beat' },
  react: { type: 'number', default: 0.1, meaning: 'how far the lying heap jumps on a loud kick, as a share of an object\'s size (0 to 0.4)' },
};

/** The places of the heap in a w x h box, in the order they fill: [{ x, y, turn }], the centre of each object of size `size`. */
export function heap({ w, h, across, fill, shape }, random) {
  const size = w / across, disc = shape !== 'tile', step = disc ? size * Math.sqrt(3) / 2 : size, out = [];
  for (let row = 0; size / 2 + row * step + size / 2 <= h * fill + 1e-6; row++) {
    const n = disc && row % 2 ? across - 1 : across, x0 = disc && row % 2 ? size : size / 2;
    const seats = Array.from({ length: n }, (_, i) => ({ x: x0 + i * size, y: h - size / 2 - row * step, row }));
    for (let i = seats.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [seats[i], seats[j]] = [seats[j], seats[i]]; }
    for (const s of seats) out.push({ ...s, turn: disc ? random() * 360 : Math.round(random() * 3) * 90 });
  }
  return { size, seats: out };
}

/** How far above its place an object is, `t` seconds from its first landing, having fallen `drop` px in `beat` seconds. */
export function liftAt(t, { drop, beat, bounce = 'high' }) {
  if (t <= -beat) return drop;
  if (t < 0) return drop * (1 - ((t + beat) / beat) ** 2);
  const g = (2 * drop) / (beat * beat) * (bounce === 'low' ? 0.9 : 0.45);
  let d = bounce === 'low' ? beat / 2 : beat, u = t;
  for (let k = 0; k < 4; k++, d /= 2) { if (u < d) return (g / 2) * u * (d - u); u -= d; }
  return 0;
}

export default {
  name: 'beat-fall',
  group: 'entrances',
  dur: 'standard',
  ambient: true,
  music: true,
  params,
  at(el, p, ctx) {
    const prm = { ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.default])), ...ctx.params };
    const w = el.offsetWidth || 1000, h = el.offsetHeight || 1000, shape = prm.shape === 'tile' ? 'tile' : 'disc';
    const { size, seats } = heap({ w, h, shape, across: Math.round(num(prm.across, 5, 3, 12)), fill: num(prm.fill, 0.45, 0.15, 0.9) }, ctx.random);
    const m = ctx.deck ? null : ctx.music?.(), start = ctx.span?.[0] ?? 0, every = prm.every === 'half' ? 0.5 : 1;
    // the first landing is on the first beat that leaves room for a whole fall after the scene starts
    const first = m ? Math.ceil(ctx.music(start).beat + 1 - 1e-6) : 0;
    const jump = m ? num(prm.react, 0.1, 0, 0.4) * size * m.bass * (0.4 + 0.6 * m.level) : 0;
    let body = '';
    seats.forEach((s, i) => {
      let y = s.y, turn = s.turn;
      if (m) {
        const n = first + i * every, land = m.time(n), beat = m.time(n + 1) - land, u = ctx.t - land;
        if (u < -beat) return;
        const drop = s.y + size / 2, lift = liftAt(u, { drop, beat, bounce: prm.bounce });
        y -= u > beat * 2 ? jump * (0.5 + s.row * 0.5) : lift;
        turn += u < 0 ? (shape === 'disc' ? 200 : 90) * (u / beat) * (i % 2 ? 1 : -1) : 0;
      }
      const role = `var(--mm-color-${ROLES[i % ROLES.length]})`, r = size * 0.485;
      const mark = `var(--mm-color-canvas)`;
      body += `<g transform="translate(${s.x.toFixed(2)} ${y.toFixed(2)}) rotate(${turn.toFixed(2)})">${shape === 'disc'
        ? `<circle r="${r.toFixed(2)}" style="fill:${role}"/><circle r="${(r * 0.16).toFixed(2)}" cx="${(r * 0.55).toFixed(2)}" style="fill:${mark}"/>`
        : `<rect x="${(-r).toFixed(2)}" y="${(-r).toFixed(2)}" width="${(r * 2).toFixed(2)}" height="${(r * 2).toFixed(2)}" rx="${(r * 0.22).toFixed(2)}" style="fill:${role}"/><rect x="${(-r * 0.5).toFixed(2)}" y="${(-r * 0.1).toFixed(2)}" width="${r.toFixed(2)}" height="${(r * 0.2).toFixed(2)}" rx="${(r * 0.1).toFixed(2)}" style="fill:${mark}"/>`}</g>`;
    });
    el.innerHTML = `<svg class="mm-beat-fall" aria-hidden="true" viewBox="0 0 ${w} ${h}">${body}</svg>`;
  },
};
