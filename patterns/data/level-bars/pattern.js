// data/level-bars: a row of tall bars that follow the music, like the level meter of a sound desk. Each bar has its
// own rhythm: some are hit on every beat, some on the half beats too, and how hard a bar is hit is fixed beforehand from
// the bar's place and the beat's number (a seeded hash, never a random draw), so any instant is the same in any seek
// order. A hit lifts a bar to its height in 30 ms and lets it fall back over a quarter of a beat; between hits it
// rests at a small floor. The bass bars also follow how loud the bass is, the top bars the top, when the music was measured.
// In a deck, with no music, or at an instant with no beat to read, every bar stands at a still resting height.
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const num = (v, d, lo, hi) => clamp(Number.isFinite(Number(v)) ? Number(v) : d, lo, hi);

export const RISE_S = 0.03;
export const DECAY_BEATS = 0.25;

const params = {
  bars: { type: 'number', default: 9, meaning: 'how many bars stand in the row (3 to 16)' },
  floor: { type: 'number', default: 0.12, meaning: 'the height of a bar between hits, as a share of the row (0 to 0.5)' },
  gap: { type: 'number', default: 0.35, meaning: 'the gap between bars, as a share of a bar\'s width (0.1 to 1)' },
  seed: { type: 'number', default: 7, meaning: 'changes which bars are hit hardest on which beat' },
  every: { type: 'enum(beat|half)', default: 'half', meaning: 'half: the upper bars are also hit on the half beats; beat: every bar only on the beat' },
  tone: { type: 'enum(accent|ink|mixed)', default: 'mixed', meaning: 'the colour of the bars: all accent, all ink, or the accent with an ink bar in each three' },
};

const hash = (a, b, c) => {
  let h = (Math.imul(a + 1, 0x9e3779b1) ^ Math.imul(b + 7, 0x85ebca6b) ^ Math.imul(c + 3, 0xc2b2ae35)) >>> 0;
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d) >>> 0; h ^= h >>> 12; h = Math.imul(h, 0x297a2d39) >>> 0; h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
};

/** How high a hit `age` seconds old stands, 0..1: up in RISE_S, then falling to nothing over a quarter of a beat of `length` seconds. */
export function envelope(age, length) {
  if (!(age >= 0)) return 0;
  if (age < RISE_S) return age / RISE_S;
  const fall = length * DECAY_BEATS;
  return Math.max(0, 1 - (age - RISE_S) / fall);
}

/** How hard bar `i` is hit on hit number `k` (a half beat is one hit): 0.45..1, the same for the same (seed, i, k). */
export function weight(i, k, seed) { return 0.45 + 0.55 * hash(seed, i, k); }

/** Does bar `i` of `n` take the half beats? The upper bars do, the low ones keep to the beat. */
export const takesHalf = (i, n) => i >= Math.floor(n / 3);

/** The height of bar `i` of `n`, 0..1, at the music's instant `m` (what ctx.music(t) returns); `m` null gives the resting height. */
export function levelAt(i, n, m, { floor = 0.12, seed = 7, every = 'half' } = {}) {
  if (!m) return rest(i, n, floor);
  const half = every === 'half' && takesHalf(i, n);
  const onSecond = half && m.phase >= 0.5;
  const age = (onSecond ? m.phase - 0.5 : m.phase) * m.length;
  const k = m.index * 2 + (onSecond ? 1 : 0);
  const band = i < n / 3 ? m.bass : i < (2 * n) / 3 ? m.mid : m.high;
  const hit = envelope(age, m.length) * weight(i, k, seed) * (0.6 + 0.4 * clamp(band, 0, 1));
  return clamp(floor + (1 - floor) * hit, floor, 1);
}

/** The still height of bar `i` of `n`: a gentle rise from one side to the other that stays under the floor's reach of a hit. */
export function rest(i, n, floor = 0.12) { return floor + 0.18 * (0.3 + 0.7 * hash(3, i, n)); }

export default {
  name: 'level-bars',
  group: 'data',
  dur: 'standard',
  ambient: true,
  music: 'maybe',
  params,
  at(el, p, ctx) {
    const prm = { ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.default])), ...ctx.params };
    const n = Math.round(num(prm.bars, 9, 3, 16)), floor = num(prm.floor, 0.12, 0, 0.5), gap = num(prm.gap, 0.35, 0.1, 1);
    const seed = Math.round(num(prm.seed, 7, 0, 9999)), every = prm.every === 'beat' ? 'beat' : 'half';
    const doc = el.ownerDocument;
    const m = ctx.deck ? null : ctx.music?.(ctx.t) ?? null;
    // the bars come up out of the floor as the entrance runs, and are whole at p = 1
    const grow = clamp(p, 0, 1);
    el.classList.add('mm-level-bars');
    el.style.setProperty('--mm-level-gap', String(gap));
    el.replaceChildren();
    const row = doc.createElement('div');
    row.className = 'mm-level-bars__row';
    for (let i = 0; i < n; i++) {
      const bar = doc.createElement('i');
      const tone = prm.tone === 'accent' ? 'accent' : prm.tone === 'ink' ? 'ink' : i % 3 === 1 ? 'ink' : 'accent';
      bar.className = `mm-level-bars__bar mm-level-bars__bar--${tone}`;
      const h = levelAt(i, n, m, { floor, seed, every }) * grow;
      bar.style.height = `${(h * 100).toFixed(2)}%`;
      row.append(bar);
    }
    el.append(row);
  },
};
