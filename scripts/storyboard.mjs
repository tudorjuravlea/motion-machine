#!/usr/bin/env node
// mm storyboard <piece> [--board <file>] [--format F] [--port N] [--open] [--page]
// The storyboard with options: one row for each scene, up to three finished pictures to choose between. The agent writes the board
// (<piece>/board.json: { title, scenes: [{ id, about, say, options: [{ title, why, scene }] }] }, `scene` being a story scene without
// its id); this photographs every option in the piece's own style, early, half-way and finished, and shows one page of radio buttons.
// It serves the page on 127.0.0.1 and waits. When the person sends it, the chosen scenes become the piece's story.json and the
// choices are written to <piece>/out/storyboard/picks.json. A row answered in words instead ("want something else here?") leaves the
// story as it was and says which row to draw again. --page writes the page and ends.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';
import { ROOT, framePng, openPiece } from './lib/browser.mjs';
import { UsageError, resolvePiece, runMain, usageText } from './lib/cli.mjs';
import { workDir } from './lib/project.mjs';
import { validators } from './lib/validate.mjs';
import { kitSpecifier } from './new.mjs';
import { storyboardPage } from './pick/page.mjs';
import { openUrl, servePicks } from './pick/serve.mjs';

export const MAX_OPTIONS = 3;
const MOMENTS = [0.25, 0.55, 1];   // of the scene, the last being its end
const WIDTH = 480;                 // px of a picture on the page
const ID = /^[a-z][a-z0-9-]{0,30}$/;
const readJson = (file, what) => { try { return JSON.parse(readFileSync(file, 'utf8')); } catch (e) { throw new UsageError(`storyboard: ${what} cannot be read: ${e.message}`); } };
const letter = (i) => 'abc'[i];

/** The board, checked: [{ id, about, say, options: [{ id, title, why, scene }] }]. Every fault names its row. */
export function readBoard(board) {
  const bad = (m) => new UsageError(`storyboard: ${m}`);
  if (!Array.isArray(board?.scenes) || !board.scenes.length) throw bad('the board has no scenes');
  const seen = new Set();
  return board.scenes.map((r, i) => {
    const at = `scene ${i + 1}`;
    if (!ID.test(r.id ?? '') || seen.has(r.id)) throw bad(`${at} needs an id of its own, in lowercase letters, digits and hyphens`);
    seen.add(r.id);
    if (typeof r.about !== 'string' || !r.about.trim()) throw bad(`${at} (${r.id}) needs "about": what happens, in a few words`);
    if (!Array.isArray(r.options) || !r.options.length || r.options.length > MAX_OPTIONS) throw bad(`${at} (${r.id}) needs one to ${MAX_OPTIONS} options`);
    return {
      id: r.id, about: r.about.trim(), say: r.say ?? '',
      options: r.options.map((o, k) => {
        if (typeof o.title !== 'string' || !o.title.trim()) throw bad(`${at}, option ${k + 1} needs a title`);
        if (!o.scene || typeof o.scene !== 'object') throw bad(`${at}, option ${k + 1} needs a scene`);
        if (!(o.scene.duration > 0)) throw bad(`${at}, option ${k + 1}: its scene needs a duration in seconds`);
        return { id: letter(k), title: o.title.trim(), why: o.why?.trim() || null, scene: o.scene };
      }),
    };
  });
}

/** One option as a story scene: the row's id and words, unless the option has its own words. */
const sceneOf = (row, option, id = row.id) => ({ move: null, ...option.scene, id, say: option.scene.say ?? row.say });

function checked(story, what) {
  const check = validators().story;
  if (!check(story)) throw new UsageError(`storyboard: ${what} does not match contracts/story.schema.json: ${check.errors.slice(0, 3).map((e) => `${e.instancePath || '/'} ${e.message}`).join('; ')}`);
  return story;
}

/** Every option as one story, each in on a straight cut, so a picture never shows the scene before it, and with no cues: a picture is silent. */
export const previewStory = (story, rows) => checked({
  ...story, audio: { track: null, bpm: null, beats: null },
  scenes: rows.flatMap((r) => r.options.map((o) => { const { position, cutParams, cutCue, ...s } = sceneOf(r, o, `${r.id}-${o.id}`); return { ...s, cut: 'transitions/hard-cut', beats: s.beats?.map(({ cue, ...b }) => b) }; })),
}, 'an option');

/** The story of the chosen options, or null when a row has no choice. */
export function chosenStory(story, rows, picks) {
  const scenes = rows.map((r) => { const o = r.options.find((x) => x.id === picks[r.id]); return o ? sceneOf(r, o) : null; });
  return scenes.includes(null) ? null : checked({ ...story, scenes }, 'the chosen story');
}

/** An answer from the page, checked against the board: { picks, notes }; every row has one or the other. */
export function readAnswer(body, rows) {
  const picks = {}, notes = {};
  for (const r of rows) {
    const p = body?.picks?.[r.id] ?? null, n = body?.notes?.[r.id] ?? '';
    if (p !== null && !r.options.some((o) => o.id === p)) throw new Error(`${r.id}: no such option`);
    if (typeof n !== 'string' || n.length > 1000) throw new Error(`${r.id}: the note is not a text of up to 1000 characters`);
    if (p === null && !n.trim()) throw new Error(`${r.id}: nothing chosen`);
    picks[r.id] = p;
    if (n.trim()) notes[r.id] = n.trim();
  }
  return { picks, notes };
}

/** Photographs every option of the board in the piece's style: the rows with each option's three pictures as JPEG data URIs. */
export async function photographBoard(dir, story, rows, { format } = {}) {
  const work = workDir(ROOT, dir, 'board');   // a copy to draw from: the piece itself is not touched
  try {
    rmSync(work, { recursive: true, force: true });
    cpSync(dir, work, { recursive: true, filter: (f) => !['out', 'capture'].includes(relative(dir, f).split(sep)[0]) });
    const js = join(work, 'piece.js');
    writeFileSync(js, readFileSync(js, 'utf8').replace(/(from\s+['"])[^'"]*runtime\/kit\/kit\.js(['"])/, `$1${kitSpecifier(work)}$2`));
    writeFileSync(join(work, 'story.json'), `${JSON.stringify(previewStory(story, rows), null, 2)}\n`);
    const opened = await openPiece(work, { format });
    try {
      if (opened.errors.length) throw new UsageError(`storyboard: an option does not draw: ${opened.errors[0]}`);
      const scenes = await opened.page.evaluate(() => window.mm.schedule.scenes.map(({ id, start, end }) => ({ id, start, end })));
      const small = await opened.browser.newPage();
      const jpeg = (png) => small.evaluate(async ([src, w]) => {
        const i = new Image(); i.src = src; await i.decode();
        const c = document.createElement('canvas'); c.width = w; c.height = Math.round(i.height * w / i.width);
        const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height);
        return c.toDataURL('image/jpeg', 0.86);
      }, [`data:image/png;base64,${png.toString('base64')}`, WIDTH]);
      const out = [];
      for (const r of rows) {
        const options = [];
        for (const o of r.options) {
          const s = scenes.find((x) => x.id === `${r.id}-${o.id}`), frames = [];
          for (const k of MOMENTS) frames.push(await jpeg(await framePng(opened.page, Math.min(s.start + (s.end - s.start) * k, s.end - 0.05))));
          options.push({ id: o.id, title: o.title, why: o.why, seconds: o.scene.duration, frames });
        }
        out.push({ id: r.id, about: r.about, say: r.say, options });
      }
      return { rows: out, shape: opened.format };
    } finally { await opened.close(); }
  } finally { rmSync(work, { recursive: true, force: true }); }
}

runMain(import.meta, async () => {
  const { values: v, positionals } = parseArgs({ allowPositionals: true, options: { board: { type: 'string' }, format: { type: 'string' }, port: { type: 'string' }, open: { type: 'boolean', default: false }, page: { type: 'boolean', default: false } } });
  if (positionals.length !== 1) throw new UsageError(`storyboard: name a piece\n${usageText('storyboard')}`);
  const port = v.port === undefined ? 0 : /^\d{1,5}$/.test(v.port) && Number(v.port) <= 65535 ? Number(v.port) : NaN;
  if (Number.isNaN(port)) throw new UsageError('storyboard: --port takes a port number (0 to 65535)');
  const dir = resolvePiece(positionals[0]), boardFile = v.board ? resolve(v.board) : join(dir, 'board.json');
  if (!existsSync(boardFile)) throw new UsageError(`storyboard: no board at ${boardFile}; write it first: { "title": "…", "scenes": [{ "id", "about", "say", "options": [{ "title", "why", "scene" }] }] }`);
  const board = readJson(boardFile, 'the board'), rows = readBoard(board), story = readJson(join(dir, 'story.json'), 'the story');
  if (story.kind !== 'film') throw new UsageError('storyboard: a board is for a film; a deck is chosen press by press in the studio');
  const styleFile = join(dir, 'style.json'), style = readJson(styleFile, 'the style');
  const shot = await photographBoard(dir, story, rows, { format: v.format ?? story.formats[0] });
  const html = storyboardPage({ style, styleFile, title: board.title?.trim() || story.title, rows: shot.rows });
  const out = join(dir, 'out', 'storyboard');
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'storyboard.html'), html);
  if (v.page) { console.log(`wrote ${join(out, 'storyboard.html')}`); return 0; }
  const s = await servePicks({ html, port, accept: (b) => readAnswer(b, rows) });
  console.log(`storyboard ${s.url}\n  waiting for the choices; Ctrl-C to stop`);
  if (v.open) openUrl(s.url);
  const { picks, notes } = await s.answer;
  await s.close();
  writeFileSync(join(out, 'picks.json'), `${JSON.stringify({ picks, notes }, null, 2)}\n`);
  for (const r of rows) console.log(`  ${r.about}: ${r.options.find((o) => o.id === picks[r.id])?.title ?? 'something else'}${notes[r.id] ? `; they said: "${notes[r.id]}"` : ''}`);
  const made = Object.keys(notes).length ? null : chosenStory(story, rows, picks);
  if (!made) { console.log('some rows ask for something else: change those rows in the board and run this again; the story was not changed'); return 0; }
  writeFileSync(join(dir, 'story.json'), `${JSON.stringify(made, null, 2)}\n`);
  console.log(`wrote ${join(dir, 'story.json')}: ${made.scenes.length} scenes, ${Math.round(made.scenes.reduce((n, x) => n + x.duration, 0) * 10) / 10} s\n  next: node scripts/mm.mjs check ${positionals[0]}`);
  return 0;
});
