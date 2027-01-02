// scripts/studio/ops.js: typed edit ops on a raw story. An op
// validates against the story and its pattern's params, then compiles to a JSON patch plus the
// inverse ops that undo it, so undo is an ordinary edit. Scenes are addressed by id, beats by index
// (in the variant's beats when the op's format names a variant that has beats); `story.formats` sets
// the formats the piece ships (removing one leaves the scenes' variants for it in place); `audio.sample` maps a
// cue to a sound file of the piece in `audio.samples` (null removes it). Generated stories
// and decks refuse every edit. A caller that injects `ctx.validate` (the story schema) gets every
// edit refused that would leave an invalid story; a caller applying an inverse passes
// `ctx.inverse`, so the exact old values go back unrounded and unchecked against today's patterns.
// Pure: no node: module, no package; runs in Node and the browser.
import { easeIssues } from '../../runtime/kit/ease.js';
import { applyPatchText, applyPatchValue, parseRanges, badJSON, rawAt, sameJSON } from './json-splice.js';

/** A time as a story stores it: to 0.01 s, never float noise or -0. */
export const roundTime = (t) => Math.round(t * 100) / 100 + 0;

export class EditRefused extends Error {
  constructor({ code, reason, hint }, index) {
    super(`${code}: ${reason}`);
    this.name = 'EditRefused';
    Object.assign(this, { code, reason, hint, index });
  }
}

// each op's members besides op and scene: exactly the edit-ops contract's. `raw` (on ops that write
// a value) is that value's JSON text; inverses carry it so that undo restores the original bytes.
const MEMBERS = {
  'scene.duration': ['value', 'raw'],
  'scene.order': ['index'],
  'scene.cut': ['pattern', 'params', 'before', 'raw'],
  'scene.move': ['pattern', 'params', 'format', 'before', 'raw'],
  'scene.ground': ['pattern', 'params', 'before', 'raw'],
  'scene.say': ['value', 'format', 'raw'],
  'beat.at': ['beat', 'value', 'format', 'raw'],
  'beat.out': ['beat', 'value', 'format', 'before', 'raw'],
  'beat.set': ['beat', 'key', 'value', 'format', 'before', 'raw'],
  'beat.param': ['beat', 'key', 'value', 'format', 'before', 'raw'],
  'beat.add': ['beat', 'index', 'format', 'raw'],
  'beat.remove': ['beat', 'format'],
  'scene.add': ['index', 'value', 'raw'],
  'scene.remove': [],
  'scene.layout': ['layout', 'slots', 'format'],
  'scene.variant': ['format', 'key', 'value', 'before', 'raw'],
  'fact.add': ['value', 'index', 'raw'],
  'fact.remove': ['id', 'whole'],
  'story.formats': ['value', 'raw'],
  'audio.sample': ['cue', 'value', 'raw'],
};
// ops on the story itself, addressed to no scene
const STORY_OPS = ['story.formats', 'audio.sample', 'scene.add', 'fact.add', 'fact.remove'];
const VARIANT_KEYS = ['layout', 'move', 'moveParams', 'beats', 'say'];
const SCENE_ID = /^[a-z][a-z0-9-]{0,40}$/;
const OPS = Object.keys(MEMBERS);
const FORMATS = ['9x16', '1x1', '4x5', '16x9'];
// a beat's keys: the type and the shape each takes (the story schema's, restated without Ajv so the
// module stays browser-safe; ctx.validate is the backstop). beat.set and beat.add both check by it.
const within = (a, b) => (x) => typeof x === 'number' && x >= a && x <= b;
const only = (v, rules) => Object.keys(v).length > 0 && Object.entries(v).every(([k, x]) => Object.hasOwn(rules, k) && rules[k](x));
const DURATIONS = ['quick', 'standard', 'slow', 'hold'], EASES = ['enter', 'exit', 'move'];
const KEY = {
  text: ['string', (v) => v.length <= 400, 'at most 400 characters'],
  fx: ['string', (v) => /^((entrances|text|data|devices|3d|ui)\/[a-z][a-z0-9-]*|style:(headline|body|figure|plate))$/.test(v), 'an entrance pattern (entrances/, text/, data/, devices/, 3d/, ui/) or style:headline|body|figure|plate'],
  cue: ['string', (v) => /^[a-z][a-z0-9-]{0,30}$/.test(v), 'a cue name: a folder of patterns/sound/ (lower-case letters, digits and hyphens)'],
  emphasis: ['string', (v) => /^emphasis\/[a-z][a-z0-9-]*$/.test(v), 'an emphasis/<name> pattern'],
  exit: ['string', (v) => /^(exits\/[a-z][a-z0-9-]*|reverse)$/.test(v), 'an exits/<name> pattern, or "reverse" for the entrance played backwards'],
  slot: ['string', (v) => /^[a-z][a-z0-9-]{0,30}$/.test(v), 'a lower-case slot name of the layout'],
  fact: ['string', (v) => /^f[0-9]{1,3}$/.test(v), 'a fact id like f1'],
  value: ['number', () => true, 'a number'],
  asset: ['string', (v) => /^(?!https?:)assets\/[^\s]+$/.test(v), 'a path under assets/'],
  speed: ['number', (v) => v >= 0.25 && v <= 4, 'from 0.25 to 4, 1 is the speed it has'],
  main: ['object', (v) => only(v, { at: within(0, 60), repeat: (x) => x === 'until-exit' || (Number.isInteger(x) && x >= 1 && x <= 20), restS: within(0, 10) }), '{ at: seconds after it lands, repeat: 1 to 20 or "until-exit", restS: 0 to 10 }, at least one of them'],
  motion: ['object', (v) => Object.keys(v).length === 1 && only(v, { ease: (x) => typeof x === 'string' && x.length > 0 && x.length <= 600, bounce: within(0, 0.9), spring: (x) => isBag(x) && isNum(x.stiffness) && isNum(x.damping) && only(x, { stiffness: within(1, 1000), damping: within(1, 200), mass: within(0.1, 10) }) }), 'one of { ease: an easing the kit knows, like back.out }, { bounce: 0 to 0.9 } or { spring: { stiffness: 1 to 1000, damping: 1 to 200, mass } }'],
  step: ['integer', (v) => v >= 0 && v <= 12, 'a press from 0 to 12'],
  until: ['integer', (v) => v >= 2 && v <= 13, 'a press from 2 to 13'],
};
const SET_KEYS = ['text', 'fx', 'cue', 'emphasis', 'exit', 'slot', 'fact', 'value', 'asset', 'speed', 'main', 'motion'];
// params the kit itself reads from a beat, whatever its pattern (runtime/kit/schedule.js, kit.js)
export const KIT_PARAMS = ['instant', 'dur', 'spring', 'each', 'sep', 'stagger', 'exit', 'emphasis', 'cue', 'frame', 'move'];
const BEAT_KEYS = ['at', 'step', 'until', 'out', 'exit', 'slot', 'fx', 'text', 'fact', 'value', 'asset', 'screen', 'params', 'cue', 'emphasis', 'anchor', 'speed', 'main', 'motion'];
const PARAM_KEY = /^[A-Za-z][A-Za-z0-9_-]{0,40}$/;

const no = (code, reason, hint) => ({ code, reason, hint });
const esc = (k) => String(k).replace(/~/g, '~0').replace(/\//g, '~1');
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const isParam = (v) => typeof v === 'string' || isNum(v) || typeof v === 'boolean';
const isBag = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const fxRef = (fx, style) => (typeof fx === 'string' && fx.startsWith('style:') ? style?.entrances?.[fx.slice(6)] : fx);
const parsed = (s) => { try { return JSON.parse(s); } catch { return undefined; } };
/** Whether `raw` is JSON text of the one value `patch` writes (an empty patch writes nothing). */
const fits = (patch, raw) => !patch.length || (patch.length === 1 && (patch[0].op === 'add' || patch[0].op === 'replace') && sameJSON(parsed(raw), patch[0].value));
const twice = (story, id, i) => story.scenes.some((s, k) => k !== i && s.id === id);
const ambiguous = (id) => no('ambiguous-scene', `two scenes are called "${id}"`, `rename one of them in story.json so that each scene id is unique; an edit cannot say which "${id}" it means`);
const sayError = (e) => (typeof e === 'string' ? e : `${e.instancePath || e.path || '/'} ${e.message ?? ''}`.trim());

/** The object that holds a scene's `key` in `format`: the variant when it defines the key, else the scene.
 *  The one variant-routing rule: every op and beatPath go through it. */
function holder(sc, i, key, format) {
  const v = format && Object.hasOwn(sc.variants ?? {}, format) ? sc.variants[format] : null;
  return isBag(v) && Object.hasOwn(v, key) ? [v, `/scenes/${i}/variants/${esc(format)}`] : [sc, `/scenes/${i}`];
}
const beatsOf = (sc, i, format) => holder(sc, i, 'beats', format);

/** The JSON pointer of a beat as the given format draws it; throws EditRefused when two scenes share the id. */
export function beatPath(story, scene, beat, format) {
  const i = story.scenes.findIndex((s) => s.id === scene);
  if (i < 0) return null;
  if (twice(story, scene, i)) throw new EditRefused(ambiguous(scene));
  return `${beatsOf(story.scenes[i], i, format)[1]}/beats/${beat}`;
}

/**
 * Where beat `b` of `from` is in `to`, another format's beats: the same slot, then the same words, in their turn; else, by
 * turn, among those of the slot whose words neither side shares (it was reworded there). -1 when it is not there.
 */
function sameBeat(from, b, to) {
  const mine = from.filter((x) => x.slot === b.slot), there = to.flatMap((x, k) => (x.slot === b.slot ? [k] : []));
  const shared = (text) => mine.some((x) => x.text === text) && there.some((k) => to[k].text === text);
  const like = (text) => (shared(b.text) ? text === b.text : !shared(text));
  return there.filter((k) => like(to[k].text))[mine.filter((x) => like(x.text)).indexOf(b)] ?? -1;
}

/**
 * One edit, as the edits that make it in every format: the base and each variant with its own copy of
 * what the edit writes. The edit addresses the element as its own `format` draws it. `skipped` names
 * the formats that do not have the element.
 */
export function expandAll(story, edit) {
  const key = edit.op.startsWith('beat.') ? 'beats' : { 'scene.move': 'move', 'scene.say': 'say' }[edit.op];
  const i = story.scenes.findIndex((s) => s.id === edit.scene), sc = story.scenes[i];
  const own = key && sc ? Object.keys(sc.variants ?? {}).filter((f) => Object.hasOwn(sc.variants[f], key)) : [];
  if (!own.length) return { edits: [edit], skipped: [] };
  const { format, ...bare } = edit, from = beatsOf(sc, i, format)[0].beats, b = from[edit.beat], edits = [], skipped = [];
  for (const f of [undefined, ...own]) {
    const e = f ? { ...bare, format: f } : { ...bare };
    if (key === 'beats' && edit.op !== 'beat.add') {
      e.beat = b ? sameBeat(from, b, f ? sc.variants[f].beats : sc.beats) : edit.beat;
      if (e.beat < 0) { skipped.push({ format: f ?? 'the shared version', reason: `${f ?? 'the shared version'} has no ${b.text ? `"${b.text}"` : b.slot} in this scene` }); continue; }
    }
    edits.push(e);
  }
  return { edits, skipped };
}

/** Checks a param bag (or one param) against a pattern's params schema; null when it passes. */
function checkParam(ref, meta, key, value) {
  if (!meta) return null;
  const spec = meta.params && Object.hasOwn(meta.params, key) ? meta.params[key] : null;
  if (!spec) return no('unknown-param', `${ref} has no param "${key}"`, `${ref} takes: ${Object.keys(meta.params ?? {}).join(', ') || 'no params'}; the kit also reads ${KIT_PARAMS.join(', ')}`);
  const t = String(spec.type ?? '');
  const choices = /^enum\((.*)\)$/.exec(t)?.[1]?.split('|') ?? (t === 'enum' && Array.isArray(spec.values) ? spec.values : null);
  if (choices) return choices.includes(String(value)) ? null : no('bad-value', `${ref} ${key} cannot be ${JSON.stringify(value)}`, `${key} is one of: ${choices.join('|')}`);
  if ((t === 'number' && !isNum(value)) || (t === 'boolean' && typeof value !== 'boolean') || (t === 'string' && typeof value !== 'string')) {
    return no('bad-type', `${ref} ${key} takes a ${t}, not ${JSON.stringify(value)}`, `give ${key} a ${t} (default ${JSON.stringify(spec.default)})`);
  }
  return null;
}
/** A length the schedule can take: seconds above 0, or a role of the brand. */
const checkDur = (v, what, ctx) => (ctx.inverse || (isNum(v) && v > 0 && v <= 60) || DURATIONS.includes(v) ? null : no('bad-value', `${what} cannot be ${JSON.stringify(v)}`, `give seconds above 0, or one of ${DURATIONS.join(', ')}`));
function checkBag(ref, ctx, bag, what) {
  if (!isBag(bag)) return no('bad-type', `${what} must be an object of params`, 'give an object like { "key": value }, or null to remove it');
  for (const [k, v] of Object.entries(bag)) {
    if (!isParam(v)) return no('bad-type', `${what}.${k} must be a string, number or boolean`, 'params take plain values');
    const r = k === 'dur' ? checkDur(v, `${what}.dur`, ctx) : ctx.patterns ? checkParam(ref, ctx.patterns[ref], k, v) : null;   // dur: the accent's or the exit's own length, the kit's
    if (r) return r;
  }
  return null;
}
function checkRef(v, group, ctx) {
  if (typeof v !== 'string') return no('bad-type', `the pattern must be a string or null`, `give a ${group}/<name> pattern`);
  if (!new RegExp(`^${group}/[a-z][a-z0-9-]*$`).test(v)) return no('bad-value', `"${v}" is not a ${group} pattern`, `use a ${group}/<name> pattern`);
  if (ctx.patterns && !ctx.patterns[v]) return no('bad-value', `no pattern ${v}`, `known: ${Object.keys(ctx.patterns).filter((r) => r.startsWith(`${group}/`)).join(', ')}`);
  return null;
}
/** Checks beat key `k` (a KEY) set to `v`, not null. */
function checkKey(story, ctx, k, v) {
  const [type, ok, shape] = KEY[k], a = type === 'integer' || type === 'object' ? 'an' : 'a';
  if (type === 'integer' ? !Number.isInteger(v) : type === 'object' ? !isBag(v) : typeof v !== type || (type === 'number' && !isNum(v))) return no('bad-type', `${k} must be ${a} ${type}`, `give ${k} ${a} ${type}: ${shape}`);
  if (!ok(v)) return no('bad-value', `${k} cannot be ${JSON.stringify(v)}`, `${k} is ${shape}`);
  if (k === 'motion' && v.ease && !ctx.inverse && !EASES.includes(v.ease) && !Object.hasOwn(ctx.style?.motion?.easings ?? {}, v.ease) && easeIssues(v.ease).some((i) => i.kind === 'unknown')) return no('bad-value', `no easing ${JSON.stringify(v.ease)}`, 'give one the kit knows, like back.out or cubic-bezier(0.2, 0, 0, 1)');
  if (k === 'fact' && !(story.facts ?? []).some((f) => f.id === v)) return no('bad-value', `no fact ${v}`, story.facts?.length ? `the story's facts are: ${story.facts.map((f) => f.id).join(', ')}` : 'the story has no facts; add the fact to facts first');
  if (ctx.patterns && (k === 'fx' || k === 'emphasis' || k === 'exit') && !v.startsWith('style:') && v !== 'reverse' && !ctx.patterns[v]) return no('bad-value', `no pattern ${v}`, 'pick an installed pattern');
  return null;
}
/**
 * Checks param `k` set to `v` (not null) on beat `b` in a scene laid out by `layout`. The kit gives a beat's
 * scalar params to its entrance, its emphasis and its exit, and writes them on the layout (data-p-*), so a key
 * the entrance lacks passes when the emphasis or the exit takes it (checked against that pattern) or the
 * layout lists it (ctx.layoutParams, from the layouts' cards).
 */
function checkBeatParam(b, k, v, ctx, layout = null) {
  if (!PARAM_KEY.test(k)) return no('bad-type', `params.${k} is not a param name`, 'a param name is a letter then letters, digits, _ or -');
  if (k === 'exit' || k === 'emphasis') return checkBag(b[k], ctx, v, `params.${k}`);
  if (!isParam(v)) return no('bad-type', `params.${k} must be a string, number or boolean`, 'params take plain values');
  if (k === 'dur') return checkDur(v, 'params.dur', ctx);
  if (k === 'instant') return typeof v === 'boolean' ? null : no('bad-type', 'instant takes a boolean', 'give true or false');
  if (!ctx.patterns || KIT_PARAMS.includes(k)) return null;
  const ref = fxRef(b.fx, ctx.style);
  const r = checkParam(ref, ref && ctx.patterns[ref], k, v);
  if (r?.code !== 'unknown-param') return r;
  for (const other of [b.emphasis, b.exit]) {
    const meta = typeof other === 'string' ? ctx.patterns[other] : null;
    if (meta?.params && Object.hasOwn(meta.params, k)) return checkParam(other, meta, k, v);
  }
  if (layout && ctx.layoutParams?.[layout]?.includes(k)) return null;
  return r;
}

/** story.formats: a non-empty list of distinct film formats. Removing a format leaves the scenes'
 *  `variants[<format>]` in place (the story schema allows a variant for a format the piece does not
 *  ship): they come back as they were when the format is added again. */
function checkFormats({ value: v, raw }) {
  if (raw !== undefined && typeof raw !== 'string') return no('bad-type', 'raw must be a string of JSON text', 'leave raw out: inverses carry it so that undo restores the original bytes');
  if (!Array.isArray(v)) return no('bad-type', 'formats must be a list of formats', `give a list like ["9x16", "16x9"]: formats are ${FORMATS.join(', ')}`);
  if (!v.length) return no('bad-value', 'a piece ships no formats', 'keep at least one format');
  const unknown = v.find((f) => !FORMATS.includes(f));
  if (unknown !== undefined) return no('bad-value', `${JSON.stringify(unknown)} is not a film format`, `formats are ${FORMATS.join(', ')}`);
  const twiceF = v.find((f, k) => v.indexOf(f) !== k);
  if (twiceF !== undefined) return no('bad-value', `${twiceF} is listed twice`, 'list each format once');
  return null;
}

/** audio.sample: a cue name and a sound file in the piece (the story schema's pattern), or null to unmap the cue. */
function checkSample(story, { cue, value: v, raw }) {
  if (raw !== undefined && typeof raw !== 'string') return no('bad-type', 'raw must be a string of JSON text', 'leave raw out: inverses carry it so that undo restores the original bytes');
  if (typeof cue !== 'string') return no('bad-type', 'cue must be a cue name', 'give the name of a cue under patterns/sound/, like "tick"');
  if (!/^[a-z][a-z0-9-]{0,30}$/.test(cue)) return no('bad-value', `${JSON.stringify(cue.slice(0, 40))} is not a cue name`, 'a cue name is lower-case letters, digits and hyphens, starting with a letter (a folder of patterns/sound/)');
  if (v !== null && typeof v !== 'string') return no('bad-type', 'value must be the path of a sound file in the piece, or null', 'give a path like assets/sounds/door.wav, or null to unmap the cue: it must be a sound file in the piece');
  if (v !== null && /^https?:|\s/.test(v)) return no('bad-value', 'a sample is a sound file in the piece, not an address or a name with spaces', 'copy the file into the piece (mm sound fetch does) and give its path, like assets/sounds/door.wav: a sound file in the piece');
  if (v !== null && !/\.(wav|mp3|m4a|flac|ogg)$/.test(v)) return no('bad-value', `${JSON.stringify(v.slice(0, 60))} is not a sound file the sound system reads`, 'a sound file ends in wav, mp3, m4a, flac or ogg');
  if (!isBag(story.audio)) return no('bad-value', 'the story has no audio member to hold samples', 'a story always has audio; repair story.json');
  return null;
}

/** An id no scene has: `id`, else id-2, id-3… */
export function freeId(story, id) {
  const base = id.replace(/-\d+$/, '').slice(0, 36), has = (x) => story.scenes.some((s) => s.id === x);
  if (!has(id)) return id;
  let n = 2;
  while (has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

const rawBad = (raw) => (raw !== undefined && typeof raw !== 'string' ? no('bad-type', 'raw must be a string of JSON text', 'leave raw out: inverses carry it so that undo restores the original bytes') : null);

/** scene.add: a whole scene with an id of its own. The story schema (ctx.validate) checks the rest. */
function checkSceneAdd(story, { index, value: v, raw }) {
  const n = story.scenes.length, shape = 'give { "id": …, "layout": …, "duration": …, "beats": [ … ] }';
  if (rawBad(raw)) return rawBad(raw);
  if (!isBag(v)) return no('bad-type', 'value must be a scene object', shape);
  if (typeof v.id !== 'string' || !SCENE_ID.test(v.id)) return no('bad-value', 'the scene needs an id', 'an id is lower-case letters, digits and hyphens, starting with a letter');
  if (story.scenes.some((s) => s.id === v.id)) return no('bad-value', `there is a scene "${v.id}" already`, `each scene id is unique: "${freeId(story, v.id)}" is free`);
  if (!Array.isArray(v.beats) || !v.beats.length) return no('bad-value', 'the scene has no beat', shape);
  if (!Number.isInteger(index) || index < 0 || index > n) return no('out-of-range', `no position ${index}`, `index runs 0 to ${n}`);
  return n < 40 ? null : no('bad-value', 'the film already has 40 scenes', 'a film holds at most 40 scenes; remove one first');
}

function checkFactAdd(story, { value: v, index, raw }) {
  const n = story.facts?.length ?? 0;
  if (rawBad(raw)) return rawBad(raw);
  if (!isBag(v)) return no('bad-type', 'value must be a fact', 'give { "id": "f1", "text": …, "source": … }');
  if (!KEY.fact[1](String(v.id))) return no('bad-value', 'the fact needs an id', 'a fact id is f1 to f999');
  if ((story.facts ?? []).some((f) => f.id === v.id)) return no('bad-value', `there is a fact ${v.id} already`, 'give it the next free number');
  for (const k of ['text', 'source']) if (typeof v[k] !== 'string' || !v[k]) return no('bad-value', `the fact needs a ${k}`, 'say what the number is and where it comes from; one that is not measured is a sample: "sample": true');
  return index === undefined || (Number.isInteger(index) && index >= 0 && index <= n) ? null : no('out-of-range', `no position ${index}`, `index runs 0 to ${n}`);
}
function checkFactRemove(story, { id }, ctx) {
  if (!ctx.inverse) return no('bad-value', 'a fact is removed only by undo', 'the facts are the film\'s record: take one out of story.json by hand when nothing cites it');
  return (story.facts ?? []).some((f) => f.id === id) ? null : no('bad-value', `no fact ${id}`, `the story's facts are: ${(story.facts ?? []).map((f) => f.id).join(', ') || 'none'}`);
}

/** The lists of beats drawn on the layout `format` wears, as [beats, pointer]; null when they are not its own. */
function beatsOnLayout(sc, i, format) {
  const at = holder(sc, i, 'layout', format)[1], base = `/scenes/${i}`, vs = Object.entries(sc.variants ?? {});
  if (at !== base) { const [h, p] = beatsOf(sc, i, format); return p === base ? null : [[h.beats, `${p}/beats`]]; }
  if (vs.some(([, v]) => v.layout && !v.beats)) return null;
  return [[sc.beats, `${base}/beats`], ...vs.filter(([, v]) => v.beats && !v.layout).map(([f, v]) => [v.beats, `${base}/variants/${esc(f)}/beats`])];
}
function checkLayout(sc, i, { layout, slots = {}, format }, ctx) {
  const e = checkRef(layout, 'layouts', ctx.layoutSlots ? { patterns: ctx.layoutSlots } : {});
  if (e) return e;
  if (!isBag(slots) || Object.values(slots).some((s) => typeof s !== 'string' || !KEY.slot[1](s))) return no('bad-type', 'slots must map old places to new ones', 'give an object like { "headline": "statement" }');
  const lists = beatsOnLayout(sc, i, format), moved = Object.entries(slots).some(([a, b]) => a !== b);
  if (!lists) return moved ? no('bad-value', 'this layout shares its elements with another format', 'give the format its own elements first (scene.variant beats)') : null;
  // over every format at once: undo sends the places back by the one map
  const used = [...new Set(lists.flatMap(([beats]) => beats.map((b) => b.slot)))], to = used.map((s) => slots[s] ?? s);
  const lost = ctx.inverse ? undefined : used.find((s) => ctx.layoutSlots && !ctx.layoutSlots[layout].includes(slots[s] ?? s));
  if (new Set(to).size !== to.length) return no('bad-value', 'two elements would share a place', 'send each old place to a place of its own');
  if (lost !== undefined) return no('bad-value', `${layout} has no place for "${lost}"`, `its places: ${ctx.layoutSlots[layout].join(', ')}`);
  return null;
}

/** Why `edit` cannot apply to `story` (raw), or null when it can (exactly when compile succeeds). */
export function validateEdit(story, edit, ctx = {}) {
  const r = check(story, edit, ctx.inverse ? { ...ctx, patterns: null } : ctx);
  if (r || (edit.raw === undefined && !ctx.validate)) return r;
  const { patch } = build(story, edit, ctx);
  if (edit.raw !== undefined && !fits(patch, edit.raw)) return no('bad-value', `raw ${JSON.stringify(edit.raw).slice(0, 60)} is not the JSON text of the value this edit writes`, 'leave raw out: inverses carry it so that undo restores the original bytes');
  if (ctx.validate && patch.length) {
    const errors = ctx.validate(applyPatchValue(story, patch));
    if (errors?.length) return no('schema', `the story would not match its schema: ${sayError(errors[0])}`, 'change the edit so that the story stays valid (contracts/story.schema.json)');
  }
  return null;
}

function check(story, edit, ctx) {
  if (!isBag(edit) || !OPS.includes(edit.op)) return no('bad-value', `unknown op ${JSON.stringify(edit?.op)}`, `ops are: ${OPS.join(', ')}`);
  const takes = [...(STORY_OPS.includes(edit.op) ? [] : ['scene']), ...MEMBERS[edit.op]], extra = Object.keys(edit).find((k) => k !== 'op' && !takes.includes(k));
  if (extra) return no('bad-value', `${edit.op} has no "${extra}"`, `remove "${extra}": ${edit.op} takes ${takes.join(', ')}`);
  const bad = badJSON(edit);
  if (bad !== null) return no('bad-value', `${bad.slice(1)} is not a JSON value`, 'give plain JSON values (no undefined, NaN, Infinity or functions); leave an optional member out rather than set it to undefined');
  if (story.generator && !ctx.allowGenerated) return no('generated', `this story is written by ${story.generator}`, `edit the input of ${story.generator} and re-run it (node ${story.generator}); edits here would be overwritten`);
  if (story.kind === 'deck') return no('deck', 'decks are read-only in the studio', 'edit the deck\'s story.json by hand; the studio edits films and loops');
  if (edit.op === 'story.formats') return checkFormats(edit);
  if (edit.op === 'audio.sample') return checkSample(story, edit);
  if (edit.op === 'scene.add') return checkSceneAdd(story, edit);
  if (edit.op === 'fact.add') return checkFactAdd(story, edit);
  if (edit.op === 'fact.remove') return checkFactRemove(story, edit, ctx);
  if (typeof edit.scene !== 'string') return no('bad-type', 'scene must be a scene id', `scenes: ${story.scenes.map((s) => s.id).join(', ')}`);
  const i = story.scenes.findIndex((s) => s.id === edit.scene);
  if (i < 0) return no('unknown-scene', `no scene "${edit.scene}"`, `scenes: ${story.scenes.map((s) => s.id).join(', ')}`);
  if (twice(story, edit.scene, i)) return ambiguous(edit.scene);
  // any film format may be previewed in the studio: a known one the story does not ship edits
  // the base story, or that format's variant when the scene has one; only an unknown format is refused
  if (edit.format !== undefined && !FORMATS.includes(edit.format)) return no('bad-value', `there is no format ${JSON.stringify(edit.format)}`, `the formats are ${FORMATS.join(', ')}`);
  if (edit.raw !== undefined && typeof edit.raw !== 'string') return no('bad-type', 'raw must be a string of JSON text', 'leave raw out: inverses carry it so that undo restores the original bytes');
  const sc = story.scenes[i], dur = sc.duration, v = edit.value;
  // an inverse writes back the exact value the story held; only a forward edit is rounded
  const rt = (x) => (ctx.inverse ? x : roundTime(x));
  const time = (x, what) => (!isNum(x) ? no('bad-type', `${what} must be a number of seconds`, 'give a number, like 1.25')
    : x < 0 || x > 60 ? no('out-of-range', `${what} ${x} is outside the scene`, `${what} runs 0 to 60 s, and within the scene`) : null);
  const noDur = no('out-of-range', `${sc.id} has no duration`, 'this scene has no duration: add one to it in story.json by hand (every film and loop scene needs one)');
  const outOf = (x, at) => {
    const e = time(x, 'out'); if (e) return e;
    const t = rt(x);
    if (t <= at) return no('out-of-range', `out ${x} is not after the beat's at`, `out must be after ${at} s (the beat's at)`);
    if (t > dur) return no('out-of-range', `out ${x} is past the scene's end`, `out must be at most ${dur} s (the scene's duration)`);
    return null;
  };

  switch (edit.op) {
    case 'scene.duration': {
      if (!isNum(dur)) return noDur;
      if (!isNum(v)) return no('bad-type', 'duration must be a number of seconds', 'give a number, like 1.25');
      if (!(v >= 0.01 && v <= 60)) return no('out-of-range', `a scene lasts 0.01 to 60 s, not ${v}`, 'give a duration from 0.01 to 60 s');
      const d = rt(v);
      const all = [['', sc.beats], ...Object.entries(sc.variants ?? {}).filter(([, x]) => Array.isArray(x.beats)).map(([f, x]) => [` (${f})`, x.beats])];
      const flat = all.flatMap(([f, beats]) => beats.map((b, j) => ({ b, where: `beat ${j}${f}` })));
      const late = flat.filter(({ b }) => b.at >= d), lastAt = Math.max(...flat.map(({ b }) => b.at));
      if (late.length) return no('out-of-range', `${late[0].where} of ${sc.id} arrives at ${late[0].b.at} s`, `make the scene longer than ${lastAt} s (its last arrival), or move those beats earlier first`);
      const left = flat.filter(({ b }) => b.out != null && b.out > d), lastOut = Math.max(...flat.map(({ b }) => b.out ?? 0));
      if (left.length) return no('out-of-range', `${left[0].where} of ${sc.id} leaves at ${left[0].b.out} s`, `make the scene at least ${lastOut} s (its last out), or move those outs earlier first`);
      return null;
    }
    case 'scene.remove':
      return story.scenes.length > 1 ? null : no('bad-value', `${sc.id} is the only scene`, 'a film needs at least one scene; add another before removing this one');
    case 'scene.layout':
      return checkLayout(sc, i, edit, ctx);
    case 'scene.variant':
      if (edit.format === undefined) return no('bad-value', 'format is required', `the formats are ${FORMATS.join(', ')}`);
      if (!VARIANT_KEYS.includes(edit.key)) return no('bad-value', `a format cannot have its own ${JSON.stringify(edit.key)}`, `a format may have its own ${VARIANT_KEYS.join(', ')}`);
      if (edit.key === 'beats' && v !== null && !(Array.isArray(v) && v.length)) return no('bad-type', 'beats must be a list with at least one beat', 'give a copy of the scene\'s beats, or null for none of its own');
      return null;
    case 'scene.order':
      if (!Number.isInteger(edit.index)) return no('bad-type', 'index must be an integer', `index runs 0 to ${story.scenes.length - 1}`);
      if (edit.index < 0 || edit.index >= story.scenes.length) return no('out-of-range', `no position ${edit.index}`, `index runs 0 to ${story.scenes.length - 1}`);
      return null;
    case 'scene.cut':
    case 'scene.ground':
    case 'scene.move': {
      const cut = edit.op === 'scene.cut', [group, pkey] = { 'scene.cut': ['transitions', 'cutParams'], 'scene.ground': ['grounds', 'groundParams'], 'scene.move': ['moves', 'moveParams'] }[edit.op], flat = group === 'grounds' && edit.pattern === 'none';
      if (edit.pattern === undefined) return no('bad-type', 'pattern is required (null for none)', `give a ${group}/<name> pattern${cut ? ', or null when the scene has a position' : ' or null'}`);
      if (edit.pattern !== null && !flat) { const e = checkRef(edit.pattern, group, ctx); if (e) return e; }
      else if (cut && !sc.position) return no('bad-value', `${sc.id} would have neither a cut nor a position`, 'a scene arrives by its cut or its position; give it a position first, or pick another cut');
      if (edit.params != null) {
        // with no cut the scene arrives by its position, which each style resolves differently, and
        // with no move the params wait: neither can be checked against one pattern
        return checkBag(edit.pattern, edit.pattern && !flat ? ctx : {}, edit.params, pkey);
      }
      return null;
    }
    case 'scene.say':
      if (typeof v !== 'string') return no('bad-type', 'say must be a string', 'give the narration as text');
      return v.length <= 1200 ? null : no('bad-value', 'say is at most 1200 characters', 'shorten the narration');
  }

  // beat ops
  const [h] = beatsOf(sc, i, edit.format), beats = h.beats, n = beats.length;
  const where = `${sc.id} has ${n} beats here: use 0 to ${n - 1}`;
  if (edit.op === 'beat.add') {
    const b = edit.beat;
    if (!isBag(b)) return no('bad-type', 'beat must be a beat object', 'give { "at": …, "slot": …, "fx": … }');
    const extraKey = Object.keys(b).find((k) => !BEAT_KEYS.includes(k));
    if (extraKey) return no('bad-value', `a beat has no "${extraKey}"`, `beat keys: ${BEAT_KEYS.join(', ')}`);
    if (n >= 24) return no('bad-value', `${sc.id} already has 24 beats`, 'a scene holds at most 24 beats; split the scene');
    if (edit.index !== undefined && (!Number.isInteger(edit.index) || edit.index < 0 || edit.index > n)) return no('out-of-range', `no position ${edit.index}`, `index runs 0 to ${n}`);
    if (!isNum(dur)) return noDur;
    const e = time(b.at, 'at'); if (e) return e;
    if (rt(b.at) >= dur) return no('out-of-range', `at ${b.at} is outside the scene`, `at must be from 0 to below ${dur} s (the scene's duration)`);
    for (const k of ['slot', 'fx']) if (b[k] === undefined) return no('bad-value', `the beat needs a ${k}`, KEY[k][2]);
    for (const [k, x] of Object.entries(b)) {
      const r = k === 'out' ? outOf(x, rt(b.at)) : Object.hasOwn(KEY, k) ? checkKey(story, ctx, k, x) : null;
      if (r) return r;
    }
    if (b.params !== undefined) {
      if (!isBag(b.params)) return no('bad-type', 'params must be an object of params', 'give an object like { "side": "left" }');
      for (const [k, x] of Object.entries(b.params)) { const r = checkBeatParam(b, k, x, ctx, sc.layout); if (r) return r; }
    }
    if (b.screen !== undefined && !(Array.isArray(b.screen) && b.screen.length <= 24)) return no('bad-type', 'screen must be an array of screen actions', 'give an array of at most 24 actions like { "do": "screen/tap" }');
    return null;
  }
  if (!Number.isInteger(edit.beat)) return no('bad-type', 'beat must be an index', where);
  if (edit.beat < 0 || edit.beat >= n) return no('unknown-beat', `no beat ${edit.beat} in ${sc.id}`, where);
  const b = beats[edit.beat];
  switch (edit.op) {
    case 'beat.remove':
      return n > 1 ? null : no('bad-value', `${sc.id} has only this beat`, 'a scene needs at least one beat; add another before removing this one');
    case 'beat.at': {
      const e = time(v, 'at'); if (e) return e;
      if (!isNum(dur)) return noDur;
      const t = rt(v);
      if (t >= dur) return no('out-of-range', `at ${v} is outside the scene`, `at must be from 0 to below ${dur} s (the scene's duration)`);
      if (b.out != null && t >= b.out) return no('out-of-range', `at ${v} is not before the beat's out (${b.out} s)`, `keep at below ${b.out} s, or move out first`);
      return null;
    }
    case 'beat.out':
      if (v === null) return null;
      return isNum(dur) ? outOf(v, b.at) : noDur;
    case 'beat.set':
      if (!SET_KEYS.includes(edit.key)) return no('bad-value', `beat.set cannot set ${JSON.stringify(edit.key)}`, `keys: ${SET_KEYS.join(', ')}; at, out and params have their own ops`);
      if (v === null) return edit.key === 'fx' || edit.key === 'slot' ? no('bad-value', `${edit.key} cannot be removed`, `every beat has a slot and an fx; set another ${edit.key} instead`) : null;
      return checkKey(story, ctx, edit.key, v);
    case 'beat.param':
      if (typeof edit.key !== 'string' || !PARAM_KEY.test(edit.key)) return no('bad-type', 'key must be a param name', 'give the param\'s name, like "side"');
      return v === null ? null : checkBeatParam(b, edit.key, v, ctx, sc.layout);
  }
  return null;
}

/** Patch ops that set `obj[key]` at `ptr` to `v`: undefined removes it, and so does null unless `keepNull`. */
function setMember(ptr, obj, key, v, before, keepNull = false) {
  const p = `${ptr}/${esc(key)}`, has = Object.hasOwn(obj, key);
  if (v === undefined || (v === null && !keepNull)) return has ? [{ op: 'remove', path: p }] : [];
  if (has) return same(obj[key], v) ? [] : [{ op: 'replace', path: p, value: v }];
  return [{ op: 'add', path: p, value: v, ...(before != null ? { before } : {}) }];
}
/** The key after `key` in `obj`, skipping keys this op removes too: where an inverse puts it back. */
const nextKey = (obj, key, gone = []) => { const ks = Object.keys(obj); return ks.slice(ks.indexOf(key) + 1).find((k) => !gone.includes(k)); };
const withBefore = (inv, b) => (b != null ? { ...inv, before: b } : inv);

/** `{ patch, inverse }` for an edit validateEdit accepts. */
function build(story, edit, ctx) {
  if (edit.op === 'story.formats') {
    // a forward edit writes the canonical order; an inverse, the exact old list
    const value = ctx.inverse ? edit.value : FORMATS.filter((f) => edit.value.includes(f));
    return { patch: same(story.formats, value) ? [] : [{ op: 'replace', path: '/formats', value }], inverse: [{ op: 'story.formats', value: story.formats }] };
  }
  if (edit.op === 'audio.sample') {
    // the cue's file, or null; the last file removed takes the empty `samples` object with it, so undo restores the bytes
    const { cue } = edit, samples = story.audio.samples, prev = samples && Object.hasOwn(samples, cue) ? samples[cue] : null;
    let patch;
    if (edit.value === null) patch = prev === null ? [] : Object.keys(samples).length === 1 ? [{ op: 'remove', path: '/audio/samples' }] : [{ op: 'remove', path: `/audio/samples/${esc(cue)}` }];
    else patch = samples ? setMember('/audio/samples', samples, cue, edit.value) : [{ op: 'add', path: '/audio/samples', value: { [cue]: edit.value } }];
    return { patch, inverse: [{ op: 'audio.sample', cue, value: prev }] };
  }
  if (edit.op === 'scene.add') return { patch: [{ op: 'add', path: `/scenes/${edit.index}`, value: edit.value }], inverse: [{ op: 'scene.remove', scene: edit.value.id }] };
  if (edit.op === 'fact.add') {
    const { value } = edit, inv = (whole) => [{ op: 'fact.remove', id: value.id, ...(whole ? { whole } : {}) }];
    return story.facts ? { patch: [{ op: 'add', path: `/facts/${edit.index ?? story.facts.length}`, value }], inverse: inv(false) } : { patch: [{ op: 'add', path: '/facts', value: [value] }], inverse: inv(true) };
  }
  if (edit.op === 'fact.remove') {
    const index = story.facts.findIndex((f) => f.id === edit.id);
    return { patch: [{ op: 'remove', path: edit.whole ? '/facts' : `/facts/${index}` }], inverse: [{ op: 'fact.add', value: story.facts[index], index }] };
  }
  const i = story.scenes.findIndex((s) => s.id === edit.scene), sc = story.scenes[i], base = `/scenes/${i}`;
  const fmt = edit.format !== undefined ? { format: edit.format } : {};
  const rt = (x) => (ctx.inverse ? x : roundTime(x));
  const { op, scene } = edit;
  switch (op) {
    case 'scene.duration':
      return { patch: setMember(base, sc, 'duration', rt(edit.value)), inverse: [{ op, scene, value: sc.duration }] };
    case 'scene.remove':
      return { patch: [{ op: 'remove', path: base }], inverse: [{ op: 'scene.add', index: i, value: sc }] };
    case 'scene.layout': {
      const [h, hp] = holder(sc, i, 'layout', edit.format), slots = edit.slots ?? {}, back = Object.fromEntries(Object.entries(slots).map(([a, b]) => [b, a]));
      const patch = setMember(hp, h, 'layout', edit.layout);
      for (const [beats, p] of beatsOnLayout(sc, i, edit.format) ?? []) beats.forEach((b, j) => patch.push(...setMember(`${p}/${j}`, b, 'slot', slots[b.slot] ?? b.slot)));
      return { patch, inverse: [{ op, scene, layout: h.layout, ...(edit.slots ? { slots: back } : {}), ...fmt }] };
    }
    case 'scene.variant': {
      const { format, key } = edit, vs = sc.variants, v = vs?.[format], vp = `${base}/variants`, old = v && Object.hasOwn(v, key) ? v[key] : null;
      const inv = { op, scene, format, key, value: old };
      // null takes the member away, and with the last one the format's own version and `variants`; `move` may itself be null, so its own null is written by scene.move
      if (edit.value === null) {
        if (!v || !Object.hasOwn(v, key)) return { patch: [], inverse: [inv] };
        const path = Object.keys(v).length > 1 ? `${vp}/${esc(format)}/${key}` : Object.keys(vs).length > 1 ? `${vp}/${esc(format)}` : vp;
        return { patch: [{ op: 'remove', path }], inverse: [withBefore(inv, Object.keys(v).length > 1 ? nextKey(v, key) : Object.keys(vs).length > 1 ? nextKey(vs, format) : nextKey(sc, 'variants'))] };
      }
      const at = edit.before != null ? { before: edit.before } : {};
      if (v) return { patch: setMember(`${vp}/${esc(format)}`, v, key, edit.value, edit.before), inverse: [inv] };
      if (vs) return { patch: [{ op: 'add', path: `${vp}/${esc(format)}`, value: { [key]: edit.value }, ...at }], inverse: [inv] };
      return { patch: [{ op: 'add', path: vp, value: { [format]: { [key]: edit.value } }, ...at }], inverse: [inv] };
    }
    case 'scene.order':
      return { patch: edit.index === i ? [] : [{ op: 'move', from: base, path: `/scenes/${edit.index}` }], inverse: [{ op, scene, index: i }] };
    case 'scene.cut':
    case 'scene.ground':
    case 'scene.move': {
      const [key, pkey] = { 'scene.cut': ['cut', 'cutParams'], 'scene.ground': ['ground', 'groundParams'], 'scene.move': ['move', 'moveParams'] }[op];
      const [h, hp] = op !== 'scene.move' ? [sc, base] : holder(sc, i, 'move', edit.format);
      const gone = [];
      if (op !== 'scene.move' && edit.pattern === null && Object.hasOwn(h, key)) gone.push(key);
      if (edit.params === null && Object.hasOwn(h, pkey)) gone.push(pkey);
      const patch = setMember(hp, h, key, edit.pattern, edit.before, op === 'scene.move');   // a scene always has a move, null for none
      if (edit.params !== undefined) patch.push(...setMember(hp, h, pkey, edit.params, edit.before));
      const old = h[key] ?? null, inv = { op, scene, pattern: old, ...(edit.params !== undefined ? { params: h[pkey] ?? null } : {}), ...(op === 'scene.move' ? fmt : {}) };
      const order = Object.keys(h).filter((k) => gone.includes(k)), [b0, b1] = order.map((k) => nextKey(h, k, gone));
      if (order.length < 2 || b0 === b1) return { patch, inverse: [withBefore(inv, b0)] };
      // cut and cutParams sat apart: the first back goes alone, to its own place
      const alone = order[0] === key ? { op, scene, pattern: old } : { op, scene, pattern: null, params: inv.params };
      return { patch, inverse: [withBefore(alone, b0), withBefore(inv, b1)] };
    }
    case 'scene.say': {
      const [h, hp] = holder(sc, i, 'say', edit.format);
      return { patch: setMember(hp, h, 'say', edit.value), inverse: [{ op, scene, value: h.say, ...fmt }] };
    }
  }
  const [h, hp] = beatsOf(sc, i, edit.format), bp = `${hp}/beats`;
  if (op === 'beat.add') {
    const index = edit.index ?? h.beats.length;
    const b = { ...edit.beat, at: rt(edit.beat.at), ...(edit.beat.out != null ? { out: rt(edit.beat.out) } : {}) };
    return { patch: [{ op: 'add', path: `${bp}/${index}`, value: b }], inverse: [{ op: 'beat.remove', scene, beat: index, ...fmt }] };
  }
  const j = edit.beat, b = h.beats[j], p = `${bp}/${j}`, at = { op, scene, beat: j };
  switch (op) {
    case 'beat.remove':
      return { patch: [{ op: 'remove', path: p }], inverse: [{ op: 'beat.add', scene, beat: b, index: j, ...fmt }] };
    case 'beat.at':
      return { patch: setMember(p, b, 'at', rt(edit.value)), inverse: [{ ...at, value: b.at, ...fmt }] };
    case 'beat.out':
    case 'beat.set': {
      const key = op === 'beat.out' ? 'out' : edit.key, v = op === 'beat.out' && edit.value != null ? rt(edit.value) : edit.value;
      const inv = { ...at, ...(op === 'beat.set' ? { key } : {}), value: b[key] ?? null, ...fmt };
      return { patch: setMember(p, b, key, v, edit.before), inverse: [v == null && Object.hasOwn(b, key) ? withBefore(inv, nextKey(b, key)) : inv] };
    }
    default: {   // beat.param. `before` names a key of params when the beat has params, else a key of the
      // beat (where a new params goes)
      const k = edit.key, prm = b.params, inv = { ...at, key: k, value: isBag(prm) && Object.hasOwn(prm, k) ? prm[k] : null, ...fmt };
      if (edit.value === null) {
        if (!prm || !Object.hasOwn(prm, k)) return { patch: [], inverse: [inv] };
        if (Object.keys(prm).length === 1) return { patch: [{ op: 'remove', path: `${p}/params` }], inverse: [withBefore(inv, nextKey(b, 'params'))] };
        return { patch: [{ op: 'remove', path: `${p}/params/${esc(k)}` }], inverse: [withBefore(inv, nextKey(prm, k))] };
      }
      if (!isBag(prm)) return { patch: [{ op: 'add', path: `${p}/params`, value: { [k]: edit.value }, ...(edit.before != null ? { before: edit.before } : {}) }], inverse: [inv] };
      return { patch: setMember(`${p}/params`, prm, k, edit.value, edit.before), inverse: [inv] };
    }
  }
}

/** Compiles one edit to `{ patch, inverse }`; throws EditRefused when validateEdit refuses it. */
export function compile(story, edit, ctx = {}) {
  const r = validateEdit(story, edit, ctx);
  if (r) throw new EditRefused(r);
  const c = build(story, edit, ctx);
  if (edit.raw !== undefined && c.patch.length) c.patch[0] = { ...c.patch[0], raw: edit.raw, rawIndent: '' };
  return c;
}

/** Gives the inverse the bytes its edit overwrote or removed when they spell the value otherwise than
 *  the splice would (`0.50`, `4.0`, a beat over several lines), so that undo restores them. */
function keepBytes(text, after, c, ctx) {
  const [p] = c.patch;
  if (c.patch.length !== 1 || c.inverse.length !== 1 || (p.op !== 'replace' && p.op !== 'remove')) return;
  const raw = rawAt(text, p.path), v = JSON.parse(raw);
  if ((v === null || typeof v !== 'object') && raw === JSON.stringify(v)) return;   // a scalar the splice spells the same
  const inv = { ...c.inverse[0], raw }, back = build(after, inv, { ...ctx, inverse: true }).patch;
  if (back.length === 1 && fits(back, raw)) c.inverse[0] = inv;
}

/** Applies `edits` in order to story `text`; `inverse` undoes the whole batch. Throws EditRefused with the edit's index. */
export function applyEdits(text, edits, ctx = {}) {
  let story;
  try { story = parseRanges(text).value; } catch (e) {
    if (e.duplicate === undefined) throw e;
    throw new EditRefused(no('bad-value', `the story has the key ${JSON.stringify(e.duplicate)} twice (offset ${e.offset})`, 'remove the duplicate key by hand: JSON keeps the last one, so an edit to the first would never land'));
  }
  const patch = [], inverses = [];
  edits.forEach((e, index) => {
    let c;
    try { c = compile(story, e, ctx); } catch (err) { if (err instanceof EditRefused) err.index = index; throw err; }
    const after = applyPatchValue(story, c.patch);
    keepBytes(text, after, c, ctx);
    text = applyPatchText(text, c.patch);
    story = after;
    patch.push(...c.patch);
    inverses.unshift(c.inverse);
  });
  // the text must parse to the story the ops validated, or nothing may be written
  if (!sameJSON(JSON.parse(text), story)) throw new Error('applyEdits: the edited text does not parse to the edited story (a json-splice bug); write nothing');
  return { text, story, patch, inverse: inverses.flat() };
}
