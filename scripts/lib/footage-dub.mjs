// `mm footage dub`: a recording spoken again in another language, each new line fitted into the time the
// original line took. Library only; Node, no ffmpeg here (the command does the sound).
//
// A line is a sentence of the original (the sentences of `mm footage clips`). Its slot is the time from its
// first word's start to its last word's end; the pause after it runs to the next line's start (after the
// last line, to the end of the recording). A new line rarely lasts as long as the one it replaces, so:
//
//   1. it is played faster or slower without changing its pitch, by its length over the slot, held between
//      SPEED_MIN and SPEED_MAX; a change under SPEED_DEAD is not made (a stretch that small only adds artefacts);
//   2. a line still longer than its slot borrows the pause after it, leaving GAP_KEEP_S before the next line;
//   3. what is still too long is trimmed, with a fade of FADE_S. A trimmed line has lost words: the command
//      exits 1 for it, and the fix is a shorter translation, not a faster voice.
//
// A line played faster than RUSHED sounds hurried: it is warned about, never refused.
//
//   linesOf(words)                      the lines to translate: [{ id, start, end, text, say: '', file }]
//   fitLine({ durS, slotS, gapS })      { speed, lengthS, borrowS, trimS } for one line
//   planDub(lines, durations, totalS)   every line's fit, in order: [{ id, start, slotS, gapS, durS, ...fit }]
//   lineWords(words, { headS, speed, at, lengthS })   a line's own words moved onto the dub's clock
import { sentencesOf } from './footage-clips.mjs';

/** The slowest and fastest a line is played (1 is as spoken). */
export const SPEED_MIN = 0.8;
export const SPEED_MAX = 1.6;
/** A speed this close to 1 is left at 1. */
export const SPEED_DEAD = 0.03;
/** A line played faster than this is warned about. */
export const RUSHED = 1.25;
/** The pause a borrowing line leaves before the next one, seconds. */
export const GAP_KEEP_S = 0.05;
/** The fade at the end of a trimmed line, seconds. */
export const FADE_S = 0.02;
/** The original voice under the dub, in dB below it. */
export const BED_DB = -18;
/** The label a dub carries: in its file name, in its report, and for whoever posts the film. */
export const LABELS = Object.freeze({ synthetic: { tag: 'ai-dubbed', label: 'AI dubbed' }, recorded: { tag: 'dubbed', label: 'Dubbed' } });
export const DUB_NOTE = 'Write each line\'s translation in "say", made from "text" (the original), never from another translation. Then make one sound file per line at "file" (a recorded voice, or mm gen voice, which is paid), and run: mm footage dub --apply <this folder>';

const r3 = (x) => Math.round(x * 1000) / 1000;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

/** The lines of a word list (sorted by start), ready to translate. */
export function linesOf(words) {
  const sentences = sentencesOf(words);
  const pad = String(sentences.length).length < 2 ? 2 : String(sentences.length).length;
  return sentences.map((s, i) => ({ id: i + 1, start: r3(s.start), end: r3(s.end), text: s.words.map((w) => w.text).join(' '), say: '', file: `lines/${String(i + 1).padStart(pad, '0')}.wav` }));
}

/** One line: `durS` of new speech into a slot of `slotS` followed by a pause of `gapS`. */
export function fitLine({ durS, slotS, gapS = 0 }) {
  if (!(durS > 0) || !(slotS > 0)) throw new Error('a line needs a length and a slot above 0 s');
  let speed = clamp(durS / slotS, SPEED_MIN, SPEED_MAX);
  if (Math.abs(speed - 1) < SPEED_DEAD) speed = 1;
  const stretched = durS / speed;
  const over = Math.max(0, stretched - slotS);
  const borrowS = Math.min(over, Math.max(0, gapS - GAP_KEEP_S));
  const trimS = over - borrowS < 0.001 ? 0 : over - borrowS;
  return { speed: r3(speed), lengthS: r3(stretched - trimS), borrowS: r3(borrowS), trimS: r3(trimS) };
}

/** Every line's fit. `durations` are the new lines' lengths in seconds, in line order; `totalS` the recording's length. */
export function planDub(lines, durations, totalS) {
  return lines.map((l, i) => {
    const slotS = l.end - l.start, next = lines[i + 1]?.start ?? totalS;
    const gapS = Math.max(0, next - l.end);
    return { id: l.id, start: l.start, slotS: r3(slotS), gapS: r3(gapS), durS: r3(durations[i]), ...fitLine({ durS: durations[i], slotS, gapS }) };
  });
}

/** A line's own words ([{ text, start, end }] on the line file's clock) on the dub's clock; a word past the line's end is dropped. */
export function lineWords(words, { headS = 0, speed = 1, at, lengthS }) {
  const on = (t) => at + Math.max(0, t - headS) / speed;
  return words.map((w) => ({ text: w.text, start: r3(on(w.start)), end: r3(Math.min(on(w.end), at + lengthS)) })).filter((w) => w.start < at + lengthS - 0.001);
}
