// The list the editor's library shows: built from the cards, so it cannot drift from the engine.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT } from '../../scripts/lib/browser.mjs';
import { LABELS, layoutSlotsOf, libraryOf } from '../../scripts/lib/library.mjs';
import { KINDS } from '../../runtime/kit/moments/index.js';

const BASE = join(ROOT, 'patterns'), lib = libraryOf(BASE), by = Object.fromEntries(lib.entries.map((e) => [e.id, e]));
const onDisk = Object.keys(LABELS.parts).flatMap((g) => (existsSync(join(BASE, g)) ? readdirSync(join(BASE, g)).filter((n) => existsSync(join(BASE, g, n, 'PATTERN.md'))).map((n) => `${g}/${n}`) : []));

test('every labelled pattern and every moment is listed once', () => {
  assert.equal(new Set(lib.entries.map((e) => e.id)).size, lib.entries.length);
  assert.deepEqual(lib.entries.map((e) => e.id).sort(), [...onDisk, ...KINDS.map((k) => `ui/moment:${k}`), 'reverse', 'ground:brand', 'ground:none'].sort());
});
test('an entry says what it is, what it does and how it is set', () => {
  const e = by['entrances/rise'];
  assert.deepEqual([e.ref, e.part, e.name], ['entrances/rise', 'entry', 'Rise']);
  assert.match(e.line, /^Slides an element in/);
  const side = e.settings.find((s) => s.key === 'side'), d = e.settings.find((s) => s.key === 'd');
  assert.deepEqual([side.group, side.type, side.default, side.values], ['movement', 'enum', 'up', ['up', 'down', 'left', 'right']]);
  assert.deepEqual([d.type, d.default], ['number', 40]);
  assert.ok(d.min <= 0 && d.max >= 80, 'a number with no range written gets one around its default');
  assert.equal(e.origin.text, 'our own code');
  const gap = by['moves/orbit'].settings.find((s) => s.key === 'gap');
  assert.deepEqual([gap.min, gap.max], [0, 400]);
  assert.equal(by['transitions/iris'].part, 'cut');
});
test('a moment is the ui/moment pattern with its kind set, and its words are a setting only when it has some', () => {
  const e = by['ui/moment:tab-bars/sliding-pill'];
  assert.deepEqual([e.kind, e.ref, e.params], ['moment', 'ui/moment', { kind: 'tab-bars/sliding-pill' }]);
  assert.ok(!e.settings.some((s) => s.key === 'kind'));
  for (const m of lib.entries.filter((x) => x.kind === 'moment')) assert.equal(m.settings.some((s) => s.key === 'words'), m.needs.includes('text'), m.id);
});
test('every setting has a default of its own type, and a range that holds the default', () => {
  for (const e of lib.entries) for (const s of e.settings) {
    if (s.type === 'number' && s.default !== null) assert.ok(s.min <= s.default && s.default <= s.max && s.min < s.max, `${e.id} ${s.key}: ${s.min} ${s.default} ${s.max}`);
    if (s.type === 'enum') assert.ok(s.values.length > 1, `${e.id} ${s.key}`);
  }
});
test('each kind of element has at least eight animations to choose from', () => {
  const few = LABELS.elements.filter((k) => lib.entries.filter((e) => e.elements.includes(k)).length < 8);
  assert.deepEqual(few, Object.keys(lib.lacks));
  assert.deepEqual(few.filter((k) => !['character', 'figure', 'particles'].includes(k)), [], 'only kinds the new animations will fill may be short');
});
test('no entry holds a path of this computer', () => assert.doesNotMatch(JSON.stringify(lib), /\/Users\/|\/home\//));
test('a changed card changes the list; an unchanged one is not read again', () => {
  const base = mkdtempSync(join(tmpdir(), 'mm-lib-'));
  mkdirSync(join(base, 'entrances'));
  cpSync(join(BASE, 'entrances/rise'), join(base, 'entrances/rise'), { recursive: true });
  const a = libraryOf(base), f = join(base, 'entrances/rise/PATTERN.md');
  assert.equal(libraryOf(base), a);
  writeFileSync(f, readFileSync(f, 'utf8').replace('Slides an element', 'Lifts an element'));
  utimesSync(f, new Date(), new Date(Date.now() + 5000));
  assert.match(libraryOf(base).entries.find((e) => e.id === 'entrances/rise').line, /^Lifts/);
});
test('a layout names its places in order', () => assert.deepEqual(layoutSlotsOf(BASE)['layouts/split'], ['headline', 'figure', 'body', 'caption']));
