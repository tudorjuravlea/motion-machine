// grounds/glyph-cloud: soft clouds made of small characters in the brand's own face drift behind the scene; light
// characters at their rims, heavy ones at their cores, which take the accent. `shock` sends a ring out that lights them.
import { groundCanvas, loopNoise, roleRgb, roomFor } from '../../../runtime/kit/atmosphere.js';

const num = (v, a, b) => Math.min(b, Math.max(a, Number(v)));
const sat = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const TAU = 2 * Math.PI, LEVELS = 8;
const hex = (rgb, a) => '#' + [...rgb, Math.round(255 * a)].map((v) => v.toString(16).padStart(2, '0')).join('');
const noises = new Map();
const noise = (seed) => { if (!noises.has(seed)) noises.set(seed, loopNoise(seed, 0.8)); return noises.get(seed); };
const chance = (i, j, s) => { let z = Math.imul(i * 374761393 + j * 668265263 + s * 69069, 1274126177); z ^= z >>> 15; z = Math.imul(z, 2246822519); return ((z ^ (z >>> 16)) >>> 0) / 4294967296; };
const GROUND = {
  name: 'glyph-cloud',
  group: 'grounds',
  stillS: 3,
  quiet: ['role', 'glow'],
  canvasText: true,
  params: {
    chars: { type: 'string', default: '.:-=+*01#', meaning: 'the characters the clouds are made of, written light to heavy' },
    role: { type: 'string', default: 'muted', meaning: 'the palette role of the characters' },
    glow: { type: 'string', default: 'accent', meaning: 'the palette role of the dense cores and of the ring' },
    strength: { type: 'number', default: 0.9, meaning: 'how strong it is, as a share of the most that leaves the words readable (0 to 1)' },
    size: { type: 'number', default: 0.022, meaning: 'a character\'s height, share of the frame\'s short side (0.012 to 0.06)' },
    shock: { type: 'number', default: -1, meaning: 'seconds into the scene when a ring runs out from the centre, -1 for none (-1 to 60)' },
    cycle: { type: 'number', default: 18, meaning: 'seconds until the picture is the first one again (8 to 60)' },
    seed: { type: 'number', default: 12, meaning: 'another sky of clouds (1 to 99)' },
  },
  at(el, p, ctx) {
    const v = (k) => ctx.params?.[k] ?? GROUND.params[k].default;
    const { c, x, W, H } = groundCanvas(el, ctx.w, ctx.h), S = Math.min(W, H), seed = num(v('seed'), 1, 99), n = noise(seed);
    const turns = ctx.t / num(v('cycle'), 8, 60), lap = (Math.round((turns - Math.floor(turns)) * 1e5) % 1e5) / 1e5;
    const size = Math.max(8, Math.round(num(v('size'), 0.012, 0.06) * S)), cw = Math.round(size * 0.86), ch = Math.round(size * 1.12);
    const chars = [...String(v('chars')).replace(/\s/g, '')], shock = num(v('shock'), -1, 60), half = Math.hypot(W, H) / 2;
    const since = shock < 0 || ctx.deck ? -1 : ctx.u - shock, ring = (late, width) => (since > late ? { at: (since - late) * half * 0.75, width: width * S } : null);
    const rings = [[ring(0, 0.05), 1], [ring(0.42, 0.035), 0.5]].filter(([r]) => r && r.at < half + 4 * r.width);
    const css = getComputedStyle(el), face = css.getPropertyValue('--mm-font-mono').trim() || css.getPropertyValue('--mm-font-text').trim();
    const strength = num(v('strength'), 0, 1), low = roleRgb(el, v('role')), hi = roleRgb(el, v('glow')), base = strength * roomFor(el, v('role'), true), top = strength * roomFor(el, v('glow'), true);
    // the drifting places: both coordinates go round once a lap
    const dx = 0.55 * Math.cos(TAU * lap), dy = 0.3 * Math.sin(TAU * lap);
    const marks = new Map(), cols = Math.ceil(W / cw), rows = Math.ceil(H / ch);
    for (let j = 0; j < rows && chars.length; j++) {
      const Y = (j + 0.5) * ch;
      for (let i = 0; i < cols; i++) {
        const X = (i + 0.5) * cw, u = X / S, w = Y / S;
        const big = n(u * 1.7 + dx, w * 2.6 + dy, lap), fine = n(u * 5 - dx * 2 + 20, w * 6.5 + 9, lap);
        const density = sat((big * 0.74 + fine * 0.26 - 0.515) * 5);
        let hit = 0;
        for (const [r, share] of rings) hit = Math.max(hit, share * Math.exp(-(((Math.hypot(X - W / 2, Y - H / 2) - r.at) / r.width) ** 2)));
        if (density < 0.04 && hit < 0.12) continue;
        // a few characters change now and then, each on its own beat
        const own = chance(i, j, seed), turn = own < 0.25 ? Math.floor(lap * 12 + own * 40) % 12 : 0;
        const k = Math.min(chars.length - 1, Math.max(0, Math.floor((Math.max(density, hit * 0.8) * 0.9 + (chance(i + 7 * turn, j, seed + 1) - 0.5) * 0.3) * chars.length)));
        const heat = sat(Math.max((density - 0.45) * 2, hit * 1.5)), level = Math.round(heat * LEVELS);
        // quiet behind the words, except where the ring is passing
        const calm = 0.3 + 0.7 * sat((Math.hypot((X / W - 0.5) / 0.72, (Y / H - 0.5) / 0.68)));
        const q = Math.round(sat(Math.max((0.25 + 0.75 * density) * calm, hit)) * LEVELS);
        if (!q) continue;
        const key = q * 16 + level;
        if (!marks.has(key)) marks.set(key, []);
        marks.get(key).push([chars[k], X, Y]);
      }
    }
    x.font = `${size}px ${face}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (const [key, list] of marks) {
      const heat = (key % 16) / LEVELS, q = Math.floor(key / 16) / LEVELS;
      x.fillStyle = hex(low.map((v0, i) => Math.round(v0 + (hi[i] - v0) * heat)), q * (base + (top - base) * heat));
      for (const [t, X, Y] of list) x.fillText(t, X, Y);
    }
  },
};
export default GROUND;
