// The studio's versions routes (scripts/studio/server.mjs) on a temp copy of a piece: list, save,
// restore with its refusals, the diff of two versions, and a kept film served with Range.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { request } from 'node:http';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { startStudio } from '../../scripts/studio/server.mjs';
import { workCopy } from '../cli/cli-helpers.mjs';

let w, s, port;
before(async () => {
  w = workCopy('studio-versions');
  s = await startStudio({ piece: w.film });
  port = new URL(s.url).port;
});
after(async () => { await s?.close(); w.cleanup(); });

function call(method, path, { body, headers = {} } = {}) {
  const data = body !== undefined ? JSON.stringify(body) : null;
  const h = { host: `127.0.0.1:${port}`, ...(data != null ? { 'content-type': 'application/json' } : {}), ...headers };
  return new Promise((ok, fail) => {
    const req = request({ host: '127.0.0.1', port, method, path, headers: h }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const buf = Buffer.concat(chunks);
        let json = null; try { json = JSON.parse(buf.toString('utf8')); } catch { /* not JSON */ }
        ok({ status: res.statusCode, headers: res.headers, buf, json });
      });
    });
    req.on('error', fail);
    if (data != null) req.write(data);
    req.end();
  });
}
const story = () => readFileSync(join(w.film, 'story.json'), 'utf8');

test('before any version: an empty list, and everything unsaved', async () => {
  const r = await call('GET', '/api/versions');
  assert.equal(r.status, 200);
  assert.deepEqual(r.json.versions, []);
  assert.ok(r.json.unsaved.added.includes('story.json'));
});

test('a save needs a title and the request; a refused save makes no version', async () => {
  assert.equal((await call('POST', '/api/versions', { body: { title: 'x' } })).status, 400);
  const r = await call('POST', '/api/versions', { body: { title: 'first cut', notes: ['  '] } });
  assert.equal(r.status, 422);
  assert.equal(r.json.error, 'refused');
  assert.equal((await call('GET', '/api/versions')).json.versions.length, 0);
});

test('save, list with films, diff, film bytes, restore and its refusals', async () => {
  mkdirSync(join(w.film, 'out'), { recursive: true });
  writeFileSync(join(w.film, 'out', 'kit-smoke-16x9.mp4'), 'FILM-ONE-BYTES');
  let r = await call('POST', '/api/versions', { body: { title: 'first cut', notes: ['make it punchier'] } });
  assert.equal(r.status, 200);
  assert.deepEqual([r.json.saved, r.json.version], [true, 1]);
  r = await call('POST', '/api/versions', { body: { title: 'again', notes: ['again'] } });
  assert.deepEqual([r.json.saved, r.json.latest], [false, 1]);

  const first = story();
  writeFileSync(join(w.film, 'story.json'), first.replace('{', '{ '));
  writeFileSync(join(w.film, 'out', 'kit-smoke-16x9.mp4'), 'FILM-TWO');
  r = await call('POST', '/api/versions', { body: { title: 'second', notes: ['change it'] } });
  assert.equal(r.json.version, 2);

  r = await call('GET', '/api/versions');
  assert.deepEqual(r.json.versions.map((v) => v.version), [2, 1]);
  assert.equal(r.json.versions[0].files, undefined, 'the file table stays on the server');
  assert.deepEqual(r.json.versions[1].notes, ['make it punchier']);
  const film = r.json.versions[1].films[0];
  assert.deepEqual([film.file, film.format, film.bytes], ['out/kit-smoke-16x9.mp4', '16x9', 14]);
  assert.deepEqual(r.json.unsaved, { added: [], modified: [], removed: [] });

  r = await call('GET', film.url);
  assert.equal(r.status, 200);
  assert.equal(r.headers['content-type'], 'video/mp4');
  assert.equal(r.buf.toString(), 'FILM-ONE-BYTES');
  r = await call('GET', film.url, { headers: { range: 'bytes=5-7' } });
  assert.equal(r.status, 206);
  assert.equal(r.buf.toString(), 'ONE');
  assert.equal((await call('GET', '/api/versions/film?v=1&file=story.json')).status, 404, 'only a kept film is served');
  assert.equal((await call('GET', '/api/versions/film?v=9&file=out/kit-smoke-16x9.mp4')).status, 404);

  r = await call('GET', '/api/versions/diff?from=1&to=2');
  assert.deepEqual(r.json.changes.modified, ['out/kit-smoke-16x9.mp4', 'story.json']);
  assert.deepEqual(r.json.between, [{ version: 2, title: 'second', notes: ['change it'] }]);
  assert.equal((await call('GET', '/api/versions/diff?from=1&to=8')).status, 404);

  writeFileSync(join(w.film, 'story.json'), first.replace('{', '{  '));
  r = await call('POST', '/api/versions/restore', { body: { version: 1 } });
  assert.equal(r.status, 409);
  assert.equal(r.json.error, 'unsaved');
  assert.deepEqual(r.json.changes.modified, ['story.json']);
  writeFileSync(join(w.film, 'story.json'), first.replace('{', '{ '));

  assert.equal((await call('POST', '/api/versions/restore', { body: { version: 7 } })).status, 404);
  assert.equal((await call('POST', '/api/versions/restore', { body: { version: 'v1' } })).status, 400);
  r = await call('POST', '/api/versions/restore', { body: { version: 1 } });
  assert.equal(r.status, 200);
  assert.deepEqual([r.json.restored, r.json.version, r.json.from], [true, 3, 1]);
  assert.equal(story(), first);
  assert.equal(readFileSync(join(w.film, 'out', 'kit-smoke-16x9.mp4'), 'utf8'), 'FILM-ONE-BYTES');
  r = await call('GET', '/api/versions');
  assert.equal(r.json.versions[0].restored, 1);
});

test('comments: add, list, close by hand, and close by the version that answers', async () => {
  let r = await call('POST', '/api/comments', { body: { t: 2.5, format: '16x9', text: 'bigger headline', strokes: [[[0.1, 0.1], [0.4, 0.4]]] } });
  assert.equal(r.status, 200);
  assert.deepEqual([r.json.id, r.json.t, r.json.closed_by], ['c1', 2.5, null]);
  assert.equal((await call('POST', '/api/comments', { body: { t: 1, text: ' ' } })).status, 422);
  assert.equal((await call('POST', '/api/comments', { body: { t: 1, text: 'x', strokes: 'no' } })).status, 422);
  r = await call('POST', '/api/comments', { body: { t: 9, format: '16x9', text: 'wrong colour' } });
  assert.equal(r.json.id, 'c2');
  assert.equal((await call('POST', '/api/comments/close', { body: { id: 'c9' } })).status, 404);
  r = await call('POST', '/api/comments/close', { body: { id: 'c2' } });
  assert.deepEqual(r.json.closed, ['c2']);

  writeFileSync(join(w.film, 'style.json'), `${readFileSync(join(w.film, 'style.json'), 'utf8')}\n`);
  r = await call('POST', '/api/versions', { body: { title: 'bigger', notes: ['bigger headline'], closes: ['c7'] } });
  assert.equal(r.status, 422, 'an id that names no comment refuses the save');
  r = await call('POST', '/api/versions', { body: { title: 'bigger', notes: ['bigger headline'], closes: ['c1'] } });
  assert.deepEqual([r.json.saved, r.json.closed], [true, ['c1']]);
  r = await call('GET', '/api/comments');
  assert.deepEqual(r.json.comments.map((c) => [c.id, c.closed_by]), [['c1', r.json.comments[0].closed_by], ['c2', null]]);
  assert.ok(Number.isInteger(r.json.comments[0].closed_by));
});
