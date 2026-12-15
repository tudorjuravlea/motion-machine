// `mm post` on a work copy of the kit-smoke film with small stand-in exports (made here by ffmpeg, so no export is
// run): a folder per platform with the film in that platform's shape, the caption and the page; nothing written
// when a caption is over a limit or a shape is missing; a brand's post.json keeps posting off until enabled; a
// dubbed track is named in the caption; --open only opens (here: says what it would open).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { mm, readJson, workCopy } from './cli-helpers.mjs';

const W = workCopy('post');
const OUT = join(W.film, 'out');
const ID = 'kit-smoke-film';
after(() => W.cleanup());

function exportOf(format, size) {
  assert.equal(spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', `testsrc2=size=${size}:rate=30:duration=2`, '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', join(OUT, `${ID}-${format}.mp4`)]).status, 0);
}
before(() => { mkdirSync(OUT, { recursive: true }); exportOf('9x16', '90x160'); exportOf('1x1', '90x90'); });
const read = (...p) => readFileSync(join(OUT, ...p), 'utf8');

test('a folder per platform: the film in its shape, the caption with hashtags, a title for shorts, the page', () => {
  const r = mm(['post', W.film, '--to', 'reels,shorts,linkedin,stories', '--tags', '#motion, design']);
  assert.equal(r.status, 0, r.out);
  assert.match(r.out, /nothing was posted/);
  assert.deepEqual(readdirSync(join(OUT, 'post')).sort(), ['linkedin', 'post.json', 'reels', 'shorts', 'stories']);
  assert.deepEqual(readdirSync(join(OUT, 'post', 'reels')).sort(), ['caption.txt', `${ID}-reels.mp4`, 'post.md']);
  assert.equal(read('post', 'reels', 'caption.txt'), 'Only time moves things. Same t, same pixels. github.com/tudorjuravlea/motion-machine\n\n#motion #design\n');
  assert.equal(read('post', 'shorts', 'title.txt'), 'kit-smoke film: two scenes joined by a hard cut\n');
  assert.deepEqual(readdirSync(join(OUT, 'post', 'stories')).sort(), [`${ID}-stories.mp4`, 'post.md']);
  const doc = readJson(join(OUT, 'post', 'post.json'));
  assert.equal(doc.posted, false);
  assert.deepEqual(doc.platforms.map((p) => [p.platform, p.format, p.seconds]), [['reels', '9x16', 2], ['shorts', '9x16', 2], ['linkedin', '1x1', 2], ['stories', '9x16', 2]]);
  assert.match(r.out, /the story's "platform" is not set/);
  assert.match(read('post', 'reels', 'post.md'), /set it to "reels" \(or "all"\) and run mm check/);
  assert.equal(mm(['post', W.film, '--to', 'reels']).status, 0, 'a second run replaces its own folder');
});

test('nothing is written when a caption is over the limit, a shape is missing or the platform is unknown', () => {
  const out = join(W.dir, 'refused');
  const long = mm(['post', W.film, '--to', 'linkedin,reels', '--caption', 'x'.repeat(2300), '--out', out]);
  assert.equal(long.status, 2);
  assert.match(long.out, /nothing was written:\n {2}- the Instagram Reels caption is 2300 characters and the limit is 2200/);
  assert.ok(!existsSync(out));
  const copy = workCopy('post-wide');
  try {
    mkdirSync(join(copy.film, 'out'), { recursive: true });
    assert.equal(spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=size=160x90:rate=30:duration=1', '-pix_fmt', 'yuv420p', join(copy.film, 'out', `${ID}-16x9.mp4`)]).status, 0);
    const wide = mm(['post', copy.film, '--to', 'tiktok']);
    assert.equal(wide.status, 2);
    assert.match(wide.out, /TikTok takes 9x16 and this piece has exported 16x9/);
    const none = workCopy('post-none');
    try { assert.match(mm(['post', none.film, '--to', 'reels']).out, /no export in .*run `mm export/); } finally { none.cleanup(); }
  } finally { copy.cleanup(); }
  assert.match(mm(['post', W.film, '--to', 'reels,fax']).out, /--to takes reels, tiktok, shorts, stories, linkedin, not fax/);
  assert.equal(mm(['post', W.film]).status, 2);
  assert.match(mm(['post', W.deck, '--to', 'reels']).out, /mm post is for films/);
});

test('a brand\'s post.json keeps posting off until enabled, then gives its hashtags and footer', () => {
  const file = join(W.dir, 'post.json');
  writeFileSync(file, JSON.stringify({ enabled: false, tags: ['brand'], footer: 'More at example.org' }));
  const off = mm(['post', W.film, '--to', 'reels', '--defaults', file, '--out', join(W.dir, 'off')]);
  assert.equal(off.status, 2);
  assert.match(off.out, /posting is switched off for this brand: set "enabled" to true/);
  assert.ok(!existsSync(join(W.dir, 'off')));
  writeFileSync(file, JSON.stringify({ enabled: true, tags: ['brand'], footer: 'More at example.org' }));
  const on = mm(['post', W.film, '--to', 'reels', '--defaults', file, '--tags', 'launch,Brand', '--caption', 'One idea.', '--out', join(W.dir, 'on')]);
  assert.equal(on.status, 0, on.out);
  assert.equal(readFileSync(join(W.dir, 'on', 'reels', 'caption.txt'), 'utf8'), 'One idea.\n\nMore at example.org\n\n#brand #launch\n');
});

test('a dubbed voice is said in the caption and the page names the switch; --open only opens', () => {
  const copy = workCopy('post-dub');
  try {
    mkdirSync(join(copy.film, 'out'), { recursive: true });
    assert.equal(spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=size=90x160:rate=30:duration=1', '-pix_fmt', 'yuv420p', join(copy.film, 'out', `${ID}-9x16.mp4`)]).status, 0);
    const story = readJson(join(copy.film, 'story.json'));
    writeFileSync(join(copy.film, 'story.json'), JSON.stringify({ ...story, audio: { ...story.audio, track: 'assets/dub.en.ai-dubbed.wav' } }, null, 2));
    const r = mm(['post', copy.film, '--to', 'tiktok', '--caption', 'One idea.', '--open'], { env: { MM_NO_OPEN: '1' } });
    assert.equal(r.status, 0, r.out);
    assert.equal(readFileSync(join(copy.film, 'out', 'post', 'tiktok', 'caption.txt'), 'utf8'), 'One idea.\n\nAI dubbed.\n');
    assert.match(readFileSync(join(copy.film, 'out', 'post', 'tiktok', 'post.md'), 'utf8'), /On TikTok: switch on "AI-generated content"/);
    assert.match(r.out, /label it: AI dubbed/);
    assert.match(r.out, /would open .*post\/tiktok\n.*would open https:\/\/www\.tiktok\.com\/tiktokstudio\/upload/);
    assert.match(r.out, /story\.json changed after this export/);
  } finally { copy.cleanup(); }
});
