// A piece's versions (SPEC §16.8): <piece>/.versions/ holds v<N>.json, one record per version, and
// objects/<aa>/<rest>, each file's bytes stored once under their SHA-256.
//
// A version records the title, the person's requests word for word (`notes`), the time, every file
// of the piece with its hash and size, and what changed since the version before. The files are the
// piece's own (story, style, code, assets) and the films an export left in out/ (out/*.mp4): a film
// is kept, never rendered again, so an old version plays as it was. The rest of out/ can be made
// again and is not kept; a name that starts with a dot (.DS_Store, .env, .versions itself) and
// node_modules are never read; a symbolic link is not followed and is named.
//
// Restore brings a version's files back, removes the kept kinds of file that version does not have,
// and records the result as a new version, so nothing is ever lost by going back. It refuses, with
// nothing touched: while an export of the piece runs; when the piece has changes no version holds;
// when a path in the record leaves the piece; when a stored file is missing or no longer matches
// its hash; when a file or a link sits where one of the version's folders must go. It holds the
// piece's export lock while it works, so no export starts under it.
//
// Own code. The idea (a version carries the request that made it; a refusal instead of a warning;
// going back is a new version; check the whole restore before the first write) is from outside
// reading (PROVENANCE).
import { createHash } from 'node:crypto';
import { randomBytes } from 'node:crypto';
import { existsSync, linkSync, lstatSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, rmdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { UsageError } from './cli.mjs';
import { ExportBusy, takeExportLock } from './export-lock.mjs';
import { insideDir, listInside, readInside, writeInside } from './path-safe.mjs';

export const VERSIONS_DIR = '.versions';

/** The piece has changes no version holds: nothing was restored. `changes` is { added, modified, removed }. */
export class UnsavedChanges extends Error {
  constructor(changes) {
    const n = count(changes);
    super(`${n} unsaved change${n === 1 ? '' : 's'}`);
    this.name = 'UnsavedChanges'; this.changes = changes; this.exitCode = 1;
  }
}
/** A stored file is missing or does not match its hash: nothing was restored. */
export class CorruptVersion extends Error {
  constructor(version, rel, why) {
    super(`v${version} cannot be restored: the stored copy of ${rel} ${why}`);
    this.name = 'CorruptVersion'; this.exitCode = 1;
  }
}
/** An export of the piece is running: nothing was restored. */
export class RestoreBlocked extends Error {
  constructor(holder) {
    super(`an export of this piece is running (${holder?.by ?? 'another process'}, pid ${holder?.pid ?? '?'}); restore after it ends`);
    this.name = 'RestoreBlocked'; this.exitCode = 1;
  }
}

/** A file, a folder or a link sits where the version needs a folder or a file: nothing was restored. */
export class InTheWay extends Error {
  constructor(version, rel) {
    super(`v${version} cannot be restored: ${rel} is in the way (move it out of the piece, then restore)`);
    this.name = 'InTheWay'; this.exitCode = 1;
  }
}

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
const count = (c) => c.added.length + c.modified.length + c.removed.length;
const store = (dir) => join(dir, VERSIONS_DIR);
const objectRel = (sha) => join(VERSIONS_DIR, 'objects', sha.slice(0, 2), sha.slice(2));
const lstat = (p) => { try { return lstatSync(p); } catch (e) { if (e.code === 'ENOENT' || e.code === 'ENOTDIR') return null; throw e; } };

/** The stored file of `sha` as an absolute path, or null when it is not there as a regular file reached through no link. */
export function objectFile(dir, sha) {
  if (!/^[0-9a-f]{64}$/.test(String(sha))) return null;
  let cur = dir;
  for (const part of objectRel(sha).split(/[\\/]/)) {
    cur = join(cur, part);
    const st = lstat(cur);
    if (!st || st.isSymbolicLink()) return null;
  }
  return lstat(cur).isFile() ? cur : null;
}

/** Whether a piece-relative path is one a version keeps. */
export function kept(rel) {
  const parts = rel.split('/');
  if (parts.some((p) => p.startsWith('.') || p === 'node_modules')) return false;
  if (parts[0] !== 'out') return true;
  return parts.length === 2 && /\.mp4$/.test(rel) && !/\.partial\.mp4$/.test(rel) && parts[1] !== 'loop_check.mp4';
}

/** The piece as it is now: { files: { rel: { sha256, bytes } }, links } (links are not followed, so not kept). */
export function scan(dir) {
  const { files, links } = listInside(dir, { skip: (rel) => rel !== 'out' && !kept(rel) });
  const out = {};
  for (const rel of files) {
    const buf = readInside(dir, rel);
    out[rel] = { sha256: sha256(buf), bytes: buf.length };
  }
  return { files: out, links };
}

/** What differs going from `from` to `to` (both { rel: { sha256 } }): { added, modified, removed }, each sorted. */
export function diffFiles(from, to) {
  const added = [], modified = [], removed = [];
  for (const rel of Object.keys(to).sort()) {
    if (!from[rel]) added.push(rel);
    else if (from[rel].sha256 !== to[rel].sha256) modified.push(rel);
  }
  for (const rel of Object.keys(from).sort()) if (!to[rel]) removed.push(rel);
  return { added, modified, removed };
}

/** Every version's record, newest first. A record that does not parse is a usage error naming the file. */
export function listVersions(dir) {
  let names;
  try { names = readdirSync(store(dir)); } catch { return []; }
  const out = [];
  for (const name of names) {
    const m = /^v([1-9]\d*)\.json$/.exec(name);
    if (!m) continue;
    let rec;
    try { rec = JSON.parse(readFileSync(join(store(dir), name), 'utf8')); } catch (e) { throw new UsageError(`${VERSIONS_DIR}/${name} cannot be read: ${e.message}`); }
    if (rec?.version !== Number(m[1]) || typeof rec.files !== 'object' || rec.files === null) throw new UsageError(`${VERSIONS_DIR}/${name} is not a version record`);
    out.push(rec);
  }
  return out.sort((a, b) => b.version - a.version);
}

/** What the piece holds that its newest version does not (everything, before the first version). */
export function unsavedChanges(dir, { versions = listVersions(dir), now = scan(dir) } = {}) {
  return diffFiles(versions[0]?.files ?? {}, now.files);
}

/** Writes version `n`'s record whole (a temp file, then a hard link that fails when the number is taken). */
function writeRecord(dir, n, record) {
  if (lstat(store(dir))?.isSymbolicLink()) throw new UsageError(`${VERSIONS_DIR} is a symbolic link: a piece's versions live in the piece`);
  mkdirSync(store(dir), { recursive: true });
  const rec = { version: n, ...record };
  const tmp = join(store(dir), `.v${n}.${process.pid}-${randomBytes(4).toString('hex')}.tmp`);
  writeFileSync(tmp, `${JSON.stringify(rec, null, 2)}\n`);
  try { linkSync(tmp, join(store(dir), `v${n}.json`)); } catch (e) {
    if (e.code === 'EEXIST') throw new UsageError(`v${n} was saved by another process at the same moment: nothing saved here, run it again`);
    throw e;
  } finally { rmSync(tmp, { force: true }); }
  return rec;
}

/**
 * Saves the piece as the next version: { saved: true, version, changes, links }, or
 * { saved: false, latest, links } when nothing differs from the newest version. `title` says what
 * the version is; `notes` are the person's requests since the last version, word for word. Both are
 * required: a version without the request that made it is refused, and nothing is written.
 */
export function saveVersion(dir, { title, notes, restored } = {}) {
  const name = String(title ?? '').trim();
  const words = (Array.isArray(notes) ? notes : []).map((n) => String(n ?? '').trim()).filter(Boolean);
  if (!name) throw new UsageError('a version needs a title that says what it is');
  if (!words.length && restored === undefined) throw new UsageError('a version needs the request that made it, word for word');
  const versions = listVersions(dir), now = scan(dir);
  const changes = diffFiles(versions[0]?.files ?? {}, now.files);
  if (versions.length && !count(changes)) return { saved: false, latest: versions[0].version, links: now.links };
  for (const [rel, f] of Object.entries(now.files)) {
    const obj = join(dir, objectRel(f.sha256));
    if (existsSync(obj)) continue;
    const buf = readInside(dir, rel);
    if (sha256(buf) !== f.sha256) throw new UsageError(`${rel} changed while it was being saved: save again`);
    const part = `${objectRel(f.sha256)}.${process.pid}-${randomBytes(4).toString('hex')}.partial`;
    writeInside(dir, part, buf);
    renameSync(join(dir, part), obj);   // another saver's copy of the same bytes is replaced by the same bytes
  }
  const rec = writeRecord(dir, (versions[0]?.version ?? 0) + 1, { title: name, notes: words, ...(restored === undefined ? {} : { restored }), saved_at: new Date().toISOString(), files: now.files, changes });
  return { saved: true, version: rec.version, changes, links: now.links };
}

/**
 * Brings version `n` back and records it as a new version: { restored: true, version, from, changes },
 * or { restored: false, version: n } when the piece already is that version. Every refusal happens
 * before the first write.
 */
export function restoreVersion(dir, n) {
  const versions = listVersions(dir);
  const target = versions.find((v) => v.version === n);
  if (!target) throw new UsageError(versions.length ? `no v${n}: the piece has v1 to v${versions[0].version}` : `no v${n}: the piece has no versions yet`);
  let lock;
  try { lock = takeExportLock(dir, { by: 'mm version restore', env: {} }); } catch (e) { if (e instanceof ExportBusy) throw new RestoreBlocked(e.holder); throw e; }
  try {
    /** The stored bytes of a file of the target, checked against the hash on record. */
    const stored = (rel) => {
      const f = target.files[rel], file = objectFile(dir, f?.sha256);
      if (!/^[0-9a-f]{64}$/.test(String(f?.sha256))) throw new CorruptVersion(n, rel, 'has no hash on record');
      if (!file) throw new CorruptVersion(n, rel, 'is missing');
      const buf = readFileSync(file);
      if (sha256(buf) !== f.sha256) throw new CorruptVersion(n, rel, 'does not match its hash');
      return buf;
    };
    for (const rel of Object.keys(target.files)) {
      insideDir(dir, rel);
      if (!kept(rel) || rel.includes('\\')) throw new UsageError(`v${n} names ${rel}, which a version does not keep`);
      stored(rel);
    }
    const now = scan(dir);
    const unsaved = diffFiles(versions[0].files, now.files);
    if (count(unsaved)) throw new UnsavedChanges(unsaved);
    const changes = diffFiles(now.files, target.files);
    if (!count(changes)) return { restored: false, version: n };
    // nothing may sit where a folder or a file of the version goes, once the files to remove are gone
    const going = new Set(changes.removed);
    const emptyAfter = (abs, rel) => readdirSync(abs, { withFileTypes: true }).every((e) => (e.isDirectory() ? emptyAfter(join(abs, e.name), `${rel}/${e.name}`) : e.isFile() && going.has(`${rel}/${e.name}`)));
    for (const rel of [...changes.added, ...changes.modified]) {
      const parts = rel.split('/');
      for (let i = 1; i <= parts.length; i++) {
        const at = parts.slice(0, i).join('/'), st = lstat(join(dir, at)), last = i === parts.length;
        if (!st) break;
        if (st.isSymbolicLink()) throw new InTheWay(n, at);
        if (!last && !st.isDirectory() && !going.has(at)) throw new InTheWay(n, at);
        if (last && st.isDirectory() && !emptyAfter(join(dir, at), at)) throw new InTheWay(n, at);
      }
    }
    for (const rel of changes.removed) {
      rmSync(insideDir(dir, rel));
      for (let d = dirname(rel); d !== '.'; d = dirname(d)) { try { rmdirSync(join(dir, d)); } catch { break; } }   // a folder the removal emptied
    }
    for (const rel of [...changes.added, ...changes.modified]) writeInside(dir, rel, stored(rel));
    const rec = writeRecord(dir, versions[0].version + 1, { title: `restore v${n}`, notes: [], restored: n, saved_at: new Date().toISOString(), files: target.files, changes });
    return { restored: true, version: rec.version, from: n, changes };
  } finally { lock.release(); }
}
