#!/usr/bin/env node
// mm footage clips <words.json> [--out <dir>] [--min 15] [--max 60] [--count 5] [--language <code>] [--force]
// mm footage clips --apply <dir> [--force]
// Proposes the strongest self-contained stretches of a long recording, for a person to approve. The first form
// reads the words, writes <out>/clips.proposed.json (default the current folder) and prints a table: each clip
// starts at a sentence start and ends on a sentence end, is --min to --max seconds long, and carries five signals
// (opening, pace, air, ending, clean), a score from 0 to 100 and a reason. The score is a sort order from hand-picked
// weights, not a prediction of how a clip will do. Nothing is cut. --language (en, ro) picks the word lists the
// opening and ending are judged with; with none, or a language without lists, they are judged by their shape only.
// The second form reads <dir>/clips.approved.json (a copy of the proposal with approved set to true on the clips
// wanted) and writes <dir>/clip-<id>.cuts.approved.json for each approved clip: the cuts that remove everything
// outside it, in the shape `mm footage cut --cuts` reads. No approved clip is valid and writes nothing.
// A file that exists is never replaced without --force. Exit 0 written, 2 usage or an unusable file.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { isArgsError, usageText } from './lib/cli.mjs';
import { DEFAULT_COUNT, DEFAULT_MAX_S, DEFAULT_MIN_S, listsFor, outsideCuts, propose } from './lib/footage-clips.mjs';
import { approvedCuts, clock } from './lib/footage-review.mjs';
import { materialNote, readWordsFile } from './lib/footage-words.mjs';

const fail = (message, exitCode = 2) => Object.assign(new Error(message), { exitCode });
const writeJson = (file, doc) => writeFileSync(file, `${JSON.stringify(doc, null, 2)}\n`);
/** Words from a recording are shown as plain text: control characters (a line break, an escape) become spaces. */
const plain = (s) => String(s).replace(/[\u0000-\u001f\u007f-\u009f]+/g, ' ').trim();
const fit = (s, n) => (s.length > n ? `${s.slice(0, n - 3).trimEnd()}...` : s);
const number = (name, text, { min, integer = false }) => {
  const n = text === undefined ? undefined : Number(text);
  if (n !== undefined && (!Number.isFinite(n) || n < min || (integer && !Number.isInteger(n)))) throw fail(`--${name} takes ${integer ? 'a whole number' : 'a number'} of at least ${min}, not "${text}"`);
  return n;
};

/** Step 1: the proposal file. */
export function writeProposal({ words: wordsFile, out = '.', min = DEFAULT_MIN_S, max = DEFAULT_MAX_S, count = DEFAULT_COUNT, language = null, force = false }) {
  if (max < min) throw fail(`--max (${max}) is shorter than --min (${min})`);
  const read = readWordsFile(wordsFile);
  if (!read.words.length) throw fail(`${wordsFile} holds no words`);
  const dir = resolve(out), file = join(dir, 'clips.proposed.json');
  if (existsSync(file) && !force) throw fail(`${file} already exists: pass --force to replace it`);
  const proposal = propose(read.words, { min, max, count, language });
  mkdirSync(dir, { recursive: true });
  writeJson(file, { ...proposal, material: materialNote(['clips[].text', 'clips[].opening']), ...(read.warnings.length ? { warnings: read.warnings } : {}) });
  return { file, proposal, warnings: read.warnings };
}

/** The table of a proposal as lines: id, time range, seconds, score and the opening, then the reason under it. */
export function tableLines(clips) {
  return clips.flatMap((c) => [`${c.id}  ${clock(c.start)}-${clock(c.end)}  ${String(Math.round(c.seconds)).padStart(3)} s  ${String(Math.round(c.score)).padStart(3)}  ${fit(plain(c.opening), 60)}`, `     ${c.reason}`]);
}

/** Step 2: one cuts file per approved clip. */
export function applyClips({ dir, force = false }) {
  const folder = resolve(dir), source = join(folder, 'clips.approved.json');
  let doc;
  try { doc = JSON.parse(readFileSync(source, 'utf8')); } catch (e) { throw fail(`cannot read ${source}: ${e.message}`); }
  if (!Array.isArray(doc?.clips)) throw fail(`${source} must be a copy of clips.proposed.json: it needs a "clips" list`);
  if (!Number.isFinite(doc.duration) || !(doc.duration > 0)) throw fail(`${source} needs the recording's "duration" in seconds, as clips.proposed.json has it`);
  const approved = doc.clips.filter((c) => c?.approved === true);
  for (const c of approved) {
    if (typeof c.id !== 'string' || !/^[A-Za-z0-9_-]{1,32}$/.test(c.id)) throw fail(`a clip id may use letters, digits, - and _ only (up to 32), not ${JSON.stringify(c.id)}`);
    if (!Number.isFinite(c.start) || !Number.isFinite(c.end) || !(c.end > c.start) || c.start < 0 || c.end > doc.duration) throw fail(`clip ${c.id}: start and end must be seconds inside the recording (0 to ${doc.duration}), with the end after the start`);
  }
  const files = approved.map((c) => ({ clip: c, file: join(folder, `clip-${c.id}.cuts.approved.json`) }));
  for (const f of files) if (existsSync(f.file) && !force) throw fail(`${f.file} already exists: pass --force to replace it`);
  for (const { clip, file } of files) {
    const cuts = outsideCuts(clip, doc.duration);
    approvedCuts({ cuts });
    writeJson(file, { kind: 'cuts', status: 'approved', duration: doc.duration, source: { clips: 'clips.approved.json', clip: clip.id }, clip: { id: clip.id, start: clip.start, end: clip.end }, cuts });
  }
  return files.map(({ clip, file }) => ({ id: clip.id, file }));
}

export async function main(argv) {
  try {
    const { values: v, positionals: p } = parseArgs({ args: argv, allowPositionals: true, strict: true, options: { out: { type: 'string' }, apply: { type: 'string' }, force: { type: 'boolean' }, min: { type: 'string' }, max: { type: 'string' }, count: { type: 'string' }, language: { type: 'string' } } });
    if (v.apply != null ? p.length !== 0 || ['out', 'min', 'max', 'count', 'language'].some((k) => v[k] != null) : p.length !== 1) throw fail(usageText('footage clips'));
    if (v.apply != null) {
      const done = applyClips({ dir: v.apply, force: v.force === true });
      if (!done.length) { console.log('no clip is approved: nothing written (set approved to true on the clips wanted in clips.approved.json)'); return 0; }
      for (const d of done) console.log(`clip ${d.id}: wrote ${d.file}\n  next: mm footage cut <video> --name <n> --cuts ${d.file}`);
      return 0;
    }
    const min = number('min', v.min, { min: 1 }), max = number('max', v.max, { min: 1 }), count = number('count', v.count, { min: 1, integer: true });
    const r = writeProposal({ words: p[0], out: v.out ?? '.', min, max, count, language: v.language ?? null, force: v.force === true });
    for (const w of r.warnings) console.error(`warning: ${w}`);
    const { clips } = r.proposal;
    console.log(clips.length ? `${clips.length} clip${clips.length === 1 ? '' : 's'} proposed in ${r.file}` : `no clip proposed in ${r.file}`);
    if (clips.length) console.log(tableLines(clips).join('\n'));
    else console.log(r.proposal.note);
    if (!listsFor(v.language)) console.log(`note: ${v.language ? `no word list for "${v.language}"` : 'no --language given'}: the opening and ending are judged by their shape only (word lists: en, ro)`);
    console.log('the score is only a sort order, not a prediction');
    if (clips.length) console.log(`next: copy ${r.file} to clips.approved.json beside it, set approved to true on the clips wanted, then mm footage clips --apply ${resolve(r.file, '..')}`);
    return 0;
  } catch (e) { console.error(isArgsError(e) ? `${e.message}\n${usageText('footage clips')}` : e.message); return e.exitCode ?? 2; }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main(process.argv.slice(2)).then((c) => { process.exitCode = c; });
