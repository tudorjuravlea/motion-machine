// The animation library's labels: the `## Library` section of a pattern's card, one
// `- key: a, b` line per key, its words from contracts/library-labels.json.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { KINDS, find } from '../../runtime/kit/moments/index.js';
import { labelsOf } from '../../runtime/kit/moments/labels.js';
import { ROOT } from './browser.mjs';

export const LABELS = JSON.parse(readFileSync(join(ROOT, 'contracts/library-labels.json'), 'utf8'));
const LISTS = { elements: LABELS.elements, behaviour: LABELS.behaviours, style: LABELS.styles, purpose: LABELS.purposes, needs: LABELS.needs };
const KEYS = [...Object.keys(LISTS), 'sound', 'settings'];
const words = (s) => s.split(',').map((w) => w.trim()).filter(Boolean);

/** The names in a card's Params tables (those whose first column is `name`), in order; a cell may be bare or in backticks, and may name several. */
export function cardParams(body) {
  const out = [];
  let on = null;   // null: between tables
  for (const l of body.split('\n')) {
    if (!l.startsWith('|')) { on = null; continue; }
    const cell = l.split('|')[1].replace(/[`*]/g, '').trim();
    if (on === null) { on = cell === 'name'; continue; }
    if (on) out.push(...cell.split(/[,/]/).map((c) => c.trim()).filter((c) => /^[A-Za-z][\w-]*$/.test(c)));
  }
  return [...new Set(out)];
}

/** The section's labels: { elements, behaviour, style, purpose, needs, sound: [..], settings: { group: [param] } }. */
export function parseLibrary(body) {
  const out = {};
  for (const l of body.split('\n')) {
    const m = /^-\s*([a-z]+):\s*(.*)$/.exec(l.trim());
    if (!m) continue;
    out[m[1]] = m[1] !== 'settings' ? words(m[2])
      : m[2].trim() === 'none' ? {} : Object.fromEntries(m[2].split(';').filter((g) => g.trim()).map((g) => { const [k, v = ''] = g.split('='); return [k.trim(), words(v)]; }));
  }
  return out;
}

/** What is wrong with a card's Library section, as sentences; `params` the card's own, `cues` the sound patterns. */
export function labelProblems(body, { params = [], cues = [] } = {}) {
  const l = parseLibrary(body), out = [];
  for (const k of Object.keys(l)) if (!KEYS.includes(k)) out.push(`Library has no line "${k}": ${KEYS.join(', ')}`);
  for (const k of KEYS) if (!l[k] || (k !== 'settings' && !l[k].length)) out.push(`Library needs a "${k}" line with at least one word`);
  for (const [k, list] of Object.entries(LISTS)) for (const w of l[k] ?? []) if (!list.includes(w)) out.push(`Library ${k} "${w}" is not in contracts/library-labels.json`);
  for (const c of l.sound ?? []) if (c !== 'none' && !cues.includes(c)) out.push(`Library sound "${c}" is not a sound pattern`);
  const seen = new Set();
  for (const [g, list] of Object.entries(l.settings ?? {})) {
    if (!LABELS.settings.includes(g)) out.push(`Library settings group "${g}" is not one of ${LABELS.settings.join(', ')}`);
    for (const p of list) {
      if (!params.includes(p)) out.push(`Library settings "${p}" is not a param of this card`);
      if (seen.has(p)) out.push(`Library settings "${p}" is in two settings groups`);
      seen.add(p);
    }
  }
  if (l.settings) for (const p of params) if (!seen.has(p)) out.push(`Library settings: "${p}" is in no settings group`);
  return out;
}

const dirs = (d) => { try { return readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name); } catch { return []; } };
const section = (md, title) => (md.split(`\n## ${title}\n`)[1] ?? '').split('\n## ')[0].trim();
const title = (name) => { const s = name.replace(/-/g, ' '); return s[0].toUpperCase() + s.slice(1); };
const bare = (s) => (s ?? '').replace(/`/g, '').trim();
const firstSentence = (s) => /^[\s\S]*?[.!?](?=\s|$)/.exec(s.replace(/\s+/g, ' '))?.[0] ?? s;

/** The range a number is set in: the one its meaning names ("0 to 1"), else one around its default. Typing may still go past it. */
function rangeOf(meaning, def) {
  const m = /(-?\d+(?:\.\d+)?)(?: \([^)]*\))? to (-?\d+(?:\.\d+)?)/.exec(meaning), v = def ?? 0;
  const [a, b] = m ? [Number(m[1]), Number(m[2])] : [v < 0 ? v * 3 : 0, Math.max(1, Math.abs(v) * 3)];
  return { min: Math.min(a, b, v), max: Math.max(a, b, v) + (a === b ? 1 : 0) };
}

/** One row of a Params table as a setting; null for a row that is not a value a person sets. */
function settingOf(row, group) {
  const [, name, type = '', def = '', ...rest] = row.replace(/\\\|/g, '\u0001').replace(/enum\(([^)]*)\)/, (_, v) => `enum(${v.replace(/\|/g, '\u0001')})`).split('|');
  const meaning = rest.slice(0, -1).join('|').replaceAll('\u0001', '|').trim(), values = /enum\(([^)]*)\)/.exec(type)?.[1].split('\u0001').map(bare);
  const t = values ? 'enum' : /number/.test(type) ? 'number' : /boolean/.test(type) ? 'boolean' : 'string', d = bare(def.replaceAll('\u0001', '|'));
  const value = t === 'number' ? (d !== '' && Number.isFinite(Number(d)) ? Number(d) : null) : t === 'boolean' ? d === 'true' : /^\(.*\)$/.test(d) || d === '-' ? '' : d;
  return bare(name).split(/[,/]/).map((k) => ({ group: group(k.trim()), key: k.trim(), type: t, default: value, ...(values ? { values } : {}), ...(t === 'number' ? rangeOf(meaning, value) : {}), meaning }));
}

// What the kit itself offers on any element, beside what its card names (SPEC §6). `own.` keeps them apart from a
// pattern's params; library-pick.js writes them on the element. `when`: shown only while that setting has that value.
const ownNumber = (group, key, label, def, min, max, meaning, more) => ({ group, key: `own.${key}`, label, type: 'number', default: def, min, max, meaning, ...more });
const SPEED = ownNumber('timing', 'speed', 'Speed', 1, 0.25, 4, 'How fast this element arrives, moves and leaves: 2 is twice as fast. A bounce stays as high.');
const only = (value) => ({ when: { 'own.motion': value } });
const PHYSICS = [
  { group: 'physics', key: 'own.motion', label: 'Moves like', type: 'enum', default: 'brand', values: ['brand', 'ease', 'bounce', 'spring'], meaning: 'The brand\'s own motion, or one only this element has.' },
  { group: 'physics', key: 'own.ease', label: 'Ease', type: 'enum', default: 'back.out', values: ['back.out', 'elastic.out', 'bounce.out', 'expo.out', 'quad.out', 'sine.inOut', 'linear', 'steps(6)'], meaning: 'How its speed changes on the way.', ...only('ease') },
  ownNumber('physics', 'bounce', 'Bounce', 0.3, 0, 0.9, 'How far it swings past its place: 0 not at all, 0.9 for a long time.', only('bounce')),
  ownNumber('physics', 'stiffness', 'Stiffness', 180, 1, 1000, 'How hard the spring pulls: higher is quicker.', only('spring')),
  ownNumber('physics', 'damping', 'Damping', 14, 1, 200, 'How soon the swinging stops: higher is sooner.', only('spring')),
];
const REPEAT = [
  ownNumber('timing', 'at', 'Starts after', 0, 0, 10, 'Seconds after the element has arrived.'),
  { group: 'timing', key: 'own.until', label: 'Until it leaves', type: 'boolean', default: false, meaning: 'Repeats for as long as the element stays.' },
  ownNumber('timing', 'repeat', 'Times', 1, 1, 20, 'How many times it plays.', { when: { 'own.until': false } }),
  ownNumber('timing', 'restS', 'Rest between', 0, 0, 3, 'Seconds of stillness between two turns.'),
];
const LENGTH = ownNumber('timing', 'dur', 'Length', null, 0.1, 3, 'Seconds it takes to leave; empty is the brand\'s own length.');
/** The kit's settings for an entry: `clock`, a pattern that keeps its own time, has no physics to change. */
const ownSettings = (part, clock) => ({ entry: clock ? [SPEED] : [SPEED, ...PHYSICS], main: REPEAT, exit: [LENGTH] }[part] ?? []);

/** Leaving the way it came: no pattern, the element's own entrance run backwards by the kit. */
const REVERSE = {
  id: 'reverse', kind: 'pattern', ref: 'reverse', part: 'exit', name: 'The way it came', line: 'Plays the element\'s own entry backwards, so it leaves as it arrived.',
  elements: LABELS.elements, behaviour: ['transform'], style: ['minimal'], purpose: ['transition'], needs: ['none'], sound: ['none'], settings: [LENGTH], origin: { text: 'our own code' },
};

/** A scene's background without a pattern: the style's own again, or nothing. `ref` is what scene.ground writes. */
const bareGround = (id, ref, name, line) => ({ id, kind: 'pattern', ref, part: 'background', name, line, elements: ['background'], behaviour: ['still'], style: ['minimal'], purpose: ['atmosphere'], needs: ['none'], sound: ['none'], settings: [], origin: { text: 'our own code' } });
const GROUNDS = [bareGround('ground:brand', null, 'The brand\'s own', 'Puts back the background the brand gives every scene.'), bareGround('ground:none', 'none', 'Plain', 'The brand\'s flat colour and nothing on it.')];

/** A card as a library entry. */
function entryOf(base, group, name) {
  const md = readFileSync(join(base, group, name, 'PATTERN.md'), 'utf8').replace(/<!--[\s\S]*?-->/g, ''), l = parseLibrary(section(md, 'Library')), params = section(md, 'Params'), known = cardParams(params);
  const groupOf = (k) => Object.keys(l.settings ?? {}).find((g) => l.settings[g].includes(k)) ?? 'look', seen = new Set();
  const settings = params.split('\n').filter((r) => r.startsWith('|')).flatMap((r) => settingOf(r, groupOf)).filter((s) => known.includes(s.key) && !seen.has(s.key) && seen.add(s.key));
  const part = LABELS.parts[group], clock = (() => { try { return /\bdurationOf\b/.test(readFileSync(join(base, group, name, 'pattern.js'), 'utf8')); } catch { return false; } })();
  const from = section(md, 'Provenance'), { settings: _, ...labels } = l;
  return {
    id: `${group}/${name}`, kind: 'pattern', ref: `${group}/${name}`, part, name: title(name), line: firstSentence(section(md, 'Purpose')), ...labels, settings: [...settings, ...ownSettings(part, clock)],
    origin: { text: /^[-*\s]*`?original\b/i.test(from) ? 'our own code' : from, ...(/https?:\/\/[^\s)>,]+/.exec(from) ? { url: /https?:\/\/[^\s)>,]+/.exec(from)[0] } : {}) },
  };
}

const LISTS_OF = new Map();   // patterns folder → { sig, lib }: a card is read again only when one changed
/** The library of a patterns folder: { labels, entries, lacks } (`lacks`: element kinds with fewer than eight entries, and why). */
export function libraryOf(base) {
  const cards = Object.keys(LABELS.parts).flatMap((g) => dirs(join(base, g)).flatMap((n) => { try { return [[g, n, statSync(join(base, g, n, 'PATTERN.md')).mtimeMs]]; } catch { return []; } }));
  const sig = cards.join('|');
  if (LISTS_OF.get(base)?.sig === sig) return LISTS_OF.get(base).lib;
  const entries = cards.map(([g, n]) => entryOf(base, g, n)), host = entries.find((e) => e.id === 'ui/moment');
  const moments = (host ? KINDS : []).map((ref) => {
    const it = find(ref), labels = labelsOf(ref);
    return {
      id: `ui/moment:${ref}`, kind: 'moment', ref: 'ui/moment', params: { kind: ref }, part: 'entry', name: it.title, line: `A small interface moment: ${it.title.toLowerCase()}.`, ...labels,
      settings: host.settings.filter((s) => s.key !== 'kind' && (s.key !== 'words' || it.words?.length)), origin: host.origin,
    };
  });
  const lib = { labels: LABELS, entries: [...entries, ...moments, REVERSE, ...GROUNDS], lacks: {} };
  for (const k of LABELS.elements) { const n = lib.entries.filter((e) => e.elements?.includes(k)).length; if (n < 8) lib.lacks[k] = `${n} so far`; }
  LISTS_OF.set(base, { sig, lib });
  return lib;
}

/** Each layout's places, in the order its markup has them: { 'layouts/split': ['headline', …] }. */
export function layoutSlotsOf(base) {
  return Object.fromEntries(dirs(join(base, 'layouts')).flatMap((n) => { try { return [[`layouts/${n}`, [...new Set([...readFileSync(join(base, 'layouts', n, 'pattern.html'), 'utf8').matchAll(/data-slot="([^"]+)"/g)].map((m) => m[1]))]]]; } catch { return []; } }));
}
