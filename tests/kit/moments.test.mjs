// The small interface moments (runtime/kit/moments): every one is a pure function of its place in the loop, draws in the brand's
// roles only, and says when it is heard.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { roughly } from '../../runtime/kit/moments/core.js';

const DIR = fileURLToPath(new URL('../../runtime/kit/moments/', import.meta.url)), only = process.env.MM_MOMENTS;
const SETS = readdirSync(DIR).filter((f) => f.endsWith('.js') && !['core.js', 'index.js'].includes(f) && (!only || only.split(',').includes(f.slice(0, -3))) && /export default \{ name:/.test(readFileSync(join(DIR, f), 'utf8')));
const ROLES = new Set(['ink', 'paper', 'accent', 'onAccent', 'card', 'cardInk', 'mute', 'line', 'soft', 'hush', 'dim']);
const opts = (id, it, words) => ({ w: words ?? it.words ?? [], dur: it.dur, id: (x) => `${id}-${x}`, m: roughly });

for (const f of SETS) {
  const set = (await import(join(DIR, f))).default;
  test(`moments/${set.name}: every moment draws in roles, the same way twice, and says when it is heard`, () => {
    assert.equal(`${set.name}.js`, f);
    assert.ok(set.title && set.box?.length === 2 && Object.keys(set.items).length);
    for (const [id, it] of Object.entries(set.items)) {
      const say = `${set.name}/${id}`;
      assert.match(id, /^[a-z0-9]+(-[a-z0-9]+)*$/, say);
      assert.ok(it.title && it.dur >= 0.6 && it.dur <= 12, `${say}: a title and a loop of 0.6 to 12 s`);
      assert.ok(it.rest >= 0 && it.rest <= 1, `${say}: rest, the place in the loop where it may stop`);
      for (let i = 0; i <= 60; i++) {
        const a = it.draw(i / 60, opts(id, it)), at = `${say} at ${i}/60`;
        assert.equal(a, it.draw(i / 60, opts(id, it)), `${at}: the same twice`);
        assert.doesNotMatch(a, /NaN|undefined|Infinity|\[object/, at);
        assert.doesNotMatch(a.replace(/url\(#[^)]*\)|href="#[^"]*"/g, ''), /#[0-9a-f]{3,8}\b|\b(rgb|hsl)a?\(|<(animate|set|script|foreignObject)\b/i, `${at}: a raw colour or a clock`);
        for (const [, role] of a.matchAll(/var\(--mo-([A-Za-z]+)\)/g)) assert.ok(ROLES.has(role), `${at}: no role ${role}`);
        assert.ok(a.length < 60000, `${at}: ${a.length} characters is too much for one frame`);
      }
      assert.ok(Array.isArray(it.hits), `${say}: hits`);
      for (const [u, cue] of it.hits) { assert.ok(u >= 0 && u < 1, `${say}: a sound outside the loop`); assert.ok(existsSync(new URL(`../../patterns/sound/${cue}`, import.meta.url)), `${say}: no sound ${cue}`); }
      if (it.words) assert.doesNotThrow(() => it.draw(0.5, opts(id, it, it.words.map(() => 'Überlänge'))), say);
    }
  });
}

const { KINDS, find, loops } = await import('../../runtime/kit/moments/index.js');
const wall = await import('../../patterns/ui/moment-wall/pattern.js');

test('every set on disk is in the index, and a wrong name says which there are', () => {
  if (!only) assert.deepEqual([...new Set(KINDS.map((k) => k.split('/')[0]))].sort(), SETS.map((f) => f.slice(0, -3)).sort());
  assert.throws(() => find('tab-bars/nope'), /sliding-pill/);
  assert.throws(() => find('nope/x'), /tab-bars/);
});

test('loops: a beat plays whole turns and stops at the rest; each turn is heard', () => {
  const it = { dur: 2, rest: 0.5, hits: [[0.25, 'click']] }, l = loops(it, 5);
  assert.equal(l.total, 2.5);
  assert.equal(l.u(5), 0.5);
  assert.ok(Math.abs(l.u(2) - 0) < 1e-9, 'a turn ends where the next begins');
  assert.deepEqual(l.times().map((h) => h.t), [0.5, 2.5, 4.5]);
});

test('ui/moment-wall: the cells are as large as the room lets them be, and only a walking wall is heard, its defaults included', () => {
  assert.equal(wall.columns(6, [170, 90], 1000, 1000), 2);
  assert.equal(wall.columns(6, [170, 90], 1900, 700), 3);
  assert.equal(wall.kindsOf({}).length, 6, 'the first set, whole');
  assert.deepEqual(wall.kindsOf({ kinds: 'tab-bars/icon-fill, tab-bars/sliding-pill' }).map((k) => k.kind), ['icon-fill', 'sliding-pill']);
  assert.ok(wall.default.contactsOf({}, { d: 8 }).length > 6);
  assert.deepEqual(wall.default.contactsOf({ walk: false }, { d: 8 }), []);
});
