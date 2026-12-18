// mm version save | log | restore (SPEC §8, §16.8): a piece's versions, kept in <piece>/.versions/.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, sep } from 'node:path';
import { main } from '../../scripts/version.mjs';
import { addComment, closeComments, listComments } from '../../scripts/lib/piece-comments.mjs';
import { CorruptVersion, InTheWay, UnsavedChanges, listVersions, objectFile, restoreVersion, saveVersion, unsavedChanges } from '../../scripts/lib/piece-versions.mjs';

function piece(files = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'mm-versions-'));
  put(dir, { 'story.json': '{"id":"demo","scenes":[]}\n', 'style.json': '{}\n', 'assets/beats.json': '[1,2]\n', ...files });
  return dir;
}
function put(dir, files) {
  for (const [rel, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, rel)), { recursive: true });
    writeFileSync(join(dir, rel), text);
  }
}
const read = (dir, rel) => readFileSync(join(dir, rel), 'utf8');
const save = (dir, title = 'first cut', notes = ['make it punchier']) => saveVersion(dir, { title, notes });
async function run(argv) {
  const out = [], err = [];
  const code = await main(argv, { out: (s) => out.push(s), err: (s) => err.push(s) });
  return { code, out: out.join('\n'), err: err.join('\n') };
}

test('the first save is v1 and records the title, the notes word for word and every file', () => {
  const dir = piece();
  const r = save(dir, 'first cut', ['make it punchier', 'and the music is too loud']);
  assert.equal(r.saved, true);
  assert.equal(r.version, 1);
  const [v] = listVersions(dir);
  assert.equal(v.title, 'first cut');
  assert.deepEqual(v.notes, ['make it punchier', 'and the music is too loud']);
  assert.deepEqual(Object.keys(v.files).sort(), ['assets/beats.json', 'story.json', 'style.json']);
  assert.deepEqual(v.changes.added, ['assets/beats.json', 'story.json', 'style.json']);
  assert.match(v.saved_at, /^\d{4}-\d\d-\d\dT/);
});

test('a save with nothing changed makes no version', () => {
  const dir = piece();
  save(dir);
  const r = save(dir, 'again', ['again']);
  assert.equal(r.saved, false);
  assert.equal(r.latest, 1);
  assert.equal(listVersions(dir).length, 1);
});

test('a save needs a title and a note', () => {
  const dir = piece();
  assert.throws(() => saveVersion(dir, { title: '', notes: ['x'] }), /title/);
  assert.throws(() => saveVersion(dir, { title: 'x', notes: [] }), /word for word/);
  assert.throws(() => saveVersion(dir, { title: 'x', notes: ['  '] }), /word for word/);
  assert.equal(listVersions(dir).length, 0);
  assert.equal(existsSync(join(dir, '.versions')), false, 'a refused save writes nothing');
});

test('exported films are kept; the rest of out/ and scratch files are not', () => {
  const dir = piece({ 'out/demo-16x9.mp4': 'FILM-A', 'out/check.json': '{}', 'out/stills/a.png': 'x', 'out/demo-16x9.partial.mp4': 'half', 'out/loop_check.mp4': 'seam', '.DS_Store': 'x', '._story.json': 'x', 'node_modules/a/index.js': 'x' });
  save(dir);
  assert.deepEqual(Object.keys(listVersions(dir)[0].files).sort(), ['assets/beats.json', 'out/demo-16x9.mp4', 'story.json', 'style.json']);
});

test('the same bytes are stored once', () => {
  const dir = piece({ 'assets/a.bin': 'same bytes', 'assets/b.bin': 'same bytes' });
  save(dir);
  const objects = readdirSync(join(dir, '.versions', 'objects'), { recursive: true }).filter((f) => f.includes(sep));
  assert.equal(objects.length, 4, 'story, style, beats and one copy of the shared bytes');
});

test('each version lists what changed since the one before, newest first', () => {
  const dir = piece({ 'assets/old.png': 'old' });
  save(dir);
  put(dir, { 'story.json': '{"id":"demo","scenes":[1]}\n', 'assets/new.png': 'new' });
  rmSync(join(dir, 'assets/old.png'));
  save(dir, 'second', ['swap the picture']);
  const [v2, v1] = listVersions(dir);
  assert.equal(v2.version, 2);
  assert.equal(v1.version, 1);
  assert.deepEqual(v2.changes, { added: ['assets/new.png'], modified: ['story.json'], removed: ['assets/old.png'] });
});

test('unsavedChanges names what differs from the newest version', () => {
  const dir = piece();
  assert.deepEqual(unsavedChanges(dir).added.length, 3, 'before any version, everything is unsaved');
  save(dir);
  assert.deepEqual(unsavedChanges(dir), { added: [], modified: [], removed: [] });
  put(dir, { 'style.json': '{"a":1}\n' });
  assert.deepEqual(unsavedChanges(dir).modified, ['style.json']);
});

test('restore brings a version back exactly, film included, and records it as a new version', () => {
  const dir = piece({ 'out/demo-16x9.mp4': 'FILM-1', 'assets/only-in-v1.png': 'one' });
  save(dir);
  put(dir, { 'story.json': '{"id":"demo","scenes":[2]}\n', 'out/demo-16x9.mp4': 'FILM-2', 'assets/only-in-v2.png': 'two' });
  rmSync(join(dir, 'assets/only-in-v1.png'));
  save(dir, 'second', ['change it']);
  const r = restoreVersion(dir, 1);
  assert.equal(r.restored, true);
  assert.equal(r.version, 3);
  assert.equal(read(dir, 'story.json'), '{"id":"demo","scenes":[]}\n');
  assert.equal(read(dir, 'out/demo-16x9.mp4'), 'FILM-1');
  assert.equal(read(dir, 'assets/only-in-v1.png'), 'one');
  assert.equal(existsSync(join(dir, 'assets/only-in-v2.png')), false, 'a file the old version lacks is gone');
  const [v3, v2] = listVersions(dir);
  assert.equal(v3.title, 'restore v1');
  assert.equal(v3.restored, 1);
  assert.deepEqual(v3.files, listVersions(dir)[2].files);
  assert.equal(v2.version, 2, 'v2 is still there');
  assert.equal(restoreVersion(dir, 2).version, 4, 'and comes back too');
  assert.equal(read(dir, 'out/demo-16x9.mp4'), 'FILM-2');
});

test('restore refuses unsaved work, names it and touches nothing', () => {
  const dir = piece();
  save(dir);
  put(dir, { 'story.json': '{"id":"demo","scenes":[2]}\n' });
  save(dir, 'second', ['change it']);
  put(dir, { 'story.json': 'UNSAVED', 'assets/new.png': 'x' });
  assert.throws(() => restoreVersion(dir, 1), (e) => e instanceof UnsavedChanges && e.changes.modified.includes('story.json') && e.changes.added.includes('assets/new.png'));
  assert.equal(read(dir, 'story.json'), 'UNSAVED');
  assert.equal(listVersions(dir).length, 2);
});

test('restore checks every stored file first: a damaged one changes nothing', () => {
  const dir = piece({ 'assets/a.png': 'AAA' });
  save(dir);
  put(dir, { 'story.json': '{"id":"demo","scenes":[2]}\n', 'assets/a.png': 'BBB' });
  save(dir, 'second', ['change it']);
  const sha = listVersions(dir)[1].files['assets/a.png'].sha256;
  writeFileSync(join(dir, '.versions', 'objects', sha.slice(0, 2), sha.slice(2)), 'ROT');
  assert.throws(() => restoreVersion(dir, 1), (e) => e instanceof CorruptVersion && /assets\/a\.png/.test(e.message));
  assert.equal(read(dir, 'story.json'), '{"id":"demo","scenes":[2]}\n', 'the story was not touched');
  assert.equal(read(dir, 'assets/a.png'), 'BBB');
});

test('restore refuses a version that does not exist, and the newest when nothing differs', () => {
  const dir = piece();
  save(dir);
  assert.throws(() => restoreVersion(dir, 7), /no v7/);
  const r = restoreVersion(dir, 1);
  assert.equal(r.restored, false);
  assert.equal(listVersions(dir).length, 1);
});

test('restore refuses while an export of the piece runs', () => {
  const dir = piece();
  save(dir);
  put(dir, { 'style.json': '{"a":1}\n' });
  save(dir, 'second', ['x']);
  put(dir, { 'out/export.lock': JSON.stringify({ pid: process.pid, by: 'test', at: new Date().toISOString(), nonce: 'n' }) });
  assert.throws(() => restoreVersion(dir, 1), /export/);
  assert.equal(read(dir, 'style.json'), '{"a":1}\n');
});

test('a manifest that names a path outside the piece is refused', () => {
  const dir = piece();
  save(dir);
  put(dir, { 'style.json': '{"a":1}\n' });
  save(dir, 'second', ['x']);
  const file = join(dir, '.versions', 'v1.json');
  const m = JSON.parse(readFileSync(file, 'utf8'));
  m.files['../escaped.txt'] = m.files['story.json'];
  writeFileSync(file, JSON.stringify(m));
  assert.throws(() => restoreVersion(dir, 1), /outside/);
  assert.equal(existsSync(join(dir, '..', 'escaped.txt')), false);
});

test('a symbolic link is not saved, and is named', () => {
  const dir = piece();
  symlinkSync(join(dir, 'story.json'), join(dir, 'assets', 'link.json'));
  const r = save(dir);
  assert.deepEqual(r.links, ['assets/link.json']);
  assert.equal('assets/link.json' in listVersions(dir)[0].files, false);
});

test('mm version save refuses without --note, says nothing was saved and shows the form', async () => {
  const dir = piece();
  const r = await run(['save', dir, '--message', 'first cut']);
  assert.equal(r.code, 2);
  assert.match(r.err, /nothing saved/);
  assert.match(r.err, /--note/);
  assert.equal(listVersions(dir).length, 0);
});

test('mm version save, log and restore, as a person runs them', async () => {
  const dir = piece();
  let r = await run(['save', dir, '--message', 'first cut', '--note', 'make it punchier']);
  assert.equal(r.code, 0);
  assert.match(r.out, /saved v1/);
  r = await run(['save', dir, '--message', 'again', '--note', 'again']);
  assert.equal(r.code, 0);
  assert.match(r.out, /nothing saved: nothing changed since v1/);
  put(dir, { 'story.json': '{"id":"demo","scenes":[2]}\n' });
  r = await run(['log', dir]);
  assert.match(r.out, /unsaved: M story\.json/);
  assert.match(r.out, /v1 .*first cut/);
  assert.match(r.out, /"make it punchier"/);
  r = await run(['restore', dir, 'v1']);
  assert.equal(r.code, 1);
  assert.match(r.err, /nothing restored: 1 unsaved change/);
  assert.match(r.err, /M story\.json/);
  assert.match(r.err, /mm version save/);
  await run(['save', dir, '--message', 'second', '--note', 'change it']);
  r = await run(['restore', dir, 'V1']);
  assert.equal(r.code, 0);
  assert.match(r.out, /restored v1 as v3/);
  r = await run(['log', dir, '--json']);
  const j = JSON.parse(r.out);
  assert.deepEqual(j.versions.map((v) => v.version), [3, 2, 1]);
  assert.deepEqual(j.unsaved, { added: [], modified: [], removed: [] });
});

test('mm version restore takes v<N> only', async () => {
  const dir = piece();
  await run(['save', dir, '--message', 'a', '--note', 'b']);
  for (const bad of ['1', 'latest', 'v0', 'v1.5']) assert.equal((await run(['restore', dir, bad])).code, 2, bad);
});

test('a comment keeps its instant, its words and its drawing; a bad one is refused', () => {
  const dir = piece();
  save(dir);
  const c = addComment(dir, { t: 12.4004, format: '16x9', text: '  the logo is too small ', strokes: [[[0.1, 0.2], [1.4, -0.3]], [[0.5, 0.5]]] });
  assert.deepEqual([c.id, c.t, c.format, c.text, c.on, c.closed_by], ['c1', 12.4, '16x9', 'the logo is too small', 1, null]);
  assert.deepEqual(c.strokes, [[[0.1, 0.2], [1, 0]], [[0.5, 0.5]]], 'points are clamped to the frame');
  assert.equal(addComment(dir, { t: 0, text: 'second' }).id, 'c2');
  assert.throws(() => addComment(dir, { t: 1, text: '  ' }), /words/);
  assert.throws(() => addComment(dir, { t: -1, text: 'x' }), /instant/);
  assert.throws(() => addComment(dir, { t: 1, text: 'x', format: '3x2' }), /format/);
  assert.throws(() => addComment(dir, { t: 1, text: 'x', strokes: [[[0.1]]] }), /point/);
  assert.equal(listComments(dir).length, 2);
});

test('a save closes the comments it answers; an unknown id refuses the save', async () => {
  const dir = piece();
  save(dir);
  addComment(dir, { t: 3, text: 'too slow here' });
  addComment(dir, { t: 9, text: 'wrong colour' });
  put(dir, { 'style.json': '{"a":1}\n' });
  let r = await run(['save', dir, '--message', 'faster', '--note', 'speed it up', '--closes', 'c9']);
  assert.equal(r.code, 2);
  assert.match(r.err, /no comment c9/);
  assert.equal(listVersions(dir).length, 1, 'nothing was saved');
  r = await run(['save', dir, '--message', 'faster', '--note', 'speed it up', '--closes', 'c1']);
  assert.match(r.out, /saved v2: M style\.json; closed c1/);
  const [c1, c2] = listComments(dir);
  assert.equal(c1.closed_by, 2);
  assert.equal(c2.closed_at, undefined);
  assert.deepEqual(closeComments(dir, ['c2']).map((c) => c.id), ['c2']);
  assert.equal(listComments(dir)[1].closed_by, null, 'closed by hand');
  assert.deepEqual(closeComments(dir, ['c2']), [], 'closing twice changes nothing');
});

test('mm version comments lists the open ones with their instant', async () => {
  const dir = piece();
  let r = await run(['comments', dir]);
  assert.match(r.out, /no comments yet/);
  addComment(dir, { t: 72.5, format: '9x16', text: 'cut this "bit"', strokes: [[[0.2, 0.2], [0.4, 0.4]]] });
  addComment(dir, { t: 1, text: 'done already' });
  closeComments(dir, ['c2']);
  r = await run(['comments', dir]);
  assert.match(r.out, /^1 open comment, written in the studio/);
  assert.match(r.out, /c1 {2}1:12\.50 {2}9x16 {2}open {2}"cut this \\"bit\\"" {2}\(drawing: 1 stroke\)/);
  assert.doesNotMatch(r.out, /done already/);
  assert.match(r.out, /--closes <id>/);
  r = await run(['comments', dir, '--all', '--json']);
  assert.deepEqual(JSON.parse(r.out).comments.map((c) => [c.id, c.frame]), [['c1', null], ['c2', null]]);
});

test('restore across a file that became a folder, and back', () => {
  const dir = piece({ 'a.txt': 'a', 'logo/a.png': 'png' });
  save(dir);
  rmSync(join(dir, 'logo'), { recursive: true }); rmSync(join(dir, 'a.txt'));
  put(dir, { logo: 'now a file' });
  save(dir, 'second', ['flatten it']);
  assert.equal(restoreVersion(dir, 1).version, 3);
  assert.equal(read(dir, 'logo/a.png'), 'png');
  assert.equal(read(dir, 'a.txt'), 'a');
  assert.equal(restoreVersion(dir, 2).version, 4);
  assert.equal(read(dir, 'logo'), 'now a file');
  assert.equal(existsSync(join(dir, 'a.txt')), false);
});

test('restore refuses, before any write, when something a version does not keep is in the way', () => {
  const dir = piece({ 'a.txt': 'a', 'logo/a.png': 'png' });
  save(dir);
  rmSync(join(dir, 'logo'), { recursive: true });
  put(dir, { 'a.txt': 'changed' });
  save(dir, 'second', ['drop the logo']);
  symlinkSync(join(dir, 'assets'), join(dir, 'logo'));
  assert.throws(() => restoreVersion(dir, 1), (e) => e instanceof InTheWay && /logo is in the way/.test(e.message));
  assert.equal(read(dir, 'a.txt'), 'changed', 'nothing was written');
  assert.equal(listVersions(dir).length, 2);
});

test('a comments file that was tampered with is refused, not acted on', () => {
  const dir = piece();
  save(dir);
  put(dir, { '.versions/comments.json': JSON.stringify({ comments: [{ id: '../../x', t: 1, format: null, text: 'x', strokes: [] }] }) });
  assert.throws(() => listComments(dir), /comments\.json cannot be read/);
  put(dir, { '.versions/comments.json': JSON.stringify({ comments: [{ id: 'c1', t: 1, format: null, text: 'x', strokes: [[['<svg>', 0]]] }] }) });
  assert.throws(() => listComments(dir), /cannot be read/);
});

test('a stored file reached through a link is not read', () => {
  const dir = piece();
  save(dir);
  const sha = listVersions(dir)[0].files['story.json'].sha256;
  assert.ok(objectFile(dir, sha));
  const obj = join(dir, '.versions', 'objects', sha.slice(0, 2), sha.slice(2));
  rmSync(obj); symlinkSync(join(dir, 'style.json'), obj);
  assert.equal(objectFile(dir, sha), null);
  assert.equal(objectFile(dir, '../../etc/passwd'), null);
});
