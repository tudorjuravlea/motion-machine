// W-DEAD (SPEC §7, §12, provisional 4 s): a film has no window longer than 4 s
// without an arrival, a departure, a cut, a step inside a beat, a contact (a tile that lands, a thing that touches down) or a move keyframe (a move's start and end), counting
// the stretch from the last keyframe to the end. Read from the schedule. A warning: a long held
// hero shot can be the most expensive-looking moment of a film. A style's `gate.deadS` sets its own window.
// With music (the story's `audio.track`, not a voice), the beat keeps going while the picture waits, so the window is
// one bar: four beats at the story's tempo (`audio.bpm`, else 120), 2 s at 120 BPM. The film's last stretch, the end
// card's hold, may also run W-QUIET's tail (`gate.quietS`, 2 s) past it, so H-LAST's held last frame stays allowed.
import { rule } from '../lib/rule.mjs';
import { EPS, round } from './_pure.mjs';

export const WINDOW_S = 4;
export const QUIET_S = 2;

export function keyframes(schedule) {
  const ts = [0, schedule.duration];
  for (const e of schedule.events) {
    if (e.kind === 'arrive' || e.kind === 'depart' || e.kind === 'cut' || e.kind === 'step' || e.kind === 'contact') ts.push(e.t);
    if (e.kind === 'move') ts.push(e.t, e.t + (e.d ?? 0));
    if (e.kind === 'move' && e.music) for (let k = 1; k < (e.d ?? 0); k++) ts.push(e.t + k);   // it moves on every beat until its scene ends
  }
  return [...new Set(ts.map((t) => round(Math.min(schedule.duration, t), 6)))].sort((a, b) => a - b);
}

/** Does the story play music under the picture: a track that is not a voice (no footage, no words file beside it)?
 *  `voiced` says a words file sits beside the track; this module also runs in the browser, so the caller looks
 *  (scripts/check/W-ANCHOR.mjs voicedTrack, passed as ctx.voiced like ctx.grid). */
export function hasMusic(story, voiced = false) {
  const a = story?.audio;
  if (!a?.track) return false;
  if (story.footage || a.voice === true || voiced) return false;
  return true;
}

/** One bar at the story's tempo, in seconds: four beats at `audio.bpm` (120 when it is not given). */
export function barS(story) {
  const bpm = Number(story?.audio?.bpm) > 0 ? Number(story.audio.bpm) : 120;
  return round((4 * 60) / bpm, 6);
}

export default async function (ctx) {
  if (ctx.schedule.kind === 'deck') return rule('W-DEAD', 'SKIP', { reason: 'a deck waits on the presenter; dead time is a film rule' });
  const ts = keyframes(ctx.schedule);
  const music = ctx.style?.gate?.deadS == null && hasMusic(ctx.story, ctx.voiced);
  const window = ctx.style?.gate?.deadS ?? (music ? barS(ctx.story) : WINDOW_S);
  const tail = window + (music ? (ctx.style?.gate?.quietS ?? QUIET_S) : 0);   // the end card's hold
  let worst = { over: -Infinity, gap: 0 };
  for (let i = 1; i < ts.length; i++) {
    const gap = ts[i] - ts[i - 1], last = i === ts.length - 1, limit = last ? tail : window;
    if (gap - limit > worst.over) worst = { over: gap - limit, gap, from: ts[i - 1], to: ts[i], limit, last };
  }
  const why = music ? ` while the music plays (one bar at ${round(240 / window, 1)} BPM is ${window} s${worst.last ? `, plus ${round(tail - window, 3)} s for the end card's hold` : ''})` : '';
  if (worst.over > EPS) return rule('W-DEAD', 'WARN', { instant: worst.from, measured: round(worst.gap), threshold: round(worst.limit), ...(music ? { music: true } : {}), reason: `nothing arrives, leaves, cuts or moves from ${worst.from}s to ${worst.to}s${why}` });
  return rule('W-DEAD', 'PASS', { measured: round(worst.gap), threshold: round(worst.limit ?? window), ...(music ? { music: true } : {}) });
}
