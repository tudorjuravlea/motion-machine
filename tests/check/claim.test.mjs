// W-CLAIM: a promise on screen needs a fact behind it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import wClaim, { claimsIn } from '../../scripts/check/W-CLAIM.mjs';

const story = (beats, more = {}) => ({ facts: [], cta: { text: 'Join us', url: '' }, scenes: [{ id: 'a', beats: beats.map((b) => ({ slot: 'headline', ...b })) }], ...more });
const run = (s) => wClaim({ story: s });

test('claims: superlatives, free, and figures with a share, a multiple, a plus or a price', () => {
  for (const [text, want] of [['The best bank app', ['best']], ['Free to join', ['Free']], ['Save 40 % today', ['40 %']], ['10,000+ makers', ['10,000+']], ['3x faster', ['3x']], ['From €20', ['€20']], ['We are #1', ['#1']], ['Cel mai bun curs, gratuit', ['Cel mai bun', 'gratuit']]]) assert.deepEqual(claimsIn(text), want, text);
});

test('no claim: plain figures, steps, dates, and a word inside another word', () => {
  for (const text of ['Step 1 of 3', '12 weeks', '24 December 2026', 'Free-form drawing, sugar-free', 'The freedom to choose', 'Bestow it', 'Room #12', '1080 x 1920 px', '']) assert.deepEqual(claimsIn(text), [], text);
});

test('an unbacked claim warns, on its scene and slot', async () => {
  const r = await run(story([{ text: 'The fastest way to save' }]));
  assert.equal(r.status, 'WARN');
  assert.equal(r.evidence.selector, '[data-scene="a"] [data-slot="headline"]');
  assert.match(r.evidence.reason, /"fastest"/);
});

test('a cited fact, or a fact that says the same figure, backs it', async () => {
  const facts = [{ id: 'f1', text: '30+ mentors every edition', source: 'the brand' }];
  assert.equal((await run(story([{ text: 'The fastest way', fact: 'f1' }], { facts }))).status, 'PASS');
  assert.equal((await run(story([{ text: '30+ mentors' }], { facts }))).status, 'PASS');
  assert.equal((await run(story([{ text: '130+ mentors' }], { facts }))).status, 'WARN', 'another figure is not the same fact');
});

test('the call to action is read too', async () => {
  const r = await run(story([{ text: 'Hello' }], { cta: { text: 'Try it free', url: '' } }));
  assert.equal(r.status, 'WARN');
  assert.equal(r.evidence.selector, 'cta');
});
