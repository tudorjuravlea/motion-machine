#!/usr/bin/env node
// mm footage transcript <words.json> [--out <dir>] [--force]
// mm footage transcript --apply <dir> [--out <dir>] [--force]
// Cut a recording by editing its words as plain text. The first form writes <out>/transcript.txt (default the
// current folder): the words as paragraphs, each on a line led by its [m:ss], under a header of # lines; and
// <out>/transcript.source.json, the exact words the text was made from (with the paragraph of each), so the second
// step never reads the original file again. It never overwrites a transcript.txt (a person's edits live there)
// without --force. Delete words, sentences or whole lines in any editor; do not retype, add or reorder words.
// The second form reads transcript.txt and transcript.source.json from <dir>, finds the deleted words (a word-level
// diff that ignores case and punctuation) and writes <out>/cuts.approved.json (default <dir>), one cut per run of
// deleted words, already approved: `mm footage cut --cuts` applies it. An added, retyped or moved word exits 2
// naming the word and its line, and nothing is written; no deletion at all writes an empty cut list.
// Exit 0 written, 2 usage or an unusable file.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { isArgsError, usageText } from './lib/cli.mjs';
import { materialNote, readWordsFile } from './lib/footage-words.mjs';
import { approvedCuts } from './lib/footage-review.mjs';
import { cutsFromRuns, deletedRuns, parseTranscript, sourceWords, transcriptText } from './lib/footage-transcript.mjs';

const fail = (message, exitCode = 2) => Object.assign(new Error(message), { exitCode });
const r2 = (x) => Math.round(x * 100) / 100;
const writeJson = (file, doc) => writeFileSync(file, `${JSON.stringify(doc, null, 2)}\n`);

/** Step 1: the text and the source list. */
export function writeTranscript({ words: wordsFile, out = '.', force = false }) {
  const read = readWordsFile(wordsFile);
  if (!read.words.length) throw fail(`${wordsFile} holds no words`);
  const dir = resolve(out), text = join(dir, 'transcript.txt'), source = join(dir, 'transcript.source.json');
  if (existsSync(text) && !force) throw fail(`${text} already exists and may hold your edits: pass --force to replace it`);
  mkdirSync(dir, { recursive: true });
  const words = sourceWords(read.words);
  writeFileSync(text, transcriptText(read.words));
  writeJson(source, { kind: 'transcript-source', duration: Math.max(...words.map((w) => w.end)), words, material: materialNote(['words[].text']), ...(read.warnings.length ? { warnings: read.warnings } : {}) });
  return { text, source, words: words.length, warnings: read.warnings };
}

/** Step 2: the cuts of the deleted words. */
export function applyTranscript({ dir, out = null, force = false }) {
  const folder = resolve(dir), target = resolve(out ?? dir), file = join(target, 'cuts.approved.json');
  const read = (name, what) => { try { return readFileSync(join(folder, name), 'utf8'); } catch (e) { throw fail(`${what}: cannot read ${join(folder, name)}: ${e.message}`); } };
  const edited = read('transcript.txt', 'transcript');
  let src;
  try { src = JSON.parse(read('transcript.source.json', 'transcript source')); } catch (e) { throw e.exitCode ? e : fail(`transcript.source.json is not JSON: ${e.message}`); }
  const words = src?.words;
  if (!Array.isArray(words) || !words.length || !words.every((w) => typeof w?.text === 'string' && Number.isFinite(w.start) && Number.isFinite(w.end))) throw fail(`${join(folder, 'transcript.source.json')} is not the file the first step writes: it needs a "words" list of { text, start, end }`);
  if (existsSync(file) && !force) throw fail(`${file} already exists: pass --force to replace it`);
  const cuts = cutsFromRuns(words, deletedRuns(words, parseTranscript(edited)));
  approvedCuts({ cuts });
  const duration = Math.max(...words.map((w) => w.end));
  mkdirSync(target, { recursive: true });
  writeJson(file, { kind: 'cuts', status: 'approved', duration: r2(duration), source: { transcript: 'transcript.txt', words: 'transcript.source.json' }, cuts, material: materialNote(['cuts[].words']) });
  return { file, cuts, duration, removed: cuts.reduce((n, c) => n + (c.end - c.start), 0), wordsRemoved: cuts.reduce((n, c) => n + c.words.length, 0) };
}

export async function main(argv) {
  try {
    const { values: v, positionals: p } = parseArgs({ args: argv, allowPositionals: true, strict: true, options: { out: { type: 'string' }, apply: { type: 'string' }, force: { type: 'boolean' } } });
    if (v.apply != null ? p.length !== 0 : p.length !== 1) throw fail(usageText('footage transcript'));
    if (v.apply != null) {
      const r = applyTranscript({ dir: v.apply, out: v.out ?? null, force: v.force === true });
      console.log(r.cuts.length ? `${r.wordsRemoved} word${r.wordsRemoved === 1 ? '' : 's'} removed in ${r.cuts.length} cut${r.cuts.length === 1 ? '' : 's'}, ${r2(r.removed)} s of ${r2(r.duration)} s` : 'nothing was deleted: 0 cuts, an empty cut list');
      console.log(`wrote ${r.file}; next: mm footage cut <video> --name <n> --cuts ${r.file}`);
      return 0;
    }
    const r = writeTranscript({ words: p[0], out: v.out ?? '.', force: v.force === true });
    for (const w of r.warnings) console.error(`warning: ${w}`);
    console.log(`${r.words} words written to ${r.text} (the words they came from: ${r.source})`);
    console.log(`delete what should go, save, then mm footage transcript --apply ${resolve(r.text, '..')}`);
    return 0;
  } catch (e) { console.error(isArgsError(e) ? `${e.message}\n${usageText('footage transcript')}` : e.message); return e.exitCode ?? 2; }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main(process.argv.slice(2)).then((c) => { process.exitCode = c; });
