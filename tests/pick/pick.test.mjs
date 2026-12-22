// The picker (`mm pick`): every choice is a real thing the engine does, the request says what was chosen, the page stands on its own,
// and the server that shows it takes one answer from its own page and nothing else.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { request } from 'node:http';
import { join } from 'node:path';
import { ROOT } from '../../scripts/lib/browser.mjs';
import { shipped } from '../../scripts/format.mjs';
import { lookOf, pickFormats, picksFile, readPicks } from '../../scripts/pick.mjs';
import { GROUPS, requestText } from '../../scripts/pick/choices.mjs';
import { pickerPage } from '../../scripts/pick/page.mjs';
import { servePicks } from '../../scripts/pick/serve.mjs';
import { CHOICE_SKETCHES, FORMAT_SKETCHES, pens } from '../../scripts/pick/sketches.mjs';

const formats = pickFormats();
const start = Object.fromEntries(GROUPS.map((g) => [g.id, g.options[0].id]));

test('every shipped format has a sketch, so none is missing from the picker', () => {
  assert.deepEqual(shipped().filter((n) => !FORMAT_SKETCHES[n]), []);
});

test('every choice names patterns that exist, and every group starts on its neutral choice', () => {
  for (const g of GROUPS) {
    assert.equal(g.options[0].id, 'own', g.id);
    assert.equal(new Set(g.options.map((o) => o.id)).size, g.options.length, g.id);
    for (const o of g.options) for (const id of o.use ?? []) assert.ok(existsSync(join(ROOT, 'patterns', id, 'PATTERN.md')), `${g.id}/${o.id}: ${id}`);
    if (CHOICE_SKETCHES[g.id]) for (const o of g.options.slice(1)) assert.ok(CHOICE_SKETCHES[g.id][o.id], `${g.id}/${o.id} has no sketch`);
  }
});

test('a sketch is drawn in the brand\'s colours; a dark style stays dark in a dark brand', () => {
  const day = { canvas: '#ffffff', ink: '#101010', accent: '#0055cc', accentInk: '#ffffff' }, night = { ...day, canvas: '#101010', ink: '#ffffff' };
  for (const [name, s] of Object.entries(FORMAT_SKETCHES)) for (const c of [day, night]) {
    const frames = s.frames(pens(c, s));
    assert.equal(frames.length, 3, name);
    assert.notDeepEqual(frames, s.frames(pens({ ...c, accent: '#cc2200' }, s)), `${name} never shows the accent`);
    for (const f of frames) assert.doesNotMatch(f, /undefined|NaN|\[object/, name);
  }
  const ground = (c) => FORMAT_SKETCHES['night-pitch'].frames(pens(c, FORMAT_SKETCHES['night-pitch']))[0].match(/fill="(#\w+)"/)[1];
  assert.equal(ground(day), '#101010');
  assert.equal(ground(night), '#101010');
});

test('the request says what was chosen, in words, and names what does not fit', () => {
  const t = requestText({ brand: 'paper', formats, groups: GROUPS }, { ...start, style: 'ladder', about: ' Walking every day ', action: '', effects: 'figures', sound: 'music', shape: '16x9' });
  assert.match(t, /in the paper brand/);
  assert.match(t, /About: Walking every day\n/);
  assert.match(t, /the ladder format/);
  assert.match(t, /Effects: numbers that grow/);
  assert.match(t, /needs a voice/);
  assert.match(t, /is made for vertical/);
  assert.doesNotMatch(t, /Pace:|should:/, 'what was left alone is not listed');
  assert.match(t, /three options to choose from\.$/);
});

test('an answer is checked: unknown styles and choices are refused, what is missing is the neutral choice', () => {
  const p = readPicks({ style: 'ladder', words: 'slam' }, formats);
  assert.equal(p.words, 'slam'); assert.equal(p.pace, 'own');
  assert.deepEqual(picksFile(p, { brand: 'paper', formats }).use, { words: ['entrances/slam', 'moves/shake'] });
  assert.throws(() => readPicks({ style: '../x' }, formats), /no such style/);
  assert.throws(() => readPicks({ words: 'nope' }, formats), /no such choice/);
  assert.throws(() => readPicks({ about: 'x'.repeat(2001) }, formats), /up to 2000/);
  assert.throws(() => readPicks([], formats), /not a set/);
});

test('the page needs no other file, and a brand name cannot add markup to it', () => {
  const { style, styleFile } = lookOf({ style: 'editorial' });
  const html = pickerPage({ style, styleFile, brand: '</script><img src=x onerror=alert(1)>', formats });
  assert.doesNotMatch(html, /https?:\/\/(?!127)/);
  assert.doesNotMatch(html, /<img src=x/);
  assert.equal(html.match(/<\/script>/g).length, 1);
  assert.match(html, /url\(data:font\/woff2;base64,/);
  for (const f of formats) assert.ok(html.includes(`value="${f.name}"`), f.name);
});

const ask = (port, { method = 'GET', path = '/', headers = {}, body = null } = {}) => new Promise((ok, fail) => {
  const r = request({ host: '127.0.0.1', port, method, path, headers: { host: `127.0.0.1:${port}`, ...headers } }, (res) => { const b = []; res.on('data', (c) => b.push(c)); res.on('end', () => ok({ status: res.statusCode, text: Buffer.concat(b).toString() })); });
  r.on('error', fail); r.end(body);
});

test('the server answers its own page only, and ends with one accepted answer', async () => {
  const s = await servePicks({ html: '<html lang="en"><body>hello</body></html>', accept: (b) => { if (!b.ok) throw new Error('not ok'); return b; } });
  try {
    const own = { origin: `http://127.0.0.1:${s.port}`, 'content-type': 'application/json' }, post = (headers, body) => ask(s.port, { method: 'POST', path: '/picks', headers, body });
    const page = await ask(s.port);
    assert.equal(page.status, 200); assert.match(page.text, /data-served="yes"/);
    assert.equal((await ask(s.port, { headers: { host: 'evil.example' } })).status, 403);
    assert.equal((await ask(s.port, { path: '/package.json' })).status, 404);
    assert.equal((await post({ ...own, origin: 'http://evil.example' }, '{"ok":1}')).status, 403);
    assert.equal((await post({ 'content-type': 'application/json' }, '{"ok":1}')).status, 403);
    assert.equal((await post({ ...own, 'content-type': 'text/plain' }, '{"ok":1}')).status, 415);
    assert.equal((await post(own, 'x')).status, 400);
    assert.equal((await post(own, '{}')).status, 400);
    assert.equal((await post(own, JSON.stringify({ ok: 1, big: 'x'.repeat(1024 * 1024) }))).status, 413);
    assert.equal((await post(own, '{"ok":1}')).status, 204);
    assert.deepEqual(await s.answer, { ok: 1 });
  } finally { await s.close(); }
});
