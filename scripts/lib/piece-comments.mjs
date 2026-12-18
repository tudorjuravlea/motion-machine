// Comments on a piece at a moment of its film (SPEC §16.8): <piece>/.versions/comments.json.
// A comment holds the instant (film seconds, or a deck's fractional press), the format it was made
// on, the words, and a drawing made over the frame: strokes of points, each 0 to 1 across the frame's
// width and height, so the drawing lands on the same picture at any size. It is open until a version
// answers it (`closed_by`, written by a save that names it) or the person closes it by hand.
// `markedFrames` photographs the piece at each comment's instant and draws the strokes on the
// photograph, so an agent sees what was pointed at.
//
// Own code. The idea (a drawing reaches the agent as the marked frame; a comment is closed by the
// version that answers it) is from outside reading (PROVENANCE).
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { UsageError } from './cli.mjs';
import { VERSIONS_DIR, listVersions, saveVersion } from './piece-versions.mjs';

const FORMATS = ['9x16', '1x1', '4x5', '16x9'];
const MAX_TEXT = 2000, MAX_STROKES = 60, MAX_POINTS = 2000;
const file = (dir) => join(dir, VERSIONS_DIR, 'comments.json');
const unit = (n) => Math.round(Math.min(1, Math.max(0, n)) * 1e4) / 1e4;

/** Every comment, oldest first. A file that does not parse is a usage error naming it. */
export function listComments(dir) {
  let text;
  try { text = readFileSync(file(dir), 'utf8'); } catch { return []; }
  try {
    const list = JSON.parse(text).comments;
    if (!Array.isArray(list)) throw new Error('no comments list');
    // the file is read back as strictly as a new comment is taken in: an id names a file, strokes are drawn into a page
    return list.map((c) => {
      if (!/^c[1-9]\d*$/.test(String(c?.id)) || typeof c.t !== 'number' || !Number.isFinite(c.t) || c.t < 0 || typeof c.text !== 'string' || !(c.format === null || FORMATS.includes(c.format))) throw new Error(`a comment that is not one (${JSON.stringify(c?.id)})`);
      return { ...c, strokes: cleanStrokes(c.strokes) };
    });
  } catch (e) { throw new UsageError(`${VERSIONS_DIR}/comments.json cannot be read: ${e.message}`); }
}

function write(dir, comments) {
  mkdirSync(join(dir, VERSIONS_DIR), { recursive: true });
  const tmp = `${file(dir)}.${process.pid}.tmp`;
  writeFileSync(tmp, `${JSON.stringify({ comments }, null, 2)}\n`);
  renameSync(tmp, file(dir));
}

/** The strokes as kept: lists of [x, y] in 0 to 1, four decimals; a stroke of one point is a dot. Anything else is refused. */
function cleanStrokes(strokes) {
  if (strokes === undefined || strokes === null) return [];
  if (!Array.isArray(strokes) || strokes.length > MAX_STROKES) throw new UsageError(`a drawing is at most ${MAX_STROKES} strokes`);
  return strokes.map((s) => {
    if (!Array.isArray(s) || !s.length || s.length > MAX_POINTS) throw new UsageError(`a stroke is 1 to ${MAX_POINTS} points`);
    return s.map((p) => {
      if (!Array.isArray(p) || p.length !== 2 || !p.every((n) => typeof n === 'number' && Number.isFinite(n))) throw new UsageError('a point is [x, y], each 0 to 1 across the frame');
      return [unit(p[0]), unit(p[1])];
    });
  });
}

/** Adds a comment at instant `t` on `format`: the comment as kept ({ id, t, format, text, strokes, made_at, on, closed_by: null }). */
export function addComment(dir, { t, format = null, text, strokes } = {}) {
  if (typeof t !== 'number' || !Number.isFinite(t) || t < 0) throw new UsageError('a comment needs its instant: t, in seconds from the start');
  if (format !== null && !FORMATS.includes(format)) throw new UsageError(`a comment's format is one of ${FORMATS.join(', ')}`);
  const words = String(text ?? '').trim();
  if (!words) throw new UsageError('a comment needs words');
  if (words.length > MAX_TEXT) throw new UsageError(`a comment is at most ${MAX_TEXT} characters`);
  const comments = listComments(dir);
  const n = comments.reduce((m, c) => Math.max(m, Number(/^c(\d+)$/.exec(c.id)?.[1] ?? 0)), 0) + 1;
  const c = { id: `c${n}`, t: Math.round(t * 1000) / 1000, format, text: words, strokes: cleanStrokes(strokes), made_at: new Date().toISOString(), on: listVersions(dir)[0]?.version ?? null, closed_by: null };
  write(dir, [...comments, c]);
  return c;
}

/** The open comments among `ids`; an id that names no comment is a usage error, before anything is written. */
export function openAmong(dir, ids) {
  const comments = listComments(dir);
  for (const id of ids) if (!comments.some((c) => c.id === id)) throw new UsageError(`no comment ${id}: the piece has ${comments.length ? comments.map((c) => c.id).join(', ') : 'none'}`);
  return comments.filter((c) => ids.includes(c.id) && !c.closed_at);
}

/** Closes the comments named: by version `version` (the save that answers them), or by hand (null). Returns the ones it closed. */
export function closeComments(dir, ids, { version = null } = {}) {
  const open = openAmong(dir, ids).map((c) => c.id);
  if (!open.length) return [];
  const at = new Date().toISOString();
  const comments = listComments(dir).map((c) => (open.includes(c.id) ? { ...c, closed_by: version, closed_at: at } : c));
  write(dir, comments);
  return comments.filter((c) => open.includes(c.id));
}

/**
 * Saves the piece as its next version (saveVersion) and closes the comments that version answers:
 * the save's result plus `closed`, the ids it closed. An id that names no comment refuses the save.
 * When nothing changed, nothing is saved and nothing is closed.
 */
export function saveAnswering(dir, { title, notes, closes = [] } = {}) {
  openAmong(dir, closes);
  const r = saveVersion(dir, { title, notes });
  return { ...r, closed: r.saved ? closeComments(dir, closes, { version: r.version }).map((c) => c.id) : [] };
}

/**
 * Photographs the piece at each comment's instant, in the comment's format (the story's first when it
 * has none), draws the comment's strokes on the photograph and writes out/comments/<id>.png. Returns
 * [{ id, file }] with `file` relative to the piece. Opens a browser: one page per format.
 */
export async function markedFrames(dir, comments) {
  const { openPiece, framePng, VIEWPORTS } = await import('./browser.mjs');
  const out = [], byFormat = new Map();
  for (const c of comments) byFormat.set(c.format, [...(byFormat.get(c.format) ?? []), c]);
  mkdirSync(join(dir, 'out', 'comments'), { recursive: true });
  for (const [format, list] of byFormat) {
    const opened = await openPiece(dir, { format: format ?? undefined });
    try {
      const { width, height } = VIEWPORTS[opened.format];
      const sheet = await opened.browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
      for (const c of list) {
        const png = await framePng(opened.page, c.t);
        const w = Math.max(6, Math.round(Math.min(width, height) / 150));
        const shape = (s, stroke, sw) => (s.length === 1
          ? `<circle cx="${s[0][0] * width}" cy="${s[0][1] * height}" r="${sw}" fill="${stroke}"/>`
          : `<polyline points="${s.map(([x, y]) => `${x * width},${y * height}`).join(' ')}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`);
        // a white edge under the red, so the mark reads on any picture
        const marks = c.strokes.map((s) => shape(s, '#fff', w * 1.8) + shape(s, '#ff2d55', w)).join('');
        await sheet.setContent(`<body style="margin:0;background:#000"><img src="data:image/png;base64,${Buffer.from(png).toString('base64')}" style="display:block;width:${width}px;height:${height}px"><svg width="${width}" height="${height}" style="position:absolute;left:0;top:0">${marks}</svg></body>`);
        const rel = `out/comments/${c.id}.png`;
        writeFileSync(join(dir, rel), await sheet.screenshot({ type: 'png' }));
        out.push({ id: c.id, file: rel });
      }
      await sheet.close();
    } finally { await opened.close(); }
  }
  return out;
}
