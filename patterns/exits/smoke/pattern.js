// exits/smoke: the words go up in smoke. From left to right each letter softens and loosens into wisps that
// rise from its own ink, curl, widen and thin to nothing, cooling from the letter's colour to a second role.
// The first frame is the plain text; the last is the bare slot.
import { hash, random } from '../../../runtime/kit/random.js';
import { roleRgb } from '../../../runtime/kit/atmosphere.js';
import { clamp01, smooth, lettersOf, stamp, hold } from '../../../runtime/kit/letters.js';

const params = {
  rise: { type: 'number', default: 2.1, meaning: 'how high the smoke climbs, in letter heights (0.5 to 3.5)' },
  curl: { type: 'number', default: 1, meaning: 'how much the wisps curl, 0 (straight up) to 2' },
  wisps: { type: 'number', default: 7, meaning: 'wisps from each letter (3 to 16)' },
  thick: { type: 'number', default: 1, meaning: 'how thick the smoke is (0.4 to 2)' },
  cool: { type: 'enum(muted|accent|ink)', default: 'muted', meaning: 'the colour role the smoke turns as it climbs' },
};
const DEFAULTS = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.default]));
const num = (v, lo, hi) => Math.min(hi, Math.max(lo, Number(v) || 0));

// points inside one letter's ink, in the slot's pixels
function inkOf(doc, L, count, rnd) {
  const W = Math.ceil(L.w) + 4, H = Math.ceil(L.h), c = doc.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.font = `${L.cs.fontStyle} ${L.cs.fontWeight} ${L.em}px ${L.cs.fontFamily}`;
  g.fillText(L.cs.textTransform === 'uppercase' ? L.ch.toUpperCase() : L.ch, 2, L.base - L.y);
  const px = g.getImageData(0, 0, W, H).data, ink = [];
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (px[(y * W + x) * 4 + 3] > 128) ink.push([L.x + x - 2, L.y + y]);
  return ink.length ? Array.from({ length: count }, () => ink[Math.floor(rnd() * ink.length)]) : [];
}
const rgbOf = (doc, css) => {
  const g = Object.assign(doc.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  g.fillStyle = css; g.fillRect(0, 0, 1, 1);
  return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3);
};
// one soft round puff of a colour, stamped many times along a wisp
const puffs = new Map();
function puff(doc, rgb) {
  const key = rgb.join();
  if (!puffs.has(key)) {
    const c = Object.assign(doc.createElement('canvas'), { width: 64, height: 64 }), g = c.getContext('2d'), img = g.createImageData(64, 64);
    for (let i = 0; i < 4096; i++) {
      const d = Math.min(1, Math.hypot((i % 64) - 31.5, Math.floor(i / 64) - 31.5) / 32);
      img.data.set([...rgb, Math.round(255 * (1 - smooth(d)) ** 1.5)], i * 4);
    }
    g.putImageData(img, 0, 0);
    puffs.set(key, c);
  }
  return puffs.get(key);
}

export default {
  name: 'smoke',
  group: 'exits',
  dur: 1.6,
  canvasText: true,
  params,
  at(el, p, ctx) {
    const prm = { ...DEFAULTS, ...ctx.params };
    const q = clamp01(p);
    if (q <= 0) return;
    if (q >= 1) { el.style.visibility = 'hidden'; return; }
    const letters = lettersOf(el);
    if (!letters.length) return;
    const doc = el.ownerDocument;
    hold(el).style.visibility = 'hidden';
    const rise = num(prm.rise, 0.5, 3.5), curl = num(prm.curl, 0, 2), thick = num(prm.thick, 0.4, 2), count = Math.round(num(prm.wisps, 3, 16));
    const em = Math.max(...letters.map((l) => l.em));
    const left = Math.min(...letters.map((l) => l.x)), right = Math.max(...letters.map((l) => l.x + l.w));
    const top = Math.min(...letters.map((l) => l.y)), bottom = Math.max(...letters.map((l) => l.y + l.h));
    const mx = em * 2, my = em * (rise * 1.5 + 0.8);
    const canvas = doc.createElement('canvas');
    canvas.className = 'mm-smoke';
    canvas.setAttribute('data-media', '');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = Math.ceil(right - left + 2 * mx); canvas.height = Math.ceil(bottom - top + my + em);
    Object.assign(canvas.style, { left: `${left - mx}px`, top: `${top - my}px`, filter: `blur(${(em * 0.04).toFixed(2)}px)` });
    const g = canvas.getContext('2d');
    g.translate(mx - left, my - top);
    const cool = roleRgb(el, ['muted', 'accent', 'ink'].includes(prm.cool) ? prm.cool : 'muted');
    const seed = hash(`${el.closest('[data-scene]')?.dataset.scene}/${el.dataset.slot}`);
    letters.forEach((L, i) => {
      const k = clamp01((q - (0.38 * (L.x - left)) / Math.max(1, right - left)) / 0.62);
      const s = stamp(el, L), gone = smooth(k / 0.42);
      if (gone > 0) {
        s.style.opacity = String(1 - gone);
        s.style.filter = `blur(${(gone * 0.09 * L.em).toFixed(2)}px)`;
        s.style.translate = `0 ${(-gone * 0.12 * L.em).toFixed(2)}px`;
        s.style.scale = `1 ${(1 + gone * 0.12).toFixed(4)}`;
      }
      if (k <= 0 || k >= 1) return;
      const rnd = random(seed + i * 977), hot = puff(doc, rgbOf(doc, L.cs.color)), cold = puff(doc, cool);
      inkOf(doc, L, count, rnd).forEach(([x0, y0]) => {
        const born = rnd() * 0.3, phase = rnd() * 6.283, side = rnd() - 0.5, reach = 0.55 + rnd() * 0.75;
        const a = clamp01((k - born) / (1 - born));
        if (a <= 0) return;
        // the wisp is the path its head has taken, from a little behind it up to where it is now
        const tail = Math.max(0, a - 0.7);
        for (let j = 0; j <= 34; j++) {
          const v = tail + ((a - tail) * j) / 34;
          const y = y0 - em * rise * reach * v ** 1.15;
          // one slow current for all wisps, read where this bit of smoke is, so neighbours curl together
          const u = y / em, w = x0 / em;
          const flow = 0.55 * Math.sin(2.6 * u + 0.6 * w + 4 * q) + 0.22 * Math.sin(5.1 * u - 0.9 * w - 6 * q + 0.4 * phase);
          const x = x0 + em * (curl * flow * Math.min(1, v * 1.8) + v * v * (0.8 + side * 0.7));
          const r = em * thick * (0.035 + 0.3 * v ** 1.2);
          const alpha = 0.2 * (1 - a) ** 1.1 * (0.25 + 0.75 * (j / 34)) * smooth(a / 0.12) * (1 - 0.5 * v);
          if (alpha < 0.004) continue;
          const turn = smooth(v / 0.55);
          for (const [sprite, share] of [[hot, 1 - turn], [cold, turn]]) {
            if (share < 0.02) continue;
            g.globalAlpha = alpha * share;
            g.drawImage(sprite, x - r, y - r, 2 * r, 2 * r);
          }
        }
      });
    });
    el.append(canvas);
  },
};
