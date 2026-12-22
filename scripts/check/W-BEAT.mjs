// W-BEAT (SPEC §7, H-BEAT): music with a beat only makes sense when the picture moves on it. Under a track with a beat, every
// scene has at least two moves on the beat, one of them something that enters or leaves the screen (the scene's own cut counts);
// a scene shorter than two beats needs one. Otherwise the piece takes music without a beat, or none. A move is on the beat when
// it starts, or lands, within 45 ms of one; a sprung arrival lands about 0.13 s after it starts.
// The music is the story's `audio.music.track`, else its `audio.track` when that is not a voice. The beats are the usable grid of
// `audio.beats`; without one the track itself is measured (its kicks, scripts/lib/beat-kick.mjs pulseOf), so a story that declares
// no grid is judged too. A track with no beat passes.
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { rule } from '../lib/rule.mjs';
import { nearest } from '../lib/cues.mjs';
import { kicksOf, pulseOf } from '../lib/beat-kick.mjs';
import { SAMPLE_RATE, decodePcm } from '../beats.mjs';
import { loadGrid } from '../sound.mjs';
import { hasMusic } from './W-DEAD.mjs';

export const WINDOW_S = 0.045;
export const LANDS_S = 0.13;
const ENTERS = new Set(['arrive', 'depart', 'cut']);

/** Per scene: the moves on a beat, a stagger or two things at one instant counted once, and whether one enters or leaves. */
export function movesOnBeat(schedule, beats) {
  const beatS = beats.length > 1 ? (beats.at(-1) - beats[0]) / (beats.length - 1) : 0.5;
  const on = (t) => { const b = nearest(beats, t); return b != null && Math.abs(b - t) <= WINDOW_S + 1e-9 ? b : null; };
  return (schedule.scenes ?? []).map((sc) => {
    const hits = new Set();
    let enters = false;
    for (const e of schedule.events) {
      if (e.scene !== sc.id || !(ENTERS.has(e.kind) || e.kind === 'step' || e.kind === 'contact' || (e.kind === 'move' && !e.ambient)) || typeof e.t !== 'number') continue;
      if (e.kind === 'cut' && e.t <= 0) continue;   // the first frame is no cut
      const lands = e.kind === 'arrive' && e.spring ? e.t + LANDS_S : e.d > 0 ? e.t + e.d : e.t;
      const b = on(e.t) ?? on(lands);
      if (b == null) continue;
      hits.add(b);
      if (ENTERS.has(e.kind)) enters = true;
    }
    return { scene: sc.id, onBeat: hits.size, enters, needs: (sc.duration ?? sc.end - sc.start) < 2 * beatS ? 1 : 2 };
  });
}

export default async function (ctx) {
  if (ctx.schedule?.kind === 'deck') return rule('W-BEAT', 'SKIP', { reason: 'a deck moves on presses, not on a clock' });
  const a = ctx.story?.audio, track = a?.music?.track ?? (hasMusic(ctx.story, ctx.voiced) ? a.track : null);
  if (!track) return rule('W-BEAT', 'SKIP', { reason: 'no music under the picture' });
  const grid = loadGrid(ctx.dir, ctx.story);
  let beats = grid.beats, share = null;
  if (!beats?.length) {
    const file = resolve(ctx.dir, track);
    if (!existsSync(file)) return rule('W-BEAT', 'SKIP', { reason: `the music file is not there: ${track}` });
    const from = Number(a.music?.from) || 0, len = ctx.schedule.duration;
    let all;
    try { all = await decodePcm(file); } catch { return rule('W-BEAT', 'SKIP', { reason: `the music file cannot be read as sound: ${track}` }); }
    const pcm = all.subarray(Math.round(from * SAMPLE_RATE), Math.round((from + len) * SAMPLE_RATE));
    const pulse = pulseOf(kicksOf(pcm, SAMPLE_RATE), pcm.length / SAMPLE_RATE);
    if (!pulse.has) return rule('W-BEAT', 'PASS', { beat: false, share: pulse.share, reason: 'the music has no beat: nothing has to move on it' });
    beats = pulse.beats; share = pulse.share;
  }
  const rows = movesOnBeat(ctx.schedule, beats), bad = rows.filter((r) => r.onBeat < r.needs || !r.enters);
  const seen = { beat: true, measured: share != null, ...(share != null ? { share } : {}), scenes: rows };
  if (!bad.length) return rule('W-BEAT', 'PASS', seen);
  return rule('W-BEAT', 'WARN', { ...seen, reason: `the music has a beat and the picture does not move on it in ${bad.length} of ${rows.length} scenes (${bad.slice(0, 6).map((r) => r.scene).join(', ')}${bad.length > 6 ? ', …' : ''}): each needs two moves on the beat, one of them entering or leaving` });
}
