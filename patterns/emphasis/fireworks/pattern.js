// emphasis/fireworks: rockets climb from the foot of the frame and open round the words, never over them: a round
// burst, a tilted ring, a willow that falls in long threads. All in the brand's roles, gone when the window ends.
import { random } from '../../../runtime/kit/random.js';

const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const num = (v, a, b, d) => (Number.isFinite(Number(v)) ? clamp(Number(v), a, b) : d);
const KINDS = ['round', 'ring', 'willow'];
// how each burst flies: drag per second, pull downward in radii, seconds alive, samples in a trail and the time between them
const FLY = { round: { k: 3.2, g: 0.7, life: 1.5, tail: 7, dt: 0.032 }, ring: { k: 3.6, g: 0.55, life: 1.4, tail: 6, dt: 0.03 }, willow: { k: 2.2, g: 1.5, life: 2.1, tail: 14, dt: 0.05 } };
const RISE = 0.75;

// the laid-out lines of the scene's words, in the scene's own pixels
function words(scene) {
  const s = scene.getBoundingClientRect(), k = s.width / (scene.offsetWidth || 1) || 1, out = [];
  const walk = scene.ownerDocument.createTreeWalker(scene, 4);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (!n.data.trim() || n.parentElement.closest('svg, [aria-hidden="true"]')) continue;
    const r = scene.ownerDocument.createRange(); r.selectNodeContents(n);
    for (const q of r.getClientRects()) if (q.width > 0) out.push({ x0: (q.left - s.left) / k, y0: (q.top - s.top) / k, x1: (q.right - s.left) / k, y1: (q.bottom - s.top) / k });
  }
  return out;
}
const away = (x, y, boxes) => boxes.reduce((m, b) => Math.min(m, Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.y0 - y, 0, y - b.y1))), 1e9);

// where the bursts open: the clearest places, far from the words, from the edges and from one another
function sites(n, W, H, R, boxes, rnd) {
  const all = [];
  for (let j = 0; j < 9; j++) for (let i = 0; i < 11; i++) {
    const x = R * 0.95 + ((W - R * 1.9) * (i + rnd() * 0.5)) / 10.5, y = R * 0.85 + ((H * 0.8 - R * 0.85) * (j + rnd() * 0.5)) / 8.5;
    all.push({ x, y, room: away(x, y, boxes) });
  }
  const got = [];
  for (let s = 0; s < n; s++) {
    let best = null, top = -1e9;
    for (const c of all) {
      const apart = got.reduce((m, g) => Math.min(m, Math.hypot(g.x - c.x, g.y - c.y)), R * 3);
      const score = Math.min(c.room, R) * 1.5 + apart + rnd() * R * 0.35 - (c.y / H) * R * 0.5;
      if (score > top && c.room > R * 0.4) { top = score; best = c; }
    }
    if (best) got.push({ ...best, r: Math.min(R, Math.max(R * 0.55, best.room * 1.15)) });
  }
  return got;
}

export default {
  name: 'fireworks',
  group: 'emphasis',
  dur: 3.6,
  params: {
    kind: { type: 'enum(mix|round|ring|willow)', default: 'mix', meaning: 'one kind of burst, or the three in turn' },
    count: { type: 'number', default: 5, meaning: 'how many rockets (1 to 9)' },
    size: { type: 'number', default: 1, meaning: 'how wide the bursts open (0.5 to 1.8)' },
    stars: { type: 'number', default: 1, meaning: 'how many sparks in each burst (0.4 to 1.8)' },
    roles: { type: 'string', default: 'accent|ink', meaning: 'palette roles the bursts take in turn, separated by \\|' },
    seed: { type: 'number', default: 2, meaning: 'another show of the same kind (1 to 99)' },
  },
  at(el, p, ctx) {
    if (!(p > 0 && p < 1) || !(ctx.u >= 0)) return;
    const scene = el.closest('[data-scene]');
    if (!scene) return;
    const prm = ctx.params ?? {}, W = scene.offsetWidth, H = scene.offsetHeight, S = Math.min(W, H), t = ctx.u, D = ctx.d;
    const rnd = random(`fireworks ${Math.round(num(prm.seed, 1, 99, 2))}`), boxes = words(scene);
    const R = S * 0.27 * num(prm.size, 0.5, 1.8, 1), places = sites(Math.round(num(prm.count, 1, 9, 5)), W, H, R, boxes, rnd);
    const cs = el.ownerDocument.defaultView.getComputedStyle(el), roles = String(prm.roles || 'accent|ink').split('|').map((r) => cs.getPropertyValue(`--mm-color-${r.trim()}`).trim()).filter(Boolean);
    const inks = roles.length ? roles : [cs.color];
    const canvas = el.ownerDocument.createElement('canvas');
    canvas.className = 'mm-fireworks'; canvas.width = W; canvas.height = H;
    canvas.setAttribute('data-mm-overlay', ''); canvas.setAttribute('aria-hidden', 'true');
    const c = canvas.getContext('2d'), band = S * 0.035, clear = (x, y) => clamp((away(x, y, boxes) - band * 0.4) / band);
    c.lineCap = 'round';
    const stroke = (ax, ay, bx, by, w, alpha) => {
      const a = alpha * Math.min(clear(ax, ay), clear(bx, by));
      if (a < 0.01 || w <= 0) return;
      c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by);
      c.globalAlpha = a * 0.2; c.lineWidth = w * 3.2; c.stroke();   // the halo round the spark
      c.globalAlpha = a; c.lineWidth = w; c.stroke();
    };
    const pick = prm.kind && prm.kind !== 'mix' && FLY[prm.kind] ? prm.kind : null;
    const last = Math.max(0, D - RISE - FLY.willow.life - 0.05);
    places.forEach((s, i) => {
      const kind = pick ?? KINDS[i % 3], fly = FLY[kind], start = places.length > 1 ? (last * i) / (places.length - 1) : 0;
      const color = inks[i % inks.length], second = inks[(i + 1) % inks.length];
      const star = random(`star ${i} ${Math.round(num(prm.seed, 1, 99, 2))}`);
      const life = Math.min(fly.life, D - start - RISE), q = t - start;
      c.strokeStyle = color; c.fillStyle = color;
      if (q < 0) return;
      if (q < RISE) {   // the climb: quick off the ground, slowing to the top, with a short hot tail
        const at = (u) => { const k = 1 - (1 - clamp(u / RISE)) ** 2.2; return [s.x + (s.x - W / 2) * -0.16 * (1 - k) + Math.sin(k * 9 + i) * S * 0.004 * (1 - k), H + (s.y - H) * k]; };
        for (let j = 0; j < 9; j++) { const [ax, ay] = at(q - j * 0.022), [bx, by] = at(q - (j + 1) * 0.022); stroke(ax, ay, bx, by, S * 0.008 * (1 - j / 10), 1 - j / 9); }
        return;
      }
      const b = q - RISE;
      if (b >= life) return;
      if (b < 0.16) for (let j = 0; j < 10; j++) { const a = (j / 10) * TAU, r0 = s.r * 0.08 + s.r * b * 1.6, r1 = r0 + s.r * 0.16 * (1 - b / 0.16); stroke(s.x + Math.cos(a) * r0, s.y + Math.sin(a) * r0, s.x + Math.cos(a) * r1, s.y + Math.sin(a) * r1, S * 0.005, 1 - b / 0.16); }
      const many = Math.round((kind === 'round' ? 96 : kind === 'ring' ? 64 : 52) * num(prm.stars, 0.4, 1.8, 1)), tilt = star() * Math.PI, fade = clamp((life - b) / (life * 0.45));
      for (let n = 0; n < many; n++) {
        let vx, vy, outer = true;
        if (kind === 'ring') {
          // two rings, one inside the other
          outer = n % 3 !== 0;
          const a = (n / many) * TAU, x = Math.cos(a) * (outer ? 1 : 0.55), y = Math.sin(a) * 0.46 * (outer ? 1 : 0.55);
          vx = x * Math.cos(tilt) - y * Math.sin(tilt); vy = x * Math.sin(tilt) + y * Math.cos(tilt);
        } else {   // a direction in space, seen from the front
          const z = star() * 2 - 1, a = star() * TAU, flat = Math.sqrt(1 - z * z);
          outer = n % 3 !== 0;
          const reach = outer ? 0.9 + 0.16 * star() : 0.45 + 0.1 * star();
          vx = Math.cos(a) * flat * reach; vy = Math.sin(a) * flat * reach;
          if (kind === 'willow') { vx *= 0.9; vy = vy * 0.7 - 0.35; }
        }
        const v = s.r * fly.k * (kind === 'willow' ? 0.9 : 1), g = s.r * fly.g;
        const at = (u) => { const e = (1 - Math.exp(-fly.k * u)) / fly.k; return [s.x + vx * v * e, s.y + vy * v * e + g * (u - e)]; };
        const twinkle = b > life * 0.6 ? 0.55 + 0.45 * Math.sin(b * 38 + n * 2.4) : 1, alpha = fade * twinkle;
        c.strokeStyle = c.fillStyle = outer ? color : second;
        let [ax, ay] = at(b);
        const head = S * (kind === 'willow' ? 0.0065 : 0.0095) * (0.35 + 0.65 * fade);
        if (alpha * clear(ax, ay) > 0.01) { c.globalAlpha = alpha * clear(ax, ay); c.beginPath(); c.arc(ax, ay, head * 0.75, 0, TAU); c.fill(); }
        for (let j = 1; j <= fly.tail && b - (j - 1) * fly.dt > 0; j++) {
          const [bx, by] = at(Math.max(0, b - j * fly.dt));
          stroke(ax, ay, bx, by, head * (1 - j / (fly.tail + 2)), alpha * (1 - j / (fly.tail + 1)));
          [ax, ay] = [bx, by];
        }
      }
    });
    let top = el;
    while (top.parentElement && top.parentElement !== scene) top = top.parentElement;
    scene.insertBefore(canvas, top);
  },
};
