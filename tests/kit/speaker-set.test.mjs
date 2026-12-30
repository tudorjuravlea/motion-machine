import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KINDS, VARIANTS, arriveAt, setOf } from '../../patterns/entrances/speaker-set/sets.js';
import { bandShift, copiesFor } from '../../patterns/text/word-band/pattern.js';
import { tileAt } from '../../patterns/text/letter-tiles/pattern.js';

const CSS = readFileSync(new URL('../../patterns/entrances/speaker-set/pattern.css', import.meta.url), 'utf8');
const FRAMES = [[1080, 1920], [1080, 1080], [1080, 1350], [1920, 1080]];
const ROLES = new Set(['canvas', 'ink', 'accent', 'accentInk', 'surface', 'soft', 'hush', 'counter', 'none']);

test('every set has something behind the speaker, in every variant and frame, in the brand\'s roles only', () => {
  for (const kind of KINDS) for (let v = 1; v <= VARIANTS; v++) for (const [W, H] of FRAMES) {
    const s = setOf(kind, v, 'back', W, H);
    assert.ok(s.length > 0, `${kind} ${v}`);
    for (const x of s) {
      for (const [k, v2] of [['fill', x.fill ?? 'none'], ['line', x.stroke]]) if (v2 && v2 !== 'counter') assert.ok(CSS.includes(`.speaker-set__${k}--${v2} `), `${kind} ${v}: the css has no ${k} for ${v2}`);
      assert.ok(ROLES.has(x.fill ?? 'none') && ROLES.has(x.stroke ?? 'none'), `${kind} ${v}: ${x.fill} ${x.stroke}`);
      assert.ok(x.d && !/NaN|undefined|Infinity/.test(x.d), `${kind} ${v}: ${x.d}`);
    }
  }
});

test('the variants of a set differ, and the same call draws the same set', () => {
  for (const kind of KINDS) {
    const all = Array.from({ length: VARIANTS }, (_, i) => JSON.stringify(setOf(kind, i + 1, 'back', 1080, 1920)));
    assert.equal(new Set(all).size, VARIANTS, kind);
    assert.equal(JSON.stringify(setOf(kind, 1, 'back', 1080, 1920)), all[0]);
  }
});

test('pieces arrive in turn and are all in place at the end', () => {
  for (const n of [1, 3, 12]) for (let i = 0; i < n; i++) { assert.equal(arriveAt(1, i, n), 1); assert.equal(arriveAt(0, i, n), 0); }
  assert.ok(arriveAt(0.4, 0, 5) > arriveAt(0.4, 4, 5));
});

test('the band always covers the width, and its shift repeats every copy', () => {
  for (const [w, room] of [[300, 1080], [900, 1080], [2400, 1080]]) assert.ok((copiesFor(w, room) - 1) * w >= room);
  assert.equal(bandShift(0, 500, 100), 0);
  assert.equal(bandShift(5, 500, 100), 0);
  assert.equal(bandShift(1, 500, 100), -100);
});

test('letter tiles rest where they are set: a small tilt of their own, no offset', () => {
  for (let i = 0; i < 8; i++) { const r = tileAt(1, i, 8, 1); assert.equal(r.y, 0); assert.ok(Math.abs(r.tilt) <= 7); }
  assert.ok(tileAt(0, 3, 8, 1).y < 0);
});
