// Music under a voice (SPEC §9): `audio.music` { track, gain?, from? } is mixed under a voice track for the film's length, ducked while
// words are spoken (the same duck as the synthesised bed), faded in over 0.3 s and out over the last 1.0 s, never louder than the voice;
// a piece without it mixes to the same bytes as before. The voice here is tone bursts with a words file, the music one steady chord.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { OUT, ROOT, ensurePiece, variant } from '../../fixtures/sound/setup.mjs';
import { buildSound, loadGrid } from '../../scripts/sound.mjs';
import { decodeStereo } from '../../scripts/lib/audio-decode.mjs';

const SR = 48000;
const LIB = join(ROOT, 'patterns');
before(async () => { await ensurePiece(); });

const wavOf = (x) => {
  const b = Buffer.alloc(44 + x.length * 4);
  b.write('RIFF', 0); b.writeUInt32LE(36 + x.length * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(3, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(32, 34); b.write('data', 36); b.writeUInt32LE(x.length * 4, 40);
  x.forEach((v, i) => b.writeFloatLE(v, 44 + i * 4));
  return b;
};
const WORDS = [{ text: 'one', start: 1.0, end: 1.6 }, { text: 'two', start: 1.7, end: 2.3 }, { text: 'three', start: 4.0, end: 4.6 }];
function inputs() {
  mkdirSync(OUT, { recursive: true });
  const voice = new Float32Array(8 * SR), music = new Float32Array(8 * SR);
  for (const w of WORDS) for (let i = Math.round(w.start * SR); i < Math.round(w.end * SR); i++) { const t = i / SR; voice[i] = 0.2 * (Math.sin(2 * Math.PI * 500 * t) + 0.6 * Math.sin(2 * Math.PI * 1500 * t)); }
  for (let i = 0; i < music.length; i++) { const t = i / SR; music[i] = 0.25 * (Math.sin(2 * Math.PI * 220 * t) + 0.7 * Math.sin(2 * Math.PI * 330 * t)); }
  const v = join(OUT, 'mv-voice.wav'), m = join(OUT, 'mv-music.wav');
  writeFileSync(v, wavOf(voice)); writeFileSync(m, wavOf(music));
  writeFileSync(join(OUT, 'mv-voice.words.json'), JSON.stringify(WORDS));
  return { v, m };
}
const rel = (dir, file) => relative(dir, file).split('\\').join('/');
async function build(name, { music, voice = true } = {}) {
  const { v, m } = inputs();
  const dir = await variant(name, { cues: [null, null, null, null], track: v, beats: null, story: {} });
  if (music) {
    const story = JSON.parse(readFileSync(join(dir, 'story.json'), 'utf8'));
    story.audio.music = { track: rel(dir, m), ...music };
    writeFileSync(join(dir, 'story.json'), `${JSON.stringify(story, null, 2)}\n`);
  }
  return { dir, res: await buildSound(dir, { patterns: LIB }), voice: v };
}
const stem = async (dir, name) => (await decodeStereo(join(dir, 'out', 'stems', `${name}.wav`), SR))[0];
const rms = (x, a, b) => { let s = 0; const i0 = Math.round(a * SR), i1 = Math.round(b * SR); for (let i = i0; i < i1; i++) s += x[i] * x[i]; return Math.sqrt(s / (i1 - i0)); };
const db = (v) => 20 * Math.log10(v);
/** The amplitude of one frequency in a window (Goertzel), so the music is told from the voice by its own pitch. */
function at(x, hz, a, b) {
  const i0 = Math.round(a * SR), n = Math.round((b - a) * SR), w = 2 * Math.PI * hz / SR, k = 2 * Math.cos(w);
  let s1 = 0, s2 = 0;
  for (let i = 0; i < n; i++) { const s = x[i0 + i] + k * s1 - s2; s2 = s1; s1 = s; }
  return Math.sqrt(s1 * s1 + s2 * s2 - k * s1 * s2) * 2 / n;
}

test('a piece without audio.music mixes to the same bytes as before the music existed', async (t) => {
  const BASELINE = { ffmpeg: 'ffmpeg version 9.0.2 Copyright (c) 2000-2026 the FFmpeg developers', sha256: '100ddbfd76af0fa0a5cb5741f0e161e108e65ab34f08a22fd4ac6f3978477e97' };   // taken before audio.music was built
  const ff = spawnSync('ffmpeg', ['-version'], { encoding: 'utf8' }).stdout.split('\n')[0];
  const { dir } = await build('mv-plain');
  const hash = createHash('sha256').update(readFileSync(join(dir, 'out', 'mix.wav'))).digest('hex');
  if (ff !== BASELINE.ffmpeg) return t.skip(`the stored hash was taken with ${BASELINE.ffmpeg}; this machine has ${ff}`);
  assert.equal(hash, BASELINE.sha256);
});

test('the music sits under the voice: audible in a gap, ducked by the duck depth while a word is spoken', async () => {
  const { dir } = await build('mv-music', { music: { gain: -12 } });
  const mix = (await decodeStereo(join(dir, 'out', 'mix.wav'), SR))[0], music = await stem(dir, 'music');
  const gap = at(mix, 220, 2.8, 3.8), word = at(mix, 220, 4.1, 4.5);
  assert.ok(gap > 0.002, `the music is heard in the gap: ${gap}`);
  assert.ok(db(gap / word) > 6, `lower while a word is spoken: ${db(gap / word)} dB between the gap and the word`);
  assert.ok(Math.abs(db(rms(music, 4.1, 4.5) / rms(music, 3.0, 3.6)) + 9) <= 1.2, `the duck is the normal depth, -9 dB: ${db(rms(music, 4.1, 4.5) / rms(music, 3.0, 3.6))}`);
  const j = JSON.parse(readFileSync(join(dir, 'out', 'cues.json'), 'utf8'));
  assert.equal(j.mix.music.track.endsWith('mv-music.wav'), true);
  assert.equal(j.mix.music.gainDb, -12);
  assert.equal(j.mix.duck.name, 'normal');
});

test('the music fades in over 0.3 s and out over the last 1.0 s', async () => {
  const { dir } = await build('mv-fades', { music: {} });
  const music = await stem(dir, 'music');
  assert.ok(Math.abs(music[0]) < 1e-3, 'it starts from silence');
  assert.ok(db(rms(music, 0.02, 0.06) / rms(music, 0.5, 0.9)) < -12, `faded in: ${db(rms(music, 0.02, 0.06) / rms(music, 0.5, 0.9))} dB`);
  assert.ok(db(rms(music, 0.0, 0.3) / rms(music, 0.3, 0.6)) < -3, 'still rising inside the 0.3 s');
  const end = music.length / SR;
  assert.ok(end > 5 && end < 8, `the film is ${end} s`);
  assert.ok(db(rms(music, end - 0.1, end - 0.05) / rms(music, 3.0, 3.4)) < -20, `faded out: ${db(rms(music, end - 0.1, end - 0.05) / rms(music, 3.0, 3.4))} dB`);
  assert.ok(Math.abs(rms(music, end - 1.1, end - 1.0) / rms(music, 3.0, 3.1) - 1) < 0.1, 'full until the last second');
  assert.ok(Math.abs(music[music.length - 1]) < 1e-3, 'it ends in silence');
});

test('the music is never louder than the voice, whatever gain it asks for, and `from` starts it later in its file', async () => {
  const { dir, voice } = await build('mv-loud', { music: { gain: 0 } });
  const music = await stem(dir, 'music'), [v] = await decodeStereo(voice, SR);
  const peak = (x) => x.reduce((m, y) => Math.max(m, Math.abs(y)), 0);
  assert.ok(peak(music) <= peak(v) + 1e-6, `music peak ${peak(music)} against voice peak ${peak(v)}`);
  const j = JSON.parse(readFileSync(join(dir, 'out', 'cues.json'), 'utf8'));
  assert.ok(j.mix.music.gainDb <= 0);
  const { dir: later } = await build('mv-from', { music: { from: 2 } });
  assert.equal(JSON.parse(readFileSync(join(later, 'out', 'cues.json'), 'utf8')).mix.music.from, 2);
});

test('audio.music on a track that is not a voice, or with no track, is refused with the reason', async () => {
  const { m } = inputs();
  const dir = await variant('mv-notvoice', { cues: [null, null, null, null], track: m, beats: null });
  const story = JSON.parse(readFileSync(join(dir, 'story.json'), 'utf8'));
  story.audio.music = { track: rel(dir, m) };
  writeFileSync(join(dir, 'story.json'), `${JSON.stringify(story, null, 2)}\n`);
  await assert.rejects(() => buildSound(dir, { patterns: LIB }), /audio\.music.*voice.*words/);
});

test('with audio.music.from the beat grid describes the music file: the film starts that far into it', () => {
  const dir = join(OUT, 'mv-grid');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'beats.json'), JSON.stringify({ beats: [0.5, 1, 1.5, 2, 2.5] }));
  assert.deepEqual(loadGrid(dir, { audio: { beats: 'beats.json', music: { track: 'm.wav', from: 1 } } }).beats, [0, 0.5, 1, 1.5]);
  assert.deepEqual(loadGrid(dir, { audio: { beats: 'beats.json' } }).beats, [0.5, 1, 1.5, 2, 2.5]);
});
