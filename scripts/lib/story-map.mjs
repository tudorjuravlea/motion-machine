// The timed story map (SPEC §3b, `mm story map`, W-ARC): where the six beats of a short film usually sit, by the film's length.
// A working model, not measured data: four anchor lengths (15, 30, 60 and 90 s) say where each beat starts, and any other length
// is read between them (a shorter film scales the 15 s map, a longer one the 90 s map). Pure.
//
//   BEATS                       hook, stake, turn, proof, payoff, action, in order
//   storyMap(lengthS)           { length, beats: [{ beat, from, to, show, mistake }] }: contiguous windows from 0 to the length, to 0.1 s;
//                               a beat narrower than 1 s is left out and its time goes to the beat after it
//   beatAt(map, t)              the beat whose window holds the instant t (before 0 the first, from the end the last)
//   storyMapText(map, scenes?)  the map as a table, one closing line; `scenes` ([{ id, start, beat? }]) adds the scenes that start in each window

export const BEATS = Object.freeze(['hook', 'stake', 'turn', 'proof', 'payoff', 'action']);

/** Where each beat starts, and where the last one ends: seven boundaries, one more than the beats. A beat of no width (15 s: stake, proof) is left out. */
const ANCHORS = Object.freeze([
  [15, [0, 2.5, 2.5, 8, 8, 12.5, 15]],
  [30, [0, 3, 8, 14, 22, 27, 30]],
  [60, [0, 3, 10, 20, 40, 52, 60]],
  [90, [0, 4, 14, 28, 62, 80, 90]],
]);

export const SHOW = Object.freeze({
  hook: 'the claim, already moving, three to seven words on screen',
  stake: "why it matters, in the viewer's words",
  turn: 'the one surprising thing: the reversal',
  proof: 'a real thing or a number, the picture changing every few seconds',
  payoff: 'the promise from the opening, kept',
  action: 'one thing to do',
});
export const MISTAKE = Object.freeze({
  hook: 'a greeting or a warm-up',
  stake: 'background nobody asked for',
  turn: 'a list with no turn',
  proof: 'claims with nothing shown',
  payoff: 'it arrives after people have left',
  action: 'a second pitch',
});

/** A beat narrower than this is left out of the map. */
export const MIN_WINDOW_S = 1;

const r1 = (x) => Math.round(x * 10) / 10;

/** The seven boundaries for a length: scaled from the first anchor below it, the last above it, else read between the two around it. */
function boundaries(length) {
  const [lo, hi] = [ANCHORS[0], ANCHORS.at(-1)];
  if (length <= lo[0]) return lo[1].map((b) => b * (length / lo[0]));
  if (length >= hi[0]) return hi[1].map((b) => b * (length / hi[0]));
  const i = ANCHORS.findLastIndex(([l]) => l <= length);
  const [l0, b0] = ANCHORS[i], [l1, b1] = ANCHORS[i + 1], k = (length - l0) / (l1 - l0);
  return b0.map((b, j) => b + (b1[j] - b) * k);
}

/** The map for a film of `lengthS` seconds. */
export function storyMap(lengthS) {
  const length = r1(Number(lengthS));
  if (!(length > 0)) throw new Error(`a story map needs a length above 0 seconds, not ${lengthS}`);
  const b = boundaries(length).map(r1);
  b[0] = 0; b[6] = length;
  const kept = [];
  let from = 0;
  BEATS.forEach((beat, i) => {
    const to = b[i + 1];
    if (to - from < MIN_WINDOW_S - 1e-9) {
      if (i === BEATS.length - 1 && kept.length) kept.at(-1).to = to;   // the last beat has no beat after it: the one before takes the time
      return;                                                             // otherwise `from` stays, and the beat after starts where this one did
    }
    kept.push({ beat, from, to });
    from = to;
  });
  return { length, beats: kept.map((w) => ({ ...w, show: SHOW[w.beat], mistake: MISTAKE[w.beat] })) };
}

/** The beat whose window holds `t` (seconds). */
export function beatAt(map, t) {
  return (map.beats.find((w) => t >= w.from && t < w.to) ?? (t < 0 ? map.beats[0] : map.beats.at(-1))).beat;
}

const CLOSING = 'A working model: the windows are a starting point, not measured data.';
const span = (w) => `${w.from}-${w.to} s`;

/** The map as plain lines; with `scenes`, the scenes that start in each window are listed beside it (a scene that names another beat shows it in brackets). */
export function storyMapText(map, scenes = null) {
  const rows = map.beats.map((w) => {
    const mine = scenes ? scenes.filter((s) => beatAt(map, s.start) === w.beat).map((s) => (s.beat && s.beat !== w.beat ? `${s.id} [${s.beat}]` : s.id)) : null;
    return [w.beat, span(w), w.show, w.mistake, ...(mine ? [mine.join(', ') || '-'] : [])];
  });
  const head = ['beat', 'when', 'what goes there', 'commonest mistake', ...(scenes ? ['scenes'] : [])];
  const width = head.map((_, c) => Math.max(head[c].length, ...rows.map((r) => r[c].length)));
  const line = (r) => r.map((cell, c) => (c === r.length - 1 ? cell : cell.padEnd(width[c]))).join('  ');
  return [`A ${map.length} s film`, '', line(head), ...rows.map(line), '', CLOSING].join('\n');
}
