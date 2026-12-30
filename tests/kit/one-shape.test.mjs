// ui/one-shape: a script of states played by one element, its length, its sounds, and a loop that ends as it began.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import one, { STATES, durationOf, statesOf } from '../../patterns/ui/one-shape/pattern.js';

const script = 'button Start\nloader\nswitch Quiet hours\nword Acme';

test('a script is read line by line, in order, each state starting where the last one ended', () => {
  const s = statesOf({ states: script });
  assert.deepEqual(s.map((x) => x.kind), ['button', 'loader', 'switch', 'word']);
  s.slice(1).forEach((x, i) => assert.equal(x.from, s[i].to));
  assert.equal(durationOf({ states: script }), Math.round(s.at(-1).to * 1000) / 1000);
  assert.deepEqual(statesOf({ states: 'player Slow | Demo' })[0].args, ['Slow', 'Demo']);
});

test('a line of an unknown kind is left out, and an empty script is safe', () => {
  assert.deepEqual(statesOf({ states: 'button Go\nfireworks\nword A' }).map((x) => x.kind), ['button', 'word']);
  assert.deepEqual(statesOf({}), []);
  assert.deepEqual(one.contactsOf({}), []);
});

test('a loop brings the first state back at the end, with nothing left to press', () => {
  const s = statesOf({ states: script, loop: true });
  assert.equal(s.at(-1).kind, 'button');
  assert.equal(s.at(-1).back, true);
  const last = one.contactsOf({ states: script, loop: true }).filter((c) => c.t >= s.at(-1).from);
  assert.equal(last.length, 1, 'only the change of shape is heard');
});

test('every change, press and key is heard, in time order and inside the film', () => {
  const states = Object.keys(STATES).map((k) => ({ search: 'search ab | one', chart: 'chart V | 3, 5', slider: 'slider V | 2 > 8', number: 'number N | 1 > 9', tabs: 'tabs A | B > 2' }[k] ?? `${k} Word`)).join('\n');
  const c = one.contactsOf({ states }), d = durationOf({ states });
  assert.ok(c.every((x, i) => i === 0 || x.t >= c[i - 1].t));
  assert.ok(c.every((x) => x.t >= 0 && x.t <= d));
  for (const s of statesOf({ states }).slice(1)) assert.ok(c.some((x) => Math.abs(x.t - s.from) < 0.06), `${s.kind} arrives in silence`);
  assert.ok(c.some((x) => /^key/.test(x.cue ?? '')), 'typing is heard');
  assert.ok(c.every((x) => x.variant !== 'clear'), 'no high rising pop');
});

test('its words follow the style: the format needs nothing but the pattern, and names it as fixed', () => {
  const f = JSON.parse(readFileSync(new URL('../../styles/formats/one-shape.json', import.meta.url), 'utf8'));
  assert.equal(f.brandable.fixed[0].pattern, 'ui/one-shape');
});
