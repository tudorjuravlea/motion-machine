// `mm score [piece] [--format F] [--json]` (scripts/score.mjs): the scored review of the reports a piece already has,
// read as they are (it runs nothing), printed and written to out/score.json. A piece here is a temp folder holding
// a story and hand-written out/check.json and out/export-qa.json.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mm } from './cli-helpers.mjs';

const row = (id, status, evidence = {}) => ({ id, status, evidence });
let tmp, both, bare, sounding;
const piece = (name, { formats = ['9x16', '16x9'], check = null, qa = null, audio = null } = {}) => {
  const dir = join(tmp, name);
  mkdirSync(join(dir, 'out'), { recursive: true });
  writeFileSync(join(dir, 'story.json'), JSON.stringify({ kind: 'film', formats, scenes: [], ...(audio ? { audio } : {}) }));
  if (check) writeFileSync(join(dir, 'out', 'check.json'), JSON.stringify({ formats, complete: true, rules: check }));
  if (qa) writeFileSync(join(dir, 'out', 'export-qa.json'), JSON.stringify({ version: 1, ok: true, files: qa }));
  return dir;
};

before(() => {
  tmp = mkdtempSync(join(tmpdir(), 'mm-score-'));
  both = piece('both', {
    check: [row('W-HOOK', 'PASS'), row('G-EDGE', 'FAIL', { reason: 'text leaves the safe margin', instant: 3.5, fix: 'move it in' }), row('W-DEAD', 'WARN', { reason: 'quiet for 2 s', instant: 1 })],
    qa: [{ file: 'a-9x16.mp4', format: '9x16', checks: [row('QA-SIZE', 'PASS'), row('QA-LEVEL', 'WARN', { reason: 'too quiet' })] }, { file: 'a-16x9.mp4', format: '16x9', checks: [row('QA-SIZE', 'FAIL', { reason: 'wrong size' })] }],
  });
  bare = piece('bare');
  sounding = piece('sounding', { audio: { track: 'assets/music.mp3' } });
});
after(() => rmSync(tmp, { recursive: true, force: true }));

test('it prints the review of the story\'s first format and writes out/score.json', () => {
  const r = mm(['score', both]);
  assert.equal(r.status, 0, r.out);
  assert.match(r.stdout, /^Not ready: \d+% \(\d+ of \d+ points, 5 checks\)/);
  assert.match(r.stdout, /1\. +0:03\.50 +text leaves the safe margin/);
  const saved = JSON.parse(readFileSync(join(both, 'out', 'score.json'), 'utf8'));
  assert.equal(saved.format, '9x16');
  assert.deepEqual(saved.stops, ['G-EDGE']);
});

test('--format picks another format and reads only that format\'s file report', () => {
  const r = mm(['score', both, '--format', '16x9', '--json']);
  assert.equal(r.status, 0, r.out);
  const j = JSON.parse(r.stdout);
  assert.equal(j.format, '16x9');
  assert.deepEqual(j.stops.sort(), ['G-EDGE', 'QA-SIZE']);
  assert.deepEqual(JSON.parse(readFileSync(join(both, 'out', 'score.json'), 'utf8')), j);
});

test('--json prints the result alone', () => {
  const r = mm(['score', both, '--json']);
  assert.equal(r.status, 0, r.out);
  const j = JSON.parse(r.stdout);
  assert.equal(j.areas.length, 6);
  assert.equal(j.fixes[0].id, 'G-EDGE');
});

test('it runs nothing: the reports are left as they are', () => {
  const before = [readFileSync(join(both, 'out', 'check.json'), 'utf8'), readFileSync(join(both, 'out', 'export-qa.json'), 'utf8')];
  mm(['score', both]);
  assert.deepEqual([readFileSync(join(both, 'out', 'check.json'), 'utf8'), readFileSync(join(both, 'out', 'export-qa.json'), 'utf8')], before);
});

test('a missing report is not an error: it is listed as not checked, with the command that makes it', () => {
  const r = mm(['score', bare]);
  assert.equal(r.status, 0, r.out);
  assert.match(r.stdout, /^Not checked yet/);
  assert.match(r.stdout, /gate: .*mm check /);
  assert.match(r.stdout, /file: .*mm export /);
  assert.doesNotMatch(r.stdout, /mm sound/);
  assert.ok(existsSync(join(bare, 'out', 'score.json')));
  const s = mm(['score', sounding]);
  assert.match(s.stdout, /mm export \S+ then mm sound \S+/);
});

test('usage: no piece, an unknown format, an unknown flag are exit 2 and say what is wrong', () => {
  const none = mm(['score'], { cwd: tmp });
  assert.equal(none.status, 2);
  assert.match(none.stderr, /no piece/);
  const fmt = mm(['score', both, '--format', '4x5']);
  assert.equal(fmt.status, 2);
  assert.match(fmt.stderr, /4x5.*9x16, 16x9/);
  const flag = mm(['score', both, '--nope']);
  assert.equal(flag.status, 2);
  assert.match(flag.stderr, /usage: mm score/);
});
