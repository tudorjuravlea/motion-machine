// One file out, one file in: `mm brand export` puts a brand folder in a zip with a list of its files, `mm brand import`
// makes a folder from one. The same brand goes out, in and out again unchanged; a zip is taken as a stranger's, and
// every refusal leaves nothing behind.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { LIMITS, readZip, writeZip } from '../../scripts/lib/zip.mjs';
import { soundStyles } from '../../scripts/lib/sound-profile.mjs';
import { mm, readJson, solidPng } from './cli-helpers.mjs';
import { forgeZip } from './zip-forge.mjs';

const tmp = realpathSync(mkdtempSync(join(tmpdir(), 'mm-zip-')));
after(() => rmSync(tmp, { recursive: true, force: true }));
const ok = (r) => { assert.equal(r.status, 0, r.out); return r; };
const sha = (b) => createHash('sha256').update(b).digest('hex');
const sums = (zip) => Object.fromEntries([...readZip(readFileSync(zip))].map(([n, b]) => [n, sha(b)]));
const write = (name, bytes) => { const f = join(tmp, name); writeFileSync(f, bytes); return f; };
let brand, zip, whole;

before(() => {
  brand = join(tmp, 'acme');
  ok(mm(['brand', 'init', brand]));
  ok(mm(['brand', 'logo', brand, write('mark.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><script>x()</script><rect width="10" height="10" fill="#B5451B"/></svg>')]));
  ok(mm(['brand', 'sound-style', brand, soundStyles()[0]]));
  const wav = Buffer.alloc(60); wav.write('RIFF', 0); wav.write('WAVEfmt ', 8);
  ok(mm(['brand', 'sound', brand, write('j.wav', wav), '--title', 'Jingle', '--use', 'opening']));
  ok(mm(['brand', 'set', brand, 'dark.canvas=#14120F', 'dark.ink=#F4EFE6']));
  mkdirSync(join(brand, 'imagery'));
  writeFileSync(join(brand, 'imagery', 'ref.png'), solidPng(4, 4, [1, 2, 3]));
  const b = readJson(join(brand, 'brand.json'));
  writeFileSync(join(brand, 'brand.json'), JSON.stringify({ ...b, imagery: { style: 'paper cut', references: ['imagery/ref.png'] } }, null, 2));
  for (const [f, text] of [['projects/secret/story.json', '{}'], ['sheets/review.html', 'x'], ['private-plan.txt', 'x'], ['fonts/.DS_Store', 'x']]) { mkdirSync(join(brand, f, '..'), { recursive: true }); writeFileSync(join(brand, f), text); }
  zip = join(tmp, 'acme.zip');
  whole = ok(mm(['brand', 'export', brand, '--out', zip]));
});

test('export: the brand\'s own files, the exchange files and a true list of them; the private ones stay and are named', () => {
  const files = readZip(readFileSync(zip));
  for (const f of ['brand.json', 'logo/logo.svg', 'sounds/style.json', 'sounds/style.source.json', 'sounds/jingle.wav', 'sounds/sounds.json', 'imagery/ref.png', 'design-lock.json', 'motion.json', 'assets/logo/logo.svg', 'manifest.json']) assert.ok(files.has(f), f);
  assert.ok([...files.keys()].some((f) => /^fonts\/.*\.woff2$/.test(f)));
  assert.ok(![...files.keys()].some((f) => /^(projects|sheets|sources|\.before)\/|^(notes|facts)\.md$|private-plan|DS_Store/.test(f)), [...files.keys()].join(' '));
  const m = JSON.parse(files.get('manifest.json'));
  assert.equal(m.format, 'motion-machine-brand');
  assert.equal(m.version, 1);
  assert.equal(m.engine, readJson(join(import.meta.dirname, '../../package.json')).version);
  assert.deepEqual(m.files.map((f) => f.path).sort(), [...files.keys()].filter((f) => f !== 'manifest.json').sort());
  for (const f of m.files) assert.deepEqual([f.size, f.sha256], [files.get(f.path).length, sha(files.get(f.path))], f.path);
  for (const left of ['projects/', 'sheets/', 'sources/', 'notes.md', 'facts.md', 'private-plan.txt']) assert.ok(whole.out.includes(left), `${left} is named as left out`);
  assert.match(whole.out, /private-use/, 'the sound with no licence is named');
});

test('--with-notes puts sources/, notes.md and facts.md in; the default name is the brand\'s, in the present folder', () => {
  const out = join(tmp, 'notes.zip');
  ok(mm(['brand', 'export', brand, '--out', out, '--with-notes']));
  const names = Object.keys(sums(out));
  for (const f of ['notes.md', 'facts.md', 'sources/onboard.json']) assert.ok(names.includes(f), f);
  const copy = join(tmp, 'named'); cpSync(brand, copy, { recursive: true });
  ok(mm(['brand', 'export', copy], { cwd: tmp }));
  assert.ok(existsSync(join(tmp, 'acme-brand.zip')));
});

test('export does not write over a file, and an unusable brand makes no zip', () => {
  const taken = write('taken.zip', 'mine');
  assert.equal(mm(['brand', 'export', brand, '--out', taken]).status, 2);
  assert.equal(readFileSync(taken, 'utf8'), 'mine');
  const broken = join(tmp, 'broken'); cpSync(brand, broken, { recursive: true });
  rmSync(join(broken, 'imagery'), { recursive: true });
  const r = mm(['brand', 'export', broken, '--out', join(tmp, 'broken.zip')]);
  assert.equal(r.status, 2);
  assert.match(r.out, /imagery\/ref\.png/);
  assert.ok(!existsSync(join(tmp, 'broken.zip')));
});

test('out, in, out again: the same files with the same checksums, and the brand still composes', () => {
  const there = join(tmp, 'there');
  ok(mm(['brand', 'import', zip, there]));
  const again = join(tmp, 'again.zip');
  ok(mm(['brand', 'export', there, '--out', again]));
  assert.deepEqual(sums(again), sums(zip));
  assert.deepEqual(readFileSync(again), readFileSync(zip));
  assert.deepEqual(readJson(join(there, 'brand.json')), readJson(join(brand, 'brand.json')));
  assert.ok(!existsSync(join(there, 'manifest.json')) && !existsSync(join(there, 'design-lock.json')) && !existsSync(join(there, 'assets')));
  assert.ok(existsSync(join(there, 'notes.md')) && existsSync(join(there, 'facts.md')) && existsSync(join(there, 'projects')));
  ok(mm(['style', 'compose', '--brand', join(there, 'brand.json'), '--motion', 'calm', '--out', join(tmp, 's.json')]));
  ok(mm(['brand', 'set', there, 'accent=#123456']));
});

test('the motion half chosen for the zip travels, and the next export keeps it', () => {
  const k = join(tmp, 'kinetic.zip'), there = join(tmp, 'kinetic');
  ok(mm(['brand', 'export', brand, '--out', k, '--motion', 'kinetic']));
  ok(mm(['brand', 'import', k, there]));
  ok(mm(['brand', 'export', there, '--out', join(tmp, 'kinetic2.zip')]));
  assert.deepEqual(sums(join(tmp, 'kinetic2.zip')), sums(k));
});

// ------------------------------------------------------------------------------------------- a stranger's zip

/** The good zip's files, changed by `edit(map)`, with the manifest made true again unless `lie`. */
function changed(edit, { lie = false } = {}) {
  const files = new Map(readZip(readFileSync(zip)));
  const m = JSON.parse(files.get('manifest.json'));
  edit(files, m);
  if (!lie) { m.files = [...files].filter(([n]) => n !== 'manifest.json').map(([path, b]) => ({ path, size: b.length, sha256: sha(b) })); files.set('manifest.json', Buffer.from(JSON.stringify(m))); }
  return [...files].map(([name, data]) => ({ name, data }));
}
let n = 0;
/** Imports the entries and asserts a refusal that says `say` and leaves nothing: no target, nothing beside it. */
function refused(entries, say) {
  const room = join(tmp, `room-${++n}`); mkdirSync(room);
  const file = join(tmp, `bad-${n}.zip`); writeFileSync(file, Buffer.isBuffer(entries) ? entries : forgeZip(entries));
  const r = mm(['brand', 'import', file, join(room, 'new')]);
  assert.equal(r.status, 2, r.out);
  assert.match(r.out, say);
  assert.deepEqual(readdirSync(room), [], 'nothing is left');
}

for (const [what, name, say] of [
  ['an absolute path', '/etc/evil', /\/etc\/evil/], ['a drive letter', 'C:/evil', /C:\/evil/], ['a climb', 'fonts/../../evil', /evil/], ['a backslash', 'fonts\\evil', /backslash/],
  ['a dot segment', './evil', /evil/], ['an empty segment', 'fonts//evil', /evil/], ['a control character', 'fonts/e\u0007vil', /control/],
]) test(`refused: ${what} in a name`, () => refused([...changed(() => {}), { name, data: 'x' }], say));

test('refused: a symbolic link', () => refused([...changed(() => {}), { name: 'logo/link', data: '/etc/passwd', mode: 0o120777 }], /symbolic link/));
test('refused: two names that differ only in capitals, also in a folder', () => {
  refused(changed((f) => f.set('logo/LOGO.svg', Buffer.from('x'))), /capitals/);
  refused(changed((f) => f.set('Logo/other.svg', Buffer.from('x'))), /capitals/);
  refused([...changed(() => {}), { name: 'brand.json', data: '{}' }], /twice/);
});
test('refused: a file that is also a folder', () => refused(changed((f) => f.set('logo', Buffer.from('x'))), /folder/));
test('refused: too many files, a file too large, too much in all, counted as they unpack', () => {
  const many = Array.from({ length: LIMITS.files + 1 }, (_, i) => ({ name: `f/${i}`, data: '' }));
  refused(many, /files/);
  refused([{ name: 'big', data: Buffer.alloc(LIMITS.file + 1) }], /big.*(MB|large)/);
  refused([{ name: 'big', data: Buffer.alloc(LIMITS.file + 1), size: 10 }], /big/);
  assert.throws(() => readZip(forgeZip([{ name: 'a', data: 'x'.repeat(60) }, { name: 'b', data: 'x'.repeat(60) }]), { ...LIMITS, total: 100 }), /in all/);
});
test('refused: not a zip, a cut zip, an encrypted entry, a method that is not deflate, a wrong checksum, two names for one entry', () => {
  refused(Buffer.from('hello, not a zip at all, really not one'), /not a zip/);
  refused(readFileSync(zip).subarray(0, 4000), /not a zip/);
  refused([{ name: 'a', data: 'x', flags: 0x801 }], /password/);
  refused([{ name: 'a', data: 'x', method: 12 }], /method/);
  refused([{ name: 'a', data: 'x', crc: 5 }], /damaged/);
  refused([{ name: 'a', localName: 'b', data: 'x' }], /damaged/);
});
test('refused: a changed file, a file that is not listed, a listed file that is missing, an unknown list', () => {
  refused(changed((f) => f.set('brand.json', Buffer.concat([f.get('brand.json'), Buffer.from(' ')])), { lie: true }), /brand\.json.*(size|SHA-256)/);
  refused(changed((f) => f.set('extra.txt', Buffer.from('x')), { lie: true }), /extra\.txt.*not in/);
  refused(changed((f) => f.delete('motion.json'), { lie: true }), /motion\.json.*missing/);
  refused(changed((f, m) => { m.version = 99; }), /newer/);
  refused(changed((f, m) => { m.format = 'other'; }), /manifest\.json/);
});
test('refused: a brand that breaks its contract, names a file outside its folder, or one that is not there', () => {
  const edit = (change) => changed((f) => { const b = JSON.parse(f.get('brand.json')); change(b); f.set('brand.json', Buffer.from(JSON.stringify(b))); });
  refused(edit((b) => { b.color.ink = 'red'; }), /invalid/);
  refused(edit((b) => { b.type.text.files[0].src = '../../../etc/hosts.woff2'; }), /outside|\.\./);
  refused(edit((b) => { b.imagery.references = ['/etc/hosts']; }), /\/etc\/hosts/);
  refused(edit((b) => { b.sound.profile = 'sounds/gone.json'; }), /sounds\/gone\.json/);
  refused(changed((f) => f.delete('brand.json')), /brand\.json/);
  refused(changed((f) => f.set('sounds/style.json', Buffer.from('{}'))), /sound/);
});

test('an SVG in the zip is cleaned on the way in, whatever its name says in capitals', () => {
  const evil = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1" onload="x()"><script>x()</script><rect width="1" height="1"/></svg>';
  const file = write('evil.zip', forgeZip(changed((f) => { f.set('logo/logo.svg', Buffer.from(evil)); f.set('ground/MARK.SVG', Buffer.from(evil)); })));
  const there = join(tmp, 'cleaned');
  ok(mm(['brand', 'import', file, there]));
  for (const f of ['logo/logo.svg', 'ground/MARK.SVG']) assert.doesNotMatch(readFileSync(join(there, f), 'utf8'), /script|onload/);
});

test('the notes of a stranger bring no command of theirs: the review questions are asked again', () => {
  const out = join(tmp, 'n.zip');
  ok(mm(['brand', 'export', brand, '--out', out, '--with-notes']));
  const files = new Map(readZip(readFileSync(out)));
  const state = JSON.parse(files.get('sources/onboard.json'));
  state.ask = [{ id: 'x', role: 'accent', question: 'q', options: [{ label: 'l', value: '#000000', command: 'rm -rf /' }] }];
  state.logo = { file: '../../../secret.svg', mono: null, fills: {} };
  files.set('sources/onboard.json', Buffer.from(JSON.stringify(state)));
  const m = JSON.parse(files.get('manifest.json'));
  m.files = [...files].filter(([k]) => k !== 'manifest.json').map(([path, b]) => ({ path, size: b.length, sha256: sha(b) }));
  files.set('manifest.json', Buffer.from(JSON.stringify(m)));
  const there = join(tmp, 'asked-again');
  ok(mm(['brand', 'import', write('n2.zip', writeZip(files)), there]));
  const text = readFileSync(join(there, 'sources/onboard.json'), 'utf8');
  assert.doesNotMatch(text, /rm -rf|secret/);
  assert.equal(JSON.parse(text).logo.file, 'logo/logo.svg');
});

test('import takes only a new or an empty folder', () => {
  const full = join(tmp, 'full'); mkdirSync(full); writeFileSync(join(full, 'mine.txt'), 'mine');
  const r = mm(['brand', 'import', zip, full]);
  assert.equal(r.status, 2);
  assert.deepEqual(readdirSync(full), ['mine.txt']);
  const empty = join(tmp, 'empty'); mkdirSync(empty);
  ok(mm(['brand', 'import', zip, empty]));
  assert.ok(existsSync(join(empty, 'brand.json')));
  assert.equal(mm(['brand', 'import', join(tmp, 'gone.zip'), join(tmp, 'x')]).status, 2);
});
