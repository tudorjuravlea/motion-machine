// ui/voice-orb: a soft living orb that is listening, thinking, then speaking, each flowing into the next. Listening it is
// calm and rings fall into it; thinking it folds in on itself while three motes circle inside; speaking it swells and
// ripples outward on every syllable. It moves to the film's music or its narrator's words when there are any, else on
// its own from the clock and a seed. A caption under it names the state, in the words you give it.
import { roleRgb } from '../../../runtime/kit/atmosphere.js';
import { random } from '../../../runtime/kit/random.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const num = (v, d, lo, hi) => { const n = Number(v); return Math.min(hi, Math.max(lo, v !== '' && v != null && Number.isFinite(n) ? n : d)); };
const TAU = Math.PI * 2, CROSS = 0.8, STATES = ['listening', 'thinking', 'speaking'];

const params = {
  states: { type: 'string', default: 'listening,thinking,speaking', meaning: 'the states in order: listening, thinking, speaking, separated by commas' },
  hold: { type: 'number', default: 2.7, meaning: 'seconds each state lasts (1.2 to 8); the last one stays' },
  labels: { type: 'string', default: '', meaning: 'a caption for each state in order, separated by |; empty shows none' },
  size: { type: 'number', default: 0.56, meaning: 'the orb\'s width as a share of the slot\'s shorter side (0.25 to 0.7)' },
  color: { type: 'enum(accent|glow|ink)', default: 'accent', meaning: 'the orb\'s main colour' },
  lively: { type: 'number', default: 1, meaning: 'how much it moves (0.3 to 2)' },
  seed: { type: 'number', default: 7, meaning: 'another number, another way of moving (0 to 999)' },
};
const DEFAULTS = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.default]));

const listOf = (v) => { const out = String(v).split(',').map((s) => s.trim()).filter((s) => STATES.includes(s)); return out.length ? out : STATES; };
const lengthOf = (prm) => listOf(prm?.states ?? DEFAULTS.states).length * num(prm?.hold, DEFAULTS.hold, 1.2, 8);

/** How loud the voice is at `t`, 0 to 1: the music, the narrator's word under way, or syllables of its own. */
function loudness(ctx, t, ph) {
  const syllable = Math.abs(Math.sin(t * 11.3 + ph[0] + Math.sin(t * 2.1 + ph[1]))) ** 1.6;
  if (ctx.music) { const m = ctx.music(); return clamp01(0.5 * m.bass + 0.35 * m.mid + 0.25 * m.high); }
  const said = ctx.footage?.words?.length ? ctx.footage : ctx.voice;
  if (said) {
    const w = said.words.find((w) => said.t >= w.at - 0.03 && said.t <= w.end + 0.06);
    return w ? 0.25 + 0.75 * syllable : 0.04;
  }
  const phrase = smooth(0.55 + 0.9 * Math.sin(t * 2.3 + ph[2]) + 0.3 * Math.sin(t * 5.1 + ph[3]));
  return clamp01(0.12 + syllable * (0.35 + 0.65 * phrase));
}

const blob = (x, cx, cy, r, waves, t) => {
  x.beginPath();
  for (let i = 0; i <= 96; i++) {
    const a = (i / 96) * TAU;
    let k = 1;
    for (const [n, amp, speed, phase] of waves) k += amp * Math.sin(n * a + speed * t + phase);
    x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k);
  }
  x.closePath();
};

export default {
  name: 'voice-orb',
  group: 'ui',
  dur: 8.1,
  ambient: true,
  music: 'maybe',
  words: true,
  steps: [2.7, 5.4],
  durationOf: lengthOf,
  params,
  at(el, p, ctx) {
    const prm = { ...DEFAULTS, ...ctx.params };
    const w = el.offsetWidth, h = el.offsetHeight;
    if (!w || !h) return;
    const doc = el.ownerDocument, states = listOf(prm.states), hold = num(prm.hold, 2.7, 1.2, 8);
    const t = Number.isFinite(ctx.u) ? Math.max(0, ctx.u) : lengthOf(prm);
    const labels = String(prm.labels).split('|').map((s) => s.trim());
    // how much of each state is showing now; the shares always add to one
    const share = states.map((_, i) => (i ? smooth((t - i * hold + CROSS / 2) / CROSS) : 1) - (i < states.length - 1 ? smooth((t - (i + 1) * hold + CROSS / 2) / CROSS) : 0));
    const mix = Object.fromEntries(STATES.map((s) => [s, states.reduce((a, n, i) => a + (n === s ? share[i] : 0), 0)]));
    const lively = num(prm.lively, 1, 0.3, 2), rnd = random(`voice-orb ${num(prm.seed, 7, 0, 999)}`), ph = Array.from({ length: 12 }, () => rnd() * TAU);
    const level = loudness(ctx, t, ph), say = level * mix.speaking;


    const main = prm.color === 'glow' || prm.color === 'ink' ? prm.color : 'accent';
    const rgb = (role) => roleRgb(el, role), C = rgb(main), G = rgb(main === 'glow' ? 'accent' : 'glow'), V = rgb('canvas'), I = rgb('ink');
    const lum = (c) => c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1, light = lum(V) > lum(I) ? V : I;
    const blend = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
    const css = (c, a = 1) => `#${[...c, clamp01(a) * 255].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;


    const captioned = labels.some(Boolean);
    const R = Math.min(w, h * (captioned ? 0.82 : 1)) * num(prm.size, 0.56, 0.25, 0.7) / 2;
    const cx = w / 2, cy = h * (captioned ? 0.44 : 0.5);

    // only the square the orb, its rings and its glow need, at fewer pixels: it is all soft
    let cv = el.querySelector(':scope > canvas');
    if (!cv) { cv = doc.createElement('canvas'); cv.className = 'mm-voice-orb'; cv.setAttribute('aria-hidden', 'true'); el.append(cv); }
    const reach = R * 2.4, side = Math.max(2, Math.min(640, Math.round(reach * 2))), f = side / (reach * 2);
    if (cv.width !== side || cv.height !== side) { cv.width = side; cv.height = side; }
    cv.style.cssText = `left:${(cx - reach).toFixed(1)}px;top:${(cy - reach).toFixed(1)}px;width:${(reach * 2).toFixed(1)}px;height:${(reach * 2).toFixed(1)}px`;
    const x = cv.getContext('2d');
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, side, side);
    x.setTransform(f, 0, 0, f, (reach - cx) * f, (reach - cy) * f);
    const born = smooth(t / 0.9), breath = Math.sin(t * 1.9 + ph[4]);
    const r = R * (0.6 + 0.4 * born) * (1 + lively * (0.028 * breath * mix.listening - 0.06 * mix.thinking + 0.17 * say));
    x.globalAlpha = born;

    const halo = x.createRadialGradient(cx, cy, r * 0.7, cx, cy, r * (1.75 + 0.35 * say));
    halo.addColorStop(0, css(C, 0.34 + 0.22 * say)); halo.addColorStop(0.45, css(C, 0.1 + 0.08 * say)); halo.addColorStop(1, css(C, 0));
    x.fillStyle = halo; x.beginPath(); x.arc(cx, cy, r * (1.75 + 0.35 * say), 0, TAU); x.fill();

    // rings: falling in while it listens, running out while it speaks
    for (let i = 0; i < 3; i++) {
      const u = (t * 0.55 + i / 3) % 1;
      for (const [amount, reach, a] of [[mix.listening, 1.7 - 0.62 * u, Math.sin(u * Math.PI) * (0.55 + 0.45 * u)], [mix.speaking, 1.08 + 0.75 * u, (1 - u) ** 1.5 * (0.35 + level)]]) {
        if (amount < 0.01) continue;
        blob(x, cx, cy, r * reach, [[3, 0.012 + 0.03 * say, 2.4, ph[5] + i]], t);
        x.strokeStyle = css(C, a * amount * born * 0.75); x.lineWidth = R * 0.014 * (1 + say); x.stroke();
      }
    }

    // the body: its edge is round when listening, slow folds when thinking, quick ripples when speaking
    const amp = lively * (0.018 * mix.listening + 0.04 * mix.thinking + 0.012 * mix.speaking + 0.075 * say);
    const waves = [[2, amp * 0.9, 1.7, ph[6]], [3, amp * 0.8, -2.3, ph[7]], [5, amp * 0.45 * (mix.speaking + 0.3), 5.2, ph[8]]];
    x.save();
    blob(x, cx, cy, r, waves, t);
    const skin = x.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    skin.addColorStop(0, css(blend(C, light, 0.34))); skin.addColorStop(0.5, css(C)); skin.addColorStop(1, css(blend(C, V, 0.5)));
    x.fillStyle = skin; x.fill();
    x.clip();
    // colour moving inside, soft: three pools, each a gradient that fades to nothing
    const turn = t * 0.5 + 1.5 * states.reduce((a, n, i) => a + (n === 'thinking' ? Math.max(0, Math.min(hold, t - i * hold)) : 0), 0);   // it stirs faster while it thinks
    [[blend(C, G, 0.55), 0.85, 0.46, 0.85, 0], [blend(C, light, 0.6), 0.8, 0.52, 0.62, 2.3], [blend(C, V, 0.45), 0.5, 0.66, 0.75, 4.1]].forEach(([c, a, far, big, at], i) => {
      const a0 = turn * (i === 2 ? -0.8 : 1) + at + ph[9 + i], px = cx + Math.cos(a0) * r * far, py = cy + Math.sin(a0 * 1.13) * r * far, pr = r * big * (1 + 0.28 * say);
      const pool = x.createRadialGradient(px, py, 0, px, py, pr);
      pool.addColorStop(0, css(c, a)); pool.addColorStop(0.5, css(c, a * 0.75)); pool.addColorStop(1, css(c, 0));
      x.fillStyle = pool; x.fillRect(px - pr, py - pr, pr * 2, pr * 2);
    });
    const shine = x.createRadialGradient(cx - r * 0.34, cy - r * 0.42, 0, cx - r * 0.34, cy - r * 0.42, r * 0.8);
    shine.addColorStop(0, css(light, 0.7)); shine.addColorStop(0.35, css(light, 0.18)); shine.addColorStop(1, css(light, 0));
    x.fillStyle = shine; x.fillRect(cx - r * 1.4, cy - r * 1.4, r * 2.8, r * 2.8);
    x.restore();
    blob(x, cx, cy, r, waves, t);
    x.strokeStyle = css(blend(C, light, 0.55), 0.55); x.lineWidth = Math.max(1, R * 0.012); x.stroke();

    // thinking: three motes on a tilted orbit, each trailing
    if (mix.thinking > 0.01) {
      for (let i = 0; i < 3; i++) {
        for (let j = 10; j >= 0; j--) {
          const a = t * 3.1 + (i * TAU) / 3 - j * 0.07;
          const ox = Math.cos(a) * r * 0.62, oy = Math.sin(a) * r * 0.24;
          x.beginPath(); x.arc(cx + ox * 0.94 - oy * 0.34, cy + ox * 0.34 + oy * 0.94, R * 0.055 * (1 - j / 14) * (1 + 0.25 * Math.sin(a)), 0, TAU);
          x.fillStyle = css(light, mix.thinking * (j ? 0.35 * (1 - j / 11) : 0.95)); x.fill();
        }
      }
    }
    x.globalAlpha = 1;

    // one caption at a time: the old one is gone before the next comes
    const now = share.indexOf(Math.max(...share));
    if (labels[now]) {
      const cap = doc.createElement('p');
      cap.className = 'mm-voice-orb__label';
      cap.textContent = labels[now];
      const a = clamp01((share[now] - 0.5) * 2) * smooth((t - 0.3) / 0.5);
      cap.style.opacity = a >= 1 ? '' : a.toFixed(3);
      cap.style.top = `${(cy + R * 1.62).toFixed(1)}px`;
      el.append(cap);
    }
  },
};
