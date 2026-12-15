// The stock side of `mm stock find` and `mm stock fetch`: free stock pictures and clips from Pexels and Pixabay,
// and files from a library the person already owns (a folder of purchased footage). A fetch function is always
// handed in, so a test answers from fixtures and nothing here reaches the network on its own. Library only; Node.
//
// A key is the person's own (PEXELS_API_KEY, PIXABAY_API_KEY in the environment or the keys file `mm gen` reads).
// It goes only to its own service: Pexels takes it in a header, Pixabay only in the address, so every printed
// line is scrubbed of it. Both services' licences let a picture or clip be used without payment or credit, with
// conditions (a person shown must not be put in a bad light or made to endorse; no trademark use; the file is not
// resold as it is), so they are outside the engine's allowlist on purpose: a person reads the terms and names the
// licence in the story's `licences.accepted`.
//
//   SOURCES                         per service: its name, API host, key name, licence and licence page
//   parseRef(text)                  "pexels:video:123" | "pixabay:photo:9" | "library:<path>" as { source, kind, id }
//   searchUrl(source, query)        the search address (Pixabay's carries the key)
//   itemUrl(source, kind, id, key)  the address of one item
//   getJson(source, url, { fetch, key })   one GET, to that service's host only; StockError otherwise
//   rowsOf(source, kind, json)      a search or item answer as rows: { ref, source, kind, id, width, height, seconds,
//                                   author, authorUrl, page, avgColor, tags, file: { url, width, height, ext } }
//   rank(rows, { shape, palette })  best first: nearest the wanted shape, then nearest a palette colour
//   libraryRows(libraries, words, kind)   the files of the person's own folders whose names hold every word
//   recordOf(row, { sha1, retrieved })    the licence record that goes beside the fetched file
//   sniffMedia(bytes)               jpg | png | webp | mp4 | mov | webm by the first bytes, or null
import { readdirSync, statSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { describeFailure } from './http.mjs';

export const SOURCES = Object.freeze({
  pexels: { name: 'Pexels', host: 'api.pexels.com', key: 'PEXELS_API_KEY', licence: 'Pexels License', licenceUrl: 'https://www.pexels.com/license/' },
  pixabay: { name: 'Pixabay', host: 'pixabay.com', key: 'PIXABAY_API_KEY', licence: 'Pixabay Content License', licenceUrl: 'https://pixabay.com/service/license-summary/' },
});
export const KINDS = ['video', 'photo'];
export const SHAPES = Object.freeze({ '9x16': 9 / 16, '4x5': 4 / 5, '1x1': 1, '16x9': 16 / 9 });
/** The most bytes a fetched file may have: it is read into memory to be hashed. */
export const MAX_BYTES = 300 * 1024 * 1024;
/** A clip file taller or wider than this on its short side is more than a film needs. */
export const SHORT_SIDE = 1080;
const EXT = { photo: ['jpg', 'jpeg', 'png', 'webp'], video: ['mp4', 'mov', 'webm', 'm4v'] };

/** A request to a stock service failed or its answer was not understood: printed without a stack, exit 1. */
export class StockError extends Error {
  constructor(message) { super(message); this.name = 'StockError'; this.exitCode = 1; }
}

/** A reference as `mm stock find` prints it; null when it is not one. */
export function parseRef(text) {
  const s = String(text);
  if (s.startsWith('library:') && s.length > 8) return { source: 'library', kind: null, id: s.slice(8) };
  const m = /^(pexels|pixabay):(video|photo):(\d{1,15})$/.exec(s);
  return m ? { source: m[1], kind: m[2], id: m[3] } : null;
}

const orient = (shape, source) => {
  if (!shape) return null;
  const a = SHAPES[shape];
  if (source === 'pexels') return a < 0.95 ? 'portrait' : a > 1.05 ? 'landscape' : 'square';
  return a < 0.95 ? 'vertical' : a > 1.05 ? 'horizontal' : null;   // Pixabay has no square
};

/** The search address. `key` is needed for Pixabay only. */
export function searchUrl(source, { q, kind = 'video', shape = null, count = 15, key = null }) {
  const n = Math.max(3, Math.min(80, count));
  if (source === 'pexels') {
    const u = new URL(kind === 'video' ? 'https://api.pexels.com/v1/videos/search' : 'https://api.pexels.com/v1/search');
    u.searchParams.set('query', q); u.searchParams.set('per_page', String(n));
    if (orient(shape, source)) u.searchParams.set('orientation', orient(shape, source));
    return u.href;
  }
  const u = new URL(kind === 'video' ? 'https://pixabay.com/api/videos/' : 'https://pixabay.com/api/');
  u.searchParams.set('key', key ?? ''); u.searchParams.set('q', q); u.searchParams.set('per_page', String(n)); u.searchParams.set('safesearch', 'true');
  if (kind === 'photo') u.searchParams.set('image_type', 'photo');
  if (kind === 'photo' && orient(shape, source)) u.searchParams.set('orientation', orient(shape, source));   // Pixabay's video search has no orientation: the ranking sorts by shape
  return u.href;
}

/** The address of one item. */
export function itemUrl(source, kind, id, key = null) {
  if (source === 'pexels') return kind === 'video' ? `https://api.pexels.com/v1/videos/videos/${id}` : `https://api.pexels.com/v1/photos/${id}`;
  const u = new URL(kind === 'video' ? 'https://pixabay.com/api/videos/' : 'https://pixabay.com/api/');
  u.searchParams.set('key', key ?? ''); u.searchParams.set('id', String(id));
  return u.href;
}

/** One GET to a stock service: the answer as JSON. The key goes only to that service's own host. */
export async function getJson(source, url, { fetch, key }) {
  const s = SOURCES[source];
  if (new URL(url).hostname !== s.host) throw new StockError(`refusing to call ${new URL(url).hostname}: ${s.name}'s API is ${s.host}`);
  let res;
  try { res = await fetch(url, { method: 'GET', headers: { Accept: 'application/json', ...(source === 'pexels' ? { Authorization: key } : {}) } }); } catch (e) { throw new StockError(`could not reach ${s.name} (${e.cause?.code ?? e.message})`); }
  let text = '', json = null;
  try { text = await res.text(); json = JSON.parse(text); } catch { /* not JSON */ }
  if (!res.ok) throw new StockError(describeFailure({ provider: s.name, status: res.status, body: text, keyName: s.key }).message);
  if (!json || typeof json !== 'object') throw new StockError(`${s.name} answered with something that is not JSON`);
  return json;
}

const extOf = (url) => extname(new URL(url).pathname).slice(1).toLowerCase() || null;
const num = (x) => (Number.isFinite(Number(x)) && x != null ? Number(x) : null);
const https = (u) => (typeof u === 'string' && /^https:\/\//i.test(u) ? u : null);

/** The clip file to fetch: the smallest whose short side reaches SHORT_SIDE, else the largest there is. */
export function pickFile(files) {
  const ok = files.filter((f) => https(f.url) && f.width > 0 && f.height > 0).sort((a, b) => Math.min(a.width, a.height) - Math.min(b.width, b.height));
  return ok.find((f) => Math.min(f.width, f.height) >= SHORT_SIDE) ?? ok.at(-1) ?? null;
}

/** A search answer or a single item's answer as rows; an item with no usable file is left out. */
export function rowsOf(source, kind, json) {
  const rows = [];
  const push = (r) => { if (r.file?.url) rows.push({ ref: `${source}:${kind}:${r.id}`, source, kind, ...r }); };
  if (source === 'pexels') {
    const list = kind === 'video' ? (json.videos ?? (json.video_files ? [json] : [])) : (json.photos ?? (json.src ? [json] : []));
    for (const it of list) {
      if (kind === 'video') {
        const f = pickFile((it.video_files ?? []).filter((v) => /mp4/i.test(String(v.file_type ?? ''))).map((v) => ({ url: v.link, width: num(v.width), height: num(v.height) })));
        push({ id: String(it.id), width: num(it.width), height: num(it.height), seconds: num(it.duration), author: it.user?.name ?? null, authorUrl: https(it.user?.url), page: https(it.url), avgColor: null, tags: '', file: f && { ...f, ext: 'mp4' } });
      } else {
        const url = https(it.src?.original);
        push({ id: String(it.id), width: num(it.width), height: num(it.height), seconds: null, author: it.photographer ?? null, authorUrl: https(it.photographer_url), page: https(it.url), avgColor: /^#[0-9a-f]{6}$/i.test(it.avg_color ?? '') ? it.avg_color : null, tags: String(it.alt ?? ''), file: url && { url, width: num(it.width), height: num(it.height), ext: extOf(url) } });
      }
    }
    return rows;
  }
  for (const it of json.hits ?? []) {
    const author = it.user ?? null, authorUrl = it.user && it.user_id ? `https://pixabay.com/users/${encodeURIComponent(it.user)}-${it.user_id}/` : null;
    if (kind === 'video') {
      const f = pickFile(Object.values(it.videos ?? {}).map((v) => ({ url: v?.url, width: num(v?.width), height: num(v?.height) })));
      push({ id: String(it.id), width: f?.width ?? null, height: f?.height ?? null, seconds: num(it.duration), author, authorUrl, page: https(it.pageURL), avgColor: null, tags: String(it.tags ?? ''), file: f && { ...f, ext: 'mp4' } });
    } else {
      const url = https(it.largeImageURL);
      push({ id: String(it.id), width: num(it.imageWidth), height: num(it.imageHeight), seconds: null, author, authorUrl, page: https(it.pageURL), avgColor: null, tags: String(it.tags ?? ''), file: url && { url, width: num(it.imageWidth), height: num(it.imageHeight), ext: extOf(url) } });
    }
  }
  return rows;
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** How far a colour is from the nearest palette colour, 0 (the same) to 1 (black against white). */
export function colourDistance(hex, palette) {
  const a = rgb(hex);
  return Math.min(...palette.map((p) => Math.hypot(...rgb(p).map((v, i) => v - a[i])) / Math.hypot(255, 255, 255)));
}

/** Best first: the shape nearest the one wanted, then the colour nearest the palette (a row with no colour keeps its place). */
export function rank(rows, { shape = null, palette = [] } = {}) {
  const want = shape ? SHAPES[shape] : null;
  const pal = palette.filter((p) => /^#[0-9a-f]{6}$/i.test(p));
  const scored = rows.map((r, i) => {
    const off = want && r.width && r.height ? Math.abs(Math.log((r.width / r.height) / want)) : 0;
    const colour = pal.length && r.avgColor ? colourDistance(r.avgColor, pal) : null;
    return { r: colour == null ? r : { ...r, paletteDistance: Math.round(colour * 100) / 100 }, off: Math.round(off * 20) / 20, colour: colour ?? 0.5, i };
  });
  return scored.sort((a, b) => a.off - b.off || a.colour - b.colour || a.i - b.i).map((s) => s.r);
}

/** The files under the person's own folders whose names (folders included) hold every word; at most `limit`. */
export function libraryRows(libraries, words, kind, limit = 40) {
  const want = String(words).toLowerCase().split(/\s+/).filter(Boolean);
  const rows = [];
  const walk = (dir, lib, depth) => {
    if (depth > 6 || rows.length >= limit) return;
    let names;
    try { names = readdirSync(dir).sort(); } catch { return; }
    for (const name of names) {
      if (rows.length >= limit) return;
      if (name.startsWith('.')) continue;
      const path = join(dir, name);
      let st;
      try { st = statSync(path); } catch { continue; }
      if (st.isDirectory()) { walk(path, lib, depth + 1); continue; }
      const ext = extname(name).slice(1).toLowerCase();
      if (!EXT[kind].includes(ext)) continue;
      const hay = path.slice(lib.dir.length).toLowerCase();
      if (want.every((w) => hay.includes(w))) rows.push({ ref: `library:${path}`, source: 'library', kind, id: path, width: null, height: null, seconds: null, author: null, authorUrl: null, page: null, avgColor: null, tags: basename(name, extname(name)), licence: lib.licence, file: { url: null, path, ext, bytes: st.size } });
    }
  };
  for (const lib of libraries) walk(lib.dir, lib, 0);
  return rows;
}

/** The record beside a fetched file (the fields `mm credits` and the licence check read, then the stock ones). */
export function recordOf(row, { sha1, retrieved }) {
  if (row.source === 'library') return { source: 'library', licence: row.licence, licenceUrl: null, author: null, credit: null, retrieved, file: basename(row.id), sha1 };
  const s = SOURCES[row.source];
  return { source: row.page ?? `https://${s.host === 'api.pexels.com' ? 'www.pexels.com' : s.host}/`, licence: s.licence, licenceUrl: s.licenceUrl, author: row.author, credit: null, providerPage: row.page, retrieved,
    stock: row.source, stockId: row.id, kind: row.kind, authorUrl: row.authorUrl, courtesy: `${row.kind === 'video' ? 'Video' : 'Photo'} by ${row.author ?? 'a contributor'} on ${s.name}`, sha1 };
}

/** The kind of picture or clip a file's first bytes say it is, or null. */
export function sniffMedia(head) {
  const b = Buffer.from(head);
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b.length >= 8 && b.toString('latin1', 1, 4) === 'PNG') return 'png';
  if (b.length >= 12 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  if (b.length >= 12 && b.toString('latin1', 4, 8) === 'ftyp') return b.toString('latin1', 8, 10) === 'qt' ? 'mov' : 'mp4';
  if (b.length >= 4 && b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return 'webm';
  return null;
}

/** A brand's stock.json, checked: { enabled, sources, mood, avoid, libraries }. Throws a plain Error with the reason. */
export function readDefaults(doc) {
  const bad = (why) => new Error(`must be { "enabled": true|false, "sources": ["pexels","pixabay"], "mood": "…", "avoid": "…", "libraries": [{ "dir": "…", "licence": "…" }] }: ${why}`);
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) throw bad('it is not an object');
  const sources = doc.sources ?? Object.keys(SOURCES);
  if (!Array.isArray(sources) || sources.some((s) => !SOURCES[s])) throw bad('"sources" names something other than pexels or pixabay');
  const libraries = doc.libraries ?? [];
  if (!Array.isArray(libraries) || libraries.some((l) => typeof l?.dir !== 'string' || !l.dir || typeof l?.licence !== 'string' || !l.licence.trim())) throw bad('every library needs a "dir" and a "licence" (what the purchase allows, in your words)');
  for (const k of ['mood', 'avoid']) if (doc[k] != null && typeof doc[k] !== 'string') throw bad(`"${k}" is not text`);
  return { enabled: doc.enabled === true, sources, mood: doc.mood ?? '', avoid: doc.avoid ?? '', libraries };
}
