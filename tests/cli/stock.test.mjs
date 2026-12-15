// `mm stock find` and `mm stock fetch`, run in process with an injected fetch that answers as Pexels and Pixabay do:
// no live call is made and no real key is used. Find skips a service with no key, sends each key only to its own
// service, never prints one, drops a row with an avoided word and ranks by shape. Fetch plans first (exit 3), then
// writes the file and its licence record; it refuses a file that is not what it says, a taken name, a switched-off
// brand and a library file outside the brand's folders.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { main as find } from '../../scripts/stock-find.mjs';
import { main as fetchStock } from '../../scripts/stock-fetch.mjs';
import { auditAssets } from '../../scripts/lib/licence.mjs';
import { mm, readJson, workCopy } from './cli-helpers.mjs';

let w;
before(() => { w = workCopy('stock'); });
after(() => w.cleanup());

const PKEY = 'pexels-secret-key-0001', XKEY = 'pixabay-secret-key-0002';
const MP4 = Buffer.concat([Buffer.from('\0\0\0\x18ftypmp42', 'latin1'), Buffer.alloc(64, 7)]);
const pexelsVideo = (id, w_, h, name = 'Ana') => ({ id, width: w_, height: h, duration: 9, url: `https://www.pexels.com/video/${id}/`, user: { name, url: 'https://www.pexels.com/@ana' }, video_files: [{ file_type: 'video/mp4', width: w_, height: h, link: `https://videos.pexels.com/${id}.mp4` }] });
const pixabayVideo = (id, tags) => ({ id, pageURL: `https://pixabay.com/videos/id-${id}/`, tags, duration: 14, user: 'Cy', user_id: 7, videos: { large: { url: `https://cdn.pixabay.com/v/${id}.mp4`, width: 1920, height: 1080 } } });

/** Runs a command in process; `file` is what a download answers. */
async function run(cmd, argv, { env = { PEXELS_API_KEY: PKEY, PIXABAY_API_KEY: XKEY }, file = { body: MP4 } } = {}) {
  const out = [], err = [], calls = [];
  const io = {
    env: { PATH: process.env.PATH, ...env }, home: w.dir, cwd: w.dir, now: () => new Date(0), out: (s) => out.push(s), err: (s) => err.push(s),
    fetch: async (url, init) => {
      const u = new URL(String(url));
      calls.push({ url: String(url), host: u.hostname, auth: init?.headers?.Authorization ?? null });
      const json = (v) => new Response(JSON.stringify(v), { status: 200, headers: { 'content-type': 'application/json' } });
      if (u.hostname === 'api.pexels.com') {
        if (init?.headers?.Authorization !== PKEY) return new Response('{}', { status: 401 });
        return u.pathname.endsWith('/search') ? json({ videos: [pexelsVideo(11, 1920, 1080), pexelsVideo(12, 1080, 1920, 'Bo <script>')] }) : u.pathname.endsWith('/12') ? json(pexelsVideo(12, 1080, 1920)) : new Response('{}', { status: 404 });
      }
      if (u.hostname === 'pixabay.com') {
        if (u.searchParams.get('key') !== XKEY) return new Response('{}', { status: 400 });
        return json({ hits: u.searchParams.get('id') ? [pixabayVideo(31, 'city')] : [pixabayVideo(31, 'city, night'), pixabayVideo(32, 'crowd, protest')] });
      }
      return new Response(file.body, { status: file.status ?? 200, headers: { 'content-type': 'video/mp4' } });
    },
  };
  const code = await cmd(argv, io);
  return { code, out: out.join('\n'), err: err.join('\n'), calls };
}
const stockDir = () => join(w.film, 'assets', 'stock');

test('find: both services searched, each key only to its own, none printed; the wanted shape first; nothing written', async () => {
  const r = await run(find, ['tea', 'cup', '--shape', '9x16']);
  assert.equal(r.code, 0, r.err);
  assert.deepEqual(r.calls.map((c) => [c.host, c.auth]), [['api.pexels.com', PKEY], ['pixabay.com', null]]);
  assert.match(r.out, /stock find: 4 videos for "tea cup", nearest 9x16 first/);
  assert.ok(r.out.indexOf('pexels:video:12') < r.out.indexOf('pexels:video:11'), 'the vertical clip comes first');
  assert.match(r.out, /<<<MATERIAL source="stock search"/);
  assert.ok(!(r.out + r.err).includes(PKEY) && !(r.out + r.err).includes(XKEY));
  assert.ok(!existsSync(stockDir()));
});

test('find: a service with no key is skipped with a note; with no key at all there is nothing to search', async () => {
  const one = await run(find, ['tea'], { env: { PIXABAY_API_KEY: XKEY } });
  assert.equal(one.code, 0);
  assert.deepEqual(one.calls.map((c) => c.host), ['pixabay.com']);
  assert.match(one.err, /Pexels was not searched: PEXELS_API_KEY is not set/);
  const none = await run(find, ['tea'], { env: {} });
  assert.equal(none.code, 2);
  assert.match(none.err, /nothing to search/);
  assert.equal(none.calls.length, 0);
  assert.equal((await run(find, [])).code, 2);
  assert.equal((await run(find, ['tea', '--kind', 'audio'])).code, 2);
  assert.match(mm(['stock', 'find', 'tea', '--bogus']).out, /unknown option --bogus/);
});

test('find with a brand\'s stock.json: off until enabled; then its mood joins the words, an avoided word drops a row, its library is searched by name', async () => {
  const lib = join(w.dir, 'library', 'Rain Clips');
  mkdirSync(lib, { recursive: true });
  writeFileSync(join(lib, 'Soft Rain 01.mp4'), MP4);
  writeFileSync(join(lib, 'notes.txt'), 'x');
  const file = join(w.dir, 'stock.json');
  const doc = { enabled: false, sources: ['pixabay'], mood: 'calm', avoid: 'protest', libraries: [{ dir: join(w.dir, 'library'), licence: 'purchased, one brand' }] };
  writeFileSync(file, JSON.stringify(doc));
  const off = await run(find, ['rain', '--defaults', file]);
  assert.equal(off.code, 2);
  assert.match(off.err, /stock is switched off for this brand/);
  assert.equal(off.calls.length, 0);
  writeFileSync(file, JSON.stringify({ ...doc, enabled: true }));
  const on = await run(find, ['rain', '--defaults', file, '--json']);
  assert.equal(on.code, 0, on.err);
  const got = JSON.parse(on.out);
  assert.equal(got.query, 'rain calm');
  assert.equal(new URL(on.calls[0].url).searchParams.get('q'), 'rain calm');
  assert.deepEqual(got.rows.map((x) => x.ref).sort(), [`library:${join(lib, 'Soft Rain 01.mp4')}`, 'pixabay:video:31'].sort());
});

test('fetch: a plan and exit 3 until --yes; then the clip and its licence record, which the check accepts once the story names the licence', async () => {
  const plan = await run(fetchStock, ['pexels:video:12', '--piece', w.film, '--name', 'tea-pour']);
  assert.equal(plan.code, 3, plan.err);
  assert.match(plan.out, /nothing is downloaded or written until --yes/);
  assert.match(plan.out, /lands    assets\/stock\/tea-pour\.mp4/);
  assert.match(plan.out, /Pexels License/);
  assert.deepEqual(plan.calls.map((c) => c.host), ['api.pexels.com']);
  assert.ok(!existsSync(stockDir()));
  const r = await run(fetchStock, ['pexels:video:12', '--piece', w.film, '--name', 'tea-pour', '--yes']);
  assert.equal(r.code, 0, r.err);
  assert.deepEqual(r.calls.map((c) => [c.host, c.auth]), [['api.pexels.com', PKEY], ['videos.pexels.com', null]]);
  assert.deepEqual(readdirSync(stockDir()).sort(), ['tea-pour.licence.json', 'tea-pour.mp4']);
  assert.ok(readFileSync(join(stockDir(), 'tea-pour.mp4')).equals(MP4));
  const rec = readJson(join(stockDir(), 'tea-pour.licence.json'));
  assert.deepEqual([rec.source, rec.licence, rec.author, rec.stock, rec.stockId, rec.retrieved, rec.courtesy], ['https://www.pexels.com/video/12/', 'Pexels License', 'Ana', 'pexels', '12', new Date(0).toISOString().slice(0, 10), 'Video by Ana on Pexels']);
  assert.match(rec.sha1, /^[0-9a-f]{40}$/);
  assert.match(r.out, /add it to "licences": \{ "accepted": \["Pexels License"\] \}/);
  const story = { ...readJson(join(w.film, 'story.json')), bg: 'assets/stock/tea-pour.mp4' };
  assert.deepEqual(auditAssets({ dir: w.film, story }).map((a) => a.problem), ['licence']);
  assert.deepEqual(auditAssets({ dir: w.film, story: { ...story, licences: { accepted: ['Pexels License'] } } }), []);
  const again = await run(fetchStock, ['pexels:video:12', '--piece', w.film, '--name', 'tea-pour', '--yes']);
  assert.equal(again.code, 2);
  assert.match(again.err, /already there/);
});

test('fetch refuses, and keeps nothing: a download that is not the clip it says, a missing item, no key, a bad reference', async () => {
  const html = await run(fetchStock, ['pixabay:video:31', '--piece', w.film, '--name', 'city', '--yes'], { file: { body: Buffer.from('<!doctype html><p>sign in</p>') } });
  assert.equal(html.code, 1);
  assert.match(html.err, /refused: the file is not a mp4/);
  assert.ok(!(html.out + html.err).includes(XKEY));
  assert.ok(!readdirSync(stockDir()).some((f) => f.startsWith('city')));
  const gone = await run(fetchStock, ['pexels:video:99', '--piece', w.film, '--name', 'gone', '--yes']);
  assert.equal(gone.code, 1);
  const nokey = await run(fetchStock, ['pexels:video:12', '--piece', w.film, '--name', 'x'], { env: {} });
  assert.equal(nokey.code, 2);
  assert.match(nokey.err, /PEXELS_API_KEY is not set/);
  assert.equal((await run(fetchStock, ['youtube:video:1', '--piece', w.film, '--name', 'x'])).code, 2);
  assert.equal((await run(fetchStock, ['pexels:video:12', '--piece', w.film, '--name', 'Bad Name'])).code, 2);
});

test('fetch from the brand\'s own library: copied with the licence written in stock.json; a file outside those folders is refused', async () => {
  const lib = join(w.dir, 'library2');
  mkdirSync(lib, { recursive: true });
  writeFileSync(join(lib, 'rain.mp4'), MP4);
  writeFileSync(join(w.dir, 'outside.mp4'), MP4);
  const file = join(w.dir, 'stock2.json');
  writeFileSync(file, JSON.stringify({ enabled: true, libraries: [{ dir: lib, licence: 'purchased, one brand' }] }));
  const r = await run(fetchStock, [`library:${join(lib, 'rain.mp4')}`, '--piece', w.film, '--name', 'rain', '--defaults', file, '--yes']);
  assert.equal(r.code, 0, r.err);
  assert.equal(r.calls.length, 0, 'a library file needs no network');
  const rec = readJson(join(stockDir(), 'rain.licence.json'));
  assert.deepEqual([rec.source, rec.licence, rec.file], ['library', 'purchased, one brand', 'rain.mp4']);
  const out = await run(fetchStock, [`library:${join(w.dir, 'outside.mp4')}`, '--piece', w.film, '--name', 'outside', '--defaults', file, '--yes']);
  assert.equal(out.code, 1);
  assert.match(out.err, /not inside a folder the brand's stock\.json lists/);
  assert.ok(!existsSync(join(stockDir(), 'outside.mp4')));
});
