// entrances/beat-pop: an object arrives on a spring and then moves with the music for as long as its
// scene lasts: it grows with every kick and falls back, and may tip to one side and the other, a beat at
// a time. Objects only: a beat that sets type arrives and stands still. Writes scale, rotate and opacity;
// with no music in the piece, in a deck and between hits it is the plain element at rest.
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const num = (v, d, lo, hi) => Math.min(hi, Math.max(lo, Number.isFinite(Number(v)) ? Number(v) : d));

const params = {
  amount: { type: 'number', default: 0.08, meaning: 'how much it grows on the loudest kick, as a share of its size (0.02 to 0.2)' },
  tip: { type: 'number', default: 0, meaning: 'degrees it tips on each beat, left then right (0 to 12)' },
  band: { type: 'enum(bass|mid|high)', default: 'bass', meaning: 'the part of the music it follows: the kick, the voices and chords, or the hats' },
};

/** The pose at one instant of the music: { scale, turn }. Two parts in three come from the band, one from the beat itself, so a soft passage still moves. */
export function popAt(m, { amount = 0.08, tip = 0, band = 'bass' } = {}) {
  if (!m) return { scale: 1, turn: 0 };
  const hit = clamp01(m[band] * 0.67 + m.pulse * 0.33) * (0.5 + 0.5 * m.level);
  // the tip turns over in the first quarter of the beat and holds
  const q = clamp01(m.phase * 4), e = q * q * (3 - 2 * q), side = (n) => (((n % 2) + 2) % 2 ? 1 : -1);
  return { scale: 1 + num(amount, 0.08, 0, 0.2) * hit, turn: num(tip, 0, 0, 12) * (side(m.index - 1) + (side(m.index) - side(m.index - 1)) * e) };
}

export default {
  name: 'beat-pop',
  group: 'entrances',
  dur: 'standard',
  ambient: true,
  music: true,
  params,
  at(el, p, ctx) {
    const q = clamp01(p), still = ctx.type || ctx.deck;
    const { scale, turn } = still ? { scale: 1, turn: 0 } : popAt(ctx.music?.(), ctx.params);
    const s = (0.6 + 0.4 * (ctx.type ? q : p)) * scale;
    el.style.opacity = q >= 0.4 ? '' : String(q / 0.4);
    el.style.scale = Math.abs(s - 1) < 5e-4 ? 'none' : s.toFixed(4);
    el.style.rotate = Math.abs(turn * q) < 0.01 ? 'none' : `${(turn * q).toFixed(3)}deg`;
  },
};
