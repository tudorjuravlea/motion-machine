// grounds/dither-sky: a slow landscape sky drawn only in crisp ordered dots of two palette roles: a low sun behind bands
// of haze, sliding dunes, or the lit limb of a huge planet. Dots are small in the middle and grow towards the edges.
import { groundCanvas, loopNoise, roleRgb, roomFor } from '../../../runtime/kit/atmosphere.js';
import { random } from '../../../runtime/kit/random.js';

const num = (v, a, b) => Math.min(b, Math.max(a, Number(v)));
const sat = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const TAU = 2 * Math.PI;
const hex = (rgb, a) => '#' + [...rgb, Math.round(255 * a)].map((v) => v.toString(16).padStart(2, '0')).join('');
const noises = new Map();
const noise = (seed) => { if (!noises.has(seed)) noises.set(seed, loopNoise(seed, 0.7)); return noises.get(seed); };
// the 8 by 8 order in which the dots of a patch come on
const ORDER = [0, 1, 2].reduce((m) => [...m.map((r) => [...r.map((v) => 4 * v), ...r.map((v) => 4 * v + 2)]), ...m.map((r) => [...r.map((v) => 4 * v + 3), ...r.map((v) => 4 * v + 1)])], [[0]]).map((r) => r.map((v) => (v + 0.5) / 64));
const chance = (i, j, s) => { let z = Math.imul(i * 374761393 + j * 668265263 + s * 69069, 1274126177); z ^= z >>> 15; z = Math.imul(z, 2246822519); return ((z ^ (z >>> 16)) >>> 0) / 4294967296; };

// each scene answers, for one place, how much light is there (0 to 1) and whether it is the glow's (true) or the role's
const SCENES = {
  sun({ W, H, S, lap, n, cell }) {
    const wide = W >= H, hy = H * (wide ? 0.76 : 0.82), r = S * (wide ? 0.2 : 0.23), cx = W * (wide ? 0.8 : 0.6), cy = hy - r * (0.3 + 0.14 * Math.sin(TAU * lap));
    return (X, Y) => {
      if (Y >= hy) {
        const deep = (Y - hy) / (H - hy), wave = Math.sin(46 * deep ** 0.6 - TAU * 7 * lap + 2.2 * Math.sin(X / S * 9 + deep * 17));
        if (Y - hy < cell) return [0.85, true, true];
        const path = sat(1 - Math.abs(X - cx) / (r * (0.9 + 1.3 * deep)));
        return path > 0 && wave > 0.1 ? [(0.35 + 0.65 * path) * (1 - 0.6 * deep), true] : [wave > 0.55 ? 0.28 * (1 - deep * 0.5) : 0.02, false];
      }
      const d = Math.hypot(X - cx, Y - cy), low = Math.exp(-(((Y - hy) / (H * 0.3)) ** 2));
      const haze = sat((n(X / S * 1.1, Y / S * 13, lap) - 0.48) * 4.5) * low;
      if (d < r) {
        const under = (Y - cy) / r + 0.35, slit = under > 0 && (((Y - cy) / (r * 0.17) - 6 * lap) % 1 + 1) % 1 < under * 0.5;
        return slit ? [0, true] : [1.02 - 0.34 * sat((Y - cy + r) / (2 * r)) - 0.3 * haze, true, true];
      }
      const halo = d - r < r * 0.09 ? 0 : 0.36 * Math.exp(-(d - r) / (0.42 * r));   // a clear ring keeps the disc sharp
      return haze * 0.42 > halo ? [haze * 0.42, false] : [Math.max(halo, 0.17 * (Y / hy) ** 4), halo > 0.1];
    };
  },
  dunes({ W, H, S, lap, rnd, cell, seed }) {
    const ridges = [[0.63, 0.05, 0.75, 1], [0.72, 0.07, 1.15, 1], [0.83, 0.09, 1.6, 1], [0.95, 0.11, 2.1, 2]].map(([base, high, long, turns], k) => ({ base: H * base, high: H * high * (W >= H ? 1 : 0.6), long: S * long, turns: k % 2 ? -turns : turns, off: rnd(), off2: rnd() }));
    const tops = ridges.map((g) => (X) => g.base - g.high * (1.5 * (1 - Math.abs(Math.sin(Math.PI * (X / g.long + g.turns * lap + g.off)))) - 0.6 + 0.35 * Math.sin(TAU * (X / (g.long * 1.7) + g.turns * lap + g.off2))));
    const at = new Map();
    return (X, Y) => {
      if (!at.has(X)) at.set(X, tops.map((f) => [f(X), f(X + cell) - f(X - cell)]));
      const col = at.get(X);
      for (let k = ridges.length - 1; k >= 0; k--) {
        const [top, slope] = col[k];
        if (Y < top) continue;
        const t = (Y - top) / (H * 0.16), lit = sat(0.5 + (slope / cell) * 2.2);
        if (Y - top < cell) return [1, lit > 0.3, true];   // every crest is one whole line
        return [sat(1 - t) ** 1.9 * (0.04 + 0.8 * lit * lit) * (0.55 + 0.15 * k), lit > 0.5];
      }
      const i = Math.round(X / cell), j = Math.round(Y / cell), glow = 0.2 * Math.exp(-(((Y - H * 0.64) / (H * 0.15)) ** 2));
      if (chance(i, j, seed) < 0.004) return [0.6 + 0.4 * Math.sin(TAU * (3 * lap + chance(j, i, seed))), false];
      return [glow, false];
    };
  },
  planet({ W, H, S, lap, n, cell, seed }) {
    const wide = W >= H, R = Math.max(W, H) * 0.8, cx = W * (wide ? 0.76 : 0.72), cy = H * (wide ? 0.62 : 0.74) + R;
    let lx = 0.72 + 0.3 * Math.sin(TAU * lap);
    const ly = -0.5, lz = 0.12, len = Math.hypot(lx, ly, lz);
    return (X, Y) => {
      const dx = (X - cx) / R, dy = (Y - cy) / R, d = Math.hypot(dx, dy), out = (d - 1) * R;
      const sun = (dx / (d || 1)) * lx + (dy / (d || 1)) * ly;
      if (out > 0) {
        const air = Math.exp(-out / (0.05 * S)) * sat(0.25 + 1.1 * sun / len);
        if (air > 0.02) return [air * 0.95, true, air > 0.6];
        const i = Math.round(X / cell), j = Math.round(Y / cell);
        return chance(i, j, seed) < 0.005 ? [0.55 + 0.45 * Math.sin(TAU * (2 * lap + chance(j, i, seed))), false] : [0, false];
      }
      const day = (dx * lx + dy * ly + Math.sqrt(Math.max(0, 1 - d * d)) * lz) / len, lit = sat(day * 2.4);
      if (-out < cell * 1.5) return [0.2 + 0.8 * sat(0.2 + sun * 1.4), true, true];
      const band = n(X / S * 1.3 + 0.5 * n(X / S * 3, -out / S * 4, lap), -out / S * 7.5, lap), fall = 0.45 + 0.55 * Math.exp(out / (0.3 * S));
      const light = sat(lit * (0.1 + 1.7 * sat((band - 0.3) * 1.8)) * fall);
      return [Math.max(0.035, light), light > 0.5];
    };
  },
};

const GROUND = {
  name: 'dither-sky',
  group: 'grounds',
  stillS: 2,
  quiet: ['role', 'glow'],
  params: {
    scene: { type: 'string', default: 'sun', meaning: 'the sky shown: sun, dunes or planet' },
    role: { type: 'string', default: 'muted', meaning: 'the palette role of the shaded dots' },
    glow: { type: 'string', default: 'accent', meaning: 'the palette role of the lit dots' },
    strength: { type: 'number', default: 0.95, meaning: 'how strong it is, as a share of the most that leaves the words readable (0 to 1)' },
    dot: { type: 'number', default: 0.01, meaning: 'between two dots, share of the frame\'s short side (0.005 to 0.03)' },
    cycle: { type: 'number', default: 20, meaning: 'seconds until the picture is the first one again (8 to 60)' },
    seed: { type: 'number', default: 3, meaning: 'another arrangement of haze, ridges and stars (1 to 99)' },
  },
  at(el, p, ctx) {
    const v = (k) => ctx.params?.[k] ?? GROUND.params[k].default;
    const { x, W, H } = groundCanvas(el, ctx.w, ctx.h), S = Math.min(W, H), seed = num(v('seed'), 1, 99);
    const turns = ctx.t / num(v('cycle'), 8, 60), lap = (Math.round((turns - Math.floor(turns)) * 1e5) % 1e5) / 1e5;
    const cell = Math.max(3, Math.round(num(v('dot'), 0.005, 0.03) * S)), light = (SCENES[v('scene')] ?? SCENES.sun)({ W, H, S, lap, n: noise(seed), rnd: random(seed), cell, seed });
    const shade = new Path2D(), lit = new Path2D();
    for (let j = 0; j * cell < H; j++) {
      const Y = j * cell + cell / 2;
      for (let i = 0; i * cell < W; i++) {
        const X = i * cell + cell / 2, [value, glows, body] = light(X, Y);
        if (value <= ORDER[j & 7][i & 7]) continue;
        const edge = sat((Math.hypot((X / W - 0.5) * 2, (Y / H - 0.5) * 2) - 0.35) / 0.75), side = Math.max(2, Math.round(cell * Math.max(body ? 0.76 : 0, 0.34 + 0.52 * edge)));
        (glows ? lit : shade).rect(i * cell + ((cell - side) >> 1), j * cell + ((cell - side) >> 1), side, side);
      }
    }
    const strength = num(v('strength'), 0, 1);
    x.fillStyle = hex(roleRgb(el, v('role')), strength * roomFor(el, v('role'), true)); x.fill(shade);
    x.fillStyle = hex(roleRgb(el, v('glow')), strength * roomFor(el, v('glow'), true)); x.fill(lit);
  },
};
export default GROUND;
