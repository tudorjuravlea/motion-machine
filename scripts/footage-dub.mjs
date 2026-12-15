#!/usr/bin/env node
// mm footage dub <words.json> [--out <dir>] [--to <language>] [--force]
// mm footage dub --apply <dir> [--original <video|audio>] [--recorded] [--out <dir>]
// A recording spoken again in another language, each new line fitted into the time the original line took
// (scripts/lib/footage-dub.mjs has the rules and their numbers). Two steps, with a person between them.
// The first form writes <out>/dub.json (default the current folder): the original's sentences as lines, each with
// its times, its text, an empty "say" for the translation and the file its sound is expected at (lines/01.wav…).
// It never overwrites a dub.json (the translations live there) without --force. Nothing is translated and no
// voice is made here: a person writes each "say" from the original text, and makes each line's sound (a
// recorded voice, or `mm gen voice`, which is paid and asks first).
// The second form reads dub.json and the line files from <dir> and writes, to <out> (default <dir>):
//   dub.<language>.ai-dubbed.wav   the fitted lines on the original's clock, 48 kHz mono, one static gain toward
//                                  the loudness target; with --original, the original voice stays under it, 18 dB lower
//   dub.<language>.ai-dubbed.words.json   the words on the dub's clock, when every line file has its
//                                  <line>.words.json beside it (as `mm gen voice` writes); captions then follow the dub
//   dub.report.json                every line's speed, borrowed pause and trim, the levels, the label
// The file name says the voice is not the speaker's own: "ai-dubbed", or "dubbed" with --recorded (a person spoke
// the lines). The name cannot be switched off. A consent note must stand in <dir> first (consent.md or
// consent.txt): whose voice is in the recording and that they agreed to be dubbed; without it nothing is written.
// Silence at the head and tail of a line file is not part of the line. A line played faster than 1.25 is warned
// about; a line that had to be trimmed has lost words.
// Exit 0 written, 1 written but a line was trimmed, 2 usage, a missing file or note, or an unusable file.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, extname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { isArgsError, usageText } from './lib/cli.mjs';
import { bin } from './lib/ffmpeg.mjs';
import { decodeAudio } from './lib/footage-audio.mjs';
import { gainFor, peakDbOf, wav16, wordsFrom } from './lib/footage.mjs';
import { BED_DB, DUB_NOTE, FADE_S, LABELS, RUSHED, lineWords, linesOf, planDub } from './lib/footage-dub.mjs';
import { materialNote, readWordsFile } from './lib/footage-words.mjs';
import { TARGET_LUFS } from './check/_loudness.mjs';
import { measureLoudness } from './sound.mjs';

const RATE = 48000;
/** Under this a sample at the head or tail of a line file is silence (-60 dB). */
const SILENT = 0.001;
const CEILING = 10 ** (-1 / 20);
const fail = (message, exitCode = 2) => Object.assign(new Error(message), { exitCode });
const r3 = (x) => Math.round(x * 1000) / 1000;
const writeJson = (file, doc) => writeFileSync(file, `${JSON.stringify(doc, null, 2)}\n`);
const LANGUAGE = /^[a-z]{2,3}(-[a-z0-9]{2,8})*$/i;

/** Step 1: the lines to translate. */
export function writeLines({ words: wordsFile, out = '.', to = null, force = false }) {
  if (to != null && !LANGUAGE.test(to)) throw fail('--to must be a language code such as en, ro or pt-br');
  const read = readWordsFile(wordsFile);
  if (!read.words.length) throw fail(`${wordsFile} holds no words`);
  const dir = resolve(out), file = join(dir, 'dub.json');
  if (existsSync(file) && !force) throw fail(`${file} already exists and may hold your translations: pass --force to replace it`);
  mkdirSync(dir, { recursive: true });
  const lines = linesOf(read.words);
  writeJson(file, { kind: 'dub-lines', from: read.language ?? null, language: to?.toLowerCase() ?? null, duration: r3(Math.max(...read.words.map((w) => w.end))), note: DUB_NOTE, lines, material: materialNote(['lines[].text']), ...(read.warnings.length ? { warnings: read.warnings } : {}) });
  return { file, lines, warnings: read.warnings };
}

/** The samples played `speed` times as fast at the same pitch (ffmpeg's atempo). */
function atSpeed(samples, speed) {
  const r = spawnSync(bin('ffmpeg'), ['-v', 'error', '-nostdin', '-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', 'pipe:0', '-af', `atempo=${speed}`, '-f', 'f32le', 'pipe:1'],
    { input: Buffer.from(samples.buffer, samples.byteOffset, samples.byteLength), maxBuffer: 1 << 30 });
  if (r.error) throw fail(`ffmpeg is required: ${r.error.message}`);
  if (r.status !== 0) throw fail(`ffmpeg could not change a line's speed: ${String(r.stderr).trim().split('\n').pop()}`, 1);
  return new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + r.stdout.length - (r.stdout.length % 4)));
}

/** The samples without the silence at their head and tail, and how much head was taken (seconds). */
function spoken(samples) {
  let a = 0, b = samples.length;
  while (a < b && Math.abs(samples[a]) < SILENT) a++;
  while (b > a && Math.abs(samples[b - 1]) < SILENT) b--;
  return { samples: samples.subarray(a, b), headS: a / RATE };
}

async function lufsOf(samples, tmp, name) {
  const file = join(tmp, name);
  writeFileSync(file, wav16(samples, RATE));
  const m = await measureLoudness(file);
  return Number.isFinite(m?.lufs) ? m.lufs : null;
}

function readDoc(folder) {
  let doc;
  try { doc = JSON.parse(readFileSync(join(folder, 'dub.json'), 'utf8')); } catch (e) { throw fail(`cannot read ${join(folder, 'dub.json')}: ${e.message} (run mm footage dub <words.json> --out ${folder} first)`); }
  const ok = doc?.kind === 'dub-lines' && Array.isArray(doc.lines) && doc.lines.length
    && doc.lines.every((l, i) => Number.isFinite(l?.start) && Number.isFinite(l?.end) && l.end > l.start && l.start >= 0 && typeof l.file === 'string' && l.file && (i === 0 || l.start >= doc.lines[i - 1].end));
  if (!ok) throw fail(`${join(folder, 'dub.json')} is not a list of dub lines: each line needs start < end in seconds, a file, and to start after the line before it ends`);
  if (doc.language != null && !LANGUAGE.test(doc.language)) throw fail(`${join(folder, 'dub.json')}: "language" must be a language code such as en, ro or pt-br`);
  return doc;
}

/** Step 2: the fitted dub. */
export async function applyDub({ dir, out = null, original = null, recorded = false }) {
  const folder = resolve(dir), target = resolve(out ?? dir);
  const doc = readDoc(folder);
  const consent = ['consent.md', 'consent.txt'].find((f) => existsSync(join(folder, f)) && readFileSync(join(folder, f), 'utf8').trim());
  if (!consent) throw fail(`no consent note: write ${join(folder, 'consent.md')} first, saying whose voice is in the recording and that they agreed to be dubbed (your own recording, or no real person: say so). Nothing was written`);
  if (original && !existsSync(original)) throw fail(`--original: no such file: ${original}`);
  const files = doc.lines.map((l) => resolve(folder, l.file));
  const outside = doc.lines.filter((l, i) => relative(folder, files[i]).startsWith('..'));
  if (outside.length) throw fail(`a line's file must be inside ${folder}: ${outside.map((l) => l.file).join(', ')}`);
  const missing = doc.lines.filter((l, i) => !existsSync(files[i]));
  if (missing.length) throw fail(`${missing.length} of ${doc.lines.length} lines have no sound file yet: ${missing.slice(0, 8).map((l) => l.file).join(', ')}${missing.length > 8 ? `, +${missing.length - 8} more` : ''}. Nothing was written`);

  const takes = [];
  for (const [i, f] of files.entries()) {
    const t = spoken(await decodeAudio(f, RATE));
    if (!t.samples.length) throw fail(`${doc.lines[i].file} holds no sound`);
    takes.push(t);
  }
  const bed = original ? await decodeAudio(original, RATE) : null;
  const totalS = bed ? bed.length / RATE : Math.max(doc.duration ?? 0, doc.lines.at(-1).end);
  const plan = planDub(doc.lines, takes.map((t) => t.samples.length / RATE), totalS);

  const n = Math.max(Math.round(totalS * RATE), ...plan.map((p) => Math.round((p.start + p.lengthS) * RATE)));
  const dub = new Float32Array(n);
  const words = [];
  let allWords = true;
  for (const [i, p] of plan.entries()) {
    let s = p.speed === 1 ? takes[i].samples : atSpeed(takes[i].samples, p.speed);
    const room = Math.round((p.slotS + p.borrowS) * RATE);
    if (s.length > room) {
      s = Float32Array.from(s.subarray(0, room));
      const fade = Math.min(room, Math.round(FADE_S * RATE));
      for (let k = 0; k < fade; k++) s[room - fade + k] *= 1 - (k + 1) / fade;
    }
    const at = Math.round(p.start * RATE);
    for (let k = 0; k < s.length && at + k < n; k++) dub[at + k] += s[k];
    const side = join(files[i], '..', `${basename(files[i], extname(files[i]))}.words.json`);
    if (!existsSync(side)) { allWords = false; continue; }
    let own;
    try { own = wordsFrom(JSON.parse(readFileSync(side, 'utf8'))); } catch (e) { throw fail(`${relative(folder, side)}: ${e.message}`); }
    words.push(...lineWords(own, { headS: takes[i].headS, speed: p.speed, at: p.start, lengthS: s.length / RATE }));
  }

  const tmp = mkdtempSync(join(tmpdir(), 'mm-dub-'));
  let level, bedOut = null;
  try {
    const lufs = await lufsOf(dub, tmp, 'dub.wav');
    const g = gainFor({ lufs, peakDb: peakDbOf(dub) }, TARGET_LUFS);
    const k = 10 ** (g.gainDb / 20);
    for (let i = 0; i < n; i++) dub[i] *= k;
    level = { target: TARGET_LUFS, lufs: lufs == null ? null : r3(lufs), gainDb: g.gainDb, peakLimited: g.peakLimited };
    if (bed) {
      const under = await lufsOf(bed, tmp, 'bed.wav');
      if (under == null) bedOut = { file: basename(original), mixed: false, why: 'its loudness could not be measured (silence?)' };
      else {
        const gainDb = r3((lufs == null ? TARGET_LUFS : lufs + g.gainDb) + BED_DB - under);
        const kb = 10 ** (gainDb / 20);
        for (let i = 0; i < n && i < bed.length; i++) dub[i] += bed[i] * kb;
        bedOut = { file: basename(original), mixed: true, underDb: BED_DB, gainDb };
      }
    }
  } finally { rmSync(tmp, { recursive: true, force: true }); }
  let peak = 0;
  for (const x of dub) peak = Math.max(peak, Math.abs(x));
  if (peak > CEILING) for (let i = 0; i < n; i++) dub[i] *= CEILING / peak;

  const voice = recorded ? 'recorded' : 'synthetic';
  const stem = ['dub', doc.language?.toLowerCase(), LABELS[voice].tag].filter(Boolean).join('.');
  const lines = plan.map((p, i) => ({ ...p, file: doc.lines[i].file, ...(p.speed > RUSHED ? { rushed: true } : {}) }));
  const warnings = [
    ...lines.filter((l) => l.trimS > 0).map((l) => `line ${l.id} (${l.file}) lost its last ${l.trimS} s: at ${l.speed} times its speed and with ${l.borrowS} s of the pause after it, it still did not fit ${l.slotS} s. Shorten its translation and make the line again`),
    ...lines.filter((l) => l.rushed && !(l.trimS > 0)).map((l) => `line ${l.id} (${l.file}) is played ${l.speed} times as fast to fit ${l.slotS} s: it may sound hurried. A shorter translation fits better`),
  ];
  mkdirSync(target, { recursive: true });
  writeFileSync(join(target, `${stem}.wav`), wav16(dub, RATE));
  const wordsFile = allWords && words.length ? `${stem}.words.json` : null;
  if (wordsFile) writeJson(join(target, wordsFile), { words });
  const report = {
    kind: 'dub', voice, label: LABELS[voice].label, language: doc.language ?? null, from: doc.from ?? null, duration: r3(n / RATE),
    file: `${stem}.wav`, words: wordsFile, ...(wordsFile ? {} : { wordsNote: 'not every line file has its <line>.words.json beside it: the dub has no word times, so captions cannot follow it (mm gen transcribe can make them)' }),
    consent, level, bed: bedOut, lines, warnings,
    disclosure: `Say "${LABELS[voice].label}" wherever the film is posted, and use the platform's own label for ${recorded ? 'altered' : 'synthetic'} sound where it has one.`,
  };
  writeJson(join(target, 'dub.report.json'), report);
  return { dir: target, report };
}

export async function main(argv) {
  try {
    const { values: v, positionals: p } = parseArgs({ args: argv, allowPositionals: true, strict: true, options: {
      out: { type: 'string' }, to: { type: 'string' }, force: { type: 'boolean' }, apply: { type: 'string' }, original: { type: 'string' }, recorded: { type: 'boolean' } } });
    if (v.apply != null ? p.length !== 0 || v.to != null || v.force : p.length !== 1 || v.original != null || v.recorded) throw fail(usageText('footage dub'));
    if (v.apply == null) {
      const r = writeLines({ words: p[0], out: v.out ?? '.', to: v.to ?? null, force: !!v.force });
      for (const w of r.warnings) console.error(`warning: ${w}`);
      console.log(`wrote ${r.file}: ${r.lines.length} line${r.lines.length === 1 ? '' : 's'} to translate`);
      console.log(`write each "say" from the original text, make each line's sound at its "file", write consent.md, then mm footage dub --apply ${resolve(r.file, '..')}`);
      return 0;
    }
    const { dir, report: r } = await applyDub({ dir: v.apply, out: v.out ?? null, original: v.original ?? null, recorded: !!v.recorded });
    const changed = r.lines.filter((l) => l.speed !== 1).length, borrowed = r.lines.filter((l) => l.borrowS > 0).length, trimmed = r.lines.filter((l) => l.trimS > 0).length;
    console.log(`fitted ${r.lines.length} line${r.lines.length === 1 ? '' : 's'} into ${r.duration} s: ${changed} played faster or slower, ${borrowed} borrowed the pause after, ${trimmed} trimmed`);
    for (const w of r.warnings) console.error(`warning: ${w}`);
    if (r.bed) console.log(r.bed.mixed ? `the original voice stays under the dub, ${-r.bed.underDb} dB lower` : `the original was not mixed under: ${r.bed.why}`);
    if (r.wordsNote) console.log(`note: ${r.wordsNote}`);
    console.log(`wrote ${r.file}${r.words ? `, ${r.words}` : ''} and dub.report.json to ${dir}`);
    console.log(`label: ${r.disclosure}`);
    return trimmed ? 1 : 0;
  } catch (e) { console.error(isArgsError(e) ? `${e.message}\n${usageText('footage dub')}` : e.message); return e.exitCode ?? 2; }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main(process.argv.slice(2)).then((c) => { process.exitCode = c; });
