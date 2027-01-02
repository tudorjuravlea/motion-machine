// The format layer (SPEC §3a, contracts/format.schema.json): how a kind of film is built, apart from the brand and the
// motion feel that make its look. A format names the parts a film is made of and their order, the layout, entrances, exits
// and cut of each part, the captions, where beats fall, the sound and the opening and ending, and only ever pattern refs and
// palette roles, so any brand and any motion feel combine with any format.
//
//   patternIndex(root)            what patterns/ holds: { refs, slots (per layout), speaker (layouts that show the speaker) }
//   formatProblems(format, { patterns })   the lint: plain sentences, one per mistake; pure
//   matchOrder(parts, order)      does a sequence of part names satisfy `order`; { ok } or { ok: false, at, expected, got }
//   readFormat(arg)               a format by name or path, read, validated and linted: { file, format, problems }
//   loadFormat(arg)               the same for a clean one: { file, format }; a UsageError lists the problems of one that is not
//   formatStory({ format, content, words, duration, grid, fps, id, platform, ... })   { story, notes }: the story a content file
//        becomes in a format, and what the builder could not do exactly. Pure: it reads the pattern index and nothing else.
//   fixedBroken(format, { style, scenes })   where a brand or a piece changes what the format keeps (`brandable.fixed`); pure
//   formatText(format) / formatLine(format)   a format as plain text for `mm format show` and `mm format list`
//
// Timing, in this order of priority: a voice (`words`, `duration`: the film is the voice's length, a scene with `at` starts there,
// the others split the gap), else each scene's `lengthS`, else its part's `pace`, else the middle of the part's range. Every scene
// starts and ends on a frame and the lengths add up exactly. With a usable beat grid and `beat.cuts` bar or beat, each cut moves to
// the nearest line that keeps both scenes inside their part's range.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './browser.mjs';
import { UsageError, resolveFormat } from './cli.mjs';
import { phraseIndex } from './reel.mjs';
import { validators } from './validate.mjs';

export const FORMAT_GENERATOR = 'scripts/format-build.mjs';
const SHAPES = ['9x16', '1x1', '4x5', '16x9'];
/** True when a part's `frame` is keyed by shape ({ "16x9": "side", "9x16": "bottom" }) and not one speaker frame. */
export const isShaped = (f) => f != null && typeof f === 'object' && Object.keys(f).length > 0 && Object.keys(f).every((k) => SHAPES.includes(k));
/** The speaker frame a part's `frame` asks for in one shape (undefined when it names none for it). */
export const frameIn = (f, shape) => (isShaped(f) ? f[shape] : f);
const framesOf = (f) => (f == null ? [] : isShaped(f) ? Object.values(f) : [f]);
const modeOf = (f) => f?.mode ?? f;
/** A scene's frame fields from a part's `frame`: `frame` for the first shape of the story, `variants[shape].frame` for the others (only shapes the story has). */
const frameFields = (f, shapes) => {
  if (!isShaped(f)) return f ? { frame: f } : {};
  const variants = Object.fromEntries(shapes.slice(1).filter((s) => f[s] != null).map((s) => [s, { frame: f[s] }]));
  return { ...(f[shapes[0]] != null ? { frame: f[shapes[0]] } : {}), ...(Object.keys(variants).length ? { variants } : {}) };
};

/** A part's frame in words: "side", or "side in 16x9, bottom in 9x16". */
export const frameText = (f) => (isShaped(f) ? Object.entries(f).map(([k, v]) => `${modeOf(v) ?? 'side'} in ${k}`).join(', ') : modeOf(f) ?? 'side');

/** True when every part that shows the speaker shows the recording whole, as a band, in every shape: a wide recording is then not reframed to 9x16. */
export const showsWhole = (format) => { const t = Object.values(format.parts).filter((p) => /^layouts\/talking-/.test(p.layout)); return t.length > 0 && t.every((p) => { const fs = framesOf(p.frame); return fs.length > 0 && fs.every((f) => modeOf(f) === 'band'); }); };
/** A scene placed by the words said at its start begins this long before the first of them, seconds. */
const LEAD = 0.3;
/** An arrival on a spoken word comes in this long before the word, seconds. */
const WORD_LEAD = 0.1;
/** A slot with dur "scene" plays as long as its scene and leaves this much still at the end, in seconds. */
const REST = 1.1;
/** Seconds between items, or staggered slots, when the slot gives no gap. */
const GAP = 0.15;
/** What a slot takes to arrive when the builder is not told (seconds), for "after the slot before it has settled". */
const SETTLE = 0.4;

const r3 = (x) => Math.round(x * 1000) / 1000;
const sec = (x) => `${r3(x)} s`;
const range = (r) => `${r3(r[0])} to ${r3(r[1])} s`;
const ids = (list) => list.join(', ');

// ---- what patterns/ holds ----

/** Slots a layout documents: the `slot` rows of its PATTERN.md Params table, with the data-slot of its markup. */
function layoutSlots(dir) {
  const found = new Set();
  const doc = join(dir, 'PATTERN.md'), html = join(dir, 'pattern.html');
  if (existsSync(doc)) for (const m of readFileSync(doc, 'utf8').matchAll(/^\| `([a-z][a-z0-9-]*)` \| slot\b/gm)) found.add(m[1]);
  if (existsSync(html)) for (const m of readFileSync(html, 'utf8').matchAll(/data-slot="([a-z][a-z0-9-]*)"/g)) found.add(m[1]);
  return [...found];
}

let indexed = null;
/** { refs: Set of 'group/name' (a sound cue is 'sound/<cue>'), slots: { layout: [slot] }, speaker: Set of layouts that show the speaker }. */
export function patternIndex(root = ROOT) {
  if (root === ROOT && indexed) return indexed;
  const base = join(root, 'patterns'), refs = new Set(), slots = {}, speaker = new Set();
  for (const g of readdirSync(base)) {
    if (!statSync(join(base, g)).isDirectory()) continue;
    for (const n of readdirSync(join(base, g))) {
      const dir = join(base, g, n);
      if (!statSync(dir).isDirectory()) continue;
      refs.add(`${g}/${n}`);
      if (g === 'layouts') {
        slots[`${g}/${n}`] = layoutSlots(dir);
        if (existsSync(join(dir, 'pattern.html')) && readFileSync(join(dir, 'pattern.html'), 'utf8').includes('data-footage')) speaker.add(`${g}/${n}`);
      }
    }
  }
  const out = { refs, slots, speaker };
  if (root === ROOT) indexed = out;
  return out;
}

/** Whether a layout has the slot, or the numbered family `<slot>-1`: { exact, numbered (how many) }. */
function slotIn(index, layout, slot) {
  const have = index.slots[layout] ?? [];
  const numbered = have.filter((s) => new RegExp(`^${slot}-\\d+$`).test(s)).length;
  return { exact: have.includes(slot), numbered };
}

// ---- the order ----

/** The entries of an order as { parts, min, max }. */
const entriesOf = (order) => order.map((e) => ({ parts: e.part ? [e.part] : e.any, min: e.count[0], max: e.count[1] }));

/**
 * Whether `parts` (scene part names, in sequence) satisfy `order`. Each entry takes between its min and max scenes of its parts, in
 * any mix for a group. { ok: true }, or { ok: false, at (the first scene that cannot be placed, or the count when the
 * content ends too soon), expected (the parts that could stand there), got (that scene's part, or null) }.
 */
export function matchOrder(parts, order) {
  const entries = entriesOf(order);
  const close = (states) => {   // a state is [entry, used]; an entry with its minimum met may be left
    const seen = new Set(), todo = [...states];
    while (todo.length) {
      const [e, u] = todo.pop();
      const key = `${e},${u}`;
      if (seen.has(key)) continue;
      seen.add(key);
      if (e < entries.length && u >= entries[e].min) todo.push([e + 1, 0]);
    }
    return [...seen].map((k) => k.split(',').map(Number));
  };
  const accepting = (states) => states.filter(([e, u]) => e < entries.length && u < entries[e].max);
  let now = close([[0, 0]]);
  for (let i = 0; i < parts.length; i++) {
    const can = accepting(now);
    const next = can.filter(([e]) => entries[e].parts.includes(parts[i])).map(([e, u]) => [e, u + 1]);
    if (!next.length) return { ok: false, at: i, expected: [...new Set(can.flatMap(([e]) => entries[e].parts))], got: parts[i] };
    now = close(next);
  }
  if (now.some(([e]) => e === entries.length)) return { ok: true };
  return { ok: false, at: parts.length, expected: [...new Set(accepting(now).flatMap(([e]) => entries[e].parts))], got: null };
}

// ---- what stays whatever the brand ----

/** A value by dotted path ("motion.frameHold"), undefined when the path stops short. */
const valueAt = (obj, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
const sameValue = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** Where a part uses a pattern, with the params it is given there: [{ where, params }]. */
function usesOf(format, ref) {
  const out = [];
  for (const [name, p] of Object.entries(format.parts ?? {})) {
    if (p.layout === ref) out.push({ where: `part ${name}`, params: {} });
    if (p.move === ref) out.push({ where: `part ${name}`, params: p.moveParams ?? {} });
    if (p.cut === ref) out.push({ where: `part ${name}`, params: p.cutParams ?? {} });
    for (const [slot, d] of Object.entries(p.slots ?? {})) {
      if (d.enter === ref) out.push({ where: `part ${name}, slot ${slot}`, params: d.enterParams ?? {} });
      if (d.exit === ref || d.emphasis === ref) out.push({ where: `part ${name}, slot ${slot}`, params: d.enterParams?.[d.exit === ref ? 'exit' : 'emphasis'] ?? {} });
    }
  }
  if (format.captions?.fx === ref) out.push({ where: 'captions', params: format.captions.params ?? {} });
  return out;
}

/**
 * Where a brand or a piece changes what the format keeps (`brandable.fixed`): [{ what, reason, scene?, slot? }]. `style` is the piece's
 * style, `scenes` its story's scenes. A param left unset is not a change: the pattern's own default stands.
 */
export function fixedBroken(format, { style, scenes }) {
  const out = [], show = (v) => JSON.stringify(v);
  for (const f of format.brandable?.fixed ?? []) {
    const add = (reason, extra = {}) => out.push({ what: f.what, reason: `${reason}; the format keeps it: ${f.what}`, ...extra });
    for (const [path, want] of Object.entries(f.style ?? {})) {
      const got = valueAt(style, path);
      if (got !== undefined && !sameValue(got, want)) add(`the style sets ${path} to ${show(got)}, not ${show(want)}`);
    }
    for (const [k, want] of Object.entries(f.params ?? {})) {
      const wrong = (bag) => bag?.[k] !== undefined && !sameValue(bag[k], want);
      const own = style.patterns?.[f.pattern];
      if (wrong(own)) add(`the style sets ${k} of ${f.pattern} to ${show(own[k])}, not ${show(want)}`);
      for (const s of scenes) {
        const said = (bag, slot) => { if (wrong(bag)) add(`scene ${s.id}${slot ? `, slot ${slot}` : ''} sets ${k} of ${f.pattern} to ${show(bag[k])}, not ${show(want)}`, { scene: s.id, ...(slot ? { slot } : {}) }); };
        if (s.cut === f.pattern) said(s.cutParams);
        if (s.move === f.pattern) said(s.moveParams);
        for (const b of s.beats ?? []) {
          if (b.fx === f.pattern) said(b.params, b.slot);
          if (b.exit === f.pattern) said(b.params?.exit, b.slot);
          if (b.emphasis === f.pattern) said(b.params?.emphasis, b.slot);
        }
      }
    }
  }
  return out;
}

/** How much of the look a brand decides, in words. */
const LEVELS = { 'nearly-all': 'nearly all of the look is the brand\'s', most: 'most of the look is the brand\'s', half: 'about half of the look is the brand\'s', least: 'little of the look is the brand\'s' };

// ---- the lint ----

const COLOUR = /^(#[0-9a-f]{3,8}|(rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch|color)\()/i;
const FONT_KEY = /^(font|fontFamily|font-family|fontName|family|typeface)$/i;
/** Colours and fonts a params object names: ['a colour (#ff0000)', 'a font (fontFamily)']. */
function namedLooks(value, out = []) {
  if (Array.isArray(value)) value.forEach((v) => namedLooks(v, out));
  else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) { if (FONT_KEY.test(k)) out.push(`a font (${k})`); namedLooks(v, out); }
  else if (typeof value === 'string' && COLOUR.test(value.trim())) out.push(`a colour (${value.trim()})`);
  return out;
}

/** What a part's slots could say, in the order they arrive: [[slotKey, def]]. */
const slotsOf = (part) => Object.entries(part.slots ?? {});

/**
 * The problems of a format, as plain sentences (an empty list is a clean format). `patterns` is `patternIndex()`. Pure.
 * Every pattern ref must be in patterns/, every slot in its layout, the order must name defined parts and end on `ending.part`,
 * `cuts.allow` must hold every part's cut, words need a voice, a loop must end where it began, and no colour or font is named.
 */
export function formatProblems(format, { patterns }) {
  const out = [];
  const parts = format.parts ?? {}, names = Object.keys(parts);
  const exists = (ref) => patterns.refs.has(ref);
  const ref = (where, what, value) => { if (value != null && !exists(value)) out.push(`${where}: ${what ? `${what} ` : ''}${value} is not a pattern in patterns/`); };
  const voice = format.fits?.voice !== 'none' || format.fits?.footage !== 'none';
  const takesNoVoice = 'and the format takes no voice or recording';

  if (format.fits?.lengthS?.[0] > format.fits?.lengthS?.[1]) out.push(`fits: lengthS ${JSON.stringify(format.fits.lengthS).replace(',', ', ')} has its first number above its second`);

  // what stays whatever the brand
  for (const f of format.brandable?.fixed ?? []) {
    const at = `brandable.fixed "${f.what}"`;
    if (f.params && !f.pattern) out.push(`${at}: params need the pattern they belong to`);
    if (!f.pattern) continue;
    if (!exists(f.pattern)) { out.push(`${at}: ${f.pattern} is not a pattern in patterns/`); continue; }
    const uses = usesOf(format, f.pattern);
    if (!uses.length) out.push(`${at}: no part uses ${f.pattern}`);
    for (const n of namedLooks(f.params)) out.push(`${at}: params names ${n}; a format names palette roles and patterns, never a colour or a font`);
    for (const [k, v] of Object.entries(f.params ?? {})) for (const u of uses) if (u.params[k] !== undefined && !sameValue(u.params[k], v)) out.push(`${u.where}: sets ${k} of ${f.pattern} to ${JSON.stringify(u.params[k])}, and brandable.fixed keeps ${JSON.stringify(v)}`);
  }

  // the order
  const used = new Set();
  (format.order ?? []).forEach((e, i) => {
    const group = e.part ? [e.part] : e.any ?? [];
    for (const p of group) { used.add(p); if (!names.includes(p)) out.push(`order: "${p}" is not a part of this format (${ids(names)})`); }
    if (e.count?.[0] > e.count?.[1]) out.push(`order: entry ${i + 1} (${group.join(', ')}) has count [${e.count[0]}, ${e.count[1]}], the first above the second`);
  });
  for (const p of names) if (!used.has(p)) out.push(`part ${p} is not in the order`);
  const last = format.order?.at(-1), lastParts = last ? (last.part ? [last.part] : last.any ?? []) : [];
  if (format.ending && !lastParts.includes(format.ending.part)) out.push(`ending: part ${format.ending.part} is not the last entry of the order (${ids(lastParts)})`);

  // every part
  for (const [name, part] of Object.entries(parts)) {
    const at = `part ${name}`;
    ref(at, 'layout', part.layout);
    for (const k of part.frame && typeof part.frame === 'object' ? Object.keys(part.frame).filter((x) => /^\d+x\d+$/.test(x)) : []) {
      if (!SHAPES.includes(k)) out.push(`${at}: frame names the shape ${k}, which is not one of ${ids(SHAPES)}`);
      else if (!(format.fits?.formats ?? []).includes(k)) out.push(`${at}: frame names the shape ${k}, which is outside fits.formats (${ids(format.fits?.formats ?? [])})`);
    }
    ref(at, 'move', part.move);
    ref(at, 'cut', part.cut);
    if (!(format.cuts?.allow ?? []).includes(part.cut)) out.push(`${at}: cut ${part.cut} is not in cuts.allow (${ids(format.cuts?.allow ?? [])})`);
    if (part.lengthS?.[0] > part.lengthS?.[1]) out.push(`${at}: lengthS ${JSON.stringify(part.lengthS).replace(',', ', ')} has its first number above its second`);
    for (const k of ['moveParams', 'cutParams']) for (const n of namedLooks(part[k])) out.push(`${at}: ${k} names ${n}; a format names palette roles and patterns, never a colour or a font`);
    for (const [slot, def] of slotsOf(part)) {
      const where = `${at}, slot ${slot}`;
      ref(where, '', def.enter);
      ref(where, '', def.exit);
      ref(where, '', def.emphasis);
      if (def.cue != null && !exists(`sound/${def.cue}`)) out.push(`${where}: cue ${def.cue} is not a sound in patterns/sound/`);
      if (def.holdS != null && !def.exit) out.push(`${where}: holdS needs an exit`);
      if (def.at === 'word' && !voice) out.push(`${where}: arrives on a spoken word, ${takesNoVoice}`);
      for (const n of namedLooks(def.enterParams)) out.push(`${where}: enterParams names ${n}; a format names palette roles and patterns, never a colour or a font`);
      if (part.layout in patterns.slots || exists(part.layout)) {
        const s = slotIn(patterns, part.layout, slot);
        if (!s.exact && !s.numbered) out.push(`${at}: ${part.layout} has no slot "${slot}"`);
      }
    }
  }

  // the captions
  const cap = format.captions;
  if (cap && cap.show !== 'never') {
    if (!voice) out.push(`captions show words, ${takesNoVoice}`);
    if (!cap.fx) out.push(`captions: show ${cap.show} needs "fx", the caption pattern`);
    else ref('captions', 'fx', cap.fx);
    for (const n of namedLooks(cap.params)) out.push(`captions: params names ${n}; a format names palette roles and patterns, never a colour or a font`);
    const shows = (part) => cap.show === 'always' || patterns.speaker.has(part.layout);
    if (cap.show === 'speaker' && !Object.values(parts).some((p) => patterns.speaker.has(p.layout))) out.push("captions show the speaker, and no part's layout shows one");
    if (cap.fx) for (const [name, part] of Object.entries(parts)) {
      if (shows(part) && !(patterns.slots[part.layout] ?? []).includes('caption')) out.push(`part ${name}: ${part.layout} has no caption slot`);
      if (shows(part) && part.slots?.caption) out.push(`part ${name}: slot caption is the captions' own; take it out of the part's slots`);
    }
  }
  if (cap) for (const n of cap.show === 'never' ? namedLooks(cap.params) : []) out.push(`captions: params names ${n}; a format names palette roles and patterns, never a colour or a font`);
  for (const t of format.cuts?.allow ?? []) ref('cuts.allow', '', t);

  // the loop
  const end = parts[format.ending?.part], first = parts[(format.order?.[0]?.part ?? format.order?.[0]?.any?.[0])];
  if (format.ending?.loop && format.fits?.kind !== 'loop') out.push('ending.loop is true, so fits.kind must be loop');
  if (format.fits?.kind === 'loop' && !format.ending?.loop) out.push('fits.kind is loop, so ending.loop must be true');
  if (format.ending?.loop && end && first && (end.layout !== first.layout || (end.scheme ?? 'base') !== (first.scheme ?? 'base'))) out.push("ending: a loop ends on a part with the first part's layout and scheme, so the last frame can match the first");

  // can any film be made of the parts
  if (format.fits?.lengthS && format.order && !out.some((p) => /^(order|part .*: lengthS)/.test(p))) {
    const entries = entriesOf(format.order);
    const lo = entries.reduce((n, e) => n + e.min * Math.min(...e.parts.map((p) => parts[p]?.lengthS?.[0] ?? 0)), 0);
    const hi = entries.reduce((n, e) => n + e.max * Math.max(...e.parts.map((p) => parts[p]?.lengthS?.[1] ?? 0)), 0);
    if (lo > format.fits.lengthS[1] || hi < format.fits.lengthS[0]) out.push(`no film made of these parts is ${range(format.fits.lengthS)} long: its parts make ${r3(lo)} to ${r3(hi)} s`);
  }
  return out;
}

/** A format by name or path, read and judged: { file, format, problems } (problems: the contract's, else the lint's; empty when clean). A file that is not there or not JSON is a UsageError. */
export function readFormat(arg) {
  const file = resolveFormat(arg);
  let format;
  try { format = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { throw new UsageError(`${arg}: not JSON: ${e.message}`); }
  const v = validators().format;
  if (!v(format)) return { file, format, problems: v.errors.slice(0, 5).map((e) => `${e.instancePath || '/'} ${e.message} (contracts/format.schema.json)`) };
  return { file, format, problems: formatProblems(format, { patterns: patternIndex() }) };
}

/** A format by name or path that is clean: { file, format }. A UsageError lists the problems of one that is not. */
export function loadFormat(arg) {
  const r = readFormat(arg);
  if (r.problems.length) throw new UsageError(`${arg} has ${r.problems.length} problem${r.problems.length === 1 ? '' : 's'}:\n  ${r.problems.join('\n  ')}`);
  return { file: r.file, format: r.format };
}

// ---- the story ----

/** The scheme a scene of a part writes: alternate is base, inverse, base ... on successive scenes of the part; base is the default and is not written. */
export const schemeOf = (part, n) => { const s = part.scheme === 'alternate' ? (n % 2 ? 'inverse' : 'base') : part.scheme ?? 'base'; return s === 'base' ? undefined : s; };

/** The beat times (seconds) of a grid, or { why } when it cannot place a cut. `grid` is `mm beats`'s file, or a list of times. */
function gridTimes(grid, kind) {
  if (!grid) return { why: `no beat grid was given, so no cut is placed on a ${kind === 'bar' ? 'bar line' : 'beat'}` };
  if (!Array.isArray(grid) && grid.usable === false) return { why: 'the beat grid is not usable, so no cut is placed on a beat' };
  const times = Array.isArray(grid) ? grid : kind === 'bar' ? grid.downbeats : grid.beats;
  if (!times?.length) return { why: `the beat grid has no ${kind === 'bar' ? 'bar lines' : 'beats'}, so no cut is placed on one` };
  return { times: times.map((t) => (typeof t === 'number' ? t : t.t ?? t.time ?? t.at)).filter(Number.isFinite) };
}

/**
 * The story a content file becomes in a format. `words` (the voice's words, `{ text, start | at, end }` on the film's clock) and `duration`
 * (its length) time the scenes when there is a voice; `grid` is a beat grid; `settle(fx, params)` is how long an entrance takes (for "after the slot
 * before it has settled"). `asset`, `track`, `music` ({ track, bpm, beats }) and `generator` are how the builder wires a recording, a voice and music
 * into the story. A content scene may carry `override` (the reel's own: id, layout, cut, frame, move, moveParams, say, beats without captions, startFrame) over what its part says.
 * @returns {{ story: object, notes: string[] }} Throws an Error in plain words for content the format cannot take.
 */
export function formatStory({ format, content, words = [], duration = null, grid = null, fps = 30, id, platform = null, asset = null, track = null, music = null, generator = FORMAT_GENERATOR, settle = null, patterns = null }) {
  const index = patterns ?? patternIndex();
  const notes = [];
  const fail = (m) => { throw new Error(m); };
  const parts = format.parts, names = Object.keys(parts), scenes = content.scenes;
  const take = (noun, article, ok, need) => { if (need === 'required' && !ok) fail(`format ${format.name} needs ${article}${noun}; the content has none`); if (need === 'none' && ok) fail(`format ${format.name} takes no ${noun}; take it out of the content`); };
  const voiced = Boolean(content.voice || content.footage || words.length);
  take('voice', 'a ', Boolean(content.voice) || (words.length > 0 && !content.footage), format.fits.voice === 'optional' ? 'optional' : format.fits.voice);
  take('recording', 'a ', Boolean(content.footage), format.fits.footage);
  take('music', '', Boolean(content.music || music), format.fits.music);

  // the order
  scenes.forEach((s, i) => { if (!parts[s.part]) fail(`scene ${i + 1}: "${s.part}" is not a part of format ${format.name} (${ids(names)})`); });
  const order = matchOrder(scenes.map((s) => s.part), format.order);
  if (!order.ok) {
    const want = ids(order.expected.length ? order.expected.map((p) => p) : []).replace(/, ([^,]*)$/, ' or $1');
    if (order.got == null) fail(`the content ends after scene ${scenes.length} (${scenes.at(-1).part}); the format expects ${want} next`);
    if (order.at === 0) fail(`scene 1 (${order.got}) breaks the order: the format starts with ${want}`);
    fail(`scene ${order.at + 1} (${order.got}) breaks the order: after ${scenes[order.at - 1].part} the format ${want ? `expects ${want}` : 'has no more scenes'}`);
  }
  const label = (i) => `scene ${i + 1} (${scenes[i].part})`;
  const seen = {};
  const occ = scenes.map((s) => (seen[s.part] = (seen[s.part] ?? -1) + 1));

  // the length of each scene, on frames
  const N = scenes.length;
  let total, endMs;
  const bounds = new Array(N + 1);
  const { ws, find } = phraseIndex(words);
  if (voiced && (words.length || duration)) {
    if (!(duration > 0)) fail('a voice needs its length (duration, seconds)');
    total = Math.round(duration * fps);
    endMs = Math.round(duration * 1000);
    const start = new Array(N).fill(null);
    start[0] = 0;
    let lastAnchor = 0;
    const fixed = scenes.every((s) => s.override?.startFrame != null);   // the reel places its own scenes, on frames
    scenes.forEach((s, i) => {
      if (s.at == null || fixed) return;
      let t = s.at;
      if (typeof t === 'string') { const f = ((l) => { try { return find(l, t, s.nth); } catch (e) { fail(e.message); } })(label(i)); t = Math.max(0, ws[f.first].at - LEAD); }
      if (i === 0) { if (t > 1e-9) notes.push(`${label(0)} starts at ${sec(t)}, but the film starts at 0 s`); return; }
      const f = Math.round(t * fps);
      if (f <= start[lastAnchor]) fail(`${label(i)} starts at ${sec(t)}, which is not after scene ${lastAnchor + 1} (${sec(start[lastAnchor] / fps)})`);
      if (f - start[lastAnchor] < i - lastAnchor) fail(`scenes ${lastAnchor + 1} to ${i + 1} do not fit between ${sec(start[lastAnchor] / fps)} and ${sec(t)}`);
      if (f >= total) fail(`${label(i)} starts at ${sec(t)}, at or after the end of the voice (${sec(duration)})`);
      start[i] = f;
      for (let j = lastAnchor; j < i; j++) { const span = f - start[lastAnchor], n = i - lastAnchor, k = j - lastAnchor; start[j] = start[lastAnchor] + Math.floor((span * k) / n) + Math.min(k, span % n); }
      lastAnchor = i;
    });
    if (fixed) scenes.forEach((s, i) => { start[i] = s.override.startFrame; });
    else { const span = total - start[lastAnchor], n = N - lastAnchor; for (let j = lastAnchor; j < N; j++) { const k = j - lastAnchor; start[j] = start[lastAnchor] + Math.floor((span * k) / n) + Math.min(k, span % n); } }
    if (N > total) fail(`${N} scenes do not fit in ${sec(duration)}`);
    start.forEach((f, i) => { bounds[i] = f; });
    bounds[N] = total;
  } else {
    let at = 0;
    bounds[0] = 0;
    scenes.forEach((s, i) => {
      const part = parts[s.part], n = occ[i];
      const len = s.lengthS ?? (part.pace ? Math.max(part.pace.minS, part.pace.startS * part.pace.ratio ** n) : (part.lengthS[0] + part.lengthS[1]) / 2);
      at += Math.max(1, Math.round(len * fps));
      bounds[i + 1] = at;
    });
    total = at;
    endMs = Math.round((total * 1000) / fps);
  }

  // cuts on the beat
  if (format.beat.cuts !== 'free' && N > 1) {
    const kind = format.beat.cuts, g = gridTimes(grid, kind);
    if (g.why) notes.push(g.why);
    else {
      const near = (t) => g.times.reduce((best, x) => (Math.abs(x - t) < Math.abs(best - t) ? x : best), g.times[0]);
      const fits = (i, a, b) => { const r = parts[scenes[i].part].lengthS, d = (b - a) / fps, half = 0.5 / fps; return b > a && d >= r[0] - half && d <= r[1] + half; };
      for (let k = 1; k < N; k++) {
        const t = bounds[k] / fps, c = near(t), cf = Math.round(c * fps);
        if (cf === bounds[k]) continue;
        const line = kind === 'bar' ? 'a bar line' : 'a beat';
        const bad = !fits(k - 1, bounds[k - 1], cf) ? k - 1 : !fits(k, cf, bounds[k + 1]) ? k : -1;
        if (bad >= 0) notes.push(`cut into scene ${k + 1} (${scenes[k].part}) could not land on ${line}: the nearest is ${sec(Math.abs(c - t))} away and would take scene ${bad + 1} (${scenes[bad].part}) outside its ${range(parts[scenes[bad].part].lengthS)}`);
        else bounds[k] = cf;
      }
    }
  }

  // the times, on the frames the kit draws: boundary seconds are whole milliseconds, so the lengths add up exactly
  const msOf = (f) => (f >= total ? endMs : Math.floor((f * 1000) / fps + 1e-6));
  const startS = (i) => msOf(bounds[i]) / 1000;
  const durS = (i) => (msOf(bounds[i + 1]) - msOf(bounds[i])) / 1000;
  scenes.forEach((s, i) => {
    const r = parts[s.part].lengthS, d = durS(i);
    if (d < r[0] - 0.5 / fps - 1e-9 || d > r[1] + 0.5 / fps + 1e-9) notes.push(`${label(i)} lasts ${sec(d)}, outside the part's ${range(r)}`);
  });
  const filmS = endMs / 1000, fit = format.fits.lengthS;
  if (filmS < fit[0] - 1e-9) notes.push(`the film lasts ${sec(filmS)}, under the ${range(fit)} the format fits`);
  else if (filmS > fit[1] + 1e-9) notes.push(`the film lasts ${sec(filmS)}, over the ${range(fit)} the format fits`);

  // the beats of each scene
  const speaker = (layout) => index.speaker.has(layout);
  const cap = format.captions;
  const builtScenes = scenes.map((s, i) => {
    const part = parts[s.part], duration_ = durS(i), sStart = startS(i);
    const beats = [];
    let cursor = 0, prevAt = null, prevSlot = null;
    const slotText = (v) => (typeof v === 'string' ? { text: v } : v);
    for (const key of Object.keys(s.slots ?? {})) if (!part.slots?.[key]) fail(`${label(i)}: the part has no slot "${key}" (${ids(Object.keys(part.slots ?? {}))})`);
    for (const [key, def] of slotsOf(part)) {
      const given = s.slots?.[key] == null ? null : slotText(s.slots[key]);
      if (!given) { if (def.required) fail(`${label(i)}: slot ${key} is required`); continue; }
      const where = `${label(i)}, slot ${key}`;
      const limit = (text, what = '') => {
        if (def.maxChars != null && text.length > def.maxChars) fail(`${where}: ${what}${text.length} characters, the format allows ${def.maxChars}`);
        if (def.maxLines != null && text.split('\n').length > def.maxLines) fail(`${where}: ${what}${text.split('\n').length} lines, the format allows ${def.maxLines}`);
      };
      const family = slotIn(index, part.layout, key);
      const targets = given.items
        ? given.items.map((it, k) => ({ slot: `${key}-${k + 1}`, text: typeof it === 'string' ? it : it.text, mark: it.mark }))
        : [{ slot: key, text: given.text, value: given.value, fact: given.fact, asset: given.asset }];
      if (given.items) {
        if (!family.numbered) fail(`${where}: ${key} has no numbered slots in ${part.layout}, so it takes no items`);
        if (given.items.length > family.numbered) fail(`${where}: ${given.items.length} items, but ${part.layout} has ${family.numbered} numbered slots`);
        targets.forEach((tg, k) => limit(tg.text, `item ${k + 1} has `));
      } else if (given.text != null) limit(given.text);
      const settleOf = (fx, params) => (settle ? settle(fx, params) : typeof params.dur === 'number' ? params.dur : SETTLE);   // a length given in seconds is how long it takes
      const params = { ...(def.enterParams ?? {}), ...(given.params ?? {}) };
      if (def.instant) params.instant = true;
      const base = def.at === 'start' ? 0 : cursor;
      targets.forEach((tg, k) => {
        let at;
        const first = k === 0;
        if (given.items) at = def.at === 'word' && !first ? prevAt + (def.gapS ?? GAP) : base + k * (def.gapS ?? GAP);
        else if (def.at === 'stagger') at = (prevAt ?? 0) + (def.gapS ?? GAP);
        else if (def.at === 'after') at = cursor + (prevSlot ? def.gapS ?? 0 : 0);
        else at = 0;
        if (def.at === 'word') {   // the first word of the slot's text (or of each item's), said inside this scene and after the item before it
          const text = tg.text ?? '', want = text.toLowerCase().split(/\s+/).map((w) => w.replace(/[^\p{L}\p{N}]/gu, '')).filter(Boolean);
          const win = ws.map((w, j) => ({ ...w, j })).filter((w) => w.at >= sStart - 1e-9 && w.at < sStart + duration_ - 1e-9 && (first || w.at - WORD_LEAD > sStart + prevAt + 1e-9));
          let best = null;
          for (const w of win) {
            if (w.t !== want[0]) continue;
            let n = 1;
            while (n < want.length && ws[w.j + n]?.t === want[n]) n++;
            if (!best || n > best.n) best = { w, n };
          }
          if (best) at = Math.max(0, r3(best.w.at - WORD_LEAD - sStart));
          else {
            if (first) at = cursor + (prevSlot ? def.gapS ?? 0 : 0);
            notes.push(want.length ? `${where}: "${want[0]}" is not said in the scene; it arrives after ${!first ? 'the item before it' : prevSlot ? `the ${prevSlot}` : 'the start'}` : `${where}: has no text to find in the words; it arrives after ${prevSlot ? `the ${prevSlot}` : 'the start'}`);
          }
        }
        at = Math.max(0, r3(at));
        const beat = { at, slot: tg.slot, fx: def.enter };
        if (tg.text != null) beat.text = tg.text;
        if (tg.value != null) beat.value = tg.value;
        if (tg.fact != null) beat.fact = tg.fact;
        if (tg.asset != null) beat.asset = tg.asset;
        if (Object.keys(params).length || tg.mark) beat.params = { ...params, ...(tg.mark ? { mark: tg.mark } : {}) };
        if (params.dur === 'scene') beat.params.dur = Math.max(0.5, r3(duration_ - at - REST));
        if (def.exit) beat.exit = def.exit;
        if (def.exit && def.holdS != null && duration_ > at + def.holdS + 0.3 + 1e-9) beat.out = r3(at + def.holdS);
        if (def.emphasis) beat.emphasis = def.emphasis;
        if (def.cue) beat.cue = def.cue;
        beats.push(beat);
        prevAt = at;
        cursor = r3(at + settleOf(def.enter, beat.params ?? {}));
      });
      prevSlot = key;
    }
    if (i === 0 && format.opening.wordsAtFirstFrame) {
      const b = beats.find((x) => x.text != null);
      if (b) { b.at = 0; b.params = { ...(b.params ?? {}), instant: true }; }
    }
    if (cap && cap.show !== 'never' && (cap.show === 'always' || speaker(part.layout))) beats.push({ at: 0, slot: 'caption', fx: cap.fx, ...(cap.params ? { params: structuredClone(cap.params) } : {}) });
    const scheme = schemeOf(part, occ[i]), o = s.override ?? {};
    const moveParams = { ...(part.moveParams ?? {}), ...(o.moveParams ?? {}) }, cutParams = { ...(part.cutParams ?? {}) };
    const scene = {
      id: o.id ?? `${s.part}-${occ[i] + 1}`, layout: o.layout ?? part.layout, duration: durS(i), cut: o.cut ?? part.cut, ...(Object.keys(cutParams).length ? { cutParams } : {}),
      ...frameFields(o.frame ?? part.frame, format.fits.formats), move: o.move !== undefined ? o.move : part.move ?? null, ...(Object.keys(moveParams).length ? { moveParams } : {}),
      ...(scheme ? { scheme } : {}), part: s.part, ...(s.beat ?? part.beat ? { beat: s.beat ?? part.beat } : {}), beats: o.beats ? [...o.beats, ...beats.filter((b) => b.slot === 'caption')] : beats, say: o.say ?? s.say ?? part.say,
    };
    return scene;
  });

  const loop = format.fits.kind === 'loop' || format.ending.loop;
  // music with no voice over it is the film's own track; audio.music is music under a voice
  const story = {
    id, kind: loop ? 'loop' : 'film', ...(loop ? { autoReturn: true } : {}), generator, formats: [...format.fits.formats], ...(platform ? { platform } : {}), title: content.title, language: content.language, facts: [],
    audio: { track: track ?? music?.track ?? null, bpm: music?.bpm ?? null, beats: music?.beats ?? null, ...(music && track ? { music: { track: music.track, ...(format.sound.music?.gain != null ? { gain: format.sound.music.gain } : {}) } } : {}) },
    ...(asset ? { footage: { asset: `assets/${asset}/` } } : {}),
    scenes: builtScenes, cta: { text: content.title, url: '' },
  };
  return { story, notes };
}

// ---- as plain text ----

const NEEDS = { required: 'required', optional: 'optional', none: 'none' };
const fitsLine = (f) => `${f.fits.kind} for ${f.fits.formats.join(', ')}, ${range(f.fits.lengthS)}; recording ${NEEDS[f.fits.footage]}, voice ${NEEDS[f.fits.voice]}, music ${NEEDS[f.fits.music]}`;

/** One line for `mm format list`. */
export const formatLine = (f) => `${f.name.padEnd(14)}${(f.essence.traits[0] ?? '').padEnd(60)} (${f.fits.kind}, ${f.fits.formats.join(' ')}, ${range(f.fits.lengthS)}; ${LEVELS[f.brandable.level]})`;

/** A format as plain text for `mm format show`: the parts in order with their layout, entries, exits and cut, then captions, beats and sound. */
export function formatText(f) {
  const lines = [`${f.name} (version ${f.version})`, `fits: ${fitsLine(f)}`, ...f.essence.traits.map((t) => `  is: ${t}`), ...f.essence.notLike.map((t) => `  is not: ${t}`), `brand: ${LEVELS[f.brandable.level]}`, ...f.brandable.fixed.map((x) => `  stays: ${x.what}`), '', 'order:'];
  f.order.forEach((e, i) => lines.push(`  ${i + 1}. ${e.part ?? `any of ${e.any.join(', ')}`}, ${e.count[0] === e.count[1] ? `${e.count[0]} time${e.count[0] === 1 ? '' : 's'}` : `${e.count[0]} to ${e.count[1]} times`}`));
  lines.push('', 'parts:');
  for (const [name, p] of Object.entries(f.parts)) {
    lines.push(`  ${name}: ${p.layout}${p.frame ? `, speaker ${frameText(p.frame)}` : ''}${p.scheme ? `, scheme ${p.scheme}` : ''}${p.beat ? `, beat ${p.beat}` : ''}, ${range(p.lengthS)}${p.pace ? `, pace ${p.pace.startS} s x ${p.pace.ratio} (at least ${p.pace.minS} s)` : ''}`);
    lines.push(`    arrives with ${p.cut}${p.move ? `; camera ${p.move}` : ''}`);
    for (const [slot, d] of slotsOf(p)) lines.push(`    ${slot}: ${d.enter}${d.exit ? `, leaves with ${d.exit}${d.holdS ? ` after ${d.holdS} s` : ''}` : ''}${d.emphasis ? `, then ${d.emphasis}` : ''}${d.at ? `, arrives ${d.at}` : ''}${d.cue ? `, cue ${d.cue}` : ''}${d.maxChars ? `, up to ${d.maxChars} characters` : ''}${d.required ? ', required' : ''}`);
  }
  lines.push('', `captions: ${f.captions.show}${f.captions.fx ? ` (${f.captions.fx})` : ''}`, `cuts: ${f.cuts.allow.join(', ')}`,
    `beat: cuts ${f.beat.cuts}, arrivals ${f.beat.arrivals}${f.beat.cuts !== 'free' || f.beat.arrivals !== 'free' ? `, ${f.beat.share * 100}% within ${f.beat.toleranceMs} ms` : ''}`,
    `sound: ${f.sound.cues === 'none' ? 'no cues' : `up to ${f.sound.cues.perSceneMax} cues a scene`}${f.sound.music?.gain != null ? `, music at ${f.sound.music.gain} dB` : ''}`,
    `opening: ${f.opening.wordsAtFirstFrame ? 'words from the first frame' : 'words arrive'}, the picture changes by ${f.opening.changeByS} s`,
    `ending: on ${f.ending.part}${f.ending.loop ? ', and the last frame is the first' : ''}`);
  return lines.join('\n');
}
