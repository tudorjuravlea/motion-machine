// What `mm reel` and `mm format build` share: running a sibling verb, a piece this builder wrote clearing for a second run, the music fitted under a
// voice, and a recording taken through the review, the approved cuts, the preparing (a wide one matted and reframed to 9x16) and the cut.
//   run(args)                 `mm <args>` as a child process; its exit status
//   clear(dir, force, { generator, who })    removes a piece `generator` wrote, with --force; refuses any other folder in the way
//   musicFor(file, target, seconds)          { track, bpm, beats, line }
//   prepareFootage({ video, wordsFile, given, maxPause, target, fps, info, say })   { approved, asset, edit, read }
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, extname, isAbsolute, join, relative, resolve } from 'node:path';
import { ROOT } from './browser.mjs';
import { UsageError } from './cli.mjs';
import { approveCuts } from './reel.mjs';
import { cut } from '../footage-cut.mjs';
import { main as fitMusic } from '../beats-fit.mjs';
import { main as gen } from '../gen.mjs';
import { reviewFile } from '../footage-review.mjs';
import { reframe } from '../footage-reframe.mjs';
import { matte } from '../footage-matte.mjs';
import { prep } from '../media-prep.mjs';

const fail = (m) => new UsageError(m);

export const run = (args) => spawnSync(process.execPath, [join(ROOT, 'scripts/mm.mjs'), ...args], { stdio: 'inherit' }).status;
export const r1 = (x) => Math.round(x * 10) / 10;
export const r3 = (x) => Math.round(x * 1000) / 1000;
export const inside = (file, dir) => { const rel = relative(dir, resolve(file)); return !rel.startsWith('..') && !isAbsolute(rel); };

/** A piece this script wrote may be written again with --force; anything else in the way is left alone. */
export function clear(dir, force, { generator, who }) {
  if (!existsSync(dir)) return;
  const story = join(dir, 'story.json');
  const mine = existsSync(story) && (() => { try { return JSON.parse(readFileSync(story, 'utf8')).generator === generator; } catch { return false; } })();
  const where = relative(ROOT, dir) || dir;
  if (!mine) throw fail(`${where} already exists and was not written by ${who}; pick another --dir or --id`);
  if (!force) throw fail(`${where} already exists (written by ${who}); --force writes it again`);
  rmSync(dir, { recursive: true, force: true });
}

/**
 * The music for the reel: copied into the piece with its record (`mm gen import --kind music`), made `seconds` long on bar lines when its
 * grid is usable, else cut to the length and faded, else (a file shorter than the reel) used as it is. { track, bpm, beats, line }: the
 * story's paths (relative to the piece) and the report's line.
 */
export async function musicFor(file, target, seconds) {
  const quiet = { out: () => {}, err: (m) => console.error(m) };
  if (await gen(['import', '--piece', target, '--name', 'music', '--file', file, '--kind', 'music'], { cwd: process.cwd(), ...quiet })) throw fail(`--music: ${basename(file)} could not be copied into the piece`);
  const copy = `assets/gen/music${extname(file).toLowerCase()}`, fitted = 'assets/gen/music-fit';
  const why = [];
  for (const [how, extra] of [['bars', []], ['fade-only', ['--fade-only']]]) {
    const errs = [];
    if (await fitMusic([join(target, copy), '--to', String(seconds), '--out', join(target, `${fitted}.wav`), ...extra], { out: () => {}, err: (m) => errs.push(m) }) === 0) {
      const rec = JSON.parse(readFileSync(join(target, `${fitted}.fit.json`), 'utf8'));
      const grid = rec.grid ? JSON.parse(readFileSync(join(target, 'assets/gen', rec.grid), 'utf8')) : null;
      const bpm = Math.round(Number(grid?.bpm));
      const line = how === 'bars'
        ? `music: ${basename(file)} made ${r1(seconds)} s on bar lines (${rec.bars.length} bars, ${rec.joins.length} join${rec.joins.length === 1 ? '' : 's'}), faded at the end`
        : `music: ${basename(file)} cut to ${r1(seconds)} s and faded at the end (${why[0]?.replace(/^beats fit: /, '') ?? 'no beat grid'}; so its grid is not used)`;
      return { track: `${fitted}.wav`, bpm: bpm >= 50 && bpm <= 200 ? bpm : null, beats: grid && rec.mode === 'bars' ? `assets/gen/${rec.grid}` : null, line };
    }
    why.push(errs[0] ?? 'it could not be fitted');
  }
  return { track: copy, bpm: null, beats: null, line: `music: ${basename(file)} is shorter than the reel (${r1(seconds)} s): it plays once, then there is no music` };
}

/**
 * A recording taken to its cut: the words reviewed against the sound and the safe cuts approved (or `given`, an edited cuts.approved.json,
 * used as it is), the recording prepared, matted and reframed to 9x16 when it is wider than tall (kept whole with `whole`, for a film that shows it as a band), and cut. Writes cuts.approved.json in the piece.
 * { approved, asset (the prepared asset's name), edit (the cut: duration, fps, words, picture) }.
 */
export async function prepareFootage({ video, wordsFile, given, maxPause, target, fps, info, say, whole = false }) {
  // 2 and 3: what to cut
  let approved;
  if (given) approved = given;
  else {
    const { doc, read: reviewed } = await reviewFile({ words: wordsFile, out: target, piece: target, audio: video, maxPause, spoken: true });
    for (const w of doc.warnings ?? []) console.error(`warning: ${w}`);
    if (reviewed.dropped) say(`${reviewed.dropped} tokens set aside (music marks, hesitations shorter than 0.1 s)`);
    approved = approveCuts(doc);
  }
  writeFileSync(join(target, 'cuts.approved.json'), `${JSON.stringify(approved, null, 2)}\n`);

  // 6: the recording, in the shape the film shows (a wide one follows the speaker's head down to 9x16)
  const wide = info.w > info.h && !whole;
  let asset = 'talk';
  await prep({ file: video, name: 'talk', piece: target, fps, fit: wide ? '1920x1920' : info.w > info.h ? '1080x1080' : '1080x1920' });
  if (wide) {
    try {
      await matte({ name: 'talk', piece: target });
      await reframe({ name: 'talk', to: '9x16', piece: target });
    } catch (e) { throw fail(`a recording wider than tall needs the person matte and the reframe to 9x16, and they could not run: ${String(e.message).split('\n')[0]}`); }
    asset = 'talk-9x16';
  }
  // 7: the cut
  const { edit, seams } = await cut({ file: video, name: asset, piece: target, words: wordsFile, cuts: join(target, 'cuts.approved.json') });
  for (const i of seams.issues) console.error(`seam: join ${i.clip - 1}-${i.clip} at ${i.at} s: ${i.reason}`);
  return { approved, asset, edit };
}
