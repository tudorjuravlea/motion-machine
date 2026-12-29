// Finished sounds and picture logos in a brand folder: `mm brand sound` takes a sound file as `brand font` takes a
// font (checked by its first bytes, its licence beside it, private-use without one), and `mm brand logo` takes a PNG,
// JPG or WebP too, kept as it is and without a one-colour copy.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { sheetData } from '../../scripts/brand-sheet.mjs';
import { soundsHtml } from '../../scripts/lib/brand-sheet-page.mjs';
import { mm, readJson, solidPng } from './cli-helpers.mjs';

const tmp = realpathSync(mkdtempSync(join(tmpdir(), 'mm-sounds-')));
after(() => rmSync(tmp, { recursive: true, force: true }));
const make = (name) => { const dir = join(tmp, name); const r = mm(['brand', 'init', dir]); assert.equal(r.status, 0, r.out); return dir; };
const write = (name, bytes) => { const f = join(tmp, name); writeFileSync(f, bytes); return f; };
const everything = (dir) => Object.fromEntries(readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name)).sort().map((f) => [f, readFileSync(f).toString('base64')]));
const wav = () => { const b = Buffer.alloc(60); b.write('RIFF', 0); b.writeUInt32LE(52, 4); b.write('WAVEfmt ', 8); return b; };
const WAV = write('My Jingle (final).wav', wav());
const list = (dir) => readJson(join(dir, 'sounds', 'sounds.json')).sounds;

test('a sound goes into sounds/ with its title, use and licence; a second one joins it; undo takes it out', () => {
  const dir = make('with-sounds');
  const licence = write('cc0.txt', 'Creative Commons Zero v1.0 Universal (CC0 1.0) Public Domain Dedication');
  const r = mm(['brand', 'sound', dir, WAV, '--title', 'Opening Jingle', '--use', 'opening', '--license', licence]);
  assert.equal(r.status, 0, r.out);
  assert.match(r.stdout, /CC0/);
  assert.deepEqual(list(dir), [{ file: 'sounds/opening-jingle.wav', title: 'Opening Jingle', use: 'opening', licence: 'CC0-1.0' }]);
  assert.deepEqual(readFileSync(join(dir, 'sounds/opening-jingle.wav')), wav());
  assert.equal(readFileSync(join(dir, 'sounds/opening-jingle.LICENSE.txt'), 'utf8'), readFileSync(licence, 'utf8'));
  const second = mm(['brand', 'sound', dir, WAV, '--title', 'Hold music', '--use', 'waiting']);
  assert.equal(second.status, 0, second.out);
  assert.match(second.stdout, /private-use/);
  assert.deepEqual(list(dir).map((s) => [s.title, s.licence]), [['Opening Jingle', 'CC0-1.0'], ['Hold music', 'private-use']]);
  assert.equal(mm(['brand', 'undo', dir]).status, 0);
  assert.deepEqual(list(dir).map((s) => s.title), ['Opening Jingle']);
  assert.ok(!existsSync(join(dir, 'sounds/hold-music.wav')));
});

test('the same title again replaces the sound, also in another format, and its old files go', () => {
  const dir = make('replaced');
  const licence = write('own.txt', 'All rights reserved, Acme');
  assert.equal(mm(['brand', 'sound', dir, WAV, '--title', 'End', '--use', 'closing', '--license', licence]).status, 0);
  const mp3 = write('end.mp3', Buffer.concat([Buffer.from('ID3'), Buffer.alloc(40)]));
  assert.equal(mm(['brand', 'sound', dir, mp3, '--title', 'End', '--use', 'other']).status, 0);
  assert.deepEqual(list(dir), [{ file: 'sounds/end.mp3', title: 'End', use: 'other', licence: 'private-use' }]);
  assert.ok(!existsSync(join(dir, 'sounds/end.wav')) && !existsSync(join(dir, 'sounds/end.LICENSE.txt')), 'the licence of the old file does not cover the new one');
});

test('a wrong file, title, use or licence stops the command and changes nothing', () => {
  const dir = make('refusals');
  const before = everything(dir);
  const fake = write('fake.wav', 'not a sound at all');
  const swapped = write('swapped.mp3', wav());
  for (const [args, say] of [
    [[fake, '--title', 'A', '--use', 'opening'], /first bytes/],
    [[swapped, '--title', 'A', '--use', 'opening'], /first bytes/],
    [[write('x.txt', 'x'), '--title', 'A', '--use', 'opening'], /wav.*mp3/],
    [[WAV, '--use', 'opening'], /--title/],
    [[WAV, '--title', '***', '--use', 'opening'], /--title/],
    [[WAV, '--title', 'A'], /opening, waiting, closing or other/],
    [[WAV, '--title', 'A', '--use', 'ringtone'], /opening, waiting, closing or other/],
    [[WAV, '--title', 'A', '--use', 'opening', '--license', join(tmp, 'gone.txt')], /licence file not found/],
    [[join(tmp, 'gone.wav'), '--title', 'A', '--use', 'opening'], /sound file not found/],
  ]) {
    const r = mm(['brand', 'sound', dir, ...args]);
    assert.equal(r.status, 2, `${args.join(' ')}: ${r.out}`);
    assert.match(r.out, say);
    assert.deepEqual(everything(dir), before);
  }
});

test('the review sheet lists the sounds, escaped, and does not play them', () => {
  const dir = make('sheet-sounds');
  assert.equal(mm(['brand', 'sound', dir, WAV, '--title', 'A <b>bold</b> start', '--use', 'opening']).status, 0);
  const data = sheetData(dir, readJson(join(dir, 'brand.json')), null);
  assert.equal(data.sounds.length, 1);
  const html = soundsHtml(data.sounds);
  assert.match(html, /A &lt;b&gt;bold&lt;\/b&gt; start/);
  assert.match(html, /opening/);
  assert.match(html, /private-use/);
  assert.doesNotMatch(html, /<audio|autoplay/);
  assert.equal(soundsHtml([]), '');
});

test('a picture logo is kept as it is, takes the place of the SVG one, and travels into a skill', () => {
  const dir = make('picture-logo');
  const svg = write('mark.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#D2491F"/></svg>');
  assert.equal(mm(['brand', 'logo', dir, svg]).status, 0);
  const png = write('Mark One.PNG', solidPng(20, 10, [10, 20, 30]));
  const r = mm(['brand', 'logo', dir, png]);
  assert.equal(r.status, 0, r.out);
  assert.match(r.stdout, /one-colour/);
  assert.deepEqual(readFileSync(join(dir, 'logo/logo.png')), readFileSync(png));
  assert.ok(!existsSync(join(dir, 'logo/logo.svg')) && !existsSync(join(dir, 'logo/logo-mono.svg')));
  assert.deepEqual(readJson(join(dir, 'sources/onboard.json')).logo, { file: 'logo/logo.png', mono: null, fills: {} });
  const skill = join(tmp, 'picture-skill');
  const s = mm(['skill', 'new', '--brand', join(dir, 'brand.json'), '--out', skill]);
  assert.equal(s.status, 0, s.out);
  assert.ok(existsSync(join(skill, 'logo/logo.png')));
  assert.match(readFileSync(join(skill, 'SKILL.md'), 'utf8'), /logo\/logo\.png/);
  assert.equal(mm(['brand', 'logo', dir, svg]).status, 0);
  assert.ok(!existsSync(join(dir, 'logo/logo.png')) && existsSync(join(dir, 'logo/logo.svg')));
});

test('a picture whose first bytes are not what its name says is refused', () => {
  const dir = make('fake-logo');
  const before = everything(dir);
  for (const name of ['a.png', 'a.jpg', 'a.webp']) {
    const r = mm(['brand', 'logo', dir, write(name, 'nothing of the kind')]);
    assert.equal(r.status, 2, r.out);
    assert.match(r.out, /first bytes/);
  }
  assert.match(mm(['brand', 'logo', dir, write('a.gif', 'GIF89a')]).out, /SVG, PNG, JPG or WebP/);
  assert.deepEqual(everything(dir), before);
});
