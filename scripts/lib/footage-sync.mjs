// A camera recording and a separate recorder's audio of the same take, lined up by sound (`mm footage sync`,
// scripts/footage-sync.mjs). Library only; Node; no I/O.
//
//   syncSignals(video, audio, rate)    { offsetS, agreement, spans, spreadMs, driftMsPerMin, trusted } from two mono sounds at `rate`
//   whyNotTrusted(result)              the reason a result is not trusted, as a sentence
//   layPlan(result, videoS, opts)      how the audio is laid under the video: { tempo, offsetS }
//
// SIGN: offsetS = (time of an event in the video) - (time of the same event in the audio). It is how far the
// audio must be moved LATER to match the video: positive pads the audio with silence at its start, negative cuts
// that much from its start. With drift, offsetS is the offset at the start of the video (the fitted line at
// video time 0) and driftMsPerMin is the slope of that line: positive means the audio's own clock gains less
// than the video's, so the audio is shorter than the picture and wants stretching.
//
// Coarse pass: each sound is band-limited to 150 Hz - 4 kHz, reduced to its loudness-rise curve (the positive
// part of the frame-to-frame change of the level in dB, 100 values a second, the level floored at -70 dB so
// silence adds no swings), and the shift where the two curves agree best is found by normalised
// cross-correlation over every shift that leaves at least min(10 s, half the shorter sound) overlapping, by FFT.
// Fine pass: spans of the band-limited sound itself, each searched within 120 ms either side of the coarse
// answer and refined below one sample by a parabola through the correlation peak. Drift would smear a span of the
// waveform, so the same spans of the rise curves (which it does not smear) give a slope first, and the waveform spans
// are compared with the audio's clock bent by it when it matters (1 ms over a span).
import { fft } from './audio-measure.mjs';

export const SYNC_RATE = 16000;
export const BAND_HZ = [150, 4000];
export const CURVE_HZ = 100;
export const FLOOR_DB = -70;
export const SPAN_S = 15;
export const SPANS = 4;
export const SPAN_MIN_S = 3;
export const WINDOW_S = 0.12;
export const MIN_AGREEMENT = 0.12;        // a span under this is dropped
export const TRUST_SPREAD_MS = 15;        // kept spans agree within this, drift removed
export const TRUST_AGREEMENT = 0.5;       // and their mean agreement is at least this
export const STRETCH_MS = 20;             // drift over the file that is worth stretching the audio for

/** A second-order Butterworth high- or low-pass (RBJ cookbook), run forward once. */
function biquad(x, rate, hz, high) {
  const w = (2 * Math.PI * hz) / rate, c = Math.cos(w), alpha = Math.sin(w) / (2 * Math.SQRT1_2);
  const b0 = (high ? 1 + c : 1 - c) / 2, b1 = high ? -(1 + c) : 1 - c, a0 = 1 + alpha, a1 = -2 * c, a2 = 1 - alpha;
  const y = new Float64Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = (b0 * x[i] + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v;
  }
  return y;
}

export const bandLimit = (x, rate) => biquad(biquad(x, rate, BAND_HZ[0], true), rate, BAND_HZ[1], false);

/** The loudness-rise curve of a sound: CURVE_HZ values a second, each the rise in dB of the level over the one before (never negative), then the mean removed. */
export function riseCurve(x, rate) {
  const hop = Math.round(rate / CURVE_HZ), n = Math.floor(x.length / hop), out = new Float64Array(n);
  let prev = FLOOR_DB;
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let j = i * hop; j < (i + 1) * hop; j++) s += x[j] * x[j];
    const db = Math.max(FLOOR_DB, 10 * Math.log10(s / hop + 1e-12));
    out[i] = Math.max(0, db - prev);
    prev = db;
  }
  let mean = 0;
  for (const v of out) mean += v;
  mean /= n || 1;
  for (let i = 0; i < n; i++) out[i] -= mean;
  return out;
}

/**
 * Normalised cross-correlation c[k] = sum_j x[j+k] y[j] / sqrt(energy of the x and y parts that overlap), for k from kMin to kMax,
 * by FFT. A shift that leaves fewer than minOverlap values overlapping is 0.
 */
export function ncc(x, y, kMin, kMax, minOverlap = 1) {
  const nx = x.length, ny = y.length;
  let n = 1;
  while (n < nx + ny) n <<= 1;
  const ar = new Float64Array(n), ai = new Float64Array(n), br = new Float64Array(n), bi = new Float64Array(n);
  ar.set(x); br.set(y);
  fft(ar, ai); fft(br, bi);
  for (let i = 0; i < n; i++) { const re = ar[i] * br[i] + ai[i] * bi[i], im = ai[i] * br[i] - ar[i] * bi[i]; ar[i] = re; ai[i] = -im; }   // A * conj(B), conjugated for the inverse
  fft(ar, ai);
  const sx = new Float64Array(nx + 1), sy = new Float64Array(ny + 1);
  for (let i = 0; i < nx; i++) sx[i + 1] = sx[i] + x[i] * x[i];
  for (let i = 0; i < ny; i++) sy[i + 1] = sy[i] + y[i] * y[i];
  const out = new Float64Array(kMax - kMin + 1);
  for (let k = kMin; k <= kMax; k++) {
    const lo = Math.max(0, -k), hi = Math.min(ny, nx - k);
    if (hi - lo < minOverlap) continue;
    const e = (sx[hi + k] - sx[lo + k]) * (sy[hi] - sy[lo]);
    if (e > 0) out[k - kMin] = ar[((k % n) + n) % n] / n / Math.sqrt(e);
  }
  return out;
}

/** The highest value of a correlation and where it is, the position refined by a parabola through it and its neighbours: { at, value }. */
export function peakOf(values) {
  let i = 0;
  for (let j = 1; j < values.length; j++) if (values[j] > values[i]) i = j;
  let at = i;
  if (i > 0 && i < values.length - 1) {
    const a = values[i - 1], b = values[i], c = values[i + 1], d = a - 2 * b + c;
    if (d < 0) at += (0.5 * (a - c)) / d;
  }
  return { at, value: values[i] };
}

/** Least-squares line through (x, y): { slope, intercept }. A single point, or points at one x, has slope 0. */
function lineOf(xs, ys) {
  const n = xs.length, mx = xs.reduce((s, v) => s + v, 0) / n, my = ys.reduce((s, v) => s + v, 0) / n;
  let sxx = 0, sxy = 0;
  for (let i = 0; i < n; i++) { sxx += (xs[i] - mx) ** 2; sxy += (xs[i] - mx) * (ys[i] - my); }
  const slope = sxx > 0 ? sxy / sxx : 0;
  return { slope, intercept: my - slope * mx };
}

/**
 * The spans to compare, in seconds of the video: four of SPAN_S (shorter when the overlap is under 60 s), each in its own quarter of the overlap;
 * when a quarter would be under SPAN_MIN_S, as many spans of at least that as fit (at least one when the overlap is 1 s or more).
 */
export function spansOf(fromS, toS) {
  const room = toS - fromS;
  let n = SPANS;
  if (room / n < SPAN_MIN_S) n = room >= 1 ? Math.max(1, Math.floor(room / SPAN_MIN_S)) : 0;
  const share = room / n, len = Math.min(SPAN_S, share);
  return n ? Array.from({ length: n }, (_, i) => ({ startS: fromS + (i + 0.5) * share - len / 2, lenS: len })) : [];
}

/** The offset of `audio` against `video` (both mono, at `rate`, 16 kHz in practice): see the header for the sign. */
export function syncSignals(video, audio, rate = SYNC_RATE) {
  const bv = bandLimit(video, rate), ba = bandLimit(audio, rate);
  const cv = riseCurve(bv, rate), ca = riseCurve(ba, rate);
  const minOv = Math.max(1, Math.min(10 * CURVE_HZ, Math.floor(Math.min(cv.length, ca.length) / 2)));
  const kMin = -(ca.length - minOv), coarse = ncc(cv, ca, kMin, cv.length - minOv, minOv), cp = peakOf(coarse);
  const coarseS = (kMin + cp.at) / CURVE_HZ;
  // the video's seconds that both sounds cover, less the search window on each side
  const vS = video.length / rate, aS = audio.length / rate;
  const fromS = Math.max(0, coarseS) + WINDOW_S, toS = Math.min(vS, coarseS + aS) - WINDOW_S;
  const plan = fromS < toS ? spansOf(fromS, toS) : [];
  // the spans compared in `x` and `y` (both at `hz`); `m` (seconds of offset gained per second) bends the audio's clock inside each span
  const pass = (x, y, hz, m) => plan.flatMap((sp) => {
    const w = Math.round(WINDOW_S * hz), vi = Math.round(sp.startS * hz), n = Math.round(sp.lenS * hz), ai = vi - Math.round(coarseS * hz), z = new Float64Array(n);
    if (ai + n * (1 - m) + 1 >= y.length) return [];
    for (let j = 0; j < n; j++) { const q = ai + j * (1 - m), i = Math.floor(q); z[j] = y[i] + (q - i) * (y[i + 1] - y[i]); }
    const p = peakOf(ncc(x.subarray(vi - w, vi + n + w), z, 0, 2 * w, n));
    return [{ atS: sp.startS + sp.lenS / 2, offsetS: (vi - ai - w + p.at) / hz + (m * sp.lenS) / 2, agreement: Math.max(0, Math.min(1, p.value)) }];
  });
  const keptOf = (s) => s.filter((v) => v.agreement >= MIN_AGREEMENT);
  const fit = (k) => (k.length ? lineOf(k.map((s) => s.atS), k.map((s) => s.offsetS)) : { slope: 0, intercept: coarseS });
  // drift smears a span of the waveform (its fast cycles slide over each other) but not a span of the rise curves, so the curves give the slope to bend by
  const seed = fit(keptOf(pass(cv, ca, CURVE_HZ, 0))).slope;
  const spans = pass(bv, ba, rate, Math.abs(seed) * SPAN_S >= 0.001 ? seed : 0);
  const kept = keptOf(spans), line = fit(kept);
  const resid = kept.map((s) => s.offsetS - (line.intercept + line.slope * s.atS));
  const spreadMs = resid.length ? (Math.max(...resid) - Math.min(...resid)) * 1000 : 0;
  const agreement = kept.length ? kept.reduce((s, v) => s + v.agreement, 0) / kept.length : 0;
  const r6 = (v) => Math.round(v * 1e6) / 1e6;
  return {
    offsetS: r6(line.intercept), agreement: r6(agreement),
    spans: spans.map((s) => ({ atS: r6(s.atS), offsetS: r6(s.offsetS), agreement: r6(s.agreement) })),
    spreadMs: r6(spreadMs), driftMsPerMin: r6(line.slope * 60000),
    trusted: kept.length >= 2 && spreadMs <= TRUST_SPREAD_MS && agreement >= TRUST_AGREEMENT,
  };
}

/** Why a result is not trusted, as a sentence, and what to try; null when it is trusted. */
export function whyNotTrusted(r) {
  if (r.trusted) return null;
  const kept = r.spans.filter((s) => s.agreement >= MIN_AGREEMENT).length;
  const tryThis = 'Try a take with a clap at the start, or a longer take, or a recorder closer to the sound.';
  if (!kept) return `none of the stretches I compared agreed, so the two sounds may not be the same take, or they share too little. ${tryThis}`;
  if (kept < 2) return `only one stretch agreed (${kept} of ${r.spans.length}), too few to be sure. ${tryThis}`;
  if (r.spreadMs > TRUST_SPREAD_MS) return `the stretches disagree by ${r.spreadMs.toFixed(0)} ms (more than ${TRUST_SPREAD_MS} ms) even after allowing for drift. ${tryThis}`;
  return `the two sounds only weakly resemble each other (${r.agreement.toFixed(2)} of 1, under ${TRUST_AGREEMENT}). ${tryThis}`;
}

/**
 * How the audio goes under a video `videoS` long: tempo (1 = not stretched; the audio's length is multiplied by 1 / tempo) and
 * offsetS, the move of the stretched audio. Stretched when drift would reach STRETCH_MS over the file and `stretch` is not false.
 * An event at audio time t is at video time t / tempo + offsetS, so tempo = 1 - drift and offsetS = (offset at the start) / tempo.
 */
export function layPlan(r, videoS, { stretch = true } = {}) {
  const m = r.driftMsPerMin / 60000;
  const tempo = stretch && Math.abs(m) * videoS * 1000 >= STRETCH_MS ? 1 - m : 1;
  return { tempo, offsetS: r.offsetS / tempo };
}
