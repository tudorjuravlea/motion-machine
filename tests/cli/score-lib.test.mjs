// The scored review (scripts/lib/score.mjs): small hand-made gate and file reports in, one score out. Pure, no files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AREAS, scoreReview, scoreText } from '../../scripts/lib/score.mjs';

const row = (id, status, evidence = {}, format) => ({ id, status, evidence, ...(format ? { format } : {}) });
const check = (...rows) => ({ formats: ['16x9'], complete: true, rules: rows });
const qa = (format, ...checks) => ({ version: 1, ok: true, files: [{ file: `x-${format}.mp4`, format, ok: true, checks }] });
const ids = (xs) => xs.map((x) => x.id);

test('the six areas are fixed, in order, with their rule ids', () => {
  assert.deepEqual(ids(AREAS), ['opening', 'pacing', 'words', 'sync', 'sound', 'brand']);
  assert.deepEqual(AREAS.map((a) => a.title), ['The opening', 'Pacing', 'Words on screen', 'Sync', 'Sound and file', 'Brand and craft']);
  assert.deepEqual(AREAS[0].ids, ['W-HOOK', 'W-ARC', 'W-OPEN-LINE', 'QA-OPEN', 'QA-LEAD', 'QA-FIRST-WORD']);
  assert.ok(AREAS[1].ids.includes('W-RATE'));
  assert.ok(AREAS[4].ids.includes('QA-DECODE') && AREAS[4].ids.includes('G-PEAK'));
});

test('PASS is 2, WARN 1, FAIL 0; a SKIP is left out of the total and listed with its reason', () => {
  const r = scoreReview({ check: check(row('W-HOOK', 'PASS'), row('W-DEAD', 'WARN', { reason: 'quiet' }), row('G-EDGE', 'FAIL', { reason: 'off the edge' }), row('W-FACE', 'SKIP', { reason: 'no faces' })), qa: null, format: '16x9' });
  assert.equal(r.got, 3);
  assert.equal(r.of, 6);
  assert.equal(r.percent, 50);
  assert.equal(r.format, '16x9');
  assert.deepEqual(r.notChecked.find((n) => n.id === 'W-FACE'), { id: 'W-FACE', why: 'no faces' });
});

test('rows of another format are ignored, in the gate report and in the file report', () => {
  const c = check(row('W-HOOK', 'PASS', {}, '16x9'), row('W-DEAD', 'FAIL', { reason: 'x' }, '9x16'), row('G-EDGE', 'FAIL', { reason: 'y', format: '9x16' }));
  const q = { files: [{ format: '16x9', checks: [row('QA-SIZE', 'PASS')] }, { format: '9x16', checks: [row('QA-FPS', 'FAIL', { reason: 'z' })] }] };
  const r = scoreReview({ check: c, qa: q, format: '16x9' });
  assert.equal(r.of, 4);
  assert.equal(r.got, 4);
  assert.deepEqual(r.stops, []);
});

test('an area with nothing scored has of 0, no percent and the line "not checked"', () => {
  const r = scoreReview({ check: check(row('W-HOOK', 'PASS')), qa: null, format: '16x9' });
  const sync = r.areas.find((a) => a.id === 'sync');
  assert.deepEqual({ got: sync.got, of: sync.of, percent: sync.percent, line: sync.line }, { got: 0, of: 0, percent: null, line: 'not checked' });
  assert.deepEqual(ids(r.areas), ['opening', 'pacing', 'words', 'sync', 'sound', 'brand']);
});

test('rows go to the area that lists them; any other id is Brand and craft', () => {
  const r = scoreReview({ check: check(row('W-HOOK', 'PASS'), row('W-DEAD', 'PASS'), row('G-EDGE', 'PASS'), row('W-ANCHOR', 'PASS'), row('G-PEAK', 'PASS'), row('G-BRAND', 'PASS'), row('W-PALETTE', 'WARN', { reason: 'off palette' })), qa: qa('16x9', row('QA-OPEN', 'PASS'), row('QA-SIZE', 'PASS'), row('QA-SOMETHING-NEW', 'PASS')), format: '16x9' });
  const of = Object.fromEntries(r.areas.map((a) => [a.id, a.of]));
  assert.deepEqual(of, { opening: 4, pacing: 2, words: 2, sync: 2, sound: 4, brand: 6 });
});

test('percent is round(100 * got / of); the verdict follows it, and any FAIL is a stop', () => {
  const pass = (n) => Array.from({ length: n }, (_, i) => row(`G-X${i}`, 'PASS'));
  const warn = (n) => Array.from({ length: n }, (_, i) => row(`W-X${i}`, 'WARN', { reason: 'w' }));
  const v = (c) => scoreReview({ check: c, qa: null, format: '16x9' });
  const ready = v(check(...pass(9), ...warn(1)));          // 19 of 20
  assert.equal(ready.percent, 95); assert.equal(ready.verdict, 'ready');
  const edge = v(check(...pass(8), ...warn(2)));           // 18 of 20: 90 is ready
  assert.equal(edge.percent, 90); assert.equal(edge.verdict, 'ready');
  const fix = v(check(...pass(7), ...warn(3)));            // 17 of 20 = 85
  assert.equal(fix.percent, 85); assert.equal(fix.verdict, 'fix-first');
  const seventy = v(check(...pass(4), ...warn(6)));        // 14 of 20 = 70
  assert.equal(seventy.percent, 70); assert.equal(seventy.verdict, 'fix-first');
  const low = v(check(...pass(3), ...warn(7)));            // 13 of 20 = 65
  assert.equal(low.percent, 65); assert.equal(low.verdict, 'not-ready');
  const stop = v(check(...pass(19), row('G-EDGE', 'FAIL', { reason: 'out' })));   // 38 of 40 = 95 with a stop
  assert.equal(stop.percent, 95); assert.equal(stop.verdict, 'not-ready'); assert.deepEqual(stop.stops, ['G-EDGE']);
  const none = v(null);
  assert.equal(none.verdict, 'not-checked'); assert.equal(none.percent, null); assert.deepEqual(none.stops, []);
});

test('an area line is its worst row\'s reason, or "all N checks pass"', () => {
  const r = scoreReview({ check: check(row('W-HOOK', 'PASS'), row('G-EDGE', 'PASS'), row('W-ZONE', 'WARN', { reason: 'in the band' }), row('G-LEGIBLE', 'FAIL', { reason: 'too small' })), qa: qa('16x9', row('QA-OPEN', 'PASS')), format: '16x9' });
  assert.equal(r.areas.find((a) => a.id === 'words').line, 'too small');
  assert.equal(r.areas.find((a) => a.id === 'opening').line, 'all 2 checks pass');
});

test('fixes: one per FAIL or WARN, FAILs first, then area order, then the earliest instant, then edit before command', () => {
  const r = scoreReview({
    check: check(
      row('W-HOOK', 'WARN', { reason: 'hook late', instant: 0 }),
      row('G-EDGE', 'FAIL', { reason: 'off the edge', instant: 9.5, selector: '.t2', fix: 'move it in' }),
      row('G-LEGIBLE', 'FAIL', { reason: 'too small', instant: 2, selector: '.t1' }),
      row('W-DEAD', 'WARN', { reason: 'dead air', instant: 4 }),
      row('W-PACE', 'WARN', { reason: 'no instant' }),
      row('W-LOUDNESS', 'FAIL', { reason: 'too loud' }),
      row('W-PALETTE', 'WARN', { reason: 'palette', instant: 1 }),
    ),
    qa: qa('16x9', row('QA-LEAD', 'WARN', { reason: 'silent start', instant: 0 }), row('QA-SIZE', 'PASS')),
    format: '16x9',
  });
  assert.deepEqual(ids(r.fixes), ['W-LOUDNESS', 'G-LEGIBLE', 'G-EDGE', 'W-HOOK', 'QA-LEAD', 'W-DEAD', 'W-PACE', 'W-PALETTE']);
  // FAIL: sound (loudness), then words by instant (2 before 9.5); WARN: opening (hook and lead, both at 0 and both edits: report order), pacing (4, then none), brand
  const edge = r.fixes.find((f) => f.id === 'G-EDGE');
  assert.deepEqual(edge, { id: 'G-EDGE', area: 'words', status: 'FAIL', at: 9.5, selector: '.t2', what: 'off the edge', fix: 'move it in', effort: 'edit' });
  const hook = r.fixes.find((f) => f.id === 'W-HOOK');
  assert.equal(hook.at, 0);
  assert.equal(hook.fix, undefined);
  assert.equal(r.fixes.find((f) => f.id === 'W-PACE').at, undefined);
});

test('effort: a re-run of mm sound or mm export fixes QA-LEVEL, QA-COLOUR, QA-KEYFRAMES, W-LOUDNESS and G-PEAK; everything else is an edit', () => {
  const c = check(...['QA-LEVEL', 'QA-COLOUR', 'QA-KEYFRAMES', 'W-LOUDNESS', 'G-PEAK', 'W-DEAD', 'QA-SIZE'].map((id) => row(id, 'WARN', { reason: id })));
  const r = scoreReview({ check: c, qa: null, format: '16x9' });
  const effort = Object.fromEntries(r.fixes.map((f) => [f.id, f.effort]));
  assert.deepEqual(effort, { 'QA-LEVEL': 'command', 'QA-COLOUR': 'command', 'QA-KEYFRAMES': 'command', 'W-LOUDNESS': 'command', 'G-PEAK': 'command', 'W-DEAD': 'edit', 'QA-SIZE': 'edit' });
  // otherwise tied (same status, area, no instant): an edit comes before a command
  const tie = scoreReview({ check: check(row('W-LOUDNESS', 'WARN', { reason: 'a' }), row('G-PEAK', 'WARN', { reason: 'b' }), row('W-AUDIBLE', 'WARN', { reason: 'c' })), qa: null, format: '16x9' });
  assert.deepEqual(ids(tie.fixes), ['W-AUDIBLE', 'W-LOUDNESS', 'G-PEAK']);
});

test('rows with the same id and format are merged into one fix, the earliest instant kept', () => {
  const q = { files: [{ format: '16x9', checks: [row('QA-STILL', 'WARN', { reason: 'late', instant: 7 })] }, { format: '16x9', checks: [row('QA-STILL', 'WARN', { reason: 'early', instant: 3 })] }] };
  const r = scoreReview({ check: null, qa: q, format: '16x9' });
  assert.equal(r.fixes.length, 1);
  assert.equal(r.fixes[0].at, 3);
  assert.equal(r.of, 2);
});

test('good lists up to three areas that are all pass, as sentences', () => {
  const pass = (...x) => x.map((id) => row(id, 'PASS'));
  const r = scoreReview({ check: check(...pass('W-HOOK', 'W-DEAD', 'W-PACE', 'G-EDGE', 'W-ZONE', 'W-ANCHOR', 'W-CUE', 'G-PEAK', 'G-BRAND'), row('W-RHYTHM', 'WARN', { reason: 'r' })), qa: null, format: '16x9' });
  assert.deepEqual(r.good, ['The opening: the 1 check passes', 'Words on screen: all 2 checks pass', 'Sync: all 2 checks pass']);
});

test('not checked always ends with listening, and names a missing file report and a missing gate report', () => {
  const listening = { id: 'listening', why: 'nothing here can hear the film: the checks measure when sound starts and how loud it is, not how it sounds', how: 'play it once on a phone speaker' };
  const both = scoreReview({ check: null, qa: null, format: '16x9' });
  assert.deepEqual(both.notChecked, [
    { id: 'file', why: 'the finished file has not been checked', how: 'export the film' },
    { id: 'gate', why: 'the gate has not run', how: 'run the gate' },
    listening,
  ]);
  const only = scoreReview({ check: check(row('W-HOOK', 'PASS')), qa: qa('16x9', row('QA-SIZE', 'PASS')), format: '16x9' });
  assert.deepEqual(only.notChecked, [listening]);
});

test('scoreText: verdict and score first, then areas, numbered fixes, what is good, what is not checked', () => {
  const r = scoreReview({
    check: check(row('W-HOOK', 'PASS'), row('G-EDGE', 'FAIL', { reason: 'off the edge', instant: 65.5, fix: 'move it in' }), row('W-LOUDNESS', 'WARN', { reason: 'too quiet', fix: 'run mm sound' }), row('W-FACE', 'SKIP', { reason: 'no faces' })),
    qa: null, format: '16x9',
  });
  const t = scoreText(r).split('\n');
  assert.equal(t[0], 'Not ready: 50% (3 of 6 points, 3 checks)');
  const text = t.join('\n');
  assert.match(text, /The opening +100% +2 of 2/);
  assert.match(text, /Sync +not checked/);
  assert.match(text, /Fix first/);
  assert.match(text, /1\. 1:05\.50 +off the edge/);
  assert.match(text, /fix: move it in/);
  assert.match(text, /2\. +too quiet/);
  assert.match(text, /\(one command\)/);
  assert.match(text, /Already good/);
  assert.match(text, /Not checked/);
  assert.ok(!/W-FACE/.test(text), 'a check that did not apply is counted, not listed');
  assert.match(text, /1 other check did not run on this piece/);
  assert.match(text, /listening: .*\(play it once on a phone speaker\)/);
  assert.ok(!/[\u2013\u2014]/.test(text), 'no long dashes');
  const first = (c) => scoreText(scoreReview({ check: c, qa: null, format: '16x9' })).split('\n')[0];
  assert.equal(first(check(...Array.from({ length: 30 }, (_, i) => row(`G-X${i}`, 'PASS')))), 'Ready to post: 100% (60 of 60 points, 30 checks)');
  assert.equal(first(check(...Array.from({ length: 7 }, (_, i) => row(`G-X${i}`, 'PASS')), ...['A', 'B', 'C'].map((x) => row(`W-${x}`, 'WARN', { reason: x })))), 'Post after the fixes below: 85% (17 of 20 points, 10 checks)');
  assert.equal(first(null), 'Not checked yet');
});
