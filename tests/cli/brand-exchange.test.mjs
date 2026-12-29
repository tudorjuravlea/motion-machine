// A brand opens in both apps: `mm brand import` and `mm brand onboard --from` read a design-lock.json, or a folder or
// a zip with one at its top. What it names is taken as written; what it does not give comes from the shipped half,
// marked as a guess, and the command says so. No browser here: the slides are measured in brand-slides.test.mjs.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { readZip, writeZip } from '../../scripts/lib/zip.mjs';
import { mm, readJson, solidPng } from './cli-helpers.mjs';
import { forgeZip } from './zip-forge.mjs';

const tmp = realpathSync(mkdtempSync(join(tmpdir(), 'mm-exchange-')));
after(() => rmSync(tmp, { recursive: true, force: true }));
const ok = (r) => { assert.equal(r.status, 0, r.out); return r; };
const paper = readJson(join(import.meta.dirname, '../../styles/brands/paper.json'));
const LIGHT = { background: '#F4EFE6', surface: '#FFFDF8', ink: '#1E1B16', mute: '#6F675B', line: '#D9D1C2', accent: '#B5451B', 'accent-ink': '#FFF8F1' };
const svg = (fill, extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 10">${extra}<rect width="40" height="10" fill="${fill}"/></svg>`;
let out, exported;

/** Files (path -> text or bytes) as a folder, or as a zip when the name ends so. */
function place(name, files) {
  const at = join(tmp, name);
  if (name.endsWith('.zip')) { writeFileSync(at, writeZip(new Map(Object.entries(files).map(([k, v]) => [k, Buffer.from(v)])))); return at; }
  for (const [rel, v] of Object.entries(files)) { mkdirSync(join(at, dirname(rel)), { recursive: true }); writeFileSync(join(at, rel), v); }
  return at;
}
const lock = (change = () => {}) => {
  const l = { meta: { name: 'Paper Two' }, tokens: { colors: { light: { ...LIGHT }, dark: {} }, typography: { display: { family: 'Fraunces', weight: 700 }, body: { family: 'Manrope', weight: 400 } }, radii: { sheet: 12 } }, fonts: [] };
  change(l);
  return JSON.stringify(l);
};
const importOf = (from, name) => { const dir = join(tmp, name); const r = ok(mm(['brand', 'import', from, dir])); return { dir, out: r.out, brand: readJson(join(dir, 'brand.json')), notes: readFileSync(join(dir, 'notes.md'), 'utf8') }; };

before(() => {
  const dir = join(tmp, 'paper');
  ok(mm(['brand', 'init', dir]));
  writeFileSync(join(tmp, 'mark.svg'), svg('#B5451B'));
  ok(mm(['brand', 'logo', dir, join(tmp, 'mark.svg')]));
  ok(mm(['brand', 'set', dir, 'alert=#A01010', 'dark.canvas=#14120F', 'dark.ink=#F4EFE6', 'dark.accent=#E8703F']));
  out = join(tmp, 'paper.zip');
  ok(mm(['brand', 'export', dir, '--out', out, '--motion', 'kinetic']));
  exported = { brand: readJson(join(dir, 'brand.json')), files: readZip(readFileSync(out)) };
});

test('the token file has the exchange form\'s names, and no word about who may see it', () => {
  const l = JSON.parse(exported.files.get('design-lock.json'));
  assert.deepEqual(Object.keys(l), ['meta', 'tokens', 'fonts']);
  assert.equal(l.tokens.colors.light.background, exported.brand.color.canvas);
  assert.equal(l.tokens.colors.light.warning, '#A01010');
  assert.equal(l.tokens.colors.dark.background, '#14120F');
  assert.deepEqual(l.tokens.typography, { display: { family: 'Fraunces', weight: 700 }, body: { family: 'Manrope', weight: 400 } });
  assert.deepEqual(l.tokens.radii, { sheet: 12 });
  for (const f of l.fonts.flatMap((x) => x.files)) { assert.ok(exported.files.has(f.path), f.path); assert.match(f.weight, /^\d{3}( \d{3})?$/); }
  assert.doesNotMatch(JSON.stringify(l), /private|confidential|licen[cs]e|visibility|status/i);
});

test('out and back through the exchange files alone: the same colours, fonts and logo', () => {
  const files = new Map([...exported.files].filter(([f]) => /^(design-lock\.json|motion\.json|assets\/.*|fonts\/.*)$/.test(f)));
  const zip = join(tmp, 'exchange.zip'); writeFileSync(zip, writeZip(files));
  const { dir, brand, out: said } = importOf(zip, 'back');
  assert.equal(brand.name, 'paper');
  assert.deepEqual(brand.color, exported.brand.color);
  assert.deepEqual(brand.colorDark, exported.brand.colorDark);
  for (const role of ['display', 'text']) {
    assert.deepEqual([brand.type[role].family, brand.type[role].weight], [exported.brand.type[role].family, exported.brand.type[role].weight]);
    assert.deepEqual(brand.type[role].files, exported.brand.type[role].files, role);
    for (const f of brand.type[role].files) assert.deepEqual(readFileSync(join(dir, f.src)), exported.files.get(f.src));
  }
  assert.deepEqual(readFileSync(join(dir, 'logo/logo.svg')), exported.files.get('logo/logo.svg'));
  assert.deepEqual(brand.radius, exported.brand.radius);
  assert.equal(readJson(join(dir, 'motion.json')).name, 'kinetic');
  // what the form does not give
  assert.deepEqual([brand.scale, brand.space, brand.composition.align], [paper.scale, paper.space, paper.composition.align]);
  assert.deepEqual(brand.ask, ['scale', 'space', 'composition', 'type.mono']);
  const line = said.split('\n').filter((l) => l.includes('--slides'));
  assert.equal(line.length, 1, said);
  assert.match(line[0], /guess/);
  ok(mm(['style', 'compose', '--brand', join(dir, 'brand.json'), '--motion', join(dir, 'motion.json'), '--out', join(tmp, 'back.json')]));
  ok(mm(['brand', 'export', dir, '--out', join(tmp, 'back.zip')]));
  assert.ok(!existsSync(join(dir, '.before')), 'an import has no version before');
});

test('a folder and a lone design-lock.json are read the same way, by their content and not their name', () => {
  const dir = place('folder', { 'design-lock.json': lock(), 'assets/logo/mark.svg': svg('#1E1B16') });
  for (const [from, name] of [[dir, 'from-folder'], [place('lone', { 'tokens.json': lock() }) + '/tokens.json', 'from-file']]) {
    const { brand } = importOf(from, name);
    assert.equal(brand.name, 'paper-two');
    assert.equal(brand.color.canvas, LIGHT.background);
  }
  const figma = place('figma', { 'export.json': JSON.stringify({ colors: { background: '#FFFFFF', ink: '#111111', accent: '#0055FF' } }) });
  ok(mm(['brand', 'onboard', join(tmp, 'figma-brand'), '--from', join(figma, 'export.json')]));
  const r = mm(['brand', 'import', join(figma, 'export.json'), join(tmp, 'not-a-lock')]);
  assert.equal(r.status, 2);
  assert.match(r.out, /design-lock\.json/);
  assert.ok(!existsSync(join(tmp, 'not-a-lock')));
});

test('a colour it does not give goes through the role rules; a value that is no colour is said and left out', () => {
  const { brand, notes } = importOf(place('gaps.zip', { 'design-lock.json': lock((l) => { const c = l.tokens.colors.light; delete c.mute; c.line = 'papaya'; delete c['accent-ink']; }) }), 'gaps');
  assert.match(brand.color.muted, /^#[0-9A-F]{6}$/i);
  assert.match(notes, /line/);
  const state = readJson(join(tmp, 'gaps', 'sources/onboard.json'));
  assert.equal(state.roles.muted.confidence, 'guess');
  assert.equal(state.roles.canvas.confidence, 'exact');
  assert.doesNotMatch(notes + JSON.stringify(state), /\.part-/, 'commands name the folder as it is now');
});

test('dark colours without a background and an ink are left out, and said', () => {
  const { brand, notes } = importOf(place('dark.zip', { 'design-lock.json': lock((l) => { l.tokens.colors.dark = { accent: '#FF8844' }; }) }), 'dark');
  assert.equal(brand.colorDark, undefined);
  assert.match(notes, /dark/i);
});

test('the logo is the one named for this ground, else the first in assets/logo; pictures of the ground are kept', () => {
  const files = { 'design-lock.json': lock(), 'assets/logo/a-night.svg': svg('#FFFFFF'), 'assets/logo/b-day.png': solidPng(8, 4, [30, 27, 22]), 'assets/ground/weave.svg': svg('#D9D1C2', '<script>x()</script>'), 'DESIGN.md': 'no tokens here', 'effects/glow.html': '<h1>never opened</h1>' };
  const mark = { schemaVersion: 1, name: 'Weave Works', ground: { hex: LIGHT.background, picture: null }, logos: [{ path: 'assets/logo/a-night.svg', ground: 'dark' }, { path: 'assets/logo/b-day.png', ground: 'light' }] };
  const named = importOf(place('mark.zip', { ...files, 'other-app-brand.json': JSON.stringify(mark) }), 'mark');
  assert.equal(named.brand.name, 'weave-works');
  assert.deepEqual(readFileSync(join(named.dir, 'logo/logo.png')), solidPng(8, 4, [30, 27, 22]));
  assert.doesNotMatch(readFileSync(join(named.dir, 'ground/weave.svg'), 'utf8'), /script/);
  assert.match(named.notes, /a-night\.svg/, 'the logo not taken is named');
  const first = importOf(place('nomark.zip', files), 'nomark');
  assert.ok(existsSync(join(first.dir, 'logo/logo.svg')));
});

test('a font the zip holds becomes the brand\'s, a variable one at each weight of its range; a licence beside it is read', () => {
  const bytes = readFileSync(join(import.meta.dirname, '../../', paper.type.text.files[0].src));
  const { dir, brand } = importOf(place('fonts.zip', { 'design-lock.json': lock((l) => {
    l.tokens.typography.body = { family: 'Own Sans', weight: 500 };
    l.fonts = [{ family: 'Own Sans', files: [{ path: 'fonts/own/Own Sans.woff2', weight: '400 700', style: 'normal' }] }];
  }), 'fonts/own/Own Sans.woff2': bytes, 'fonts/own/OFL.txt': 'SIL OPEN FONT LICENSE Version 1.1' }), 'fonts');
  assert.equal(brand.type.text.family, 'Own Sans');
  assert.deepEqual(brand.type.text.files.map((f) => f.weight), [400, 500, 600, 700]);
  assert.equal(new Set(brand.type.text.files.map((f) => f.src)).size, 1);
  assert.deepEqual(readFileSync(join(dir, brand.type.text.files[0].src)), bytes);
  const entry = readJson(join(dir, 'sources/onboard.json')).fonts.find((f) => f.role === 'text');
  assert.deepEqual([entry.source, entry.licence], ['brand', 'SIL OFL 1.1']);
  assert.equal(brand.type.display.family, 'Fraunces', 'a family with no file is matched to a bundled one');
});

test('a file that is not the font it says, and a motion half that is not one, are left out and said', () => {
  const { dir, brand, notes } = importOf(place('bad-font.zip', { 'design-lock.json': lock((l) => { l.fonts = [{ family: 'Manrope', files: [{ path: 'fonts/m.woff2', weight: '400', style: 'normal' }, { path: '../../etc/x.woff2', weight: '400', style: 'normal' }] }]; }), 'fonts/m.woff2': 'not a font', 'motion.json': '{"name":1}' }), 'bad-font');
  assert.equal(brand.type.text.family, 'Manrope');
  assert.match(notes, /m\.woff2/);
  assert.match(notes, /motion\.json/);
  assert.ok(!existsSync(join(dir, 'motion.json')));
});

test('onboard into a brand that is there: its own sizes, spacing and layout stay, and the logo, fonts and dark colours come in', () => {
  const dir = join(tmp, 'mine');
  ok(mm(['brand', 'init', dir]));
  const b = readJson(join(dir, 'brand.json'));
  writeFileSync(join(dir, 'brand.json'), JSON.stringify({ ...b, scale: { ...b.scale, h1: 0.77 }, composition: { ...b.composition, align: 'center' } }));
  const r = ok(mm(['brand', 'onboard', dir, '--from', out]));
  const now = readJson(join(dir, 'brand.json'));
  assert.equal(now.scale.h1, 0.77);
  assert.equal(now.composition.align, 'center');
  assert.equal(now.ask, undefined);
  assert.equal(now.colorDark.canvas, '#14120F');
  assert.ok(existsSync(join(dir, 'logo/logo.svg')));
  assert.match(r.out, /own\b.*--slides/);
  ok(mm(['brand', 'undo', dir]));
  assert.equal(readJson(join(dir, 'brand.json')).colorDark, undefined);
});

test('the guesses show on the review sheet\'s data and warn in a composed style', async () => {
  const { sheetData } = await import('../../scripts/brand-sheet.mjs');
  const dir = join(tmp, 'back');
  const brand = readJson(join(dir, 'brand.json'));
  assert.deepEqual(sheetData(dir, brand, readJson(join(dir, 'sources/onboard.json'))).guesses, ['scale', 'space', 'composition', 'type.mono']);
  assert.deepEqual(readJson(join(tmp, 'back.json')).ask, brand.ask);
});

test('a zip with neither list nor token file, and one a stranger bent, are refused and leave nothing', () => {
  for (const [entries, say] of [
    [[{ name: 'readme.txt', data: 'x' }], /design-lock\.json/],
    [[{ name: 'design-lock.json', data: '{' }], /design-lock\.json/],
    [[{ name: 'design-lock.json', data: '{"tokens":{"colors":{"light":{}}}}' }], /colour/],
    [[{ name: 'design-lock.json', data: lock() }, { name: '../x.svg', data: 'x' }], /x\.svg/],
    [[{ name: 'design-lock.json', data: lock() }, { name: 'assets/logo/l.svg', data: '/etc/passwd', mode: 0o120777 }], /symbolic link/],
  ]) {
    const room = mkdtempSync(join(tmp, 'room-')), zip = join(tmp, 'bent.zip');
    writeFileSync(zip, forgeZip(entries));
    const r = mm(['brand', 'import', zip, join(room, 'new')]);
    assert.equal(r.status, 2, r.out);
    assert.match(r.out, say);
    assert.deepEqual(readdirSync(room), []);
  }
});

test('the contract takes the names of what can be guessed, and no other', async () => {
  const { validators } = await import('../../scripts/lib/validate.mjs');
  const half = (ask) => validators().brand({ ...paper, ask });
  for (const a of ['scale', 'space', 'composition', 'scale.h1', 'composition.align', 'type.mono', 'color.accent']) assert.ok(half([a]), a);
  for (const a of ['scale.h9', 'space.1', 'radius', 'sound', 'type']) assert.ok(!half([a]), a);
});

test('a font file is kept under a plain name, which every app that reads the brand takes', () => {
  const dir = join(tmp, 'plain');
  ok(mm(['brand', 'init', dir]));
  const file = join(tmp, 'Şort Font[wght].woff2');
  writeFileSync(file, readFileSync(join(import.meta.dirname, '../../', paper.type.text.files[0].src)));
  ok(mm(['brand', 'font', dir, file, '--family', 'Sort Font', '--role', 'text']));
  const { src } = readJson(join(dir, 'brand.json')).type.text.files[0];
  assert.match(src, /^fonts\/sort-font\/[A-Za-z0-9._-]+\.woff2$/);
  assert.ok(existsSync(join(dir, src)));
});

// A real brand is never kept here. Name its folder (style/brand.json, with fonts/ and ground/ beside style/, and
// assets/logo.png) in MM_TEST_BRAND to run this on a temporary copy of it: the folder itself is only read.
const REAL = process.env.MM_TEST_BRAND;
if (!REAL) console.log('SKIP: MM_TEST_BRAND names no brand folder, so the exchange is tried on the shipped brand only, not on a real one');
test('a real brand comes back from its file whole, and from the exchange form alone with its colours, fonts and logo', { skip: !REAL && 'MM_TEST_BRAND names no brand folder' }, () => {
  const copy = join(tmp, 'real-src');
  for (const d of ['style', 'fonts', 'ground', 'assets']) if (existsSync(join(REAL, d))) cpSync(join(REAL, d), join(copy, d), { recursive: true });
  const dir = join(tmp, 'real');
  ok(mm(['brand', 'init', dir, '--from', join(copy, 'style/brand.json')]));
  ok(mm(['brand', 'logo', dir, join(copy, 'assets/logo.png')]));
  const zip = join(tmp, 'real.zip');
  ok(mm(['brand', 'export', dir, '--out', zip]));
  const brand = readJson(join(dir, 'brand.json'));
  assert.deepEqual(importOf(zip, 'real-back').brand, brand);

  const files = Object.fromEntries([...readZip(readFileSync(zip))].filter(([n]) => /^(design-lock\.json|motion\.json|(assets|fonts)\/.*)$/.test(n)));
  const alone = importOf(place('real-alone.zip', files), 'real-alone');
  const low = (c) => Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v.toLowerCase()]));
  assert.deepEqual(low(alone.brand.color), low(brand.color));
  for (const role of ['display', 'text']) {
    assert.equal(alone.brand.type[role].family, brand.type[role].family);
    assert.deepEqual([...new Set(alone.brand.type[role].files.map((f) => f.src))].sort(), [...new Set(brand.type[role].files.map((f) => f.src))].sort());
  }
  assert.ok(readFileSync(join(alone.dir, 'logo/logo.png')).equals(readFileSync(join(dir, 'logo/logo.png'))));
  assert.deepEqual(alone.brand.ask, ['scale', 'space', 'composition', 'type.mono']);
});
