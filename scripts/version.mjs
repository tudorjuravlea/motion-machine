#!/usr/bin/env node
// mm version save <piece> --message "<title>" --note "<the request, word for word>" [--note …] [--closes <id> …]
// mm version log <piece> [--json]
// mm version restore <piece> v<N>
// mm version comments <piece> [--all] [--frames] [--json]          (SPEC §8, §16.8)
// A piece's versions, kept in <piece>/.versions/ (scripts/lib/piece-versions.mjs). `save` records the
// piece's files and its exported films under the next number, with a title and the person's requests
// word for word; without both it refuses and saves nothing. `log` lists the versions newest first,
// each with its requests and what changed, under a line for what is not saved yet. `restore` brings a
// version back exactly, film included, as a new version; it refuses when the piece has unsaved
// changes, and names them. `comments` lists the open comments made in the studio, each at its instant;
// --frames photographs the piece at each one with the drawing on it (out/comments/<id>.png), and
// `save --closes <id>` closes the ones the new version answers.
// Exit 0 done (also "nothing changed"), 1 refused (unsaved changes, a damaged version, something in
// the way, an export running), 2 usage or no piece.
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { UsageError, isArgsError, resolvePiece, usageText } from './lib/cli.mjs';
import { listComments, markedFrames, saveAnswering } from './lib/piece-comments.mjs';
import { UnsavedChanges, listVersions, restoreVersion, unsavedChanges } from './lib/piece-versions.mjs';

const SUBS = ['save', 'log', 'restore', 'comments'];
/** 72.5 → 1:12.50 */
const stamp = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;
const count = (c) => c.added.length + c.modified.length + c.removed.length;
const lines = (c) => [...c.added.map((f) => `A ${f}`), ...c.modified.map((f) => `M ${f}`), ...c.removed.map((f) => `D ${f}`)];
/** `M story.json, A assets/new.png` and, past six, how many more. */
const brief = (c) => { const l = lines(c); return l.length > 6 ? `${l.slice(0, 6).join(', ')} and ${l.length - 6} more` : l.join(', '); };
/** An ISO time as local date and time, to the minute. */
function localTime(iso) {
  const d = new Date(iso), p = (n) => String(n).padStart(2, '0');
  return Number.isNaN(d.getTime()) ? String(iso) : `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
const SAVE_FORM = 'mm version save <piece> --message "<what this version is>" --note "<the request, word for word>"';

export async function main(argv, io = {}) {
  const out = io.out ?? console.log, err = io.err ?? console.error;
  const sub = SUBS.includes(argv[0]) ? argv[0] : null;
  const key = sub ? `version ${sub}` : 'version';
  try {
    if (!sub) throw new UsageError(`expected ${SUBS.join(' | ')}`);
    const { values: v, positionals: p } = parseArgs({
      args: argv.slice(1), allowPositionals: true, strict: true,
      options: sub === 'save' ? { message: { type: 'string' }, note: { type: 'string', multiple: true }, closes: { type: 'string', multiple: true } }
        : sub === 'log' ? { json: { type: 'boolean' } }
          : sub === 'comments' ? { json: { type: 'boolean' }, all: { type: 'boolean' }, frames: { type: 'boolean' } } : {},
    });
    if (sub === 'save') {
      if (p.length !== 1) throw new UsageError('takes one piece folder');
      const dir = resolvePiece(p[0]);
      const missing = [!String(v.message ?? '').trim() && '--message', !(v.note ?? []).some((n) => n.trim()) && '--note'].filter(Boolean);
      if (missing.length) {
        err(`nothing saved: ${missing.join(' and ')} ${missing.length > 1 ? 'are' : 'is'} missing. --message says what the version is; --note is what was asked for, word for word, once per request. Run:\n  ${SAVE_FORM}`);
        return 2;
      }
      const r = saveAnswering(dir, { title: v.message, notes: v.note, closes: v.closes ?? [] });
      for (const l of r.links) err(`${l} is a symbolic link: not followed, so not saved`);
      out(r.saved ? `saved v${r.version}: ${brief(r.changes)}${r.closed.length ? `; closed ${r.closed.join(', ')}` : ''}` : `nothing saved: nothing changed since v${r.latest}${v.closes?.length ? ' (no comment was closed)' : ''}`);
      return 0;
    }
    if (sub === 'log') {
      if (p.length !== 1) throw new UsageError('takes one piece folder');
      const dir = resolvePiece(p[0]);
      const versions = listVersions(dir), unsaved = unsavedChanges(dir, { versions });
      if (v.json) { out(JSON.stringify({ versions, unsaved })); return 0; }
      if (!versions.length) { out(`no versions yet. Save the first:\n  ${SAVE_FORM}`); return 0; }
      out(count(unsaved) ? `unsaved: ${brief(unsaved)}` : `unsaved: nothing (the piece is v${versions[0].version})`);
      for (const ver of versions) {
        out(`v${ver.version}  ${localTime(ver.saved_at)}  ${ver.title}`);
        for (const n of ver.notes) out(`    ${JSON.stringify(n)}`);
        if (count(ver.changes)) out(`    ${brief(ver.changes)}`);
      }
      return 0;
    }
    if (sub === 'comments') {
      if (p.length !== 1) throw new UsageError('takes one piece folder');
      const dir = resolvePiece(p[0]);
      const all = listComments(dir), shown = v.all ? all : all.filter((c) => !c.closed_at);
      const frames = v.frames ? await markedFrames(dir, shown) : [];
      const rows = shown.map((c) => ({ ...c, frame: frames.find((f) => f.id === c.id)?.file ?? null }));
      if (v.json) { out(JSON.stringify({ comments: rows })); return 0; }
      const open = all.filter((c) => !c.closed_at).length;
      if (!rows.length) { out(all.length ? `no open comments (${all.length} closed; --all lists them)` : 'no comments yet: they are made in the studio (mm studio <piece>, the Comment button)'); return 0; }
      out(`${open} open comment${open === 1 ? '' : 's'}, written in the studio by the person directing the piece. Each is a request about the film at that instant:`);
      for (const c of rows) {
        const state = c.closed_at ? (c.closed_by ? `closed by v${c.closed_by}` : 'closed by hand') : 'open';
        out(`${c.id}  ${stamp(c.t)}  ${c.format ?? '-'}  ${state}  ${JSON.stringify(c.text)}${c.strokes.length ? `  (drawing: ${c.strokes.length} stroke${c.strokes.length === 1 ? '' : 's'})` : ''}${c.frame ? `  ${c.frame}` : ''}`);
      }
      if (open && !v.frames && rows.some((c) => c.strokes.length)) out('--frames photographs the piece at each comment with its drawing on the frame (out/comments/<id>.png)');
      if (open) out('When a version answers a comment, close it with the save: mm version save <piece> --message "…" --note "…" --closes <id>');
      return 0;
    }
    if (p.length !== 2) throw new UsageError('takes a piece folder and a version (v3)');
    const dir = resolvePiece(p[0]);
    const m = /^v([1-9]\d*)$/i.exec(p[1]);
    if (!m) throw new UsageError(`"${p[1]}" is not a version: write v and its number (v3)`);
    const r = restoreVersion(dir, Number(m[1]));
    out(r.restored ? `restored v${r.from} as v${r.version}: ${brief(r.changes)}` : `nothing restored: the piece already is v${r.version}`);
    return 0;
  } catch (e) {
    if (e instanceof UnsavedChanges) {
      err(`nothing restored: ${e.message} would be lost:\n${lines(e.changes).map((l) => `  ${l}`).join('\n')}\nSave them first, then restore:\n  ${SAVE_FORM}`);
      return 1;
    }
    if (isArgsError(e)) { err(`${e.message}\n${usageText(key)}`); return 2; }
    if (e instanceof UsageError) { err(`mm ${key}: ${e.message}\n${usageText(key)}`); return 2; }
    err(e.exitCode === 1 ? `nothing restored: ${e.message}` : e.message);
    return e.exitCode ?? 2;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2)).then((c) => { process.exitCode = c; });
