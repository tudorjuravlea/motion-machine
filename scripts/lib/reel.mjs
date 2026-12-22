// The pure parts of `mm reel` (scripts/reel.mjs): which proposed cuts are approved without asking, where the plan's
// inserts fall on the reel's clock (`planScenes`), and the story the reel is written as (`reelStory`). The plan file's
// own checks, and the film a plan names, are scripts/lib/reel-plan.mjs.

/** The script that writes a reel's story: the studio opens such a story read-only. */
export const GENERATOR = 'scripts/reel.mjs';
/** A cut of at least this confidence is approved on its own. */
export const APPROVE_MIN = 0.75;
/** The kind of cut where the speaker says out loud to drop an attempt. */
export const SPOKEN_EDIT = 'spoken-edit';

/**
 * The proposal as an approved-cuts file (the same document, `approved` true or false on every cut). A cut is approved
 * when its confidence is at least `min`, except one flagged a judgement call: that is approved only when the speaker
 * said to drop it. Everything else is left in (`approved: false`), for the person to look at. Pure; `proposed` is not changed.
 */
export function approveCuts(proposed, { min = APPROVE_MIN } = {}) {
  const ok = (c) => (c.judgement ? c.kind === SPOKEN_EDIT : c.confidence >= min);
  return { ...proposed, status: 'approved', cuts: proposed.cuts.map((c) => ({ ...c, approved: ok(c) })) };
}

/** The transitions that hold up over running footage; a plan's `cut` is one of these. */
export const SAFE_CUTS = ['transitions/hard-cut', 'transitions/crossfade', 'transitions/blur-crossfade', 'transitions/wipe', 'transitions/iris', 'transitions/color-dip', 'transitions/cover'];
/** An insert starts this many seconds before the first word of the phrase it is placed by (never before 0). */
export const LEAD = 0.3;
/** The least an insert lasts, seconds. */
export const MIN_INSERT = 1.2;
/** The most a scene lasts (the story schema's), seconds. */
export const SCENE_MAX = 60;
/** The hook headline stays this long, seconds, unless the first insert comes sooner. */
export const HOOK_S = 2.5;
const EARLY = 2;

const r3 = (x) => Math.round(x * 1000) / 1000;
const sec = (x) => `${r3(x)} s`;
const tokens = (text) => String(text ?? '').toLowerCase().split(/\s+/).map((t) => t.replace(/[^\p{L}\p{N}]/gu, '')).filter(Boolean);

/** Edit distance between two strings (the nearest-match ranking of a phrase that is not found). */
function distance(a, b) {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = row;
  }
  return prev[b.length];
}

/** The insert's name in a message: its number in the plan, its kind and where it was asked to start. */
const labelOf = (ins, k) => `insert ${k + 1} (${ins.show}, ${typeof ins.at === 'string' ? JSON.stringify(ins.at) : sec(ins.at)})`;

/**
 * The words of a recording, as phrases can be found in them: `ws` the words ({ at, end, t } with `t` the word's letters and
 * digits, lower case) and `find(label, phrase, nth, from)` the first and last word of a phrase said as spoken (case and punctuation
 * ignored), the `nth` time it is said when it is said more than once. A phrase that is not there, or is there more than once with no `nth`,
 * throws an Error that names the nearest matches or the times. Shared by the reel's plan and the format's `at`.
 */
export function phraseIndex(words = []) {
  const ws = words.map((w) => ({ at: w.at ?? w.start, end: w.end, t: tokens(w.text).join('') })).filter((w) => w.t && Number.isFinite(w.at));
  const fail = (m) => { throw new Error(m); };
  const hits = (phrase) => {
    const want = tokens(phrase);
    const out = [];
    for (let i = 0; i + want.length <= ws.length; i++) if (want.every((t, j) => ws[i + j].t === t)) out.push(i);
    return { want, out };
  };
  const nearest = (want) => {
    const n = Math.max(1, want.length), key = want.join(' ');
    const rows = [];
    for (let i = 0; i + n <= ws.length; i++) { const text = ws.slice(i, i + n).map((w) => w.t).join(' '); rows.push({ text, at: ws[i].at, d: distance(key, text) / Math.max(key.length, text.length, 1) }); }
    return rows.sort((a, b) => a.d - b.d || a.at - b.at).slice(0, 3).map((r) => `"${r.text}" at ${sec(r.at)}`).join(', ');
  };
  const find = (label, phrase, nth, from = 0) => {
    const { want, out } = hits(phrase);
    const rest = out.filter((i) => i >= from);
    if (!want.length) fail(`${label}: "${phrase}" has no words in it`);
    if (!rest.length) {
      if (from > 0) fail(`${label}: "${phrase}" is not said after the insert starts`);
      fail(`${label}: "${phrase}" is not in the words${ws.length ? `; nearest: ${nearest(want)}` : ''}`);
    }
    if (rest.length > 1 && nth == null) fail(`${label}: "${phrase}" is said ${rest.length} times (at ${rest.map((i) => sec(ws[i].at)).join(', ')}); say which with "nth": 1 to ${rest.length}`);
    const pick = nth ?? 1;
    if (pick > rest.length) fail(`${label}: "${phrase}" is said ${rest.length} time${rest.length === 1 ? '' : 's'}, so nth ${pick} is not there`);
    const i = rest[pick - 1];
    return { first: i, last: i + want.length - 1 };
  };
  return { ws, find };
}

/**
 * Where the scenes of a reel fall on its clock. `plan` is a reel plan (contracts/reel-plan.schema.json) or null; `words`
 * the cut recording's words ({ text, at | start, end }, seconds on the reel's clock); `duration` the reel's length;
 * `clips` the footage's picture clips (`edit.picture`: { start } in output frames); `fps` the frame rate; `filmLengths[k]`
 * the seconds a film insert k has to show from its `from`. Every scene starts and ends on a frame: the reel's frames are
 * shared out so they add up exactly, and a scene's start in seconds is never after its frame. A talking stretch over `cap`
 * seconds is split at the clip seam nearest its middle, else at a word gap, else in the middle.
 * @returns {{ scenes: object[], notes: string[], hook: string|null, fps: number }} each scene: { id, kind: talk|panel|full|film,
 * start, duration, startFrame, frames, insert (the plan's insert or null), index (its place in the plan), flip (talk only: the
 * punch count is turned over) }. Throws an Error with a plain message for a plan that cannot be placed.
 */
export function planScenes({ plan, words = [], duration, clips = [], fps = 30, filmLengths = [], cap = SCENE_MAX }) {
  const total = Math.round(duration * fps), endMs = Math.round(duration * 1000);
  const { ws, find } = phraseIndex(words);
  const notes = [];
  const fail = (m) => { throw new Error(m); };
  const frame = (s) => Math.round(s * fps);

  // 1. each insert on the clock, in frames
  const inserts = (plan?.inserts ?? []).map((ins, k) => {
    const label = labelOf(ins, k);
    if (ins.for != null && ins.until != null) fail(`${label}: gives both "for" and "until"; give "for" or "until", not both`);
    if (ins.for == null && ins.until == null) fail(`${label}: needs "for" or "until"`);
    let start, first = null;
    if (typeof ins.at === 'string') { const f = find(label, ins.at, ins.nth); first = f.first; start = Math.max(0, ws[f.first].at - LEAD); }
    else if (Number.isFinite(ins.at) && ins.at >= 0) start = ins.at;
    else fail(`${label}: "at" is a number of seconds from 0, or words as spoken`);
    if (start >= duration - 1e-9 || frame(start) >= total) fail(`${label}: starts at ${sec(start)}, at or after the end of the reel (${sec(duration)})`);
    let len;
    if (ins.for != null) len = ins.for;
    else {
      const from = first ?? Math.max(0, ws.findIndex((w) => w.at >= start - 1e-9));
      len = ws[find(label, ins.until, undefined, from).last].end - start;
    }
    if (ins.show === 'film' && filmLengths[k] != null && filmLengths[k] < len - 1e-9) {
      if (filmLengths[k] < MIN_INSERT - 1e-9) fail(`${label}: the film has ${sec(filmLengths[k])} after its start; an insert lasts at least ${MIN_INSERT} s`);
      notes.push(`${label}: the film has ${sec(filmLengths[k])} after its start, so the insert is shortened from ${sec(len)} to ${sec(filmLengths[k])}`);
      len = filmLengths[k];
    }
    let a = frame(start), b = Math.max(a, frame(start + len));
    if (b > total) { b = total; notes.push(`${label} runs past the end of the reel; it is trimmed to ${sec((b - a) / fps)}`); }
    if ((b - a) / fps < MIN_INSERT - 1e-9) fail(`${label} lasts ${sec((b - a) / fps)}; an insert lasts at least ${MIN_INSERT} s`);
    if ((b - a) / fps > cap + 1e-9) fail(`${label} lasts ${sec((b - a) / fps)}; a scene lasts at most ${cap} s`);
    for (const beat of ins.beats ?? []) if (beat.at >= (b - a) / fps - 1e-9) fail(`${label}: its beat for "${beat.slot}" arrives at ${sec(beat.at)} but the insert lasts ${sec((b - a) / fps)}`);
    if (ins.show === 'panel') notes.push(`${label} makes the speaker smaller; in an upright film a full or film insert reads better: the graphic takes the whole screen while the voice goes on`);
    if (start < EARLY) notes.push(`${label} starts in the first ${EARLY} s, before the speaker is established; the film opens better on the speaker`);
    return { ins, k, a, b };
  }).sort((p, q) => p.a - q.a || p.k - q.k);
  inserts.forEach((cur, i) => {
    const prev = inserts[i - 1];
    if (prev && cur.a < prev.b) fail(`${labelOf(cur.ins, cur.k)} starts before insert ${prev.k + 1} (${prev.ins.show}, ${sec(prev.a / fps)} to ${sec(prev.b / fps)}) ends`);
  });
  const hook = typeof plan?.hook === 'string' && plan.hook.trim() ? plan.hook.trim() : null;
  if (hook && inserts[0]?.a === 0) fail(`the hook needs the speaker on the first frame; the first insert starts at 0 s`);

  // 2. the talking stretches between them, split under the cap
  const capFrames = Math.floor(cap * fps + 1e-6);
  const seams = clips.map((c) => c.start).filter((s) => s > 0);
  const gaps = ws.slice(0, -1).map((w, i) => ({ at: (w.end + ws[i + 1].at) / 2, open: ws[i + 1].at > w.end })).filter((g) => g.open).map((g) => frame(g.at));
  const split = (a, b) => {
    if (b - a <= capFrames) return [[a, b]];
    const mid = (a + b) / 2, near = (list) => list.filter((f) => f > a && f < b).sort((p, q) => Math.abs(p - mid) - Math.abs(q - mid))[0];
    const at = near(seams) ?? near(gaps) ?? Math.round(mid);
    return [...split(a, at), ...split(at, b)];
  };
  const parts = [];
  let cursor = 0;
  for (const { ins, k, a, b } of inserts) {
    if (a > cursor) for (const [x, y] of split(cursor, a)) parts.push({ kind: 'talk', a: x, b: y });
    parts.push({ kind: ins.show, a, b, insert: ins, index: k });
    cursor = b;
  }
  if (cursor < total) for (const [x, y] of split(cursor, total)) parts.push({ kind: 'talk', a: x, b: y });

  // 3. ids, times, and which talking scenes turn the punch count over
  const ms = (f) => (f >= total ? endMs : Math.floor((f * 1000) / fps + 1e-6));
  const count = {};
  const clipAt = (f) => clips.reduce((n, c, j) => (c.start <= f ? j : n), 0);
  let flip = false, last = null, after = false;
  const scenes = parts.map((p) => {
    count[p.kind] = (count[p.kind] ?? 0) + 1;
    const scene = { id: `${p.kind}-${count[p.kind]}`, kind: p.kind, start: ms(p.a) / 1000, duration: (ms(p.b) - ms(p.a)) / 1000, startFrame: p.a, frames: p.b - p.a, insert: p.insert ?? null, index: p.index ?? null };
    if (p.kind !== 'talk') { after = true; return scene; }
    if (after && last != null && (clipAt(p.a) + (flip ? 1 : 0)) % 2 === last) flip = !flip;
    after = false;
    last = (clipAt(p.b - 1) + (flip ? 1 : 0)) % 2;
    return { ...scene, flip };
  });
  if (hook && scenes[0]?.kind !== 'talk') fail('the hook needs the speaker on the first frame');
  return { scenes, notes, hook, fps };
}

const SAY = {
  talk: 'The speaker fills the frame, every other clip a little closer to hide the cuts, and the words light up as they are said.',
  panel: 'The speaker steps aside and a tile sits beside them while the voice goes on and the words stay lit.',
  full: 'A graphic fills the frame while the voice goes on, then the speaker returns.',
  film: 'A rendered film fills the frame while the voice goes on, then the speaker returns.',
};
const CAPTION = { at: 0, slot: 'caption', fx: 'text/caption-karaoke', params: { mode: 'words', group: 3 } };

/** One planned scene as a story scene (`mm reel --format` takes each as the override of a format's part). */
export function sceneOf(s, { hook }) {
  const ins = s.insert, base = { id: s.id, duration: s.duration };
  if (s.kind === 'talk' || s.kind === 'panel') {
    const talk = s.kind === 'talk';
    const beats = [];
    if (talk && hook && s.id === 'talk-1') beats.push({ at: 0, slot: 'headline', fx: 'entrances/fade', text: hook, params: { instant: true }, ...(s.duration > HOOK_S + 0.3 ? { out: HOOK_S, exit: 'exits/fade-out' } : {}) });
    if (!talk) {
      const t = ins.tile ?? {};
      beats.push({ at: 0, slot: 'panel', fx: t.fx ?? 'data/stat-tile', ...(t.text != null ? { text: t.text } : {}), ...(t.value != null ? { value: t.value } : {}), ...(t.fact ? { fact: t.fact } : {}), ...(t.asset ? { asset: t.asset } : {}), ...(t.params ? { params: t.params } : {}) });
      if (ins.headline) beats.push({ at: 0, slot: 'headline', fx: 'entrances/fade', text: ins.headline });
    }
    beats.push(CAPTION);
    return {
      ...base, layout: 'layouts/talking-full', cut: talk ? 'transitions/hard-cut' : ins.cut ?? 'transitions/hard-cut', ...(talk ? {} : { frame: ins.frame ?? 'side' }),
      move: talk ? 'moves/punch' : null, ...(talk ? { moveParams: { scale: 1.06, count: 'film', ...(s.flip ? { flip: true } : {}) } } : {}),
      beats, say: ins?.say ?? SAY[s.kind],
    };
  }
  if (s.kind === 'full') return { ...base, layout: ins.layout, cut: ins.cut ?? 'transitions/hard-cut', move: ins.move ?? null, ...(ins.moveParams ? { moveParams: ins.moveParams } : {}), beats: ins.beats, say: ins.say ?? SAY.full };
  return {
    ...base, layout: 'layouts/media', cut: ins.cut ?? 'transitions/hard-cut', move: null,
    beats: [{ at: 0, slot: 'film', fx: 'entrances/fade', asset: `assets/${s.id}/`, params: { instant: true, fit: ins.fit ?? 'cover' } }], say: ins.say ?? SAY.film,
  };
}

/**
 * The reel's story: scenes of the speaker full frame, punched in on every other clip of the film, with the words lit as they are said,
 * and the plan's inserts between them. `planned` is `planScenes`'s answer; without it the reel is planned here from `words`, `clips`
 * and `fps` with no plan (one talking scene, or several when the recording is over a scene's 60 s). `music`
 * ({ track, bpm, beats }) puts music under the voice; its grid, when it has one, is the music's. Pure.
 */
export function reelStory({ id, title, language, asset, duration, platform, music = null, planned = null, words = [], clips = [], fps = 30 }) {
  const { scenes, hook } = planned ?? planScenes({ plan: null, words, duration, clips, fps });
  return {
    id, kind: 'film', generator: GENERATOR, formats: ['9x16'], platform, title, language, facts: [],
    audio: { track: `assets/${asset}/voice.wav`, bpm: music?.bpm ?? null, beats: music?.beats ?? null, ...(music ? { music: { track: music.track } } : {}) },
    footage: { asset: `assets/${asset}/` },
    scenes: scenes.map((s) => sceneOf(s, { hook })),
    cta: { text: title, url: '' },
  };
}

/** One line per insert for the report: its scene, where it starts, how long it lasts and what it shows. Pure. */
export function insertLines(scenes) {
  return scenes.filter((s) => s.kind !== 'talk').map((s) => {
    const ins = s.insert;
    const what = s.kind === 'panel' ? `${ins.tile?.text ? `tile "${ins.tile.text}"` : `a ${ins.tile?.fx ?? 'data/stat-tile'}`} beside the speaker (${typeof ins.frame === 'object' && ins.frame ? ins.frame.mode ?? 'side' : ins.frame ?? 'side'})`
      : s.kind === 'full' ? `${ins.layout}${ins.beats?.find((b) => b.text)?.text ? ` "${ins.beats.find((b) => b.text).text}"` : ''}, no speaker`
        : `${ins.film} from ${r3(ins.from ?? 0)} s, ${ins.fit ?? 'cover'}, no speaker`;
    return `insert ${s.id}: ${sec(s.start)} for ${sec(s.duration)}: ${what}`;
  });
}
