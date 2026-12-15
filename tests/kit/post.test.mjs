// The pure half of `mm post`: hashtags cleaned, what counts as generated or dubbed, the caption as pasted with its
// limits per platform, the shape picked from the exported ones, and the page a person reads before posting.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLATFORMS, captionFor, pickFormat, postMd, syntheticOf, tagsOf } from '../../scripts/lib/post.mjs';

test('the platforms are the five the vertical-band check knows, each with its shapes and limits', () => {
  assert.deepEqual(Object.keys(PLATFORMS), ['reels', 'tiktok', 'shorts', 'stories', 'linkedin']);
  for (const p of Object.values(PLATFORMS)) { assert.ok(p.name && p.formats.length && p.maxS > 0); assert.ok(p.page === null || p.page.startsWith('https://')); }
  assert.equal(PLATFORMS.stories.page, null, 'a story is posted from the phone');
});

test('hashtags: no #, no spaces or punctuation, once each whatever the case, diacritics kept', () => {
  assert.deepEqual(tagsOf('#design, Product-Design  design #știință'), ['design', 'ProductDesign', 'știință']);
  assert.deepEqual(tagsOf(['#a b', '', '##', 'A_1']), ['ab', 'A_1']);
  assert.deepEqual(tagsOf(null), []);
});

test('generated media and a dubbed voice are found from the records and the track\'s name', () => {
  assert.deepEqual(syntheticOf({}), []);
  assert.deepEqual(syntheticOf({ generated: 'elevenlabs/v3 (voice)' }).map((s) => s.say), ['Made with AI-generated media']);
  assert.deepEqual(syntheticOf({ track: 'assets/dub.en.ai-dubbed.wav' }).map((s) => s.kind), ['ai-dubbed']);
  assert.deepEqual(syntheticOf({ track: 'assets/dub.dubbed.wav' }).map((s) => s.say), ['Dubbed']);
  assert.deepEqual(syntheticOf({ track: 'assets/voice.wav' }), []);
});

test('the caption: words, footer, credits, what is generated, hashtags, a blank line between', () => {
  const c = captionFor('reels', { caption: 'One idea.', footer: 'More at example.org', credits: ['Photo by A, CC BY 4.0'], tags: ['design', 'ux'], synthetic: syntheticOf({ track: 'x.ai-dubbed.wav' }) });
  assert.equal(c.text, 'One idea.\n\nMore at example.org\n\nCredits: Photo by A, CC BY 4.0\n\nAI dubbed.\n\n#design #ux');
  assert.deepEqual(c.problems, []);
  assert.equal(c.title, null);
});

test('a caption over the limit, too many hashtags or a missing or long title are problems; many hashtags are a note', () => {
  assert.match(captionFor('reels', { caption: 'x'.repeat(2201) }).problems[0], /2201 characters and the limit is 2200: shorten it by 1/);
  assert.match(captionFor('shorts', { caption: 'a', title: 'T', tags: Array.from({ length: 16 }, (_, i) => `t${i}`) }).problems[0], /16 hashtags and YouTube Shorts takes 15/);
  assert.match(captionFor('shorts', { caption: 'a' }).problems[0], /needs a title/);
  assert.match(captionFor('shorts', { caption: 'a', title: 't'.repeat(101) }).problems[0], /101 characters and the limit is 100/);
  assert.equal(captionFor('shorts', { caption: 'a', title: ' My  film ' }).title, 'My film');
  const many = captionFor('tiktok', { caption: 'a', tags: ['a', 'b', 'c', 'd', 'e', 'f'] });
  assert.deepEqual(many.problems, []);
  assert.match(many.notes[0], /6 hashtags/);
});

test('a story has no caption and takes no hashtags', () => {
  const c = captionFor('stories', { caption: 'One idea.', tags: ['a'] });
  assert.equal(c.text, '');
  assert.match(c.notes[0], /no caption/);
});

test('the shape: the platform\'s best one among those exported, or none', () => {
  assert.equal(pickFormat('reels', ['16x9', '9x16']), '9x16');
  assert.equal(pickFormat('linkedin', ['16x9', '1x1']), '1x1');
  assert.equal(pickFormat('linkedin', ['16x9']), '16x9');
  assert.equal(pickFormat('tiktok', ['16x9', '1x1']), null);
});

test('the page says nothing was posted, what goes where, and how to label generated media', () => {
  const base = { file: 'f-reels.mp4', format: '9x16', seconds: 12.5, caption: 'One idea.', title: null, notes: ['look here'] };
  const plain = postMd({ platform: 'reels', ...base });
  assert.match(plain, /Nothing has been posted/);
  assert.match(plain, /`f-reels\.mp4` \(9x16, 12\.5 s\)/);
  assert.match(plain, /show no generated picture/);
  assert.match(plain, /- look here/);
  const synthetic = syntheticOf({ track: 'x.ai-dubbed.wav' });
  assert.match(postMd({ platform: 'reels', ...base, synthetic }), /On Instagram Reels: switch on the AI label/);
  assert.match(postMd({ platform: 'linkedin', ...base, synthetic }), /no switch for this: the caption says it/);
  assert.match(postMd({ platform: 'stories', ...base, caption: '' }), /the phone app/);
});
