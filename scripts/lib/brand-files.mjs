// How a command changes a brand folder: it works out every file first and hands them here at once. What is about to
// be overwritten is kept in <folder>/.before/ (one step back), then the files are written; when a write fails, every
// file and the kept version go back to what they were. `undoBrand` (`mm brand undo`) swaps the kept version in, by
// the same road, so undoing twice brings the change back.
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, rmdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { UsageError } from './cli.mjs';
import { insideDir } from './path-safe.mjs';

/** The folder the version before is kept in. */
export const BEFORE = '.before';
const RECORD = 'before.json';
export const jsonText = (value) => `${JSON.stringify(value, null, 2)}\n`;
const today = () => new Date().toISOString().slice(0, 10);

const put = (file, data) => { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, data); };
/** Removes a file and the folder it leaves empty. */
const drop = (file) => { rmSync(file, { force: true }); try { rmdirSync(dirname(file)); } catch { /* not empty */ } };

/** The text of notes.md with a dated section added; what was there stays as it is. */
export function withNotes(before, title, lines) {
  return `${before}${before && !before.endsWith('\n') ? '\n' : ''}\n## ${title} ${today()}\n\n${lines.join('\n')}\n`;
}

/**
 * Writes `files` (a Map of path in the folder -> bytes or text, or null to remove the file) as one change of the brand
 * folder `dir`, and adds `notes` ({ title, lines }) to notes.md. `command` is what the kept version says it was before.
 */
export function commitBrand(dir, command, files, notes = null) {
  const list = [...files].map(([rel, data]) => ({ rel, abs: insideDir(dir, rel), data }));
  const old = list.map(({ rel, abs }) => ({ rel, abs, bytes: existsSync(abs) && statSync(abs).isFile() ? readFileSync(abs) : null }));
  const notesFile = join(dir, 'notes.md');
  const oldNotes = existsSync(notesFile) ? readFileSync(notesFile) : null;
  const kept = join(dir, BEFORE), aside = `${kept}-old`;
  rmSync(aside, { recursive: true, force: true });
  if (existsSync(kept)) renameSync(kept, aside);
  try {
    put(join(kept, RECORD), jsonText({ before: command, date: today(), files: old.map(({ rel, bytes }) => ({ path: rel, kept: bytes !== null })) }));
    for (const { rel, bytes } of old) if (bytes) put(join(kept, 'files', rel), bytes);
    for (const { abs, data } of list) if (data === null) drop(abs); else put(abs, data);
    if (notes) writeFileSync(notesFile, withNotes(oldNotes?.toString('utf8') ?? '', notes.title, notes.lines));
  } catch (e) {
    for (const { abs, bytes } of old) if (bytes) put(abs, bytes); else if (existsSync(abs) && statSync(abs).isFile()) drop(abs);
    if (oldNotes) writeFileSync(notesFile, oldNotes); else rmSync(notesFile, { force: true });
    rmSync(kept, { recursive: true, force: true });
    if (existsSync(aside)) renameSync(aside, kept);
    throw new UsageError(`nothing was changed: ${e.message}`);
  }
  rmSync(aside, { recursive: true, force: true });
}

/** Puts the version before back and keeps the one it replaces; returns the command it undid. */
export function undoBrand(dir) {
  const kept = join(dir, BEFORE);
  let record;
  try { record = JSON.parse(readFileSync(join(kept, RECORD), 'utf8')); } catch { throw new UsageError(`${dir} has no version before: nothing has changed this brand since it was made`); }
  if (!Array.isArray(record.files)) throw new UsageError(`${join(kept, RECORD)} names no files`);
  const files = new Map(record.files.map((f) => {
    insideDir(dir, f.path);
    return [f.path, f.kept ? readFileSync(insideDir(join(kept, 'files'), f.path)) : null];
  }));
  const undid = String(record.before);
  commitBrand(dir, /^undo of /.test(undid) ? undid.slice(8) : `undo of ${undid}`, files, { title: 'Undone', lines: [`- ${undid} (mm brand undo; run it again to bring it back)`] });
  return undid;
}
