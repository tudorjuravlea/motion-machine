#!/usr/bin/env node
// `mm stock fetch <reference> --piece <dir> --name <name> [--defaults <stock.json>] [--yes]`
//
//   reference (the first column of `mm stock find`: pexels:video:123, pixabay:photo:9, library:<path>)
//     ──► the item read again from its service (never a search row) ──► the plan: the file, its size, the author, the
//         licence, where it lands ──► exit 3 until --yes ──► the file (https only, a public address, held, checked by
//         its first bytes, hashed) ──► <piece>/assets/stock/<name>.<ext> and <name>.licence.json (the page, the
//         licence and its address, the author, a courtesy credit line, the day, the sha1).
//
// A library reference is a file inside one of the folders the brand's stock.json lists; it is copied, and its
// record carries the licence written there. Nothing is written for a refused item, a failed download, or a file
// that is not the picture or clip it says it is. A name already taken is never overwritten. The Pexels and Pixabay
// licences are outside the engine's allowlist on purpose (they carry conditions): the check warns until the story
// names the licence in `licences.accepted`, and the command says so. The words in the plan came from outside, so
// they are printed fenced. Exit 0 done, 1 refused or failed, 2 usage, 3 a plan waits for --yes.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { UsageError, isArgsError, usageText } from './lib/cli.mjs';
import { fenceLine } from './lib/fence.mjs';
import { findKey, scrub } from './lib/gen/keys.mjs';
import { resilientFetch } from './lib/http.mjs';
import { writeLicence } from './lib/licence.mjs';
import { publicHost } from './lib/openverse.mjs';
import { MAX_BYTES, SOURCES, StockError, getJson, itemUrl, parseRef, recordOf, rowsOf, sniffMedia } from './lib/stock.mjs';
import { defaultsFrom } from './stock-find.mjs';

const OPTIONS = { piece: { type: 'string' }, name: { type: 'string' }, defaults: { type: 'string' }, yes: { type: 'boolean' } };
const NAME = /^[a-z0-9][a-z0-9-]*$/;
const refuse = (message) => new StockError(`refused: ${message}`);
const sameKind = (a, b) => a === b || (a === 'jpg' && b === 'jpeg') || (a === 'jpeg' && b === 'jpg') || (['mp4', 'mov', 'm4v'].includes(a) && ['mp4', 'mov', 'm4v'].includes(b));

async function download(url, fetch) {
  let res;
  try { res = await fetch(url, { method: 'GET', redirect: 'follow' }); } catch (e) { throw new StockError(`could not download the file (${e.cause?.code ?? e.message})`); }
  if (res.url && (!/^https:\/\//i.test(res.url) || !publicHost(new URL(res.url).hostname))) throw new StockError('the download was redirected away from a public https address');
  if (!res.ok) throw new StockError(`downloading the file failed (HTTP ${res.status})`);
  if (Number(res.headers.get('content-length')) > MAX_BYTES) throw new StockError(`the file is too large (at most ${Math.round(MAX_BYTES / 1048576)} MB)`);
  if (!res.body) throw new StockError('downloading the file gave no data');
  const chunks = [];
  let size = 0;
  for await (const c of res.body) { size += c.length; if (size > MAX_BYTES) throw new StockError(`the file is too large (more than ${Math.round(MAX_BYTES / 1048576)} MB)`); chunks.push(c); }
  return Buffer.concat(chunks);
}

export async function main(argv, io = {}) {
  const env = io.env ?? process.env, secrets = new Set(), cwd = io.cwd ?? process.cwd();
  const out = (s) => (io.out ?? console.log)(scrub(s, secrets));
  const err = (s) => (io.err ?? console.error)(scrub(s, secrets));
  const doFetch = resilientFetch(io.fetch ?? globalThis.fetch, { sleep: io.sleep });
  try {
    const { values: v, positionals } = parseArgs({ args: argv, allowPositionals: true, strict: true, options: OPTIONS });
    if (positionals.length !== 1) throw new UsageError('mm stock fetch takes one reference (the first column of mm stock find)');
    const ref = parseRef(positionals[0]);
    if (!ref) throw new UsageError(`${positionals[0]} is not a stock reference: pexels:video:<id>, pexels:photo:<id>, pixabay:video:<id>, pixabay:photo:<id> or library:<path>`);
    if (!v.piece) throw new UsageError('mm stock fetch needs --piece <dir>');
    if (!v.name || !NAME.test(v.name)) throw new UsageError('mm stock fetch needs --name <name>: lowercase letters, digits and hyphens');
    const defaults = defaultsFrom(v.defaults, cwd);
    const pieceDir = resolve(cwd, v.piece);
    if (!existsSync(join(pieceDir, 'story.json'))) throw new UsageError(`no piece at ${v.piece} (no story.json there)`);
    const stockDir = join(pieceDir, 'assets', 'stock');
    const taken = existsSync(stockDir) ? readdirSync(stockDir).find((f) => f.replace(/(\.licence)?\.[^.]+$/, '') === v.name) : null;
    if (taken) throw new UsageError(`assets/stock/${taken} is already there: choose another --name (a file is never overwritten)`);
    const retrieved = (io.now ? io.now() : new Date()).toISOString().slice(0, 10);

    let row, bytes = null;
    if (ref.source === 'library') {
      if (!existsSync(ref.id) || !statSync(ref.id).isFile()) throw new UsageError(`no such file: ${ref.id}`);
      const real = realpathSync(ref.id);
      const lib = defaults.libraries.find((l) => existsSync(l.dir) && !relative(realpathSync(l.dir), real).startsWith('..'));
      if (!lib) throw refuse('that file is not inside a folder the brand\'s stock.json lists under "libraries" (--defaults): a library file needs its licence on record');
      row = { source: 'library', id: real, licence: lib.licence, kind: null, author: null, page: null, file: { ext: extname(real).slice(1).toLowerCase(), bytes: statSync(real).size } };
    } else {
      if (!defaults.sources.includes(ref.source)) throw refuse(`${SOURCES[ref.source].name} is not among this brand's sources`);
      const key = findKey(ref.source, { env, home: io.home });
      if (!key) throw new UsageError(`${SOURCES[ref.source].key} is not set: put it in the environment or as a line ${SOURCES[ref.source].key}=… in $HOME/.config/motion-machine/keys.env`);
      secrets.add(key.value);
      row = rowsOf(ref.source, ref.kind, await getJson(ref.source, itemUrl(ref.source, ref.kind, ref.id, key.value), { fetch: doFetch, key: key.value })).find((r) => r.id === ref.id);
      if (!row) throw refuse(`${SOURCES[ref.source].name} has no ${ref.kind} ${ref.id} with a file that can be fetched. Nothing was downloaded or written`);
      const url = new URL(row.file.url);
      if (!publicHost(url.hostname)) throw refuse(`the file is at ${url.hostname}, which is not a public address`);
      if (!row.file.ext) throw refuse('the file has no type in its address');
    }
    const ext = row.file.ext === 'jpeg' ? 'jpg' : row.file.ext;
    const target = `assets/stock/${v.name}.${ext}`;
    const licence = row.source === 'library' ? row.licence : SOURCES[row.source].licence;
    if (!v.yes) {
      out([
        'stock fetch plan (nothing is downloaded or written until --yes):',
        `  item     ${positionals[0]}`,
        ...(row.source === 'library' ? [`  file     ${fenceLine(row.id, 'file name')}`, `  size     ${row.file.bytes} bytes`] : [
          `  author   ${fenceLine(row.author ?? '', 'author')}`,
          `  page     ${row.page ?? '-'}`,
          `  from     ${new URL(row.file.url).origin}${new URL(row.file.url).pathname}`,
          `  size     ${row.file.width && row.file.height ? `${row.file.width}x${row.file.height}` : 'unknown'}${row.seconds != null ? `, ${row.seconds} s` : ''}`]),
        `  licence  ${fenceLine(licence, 'licence')}${row.source === 'library' ? '' : ` (${SOURCES[row.source].licenceUrl})`}`,
        `  lands    ${target} and the record assets/stock/${v.name}.licence.json`,
        'Show this plan to the person, and the page, so they see the picture; with their yes, run the same command again with --yes.',
      ].join('\n'));
      return 3;
    }

    bytes = row.source === 'library' ? readFileSync(row.id) : await download(row.file.url, doFetch);
    const kind = sniffMedia(bytes.subarray(0, 16));
    if (!kind || !sameKind(kind, ext)) throw refuse(`the file is not a ${ext} (its first bytes are ${kind ? `a ${kind} file's` : 'not those of a picture or clip'}); nothing was kept`);
    const sha1 = createHash('sha1').update(bytes).digest('hex');
    mkdirSync(stockDir, { recursive: true });
    const file = join(stockDir, `${v.name}.${ext}`);
    try {
      writeFileSync(`${file}.partial`, bytes);
      renameSync(`${file}.partial`, file);
      writeLicence(pieceDir, `assets/stock/${v.name}.licence.json`, recordOf(row, { sha1, retrieved }));
    } catch (e) {
      for (const f of [`${file}.partial`, file, join(stockDir, `${v.name}.licence.json`)]) rmSync(f, { force: true });
      throw new StockError(`could not write the file (${e.code ?? e.message})`);
    }
    out(`wrote ${target} (${bytes.length} bytes) and assets/stock/${v.name}.licence.json`);
    out(`licence: ${JSON.stringify(licence)} is outside the engine's allowlist, so mm check warns (W-ASSET-LICENSE) until the story names it: read its terms${row.source === 'library' ? '' : ` at ${SOURCES[row.source].licenceUrl}`}, then add it to "licences": { "accepted": [${JSON.stringify(licence)}] } in story.json.`);
    if (row.source !== 'library') out('No credit is required; the record keeps a courtesy line ("courtesy") if you want to thank the author. A person shown must not be put in a bad light or made to endorse anything.');
    return 0;
  } catch (e) {
    if (isArgsError(e)) err(`${e.message}\n${usageText('stock fetch')}`);
    else err(`mm stock fetch: ${e.message}`);
    return isArgsError(e) || e instanceof UsageError ? 2 : e.exitCode ?? 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main(process.argv.slice(2)).then((c) => { process.exitCode = c; });
