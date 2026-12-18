// Where a piece's studio is. While `mm studio` serves a piece it notes its page's address in
// <piece>/out/studio/server.json (with its pid), and removes the note when it stops; `mm export` ends
// with that link. When no studio answers, the export starts one and leaves it running, so every
// finished render comes with a link that opens. Where nobody would open it (CI, a test run, or
// MM_STUDIO=off) the line is the command that starts one instead.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

/** The note a serving studio keeps for its piece. */
export const serverFile = (dir) => join(dir, 'out', 'studio', 'server.json');

/** Notes that this process serves `dir`'s studio at `url`. */
export function noteStudio(dir, url) {
  mkdirSync(join(dir, 'out', 'studio'), { recursive: true });
  writeFileSync(serverFile(dir), `${JSON.stringify({ url, pid: process.pid })}\n`);
}

/** Removes the note, if it is this process's (another studio may have taken the piece since). */
export function forgetStudio(dir) {
  try {
    if (JSON.parse(readFileSync(serverFile(dir), 'utf8')).pid === process.pid) rmSync(serverFile(dir));
  } catch { /* none, or not readable: nothing to remove */ }
}

const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };

/** The URL of a studio serving `dir` now, or null: the note's process lives and its page answers. */
export async function liveStudio(dir, { timeoutMs = 800 } = {}) {
  let note;
  try { note = JSON.parse(readFileSync(serverFile(dir), 'utf8')); } catch { return null; }
  if (typeof note?.url !== 'string' || !Number.isInteger(note.pid) || !alive(note.pid)) return null;
  try {
    const res = await fetch(note.url, { signal: AbortSignal.timeout(timeoutMs) });
    await res.body?.cancel();
    return res.ok ? note.url : null;
  } catch { return null; }
}

/** Whether a finished render may start a studio: MM_STUDIO=on|off says so; unsaid, not in CI and not inside a test run. */
export const mayStart = (env = process.env) => (env.MM_STUDIO === 'on' ? true : env.MM_STUDIO === 'off' ? false : !env.CI && !env.NODE_TEST_CONTEXT);

/** Starts `mm studio <dir>` as a process of its own and waits for its page to answer: its URL, or null. */
export async function startStudioFor(dir, { waitMs = 10_000 } = {}) {
  const mm = join(dirname(fileURLToPath(import.meta.url)), '..', 'mm.mjs');
  try {
    const child = spawn(process.execPath, [mm, 'studio', dir], { stdio: 'ignore', detached: true });
    child.on('error', () => {});
    child.unref();
  } catch { return null; }
  for (const until = Date.now() + waitMs; Date.now() < until;) {
    await new Promise((r) => setTimeout(r, 150));
    const url = await liveStudio(dir);
    if (url) return url;
  }
  return null;
}

/** The line a finished render ends with: the studio's link (started now when none serves), or the command that opens one. */
export async function studioLine(dir, { start = mayStart(), ...opts } = {}) {
  const url = await liveStudio(dir, opts) ?? (start ? await startStudioFor(dir, opts) : null);
  if (url) return `studio: ${url}`;
  const rel = relative(process.cwd(), dir) || '.';
  return `studio: mm studio ${/\s/.test(rel) ? JSON.stringify(rel) : rel} --open (the piece as a timeline; edit, then export from it)`;
}
