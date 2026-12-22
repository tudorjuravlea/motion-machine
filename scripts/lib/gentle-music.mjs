// Gentle music without a beat (SPEC §9): a soft felt piano playing slow broken chords, for a film whose picture does not move on a
// beat. Warm major-key chords that always move and come home, so it never hangs like a held drone; the hand's timing is free, so
// there is no pulse to cut against (W-BEAT passes). Every note is synthesised here and the notes come from the seed: the same
// seconds and seed give the same samples, another seed another key and another walk through the chords. No recording, no known tune.

import { random } from '../../runtime/kit/random.js';

const CHORD_S = 4.3;     // a new chord about this often
const TAIL_S = 5;        // the last chord starts this long before the end and rings out
const LEVEL = 0.32;      // the peak of the finished file
// Chords as steps of the major scale over a bass step; each holds a third, so none is hollow or dark for long.
const CHORDS = {
  I: [0, 4, 7, 9, 11], I3: [2, 7, 9, 11, 14], IV: [3, 7, 9, 12, 14], V: [4, 8, 11, 13, 15], vi: [5, 9, 11, 14, 16], ii: [1, 5, 8, 10, 12],
};
const PHRASES = [['I', 'IV', 'vi', 'V'], ['I', 'vi', 'IV', 'V'], ['I3', 'IV', 'I', 'V'], ['vi', 'IV', 'I3', 'V'], ['IV', 'I3', 'ii', 'V']];
// The hand: which chord notes are played, in order (0 the lowest), and the waits between them in parts of the chord.
const FIGURES = [[0, 1, 2, 3, 4], [0, 2, 1, 3, 2, 4], [0, 1, 2, 4, 3, 2], [0, 2, 3, 4], [0, 1, 3, 2, 4, 3], [0, 1, 2, 3, 4, 2, 3]];
const TUNE = [14, 16, 18, 21];   // scale steps for the few high notes, all inside the key's five-note scale
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const midiOf = (step, key) => key + 12 * Math.floor(step / 7) + MAJOR[((step % 7) + 7) % 7];
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

/** The notes of `to` seconds: `{ t, midi, level, holdS }`, in time order. */
export function composeGentle(to, seed = 1) {
  const rand = random(seed), pick = (a) => a[Math.floor(rand() * a.length)];
  const key = 48 + pick([0, 2, 3, 5, -2]), notes = [];   // C, D, E flat, F or B flat, around the C below middle C
  const last = Math.max(0.15, to - TAIL_S), n = Math.max(1, Math.round((last - 0.15) / CHORD_S)), span = (last - 0.15) / n;
  let names = [], tune = 1, figure = null;
  for (let i = 0; i < n; i++) {
    if (!names.length) names = [...(i ? pick(PHRASES) : PHRASES[0])];
    const chord = CHORDS[names.shift()], at = 0.15 + i * span + (i ? (rand() - 0.5) * 0.5 : 0);
    const swell = 0.85 + 0.15 * Math.sin((i / 4) * Math.PI);
    notes.push({ t: at, midi: midiOf(chord[0], key) - 12, level: 0.5 * swell, holdS: span + 1.2 });
    figure = pick(FIGURES.filter((f) => f !== figure));
    let t = at + 0.02 + rand() * 0.03;
    figure.forEach((k, j) => {
      notes.push({ t, midi: midiOf(chord[k], key), level: (0.62 - 0.05 * j + rand() * 0.12) * swell, holdS: span + 0.6 - (t - at) });
      t += 0.22 + 0.26 * rand() + 0.03 * j;
    });
    if (rand() < 0.6 && t < at + span - 0.7) {   // a few high notes answer, a step at a time
      tune = Math.min(TUNE.length - 1, Math.max(0, tune + pick([-1, 1])));
      notes.push({ t: t + 0.25 + rand() * 0.4, midi: midiOf(TUNE[tune], key), level: 0.4 + rand() * 0.1, holdS: 2.6 });
    }
  }
  [-7, 0, 4, 7, 9, 14].forEach((s, j) => notes.push({ t: last + j * (0.13 + 0.05 * j), midi: midiOf(s, key), level: 0.55 - 0.04 * j, holdS: TAIL_S }));
  return notes.filter((x) => x.t < to).sort((a, b) => a.t - b.t);
}

/** One felt note added to `out`: a slow soft attack, few and quickly fading overtones, two strings a hair apart. */
function strike(out, sr, { t, midi, level, holdS }) {
  const f = hz(midi), t60 = Math.min(9, 7 * (220 / f) ** 0.45), len = Math.min(out[0].length, Math.round((t + holdS + 0.6) * sr)), from = Math.round(t * sr);
  const pan = Math.max(-0.45, Math.min(0.45, (midi - 60) / 40)), gl = Math.cos((pan + 1) * Math.PI / 4), gr = Math.sin((pan + 1) * Math.PI / 4);
  const rise = 0.012 * sr, off = holdS * sr, fall = 0.55 * sr;
  for (let k = 1; k <= 7; k++) {
    const fk = f * k * Math.sqrt(1 + 0.00025 * k * k);
    if (fk > 5000) break;
    const amp = level * 0.2 * k ** -1.15 * Math.exp(-fk / 2100), decay = 10 ** (-3 / ((t60 / (1 + 0.55 * (k - 1))) * sr));
    for (const [cents, l, r] of [[-1.1, gl, gr * 0.8], [1.3, gl * 0.8, gr]]) {
      const w = (2 * Math.PI * fk * 2 ** (cents / 1200)) / sr, c = 2 * Math.cos(w);
      let a = -Math.sin(w), b = 0, env = amp;   // the sine by recurrence: one multiply a sample
      for (let i = from; i < len; i++) {
        const j = i - from, y = b;
        b = c * b - a; a = y;
        const v = y * env * (j < rise ? 0.5 - 0.5 * Math.cos((Math.PI * j) / rise) : 1) * (j > off ? Math.max(0, 1 - (j - off) / fall) ** 2 : 1);
        out[0][i] += v * l; out[1][i] += v * r;
        env *= decay;
      }
    }
  }
}

/** A small warm room: four damped echoes a side feeding each other. */
function room(dry, sr) {
  const lines = [0.0437, 0.0531, 0.0613, 0.0719].map((s, i) => ({ buf: [0, 1].map((c) => new Float32Array(Math.round((s + c * 0.0013) * sr))), at: [0, 0], low: [0, 0], g: 10 ** ((-3 * s) / 2.4), i }));
  return dry.map((x, c) => {
    const y = new Float32Array(x.length);
    for (let i = 0; i < x.length; i++) {
      const outs = lines.map((l) => l.buf[c][l.at[c]]), mean = outs.reduce((a, v) => a + v, 0) / 2;
      lines.forEach((l, k) => {
        l.low[c] += 0.22 * ((outs[k] - mean) * l.g - l.low[c]);
        l.buf[c][l.at[c]] = x[i] * 0.5 + l.low[c];
        l.at[c] = (l.at[c] + 1) % l.buf[c].length;
      });
      y[i] = x[i] + 0.3 * mean;
    }
    return y;
  });
}

/** The finished music as two channels of samples, `to` seconds long. */
export function renderGentle(to, { seed = 1, sr = 48000 } = {}) {
  const n = Math.round(to * sr), dry = [new Float32Array(n), new Float32Array(n)];
  for (const x of composeGentle(to, seed)) strike(dry, sr, x);
  const wet = room(dry, sr), fade = Math.min(2, to / 3) * sr;
  let peak = 1e-9;
  for (const ch of wet) for (let i = 0; i < n; i++) { if (n - i < fade) ch[i] *= Math.sin((Math.PI / 2) * ((n - i) / fade)) ** 2; peak = Math.max(peak, Math.abs(ch[i])); }
  for (const ch of wet) for (let i = 0; i < n; i++) ch[i] *= LEVEL / peak;
  return wet;
}
