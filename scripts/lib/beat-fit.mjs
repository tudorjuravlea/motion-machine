// Music fitted to a length on bar lines (`mm beats fit`, scripts/beats-fit.mjs). Library only; Node; no I/O.
//
//   gridProblem(grid)               why a grid cannot carry a bar fit, as a sentence, or null (the test `loadGrid` uses, and bars to cut by)
//   planFit({ grid, to })           the bars to keep: { bars, runs, joins, endS, tail, ... }; throws when the target is too short for a bar
//   renderFit(channels, plan, sr)   the fitted audio: the runs laid end to end, joined on downbeats, the tail faded to the target
//   fittedGrid(grid, plan)          the grid of the fitted audio: beats and downbeats re-timed
//   fadeOnly(channels, to, sr)      the sound cut to `to` seconds with its last second faded
//
// A bar is the span between two downbeats of the grid. The opening is kept: the lead-in before the first downbeat, then the first bars. The
// closing bars of the source (up to two) end the fit, and the bars between are dropped, or, when the target is longer than the source, the last
// bars of the body are repeated, whole. Every join is a downbeat to a downbeat: the outgoing sound fades under the incoming one over the 12 ms
// before the downbeat (equal power), so the downbeat's own attack is never touched. The fit ends on a downbeat at least TAIL_MIN_S before the
// target, then the source's own tail runs on and fades to the target length, so a target that is not a whole number of bars ends on the last
// downbeat before it.
export const XFADE_S = 0.012;
export const TAIL_MIN_S = 0.5;
export const FADE_S = 1;
export const CLOSING_BARS = 2;
const LOOP_BARS = 4;

/** Why a grid cannot be fitted by bars: the grid says it is not usable (`usable: false`, as loadGrid reads it), or it has no bars to cut by. */
export function gridProblem(grid) {
  if (Array.isArray(grid) || !grid || typeof grid !== 'object') return 'it lists beats but not which of them are downbeats';
  if (grid.usable === false) return `under half its beats land on a kick (share ${grid.kickCheck?.share ?? 'unknown'}), so the grid is not usable`;
  if (!Array.isArray(grid.downbeats) || grid.downbeats.length < 3) return `it has ${Array.isArray(grid.downbeats) ? grid.downbeats.length : 0} downbeats, and a fit by bars needs at least three (two whole bars)`;
  return null;
}

/** The source bar of each bar of the fit: opening bars, then the body (dropped, or repeated at its end), then the closing bars. */
export function barSequence(N, M) {
  const c = Math.max(0, Math.min(CLOSING_BARS, N - 1, M - 1)), o = N - c;
  const closing = Array.from({ length: c }, (_, i) => M - c + i);
  const body = Math.max(0, M - c);
  if (o <= body) return [...Array.from({ length: o }, (_, i) => i), ...closing];
  const loop = Array.from({ length: Math.min(LOOP_BARS, body) }, (_, i) => body - Math.min(LOOP_BARS, body) + i);
  return [...Array.from({ length: body }, (_, i) => i), ...Array.from({ length: o - body }, (_, i) => loop[i % loop.length]), ...closing];
}

/** Bars [from, to) of consecutive source bars, as runs: [{ from, to }] (to is exclusive). */
const runsOf = (seq) => seq.reduce((runs, b) => { const last = runs.at(-1); if (last && last.to === b) last.to = b + 1; else runs.push({ from: b, to: b + 1 }); return runs; }, []);

/**
 * The plan: how many bars fit before the target (the last downbeat is at least TAIL_MIN_S before it), which source bar is each, and where the joins are.
 * Times are in seconds on the source (`src*`) and on the output (`out*`); the output's samples are rounded once, here, so a join is where it says.
 */
export function planFit({ grid, to, sr = 48000 }) {
  const d = grid.downbeats.map(Number).sort((a, b) => a - b), M = d.length - 1;
  const at = (t) => Math.round(t * sr), total = at(to), pre = at(d[0]);
  const barSamples = (k) => at(d[k + 1]) - at(d[k]);
  let chosen = null;
  for (let N = Math.max(1, Math.ceil(to / ((d[1] - d[0]) || 1)) + 1); N >= 1 && !chosen; N--) {
    const seq = barSequence(N, M), end = pre + seq.reduce((n, k) => n + barSamples(k), 0);
    if (end + Math.round(TAIL_MIN_S * sr) <= total) chosen = { seq, end };
  }
  if (!chosen) throw Object.assign(new Error(`${to} s is too short for the lead-in (${(d[0]).toFixed(2)} s), one bar (${(d[1] - d[0]).toFixed(2)} s) and a ${TAIL_MIN_S} s tail`), { fit: true });
  const runs = runsOf(chosen.seq);
  let p = pre;
  const placed = runs.map((r) => { const o = { ...r, srcFromS: d[r.from], srcToS: d[r.to], outFromSample: p }; p += at(d[r.to]) - at(d[r.from]); return o; });
  const joins = [];
  if (placed.length && placed[0].from !== 0) joins.push({ atS: pre / sr, fromBar: null, toBar: placed[0].from });   // the lead-in goes straight to a later bar
  placed.forEach((r, i) => { if (i && placed[i - 1].to !== r.from) joins.push({ atS: r.outFromSample / sr, fromBar: placed[i - 1].to - 1, toBar: r.from }); });
  const last = placed.at(-1);
  return { bars: chosen.seq, runs: placed, joins, preSamples: pre, endSample: chosen.end, endS: chosen.end / sr, tailFromS: last.srcToS, totalSamples: total, sr };
}

/** The fit rendered from the source's channels. The tail is the source's own sound after the last bar, faded out over the end. */
export function renderFit(src, plan, sr = plan.sr) {
  const at = (t) => Math.round(t * sr), X = Math.round(XFADE_S * sr);
  const out = src.map(() => new Float32Array(plan.totalSamples));
  const copy = (from, to, p) => { for (let c = 0; c < src.length; c++) { const n = Math.max(0, Math.min(to - from, src[c].length - from, out[c].length - p)); out[c].set(src[c].subarray(from, from + n), p); } };
  copy(0, plan.preSamples, 0);
  let p = plan.preSamples, prevEnd = plan.preSamples;   // the lead-in ends where the first downbeat begins
  for (const r of plan.runs) {
    const a = at(r.srcFromS), b = at(r.srcToS);
    const x = Math.min(X, a, p);                                  // a crossfade needs both sides' sound before the downbeat
    if (prevEnd !== a && x > 0) {                                 // not a continuation: the outgoing sound fades under the incoming one, entirely before the downbeat
      for (let c = 0; c < src.length; c++) for (let i = 0; i < x; i++) {
        const u = (i + 0.5) / x;
        out[c][p - x + i] = out[c][p - x + i] * Math.cos(u * Math.PI / 2) + (src[c][a - x + i] ?? 0) * Math.sin(u * Math.PI / 2);
      }
    }
    copy(a, b, p);
    p += b - a; prevEnd = b;
  }
  // the source's own tail after the last bar, faded out; the fade starts after the downbeat's attack and no later than FADE_S before the end
  copy(at(plan.tailFromS), at(plan.tailFromS) + (plan.totalSamples - p), p);
  const fadeFrom = Math.max(p + Math.round(0.1 * sr), plan.totalSamples - Math.round(FADE_S * sr));
  for (const ch of out) for (let i = fadeFrom; i < ch.length; i++) ch[i] *= 0.5 + 0.5 * Math.cos(Math.PI * (i - fadeFrom + 1) / (ch.length - fadeFrom));
  return out;
}

const r3 = (x) => Math.round(x * 1000) / 1000;

/** The fitted audio's grid: each run's beats and downbeats shifted to where the run sits, the lead-in's as they were, the tail's after the last bar. */
export function fittedGrid(grid, plan) {
  const sr = plan.sr, beats = [], downbeats = [];
  const take = (from, to, shift, includeEndDownbeat = false) => {
    for (const b of grid.beats ?? []) if (b >= from - 1e-9 && b < to - 1e-9) beats.push(r3(b + shift));
    for (const b of grid.downbeats) if (b >= from - 1e-9 && (b < to - 1e-9 || (includeEndDownbeat && Math.abs(b - to) < 1e-9))) downbeats.push(r3(b + shift));
  };
  take(0, grid.downbeats[0], 0);
  for (const r of plan.runs) take(r.srcFromS, r.srcToS, r.outFromSample / sr - r.srcFromS);
  const tailShift = plan.endSample / sr - plan.tailFromS, tailTo = Math.min(plan.tailFromS + (plan.totalSamples - plan.endSample) / sr, grid.durationS ?? Infinity);
  take(plan.tailFromS, tailTo, tailShift);
  const first = downbeats[0] ?? beats[0] ?? 0;
  return { bpm: grid.bpm ?? null, usable: true, beats, downbeats, offsetS: first, durationS: r3(plan.totalSamples / sr) };
}

/** The sound cut to `to` seconds with its last FADE_S (at most half of it) faded out; null when the sound is shorter than `to`. */
export function fadeOnly(src, to, sr = 48000) {
  const n = Math.round(to * sr);
  if (src[0].length < n) return null;
  const fade = Math.min(Math.round(FADE_S * sr), n >> 1);
  return src.map((ch) => { const o = Float32Array.from(ch.subarray(0, n)); for (let i = 0; i < fade; i++) o[n - fade + i] *= 0.5 + 0.5 * Math.cos(Math.PI * (i + 1) / fade); return o; });
}
