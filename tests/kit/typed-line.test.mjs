// text/typed-line, the pure half: an uneven seeded pace that is the same at every seek, keys that never run backwards,
// and a line whole at the end.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import pattern, { costs, typedAt } from '../../patterns/text/typed-line/pattern.js';

const LINE = [...'mm build --all'];

test('costs: seeded by the line, the same every time, and uneven', () => {
  const a = costs(LINE, 'human', 'mm build --all'), b = costs(LINE, 'human', 'mm build --all');
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, costs(LINE, 'human', 'another seed'));
  assert.ok(new Set(a.map((x) => x.toFixed(3))).size > LINE.length / 2, 'the keys do not all cost the same');
  assert.ok(a[0] < 1.6, 'the first key is quick');
  assert.ok(a[3] > Math.min(...a.slice(1, 3)) + 0.5 || a[3] > 1.2, 'a gap after a word');
});

test('costs: even pace costs every key the same', () => {
  assert.ok(costs(LINE, 'even').every((c) => c === 1));
});

test('typedAt: nothing at 0, every key at 1, never backwards, and the same whatever order it is asked in', () => {
  const c = costs(LINE, 'human', 'x');
  assert.equal(typedAt(c, 0), 0);
  assert.equal(typedAt(c, 1), LINE.length);
  let last = 0;
  for (let q = 0; q <= 1.0001; q += 0.01) { const n = typedAt(c, q); assert.ok(n >= last); last = n; }
  const qs = [0.7, 0.1, 0.4, 0.95, 0.2];
  assert.deepEqual(qs.map((q) => typedAt(c, q)), [...qs].reverse().map((q) => typedAt(c, q)).reverse());
});

test('typedAt: the pace is uneven in time, quick runs and slow ones', () => {
  const c = costs([...'mm build --all --force'], 'human', 'y');
  const steps = [];
  let prev = 0;
  for (let q = 0; q <= 1; q += 0.005) { const n = typedAt(c, q); if (n > prev) { steps.push(q); prev = n; } }
  const gaps = steps.slice(1).map((q, i) => q - steps[i]);
  assert.ok(Math.max(...gaps) > 2 * Math.min(...gaps), 'the longest gap is more than twice the shortest');
});

test('a command is heard key by key, with the key cue the beat names; another cue sounds once and an answer is not typed', () => {
  const said = { text: 'mm build --all', d: 1.8, cue: 'key-desktop' };
  const k = pattern.contactsOf({}, said);
  assert.ok(k.length > 6 && k.every((c) => c.cue === 'key-desktop' && c.t > 0 && c.t <= 1.8 + 1e-9));
  k.slice(1).forEach((c, i) => assert.ok(c.t - k[i].t >= 0.084));
  assert.equal(pattern.contactsOf({}, { ...said, cue: 'key-phone' })[0].cue, 'key-phone');
  assert.deepEqual(pattern.contactsOf({}, { ...said, cue: 'hit' }), []);
  assert.deepEqual(pattern.contactsOf({ kind: 'ok' }, said), []);
});

// the answer starts only after the last key of its command, worked out by the builder from the length of the typing
import { loadFormat, formatStory } from '../../scripts/lib/format.mjs';

test('terminal: every answer starts 0.15 to 0.3 s after the last key of its command, whatever its length', () => {
  for (const cmds of [['mm build', 'mm check', 'mm ship'], ['a', 'a much longer command --x', 'ls']]) {
    const line = (text) => ({ text, params: { dur: 0.35 + 0.11 * text.length } });
    const content = { title: 't', language: 'en', scenes: [{ part: 'window', lengthS: 20, slots: {
      'line-1': line(cmds[0]), 'line-2': 'ok one', 'line-3': line(cmds[1]), 'line-4': 'ok two', 'line-5': line(cmds[2]), 'line-6': 'ok three' } }, { part: 'word', slots: { headline: 'Done.' } }] };
    const { story } = formatStory({ format: loadFormat('terminal').format, content, id: 'terminal-test' });
    const beats = [1, 2, 3, 4, 5, 6].map((n) => story.scenes[0].beats.find((b) => b.slot === `line-${n}`));
    for (let i = 1; i < 6; i += 2) {
      const wait = beats[i].at - (beats[i - 1].at + beats[i - 1].params.dur);
      assert.ok(wait >= 0.149 && wait <= 0.301, `${beats[i].slot}: answer ${wait.toFixed(3)} s after the last key`);
      if (beats[i + 1]) assert.ok(beats[i + 1].at >= beats[i].at + 0.4, 'the next command waits for the answer');
    }
  }
});

test('an answer keeps the tick its layout drew', () => {
  const node = (cls = '') => ({ className: cls, textContent: '', kids: [], append(k) { this.kids.push(k); } });
  const mark = node('mm-mark'), el = { ...node(), textContent: 'all green', dataset: {}, style: {}, kids: [mark],
    ownerDocument: { createElement: () => node() }, querySelector(q) { return this.kids.find((k) => `.${k.className}` === q) ?? null; } };
  Object.defineProperty(el, 'textContent', { get: () => 'all green', set() { el.kids = []; } });
  for (let n = 0; n < 2; n++) pattern.at(el, 1, { params: { kind: 'ok', mark: 'tick' } });
  assert.equal(el.kids.filter((k) => k === mark).length, 1);
});
