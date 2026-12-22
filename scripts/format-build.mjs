#!/usr/bin/env node
// mm format build --format <name|path> --content <content.json> (--style <preset|path> | --preset <name> | --brand <name|path> [--motion <name|path>])
//   (--id <id> | --dir <folder>) [--platform reels|tiktok|shorts] [--fps 30] [--force] [--check]
// A story from a format (SPEC §3a) and a content file (contracts/format-content.schema.json): the title, the scenes each naming a part of the
// format and filling its slots, and a voice, music or a recording where the format takes them. The format gives each scene its layout, entrances,
// exits, cut and length; `formatStory` (scripts/lib/format.mjs) writes the story and says what it could not do exactly. The piece is written
// with the format beside the story (format.json), the story stamped `generator`, the story checked against the schema before it is written, then the
// gate runs, the film is exported and the sound laid (`mm sound`). A recording goes through the same review, approved cuts, preparing and cut as `mm reel`
// (scripts/lib/reel-run.mjs); a voice file is copied in with its words (`mm gen import --kind voice`); music is fitted to the film's length on bar lines
// when its grid is usable (the cuts then land on the bar lines the format asks for); a picture a slot names (assets/x.svg) is copied from the same
// path beside the content file, with its licence record. A piece written by another command is never overwritten; one
// written by this needs --force. --check stops before the export. Nothing is bought here.
// Exit 0 done, 1 the gate or a tool failed, 2 usage or setup.
import { cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, normalize, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { ROOT } from './lib/browser.mjs';
import { UsageError, runMain } from './lib/cli.mjs';
import { probe } from './lib/ffmpeg.mjs';
import { DEFAULTS } from './lib/footage.mjs';
import { FORMAT_GENERATOR, formatStory, loadFormat, showsWhole } from './lib/format.mjs';
import { clear, inside, musicFor, prepareFootage, run } from './lib/reel-run.mjs';
import { validators } from './lib/validate.mjs';
import { main as gen } from './gen.mjs';
import { newPiece } from './new.mjs';
import { probeInput } from './showcase.mjs';

const PLATFORMS = ['reels', 'tiktok', 'shorts'];
const fail = (m) => new UsageError(m);
const say = (m) => console.log(`mm format build: ${m}`);

/** argv after `mm format build` to options; a usage mistake throws before any file is read. */
export function parseBuild(argv) {
  const { values: v, positionals: p } = parseArgs({ args: argv, allowPositionals: true, strict: true, options: {
    format: { type: 'string' }, content: { type: 'string' }, style: { type: 'string' }, preset: { type: 'string' }, brand: { type: 'string' }, motion: { type: 'string' },
    id: { type: 'string' }, dir: { type: 'string' }, platform: { type: 'string' }, fps: { type: 'string' }, check: { type: 'boolean' }, force: { type: 'boolean' } } });
  if (p.length) throw fail('mm format build takes flags only');
  if (!v.format) throw fail('give --format: a name from styles/formats/ or a path');
  if (!v.content) throw fail('give --content <content.json>');
  if (v.style && v.preset) throw fail('--style and --preset name the same thing; give one');
  if (v.motion && !v.brand) throw fail('--motion goes with --brand; a --style is already a brand and a motion');
  if (!v.style && !v.preset && !v.brand) throw fail('give a style: --style (or --preset) a preset name from styles/presets/ or a path to a style.json, or --brand with an optional --motion');
  if ((v.style || v.preset) && v.brand) throw fail('--style and --brand name two looks; give one');
  if (!v.id && !v.dir) throw fail('give --id (the piece is written to pieces/<id>/) or --dir <folder inside the repo>');
  if (v.platform && !PLATFORMS.includes(v.platform)) throw fail(`--platform takes ${PLATFORMS.join(', ')}, not ${v.platform}`);
  const fps = v.fps == null ? 30 : Number(v.fps);
  if (!(fps >= 5 && fps <= 60)) throw fail(`--fps takes 5 to 60, not ${v.fps}`);
  return { format: v.format, content: v.content, style: v.style ?? v.preset ?? null, brand: v.brand ?? null, motion: v.motion ?? null, id: v.id ?? null, dir: v.dir ?? null, platform: v.platform ?? null, fps, check: !!v.check, force: !!v.force };
}

/** The content file, read and checked against its contract; its file names made absolute from its own folder. */
export function readContent(file) {
  let content;
  try { content = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { throw fail(`--content: cannot read ${file}: ${e.message}`); }
  const v = validators().formatContent;
  if (!v(content)) throw fail(`--content does not match contracts/format-content.schema.json: ${v.errors.slice(0, 3).map((e) => `${e.instancePath || '/'} ${e.message}`).join('; ')}`);
  const base = dirname(resolve(file)), at = (f) => (isAbsolute(f) ? f : resolve(base, f));
  const files = {
    voice: content.voice ? { track: at(content.voice.track), words: at(content.voice.words) } : null,
    footage: content.footage ? { video: at(content.footage.video), words: at(content.footage.words) } : null,
    music: content.music ? at(content.music) : null,
  };
  for (const [what, f] of [['voice.track', files.voice?.track], ['voice.words', files.voice?.words], ['footage.video', files.footage?.video], ['footage.words', files.footage?.words], ['music', files.music]]) if (f && !existsSync(f)) throw fail(`--content: ${what}: no such file: ${f}`);
  return { content, files };
}

/**
 * Writes the piece: the scaffold with the format beside the story, the voice, recording and music taken in, and the story. No gate, no export.
 * { target, story, notes, lines (what to report) }. Throws a UsageError for anything the format or the content cannot take.
 */
export async function buildPiece({ format: formatArg, content: contentFile, style = null, brand = null, motion = null, id = null, dir = null, platform = null, fps = 30, force = false }) {
  const { file: formatFile, format } = loadFormat(formatArg);
  const { content, files } = readContent(resolve(contentFile));
  const target = dir ? resolve(dir) : join(ROOT, 'pieces', id);
  for (const f of Object.values(files).flatMap((x) => (x && typeof x === 'object' ? Object.values(x) : [x])).filter(Boolean)) if (inside(f, target)) throw fail(`${basename(f)} sits inside the piece that is being written; keep it outside`);
  // a story that cannot be made says so before anything is written: the order, the slots and the words are judged on a dry run
  if (!files.voice && !files.footage) formatStory({ format, content, fps, id: 'check' });
  clear(target, force, { generator: FORMAT_GENERATOR, who: 'mm format build' });
  newPiece({ kind: 'film', style, brand, motion, id, dir: dir ? target : null, format: formatFile });
  const storyFile = join(target, 'story.json'), skeleton = JSON.parse(readFileSync(storyFile, 'utf8'));
  writeFileSync(storyFile, `${JSON.stringify({ ...skeleton, generator: FORMAT_GENERATOR }, null, 2)}\n`);   // a half-written piece is still this script's
  const lines = [];
  const pieceId = skeleton.id;
  let words = [], duration = null, track = null, asset = null;

  if (files.footage) {   // the recording, through the reel's own steps
    const info = probeInput(files.footage.video, 'video');
    const { approved, asset: made, edit } = await prepareFootage({ video: files.footage.video, wordsFile: files.footage.words, given: null, maxPause: DEFAULTS.maxPause, target, fps, info, say, whole: showsWhole(format) });
    asset = made; words = edit.words ?? []; duration = edit.duration; track = `assets/${asset}/voice.wav`;
    lines.push(`recording: ${Math.round(info.duration * 10) / 10} s, film: ${Math.round(duration * 10) / 10} s, cuts made: ${approved.cuts.filter((c) => c.approved).length}`);
  } else if (files.voice) {   // a voice made elsewhere, with its words
    const errs = [];
    const code = await gen(['import', '--piece', target, '--name', 'voice', '--file', files.voice.track, '--kind', 'voice', '--words', files.voice.words], { cwd: process.cwd(), out: () => {}, err: (m) => errs.push(m) });
    if (code) throw fail(`the voice could not be copied into the piece: ${errs[0] ?? 'see mm gen import'}`);
    const ext = basename(files.voice.track).split('.').pop().toLowerCase();
    track = `assets/gen/voice.${ext}`;
    words = JSON.parse(readFileSync(join(target, 'assets/gen/voice.words.json'), 'utf8'));
    duration = Number(probe(files.voice.track).format?.duration);
    if (!(duration > 0)) throw fail(`the voice's length could not be read: ${basename(files.voice.track)}`);
  }

  // music: fitted to the film's length, and its grid then times the cuts. Without a voice the length is the story's own, found on a first pass.
  let music = null, grid = null;
  if (files.music) {
    const seconds = duration ?? Math.round(formatStory({ format, content, fps, id: pieceId, music: { track: 'x' } }).story.scenes.reduce((n, s) => n + s.duration, 0) * 1000) / 1000;
    music = await musicFor(files.music, target, seconds);
    lines.push(music.line, `the music's licence is unknown until its terms are written in ${relative(ROOT, join(target, 'assets/gen/music-fit.licence.json'))}`);
    if (music.beats) grid = JSON.parse(readFileSync(join(target, music.beats), 'utf8'));
  }

  const { story, notes } = formatStory({ format, content, words, duration, grid, fps, id: pieceId, platform, asset, track, music });
  const check = validators().story;
  if (!check(story)) throw fail(`the story made from this format and content does not match contracts/story.schema.json: ${check.errors.slice(0, 3).map((e) => `${e.instancePath || '/'} ${e.message}`).join('; ')}`);
  writeFileSync(storyFile, `${JSON.stringify(story, null, 2)}\n`);
  // the pictures the slots name: copied from the same path beside the content file; one that is not there is left for the gate to name (G-LOCAL)
  const base = dirname(resolve(contentFile));
  for (const name of new Set(story.scenes.flatMap((s) => s.beats.map((b) => b.asset)).filter(Boolean).map(normalize))) {
    if (!name.startsWith('assets/') || existsSync(join(target, name))) continue;
    for (const f of [name, name.replace(/(\.\w+|\/)$/, '.licence.json')]) if (existsSync(join(base, f))) cpSync(join(base, f), join(target, f), { recursive: true });
  }
  return { target, story, notes, lines };
}

async function main() {
  const o = parseBuild(process.argv.slice(2));
  const { target, story, notes, lines } = await buildPiece(o);
  const total = story.scenes.reduce((n, s) => n + s.duration, 0);
  say(`${story.scenes.length} scenes, ${Math.round(total * 100) / 100} s, ${story.scenes.map((s) => s.part).join(' ')}`);
  for (const l of lines) say(l);
  for (const n of notes) say(`note: ${n}`);
  const checked = run(['check', target, '--quiet']);
  if (checked !== 0) { console.error(`mm format build: the gate stopped the film (exit ${checked}); see ${relative(ROOT, join(target, 'out/check.json'))}`); return checked === 2 ? 2 : 1; }
  if (o.check) return 0;
  const exported = run(['export', target, '--fps', String(o.fps), '--force']);
  if (exported !== 0) return exported === 2 ? 2 : 1;
  const sounded = run(['sound', target]);
  return sounded === 0 ? 0 : sounded === 2 ? 2 : 1;
}

runMain(import.meta, main);
