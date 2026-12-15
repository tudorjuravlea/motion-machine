#!/usr/bin/env node
// mm footage format <video> [--words <words.json>] [--language <code>] [--length <seconds>] [--out <dir>]
// The format of a reference video, read as numbers, so a new film can be made in the same format with other
// content. Writes <out>/format.json and <out>/format.md (default the current folder): the length and shape; the
// shots (found as `mm footage scenes` finds them) with their typical, shortest and longest length and the cuts
// every 10 s; the first 3 s (the first shot's length, the cuts inside them); and, with --words (a transcript with
// word times, as `mm footage cut` reads), when the first word comes, how many words fall in the first 3 s, what
// kind of opening it is (a question, a number, speaks to the viewer, or leans on something said earlier), the
// speaking pace, the share of the film that is spoken, the longest silence and the sentence lengths. Then one row
// a shot: its role (hook: the first shot and any whose middle falls in the first 3 s; close: the last; body), seconds, share and word count;
// --length rescales the seconds to the new film's length.
// Only lengths, counts and kinds are written: no word, colour, frame or name of the reference (H-REF). The video
// is read and never changed or copied. --language (en or ro) picks the word list the opening is judged by.
// Exit 0 written, 1 the picture could not be read, 2 usage.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { isArgsError, usageText } from './lib/cli.mjs';
import { bin } from './lib/ffmpeg.mjs';
import { KEPT_NOTE, formatMd, hookOf, shotsOf, skeletonOf, speechOf } from './lib/footage-format.mjs';
import { sceneCuts, scenesOf } from './lib/footage-scenes.mjs';
import { readWordsFile } from './lib/footage-words.mjs';
import { scanDifferences, streamsOf } from './footage-scenes.mjs';

const fail = (message, exitCode = 2) => Object.assign(new Error(message), { exitCode });
const r3 = (x) => Math.round(x * 1000) / 1000;
const SHAPES = [['9x16', 9 / 16], ['4x5', 4 / 5], ['1x1', 1], ['16x9', 16 / 9]];

function sizeOf(file) {
  const r = spawnSync(bin('ffprobe'), ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:stream_side_data=rotation', '-of', 'json', file], { encoding: 'utf8' });
  if (r.status !== 0) throw fail(`ffmpeg could not read ${basename(file)}`, 1);
  const s = JSON.parse(r.stdout).streams?.[0] ?? {};
  const turned = Math.abs(Number(s.side_data_list?.[0]?.rotation) || 0) % 180 === 90;
  const [width, height] = turned ? [s.height, s.width] : [s.width, s.height];
  const format = SHAPES.find(([, a]) => Math.abs(width / height - a) / a < 0.03)?.[0] ?? null;
  return { width, height, format };
}

export async function format({ file, words: wordsFile = null, language = null, length = null, out = '.' }) {
  if (!existsSync(file)) throw fail(`no such file: ${file}`);
  if (length != null && !(length > 0)) throw fail('--length must be a number of seconds above 0');
  const read = wordsFile ? readWordsFile(wordsFile) : null;
  const { fps, duration: probed } = streamsOf(file);
  const diffs = await scanDifferences(file, fps);
  const duration = r3(Number.isFinite(probed) ? probed : diffs.length / fps);
  const scenes = scenesOf(sceneCuts(diffs, fps), duration);
  const words = read?.words.length ? read.words : null;
  const lang = language ?? read?.language ?? null;
  const doc = {
    kind: 'format', note: KEPT_NOTE, duration, picture: sizeOf(file), ...(length ? { length } : {}),
    shots: shotsOf(scenes, duration), hook: hookOf(scenes, words, lang), speech: speechOf(words, duration),
    skeleton: skeletonOf(scenes, words, duration, length),
  };
  const dir = resolve(out);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'format.json'), `${JSON.stringify(doc, null, 2)}\n`);
  writeFileSync(join(dir, 'format.md'), formatMd(doc));
  return { dir, doc, warnings: read?.warnings ?? [] };
}

export async function main(argv) {
  try {
    const { values: v, positionals: p } = parseArgs({ args: argv, allowPositionals: true, strict: true, options: {
      words: { type: 'string' }, language: { type: 'string' }, length: { type: 'string' }, out: { type: 'string' } } });
    if (p.length !== 1) throw fail(usageText('footage format'));
    const { dir, doc, warnings } = await format({ file: p[0], words: v.words ?? null, language: v.language ?? null, length: v.length == null ? null : Number(v.length), out: v.out ?? '.' });
    for (const w of warnings) console.error(`warning: ${w}`);
    console.log(`${doc.duration} s, ${doc.shots.count} shots, typically ${doc.shots.medianS} s, ${doc.shots.cutsPer10s} cuts every 10 s; ${doc.hook.cuts} cut${doc.hook.cuts === 1 ? '' : 's'} in the first ${doc.hook.seconds} s`);
    if (doc.speech) console.log(`${doc.speech.wordsPerSecond} words a second, spoken for ${Math.round(doc.speech.spokenShare * 100)} % of the film; the opening ${doc.hook.opening.kinds.length ? `is: ${doc.hook.opening.kinds.join(', ')}` : 'is a plain statement'}`);
    else console.log('note: no --words, so the pace and the opening were not read');
    const short = doc.skeleton.filter((r) => r.short).length;
    if (short) console.error(`warning: ${short} shot${short === 1 ? '' : 's'} would last under 0.5 s at this length: too short to read`);
    console.log(`wrote format.json and format.md to ${dir}. Only lengths, counts and kinds were kept, nothing of the reference's content.`);
    return 0;
  } catch (e) { console.error(isArgsError(e) ? `${e.message}\n${usageText('footage format')}` : e.message); return e.exitCode ?? 2; }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main(process.argv.slice(2)).then((c) => { process.exitCode = c; });
