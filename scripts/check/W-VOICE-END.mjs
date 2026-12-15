// W-VOICE-END (SPEC §7, provisional): the film ends before its voice file does. When `audio.track` is a voice
// (its `<basename>.words.json` sits beside it) and the film is shorter than that file by more than one frame,
// the tail of the voice is cut off in the export. Measured from the audio file's own duration, not from its
// last word: a generated voice runs on after its last word. A track with no words file is music, a deck has no
// clock, and a file that cannot be read is a SKIP, never a PASS.
import { join } from 'node:path';
import { rule } from '../lib/rule.mjs';
import { probe } from '../lib/ffmpeg.mjs';
import { round } from './_pure.mjs';
import { voicedTrack, wordsOf } from './W-ANCHOR.mjs';

export const FRAME_S = 1 / 30;

/** Is the film shorter than its voice file by more than one frame? { cut, byS } with byS = voiceS - filmS. */
export function voiceEnd({ filmS, voiceS, frameS = FRAME_S }) {
  const byS = voiceS - filmS;
  return { cut: byS > frameS + 1e-9, byS };
}

export default async function (ctx) {
  if (ctx.schedule.kind === 'deck') return rule('W-VOICE-END', 'SKIP', { reason: 'a deck has no clock: a voice file is not timed against its length' });
  const track = ctx.story?.audio?.track;
  if (!track) return rule('W-VOICE-END', 'SKIP', { reason: 'no audio.track: there is no voice file to end before' });
  if (!voicedTrack(ctx.dir, ctx.story)) return rule('W-VOICE-END', 'SKIP', { reason: `no .words.json beside ${track}: it is read as music, not as a voice` });
  let voiceS;
  try { voiceS = Number(probe(join(ctx.dir, track)).format?.duration); } catch (e) { return rule('W-VOICE-END', 'SKIP', { reason: `${track} could not be read: ${String(e.message).split('\n')[0]}` }); }
  if (!(voiceS > 0)) return rule('W-VOICE-END', 'SKIP', { reason: `${track} reports no duration` });
  const { words } = wordsOf(ctx.dir, { audio: ctx.story.audio });   // the track's own words, not a footage edit's
  const lastWordEndS = words?.length ? Math.max(...words.map((w) => w.end ?? w.start)) : null;
  const filmS = ctx.schedule.duration;
  const { cut, byS } = voiceEnd({ filmS, voiceS, frameS: FRAME_S });
  const evidence = { filmS: round(filmS), voiceS: round(voiceS), lastWordEndS: lastWordEndS == null ? null : round(lastWordEndS), tailS: lastWordEndS == null ? null : round(voiceS - lastWordEndS), measured: round(byS), threshold: `no more than one frame (${round(FRAME_S, 3)} s)` };
  if (cut) return rule('W-VOICE-END', 'WARN', { ...evidence, reason: `the film ends ${round(byS, 2)} s before its voice file does (${lastWordEndS == null ? 'no word times' : `the last word ends at ${round(lastWordEndS, 2)} s`}, the file at ${round(voiceS, 2)} s): the tail of the voice is cut` });
  return rule('W-VOICE-END', 'PASS', evidence);
}
