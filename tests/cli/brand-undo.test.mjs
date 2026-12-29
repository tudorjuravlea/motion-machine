// The version before: every command that changes a brand folder keeps what it is about to overwrite, `mm brand undo`
// puts it back, and a command that fails, even half-way through its writes, changes nothing.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mm, ROOT, readJson } from './cli-helpers.mjs';

const tmp = realpathSync(mkdtempSync(join(tmpdir(), 'mm-undo-')));
after(() => rmSync(tmp, { recursive: true, force: true }));
const FONT = join(ROOT, 'styles', 'fonts', 'manrope', 'manrope-latin-400-normal.woff2');
const LOGO = join(tmp, 'mark.svg');
writeFileSync(LOGO, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#D2491F"/></svg>');
const TOKENS = join(tmp, 'tokens.json');
writeFileSync(TOKENS, JSON.stringify({ colors: { canvas: '#F6F1E7', ink: '#1B2A2F', surface: '#FFFFFF', line: '#D8D0C0', accent: '#D2491F', 'accent ink': '#FFF7F0' } }));

const make = (name) => { const dir = join(tmp, name); const r = mm(['brand', 'init', dir]); assert.equal(r.status, 0, r.out); return dir; };
/** Every file of the folder but the kept version and the notes (which only ever grow), as path -> bytes in base64. */
const files = (dir) => Object.fromEntries(readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile())
  .map((e) => join(e.parentPath, e.name).slice(dir.length + 1)).filter((f) => !f.startsWith('.before') && f !== 'notes.md').sort()
  .map((f) => [f, readFileSync(join(dir, f)).toString('base64')]));
const everything = (dir) => Object.fromEntries(readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name)).sort().map((f) => [f, readFileSync(f).toString('base64')]));

const CHANGES = {
  set: (dir) => ['brand', 'set', dir, 'accent=#123456'],
  font: (dir) => ['brand', 'font', dir, FONT, '--family', 'Acme Sans', '--role', 'text'],
  logo: (dir) => ['brand', 'logo', dir, LOGO],
  onboard: (dir) => ['brand', 'onboard', dir, '--from', TOKENS],
};

for (const [name, args] of Object.entries(CHANGES)) {
  test(`undo after brand ${name}: the folder is as it was, and undo again brings the change back`, () => {
    const dir = make(`undo-${name}`);
    const before = files(dir);
    const r = mm(args(dir));
    assert.equal(r.status, 0, r.out);
    const changed = files(dir);
    assert.notDeepEqual(changed, before, 'the command changed something');
    const u = mm(['brand', 'undo', dir]);
    assert.equal(u.status, 0, u.out);
    assert.match(u.stdout, new RegExp(`brand ${name}`), 'it says what it undid');
    assert.deepEqual(files(dir), before);
    assert.equal(mm(['brand', 'undo', dir]).status, 0);
    assert.deepEqual(files(dir), changed);
  });
}

test('one step is kept: undo after two changes goes back one', () => {
  const dir = make('one-step');
  assert.equal(mm(['brand', 'set', dir, 'accent=#111111']).status, 0);
  const middle = files(dir);
  assert.equal(mm(['brand', 'set', dir, 'accent=#222222']).status, 0);
  assert.equal(mm(['brand', 'undo', dir]).status, 0);
  assert.deepEqual(files(dir), middle);
});

test('the notes are never taken back: undo adds a line, and what a person wrote after the change stays', () => {
  const dir = make('notes');
  assert.equal(mm(['brand', 'set', dir, 'accent=#123456']).status, 0);
  const notes = join(dir, 'notes.md');
  writeFileSync(notes, `${readFileSync(notes, 'utf8')}\nA thought of my own.\n`);
  assert.equal(mm(['brand', 'undo', dir]).status, 0);
  const text = readFileSync(notes, 'utf8');
  assert.match(text, /A thought of my own\./);
  assert.match(text, /## Undone/);
});

test('undo with nothing kept, or outside a brand folder, exits 2 and writes nothing', () => {
  const dir = make('nothing-kept');
  const before = everything(dir);
  const r = mm(['brand', 'undo', dir]);
  assert.equal(r.status, 2, r.out);
  assert.match(r.stderr, /no version before/);
  assert.deepEqual(everything(dir), before);
  assert.equal(mm(['brand', 'undo', tmp]).status, 2);
});

test('a refused command changes nothing, the kept version included', () => {
  const dir = make('refused');
  assert.equal(mm(['brand', 'set', dir, 'accent=#123456']).status, 0);
  const before = everything(dir);
  assert.equal(mm(['brand', 'set', dir, 'accent=red']).status, 2);
  assert.equal(mm(['brand', 'logo', dir, TOKENS]).status, 2);
  assert.deepEqual(everything(dir), before);
});

test('a command that fails half-way through its writes puts everything back', () => {
  const dir = make('half-way');
  assert.equal(mm(['brand', 'set', dir, 'accent=#123456']).status, 0);
  mkdirSync(join(dir, 'logo', 'logo-mono.svg'));   // the second file of `brand logo` cannot be written over a folder
  const before = everything(dir);
  const r = mm(['brand', 'logo', dir, LOGO]);
  assert.notEqual(r.status, 0, 'the command cannot finish');
  assert.deepEqual(everything(dir), before, 'neither logo.svg nor onboard.json nor the kept version moved');
});

test('a kept version that names a file outside the folder is refused', () => {
  const dir = make('planted');
  assert.equal(mm(['brand', 'set', dir, 'accent=#123456']).status, 0);
  const record = join(dir, '.before', 'before.json');
  const json = readJson(record);
  json.files.push({ path: '../escaped.txt', kept: false });
  writeFileSync(record, JSON.stringify(json));
  writeFileSync(join(tmp, 'escaped.txt'), 'mine');
  const before = everything(dir);
  assert.equal(mm(['brand', 'undo', dir]).status, 2);
  assert.deepEqual(everything(dir), before);
  assert.ok(existsSync(join(tmp, 'escaped.txt')));
});
