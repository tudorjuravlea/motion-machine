// entrances/specks: a shimmering cloud of fine specks hides a phrase. It clears outward from one word, named
// in `from`: the specks at the clearing's edge flare and are swept outward, and where they have gone the
// phrase stands. At rest the slot is its plain text.
import { hash, random } from '../../../runtime/kit/random.js';
import { roleRgb } from '../../../runtime/kit/atmosphere.js';
import { clamp01, smooth, linear, lettersOf, hold } from '../../../runtime/kit/letters.js';

const params = {
  from: { type: 'string', default: '', meaning: 'the word where the cloud starts to clear; empty takes the first' },
  seconds: { type: 'number', default: 2.8, meaning: 'length of the shimmer and the clearing in seconds (1 to 8)' },
  density: { type: 'number', default: 1, meaning: 'how many specks, 0.3 to 2' },
  size: { type: 'number', default: 1, meaning: 'how big each speck is, 0.5 to 2' },
  glints: { type: 'number', default: 0.3, meaning: 'share of specks in the accent colour (0 to 1)' },
};
const DEFAULTS = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.default]));
const num = (v, lo, hi) => Math.min(hi, Math.max(lo, Number(v) || 0));
const bare = (s) => s.toLocaleLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

// the middle of the named word, else of the first: words are runs of letters with no gap between them
function startOf(letters, name) {
  const words = [];
  letters.forEach((l) => {
    const w = words.at(-1), last = w?.at(-1);
    if (last && Math.abs(l.base - last.base) < l.em * 0.4 && l.x - last.x - last.w < l.em * 0.12) w.push(l);
    else words.push([l]);
  });
  const want = bare(String(name)), w = (want && words.find((x) => bare(x.map((l) => l.ch).join('')) === want)) || words[0];
  return [(w[0].x + w.at(-1).x + w.at(-1).w) / 2, w[0].y + w[0].h / 2];
}

export default {
  name: 'specks',
  group: 'entrances',
  durationOf: (prm) => num(prm?.seconds ?? DEFAULTS.seconds, 1, 8),
  canvasText: true,
  params,
  at(el, p, ctx) {
    const prm = { ...DEFAULTS, ...ctx.params };
    const q = linear(ctx, p);
    if (q >= 1) return;
    const letters = lettersOf(el);
    if (!letters.length) return;
    const doc = el.ownerDocument, em = letters[0].em, [ox, oy] = startOf(letters, prm.from);
    // one box per line of the phrase: the cloud hugs each
    const lines = [];
    for (const l of letters) {
      const b = lines.find((x) => Math.abs(x.base - l.base) < l.em * 0.4);
      if (b) { b.x0 = Math.min(b.x0, l.x); b.x1 = Math.max(b.x1, l.x + l.w); }
      else lines.push({ base: l.base, x0: l.x, x1: l.x + l.w, y0: l.y, y1: l.y + l.h });
    }
    const pad = em * 0.6, x0 = Math.min(...lines.map((b) => b.x0)) - pad, x1 = Math.max(...lines.map((b) => b.x1)) + pad;
    const y0 = Math.min(...lines.map((b) => b.y0)) - pad, y1 = Math.max(...lines.map((b) => b.y1)) + pad;
    const far = Math.max(...[[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => Math.hypot(x - ox, (y - oy) * 1.5)));
    const t = q * num(prm.seconds, 1, 8), clear = clamp01((q - 0.24) / 0.68), R = (clear * clear * (3 - 2 * clear) * 0.6 + clear * 0.4) * (far + em) - em * 0.2;
    // the words show only inside the clearing, with a soft edge
    const text = hold(el, 'block');
    const cut = clear <= 0 ? 'linear-gradient(transparent, transparent)'
      : `radial-gradient(${Math.max(1, R).toFixed(1)}px ${Math.max(1, R / 1.5).toFixed(1)}px at ${(ox + pad).toFixed(1)}px ${(oy + pad).toFixed(1)}px, black calc(100% - ${Math.min(R, em * 0.9).toFixed(1)}px), transparent)`;
    Object.assign(text.style, { padding: `${pad}px`, margin: `${-pad}px`, maskImage: cut });

    const M = Math.ceil(em * 1.2), canvas = doc.createElement('canvas');
    canvas.className = 'mm-specks';
    canvas.setAttribute('data-media', '');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = Math.ceil(x1 - x0 + 2 * M); canvas.height = Math.ceil(y1 - y0 + 2 * M);
    Object.assign(canvas.style, { left: `${x0 - M}px`, top: `${y0 - M}px` });
    const g = canvas.getContext('2d');
    g.translate(M - x0, M - y0);
    const ink = roleRgb(el, 'ink'), accent = roleRgb(el, 'accent');
    const colour = (c) => { const d = g.createImageData(1, 1); d.data.set([...c, 255]); const s = Object.assign(doc.createElement('canvas'), { width: 1, height: 1 }); s.getContext('2d').putImageData(d, 0, 0); return g.createPattern(s, 'repeat'); };
    const fills = [colour(ink), colour(accent)];
    const rnd = random(hash(`${el.closest('[data-scene]')?.dataset.scene}/${el.dataset.slot}`));
    const area = lines.reduce((a, b) => a + (b.x1 - b.x0 + 2 * pad) * (b.y1 - b.y0 + pad), 0);
    const count = Math.min(5000, Math.round((area / (em * em)) * 230 * num(prm.density, 0.3, 2)));
    const total = lines.reduce((a, b) => a + (b.x1 - b.x0), 0), glints = num(prm.glints, 0, 1), big = num(prm.size, 0.5, 2) * em * 0.022;
    const appear = smooth(q / 0.1), end = 1 - smooth((q - 0.9) / 0.1);
    for (let i = 0; i < count; i++) {
      let pick = rnd() * total, b = lines[0];
      for (const line of lines) { b = line; pick -= line.x1 - line.x0; if (pick <= 0) break; }
      // dense over the letters, thinning toward the edge of the cloud
      const u = rnd(), spill = () => (rnd() + rnd() + rnd() - 1.5) * pad * 0.8;
      let x = b.x0 + u * (b.x1 - b.x0) + spill(), y = b.y0 + rnd() * (b.y1 - b.y0) + spill() * 0.6;
      const phase = rnd() * 6.283, pace = 5 + rnd() * 9, r = big * (0.5 + rnd() ** 3 * 1.5), tone = rnd() < glints ? 1 : 0;
      x += Math.sin(t * (1 + pace * 0.12) + phase) * em * 0.06;
      y += Math.cos(t * (0.8 + pace * 0.1) + phase * 1.7) * em * 0.05;
      const dx = x - ox, dy = (y - oy) * 1.5, d = Math.hypot(dx, dy) || 1, past = clear > 0 ? clamp01((R - d) / (em * 0.9)) : 0;
      if (past >= 1) continue;
      const edge = clear > 0 ? Math.max(0, 1 - Math.abs(d - R) / (em * 0.5)) : 0;
      const push = past * past * em * (0.5 + rnd());
      const wink = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * pace + phase)) ** 2;
      g.globalAlpha = appear * end * (1 - past) * Math.min(1, wink + edge * 0.6);
      g.fillStyle = fills[edge > 0.55 ? 1 : tone];
      const size = r * (1 + edge * 0.9);
      g.beginPath();
      g.arc(x + (dx / d) * push, y + (dy / d / 1.5) * push, size, 0, 6.2832);
      g.fill();
    }
    el.append(canvas);
  },
};
