// The animations and sequences a person saved from the studio's library: one file of data each in ~/.motion-machine/library
// (MM_LIBRARY_DIR elsewhere), outside every project. An animation is a library entry and its settings; a sequence is whole
// scenes with their words, and marks where pictures go. Neither holds a colour, a path of the person's, an address or
// markup, so another brand wears it in its own look and an imported one, made by a stranger, can only be data.
import { randomBytes } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { easeIssues } from '../../runtime/kit/ease.js';
import { UsageError } from './cli.mjs';
import { storyErrors } from './story-edit.mjs';

const DIR = () => process.env.MM_LIBRARY_DIR || join(homedir(), '.motion-machine', 'library');
/** The sequences that come with Motion Machine, in the same form. */
export const EXAMPLES = join(import.meta.dirname, '..', '..', 'examples', 'library');
const MAX_FILE = 512 * 1024, MAX_SCENES = 10, MAX_IMPORT = 200;
const ID = /^[a-z0-9][a-z0-9-]{0,60}$/, ENTRY = /^[a-z0-9][a-z0-9-]*([/:][a-z0-9][a-z0-9-]*){0,3}$/;
const COLOUR = /^\s*(#[0-9a-f]{3,8}|(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix)\(.*)\s*$/i;
const ADDRESS = /\b[a-z][a-z0-9+.-]*:\/\/|\bjavascript:|\bdata:[a-z]+\//i, MARKUP = /<\/?[a-z!][^>]*>?/i;
// a path, or the bare name of a picture, a film or a sound; "/month" and "Node.js" are words
const FILE = /^(\.{1,2}|~|[a-z]:)?[\\/][^\\/]+[\\/]|^\.{1,2}\/|^~\/|\\|(^|\/)\.\.(\/|$)|^assets\/|\/[^/]*\.(json|js|css|html?)$|\.(png|jpe?g|webp|avif|gif|svg|mp4|mov|webm|wav|mp3|m4a|flac|ogg|glb)$/i;
const PLACE = /^assets\/saved-(picture|video|file)-\d{1,3}(\.[a-z0-9]{2,5}|\/)$/;
const WORDS = new Set(['text', 'say', 'name']);

const isBag = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
/** Every string under `v` as fn(string, key). */
function strings(v, fn, key = '') {
  if (typeof v === 'string') fn(v, key);
  else if (Array.isArray(v)) v.forEach((x) => strings(x, fn, key));
  else if (isBag(v)) for (const [k, x] of Object.entries(v)) { fn(k, 'key'); strings(x, fn, k); }
}

/** Why `e` is not a saved entry this folder may hold, or null. */
function problem(e) {
  if (!isBag(e)) return 'it is not a saved animation or sequence';
  const keys = e.kind === 'animation' ? ['id', 'kind', 'name', 'entry', 'settings'] : e.kind === 'sequence' ? ['id', 'kind', 'name', 'scenes', 'facts'] : null;
  if (!keys) return 'it is neither an animation nor a sequence';
  const odd = Object.keys(e).find((k) => !keys.includes(k));
  if (odd) return `it holds "${odd.slice(0, 40)}", which a saved ${e.kind} never has`;
  if (typeof e.name !== 'string' || !e.name.trim() || e.name.length > 80) return 'it needs a name of at most 80 characters';
  let why = null;
  strings(e, (s, k) => {
    if (why) return;
    if (s === '__proto__' || s === 'constructor' || s === 'prototype') why = 'it holds a name that is not allowed';
    else if (ADDRESS.test(s)) why = `it holds an address ("${s.slice(0, 40)}")`;
    else if (MARKUP.test(s)) why = `it holds markup ("${s.slice(0, 40)}")`;
    else if (!WORDS.has(k) && COLOUR.test(s)) why = `it holds a colour ("${s.slice(0, 40)}"): a saved one names the brand's roles`;
    else if (!WORDS.has(k) && FILE.test(s) && !PLACE.test(s)) why = `it names a file ("${s.slice(0, 40)}")`;
  });
  if (why) return why;
  if (e.kind === 'animation') {
    if (typeof e.entry !== 'string' || !ENTRY.test(e.entry)) return 'it does not name an animation of the library';
    if (!isBag(e.settings) || Object.values(e.settings).some((v) => !['string', 'number', 'boolean'].includes(typeof v) || String(v).length > 400)) return 'its settings are not plain values';
    const { 'own.dur': dur, 'own.ease': ease } = e.settings;
    if (dur !== undefined && !(dur > 0 && dur <= 60) && !['quick', 'standard', 'slow', 'hold'].includes(dur)) return 'its length is not a number of seconds';
    if (ease !== undefined && easeIssues(ease).some((i) => i.kind === 'unknown')) return 'its easing is not one the kit knows';
    return null;
  }
  if (!Array.isArray(e.scenes) || !e.scenes.length || e.scenes.length > MAX_SCENES) return `a sequence has 1 to ${MAX_SCENES} scenes`;
  if (e.scenes.some((s) => s?.beats?.some?.((b) => b.fact && !e.facts?.some?.((f) => f.id === b.fact)))) return 'a number in it has lost its note';
  const errors = storyErrors({ id: 'saved', kind: 'film', formats: ['16x9'], title: 'Saved', language: 'en', facts: e.facts ?? [], audio: { track: null, bpm: null, beats: null }, scenes: e.scenes, cta: { text: 'x', url: 'x' } });
  return errors ? `a scene in it does not hold: ${errors[0].path} ${errors[0].message}` : null;
}
const checked = (e) => { const why = problem(e); if (why) throw new UsageError(why); return e; };

/** The scenes `ids` of a story as a sequence to save: words, timing, cuts and backgrounds stay; pictures become places. */
export function sequenceOf(story, ids, name) {
  if (story.kind === 'deck') throw new UsageError('scenes of a deck wait for a press; only scenes of a film are saved');
  const places = new Map(), cited = new Set();
  const place = (path) => {
    if (!places.has(path)) { const kind = path.endsWith('/') ? 'video' : /\.(png|jpe?g|webp|avif|gif|svg)$/i.test(path) ? 'picture' : 'file'; places.set(path, `assets/saved-${kind}-${places.size + 1}${path.endsWith('/') ? '/' : (/\.[a-z0-9]{2,5}$/i.exec(path)?.[0] ?? '.png').toLowerCase()}`); }
    return places.get(path);
  };
  const plain = (s) => s.replace(new RegExp(MARKUP, 'gi'), '').replace(/\b[a-z][a-z0-9+.-]*:\/\//gi, '');
  const clean = (v, key) => {
    if (typeof v === 'string') return WORDS.has(key) ? plain(v) : FILE.test(v) ? place(v) : COLOUR.test(v) ? undefined : plain(v);
    if (Array.isArray(v)) return v.map((x) => clean(x, key)).filter((x) => x !== undefined);
    if (!isBag(v)) return v;
    if (typeof v.fact === 'string') cited.add(v.fact);
    return Object.fromEntries(Object.entries(v).filter(([k]) => k !== 'anchor').map(([k, x]) => [k, clean(x, k)]).filter(([, x]) => x !== undefined));
  };
  const scenes = story.scenes.filter((s) => ids.includes(s.id)).map((s) => clean(s));
  if (!scenes.length) throw new UsageError('choose at least one scene to save');
  const facts = (story.facts ?? []).filter((f) => cited.has(f.id)).map((f) => ({ id: f.id, text: plain(f.text), source: 'sample: replace it with a real number and where it comes from', sample: true, label: 'Illustrative' }));
  return { kind: 'sequence', name, scenes, ...(facts.length ? { facts } : {}) };
}

/** Writes an entry as a file of its own, never over another: { id, … }. */
export function saveEntry(entry) {
  const { id: _, ...e } = checked(entry), dir = DIR();
  mkdirSync(dir, { recursive: true });
  const stem = e.name.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'saved';
  for (;;) {
    const id = `${stem}-${randomBytes(3).toString('hex')}`;
    try { writeFileSync(join(dir, `${id}.json`), `${JSON.stringify({ v: 1, ...e }, null, 2)}\n`, { flag: 'wx' }); return { id, ...e }; } catch (x) { if (x.code !== 'EEXIST') throw x; }
  }
}

function readEntry(dir, file) {
  const at = join(dir, file), st = lstatSync(at);
  if (!st.isFile()) throw new UsageError('it is not a plain file');
  if (st.size > MAX_FILE) throw new UsageError('it is too large');
  let e;
  try { e = JSON.parse(readFileSync(at, 'utf8')); } catch { throw new UsageError('it is damaged: not JSON'); }
  if (e?.v !== 1) throw new UsageError('it was written by another version');
  const { v: _, ...rest } = e;
  return { id: file.slice(0, -5), ...checked(rest) };
}

/** Every pattern a saved scene names. */
function refsOf(scenes) {
  const refs = new Set();
  strings(scenes, (s, k) => { if (['fx', 'exit', 'emphasis', 'cut', 'move', 'ground', 'layout', 'do'].includes(k) && /^[a-z0-9]+\/[a-z0-9-]+$/.test(s)) refs.add(s); });
  return refs;
}

/** What is saved: { entries: [{ id, kind, name, …, missing, places }], unusable: [{ file, reason }] }; `missing` names patterns `base` lacks, `places` the pictures a sequence asks for. */
export function listSaved({ base, dir = DIR() }) {
  const entries = [], unusable = [];
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).sort() : [];
  for (const file of files) {
    try {
      if (!ID.test(file.slice(0, -5))) throw new UsageError('its name is not one this folder uses');
      const e = readEntry(dir, file), refs = e.kind === 'sequence' ? [...refsOf(e.scenes)] : [e.entry.split(':')[0]].filter((r) => r.includes('/')), places = new Set();
      if (e.kind === 'sequence') strings(e.scenes, (s) => { if (PLACE.test(s)) places.add(s); });
      entries.push({ ...e, missing: refs.filter((r) => !existsSync(join(base, r))), ...(e.kind === 'sequence' ? { places: [...places] } : {}) });
    } catch (x) { unusable.push({ file, reason: x instanceof UsageError ? x.message : 'it cannot be read' }); }
  }
  return { entries, unusable };
}

/** Moves an entry to the folder's trash. */
export function removeSaved(id) {
  const dir = DIR(), from = join(dir, `${id}.json`);
  if (typeof id !== 'string' || !ID.test(id) || !existsSync(from)) throw new UsageError('there is no saved one by that name');
  mkdirSync(join(dir, 'trash'), { recursive: true });
  renameSync(from, join(dir, 'trash', `${id}-${Date.now().toString(36)}.json`));
}

/** The entries `ids` (none given: all that can be used) as one file to hand on. */
export function exportSaved(ids) {
  const dir = DIR(), one = (id) => { if (typeof id !== 'string' || !ID.test(id) || !existsSync(join(dir, `${id}.json`))) throw new UsageError('there is no saved one by that name'); return readEntry(dir, `${id}.json`); };
  const saved = ids ? ids.map(one) : listSaved({ base: dir, dir }).entries.map((e) => one(e.id));
  if (!saved.length) throw new UsageError('nothing is saved yet');
  return `${JSON.stringify({ v: 1, saved }, null, 2)}\n`;
}

/** Saves every entry of an exported file, or none when one of them may not be held. */
export function importSaved(text) {
  let d;
  try { d = JSON.parse(text); } catch { throw new UsageError('this is not a file of saved animations'); }
  if (d?.v !== 1 || !Array.isArray(d.saved) || !d.saved.length) throw new UsageError('this is not a file of saved animations');
  if (d.saved.length > MAX_IMPORT) throw new UsageError(`it holds more than ${MAX_IMPORT}`);
  for (const e of d.saved) { const why = problem(e); if (why) throw new UsageError(`${typeof e?.name === 'string' ? `"${e.name.replace(/[<>]/g, '').slice(0, 40)}"` : 'one of them'} cannot be taken: ${why}`); }
  return d.saved.map(saveEntry);
}
