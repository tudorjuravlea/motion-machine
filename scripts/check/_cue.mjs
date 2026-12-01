// W-CUE's verdict, pure (SPEC §7, §9), so it runs in a browser (the studio). Two judgements:
//   the grid: a cue more than 40 ms from the nearest beat (an end-anchored cue is held at its landing, the picture event it meets);
//   the sound: with the sync lock `mm sound` wrote into out/cues.json, where the rendered cue sits against its picture: a sound
//   leading by more than 45 ms reads early, a struck peak more than 75 ms late reads late, a whoosh apex stays within 45 ms of
//   its cut, a riser ends 250 ms before to 30 ms after its hit and rings no more than 30 ms past its peak. A deviation that one
//   role offset explains is deliberate and named; a beat's `params.cue.soundOk` acknowledges one.
// With locks the evidence also carries `baseline` (./_cue-baseline.mjs): the share of picture events with a sound onset within
// 100 ms beside the same share with the events shifted; evidence only, it warns nothing. A schedule with only a bed cue has no
// cue to place and is a SKIP.
// `getGrid()` returns the beat grid as scripts/sound.mjs loadGrid gives it ({ beats: number[] | null, declared, missing?, unusable?,
// kickShare? }); `getLocks()` the `cues` of out/cues.json or null. Both are called only once the schedule has cues.
// W-CUE.mjs (mm check) passes what it reads from disk; timing.mjs passes ctx.grid.
// With music under the picture (`opts.music`, the story's audio.track) and a usable grid, every scene needs at least two
// sounds on the beat (`ON_BEAT_MIN`): a sound within 40 ms of a beat at the story's tempo (`opts.bpm`), counted where it
// plays (its lock's onset, apex or peak, by its anchor; the picture event without a lock). A scene with fewer reads as
// moving beside the music rather than with it.
import { rule } from '../lib/rule.mjs';
import { DRIFT_S, cueEvents, nearest } from '../lib/cues.mjs';
import { judgeLock } from '../lib/sound-place.mjs';
import { baselineOf } from './_cue-baseline.mjs';

export const ON_BEAT_MIN = 2;

/** Where a cue sounds: its lock's onset, apex or peak by its anchor, else the picture event. */
export function soundAt({ l, pictureS }) {
  const k = l?.lock;
  if (!k) return pictureS;
  const at = k.anchor === 'apex' ? k.apexS : k.anchor === 'peak' ? k.peakS : k.anchor === 'end' ? k.endS : k.onsetS;
  return Number.isFinite(at) ? at : pictureS;
}

/** Per scene, how many cues sound on a beat of `beatS` seconds whose phase is the grid's first beat. */
export function onBeatByScene(schedule, pairs, beatS, phase = 0) {
  const by = new Map((schedule?.scenes ?? []).map((sc) => [sc.id, { scene: sc.id, cues: 0, onBeat: 0 }]));
  for (const p of pairs) {
    const row = by.get(p.c.scene);
    if (!row) continue;
    row.cues++;
    const x = ((soundAt(p) - phase) % beatS + beatS) % beatS;
    if (Math.min(x, beatS - x) <= DRIFT_S + 1e-9) row.onBeat++;
  }
  return [...by.values()];
}

export function cueVerdict(schedule, getGrid, getLocks = () => null, opts = {}) {
  if (schedule?.kind === 'deck') return rule('W-CUE', 'SKIP', { reason: 'deck cues sit on presses, not on a clock with a beat grid' });
  const cues = cueEvents(schedule).filter((c) => c.name !== 'bed');
  if (!cues.length && !cueEvents(schedule).length) return rule('W-CUE', 'SKIP', { reason: 'the schedule has no cues' });
  if (!cues.length) return rule('W-CUE', 'SKIP', { reason: 'the schedule has only a bed cue: no cue to place against the picture or the beat grid' });
  const grid = getGrid();
  if (grid.missing) return rule('W-CUE', 'WARN', { reason: `audio.beats names a file that does not exist: ${grid.missing}`, file: grid.missing });
  const locks = getLocks?.() ?? null;

  // Pair each cue with its lock: the n-th cue of a name with the n-th lock of that name. The lock knows where the sound plays (the gate's own
  // schedule does not load sound modules, so it reads an end-anchored cue at its beat's arrival); without a lock the schedule's picture event stands.
  const seen = new Map(), pairs = cues.map((c) => {
    const k = seen.get(c.name) ?? 0;
    seen.set(c.name, k + 1);
    const l = (locks ?? []).filter((x) => x.lock && x.name === c.name)[k];
    return { c, l: l ?? null, pictureS: l?.lock?.pictureS ?? c.pictureS };
  });

  // the grid
  const useGrid = Boolean(grid.beats) && !grid.unusable;
  const rows = useGrid ? pairs.map(({ c, pictureS }) => {
    const b = nearest(grid.beats, pictureS);
    return { cue: c.name, selector: c.selector, instant: pictureS, nearestBeat: b, driftMs: Math.round((b - pictureS) * 1000) };
  }) : [];
  const bad = rows.filter((r) => Math.abs(r.driftMs) > DRIFT_S * 1000 + 1e-9);

  // the sound
  const sync = [], deliberate = [], acknowledged = [];
  let judged = 0;
  for (const { c, l, pictureS } of pairs) {
    if (!l) continue;
    judged++;
    const j = judgeLock(l.lock, { soundOk: c.params?.soundOk });
    if (j.status === 'issue') sync.push({ cue: c.name, selector: c.selector, instant: pictureS, test: j.test, issue: j.issue });
    else if (j.status === 'deliberate') deliberate.push({ cue: c.name, instant: pictureS, explained: j.explained.text, offsetMs: j.explained.offsetMs });
    else if (j.status === 'acknowledged') acknowledged.push({ cue: c.name, instant: pictureS, reason: j.reason, issue: j.issue });
  }

  if (!useGrid && !judged) {
    return rule('W-CUE', 'SKIP', { reason: grid.unusable
      ? `the beat grid is marked usable: false by the kick check (${grid.kickShare != null ? `${Math.round(grid.kickShare * 100)} %` : 'under half'} of its beats land on a kick): cues are not snapped to it. Do not time anything to it: measure where the track's hits fall (fold its strongest onsets over one beat), then write the grid by arithmetic from that phase`
      : 'no beat grid (audio.beats is null): cues are not snapped' });
  }
  const locked = pairs.filter((p) => p.l && Number.isFinite(p.l.lock?.onsetS));
  const baseline = baselineOf(locked.map((p) => p.pictureS), locked.map((p) => p.l.lock.onsetS))
    ?? { status: 'SKIP', reason: 'no sync locks (run `mm sound`): the sound onsets are not known, so no chance baseline' };
  // the beat: with music, at least two sounds on the beat in every scene
  const beatS = 60 / (Number(opts.bpm) > 0 ? Number(opts.bpm) : 120);
  const scenes = opts.music && useGrid ? onBeatByScene(schedule, pairs, beatS, ((grid.beats[0] % beatS) + beatS) % beatS) : [];
  const offBeat = scenes.filter((r) => r.onBeat < ON_BEAT_MIN);
  const extra = { cues: pairs.length, ...(judged ? { judged } : {}), baseline, ...(deliberate.length ? { deliberate } : {}), ...(acknowledged.length ? { acknowledged } : {}), ...(scenes.length ? { onBeat: scenes } : {}) };
  if (!bad.length && !sync.length && !offBeat.length) {
    return rule('W-CUE', 'PASS', { measured: Math.max(0, ...rows.map((r) => Math.abs(r.driftMs))), threshold: DRIFT_S * 1000, ...extra });
  }
  const parts = [];
  if (bad.length) parts.push(`${bad.length} cue${bad.length > 1 ? 's' : ''} more than ${DRIFT_S * 1000} ms from the nearest beat (before snapping)`);
  if (sync.length) parts.push(`${sync.length} sound${sync.length > 1 ? 's' : ''} off the picture: ${sync.map((s) => `${s.cue} at ${s.instant.toFixed(3)} s: ${s.issue}`).join('; ')}`);
  if (offBeat.length) parts.push(`${offBeat.length} scene${offBeat.length > 1 ? 's' : ''} with fewer than ${ON_BEAT_MIN} sounds on the beat while the music plays: ${offBeat.map((r) => `${r.scene} (${r.onBeat} of ${r.cues})`).join(', ')}`);
  const firstOff = offBeat.length ? (schedule.scenes ?? []).find((sc) => sc.id === offBeat[0].scene) : null;
  const first = bad.length ? bad.reduce((a, r) => (Math.abs(r.driftMs) > Math.abs(a.driftMs) ? r : a)) : sync.length ? sync[0] : { selector: `[data-scene="${offBeat[0].scene}"]`, instant: firstOff?.start ?? 0 };
  return rule('W-CUE', 'WARN', {
    selector: first.selector, instant: first.instant, measured: bad.length ? Math.abs(first.driftMs) : null, threshold: DRIFT_S * 1000,
    reason: parts.join('; '), ...(bad.length ? { drifts: bad } : {}), ...(sync.length ? { sync } : {}), ...extra,
  });
}
