// W-CAPTION with a words-per-group range (SPEC §7): `motion.captions.wordsPerGroup` is in the motion contract, so a piece that
// declares it and keeps to it passes, a group outside it warns, and without it the half is not measured (a partial SKIP).
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { gate, row } from './_harness.mjs';
import { briefGroups, MIN_GROUP_S } from '../../scripts/check/W-CAPTION.mjs';
import { variant, cleanup, scene } from './_variant.mjs';

const run = gate();
after(cleanup);
const only = { only: ['W-CAPTION'] };
/** The W-CAPTION fixture with its second caption turned into a plain fade, so one group shows at a time. */
const one = (range, edit = () => {}) => variant('W-CAPTION', (v) => {
  scene(v.story, 'style').beats.find((b) => b.slot === 'sub').fx = 'entrances/fade';
  if (range) v.style.motion.captions = { wordsPerGroup: range };
  edit(v);
});
const check = async (dir) => row(await run(dir, only), 'W-CAPTION');

test('a piece that declares wordsPerGroup and keeps to it passes, and the pass says what it read', async () => {
  const r = await check(one([2, 6]));
  assert.equal(r.status, 'PASS', JSON.stringify(r.evidence));
  assert.equal(r.evidence.groups, 1);
  assert.match(r.evidence.note, /checked against 2–6/);
});

test('a group outside the range warns', async () => {
  const r = await check(one([4, 8]));
  assert.equal(r.status, 'WARN');
  assert.equal(r.evidence.measured, 2);
});

test('the range is part of the contract: two numbers, whole and in order', async () => {
  await assert.rejects(() => run(one([2])), /does not match contracts\/style.schema.json/);
  await assert.rejects(() => run(one([2.5, 6])), /does not match contracts\/style.schema.json/);
});

test('without a range the half is not measured: a partial SKIP, never a PASS', async () => {
  const r = await check(one(null));
  assert.equal(r.status, 'SKIP');
  assert.equal(r.evidence.partial, true);
});

test('a group of two words needs its time; one word at a time is not read for it, and a group over a cut counts once', () => {
  const cue = (text, start, end) => ({ text, start, end });
  assert.deepEqual(briefGroups([cue('too quick', 0, MIN_GROUP_S - 0.01), cue('long enough', 1, 1 + MIN_GROUP_S), cue('one', 2, 2.1)]).map((c) => c.text), ['too quick']);
  assert.deepEqual(briefGroups([cue('over a cut', 0, 0.2), cue('over a cut', 0.2, 0.4)]), []);
});

test('an even caption that rushes its groups warns with the group and its time; given time, it does not', async () => {
  const rush = (dur) => one([1, 20], (v) => { const b = scene(v.story, 'style').beats.find((x) => x.fx === 'text/caption-karaoke'); b.text = 'Two halves make one style and one gate reads it'; b.params = { group: 2, breaks: 'count', dur }; });
  const r = await check(rush(1));
  assert.equal(r.status, 'WARN', JSON.stringify(r.evidence));
  assert.equal(r.evidence.threshold, MIN_GROUP_S);
  assert.match(r.evidence.reason, /on screen for 0\.2 s, too short to read/);
  assert.equal((await check(rush(4))).status, 'PASS');
});
