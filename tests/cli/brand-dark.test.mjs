// Dark colours: an optional second set of the same roles in brand.json (`colorDark`), put through the same role rules
// as the light one and shown on the review sheet. A brand without them is written as before, with no empty part.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { contrast } from '../../scripts/capture-brand.mjs';
import { ROLES } from '../../scripts/lib/brand-roles.mjs';
import { validators } from '../../scripts/lib/validate.mjs';
import { sheetData } from '../../scripts/brand-sheet.mjs';
import { darkHtml } from '../../scripts/lib/brand-sheet-page.mjs';
import { mm, readJson } from './cli-helpers.mjs';

const tmp = realpathSync(mkdtempSync(join(tmpdir(), 'mm-dark-')));
after(() => rmSync(tmp, { recursive: true, force: true }));
const make = (name) => { const dir = join(tmp, name); const r = mm(['brand', 'init', dir]); assert.equal(r.status, 0, r.out); return dir; };
const brandOf = (dir) => readJson(join(dir, 'brand.json'));
const stateOf = (dir) => readJson(join(dir, 'sources/onboard.json'));
const set = (dir, ...values) => mm(['brand', 'set', dir, ...values]);
const DARK = { canvas: '#14120F', ink: '#F4EFE6', muted: '#A89F90', surface: '#221F1A', line: '#3A352D', accent: '#E8703F', accentInk: '#14120F' };
const darkArgs = (c) => Object.entries(c).map(([r, h]) => `dark.${r}=${h}`);

test('the contract takes a whole dark set and refuses an empty or a partial one; the composed style never carries it', () => {
  const v = validators(), paper = readJson(join(import.meta.dirname, '../../styles/brands/paper.json'));
  assert.ok(v.brand(paper) && v.brand({ ...paper, colorDark: DARK }));
  assert.ok(v.brand({ ...paper, colorDark: { ...DARK, surfaceInk: '#FFFFFF', alert: '#FF5544' } }));
  assert.equal(v.brand({ ...paper, colorDark: {} }), false);
  assert.equal(v.brand({ ...paper, colorDark: { canvas: '#000000', ink: '#FFFFFF' } }), false);
  const dir = make('composed');
  const style = (n) => { const out = join(tmp, n); const r = mm(['style', 'compose', '--brand', join(dir, 'brand.json'), '--motion', 'calm', '--out', out]); assert.equal(r.status, 0, r.out); return readFileSync(out, 'utf8'); };
  const before = style('light.json');
  assert.equal(set(dir, ...darkArgs(DARK)).status, 0);
  assert.deepEqual({ ...JSON.parse(style('light.json')), composition: null }, { ...JSON.parse(before), composition: null });
});

test('set gives a brand its dark colours, by the same rules, and leaves the light ones alone', () => {
  const dir = make('dark-set');
  const light = brandOf(dir).color;
  const r = set(dir, ...darkArgs(DARK));
  assert.equal(r.status, 0, r.out);
  assert.deepEqual(brandOf(dir).colorDark, DARK);
  assert.deepEqual(brandOf(dir).color, light);
  const { dark } = stateOf(dir);
  for (const role of ROLES) assert.equal(dark.roles[role].confidence, 'set', role);
  assert.equal(dark.pairs.length, 6);
  assert.ok(dark.pairs.every((p) => p.pass));
  assert.equal(set(dir, 'accent=#123456').status, 0);
  assert.deepEqual(brandOf(dir).colorDark, DARK, 'a later change of the light set keeps the dark one');
  assert.equal(set(dir, 'dark.accent=#FFAA55').status, 0);
  assert.equal(brandOf(dir).colorDark.accent, '#FFAA55');
  assert.equal(brandOf(dir).color.accent, '#123456');
});

test('canvas and ink are enough to start: the rest is derived, marked as a guess and asked about', () => {
  const dir = make('dark-start');
  const r = set(dir, 'dark.canvas=#14120F', 'dark.ink=#F4EFE6');
  assert.equal(r.status, 0, r.out);
  const { dark } = stateOf(dir);
  assert.equal(dark.roles.accent.hex, brandOf(dir).color.accent, 'the light accent stands in');
  for (const role of ['muted', 'surface', 'line', 'accent', 'accentInk']) assert.equal(dark.roles[role].confidence, 'guess', role);
  assert.ok(contrast(dark.roles.muted.hex, dark.roles.canvas.hex) >= 4.5);
  const ask = dark.ask.find((a) => a.role === 'dark.accent');
  assert.ok(ask.options.every((o) => o.command.includes(' dark.accent=')), JSON.stringify(ask));
  assert.match(readFileSync(join(dir, 'notes.md'), 'utf8'), /Dark colours/);
});

test('a dark set with no canvas or ink to start from, or a wrong role, changes nothing', () => {
  const dir = make('dark-refused');
  const before = readFileSync(join(dir, 'brand.json'), 'utf8');
  for (const [args, say] of [[['dark.accent=#FFAA55'], /dark\.canvas.*dark\.ink/], [['dark.sky=#FFAA55'], /unknown role/], [['dark.ink=white'], /hex colour/]]) {
    const r = set(dir, ...args);
    assert.equal(r.status, 2, r.out);
    assert.match(r.out, say);
    assert.equal(readFileSync(join(dir, 'brand.json'), 'utf8'), before);
  }
});

test('a faint dark muted is questioned, not changed, when a person named it', () => {
  const dir = make('dark-faint');
  assert.equal(set(dir, ...darkArgs({ ...DARK, muted: '#333333' })).status, 0);
  assert.equal(brandOf(dir).colorDark.muted, '#333333');
  assert.ok(stateOf(dir).dark.ask.some((a) => a.role === 'dark.muted'));
});

test('a brand without dark colours is written without them, by every command', () => {
  const dir = make('no-dark');
  assert.ok(!('colorDark' in brandOf(dir)));
  assert.equal(set(dir, 'accent=#123456').status, 0);
  assert.ok(!('colorDark' in brandOf(dir)) && !('dark' in stateOf(dir)));
  assert.equal(sheetData(dir, brandOf(dir), stateOf(dir)).dark, null);
  assert.equal(darkHtml(null, String), '');
});

test('onboard takes dark colours typed with --color, and a brand keeps its dark set when it is onboarded again', () => {
  const tokens = join(tmp, 'tokens.json');
  writeFileSync(tokens, JSON.stringify({ colors: { canvas: '#F6F1E7', ink: '#1B2A2F', surface: '#FFFFFF', line: '#D8D0C0', accent: '#D2491F', 'accent ink': '#FFF7F0' } }));
  const dir = join(tmp, 'dark-onboard');
  const r = mm(['brand', 'onboard', dir, '--from', tokens, '--color', 'dark.canvas=#101010', '--color', 'dark.ink=#FAFAFA']);
  assert.equal(r.status, 0, r.out);
  const dark = brandOf(dir).colorDark;
  assert.equal(dark.canvas, '#101010');
  assert.equal(mm(['brand', 'onboard', dir, '--from', tokens]).status, 0);
  assert.deepEqual(brandOf(dir).colorDark, dark);
});

test('the sheet shows the dark palette and its contrast, from onboard.json or from brand.json alone', () => {
  const dir = make('dark-sheet');
  assert.equal(set(dir, ...darkArgs({ ...DARK, muted: '#333333' })).status, 0);
  for (const onboard of [stateOf(dir), null]) {
    const data = sheetData(dir, brandOf(dir), onboard);
    assert.equal(data.dark.roles.canvas.hex, '#14120F');
    const html = darkHtml(data.dark, () => '');
    assert.match(html, /Dark colours/);
    assert.match(html, /#14120F/);
    // named by a person it stays, and fails; read from brand.json alone the rules fix it on the sheet, as for the light set
    assert.match(html, onboard ? /muted on canvas[\s\S]*?fail/ : /fixed from[\s\S]*?#333333/);
  }
  assert.ok(sheetData(dir, brandOf(dir), stateOf(dir)).ask.some((a) => a.role === 'dark.muted'));
});
