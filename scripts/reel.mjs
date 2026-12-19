#!/usr/bin/env node
// mm reel <video> --words <words.json> (--style <preset|path> | --preset <name> | --brand <name|path> [--motion <name|path>])
//   (--id <id> | --dir <folder>) [--cuts <cuts.approved.json>] [--plan <plan.json>] [--max-pause 0.5] [--platform reels|tiktok|shorts] [--fps 30] [--music <file>] [--format <name|path>] [--check] [--force]
// One command from a recording of a person talking, and its words, to a cut, captioned vertical film (9x16) as a normal
// piece. It wires the commands that exist: the words are reviewed against the recording's sound (`mm footage review`, with
// the spoken remarks "scrap that", "take two" found and the quiet before the first word and after the last proposed), the
// cuts that are safe are approved (scripts/lib/reel.mjs: a confident one, or one the speaker said out loud to drop; the rest
// stay in and are listed), the recording is prepared (`mm media prep`; a recording wider than tall is matted and reframed to
// 9x16 first, which needs the person matte engine) and cut (`mm footage cut`), the story is written (one scene of
// `layouts/talking-full`, `moves/punch`, `text/caption-karaoke` on the words), the gate runs, the film is exported and the cut voice laid under it (`mm sound`).
// --plan <plan.json> (contracts/reel-plan.schema.json) leaves the speaker for a stretch of the reel: a tile beside them, a graphic that fills the frame
// or a rendered film (a piece's export or an .mp4), placed by seconds or by words as spoken, with a hook line on the first frame; the voice goes on
// through each, and the story is one scene per stretch (a recording over a scene's 60 s is split with or without a plan). A film's path is read from the plan's own folder.
// --format <name|path> builds the reel through a format (scripts/lib/format.mjs): the speaker's stretches and the plan's inserts are the format's parts `talk`, `panel`, `full` and `film`, each scene
// is written as the part says and carries its part, and the format is copied into the piece as format.json; a plan with an insert the format has no part for is refused. The scenes are the ones the reel writes without a format.
// The piece is written with its story stamped `generator`, so a second run on it needs --force and writes it again.
// With --cuts the review and the approving are skipped and the given file is used: edit cuts.approved.json (approved true
// or false on each cut) and run again. --music <file> puts music under the voice: the file is copied into the piece through `mm gen import
// --kind music` (so it has its record), made the reel's length on bar lines when its grid is usable (`mm beats fit`), else cut to the length
// and faded (`--fade-only`), else used as it is (a file shorter than the reel), and written as `audio.music`. A transcript with word times is required: `mm gen transcribe` (paid, asks first) or
// a WhisperX file; nothing is bought here. --check runs the gate and stops before the export.
// Exit 0 done, 1 the gate or a tool failed, 2 usage or setup.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, isAbsolute, join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { ROOT } from './lib/browser.mjs';
import { UsageError, runMain } from './lib/cli.mjs';
import { fenceLine } from './lib/fence.mjs';
import { DEFAULTS } from './lib/footage.mjs';
import { writeLicence } from './lib/licence.mjs';
import { GENERATOR, insertLines, planScenes, reelStory, sceneOf } from './lib/reel.mjs';
import { formatStory, loadFormat } from './lib/format.mjs';
import { readPlan, resolveFilm } from './lib/reel-plan.mjs';
import { readWordsFile } from './lib/footage-words.mjs';
import { prep } from './media-prep.mjs';
import { clear, inside, musicFor, prepareFootage, r1, r3, run } from './lib/reel-run.mjs';
import { newPiece } from './new.mjs';
import { probeInput } from './showcase.mjs';

export const PLATFORMS = ['reels', 'tiktok', 'shorts'];
const fail = (m) => new UsageError(m);
const say = (m) => console.log(`mm reel: ${m}`);
const NO_WORDS = 'mm reel needs a transcript with word times (--words <words.json>): get one with `mm gen transcribe <recording>` (a paid service: it asks first) or from a WhisperX run, then give the file here';

/** argv after `mm reel` to options; a usage mistake throws before any file is read. */
export function parseReel(argv) {
  const { values: v, positionals: p } = parseArgs({ args: argv, allowPositionals: true, strict: true, options: {
    words: { type: 'string' }, style: { type: 'string' }, preset: { type: 'string' }, brand: { type: 'string' }, motion: { type: 'string' }, id: { type: 'string' }, dir: { type: 'string' },
    cuts: { type: 'string' }, plan: { type: 'string' }, 'max-pause': { type: 'string' }, platform: { type: 'string' }, fps: { type: 'string' }, music: { type: 'string' }, format: { type: 'string' }, check: { type: 'boolean' }, force: { type: 'boolean' } } });
  if (p.length !== 1) throw fail('mm reel needs one recording: a video of a person talking');
  if (!v.words) throw fail(NO_WORDS);
  if (v.style && v.preset) throw fail('--style and --preset name the same thing; give one');
  if (v.motion && !v.brand) throw fail('--motion goes with --brand; a --style is already a brand and a motion');
  if (!v.style && !v.preset && !v.brand) throw fail('give a style: --style (or --preset) a preset name from styles/presets/ or a path to a style.json, or --brand with an optional --motion');
  if (v.style || v.preset) { if (v.brand) throw fail('--style and --brand name two looks; give one'); }
  if (!v.id && !v.dir) throw fail('give --id (the piece is written to pieces/<id>/) or --dir <folder inside the repo>');
  const platform = v.platform ?? 'reels';
  if (!PLATFORMS.includes(platform)) throw fail(`--platform takes ${PLATFORMS.join(', ')}, not ${v.platform}`);
  const fps = v.fps == null ? 30 : Number(v.fps), maxPause = v['max-pause'] == null ? DEFAULTS.maxPause : Number(v['max-pause']);
  if (!(fps >= 5 && fps <= 60)) throw fail(`--fps takes 5 to 60, not ${v.fps}`);
  if (!(maxPause > 0)) throw fail('--max-pause must be a number of seconds above 0');
  return { file: p[0], words: v.words, style: v.style ?? v.preset ?? null, brand: v.brand ?? null, motion: v.motion ?? null, id: v.id ?? null, dir: v.dir ?? null,
    cuts: v.cuts ?? null, plan: v.plan ?? null, maxPause, platform, fps, music: v.music ?? null, format: v.format ?? null, check: !!v.check, force: !!v.force };
}

/** The report: the lengths, the cuts made by kind, one line per plan insert and the notes about the plan, and the cuts left in for a look. Pure: lines. */
export function reportLines({ recording, reel, doc, again, inserts = [], notes = [] }) {
  const made = doc.cuts.filter((c) => c.approved), left = doc.cuts.filter((c) => !c.approved);
  const by = Object.entries(made.reduce((m, c) => ({ ...m, [c.kind]: (m[c.kind] ?? 0) + 1 }), {})).map(([k, n]) => `${n} ${k}`).join(', ');
  const lines = [`recording: ${r1(recording)} s, reel: ${r1(reel)} s`, `cuts made: ${made.length ? `${made.length} (${by})` : 'none'}`, ...inserts, ...notes.map((n) => `note: ${n}`)];
  if (left.length) {
    lines.push(`cuts left in, for a look (${left.length}):`);
    for (const c of left) lines.push(`  ${c.id} ${c.kind} at ${r1(c.start)} s: ${fenceLine(c.reason, 'transcript')}`);
    lines.push('to cut any of them, set "approved": true in cuts.approved.json (in the piece) and run it again:', `  ${again}`);
  }
  return lines;
}

/** The plan's films found, measured and given their fit, before anything is written: [{ file, piece, w, h, available (seconds from `from`) }] per plan insert (null for the others). */
function filmsOf(plan, base) {
  return (plan?.inserts ?? []).map((ins, k) => {
    if (ins.show !== 'film') return null;
    let found;
    try { found = resolveFilm(isAbsolute(ins.film) ? ins.film : resolve(base, ins.film)); } catch (e) { throw fail(`--plan: insert ${k + 1}: ${e.message}`); }
    const info = probeInput(found.file, 'video');
    const from = ins.from ?? 0;
    if (!(info.duration > from)) throw fail(`--plan: insert ${k + 1}: from ${from} s is at or past the end of ${basename(found.file)} (${r1(info.duration)} s)`);
    return { ...found, w: info.w, h: info.h, available: info.duration - from, portrait: Math.abs(info.w / info.h - 9 / 16) < 0.01 };
  });
}

/** The licence record of a film insert: a film made from a piece of this repo is own work; any other file is unknown. */
function filmLicence(f, ins) {
  const own = f.piece && inside(f.piece, ROOT) ? f.piece : null;
  const pieceOfFile = !own && inside(f.file, ROOT) && existsSync(join(dirname(dirname(f.file)), 'story.json')) && basename(dirname(f.file)) === 'out' ? dirname(dirname(f.file)) : null;
  const piece = own ?? pieceOfFile;
  return { source: piece ? relative(ROOT, piece) : basename(f.file), licence: piece ? 'own' : 'unknown', licenceUrl: null, author: null, credit: null, providerPage: null, retrieved: new Date().toISOString().slice(0, 10), film: ins.film };
}

async function main() {
  const o = parseReel(process.argv.slice(2));
  const video = resolve(o.file), wordsFile = resolve(o.words);
  if (!existsSync(video)) throw fail(`no such file: ${o.file}`);
  if (!existsSync(wordsFile)) throw fail(`--words: no such file: ${o.words}`);
  if (o.cuts && !existsSync(o.cuts)) throw fail(`--cuts: no such file: ${o.cuts}`);
  if (o.music && !existsSync(o.music)) throw fail(`--music: no such file: ${o.music}`);
  if (o.plan && !existsSync(o.plan)) throw fail(`--plan: no such file: ${o.plan}`);
  let plan = null, films = [];
  if (o.plan) {
    try { plan = readPlan(resolve(o.plan)); } catch (e) { throw fail(e.message); }
    films = filmsOf(plan, dirname(resolve(o.plan)));
  }
  const withFormat = o.format ? loadFormat(o.format) : null;
  if (withFormat) {
    const used = new Set(['talk', ...(plan?.inserts ?? []).map((i) => i.show)]), missing = [...used].filter((k) => !withFormat.format.parts[k]);
    if (missing.length) throw fail(`--format ${o.format} has no part named ${missing.join(', ')}; a reel's parts are talk (the speaker), panel (a tile beside the speaker), full (a graphic) and film (a rendered film), and the plan's inserts use the last three`);
  }
  const info = probeInput(video, 'video');
  const read = readWordsFile(wordsFile);
  const given = o.cuts ? (() => { try { const j = JSON.parse(readFileSync(o.cuts, 'utf8')); return Array.isArray(j) ? { cuts: j } : j; } catch (e) { throw fail(`--cuts: cannot read ${o.cuts}: ${e.message}`); } })() : null;
  const target = o.dir ? resolve(o.dir) : join(ROOT, 'pieces', o.id);
  clear(target, o.force, { generator: GENERATOR, who: 'mm reel' });
  for (const f of [video, wordsFile, ...(o.music ? [resolve(o.music)] : [])]) if (inside(f, target)) throw fail(`${basename(f)} sits inside the piece that is being written; keep the recording and its words outside it`);

  newPiece({ kind: 'film', style: o.style, brand: o.brand, motion: o.motion, id: o.id, dir: o.dir ? target : null, format: withFormat?.file ?? null });
  const storyFile = join(target, 'story.json'), skeleton = JSON.parse(readFileSync(storyFile, 'utf8'));
  writeFileSync(storyFile, `${JSON.stringify({ ...skeleton, generator: GENERATOR }, null, 2)}\n`);   // a half-written piece is still this script's

  // 2, 3, 6 and 7: what to cut, the recording in the shape the film shows, the cut
  const { approved, asset, edit } = await prepareFootage({ video, wordsFile, given, maxPause: o.maxPause, target, fps: o.fps, info, say });

  // the music under the voice (--music): the reel's length is the cut's
  const music = o.music ? await musicFor(resolve(o.music), target, edit.duration) : null;

  // the plan on the reel's clock (the phrases are found in the words of the cut), and the films it names
  let planned;
  try {
    const fit = (k) => plan.inserts[k].fit ?? (films[k].portrait ? 'cover' : 'contain');
    if (plan) plan = { ...plan, inserts: plan.inserts.map((ins, k) => (ins.show === 'film' ? { ...ins, from: ins.from ?? 0, fit: fit(k) } : ins)) };
    planned = planScenes({ plan, words: edit.words ?? [], duration: edit.duration, clips: edit.picture, fps: edit.fps, filmLengths: films.map((f) => f?.available) });
  } catch (e) { throw fail(`--plan: ${e.message}`); }
  for (const sc of planned.scenes.filter((x) => x.kind === 'film')) {   // each film becomes a frame sequence of the insert's length, from where the plan says
    const f = films[sc.index], ins = sc.insert;
    await prep({ file: f.file, name: sc.id, piece: target, fps: o.fps, fit: ins.fit === 'cover' && !f.portrait ? '1920x1920' : '1080x1920', trim: `${ins.from}-${r3(ins.from + sc.duration)}` });
    writeLicence(target, `assets/${sc.id}.licence.json`, filmLicence(f, ins));
  }

  // 8: the story
  const title = basename(video, extname(video)).slice(0, 80) || 'Reel';
  const language = read.language ?? skeleton.language ?? 'en';
  const reel = { id: skeleton.id, title, language, asset, duration: edit.duration, platform: o.platform, music, planned };
  let notesOfFormat = [];
  if (withFormat) {   // the same scenes, each as the override of its part
    const content = { title, language, footage: { video: basename(video), words: basename(wordsFile) }, scenes: planned.scenes.map((sc) => {
      const { id, layout, cut, frame, move, moveParams, say: sayOf, beats } = sceneOf(sc, { hook: planned.hook });
      return { part: sc.kind, override: { id, layout, cut, ...(frame ? { frame } : {}), move, ...(moveParams ? { moveParams } : {}), say: sayOf, beats: beats.filter((b) => b.slot !== 'caption'), startFrame: sc.startFrame } };
    }) };
    const made = formatStory({ format: withFormat.format, content, words: edit.words ?? [], duration: edit.duration, fps: edit.fps, id: skeleton.id, platform: o.platform, asset, track: `assets/${asset}/voice.wav`, music, generator: GENERATOR });
    notesOfFormat = made.notes;
    writeFileSync(storyFile, `${JSON.stringify(made.story, null, 2)}\n`);
  } else writeFileSync(storyFile, `${JSON.stringify(reelStory(reel), null, 2)}\n`);
  writeLicence(target, `assets/${asset}.licence.json`, { source: basename(video), licence: 'own recording', licenceUrl: null, author: null, credit: null, providerPage: null, retrieved: new Date().toISOString().slice(0, 10) });

  // 10: the report
  const rel = (f) => { const r = relative(process.cwd(), f); return r.startsWith('..') ? f : r; };
  const look = o.brand ? `--brand ${o.brand}${o.motion ? ` --motion ${o.motion}` : ''}` : `--style ${o.style}`;
  const again = `mm reel ${rel(video)} --words ${rel(wordsFile)} ${look} --dir ${rel(target)} --cuts ${rel(join(target, 'cuts.approved.json'))}${o.plan ? ` --plan ${rel(resolve(o.plan))}` : ''} --platform ${o.platform} --fps ${o.fps}${o.music ? ` --music ${rel(resolve(o.music))}` : ''}${o.format ? ` --format ${o.format}` : ''} --force`;
  for (const l of reportLines({ recording: info.duration, reel: edit.duration, doc: { cuts: approved.cuts }, again, inserts: insertLines(planned.scenes), notes: [...planned.notes, ...notesOfFormat] })) say(l);
  if (music) { say(music.line); say(`the music's licence is unknown until its terms are written in ${relative(ROOT, join(target, 'assets/gen/music-fit.licence.json'))}`); }

  // 9: the gate, then the export
  const checked = run(['check', target, '--quiet']);
  if (checked !== 0) { console.error(`mm reel: the gate stopped the film (exit ${checked}); see ${relative(ROOT, join(target, 'out/check.json'))}`); return checked === 2 ? 2 : 1; }
  if (o.check) return 0;
  const exported = run(['export', target, '--fps', String(o.fps), '--force']);
  if (exported !== 0) return exported === 2 ? 2 : 1;
  const sounded = run(['sound', target]);   // the export writes a silent track; this lays the cut voice under the picture
  return sounded === 0 ? 0 : sounded === 2 ? 2 : 1;
}

runMain(import.meta, main);
