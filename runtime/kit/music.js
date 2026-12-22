// The film's music as numbers a pattern can read at any instant: where the beat is, and how loud the
// bass, the middle and the top are. A pattern that declares `music: true` (or 'maybe': it can do without, so nothing is said when there is none) gets ctx.music(t), t in the
// film's seconds (the instant being drawn when absent). Everything is a pure function of t, so a frame
// is the same in any seek order. The numbers come from the piece's beats file (`mm beats`).
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

/** How long each band rings after a hit, seconds to 1/e: the kick longest, a hat shortest. */
export const RING = { bass: 0.18, mid: 0.12, high: 0.06 };
const RISE = 0.03;

const digits = (s) => { const out = new Float32Array(Math.floor((s ?? '').length / 2)); for (let i = 0; i < out.length; i++) out[i] = Number(s.slice(i * 2, i * 2 + 2)) / 99; return out; };
// each value is the loudest of now and what still rings from before, so a hit falls away instead of flickering
function ring(values, fps, tau) {
  const out = new Float32Array(values.length), k = Math.exp(-1 / fps / tau);
  for (let i = 0; i < out.length; i++) out[i] = Math.max(values[i], i ? out[i - 1] * k : 0);
  return out;
}

/** The beats file (or a plain tempo) made ready to read. `from`: the seconds of the music file where the film starts. */
export function readMusic(file, { bpm = null, from = 0 } = {}) {
  const tempo = file?.bpm ?? bpm;
  if (!(tempo > 0)) return null;
  const beats = file?.beats?.length > 1 ? file.beats : null, length = 60 / tempo;
  const first = beats ? beats[0] : 0, lv = file?.levels, fps = lv?.fps ?? 30;
  const down = beats && file.downbeats?.length ? Math.max(0, beats.findIndex((b) => Math.abs(b - file.downbeats[0]) < 0.02)) : 0;
  return { beats, length, first, down, from, fps, sections: file?.sections ?? [], bands: lv ? Object.fromEntries(Object.keys(RING).map((b) => [b, ring(digits(lv[b]), fps, RING[b])])) : null };
}

/** The time of beat n (0 = the first of the grid, negative before it), in film seconds; n may be a fraction. */
export function beatTime(m, n) {
  const b = m.beats, i = Math.floor(n);
  const at = (k) => (!b ? m.first + k * m.length : k < 0 ? b[0] + k * m.length : k < b.length ? b[k] : b.at(-1) + (k - b.length + 1) * m.length);
  return at(i) + (n - i) * (at(i + 1) - at(i)) - m.from;
}

/**
 * The music at film second t: { beat (a running number, whole on a beat), index, phase 0..1, length (seconds
 * of this beat), inBar 0..3, pulse (1 just after a beat, falling over a quarter of it), bass, mid, high 0..1,
 * level (how full this part of the music is, 0..1), time(n) }. Without measured levels, bass is the pulse.
 */
export function musicAt(m, t) {
  let n = Math.floor((t + m.from - m.first) / m.length);
  while (beatTime(m, n) > t + 1e-6) n--;
  while (beatTime(m, n + 1) <= t + 1e-6) n++;
  const t0 = beatTime(m, n), length = beatTime(m, n + 1) - t0, u = t - t0;
  const pulse = u < RISE ? clamp01(u / RISE) : Math.exp(-(u - RISE) / (length * 0.25));
  const band = (b) => { const v = m.bands?.[b]; if (!v?.length) return b === 'bass' ? pulse : pulse * 0.6; const x = Math.min(v.length - 1, Math.max(0, (t + m.from) * m.fps)), i = Math.floor(x); return v[i] + ((v[i + 1] ?? v[i]) - v[i]) * (x - i); };
  let level = 1;
  for (const s of m.sections) if (s.t <= t + m.from + 1e-6) level = s.level;
  return { beat: n + u / length, index: n, phase: clamp01(u / length), length, inBar: (((n - m.down) % 4) + 4) % 4, pulse, bass: band('bass'), mid: band('mid'), high: band('high'), level, time: (k) => beatTime(m, k) };
}

/** Reads the story's music for the patterns that ask for it; null, with a warning, when it has no beat to follow. */
export async function loadMusic(story, warnings = [], { needed = true } = {}) {
  const a = story.audio ?? {}, from = a.music?.from ?? 0;
  let file = null;
  if (a.beats) {
    try { const r = await fetch(new URL(a.beats, location.href)); if (!r.ok) throw new Error('missing'); file = await r.json(); }
    catch (e) { warnings.push(`music: ${a.beats}: ${e.message}`); }
  }
  const m = readMusic(file, { bpm: a.bpm, from });
  if (!m && needed) warnings.push('music: a pattern of this piece moves with the music, but the story names no beats file and no tempo (audio.beats from `mm beats`, or audio.bpm); it stays still');
  return m;
}
