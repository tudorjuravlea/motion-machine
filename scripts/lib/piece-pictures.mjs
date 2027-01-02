// A picture from the person's computer, copied into the piece with where it is from (its licence record beside it, as
// every asset has). What it is comes from its bytes, never from its name; a drawing (SVG) that could run or fetch
// anything is refused.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { UsageError } from './cli.mjs';
import { allowedLicence, writeLicence } from './licence.mjs';
import { plainDrawing } from './plain-svg.mjs';
import { listInside, writeInside } from './path-safe.mjs';

export const MAX_PICTURE = 20 * 1024 * 1024;
const PICTURE = /\.(png|jpe?g|webp|gif|avif|svg)$/i;

function kindOf(b) {
  const at = (from, text) => b.subarray(from, from + text.length).toString('latin1') === text;
  if (at(0, '\x89PNG\r\n\x1a\n')) return 'png';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (at(0, 'GIF87a') || at(0, 'GIF89a')) return 'gif';
  if (at(0, 'RIFF') && at(8, 'WEBP')) return 'webp';
  if (at(4, 'ftypavif')) return 'avif';
  return /^\uFEFF?\s*(<\?xml[^>]*\?>\s*)?(<!--[\s\S]*?-->\s*)*<svg[\s>]/.test(b.subarray(0, 4096).toString('utf8')) ? 'svg' : null;
}

/**
 * Copies a picture into `<dir>/assets/` with its licence record: { asset, record }. `licence`: 'own', 'CC0',
 * 'CC-BY-4.0' (with its `author`), or 'third-party, ask' (the licence rule then warns until a person decides).
 */
export function addPicture(dir, { name, bytes, licence, author = null, source = null }) {
  if (bytes.length > MAX_PICTURE) throw new UsageError('a picture is at most 20 MB');
  const kind = kindOf(bytes);
  if (!kind) throw new UsageError('this is not a picture: use PNG, JPEG, WebP, AVIF, GIF or SVG');
  if (kind === 'svg' && !plainDrawing(bytes.toString('utf8'))) throw new UsageError('this drawing can run or fetch something; export it as a plain SVG or a PNG');
  if (!allowedLicence(licence) && licence !== 'third-party, ask') throw new UsageError('say where the picture is from');
  if (/^cc-by-/i.test(licence) && !author?.trim()) throw new UsageError('say who made it: this licence asks for their name');
  const stem = String(name ?? '').replace(/\.[^.]*$/, '').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'picture';
  // a name is free when neither a picture nor a record has it: pictures of one name share a record, whatever their kind
  let n = 1, file, beside;
  const as = () => { const at = `assets/${stem}${n > 1 ? `-${n}` : ''}`; file = `${at}.${kind}`; beside = `${at}.licence.json`; };
  for (as(); existsSync(join(dir, file)) || existsSync(join(dir, beside)); n++, as()) {
    if (!existsSync(join(dir, file)) || !readFileSync(join(dir, file)).equals(bytes)) continue;
    if (existsSync(join(dir, beside))) return { asset: file, record: JSON.parse(readFileSync(join(dir, beside), 'utf8')) };
    break;
  }
  const record = { source: source?.trim() || (licence === 'own' ? 'made by the person' : 'not said'), licence, licenceUrl: null, author: author?.trim() || null, credit: /^cc-by-/i.test(licence) ? author.trim() : null, retrieved: new Date().toISOString().slice(0, 10) };
  writeInside(dir, file, bytes);
  writeLicence(dir, beside, record);
  return { asset: file, record };
}

/** The pictures the piece holds, by their assets/ reference. */
export function picturesOf(dir) {
  if (!existsSync(join(dir, 'assets'))) return [];
  return listInside(join(dir, 'assets')).files.filter((f) => PICTURE.test(f) && !/\s/.test(f)).slice(0, 300).map((f) => `assets/${f}`);
}
