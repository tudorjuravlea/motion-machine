// mm export [piece] [--fps 30] [--sub 1] [--formats 9x16,1x1,4x5,16x9] [--force] [--prove] [--one-file] [--workers N] [--redraw] [--draft]   (SPEC §2.8, §2.10, §8)
//   film: out/<id>-<format>.mp4 per format · out/poster.png · out/loop_check.mp4 · out/export.json
//   both: out/share-copy.txt, one caption (the story's `share`, else its hook, closing headline and link)
//   deck: out/deck/ (standalone) · out/handout.pdf (one page per rest, set in the brand's bundled faces) ·
//         out/walkthrough.mp4 (starts on rest 0; every press plays its transition, then holds its rest)
// --sub defaults to 1 (blending instants ghosts moving text). Above 1 the gate's W-SUB hook is
// asked whether this piece would ghost, and a WARN lands in the manifest and on stderr.
// Refuses while out/check.json is missing, holds a FAIL, did not finish, names another story version
// or does not cover a format asked for (exit 1) unless --force, which stamps the
// MP4 metadata comment `UNCHECKED`. One export of a piece at a time: it holds out/export.lock for its
// run (a second exporter exits 2), and the story it pinned must still be story.json when the
// render ends, or nothing is renamed into out/ (exit 1). The poster and loop check are frames of the
// story's first format, so they are written only when that format is in the run.
// --prove renders every frame again in a fresh page in reverse order, and again in one page in a shuffled order, and exits 1 on any
// byte difference (order independence, SPEC §2.5).
// --workers N (films; default max(1, min(4, floor(cpus / 2))), at most 16, and at most one page per
// 512 MiB of memory) draws frames in N pages and feeds the one encoder in order (see renderFilm); decks
// draw in one page. out/export.json records `workers` (and `workersRequested` when more were asked than
// drew), the pages that drew each file (`pages`), the frames redrawn on a fresh page after a page stalled
// or crashed (`redrawn`, when any) and the capture seconds (`captureS`, per file and in all).
// A frame the page says is the picture before it is not photographed again (scripts/lib/browser.mjs, frameReuse): the page
// compares its markup and fields with the last photograph's, never trusts a canvas, a video or an embedded page that shows,
// and every run of reused frames is checked against one real photograph; a difference stops the export. --redraw photographs
// every frame. out/export.json records `drawn` and `reused` per file. --prove draws every frame for real, as before.
// --encoder software|auto|videotoolbox (default software): software is x264, the bit-exact encode the
// proof is about; auto and videotoolbox use the Mac's hardware H.264 when ffmpeg lists it and fall back
// to software when it does not, and never with --prove. out/export.json records `encoder` (requested, used).
// Once the files are in place they are read back (scripts/lib/export-qa.mjs): out/export-qa.json, the
// seam sheet out/export-qa-seams-<format>.png, `qa` in out/export.json; a failed check exits 1 (and
// --prove then says not proved). The mix is muxed later by `mm sound`; `mm verify-export` reads the final file.
// --alpha (films) draws with a transparent canvas and writes <id>-<format>.webm (VP9 with alpha) instead of an MP4;
// --alpha-mov adds <id>-<format>.mov (ProRes 4444) for editors. No sound track, poster, loop check or GIF; software encoder.
// The read-back (QA-ALPHA) decodes the alpha channel: a corner the page left clear is clear, a pixel it drew solid is solid.
// --draft (films) is a fast look, never the file to ship: the frames are drawn on the graphics card, which is quicker on a
// piece with 3D or glow, differs from the software draw on the edges of letters and shapes, and is not byte-repeatable.
// It writes only out/draft/<id>-<format>.mp4 (stamped DRAFT) and out/draft/draft.json, asks nothing of the gate, runs no
// read-back, and leaves out/export.json and every exported file as they were. Hardware H.264 unless --encoder says
// otherwise. With no graphics card it draws in software and says so. Not with --prove, --alpha, --gif or --sprite.
// The file's tags come from the story and never from the clock (scripts/lib/export-meta.mjs): title, description,
// and the story's `date` as the creation time. --fps 29.97 is written as 30000/1001 (scripts/lib/frame-rate.mjs).
// A film's outputs (MP4s, GIFs, poster, loop check) are written under staged `.partial` names and
// renamed together only once every format is in: a run that fails, or is interrupted, leaves out/
// as the previous run left it. Interrupted (Ctrl-C, SIGTERM, SIGHUP, a closed output pipe),
// it removes what it staged, stops ffmpeg and Chromium, and exits 130, 143, 129 or 141.
// What is deterministic: the frames (PNG SHA-256, whatever --workers), hence the encoded streams; and,
// as the encoder's mux does not depend on arrival timing (ffmpeg.mjs, -max_interleave_delta 0), the
// MP4's bytes for the same frames, ffmpeg build and arguments.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { cpus, totalmem } from 'node:os';
import { basename, extname, join } from 'node:path';
import { parseArgs } from 'node:util';
import { ROOT, VIEWPORTS, drawnBy, frameHeldCheck, framePng, frameReuse, launchDraftBrowser, openPiece, pageGone, serveRoot, softwareDrawn, launchBrowser } from './lib/browser.mjs';
import { ExportBusy, Unreadable, holdForExport } from './lib/story-edit.mjs';
import { versionOf } from './lib/story-version.mjs';
import { UsageError, fontFiles, resolvePiece, runMain } from './lib/cli.mjs';
import { isSafeFamily, unsafeStyleValues } from './lib/style-values.mjs';
import { ALPHA_KINDS, assertTools, chooseEncoder, loopSeam, probe, runFfmpeg, ssim, startEncoder } from './lib/ffmpeg.mjs';
import { exactFps } from './lib/frame-rate.mjs';
import { exportMeta } from './lib/export-meta.mjs';
import { stayAwake } from './lib/awake.mjs';
import { displayText } from './lib/say.mjs';
import { verdictLines, verifyExport } from './lib/export-qa.mjs';
import { buildStandalone } from './lib/standalone.mjs';
import { buildDeckSprite } from './lib/deck-sound.mjs';
import { momentsOf } from './stills.mjs';
import { studioLine } from './lib/studio-link.mjs';

const sha = (buf) => createHash('sha256').update(buf).digest('hex');
const log = (...a) => process.stderr.write(a.join(' ') + '\n');

/**
 * { ok, why } from out/check.json: refuses a missing report, one that did not finish, one of another
 * story `version` (or naming none), one that checked an older `journal` head than the story's edit journal
 * now has (verify after edit; skipped when no head is passed), one that does not cover each of `formats`,
 * and any FAIL row.
 */
export function gateStatus(dir, { formats = [], version, journal } = {}) {
  const file = join(dir, 'out', 'check.json');
  if (!existsSync(file)) return { ok: false, why: `out/check.json is missing: run \`mm check\` first` };
  let report;
  try { report = JSON.parse(readFileSync(file, 'utf8')); } catch { return { ok: false, why: 'out/check.json is not valid JSON: run `mm check` again' }; }
  if (report.complete === false) return { ok: false, why: 'the last `mm check` did not finish (exit 2): run it again' };
  if (version !== undefined && !report.version) return { ok: false, why: 'out/check.json does not say which story it checked (an older gate wrote it): run `mm check` again' };
  if (version !== undefined && report.version !== version) return { ok: false, why: 'story.json changed since mm check ran: run `mm check` again' };
  // verify after edit: the journal's last receipt is the last edit; the check must have seen it (an edit that undid itself still counts)
  if (journal !== undefined && (report.journal ?? null) !== journal) {
    if (journal !== null && !('journal' in report)) return { ok: false, why: 'out/check.json does not say which edits it covered (an older gate wrote it): run `mm check` again' };
    return { ok: false, why: `the story was edited since mm check ran (the journal's last edit is ${journal ?? 'gone'}, the check covered ${report.journal ?? 'none'}): run \`mm check\` again` };
  }
  const missing = formats.filter((f) => !(report.formats ?? []).includes(f));
  if (missing.length) return { ok: false, why: `out/check.json does not cover ${missing.join(', ')} (it checked ${(report.formats ?? []).join(', ') || 'no named format'}): run \`mm check\` without --format` };
  const failed = (report.rules ?? []).filter((r) => r.status === 'FAIL').map((r) => r.id);
  return failed.length ? { ok: false, why: `mm check failed: ${failed.join(', ')}` } : { ok: true };
}

/** Throws when story.json is no longer the version the export pinned: an outside editor wrote it mid-render. */
function assertPinned(dir, version) {
  let now = null;
  try { now = versionOf(readFileSync(join(dir, 'story.json'), 'utf8')); } catch { /* gone: not the pinned story */ }
  if (now !== version) throw new UsageError("story.json changed during the export (an editor outside the studio and `mm timeline`?): the render was not kept (a film keeps its earlier MP4s, poster and loop check); run `mm check` and export again", 1);
}

// The caption (brag, MIT, restated): one, postable as is, out of copy the story already holds.
export const SHARE_CLICHES = ['excited to share', 'thrilled to announce', 'proud to announce', 'streamline your workflow', 'supercharge', 'game-changer', 'revolutionize'];
const sentence = (s) => (/[.!?…]$/.test(s) ? s : `${s}.`);

/** { text, source: 'story' | 'composed', banned[] }: the story's `share`, else hook + closing headline + link. */
export function shareCopy(story) {
  let text, source;
  if (story.share?.trim()) { text = story.share.trim(); source = 'story'; } else {
    const lead = (sc) => (sc?.beats.find((b) => b.slot === 'headline' && b.text?.trim()) ?? sc?.beats.find((b) => b.text?.trim()))?.text.trim();
    const lines = [...new Set([lead(story.scenes[0]), lead(story.scenes.at(-1))].filter(Boolean).map(sentence))];
    const link = story.cta?.url?.trim() || (story.cta?.text?.trim() && sentence(story.cta.text.trim()));
    text = [lines.join(' '), link].filter(Boolean).join('\n');
    source = 'composed';
  }
  const low = text.toLowerCase();
  return { text, source, banned: SHARE_CLICHES.filter((c) => low.includes(c)) };
}

const even = (n) => n - (n % 2);

/** The share of the frame interval the shutter is open: the instants of a frame lie in the half that ends on the frame (a 180 degree shutter). */
export const SHUTTER = 0.5;

/**
 * Frame n of a film at `fps`, with `sub` instants spread over the last SHUTTER of the frame interval, the last
 * of each group being the frame itself (the one that is kept). `cuts` are the times scenes start by a hard cut
 * (no cut duration): an instant before a cut that falls inside the span moves to the cut, so no frame blends
 * the outgoing scene into the incoming one.
 */
export const instantsOfFrame = (n, fps, sub, cuts = []) => {
  const end = n / fps;
  return Array.from({ length: sub }, (_, j) => {
    let t = Math.max(0, (n - SHUTTER * (sub - 1 - j) / sub) / fps);
    for (const c of cuts) if (t < c && c <= end) t = c;
    return t;
  });
};

/** Pages this machine's memory holds: one per 512 MiB, at least 1. A page drawing a 3D device holds a few hundred MB. */
export const memoryWorkers = () => Math.max(1, Math.floor(totalmem() / 2 ** 29));

/**
 * `--workers` when none is given: half the cores, at least 1, at most 4 and at most memoryWorkers.
 * `MM_WORKERS` (a positive whole number) lowers that further, for a machine that runs many exports at
 * once, such as a test run.
 */
export const defaultWorkers = () => {
  const auto = Math.max(1, Math.min(4, Math.floor(cpus().length / 2), memoryWorkers()));
  const cap = Number(process.env.MM_WORKERS);
  return Number.isInteger(cap) && cap >= 1 ? Math.min(auto, cap) : auto;
};

/** `--workers` at most: past this, pages only compete for the CPU, and held chunks grow. */
export const MAX_WORKERS = 16;
/** The pages an export draws in at most here: MAX_WORKERS, or fewer when memory holds fewer. */
export const maxWorkers = () => Math.min(MAX_WORKERS, memoryWorkers());

/** Frames per chunk at most: a chunk is a contiguous range that one page draws in order. */
export const CHUNK_FRAMES = 15;

// Interruption. While an export runs, a signal or a closed stdout/stderr pipe (`| head`)
// kills the live encoders, waits for them to go, removes every staged file and exits 128 + the
// signal (141 for the pipe); Playwright's own exit handler then kills Chromium. The browser is
// launched without Playwright's signal handlers: its SIGTERM handler closes the browser and never
// exits, which left a process that ignored SIGTERM.
const live = { encoders: new Set(), staged: new Set() };
const removeQuietly = (file) => { try { rmSync(file, { force: true }); } catch { /* a directory, not ours to remove */ } };
const dropLive = () => { for (const e of live.encoders) e.kill(); for (const f of live.staged) removeQuietly(f); };
const SIGNAL_EXIT = { SIGINT: 130, SIGTERM: 143, SIGHUP: 129 };
let interrupted = false;
async function interrupt(code) {
  if (interrupted) return;
  interrupted = true;
  const encoders = [...live.encoders];
  await Promise.race([Promise.all(encoders.map((e) => e.abort())), new Promise((r) => setTimeout(r, 2000))]);
  dropLive();
  process.exit(code);
}
const onSignal = (sig) => interrupt(SIGNAL_EXIT[sig]);
const onPipeError = (e) => { if (e.code === 'EPIPE') interrupt(141); else throw e; };
/** Installs the interruption handlers; returns the function that removes them. */
function guardInterrupts() {
  for (const sig of Object.keys(SIGNAL_EXIT)) process.on(sig, onSignal);
  process.on('exit', dropLive);
  process.stdout.on('error', onPipeError);
  process.stderr.on('error', onPipeError);
  return () => {
    for (const sig of Object.keys(SIGNAL_EXIT)) process.off(sig, onSignal);
    process.off('exit', dropLive);
    process.stdout.off('error', onPipeError);
    process.stderr.off('error', onPipeError);
  };
}
/** An encoder writing `out`, known to the interruption handlers until it ends or is aborted. */
function liveEncoder(opts) {
  const enc = startEncoder(opts);
  live.encoders.add(enc);
  return { ...enc, end: () => enc.end().finally(() => live.encoders.delete(enc)), abort: () => enc.abort().finally(() => live.encoders.delete(enc)) };
}

/**
 * Runs jobs 0..count-1 on `workers` concurrent workers (`run(worker, job, stopped)`) and hands each
 * result to `take(job, result)` strictly in job order. A
 * worker may not start job c while c > next + workers (next: the job `take` needs), so at most
 * workers + 1 results are ever held. The first error, from a run or from `take` (a dead encoder),
 * stops every worker before its next job (a run may poll `stopped()` to stop sooner) and is thrown
 * once all have returned.
 */
export async function orderedPool({ count, workers, run, take }) {
  const results = new Map();
  let claim = 0, next = 0, failure = null;
  const waiting = [];
  const wake = () => { for (const r of waiting.splice(0)) r(); };
  const sleep = () => new Promise((r) => waiting.push(r));
  const fail = (e) => { failure ??= e; wake(); };
  const stopped = () => failure !== null;
  const worker = async (wk) => {
    try {
      for (;;) {
        while (!failure && claim < count && claim > next + workers) await sleep();
        if (failure || claim >= count) return;
        const c = claim++;
        const r = await run(wk, c, stopped);
        if (failure) return;
        results.set(c, r); wake();
      }
    } catch (e) { fail(e); }
  };
  const sequencer = async () => {
    try {
      while (next < count) {
        while (!failure && !results.has(next)) await sleep();
        if (failure) return;
        const r = results.get(next); results.delete(next);
        await take(next, r);
        next++; wake();
      }
    } catch (e) { fail(e); }
  };
  await Promise.all([sequencer(), ...Array.from({ length: workers }, (_, wk) => worker(wk))]);
  if (failure) throw failure;
}

/** Test-only: MM_EXPORT_FAIL_FRAME=<n> or <format>:<n> names the frame whose page throws, as a broken worker would. */
const frameFor = (name, format) => {
  const m = /^(?:([^:]+):)?(\d+)$/.exec(process.env[name] ?? '');
  return m && (!m[1] || m[1] === format) ? Number(m[2]) : -1;
};
const failFrameFor = (format) => frameFor('MM_EXPORT_FAIL_FRAME', format);

/** How many times one frame may be redrawn on a fresh page before the export stops. */
export const REDRAWS = 2;

/**
 * Parallel capture. The film's frames are cut into contiguous chunks; each of
 * `workers` pages (one browser, one context per page, as openPiece makes them) takes the next
 * undrawn chunk and draws it in order, and orderedPool hands the chunks to the one encoder strictly
 * in frame order, holding at most `pages + 1` chunks of PNGs. One page runs the same pool.
 * A page that stalls on a frame (framePng's timer), crashes or closes is closed and replaced by a fresh
 * one, which redraws that frame (the same pixels: a frame is a function of its time), up to REDRAWS
 * times per frame; an error the piece throws stops the export at once.
 * The MP4 goes to `out` (a staged name, renamed by exportFilm); any failure kills the encoder.
 * Test-only hooks (inert unless set): MM_EXPORT_FAIL_FRAME (failFrameFor), MM_EXPORT_STALL_FRAME=<n> or
 * <format>:<n> (the first page to draw frame n never settles, as a stuck page would) and
 * MM_EXPORT_HASHES=<file> (read in exportFilm), which writes { format: [frame SHA-256] }.
 */
/** Several encoders fed the same frames: one object with an encoder's write, end and abort. */
function fanEncoder(encs) {
  return { write: (buf) => Promise.all(encs.map((e) => e.write(buf))).then(() => {}), end: () => Promise.all(encs.map((e) => e.end())).then(() => {}), abort: () => Promise.all(encs.map((e) => e.abort())).then(() => {}) };
}

async function renderFilm({ dir, format, fps, sub, out, comment, meta, shared, wantPoster, workers = 1, encoder = 'software', alpha = null, alsoOut = null, redraw = false, trust = false }) {
  const t0 = performance.now();
  const reuse = redraw ? null : frameReuse({ trust });   // a frame the page says is unchanged is not photographed again (browser.mjs)
  const failFrame = failFrameFor(format);
  let stallFrame = frameFor('MM_EXPORT_STALL_FRAME', format);
  const opened = [await openPiece(dir, { format, ...shared, alpha: !!alpha })];
  const retired = [];   // pages replaced after a stall or a crash: their errors still count
  let enc = null;
  try {
    const lead = opened[0];
    const { duration } = await lead.mm.meta();
    if (!duration) throw new UsageError('not a film: window.mm.duration is missing');
    // The poster is the film's first rest: the title scene once everything in it has arrived.
    const posterAt = wantPoster ? Math.min(Math.round(duration * fps) - 1, Math.round(((await framePerSchedule(lead)).rests[0] ?? 0) * fps)) : -1;
    const frames = Math.round(duration * fps);
    const { width, height } = lead.viewport;
    const size = Math.max(1, Math.min(CHUNK_FRAMES, Math.ceil(frames / workers)));
    const chunks = Array.from({ length: Math.ceil(frames / size) }, (_, c) => [c * size, Math.min(frames, (c + 1) * size)]);
    const pages = Math.min(workers, chunks.length);
    if (pages > 1) {   // every page that opens is closed below, even when another fails to open
      const more = await Promise.allSettled(Array.from({ length: pages - 1 }, () => openPiece(dir, { format, ...shared, alpha: !!alpha })));
      opened.push(...more.filter((m) => m.status === 'fulfilled').map((m) => m.value));
      const bad = more.find((m) => m.status === 'rejected');
      if (bad) throw bad.reason;
    }
    // a request that fails while frames are drawn (a missing sequence frame) stops the export
    const failedRequests = [];
    const onResponse = (r) => { if (r.status() >= 400) failedRequests.push(`${new URL(r.url()).pathname} (${r.status()})`); };
    const onFailed = (r) => failedRequests.push(`${new URL(r.url()).pathname} (${r.failure()?.errorText ?? 'failed'})`);
    for (const o of opened) { o.page.on('response', onResponse); o.page.on('requestfailed', onFailed); }

    // where a hard cut falls: a frame's instants never reach back across one (only a blended frame has any to cross)
    const cuts = sub > 1 ? await lead.page.evaluate(() => window.mm.schedule.scenes.filter((s, i) => i > 0 && !(s.cut.d > 0)).map((s) => s.start)) : [];
    /** The `sub` instants of frame n, as PNGs, drawn on `page`. */
    const draw = async (page, n) => {
      if (n === failFrame) throw new Error(`MM_EXPORT_FAIL_FRAME: the page drawing frame ${n} of ${format} was told to throw`);
      if (n === stallFrame) { stallFrame = -1; await page.evaluate(() => { window.mm.settle = () => new Promise(() => {}); }); }
      const pngs = [];
      for (const t of instantsOfFrame(n, fps, sub, cuts)) pngs.push(await framePng(page, t, { alpha: !!alpha, reuse }));
      return pngs;
    };
    let redrawn = 0;
    /** Frame n on worker wk's page; a stuck or crashed page is replaced and the frame redrawn on the new one. */
    const drawOn = async (wk, n) => {
      for (let tries = 0; ; tries++) {
        try { return await draw(opened[wk].page, n); } catch (e) {
          if (!pageGone(e) || tries >= REDRAWS) throw e;
          const old = opened[wk];
          log(`  ${format}: page ${wk + 1} ${e.stalled ? 'stalled' : 'failed'} on frame ${n} (${String(e.message).split('\n')[0]}); a fresh page redraws it`);
          old.page.off('response', onResponse); old.page.off('requestfailed', onFailed);   // closing it aborts its requests
          retired.push(old);
          await Promise.race([old.close().catch(() => {}), new Promise((r) => setTimeout(r, 5000))]);
          const fresh = await openPiece(dir, { format, ...shared, alpha: !!alpha });
          fresh.page.on('response', onResponse); fresh.page.on('requestfailed', onFailed);
          opened[wk] = fresh;
          redrawn++;
        }
      }
    };
    enc = alpha
      ? fanEncoder([liveEncoder({ out, fps, sub, comment, meta, kind: alpha, width, height }), ...(alsoOut ? [liveEncoder({ out: alsoOut.out, fps, sub, comment, meta, kind: alsoOut.kind, width, height })] : [])])
      : liveEncoder({ out, fps, sub, comment, encoder, width, height, meta });
    const hashes = [];
    let first = null, last = null, posterPng = null;
    /** Frame n reaches the encoder: only ever called in frame order. */
    const take = async (n, pngs) => {
      for (const png of pngs) await enc.write(png);
      const png = pngs.at(-1);
      hashes.push(sha(png));
      if (n === 0) first = png;
      if (n === frames - 1) last = png;
      if (n === posterAt) posterPng = png;
      if (n % 30 === 0) log(`  ${format}: frame ${n + 1}/${frames}`);
    };

    await orderedPool({ count: chunks.length, workers: pages,
      run: async (wk, c, stopped) => {
        const drawn = [];
        for (let n = chunks[c][0]; n < chunks[c][1] && !stopped(); n++) drawn.push(await drawOn(wk, n));
        await frameHeldCheck(opened[wk].page, reuse, { alpha: !!alpha });   // the chunk's last run of reused frames, against a photograph
        return drawn;
      },
      take: async (c, drawn) => { for (const [k, pngs] of drawn.entries()) await take(chunks[c][0] + k, pngs); } });
    for (const o of opened) { o.page.off('response', onResponse); o.page.off('requestfailed', onFailed); }
    if (failedRequests.length) throw new Error(`${failedRequests.length} request${failedRequests.length > 1 ? 's' : ''} failed while drawing ${format}, so frames are wrong: ${failedRequests.slice(0, 5).join(', ')}`);
    await enc.end();
    enc = null;
    const errors = [...new Set([...retired, ...opened].flatMap((o) => o.errors))];
    return { duration, frames, width: even(width), height: even(height), hashes, first, last, poster: posterPng, errors, warnings: (await opened[0].mm.meta()).warnings,
      pages, ...(redrawn ? { redrawn } : {}), drawn: reuse ? reuse.drawn : frames * sub, reused: reuse?.reused ?? 0, captureS: Math.round((performance.now() - t0) / 10) / 100 };
  } finally {
    if (enc) await enc.abort();
    await Promise.all(opened.map((o) => o.close()));
  }
}

/** Hashes of `instants` (film seconds or deck presses), rendered in a fresh page, optionally last to first. */
/** The indices 0..n-1 in a fixed shuffled order: a page that jumps about, the same way each run. */
function shuffledOrder(n) {
  const out = Array.from({ length: n }, (_, i) => i);
  let s = n >>> 0;
  for (let i = n - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = Math.floor((s / 2 ** 32) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

async function hashInstants({ dir, format, instants, reverse = false, shuffle = false, shared, alpha = false }) {
  const opened = await openPiece(dir, { format, ...shared, alpha });
  try {
    const order = shuffle ? shuffledOrder(instants.length) : instants.map((_, i) => i);
    if (reverse) order.reverse();
    const out = new Array(instants.length);
    for (const i of order) out[i] = sha(await framePng(opened.page, instants[i], { alpha }));
    return out;
  } finally {
    await opened.close();
  }
}

const mismatches = (a, b, label = (i) => i) => a.flatMap((h, i) => (h === b[i] ? [] : [label(i)]));

/** --prove: the same instants in reverse in a fresh page, then shuffled in one page, against the first pass: a frame must not depend on how it was reached. */
async function provePaths(first, { label, ...o }) {
  const back = await hashInstants({ ...o, reverse: true }), jumped = await hashInstants({ ...o, shuffle: true });
  return [...new Set([...mismatches(first, back, label), ...mismatches(first, jumped, label)])];
}

async function exportFilm(dir, story, o, shared, manifest) {
  const outDir = join(dir, 'out');
  const formats = o.formats ?? story.formats;
  manifest.files = [];
  manifest.captureS = 0;
  const frameHashes = {};
  // Every output is written under a staged name, and the set is renamed only once every format is in
  //: a failure in a later format leaves the previous run's files, and its export.json, as they were.
  const staged = [];
  const stage = (final) => { const tmp = final.replace(/(\.[^./]+)$/, '.partial$1'); staged.push([tmp, final]); live.staged.add(tmp); return tmp; };
  try {
    for (const format of formats) {
      if (o.alpha) { await exportAlphaFormat({ dir, story, o, shared, manifest, format, stage, outDir, frameHashes }); continue; }
      const out = join(outDir, `${story.id}-${format}.mp4`);
      const mp4 = stage(out);
      log(`export ${format} → ${out}`);
      const first = format === story.formats[0];   // the poster and loop check are the story's first format's
      const r = await renderFilm({ dir, format, fps: o.fps, sub: o.sub, out: mp4, comment: o.comment, meta: o.meta, shared, wantPoster: first, workers: o.workers, encoder: o.encoder.used, redraw: o.redraw });
      frameHashes[format] = r.hashes;
      manifest.captureS = Math.round((manifest.captureS + r.captureS) * 100) / 100;
      log(`  ${format}: ${r.frames} frames captured in ${r.captureS} s by ${r.pages} page${r.pages > 1 ? 's' : ''} (${r.drawn} drawn, ${r.reused} reused)`);
      const info = probe(mp4);
      const v = info.streams.find((s) => s.codec_type === 'video');
      manifest.files.push({ format, file: out, width: v.width, height: v.height, fps: o.fps, sub: o.sub, frames: Number(v.nb_read_frames ?? v.nb_frames), duration: r.duration, comment: o.comment ?? null, captureS: r.captureS, pages: r.pages, drawn: r.drawn, reused: r.reused, ...(r.redrawn ? { redrawn: r.redrawn } : {}), encoder: o.encoder.used });
      if (o.gif) {
        // a looping GIF from the MP4: one palette for the whole film, no dither (dither flickers flat colour)
        const gif = join(outDir, `${story.id}-${format}.gif`);
        const gifTmp = stage(gif);
        const width = o.gifWidth ?? 540;
        await runFfmpeg(['-i', mp4, '-vf', `fps=${Math.min(15, o.fps)},scale=${width}:-2:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=full[p];[b][p]paletteuse=dither=none`, '-loop', '0', gifTmp]);
        (manifest.gifs ??= []).push({ format, file: gif, width, bytes: statSync(gifTmp).size });
        log(`  gif: ${gif} (${(statSync(gifTmp).size / 1e6).toFixed(2)} MB)`);
      }
      for (const e of [...r.errors, ...r.warnings]) log(`  warning: ${e}`);
      if (first) {
        writeFileSync(stage(join(outDir, 'poster.png')), r.poster ?? r.first);
        manifest.poster = join(outDir, 'poster.png');
        const similarity = await ssim(r.last, r.first);
        await loopSeam(mp4, stage(join(outDir, 'loop_check.mp4')), { duration: r.duration, comment: o.comment });
        manifest.loop = { ssim: Math.round(similarity * 1e4) / 1e4, file: join(outDir, 'loop_check.mp4'), method: 'SSIM of the last frame against the first' };
      }
      if (o.prove) {
        const instants = Array.from({ length: r.frames }, (_, n) => n / o.fps);
        const bad = await provePaths(r.hashes, { dir, format, instants, shared, label: (n) => `${(n / o.fps).toFixed(3)}s` });
        (manifest.prove ??= []).push({ format, frames: r.frames, mismatches: bad });
      }
    }
    assertPinned(dir, o.version);
    for (const [tmp, final] of staged) renameSync(tmp, final);
  } finally {
    for (const [tmp] of staged) { removeQuietly(tmp); live.staged.delete(tmp); }
  }
  // the frames the page drew, one short hash a frame: the read-back tells a freeze the page drew on purpose from one the file lost
  writeFileSync(join(outDir, 'export-frames.json'), `${JSON.stringify({ fps: o.fps, formats: Object.fromEntries(Object.entries(frameHashes).map(([f, h]) => [f, h.map((x) => x.slice(0, 12))])) })}\n`);
  if (process.env.MM_EXPORT_HASHES) writeFileSync(process.env.MM_EXPORT_HASHES, JSON.stringify(frameHashes));   // test-only
}

/** One format of a transparent export: <id>-<format>.webm, and the .mov beside it with --alpha-mov, drawn once and fed to both encoders. */
async function exportAlphaFormat({ dir, story, o, shared, manifest, format, stage, outDir, frameHashes }) {
  const webm = stage(join(outDir, `${story.id}-${format}.webm`));
  const mov = o.alphaMov ? stage(join(outDir, `${story.id}-${format}.mov`)) : null;
  log(`export ${format} → ${join(outDir, `${story.id}-${format}.webm`)}${mov ? ' and .mov' : ''} (transparent)`);
  const r = await renderFilm({ dir, format, fps: o.fps, sub: o.sub, out: webm, comment: o.comment, meta: o.meta, shared, wantPoster: false, workers: o.workers, redraw: o.redraw, alpha: 'webm', alsoOut: mov ? { out: mov, kind: 'mov' } : null });
  frameHashes[format] = r.hashes;
  manifest.captureS = Math.round((manifest.captureS + r.captureS) * 100) / 100;
  log(`  ${format}: ${r.frames} frames captured in ${r.captureS} s by ${r.pages} page${r.pages > 1 ? 's' : ''} (${r.drawn} drawn, ${r.reused} reused)`);
  for (const [tmp, kind] of [[webm, 'webm'], mov && [mov, 'mov']].filter(Boolean)) {
    const v = probe(tmp).streams.find((s) => s.codec_type === 'video');
    manifest.files.push({ format, file: join(outDir, `${story.id}-${format}.${ALPHA_KINDS[kind].ext}`), width: v.width, height: v.height, fps: o.fps, sub: o.sub, frames: Number(v.nb_read_frames ?? v.nb_frames), duration: r.duration, comment: o.comment ?? null, captureS: r.captureS, pages: r.pages, drawn: r.drawn, reused: r.reused, ...(r.redrawn ? { redrawn: r.redrawn } : {}), encoder: 'software', alpha: true, codec: kind === 'webm' ? 'vp9' : 'prores-4444' });
  }
  for (const e of [...r.errors, ...r.warnings]) log(`  warning: ${e}`);
  if (o.prove) {
    const instants = Array.from({ length: r.frames }, (_, n) => n / o.fps);
    (manifest.prove ??= []).push({ format, frames: r.frames, mismatches: await provePaths(r.hashes, { dir, format, instants, shared, alpha: true, label: (n) => `${(n / o.fps).toFixed(3)}s` }) });
  }
}

async function framePerSchedule(opened) {
  return opened.page.evaluate(() => { const s = window.mm.schedule; return { kind: s.kind, rests: s.rests, events: s.events, pressLengths: s.pressLengths ?? null }; });
}

/** Seconds each rest holds in a deck's walkthrough, after the press's transition has played. */
export const WALK_HOLD_S = 2;

async function exportDeck(dir, story, o, shared, manifest) {
  const outDir = join(dir, 'out');
  const format = (o.formats ?? story.formats)[0];
  const style = JSON.parse(readFileSync(join(dir, 'style.json'), 'utf8'));
  assertHandoutStyle(style);   // before any frame is rendered
  // the deck's cues become one sprite the standalone deck plays after its first press (SPEC §10); a deck with none has no sound
  let sound = null;
  const soundPiece = await openPiece(dir, { format, ...shared });
  try { sound = await buildDeckSprite(dir, { codec: o.sprite ?? 'wav', piece: soundPiece }); } finally { await soundPiece.close(); }
  const standalone = buildStandalone(dir, join(outDir, 'deck'), { story, style, sound, ...(o.oneFile ? { oneFile: join(outDir, `${story.id}.html`) } : {}) });
  manifest.deck = { dir: standalone.dir, modules: standalone.modules, warnings: standalone.warnings, ...(standalone.oneFile ? { oneFile: standalone.oneFile } : {}), ...(standalone.sound ? { sound: { ...standalone.sound, codec: o.sprite ?? 'wav' } } : {}) };
  for (const n of sound?.notes ?? []) log(`  note: ${n}`);
  for (const w of standalone.warnings) log(`  warning: ${w}`);

  const opened = await openPiece(dir, { format, ...shared });
  try {
    const { presses } = await opened.mm.meta();
    const sched = await framePerSchedule(opened);
    const rests = Array.from({ length: presses + 1 }, (_, n) => n);
    const pngs = [];
    for (const n of rests) pngs.push(await framePng(opened.page, n));
    const sceneOf = (n) => story.scenes.find((sc, i) => (n === 0 ? i === 0 : n > prefix(story, i) && n <= prefix(story, i) + sc.presses));

    // handout.pdf: one page per rest, the scene's `say` as notes
    const pdfPage = await shared.browser.newPage();
    await pdfPage.setContent(handoutHtml({ story, style, dir, pngs, rests, sceneOf, viewport: opened.viewport }), { waitUntil: 'load' });
    await pdfPage.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
    await pdfPage.pdf({ path: join(outDir, 'handout.pdf'), width: '297mm', height: '210mm', printBackground: true, preferCSSPageSize: true });
    await pdfPage.close();
    manifest.handout = { file: join(outDir, 'handout.pdf'), pages: rests.length };

    // walkthrough.mp4: starts on rest 0; each press plays its transition at its real length, then holds its rest
    // (staged and renamed when complete; a dead ffmpeg fails the export at once)
    const out = join(outDir, 'walkthrough.mp4');
    const tmp = join(outDir, 'walkthrough.partial.mp4');
    live.staged.add(tmp);
    const enc = liveEncoder({ out: tmp, fps: o.fps, comment: o.comment, meta: o.meta, encoder: o.encoder.used, width: even(opened.viewport.width), height: even(opened.viewport.height) });
    let frames = 0;
    const hold = async (png) => { for (let k = 0; k < Math.round(WALK_HOLD_S * o.fps); k++) { await enc.write(png); frames++; } };
    try {
      await hold(pngs[0]);
      for (const n of rests.slice(1)) {
        const steps = Math.max(1, Math.round((sched.pressLengths?.[n] ?? 0) * o.fps));
        for (let k = 1; k < steps; k++) { await enc.write(await framePng(opened.page, n - 1 + k / steps)); frames++; }
        await hold(pngs[n]);
      }
      await enc.end();
      assertPinned(dir, o.version);
      renameSync(tmp, out);
    } catch (e) {
      await enc.abort();
      throw e;
    } finally { removeQuietly(tmp); live.staged.delete(tmp); }
    const v = probe(out).streams.find((s) => s.codec_type === 'video');
    manifest.walkthrough = { file: out, width: v.width, height: v.height, fps: o.fps, seconds: frames / o.fps, holdS: WALK_HOLD_S, transitions: presses, comment: o.comment ?? null };
    for (const e of opened.errors) log(`  warning: ${e}`);

    if (o.prove) {
      const { rests: r, mids } = momentsOf({ ...sched, kind: 'deck' });
      const instants = [...r, ...mids].map((m) => m.t);
      const a = await hashInstants({ dir, format, instants, shared });
      (manifest.prove ??= []).push({ format, frames: instants.length, mismatches: await provePaths(a, { dir, format, instants, shared, label: (i) => `press ${instants[i]}` }) });
    }
  } finally {
    await opened.close();
  }
}

const prefix = (story, i) => story.scenes.slice(0, i).reduce((s, sc) => s + sc.presses, 0);

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const FONT_MIME = { '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf' };

/** @font-face rules that carry the style's own font files inside the page (data URIs), so the PDF is set in the brand's faces and never in a system font. */
export function handoutFontFaces(style, dir) {
  return fontFiles(style).flatMap(({ family, file }) => {
    const abs = join(dir, file.src);
    if (!existsSync(abs) || !isSafeFamily(family)) return [];
    const data = readFileSync(abs).toString('base64');
    return [`@font-face { font-family: "${family}"; font-weight: ${file.weight}; src: url(data:${FONT_MIME[extname(abs).toLowerCase()] ?? 'font/woff2'};base64,${data}); ${file.unicodeRange ? `unicode-range: ${file.unicodeRange}; ` : ''}}`];
  }).join('\n  ');
}

/** Refuses a style whose font family or colour could end the handout's <style> element (a captured brand takes both from a page the author does not control). */
export function assertHandoutStyle(style) {
  const problems = unsafeStyleValues(style);
  if (problems.length) throw new UsageError(`the handout cannot be built from this style: ${problems.join('; ')}`, 2);
}

export function handoutHtml({ story, style, dir, pngs, rests, sceneOf, viewport }) {
  assertHandoutStyle(style);
  const total = rests.length - 1;
  const text = style.type?.text?.family ?? style.type?.display?.family ?? 'serif', display = style.type?.display?.family ?? text, mono = style.type?.mono?.family ?? text;
  const c = style.color ?? {};
  // The slide sits in a frame of its own aspect ratio, so no bars: fit the viewport into 273 x 146 mm.
  const k = Math.min(273 / viewport.width, 146 / viewport.height);
  const fw = (viewport.width * k).toFixed(2), fh = (viewport.height * k).toFixed(2);
  const seen = new Set();
  return `<!doctype html><meta charset="utf-8"><title>${esc(story.title)}</title><style>
  ${handoutFontFaces(style, dir)}
  @page { size: 297mm 210mm; margin: 0; }
  html, body { margin: 0; background: ${c.canvas ?? '#fff'}; color: ${c.ink ?? '#111'}; font: 11pt/1.45 "${text}", serif; }
  .pg { box-sizing: border-box; width: 297mm; height: 210mm; padding: 11mm 12mm; overflow: hidden; break-after: page; display: flex; flex-direction: column; gap: 5mm; }
  .pg:last-child { break-after: auto; }
  .hd { display: flex; justify-content: space-between; font: 9pt "${mono}", monospace; color: ${c.muted ?? '#555'}; }
  .hd b { font: 700 10pt "${display}", serif; color: ${c.ink ?? '#111'}; }
  .frame { width: ${fw}mm; height: ${fh}mm; box-shadow: 0 0 0 .3mm ${c.line ?? '#ccc'}; }
  .frame img { display: block; width: 100%; height: 100%; }
  .say { font-size: 12pt; }
  .more { font-size: 10pt; color: ${c.muted ?? '#555'}; }
  </style><body>${rests.map((n, i) => {
    const sc = sceneOf(n);
    const first = sc && !seen.has(sc.id);
    if (sc) seen.add(sc.id);
    const note = first ? (sc.say ? `<div class="say">${esc(displayText(sc.say))}</div>` : '') : `<div class="more">${esc(sc?.id)} continues</div>`;
    return `<section class="pg"><div class="hd"><b>${esc(story.title)}</b><span>rest ${n} of ${total}${sc ? ` · ${esc(sc.id)}` : ''}</span></div>
    <div class="frame"><img alt="rest ${n}" src="data:image/png;base64,${pngs[i].toString('base64')}"></div>${note}</section>`;
  }).join('')}</body>`;
}

/** The gate's W-SUB row for exporting `story` at `sub` (null when the gate lane's hook is absent). `o.subHook` replaces it in tests. */
async function subRow(story, sub, hook, dir) {
  try {
    const fn = hook ?? (await import('./check/W-SUB.mjs')).subWarning;
    return typeof fn === 'function' ? await fn(story, sub, { dir }) : null;
  } catch (e) { return { id: 'W-SUB', status: 'SKIP', evidence: { reason: `the W-SUB hook could not run: ${e.message}` } }; }
}

/**
 * The finished MP4s are read back (scripts/lib/export-qa.mjs): out/export-qa.json, the seam sheet, and a
 * verdict in the manifest. The mix is muxed later by `mm sound`, so its checks are SKIP here.
 */
async function readBack(dir, o, shared, manifest) {
  const files = shippedFiles(manifest);
  if (!files.length) return;
  try {
    const { ok, file, report } = await verifyExport(dir, files, { phase: 'export', fps: o.fps, sub: o.sub, walkHoldS: WALK_HOLD_S, browser: shared.browser });
    manifest.qa = { file: 'out/export-qa.json', ok, failed: report.files.flatMap((f) => f.checks.filter((c) => c.status === 'FAIL').map((c) => `${basename(f.file)}: ${c.id}`)) };
    for (const l of verdictLines(report, { cwd: dir })) log(l);
  } catch (e) {
    manifest.qa = { file: null, ok: null, error: String(e.message ?? e).split('\n')[0] };
    log(`warning: the finished files could not be read back: ${manifest.qa.error}`);
  }
}

const shippedFiles = (manifest) => (manifest.walkthrough ? [manifest.walkthrough.file] : (manifest.files ?? []).map((f) => f.file));

/** Exports a piece; returns { manifest, code } (code 1 when --prove found a difference, or a finished file failed its read-back). */
export async function exportPiece(dir, opts = {}) {
  const o = { fps: 30, sub: 1, force: false, prove: false, ...opts };
  if (!(o.fps > 0) || !Number.isInteger(o.sub) || o.sub < 1) throw new UsageError('--fps must be positive and --sub a whole number of at least 1');
  o.fps = exactFps(o.fps).value;   // 29.97 is 30000/1001: the frames, the encode and the read-back all use the exact rate
  if (o.alphaMov) o.alpha = true;
  if (o.alpha && o.gif) throw new UsageError('--alpha cannot make a GIF (a GIF has one transparent colour, not an alpha channel): drop --gif');
  if (o.alpha && opts.encoder && opts.encoder !== 'software') throw new UsageError('--alpha is encoded in software (VP9 and ProRes have no hardware path here): drop --encoder');
  if (o.sprite != null && !['wav', 'mp3', 'aac'].includes(o.sprite)) throw new UsageError(`--sprite takes wav, mp3 or aac, not ${o.sprite}`);
  o.encoder = chooseEncoder(opts.encoder ?? 'software', { prove: o.prove });
  o.workers ??= defaultWorkers();
  if (!Number.isInteger(o.workers) || o.workers < 1) throw new UsageError('--workers must be a whole number of at least 1');
  const workersRequested = o.workers;
  o.workers = Math.min(o.workers, maxWorkers());
  assertTools();
  if (o.draft) {
    const no = ['prove', 'alpha', 'gif', 'sprite', 'oneFile'].find((k) => o[k]);
    if (no) throw new UsageError(`--draft is a quick look drawn on the graphics card and cannot be combined with --${no === 'oneFile' ? 'one-file' : no}: drop one of them`);
    o.encoder = chooseEncoder(opts.encoder ?? 'auto', { prove: false });
  }
  let held;
  try { held = holdForExport(dir, { by: 'mm export' }); } catch (e) { throw e instanceof ExportBusy ? new UsageError(`export refused: ${e.message}`, 2) : e instanceof Unreadable ? new UsageError(e.reason, 2) : e; }
  try { return o.draft ? await exportDraft(dir, o, held) : await exportHeld(dir, o, held, workersRequested); } finally { held.release(); }
}

/** --draft: each format drawn on the graphics card into out/draft/, and nothing else in out/ touched. */
async function exportDraft(dir, o, { story, version }) {
  if (story.kind === 'deck') throw new UsageError('--draft is for films: a deck is stepped through in the browser already');
  o.version = version;
  const formats = o.formats ?? story.formats;
  for (const format of formats) if (!VIEWPORTS[format]) throw new UsageError(`unknown format ${format}`);
  const outDir = join(dir, 'out', 'draft');
  mkdirSync(outDir, { recursive: true });
  const manifest = { piece: dir, id: story.id, kind: story.kind, version, draft: true, fps: o.fps, sub: o.sub, workers: o.workers, encoder: { requested: o.encoder.requested, used: o.encoder.used }, files: [], captureS: 0 };
  const release = guardInterrupts();
  const sleepAgain = stayAwake();
  const staged = [];
  try {
    let server, browser;
    try {
      server = await serveRoot(ROOT);
      const quiet = { handleSIGINT: false, handleSIGTERM: false, handleSIGHUP: false };
      browser = await launchDraftBrowser(quiet);
      manifest.drawnBy = await drawnBy(browser);
      manifest.graphicsCard = !softwareDrawn(manifest.drawnBy);
      if (!manifest.graphicsCard) {   // no card to draw on: the usual software browser, so the draft is at least what the export would be
        log(`note: --draft found no graphics card (${manifest.drawnBy}); drawing in software, which is no faster than mm export`);
        await browser.close();
        browser = await launchBrowser(quiet);
      }
      const shared = { browser, server };
      for (const format of formats) {
        const final = join(outDir, `${story.id}-${format}.mp4`);
        const tmp = final.replace(/\.mp4$/, '.partial.mp4');
        staged.push([tmp, final]); live.staged.add(tmp);
        log(`draft ${format} → ${final}`);
        const r = await renderFilm({ dir, format, fps: o.fps, sub: o.sub, out: tmp, comment: 'DRAFT', meta: exportMeta(dir, story), shared, wantPoster: false, workers: o.workers, encoder: o.encoder.used, redraw: o.redraw, trust: manifest.graphicsCard });
        for (const e of [...r.errors, ...r.warnings]) log(`  warning: ${e}`);
        log(`  ${format}: ${r.frames} frames captured in ${r.captureS} s by ${r.pages} page${r.pages > 1 ? 's' : ''} (${r.drawn} drawn, ${r.reused} reused)`);
        manifest.files.push({ format, file: final, width: r.width, height: r.height, fps: o.fps, sub: o.sub, frames: r.frames, duration: r.duration, comment: 'DRAFT', captureS: r.captureS, pages: r.pages, drawn: r.drawn, reused: r.reused, ...(r.redrawn ? { redrawn: r.redrawn } : {}) });
        manifest.captureS = Math.round((manifest.captureS + r.captureS) * 100) / 100;
      }
      assertPinned(dir, version);
      for (const [tmp, final] of staged) renameSync(tmp, final);
    } finally {
      for (const [tmp] of staged) { removeQuietly(tmp); live.staged.delete(tmp); }
      await browser?.close();
      await server?.close();
    }
  } finally { sleepAgain(); release(); }
  writeFileSync(join(outDir, 'draft.json'), JSON.stringify(manifest, null, 2) + '\n');
  return { manifest, code: 0 };
}

/** exportPiece, holding the piece's export lock: `held` is the story it pinned ({ story, version }). */
async function exportHeld(dir, o, { story, version, journal }, workersRequested) {
  o.version = version;
  if (o.oneFile && story.kind !== 'deck') throw new UsageError('--one-file is for decks: a film is one MP4 already');
  if (o.alpha && story.kind === 'deck') throw new UsageError('--alpha is for films: a deck has no transparent export');
  o.meta = exportMeta(dir, story);
  const formats = o.formats ?? story.formats;
  if (story.kind !== 'deck') for (const format of formats) if (!VIEWPORTS[format]) throw new UsageError(`unknown format ${format}`);   // before any page opens
  const gate = gateStatus(dir, { formats: story.kind === 'deck' ? formats.slice(0, 1) : formats, version, journal });
  if (!gate.ok && !o.force) throw new UsageError(`export refused: ${gate.why} (--force exports anyway and stamps UNCHECKED)`, 1);
  if (!gate.ok) { o.comment = 'UNCHECKED'; log(`warning: ${gate.why}; --force given, the media is stamped UNCHECKED`); }
  mkdirSync(join(dir, 'out'), { recursive: true });
  // a deck draws in one page whatever --workers says
  const manifest = { piece: dir, id: story.id, kind: story.kind, version, fps: o.fps, ...(exactFps(o.fps).arg.includes('/') ? { fpsName: exactFps(o.fps).name } : {}), sub: o.sub, workers: story.kind === 'deck' ? 1 : o.workers, forced: !gate.ok, checked: gate.ok };
  if (story.kind !== 'deck' && workersRequested > o.workers) { manifest.workersRequested = workersRequested; log(`note: --workers ${workersRequested} draws in ${o.workers} pages at most${o.workers < MAX_WORKERS ? ' (what this machine\'s memory holds)' : ''}`); }
  manifest.encoder = { requested: o.encoder.requested, used: o.encoder.used, ...(o.encoder.reason ? { note: o.encoder.reason } : {}) };
  if (o.alpha) manifest.alpha = o.alphaMov ? ['webm', 'mov'] : ['webm'];
  if (o.encoder.reason) log(`note: --encoder ${o.encoder.requested}: ${o.encoder.reason}; encoding in software`);
  const share = shareCopy(story);   // written once the export has succeeded
  manifest.share = { file: 'out/share-copy.txt', source: share.source };
  if (share.banned.length) { (manifest.warnings ??= []).push(`share copy: launch cliché ${share.banned.join(', ')}`); log(`warning: share copy uses ${share.banned.join(', ')}; say what the product does instead`); }
  if (o.sub > 1) {   // blending instants ghosts moving text; ask the gate whether this piece would
    const row = await subRow(story, o.sub, o.subHook, dir);
    if (row) {
      manifest.rules = [row];
      if (row.status === 'WARN' || row.status === 'FAIL') { (manifest.warnings ??= []).push(`${row.id}: ${row.evidence?.reason ?? row.status}`); log(`warning: ${row.id}: ${row.evidence?.reason ?? row.status}`); }
    }
  }
  const release = guardInterrupts();
  const sleepAgain = stayAwake();   // a long render keeps a Mac awake; it may sleep once the export ends
  try {
    let server, browser;
    try {
      server = await serveRoot(ROOT);
      browser = await launchBrowser({ handleSIGINT: false, handleSIGTERM: false, handleSIGHUP: false });
      const shared = { browser, server };
      if (story.kind === 'deck') await exportDeck(dir, story, o, shared, manifest); else await exportFilm(dir, story, o, shared, manifest);
      await readBack(dir, o, shared, manifest);
    } finally {
      await browser?.close();
      await server?.close();
    }
  } finally { sleepAgain(); release(); }
  writeFileSync(join(dir, 'out', 'share-copy.txt'), share.text + '\n');
  const bad = (manifest.prove ?? []).filter((p) => p.mismatches.length);
  const unread = manifest.qa?.ok === false;
  if (o.prove) manifest.proved = bad.length === 0 && !unread;
  writeFileSync(join(dir, 'out', 'export.json'), JSON.stringify(manifest, null, 2) + '\n');
  return { manifest, code: bad.length || unread ? 1 : 0 };
}

runMain(import.meta, async () => {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    fps: { type: 'string', default: '30' }, sub: { type: 'string', default: '1' }, formats: { type: 'string' }, force: { type: 'boolean', default: false }, prove: { type: 'boolean', default: false }, 'one-file': { type: 'boolean', default: false }, gif: { type: 'boolean', default: false }, 'gif-width': { type: 'string' }, workers: { type: 'string' }, encoder: { type: 'string' }, sprite: { type: 'string' }, alpha: { type: 'boolean', default: false }, 'alpha-mov': { type: 'boolean', default: false }, redraw: { type: 'boolean', default: false }, draft: { type: 'boolean', default: false } } });
  const dir = resolvePiece(positionals[0]);
  const { manifest, code } = await exportPiece(dir, { fps: Number(values.fps), sub: Number(values.sub), formats: values.formats?.split(',').map((s) => s.trim()).filter(Boolean), force: values.force, prove: values.prove, oneFile: values['one-file'], gif: values.gif, gifWidth: values['gif-width'] ? Number(values['gif-width']) : undefined, workers: values.workers === undefined ? undefined : /^\d+$/.test(values.workers) ? Number(values.workers) : NaN, encoder: values.encoder, sprite: values.sprite, alpha: values.alpha, alphaMov: values['alpha-mov'], redraw: values.redraw, draft: values.draft });
  for (const f of manifest.files ?? []) console.log(`${f.format}: ${f.file} (${f.width}x${f.height}, ${f.frames} frames)`);
  if (manifest.loop) console.log(`loop: SSIM last vs first ${manifest.loop.ssim}`);
  if (manifest.deck) console.log(`deck: ${manifest.deck.dir}${manifest.deck.sound ? ` (sound: ${manifest.deck.sound.cues} cues, ${(manifest.deck.sound.bytes / 1e6).toFixed(1)} MB as ${manifest.deck.sound.codec})` : ''}${manifest.deck.oneFile ? `\none file: ${manifest.deck.oneFile.file} (${(manifest.deck.oneFile.bytes / 1e6).toFixed(1)} MB; opens by double-click, fonts, pictures, video and sound inside)` : ''}\nhandout: ${manifest.handout.file} (${manifest.handout.pages} pages)\nwalkthrough: ${manifest.walkthrough.file} (${manifest.walkthrough.seconds.toFixed(1)} s, ${manifest.walkthrough.transitions} transitions)`);
  for (const w of manifest.warnings ?? []) console.log(`warning: ${w}`);
  if (manifest.draft) { console.log(`draft: drawn ${manifest.graphicsCard ? `on the graphics card (${manifest.drawnBy})` : 'in software (no graphics card found)'} in ${manifest.captureS} s. A draft is for looking: run mm export without --draft for the file to ship`); return code; }
  if (manifest.encoder?.used !== 'software') console.log(`encoder: ${manifest.encoder.used}`);
  if (manifest.qa) console.log(manifest.qa.ok === true ? `read back: ok (${manifest.qa.file})` : manifest.qa.ok === false ? `read back FAILED: ${manifest.qa.failed.join(', ')} (see ${manifest.qa.file})` : `read back: not run (${manifest.qa.error})`);
  for (const p of manifest.prove ?? []) console.log(p.mismatches.length ? `prove FAILED (${p.format}): ${p.mismatches.length} of ${p.frames} frames differ: ${p.mismatches.slice(0, 8).join(', ')}` : `prove ok (${p.format}): ${p.frames} frames identical on a second render`);
  // the timeline editor, one step away (not when the studio itself runs this export)
  if (!code && !process.env.MM_EXPORT_LOCK) console.log(await studioLine(dir));
  return code;
});
