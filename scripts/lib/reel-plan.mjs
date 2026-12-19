// The plan file of `mm reel --plan` (contracts/reel-plan.schema.json): its checks, one plain sentence per mistake, and
// the film an insert names (an .mp4, or a piece folder whose export is used). Where the inserts fall is lib/reel.mjs.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { ROOT } from './browser.mjs';
import { SAFE_CUTS } from './reel.mjs';
import { validators } from './validate.mjs';

const LAYOUTS = join(ROOT, 'patterns', 'layouts');
/** The layouts a plan's full insert may name: every layout that does not show the speaker. */
export const layoutNames = () => readdirSync(LAYOUTS).filter((d) => existsSync(join(LAYOUTS, d, 'pattern.html'))).map((d) => `layouts/${d}`).sort();
/** The layouts that show the story's footage (an `<img data-footage>`), so a full insert may not use them. */
export const talkingLayouts = () => layoutNames().filter((l) => readFileSync(join(ROOT, 'patterns', l, 'pattern.html'), 'utf8').includes('data-footage'));

const PANEL = ['frame', 'tile', 'headline'], FULL = ['layout', 'beats', 'move', 'moveParams'], FILM = ['film', 'from', 'fit'];
const OWN = { panel: PANEL, full: FULL, film: FILM };
const KIND = { panel: 'a panel', full: 'a full', film: 'a film' };
const TYPE = { string: 'text', number: 'a number', integer: 'a whole number', array: 'a list', object: 'an object', boolean: 'true or false' };
// what a field takes, in words, where the schema's own wording would not say it
const HINT = {
  at: 'must be a number of seconds from 0, or the words as spoken',
  for: 'must be a number above 0',
  nth: 'must be a whole number from 1',
  frame: 'must be side, inset or bottom or an object with mode, side, corner and size',
};

/** "inserts[0].tile.text" from a JSON pointer. */
const pathOf = (p) => p.split('/').slice(1).map((s) => (/^\d+$/.test(s) ? `[${s}]` : `.${s}`)).join('').replace(/^\./, '');
const valueAt = (doc, p) => p.split('/').slice(1).reduce((v, k) => v?.[k], doc);
/** What owns the field a stray name was found in. */
const ownerOf = (p) => (p === '' ? 'a plan' : /^\/inserts\/\d+$/.test(p) ? 'a plan insert' : /\/tile$/.test(p) ? 'a tile' : 'a speaker frame');

/** The sentences for what the schema refuses. */
function schemaProblems(plan) {
  const v = validators().reelPlan;
  if (v(plan)) return [];
  // a oneOf is one problem: the reasons each branch gave are dropped
  const kept = v.errors.filter((e) => e.keyword === 'oneOf' || (!e.schemaPath.includes('/oneOf/') && !v.errors.some((o) => o.keyword === 'oneOf' && o.instancePath === e.instancePath)));
  return kept.map((e) => {
    const leaf = e.instancePath.split('/').pop(), at = e.instancePath ? `${pathOf(e.instancePath)}: ` : '';
    switch (e.keyword) {
      case 'additionalProperties': return `${at}"${e.params.additionalProperty}" is not a field of ${ownerOf(e.instancePath)}`;
      case 'required': return e.params.missingProperty === 'show' ? `${at}needs "show": panel, full or film` : `${at}needs "${e.params.missingProperty}"`;
      case 'enum': return leaf === 'cut' ? `${at}${valueAt(plan, e.instancePath)} is not safe over running footage; use one of ${SAFE_CUTS.join(', ')}` : `${at}must be one of ${e.params.allowedValues.join(', ')}`;
      case 'type': return `${at}${HINT[leaf] ?? `must be ${[].concat(e.params.type).map((t) => TYPE[t] ?? t).join(' or ')}`}`;
      default: break;
    }
    if (HINT[leaf]) return `${at}${HINT[leaf]}`;
    switch (e.keyword) {
      case 'minimum': return `${at}must be ${e.params.limit} or more`;
      case 'maximum': return `${at}must be ${e.params.limit} or less`;
      case 'exclusiveMinimum': return `${at}must be above ${e.params.limit}`;
      case 'minLength': return `${at}must not be empty`;
      case 'maxLength': return `${at}is too long (at most ${e.params.limit} characters)`;
      case 'minItems': return `${at}needs at least ${e.params.limit} item${e.params.limit === 1 ? '' : 's'}`;
      case 'maxItems': return `${at}has too many items (at most ${e.params.limit})`;
      case 'oneOf': return `${at}is not in a form this field takes`;
      case 'pattern': return `${at}is not in the form this field takes (${e.params.pattern})`;
      default: return `${at}${e.message}`;
    }
  });
}

/** What no schema says: a field on the wrong kind of insert, what each kind needs, which layouts may be shown. */
function crossProblems(plan) {
  const out = [];
  const talking = new Set(talkingLayouts()), known = new Set(layoutNames());
  (Array.isArray(plan.inserts) ? plan.inserts : []).forEach((ins, i) => {
    if (!ins || typeof ins !== 'object' || !OWN[ins.show]) return;
    const at = `inserts[${i}]`;
    for (const [show, fields] of Object.entries(OWN)) if (show !== ins.show) for (const f of fields) if (f in ins) out.push(`${at}: "${f}" belongs to ${KIND[show]} insert, not ${KIND[ins.show]} insert`);
    if (ins.for != null && ins.until != null) out.push(`${at}: gives both "for" and "until"; give "for" or "until", not both`);
    else if (ins.for == null && ins.until == null) out.push(`${at}: needs "for" or "until"`);
    if (ins.show === 'panel' && !ins.tile) out.push(`${at}: a panel insert needs "tile"`);
    if (ins.show === 'full') {
      if (!ins.layout || !Array.isArray(ins.beats) || !ins.beats.length) out.push(`${at}: a full insert needs "layout" and at least one beat`);
      if (typeof ins.layout === 'string') {
        if (talking.has(ins.layout)) out.push(`${at}.layout: ${ins.layout} shows the speaker; a full insert has no speaker (use a panel insert to keep them in view)`);
        else if (!known.has(ins.layout)) out.push(`${at}.layout: ${ins.layout} is not a layout (patterns/layouts/)`);
      }
    }
    if (ins.show === 'film' && !ins.film) out.push(`${at}: a film insert needs "film" (an .mp4, or a piece folder)`);
  });
  return out;
}

/** Everything wrong with a plan, as plain sentences ([] when it is fine). */
export function planProblems(plan) {
  if (plan == null || typeof plan !== 'object' || Array.isArray(plan)) return ['the plan must be an object: { "hook": "…", "inserts": [ … ] }'];
  const seen = new Set();
  return [...schemaProblems(plan), ...crossProblems(plan)].filter((m) => !seen.has(m) && seen.add(m));
}

/** The plan file read and checked; an Error that lists every problem, else the plan. */
export function readPlan(file) {
  let plan;
  try { plan = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { throw new Error(`--plan: ${file} is not readable JSON: ${e.message}`); }
  const problems = planProblems(plan);
  if (problems.length) throw new Error(`--plan: ${file} has ${problems.length} problem${problems.length === 1 ? '' : 's'}:\n${problems.map((m) => `  ${m}`).join('\n')}`);
  return plan;
}

const shown = (p) => { const r = relative(process.cwd(), p); return r && !r.startsWith('..') && !isAbsolute(r) ? r : p; };

/**
 * The film file a plan's `film` names: a file is itself; a piece folder gives its export in 9x16, else the first of its
 * story's formats that was exported, else out/walkthrough.mp4. { file, piece } (piece is null for a file). Throws an Error
 * with the command that makes the film when the folder has none.
 */
export function resolveFilm(spec) {
  const path = resolve(spec);
  if (!existsSync(path)) throw new Error(`no such film: ${shown(path)}`);
  if (!statSync(path).isDirectory()) return { file: path, piece: null };
  let story = null;
  try { story = JSON.parse(readFileSync(join(path, 'story.json'), 'utf8')); } catch { /* a folder that is not a piece has no export */ }
  const out = join(path, 'out');
  const exported = story ? [...new Set(['9x16', ...(story.formats ?? [])])].map((f) => join(out, `${story.id}-${f}.mp4`)) : [];
  const file = [...exported, join(out, 'walkthrough.mp4')].find((f) => existsSync(f));
  if (!file) throw new Error(`${shown(path)} has no exported film; make it with \`mm export ${shown(path)}\``);
  return { file, piece: path };
}
