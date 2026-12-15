#!/usr/bin/env node
// mm post [piece] --to <platform>[,<platform>…] [--caption "…"] [--title "…"] [--tags a,b] [--defaults <post.json>] [--out <dir>] [--open]
// A finished film made ready to post by hand on reels, tiktok, shorts, stories or linkedin. For each platform it
// writes <out>/<platform>/ (default out/post/<platform>/): the exported MP4 in the shape that platform takes, named
// <id>-<platform>.mp4; caption.txt (the caption, the brand's footer, the credits owed, a line saying what is
// generated or dubbed, the hashtags), title.txt where the platform has a title; and post.md, a short page of what
// goes where, which label to switch on and what to look at first. <out>/post.json lists it all.
// It posts nothing, signs in nowhere and holds no account. --open then opens each folder and each platform's own
// upload page in the browser; the person uploads and presses the button.
// The caption is --caption, else the story's share caption (the words of share-copy.txt); the title is --title,
// else the story's title. --defaults is a brand's post.json ({ enabled, tags, footer }), as `mm skill new` writes
// it: while its "enabled" is false the command refuses, so a brand's posting stays off until someone switches it on.
// A caption or title over the platform's limit, too many hashtags, or no export in a shape the platform takes
// stops that run before anything is written. A film longer than the platform takes is a note, as is a vertical
// film whose story names no platform (W-ZONE then never checked the app's bands).
// Exit 0 written, 2 usage, a refused caption, or no export.
import { spawn } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { UsageError, isArgsError, resolvePiece, usageText } from './lib/cli.mjs';
import { provenanceOf } from './lib/export-meta.mjs';
import { probe } from './lib/ffmpeg.mjs';
import { creditsFor } from './lib/licence.mjs';
import { PLATFORMS, captionFor, pickFormat, postMd, syntheticOf, tagsOf } from './lib/post.mjs';
import { shareDescription, shareTitle } from './lib/share.mjs';

const json = (v) => `${JSON.stringify(v, null, 2)}\n`;
const r1 = (x) => Math.round(x * 10) / 10;

function readDefaults(file) {
  let d;
  try { d = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { throw new UsageError(`--defaults: cannot read ${file}: ${e.message}`); }
  if (typeof d !== 'object' || d === null || Array.isArray(d) || (d.tags != null && !Array.isArray(d.tags)) || (d.footer != null && typeof d.footer !== 'string')) throw new UsageError(`--defaults: ${file} must be { "enabled": true|false, "tags": [...], "footer": "…" }`);
  if (d.enabled !== true) throw new UsageError(`posting is switched off for this brand: set "enabled" to true in ${file} to use it. Nothing was written`);
  return d;
}

/** Opens a folder or an address with the platform's opener; never throws. MM_NO_OPEN=1 only says what it would open. */
function open(target, out) {
  if (process.env.MM_NO_OPEN === '1') { out(`post: would open ${target}`); return; }
  const [cmd, args] = process.platform === 'darwin' ? ['open', [target]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '""', target]] : ['xdg-open', [target]];
  try { const c = spawn(cmd, args, { stdio: 'ignore', detached: true }); c.on('error', () => out(`post: could not open ${target}; open it yourself`)); c.unref(); } catch { out(`post: could not open ${target}; open it yourself`); }
}

export async function main(argv, { out = console.log, err = console.error } = {}) {
  try {
    const { values: v, positionals } = parseArgs({ args: argv, allowPositionals: true, strict: true, options: {
      to: { type: 'string' }, caption: { type: 'string' }, title: { type: 'string' }, tags: { type: 'string' }, defaults: { type: 'string' }, out: { type: 'string' }, open: { type: 'boolean' } } });
    if (positionals.length > 1 || !v.to) throw new UsageError(usageText('post'));
    const platforms = [...new Set(v.to.split(',').map((s) => s.trim()).filter(Boolean))];
    const unknown = platforms.filter((p) => !PLATFORMS[p]);
    if (!platforms.length || unknown.length) throw new UsageError(`--to takes ${Object.keys(PLATFORMS).join(', ')}${unknown.length ? `, not ${unknown.join(', ')}` : ''}`);
    const defaults = v.defaults ? readDefaults(v.defaults) : {};
    const dir = resolvePiece(positionals[0]);
    let story, style = null;
    try { story = JSON.parse(readFileSync(join(dir, 'story.json'), 'utf8')); } catch (e) { throw new UsageError(`story.json: ${e.message}`); }
    try { style = JSON.parse(readFileSync(join(dir, 'style.json'), 'utf8')); } catch { /* credits then come from the story's assets alone */ }
    if (story.kind === 'deck') throw new UsageError('mm post is for films: a deck is shared as a page (mm share)');
    const here = relative(process.cwd(), dir) || '.';
    const exported = (story.formats ?? []).filter((f) => existsSync(join(dir, 'out', `${story.id}-${f}.mp4`)));
    if (!exported.length) throw new UsageError(`no export in ${join(dir, 'out')}: run \`mm export ${here}\` first`);

    const tags = tagsOf([...(defaults.tags ?? []), ...tagsOf(v.tags)]);
    const credits = creditsFor({ dir, story, style }).map((c) => c.text);
    const synthetic = syntheticOf({ generated: provenanceOf(dir), track: story.audio?.track ?? null });
    const words = { caption: v.caption ?? shareDescription(story), title: v.title ?? shareTitle(story), footer: defaults.footer ?? '', credits, tags, synthetic };

    // every platform is planned before anything is written: one refused caption writes nothing
    const plans = [], problems = [];
    for (const platform of platforms) {
      const p = PLATFORMS[platform];
      const format = pickFormat(platform, exported);
      if (!format) { problems.push(`${p.name} takes ${p.formats.join(' or ')} and this piece has exported ${exported.join(', ')}: add the shape to the story's formats and run \`mm export ${here}\``); continue; }
      const c = captionFor(platform, words);
      problems.push(...c.problems);
      const source = join(dir, 'out', `${story.id}-${format}.mp4`);
      const seconds = r1(Number(probe(source).format?.duration) || 0);
      const notes = [...c.notes];
      if (seconds > p.maxS) notes.push(`the film is ${seconds} s and ${p.name} takes about ${p.maxS} s: it may be refused or cut`);
      if (format === '9x16' && story.platform !== platform && story.platform !== 'all') notes.push(`the story's "platform" is ${story.platform ? `"${story.platform}"` : 'not set'}, so the check never measured ${p.name}'s own bands: set it to "${platform}" (or "all") and run mm check to see whether words sit under the app's buttons`);
      if (statSync(join(dir, 'story.json')).mtimeMs > statSync(source).mtimeMs) notes.push('story.json changed after this export: export again so the post shows the story as it is now');
      plans.push({ platform, format, source, seconds, file: `${story.id}-${platform}.mp4`, caption: c.text, title: c.title, synthetic, notes });
    }
    if (problems.length) throw new UsageError(`nothing was written:\n${problems.map((p) => `  - ${p}`).join('\n')}`);

    const target = resolve(v.out ?? join(dir, 'out', 'post'));
    for (const plan of plans) {
      const folder = join(target, plan.platform);
      if (existsSync(folder) && !existsSync(join(folder, 'post.md'))) throw new UsageError(`${folder} exists and is not a folder mm post made: name another with --out`);
      rmSync(folder, { recursive: true, force: true });
      mkdirSync(folder, { recursive: true });
      copyFileSync(plan.source, join(folder, plan.file));
      if (plan.caption) writeFileSync(join(folder, 'caption.txt'), `${plan.caption}\n`);
      if (plan.title) writeFileSync(join(folder, 'title.txt'), `${plan.title}\n`);
      writeFileSync(join(folder, 'post.md'), postMd(plan));
    }
    writeFileSync(join(target, 'post.json'), json({ tool: 'mm post', version: 1, piece: story.id, posted: false, synthetic,
      platforms: plans.map((p) => ({ platform: p.platform, name: PLATFORMS[p.platform].name, folder: p.platform, file: p.file, format: p.format, seconds: p.seconds, caption: p.caption ? 'caption.txt' : null, title: p.title ? 'title.txt' : null, page: PLATFORMS[p.platform].page, label: synthetic.length ? PLATFORMS[p.platform].label : null, notes: p.notes })) }));

    for (const p of plans) {
      out(`post: ${PLATFORMS[p.platform].name}: ${join(target, p.platform)} (${p.format}, ${p.seconds} s${p.caption ? `, caption ${[...p.caption].length} characters` : ', no caption'})`);
      for (const n of p.notes) err(`post: ${p.platform}: ${n}`);
    }
    if (synthetic.length) out(`post: label it: ${synthetic.map((s) => s.say).join('; ')}. Each post.md says which switch that is.`);
    out('post: nothing was posted. Read each post.md, then upload the file and paste the caption yourself.');
    if (v.open) for (const p of plans) { open(join(target, p.platform), out); if (PLATFORMS[p.platform].page) open(PLATFORMS[p.platform].page, out); }
    return 0;
  } catch (e) {
    if (isArgsError(e)) { err(`mm post: ${e.message}\n${usageText('post')}`); return 2; }
    if (e instanceof UsageError) { err(`mm post: ${e.message}`); return e.exitCode ?? 2; }
    throw e;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main(process.argv.slice(2)).then((c) => { process.exitCode = c; }, (e) => { console.error(`mm: ${e?.message ?? e}`); process.exitCode = 2; });
