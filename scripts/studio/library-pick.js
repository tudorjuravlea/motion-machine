// What a pick from the library writes (edit ops), and the small film its card plays. Pure: Node and the browser.
import { applyEdits, expandAll, freeId, KIT_PARAMS, roundTime } from './ops.js';
import { forFormat } from '../../runtime/kit/schedule.js';
import { numbersIn } from '../check/W-NUMBER.mjs';

/** The settings that differ from the entry's defaults, with what the entry itself fixes (a moment's kind). */
function given(entry, settings = {}) {
  const same = (k, v) => k.startsWith('own.') || entry.settings.some((s) => s.key === k && s.default === v);
  return { ...(entry.params ?? {}), ...Object.fromEntries(Object.entries(settings).filter(([k, v]) => v !== null && v !== undefined && !same(k, v))) };
}

/** The first number in `text` as a counting pattern takes it: { value, params: { fix, prefix, suffix } }, or null. */
export function figureIn(text = '') {
  const [n] = numbersIn(text);
  if (!n) return null;
  const i = text.indexOf(n.text), [, prefix, minus] = /^([\s\S]*?)([-\u2212]?)$/.exec(text.slice(0, i));
  return { value: minus ? -n.value : n.value, params: { fix: Math.min(4, n.decimals), prefix, suffix: text.slice(i + n.text.length) } };
}
const WRITES = ['fix', 'prefix', 'suffix'];   // how a number is written: it stays when the number takes another animation

/** The kit's own settings (`own.…` in scripts/lib/library.mjs) as the story writes them: { speed, motion, main }, undefined where the default applies. */
function ownKeys(entry, settings = {}) {
  const v = (k) => settings[`own.${k}`] ?? entry.settings.find((s) => s.key === `own.${k}`)?.default;
  const motion = { ease: () => ({ ease: v('ease') }), bounce: () => ({ bounce: v('bounce') }), spring: () => ({ spring: { stiffness: v('stiffness'), damping: v('damping') } }) }[v('motion')]?.();
  const repeat = v('until') ? 'until-exit' : v('repeat') > 1 ? Math.round(v('repeat')) : null, main = { ...(v('at') ? { at: v('at') } : {}), ...(repeat ? { repeat } : {}), ...(repeat && v('restS') ? { restS: v('restS') } : {}) };
  return { speed: v('speed') === 1 ? undefined : v('speed'), motion, main: Object.keys(main).length ? main : undefined };
}

/** The same settings read back from an element that wears `entry`. */
export function ownOf(entry, b) {
  const mo = b.motion, { at, repeat, restS } = b.main ?? {}, until = repeat === 'until-exit';
  const all = { speed: b.speed, motion: mo && Object.keys(mo)[0], ease: mo?.ease, bounce: mo?.bounce, stiffness: mo?.spring?.stiffness, damping: mo?.spring?.damping, at, restS, until: until || undefined, repeat: until ? undefined : repeat, dur: typeof b.params?.exit?.dur === 'number' ? b.params.exit.dur : undefined };
  return Object.fromEntries(Object.entries(all).map(([k, v]) => [`own.${k}`, v]).filter(([k, v]) => v !== undefined && entry.settings.some((s) => s.key === k)));
}

/**
 * The edits that use `entry` on a beat (or, for a cut, a camera move or a background, on its scene), as `format` draws it.
 * `settings` are the values chosen; `sound: false` leaves the recommended sound out. Every format: expandAll. `entries`
 * (the library) and `style` say which params the old animation read, so those of the layout stay; without them all go.
 */
export function editsFor(entry, { story, scene, beat, format, settings, sound = true, entries, style }) {
  const sc = (format ? forFormat(story, format) : story).scenes.find((s) => s.id === scene), b = sc.beats[beat], params = given(entry, settings), bag = Object.keys(params).length ? params : null;
  const at = { scene, beat, ...(format ? { format } : {}) }, set = (key, value) => ({ op: 'beat.set', ...at, key, value });
  if (entry.part === 'cut') return [{ op: 'scene.cut', scene, pattern: entry.ref, params: bag }];
  if (entry.part === 'background') return [{ op: 'scene.ground', scene, pattern: entry.ref, params: bag }];
  if (entry.part === 'camera') return [{ op: 'scene.move', scene, ...(format ? { format } : {}), pattern: entry.ref, params: bag }];
  const own = ownKeys(entry, settings), wear = (...keys) => keys.filter((k) => own[k] !== undefined || b[k] !== undefined).map((k) => set(k, own[k] ?? null));
  if (entry.part === 'main') return [set('emphasis', entry.ref), { op: 'beat.param', ...at, key: 'emphasis', value: bag }, ...wear('main')];
  if (entry.part === 'exit') {
    // it starts to leave far enough from the end to be seen leaving
    const out = b.out == null ? [{ op: 'beat.out', ...at, value: roundTime(Math.max(b.at + (sc.duration - b.at) / 2, sc.duration - 0.6)) }] : [];
    const dur = settings?.['own.dur'] ?? (b.params?.instant ? 'standard' : null), leaves = dur === null ? bag : { ...params, dur };   // there from the start, it has no entry to take its length from
    return [set('exit', entry.ref), { op: 'beat.param', ...at, key: 'exit', value: leaves }, ...out];
  }
  if (entry.kind === 'moment' && entry.needs.includes('text') && b.text && !('words' in params)) params.words = b.text;
  const takes = (k) => entry.settings.find((s) => s.key === k), figure = entry.ref.startsWith('data/') && entry.needs.includes('number') && b.value == null ? figureIn(b.text) : null;
  for (const [k, v] of Object.entries(figure?.params ?? {})) if (takes(k) && takes(k).default !== v && settings?.[k] === undefined) params[k] = v;
  const worn = b.fx?.startsWith('style:') ? style?.entrances?.[b.fx.slice(6)] : b.fx, read = entries?.filter((e) => e.ref === worn).flatMap((e) => [...Object.keys(e.params ?? {}), ...e.settings.map((s) => s.key), ...(e.kind === 'moment' ? ['words'] : [])]);
  const old = Object.keys(b.params ?? {}).filter((k) => (k === 'instant' || (!KIT_PARAMS.includes(k) && (!read?.length || read.includes(k)))) && !(k in params) && !(b.value != null && WRITES.includes(k) && takes(k) && settings?.[k] === undefined));   // `instant` would leave the new entry unseen
  const cue = sound && !b.cue && entry.sound[0] && entry.sound[0] !== 'none' ? [set('cue', entry.sound[0])] : [];
  return [set('fx', entry.ref), ...(figure ? [set('value', figure.value)] : []), ...old.map((key) => ({ op: 'beat.param', ...at, key, value: null })), ...Object.entries(params).map(([key, value]) => ({ op: 'beat.param', ...at, key, value })), ...wear('speed', 'motion'), ...cue];
}

/**
 * The edits of one pick: `entry` on every beat of `beats` (their places in `format`), in every format the film has or,
 * with `onlyThis`, in that one. `order` spaces several elements from the earliest: 'forward' | 'reverse' (by `gap`
 * seconds), 'together', or 'keep' their own times. { edits, skipped: [{ format, reason }] } names what lacks the element.
 */
export function useEdits(entry, { story, scene, beats, format, onlyThis = false, order = 'keep', gap = 0.15, settings, sound, entries, style }) {
  const edits = [], skipped = [], seen = new Map();   // format -> [beat]
  if (entry.part === 'cut' || entry.part === 'background') return { edits: editsFor(entry, { story, scene, beat: 0, format, settings }), skipped };
  const key = entry.part === 'camera' ? 'move' : 'beats', raw = story.scenes.find((s) => s.id === scene);
  if (onlyThis && story.formats.length > 1 && !Object.hasOwn(raw.variants?.[format] ?? {}, key)) edits.push({ op: 'scene.variant', scene, format, key, value: key === 'move' ? entry.ref : raw.beats });
  for (const beat of entry.part === 'camera' ? [0] : beats) {
    const probe = entry.part === 'camera' ? { op: 'scene.move', scene, format } : { op: 'beat.set', scene, beat, format };
    const all = onlyThis ? { edits: [probe], skipped: [] } : expandAll(story, probe);
    skipped.push(...all.skipped);
    for (const e of all.edits) seen.set(e.format, [...(seen.get(e.format) ?? []), e.beat ?? 0]);
  }
  for (const [f, list] of seen) {
    for (const beat of list) edits.push(...editsFor(entry, { story, scene, beat, format: f, settings, sound, entries, style }));
    if (order === 'keep' || list.length < 2 || entry.part !== 'entry') continue;
    const sc = (f ? forFormat(story, f) : story).scenes.find((s) => s.id === scene), byTime = [...list].sort((a, b) => sc.beats[a].at - sc.beats[b].at), from = sc.beats[byTime[0]].at;
    if (order === 'reverse') byTime.reverse();
    byTime.forEach((beat, i) => {
      const b = sc.beats[beat], value = roundTime(Math.min(from + (order === 'together' ? 0 : i * gap), (b.out ?? sc.duration) - 0.1));
      if (value !== b.at) edits.push({ op: 'beat.at', scene, beat, ...(f ? { format: f } : {}), value });
    });
  }
  return { edits, skipped };
}

/** A saved animation as an entry of the library, on `entries`: its own name, and its settings as `preset`. Null when the library lacks it. */
export function savedEntry(saved, entries) {
  const e = entries.find((x) => x.id === saved.entry);
  return e ? { ...e, id: `saved:${saved.id}`, name: saved.name, line: `Saved by you, from ${e.name}. ${e.line}`, saved: true, preset: saved.settings } : null;
}

/**
 * The edits that put a sequence's scenes into the film from place `index` on, under free ids and with facts of their
 * own. `pictures` maps its places to files of the film; an element whose place got none is left out, and a scene of nothing else with it.
 */
export function sequenceEdits(sequence, { story, index, pictures = {} }) {
  const edits = [], ids = { scenes: [...story.scenes] }, factIds = new Map();
  let n = Math.max(0, ...(story.facts ?? []).map((f) => Number(f.id.slice(1))));
  for (const f of sequence.facts ?? []) { factIds.set(f.id, `f${++n}`); edits.push({ op: 'fact.add', value: { ...f, id: factIds.get(f.id) } }); }
  const place = (s) => typeof s === 'string' && s.startsWith('assets/saved-'), lacks = (v) => (place(v) ? !pictures[v] : v !== null && typeof v === 'object' && Object.values(v).some(lacks));
  const fill = (v, k) => (place(v) ? pictures[v] : k === 'fact' ? factIds.get(v) : Array.isArray(v) ? v.map((x) => fill(x)) : v !== null && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([key, x]) => [key, fill(x, key)])) : v);
  const kept = (beats) => beats.filter((b) => !lacks(b));
  sequence.scenes.filter((s) => kept(s.beats).length).forEach((s, i) => {
    const id = freeId(ids, s.id), variants = s.variants && Object.fromEntries(Object.entries(s.variants).map(([f, v]) => [f, v.beats ? { ...v, beats: kept(v.beats) } : v]));
    ids.scenes.push({ id });
    edits.push({ op: 'scene.add', index: index + i, value: fill({ ...s, id, beats: kept(s.beats), ...(variants ? { variants } : {}) }) });
  });
  return edits;
}

/** `story` with `edits` made in memory only: a film written by a script, or a deck, can be looked at this way though never edited. */
export function inMemory(story, edits, ctx = {}) {
  const { generator, ...own } = story;
  return { ...applyEdits(JSON.stringify({ ...own, kind: 'film' }), edits, ctx).story, kind: story.kind };
}

const SOON = 0.15, LEAVES = 3;
/**
 * The film a card plays: the person's scene with the entry on it, alone and soon, in silence; for a cut, the
 * scenes on both sides; for a camera move, the whole scene. `window.of` says which part of it to loop.
 */
export function previewStory(entry, { story, scene, beat, format, settings, entries, style }) {
  const made = inMemory(story, editsFor(entry, { story, scene, beat, format, settings, sound: false, entries, style }));
  const { footage, ...rest } = made, flat = forFormat(made, format), i = flat.scenes.findIndex((s) => s.id === scene), quiet = (s) => ({ ...s, say: '', beats: s.beats.map(({ cue, ...b }) => b) });
  const film = (scenes) => ({ ...rest, ...(footage ? { footage } : {}), kind: 'film', formats: [format], audio: {}, scenes: scenes.map(({ cutCue, ...s }) => quiet(s)) });
  const first = (s) => { const { cutParams, position, ...x } = s; return { ...x, cut: 'transitions/hard-cut' }; };
  const still = (s) => ({ ...first(s), duration: 1.2, move: null, beats: s.beats.map(({ out, exit, emphasis, screen, ...b }) => ({ ...b, at: 0, params: { ...(b.params ?? {}), instant: true } })) });
  if (entry.part === 'cut') {
    const s = flat.scenes[i], before = flat.scenes[i - 1], other = before ?? flat.scenes[1] ?? { ...s, id: `${s.id}-next` }, wears = { cut: s.cut, cutParams: s.cutParams };
    const second = { ...still(before ? s : other), ...JSON.parse(JSON.stringify(wears)), duration: 2.4 };
    return { story: film([still(before ? before : s), second]), window: { of: 'cut' } };
  }
  const s = first(flat.scenes[i]);
  if (entry.part === 'camera' || entry.part === 'background') return { story: film([{ ...s, duration: Math.min(s.duration, 5) }]), window: { of: 'scene' } };
  const { out, exit, emphasis, screen, anchor, ...b } = s.beats[beat], alone = { ...b, at: SOON, ...(screen ? { screen } : {}) };
  if (entry.part === 'main') Object.assign(alone, { emphasis, params: { ...(b.params ?? {}), instant: true } });
  if (entry.part === 'exit') Object.assign(alone, { exit, out: LEAVES });
  return { story: film([{ ...s, move: null, duration: entry.part === 'exit' ? 6 : Math.max(8, s.duration) + (b.main?.at ?? 0), beats: [alone] }]), window: { of: { main: 'emphasis', exit: 'exit' }[entry.part] ?? 'enter' } };
}

/** The film a card plays for scenes `ids` once `edits` are made: those scenes alone, in silence, the first without its cut. */
export function scenePreview(story, edits, ids, format) {
  const { footage, ...rest } = inMemory(story, edits), flat = forFormat({ ...rest, ...(footage ? { footage } : {}) }, format);
  const scenes = flat.scenes.filter((s) => ids.includes(s.id)).map(({ cutCue, ...s }, i) => ({ ...s, ...(i ? {} : { cut: 'transitions/hard-cut', cutParams: undefined }), say: '', beats: s.beats.map(({ cue, ...b }) => b) }));
  return { ...rest, ...(footage ? { footage } : {}), kind: 'film', formats: [format], audio: {}, scenes: JSON.parse(JSON.stringify(scenes)) };
}

/** The edit that puts a copy of a scene right after it. */
export function copyScene(story, id) {
  const i = story.scenes.findIndex((s) => s.id === id);
  return { op: 'scene.add', index: i + 1, value: { ...JSON.parse(JSON.stringify(story.scenes[i])), id: freeId(story, id) } };
}

/** The seconds a card loops, from the mounted schedule: { from, to, rest } (`rest`: the frame that stands for it). */
export function windowOf(schedule, of) {
  if (of === 'cut') { const c = schedule.scenes[1]; return { from: Math.max(0, c.start - 0.5), to: Math.min(schedule.duration, c.start + c.cut.d + 0.9), rest: c.start + c.cut.d / 2 }; }
  if (of === 'scene') return { from: 0, to: schedule.duration, rest: schedule.duration / 2 };
  const it = schedule.items.find((x) => !x.parent), p = of === 'enter' ? { start: it.start, d: it.d } : it[of];
  const rest = of === 'enter' ? p.start + p.d : p.start + p.d / 2;
  return { from: Math.max(0, p.start - (of === 'enter' ? 0.15 : 0.5)), to: Math.min(schedule.duration - 0.01, p.start + p.d + (of === 'exit' ? 0.5 : 1.1)), rest };
}
