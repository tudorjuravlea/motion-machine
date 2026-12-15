#!/usr/bin/env node
// `mm stock find <words> [--kind video|photo] [--shape 9x16|4x5|1x1|16x9] [--source pexels,pixabay,library] [--count 10]
//   [--piece <dir>] [--defaults <stock.json>] [--json]`
//
//   words (+ the brand's mood words) ──► Pexels and Pixabay search, and the person's own library folders by file name
//     ──► rows with an "avoid" word dropped ──► best first: nearest the wanted shape, then nearest a colour of the
//         piece's palette (only where the service says a picture's average colour: Pexels photos) ──► a table:
//         the reference to fetch, size, length, author, the page.
//
// A search is not a download: it needs no --yes and writes nothing. --piece gives the shape (the story's first
// format) and the palette (the style's colours). --defaults is a brand's stock.json ({ enabled, sources, mood,
// avoid, libraries }), as `mm skill new` writes it: while "enabled" is false the command refuses. A service whose
// key is not set (PEXELS_API_KEY, PIXABAY_API_KEY: the environment, or the keys file `mm gen` reads) is skipped
// with a note; a key is never printed. Titles, tags and names came from outside, so the table sits in a marked
// block as material. Exit 0 (also for no result), 1 a service failed, 2 usage or nothing to search.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { UsageError, isArgsError, usageText } from './lib/cli.mjs';
import { fence } from './lib/fence.mjs';
import { findKey, scrub } from './lib/gen/keys.mjs';
import { resilientFetch } from './lib/http.mjs';
import { readPiece } from './lib/openverse.mjs';
import { KINDS, SHAPES, SOURCES, getJson, libraryRows, rank, readDefaults, rowsOf, searchUrl } from './lib/stock.mjs';

const OPTIONS = { kind: { type: 'string' }, shape: { type: 'string' }, source: { type: 'string' }, count: { type: 'string' }, piece: { type: 'string' }, defaults: { type: 'string' }, json: { type: 'boolean' } };

/** A brand's stock.json, or the open defaults when none is given; refuses while it is switched off. */
export function defaultsFrom(file, cwd) {
  if (!file) return readDefaults({ enabled: true });
  let doc;
  try { doc = JSON.parse(readFileSync(resolve(cwd, file), 'utf8')); } catch (e) { throw new UsageError(`--defaults: cannot read ${file}: ${e.message}`); }
  let d;
  try { d = readDefaults(doc); } catch (e) { throw new UsageError(`--defaults: ${file} ${e.message}`); }
  if (!d.enabled) throw new UsageError(`stock is switched off for this brand: set "enabled" to true in ${file} to use it`);
  return d;
}

export async function main(argv, io = {}) {
  const env = io.env ?? process.env, secrets = new Set(), cwd = io.cwd ?? process.cwd();
  const out = (s) => (io.out ?? console.log)(scrub(s, secrets));
  const err = (s) => (io.err ?? console.error)(scrub(s, secrets));
  const doFetch = resilientFetch(io.fetch ?? globalThis.fetch, { sleep: io.sleep });
  try {
    const { values: v, positionals } = parseArgs({ args: argv, allowPositionals: true, strict: true, options: OPTIONS });
    const words = positionals.join(' ').trim();
    if (!words) throw new UsageError('mm stock find needs the words to look for');
    const kind = v.kind ?? 'video';
    if (!KINDS.includes(kind)) throw new UsageError(`--kind is ${KINDS.join(' or ')}`);
    if (v.shape != null && !SHAPES[v.shape]) throw new UsageError(`--shape is one of ${Object.keys(SHAPES).join(', ')}`);
    const count = v.count == null ? 10 : Number(v.count);
    if (!Number.isInteger(count) || count < 1 || count > 40) throw new UsageError('--count is a whole number from 1 to 40');
    const defaults = defaultsFrom(v.defaults, cwd);
    const wanted = v.source ? v.source.split(',').map((s) => s.trim()).filter(Boolean) : [...defaults.sources, ...(defaults.libraries.length ? ['library'] : [])];
    const unknown = wanted.filter((s) => s !== 'library' && !SOURCES[s]);
    if (unknown.length) throw new UsageError(`--source takes pexels, pixabay and library, not ${unknown.join(', ')}`);
    if (wanted.includes('library') && !defaults.libraries.length) throw new UsageError('--source library needs a brand\'s stock.json with "libraries" (--defaults)');
    const { style, story } = v.piece ? readPiece(resolve(cwd, v.piece)) : { style: {}, story: {} };
    const shape = v.shape ?? (SHAPES[story.formats?.[0]] ? story.formats[0] : null);
    const palette = Object.values(style.color ?? {}).filter((c) => typeof c === 'string');
    const q = [words, defaults.mood].filter(Boolean).join(' ');

    const rows = [], notes = [];
    let failed = 0;
    for (const source of wanted) {
      if (source === 'library') { rows.push(...libraryRows(defaults.libraries, words, kind)); continue; }
      const key = findKey(source, { env, home: io.home });
      if (!key) { notes.push(`${SOURCES[source].name} was not searched: ${SOURCES[source].key} is not set (the environment, or a line ${SOURCES[source].key}=… in $HOME/.config/motion-machine/keys.env)`); continue; }
      secrets.add(key.value);
      try { rows.push(...rowsOf(source, kind, await getJson(source, searchUrl(source, { q, kind, shape, count, key: key.value }), { fetch: doFetch, key: key.value }))); } catch (e) { failed++; notes.push(e.message); }
    }
    if (!rows.length && notes.length === wanted.length && !failed) throw new UsageError(`nothing to search:\n${notes.map((n) => `  - ${n}`).join('\n')}`);
    const avoid = defaults.avoid.toLowerCase().split(/[\s,]+/).filter(Boolean);
    const kept = rank(rows.filter((r) => !avoid.some((a) => r.tags.toLowerCase().includes(a))), { shape, palette }).slice(0, count);

    if (v.json) out(JSON.stringify({ query: q, kind, shape, rows: kept, notes }, null, 2));
    else {
      out(`stock find: ${kept.length} ${kind}${kept.length === 1 ? '' : 's'} for ${JSON.stringify(q)}${shape ? `, nearest ${shape} first` : ''}${palette.length && kind === 'photo' ? ', then nearest the palette' : ''}`);
      if (kept.length) out(fence(kept.map((r) => [r.ref, r.width && r.height ? `${r.width}x${r.height}` : '-', r.seconds != null ? `${r.seconds} s` : '-', r.author ?? '-', r.tags.slice(0, 60) || '-', r.page ?? ''].join('  ')).join('\n'), 'stock search'));
      if (kept.some((r) => r.source !== 'library')) out('Results from Pexels (https://www.pexels.com) and Pixabay (https://pixabay.com).');
      if (kept.length) out('To take one: mm stock fetch <the first column> --piece <dir> --name <name> (it shows a plan first). Look at the page before choosing: the table cannot show the picture.');
    }
    for (const n of notes) err(`stock find: ${n}`);
    return failed && !kept.length ? 1 : 0;
  } catch (e) {
    if (isArgsError(e)) err(`${e.message}\n${usageText('stock find')}`);
    else if (e instanceof UsageError) err(`mm stock find: ${e.message}`);
    else err(`mm stock find: ${e.message}`);
    return isArgsError(e) || e instanceof UsageError ? 2 : e.exitCode ?? 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main(process.argv.slice(2)).then((c) => { process.exitCode = c; });
