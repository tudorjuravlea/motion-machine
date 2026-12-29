// Everything a brand names is inside its folder: its sound style (its own copy, with a record of where it came from),
// the pictures it gives generators, and in a skill the logo too. Nothing here needs a browser; the moved brand that is
// checked and heard is in brand-moved.test.mjs. No test names a shipped sound style: they read what is in styles/sound/.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { sheetData } from '../../scripts/brand-sheet.mjs';
import { mm, ROOT, readJson, solidPng } from './cli-helpers.mjs';
import { engineCopy, shippedStyles } from './engine-copy.mjs';

const tmp = realpathSync(mkdtempSync(join(tmpdir(), 'mm-style-')));
after(() => rmSync(tmp, { recursive: true, force: true }));
const sha = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');
const save = (file, value) => { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, JSON.stringify(value, null, 2)); return file; };
const everything = (dir) => Object.fromEntries(readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name)).sort().map((f) => [f.slice(dir.length), sha(f)]));
const ENGINE = readJson(join(ROOT, 'package.json')).version;
const STYLES = shippedStyles();
const NAME = STYLES[0];
const shipped = (name) => join(ROOT, 'styles', 'sound', `${name}.json`);

/** A brand half on disk, from paper, with the given changes; its folder holds a style of its own and two pictures with one name. */
function half(name, change) {
  const dir = join(tmp, name);
  save(join(dir, 'own', 'warm.json'), { ...readJson(shipped(NAME)), name: 'warm', description: 'a style of the brand\'s own' });
  for (const [d, rgb] of [['a', [200, 30, 30]], ['b', [30, 30, 200]]]) { mkdirSync(join(dir, d), { recursive: true }); writeFileSync(join(dir, d, 'ref.png'), solidPng(8, 8, rgb)); }
  const b = readJson(join(ROOT, 'styles', 'brands', 'paper.json'));
  change(b);
  return save(join(dir, 'half.json'), b);
}
/** A brand folder as the engine before this one made it: its brand.json names a shipped style and holds no copy. */
function oldBrand(name, profile = NAME) {
  const dir = join(tmp, name);
  assert.equal(mm(['brand', 'init', dir]).status, 0);
  save(join(dir, 'brand.json'), { ...readJson(join(dir, 'brand.json')), sound: { profile } });
  return dir;
}

test('at least one sound style ships', () => assert.ok(STYLES.length >= 1));

test('brand init copies a shipped style the half names, byte for byte, with where it came from', () => {
  const dir = join(tmp, 'init-shipped');
  const r = mm(['brand', 'init', dir, '--from', half('h1', (b) => { b.sound = { profile: NAME }; })]);
  assert.equal(r.status, 0, r.out);
  assert.equal(readJson(join(dir, 'brand.json')).sound.profile, 'sounds/style.json');
  assert.equal(sha(join(dir, 'sounds/style.json')), sha(shipped(NAME)));
  assert.deepEqual(readJson(join(dir, 'sounds/style.source.json')), { style: NAME, from: 'engine', engine: ENGINE, sha256: sha(shipped(NAME)) });
});

test('brand init copies a style and the reference pictures named by path; two pictures with one name both arrive', () => {
  const from = half('h2', (b) => { b.sound = { profile: 'own/warm.json' }; b.imagery = { style: 'quiet', references: ['a/ref.png', './b/ref.png'] }; });
  const dir = join(tmp, 'init-paths');
  assert.equal(mm(['brand', 'init', dir, '--from', from]).status, 0);
  const brand = readJson(join(dir, 'brand.json'));
  assert.equal(sha(resolve(dir, brand.sound.profile)), sha(join(dirname(from), 'own/warm.json')));
  assert.deepEqual(readJson(join(dir, 'sounds/style.source.json')), { style: 'warm', from: 'file', engine: null, sha256: sha(join(dirname(from), 'own/warm.json')) });
  assert.deepEqual(brand.imagery.references.map((p) => sha(resolve(dir, p))), ['a', 'b'].map((d) => sha(join(dirname(from), d, 'ref.png'))));
  for (const p of brand.imagery.references) assert.match(p, /^imagery\//);
});

test('brand init from a brand folder keeps the record of where its style came from', () => {
  const first = join(tmp, 'rec-first'), second = join(tmp, 'rec-second');
  assert.equal(mm(['brand', 'init', first, '--from', half('h3', (b) => { b.sound = { profile: NAME }; })]).status, 0);
  assert.equal(mm(['brand', 'init', second, '--from', join(first, 'brand.json')]).status, 0);
  assert.deepEqual(readJson(join(second, 'sounds/style.source.json')), readJson(join(first, 'sounds/style.source.json')));
});

test('a named file that is missing stops brand init and skill new before anything is written', () => {
  const cases = { style: (b) => { b.sound = { profile: 'gone/style.json' }; }, picture: (b) => { b.imagery = { style: 'quiet', references: ['a/ref.png', 'gone.png'] }; }, font: (b) => { b.type.mono.files[0].src = 'gone.woff2'; } };
  for (const [what, change] of Object.entries(cases)) {
    const from = half(`miss-${what}`, change);
    for (const args of [['brand', 'init', join(tmp, `out-${what}`), '--from', from], ['skill', 'new', '--brand', from, '--out', join(tmp, `skill-${what}`)]]) {
      const r = mm(args);
      assert.notEqual(r.status, 0, `${what}: ${r.out}`);
      assert.match(r.stderr, /gone/, what);
    }
    assert.ok(!existsSync(join(tmp, `out-${what}`)) && !existsSync(join(tmp, `skill-${what}`)), `${what}: nothing was made`);
  }
});

test('a style the engine does not have is refused with the styles there are', () => {
  const from = half('h4', (b) => { b.sound = { profile: 'no-such-style' }; });
  for (const args of [['brand', 'init', join(tmp, 'no-style'), '--from', from], ['skill', 'new', '--brand', from, '--out', join(tmp, 'no-style')], ['style', 'compose', '--brand', from, '--motion', 'calm', '--out', join(tmp, 'no-style', 'style.json')]]) {
    const r = mm(args);
    assert.notEqual(r.status, 0, args.join(' '));
    for (const s of ['no-such-style', ...STYLES]) assert.ok(r.stderr.includes(s), `${args[0]}: ${r.stderr}`);
    assert.ok(!existsSync(join(tmp, 'no-style')), args[0]);
  }
});

test('skill new carries the style, the pictures and the logo, and every path works from the skill alone, moved, with the brand gone', () => {
  const dir = join(tmp, 'skill-brand');
  assert.equal(mm(['brand', 'init', dir, '--from', half('h5', (b) => { b.sound = { profile: 'own/warm.json' }; b.imagery = { style: 'quiet', references: ['a/ref.png'] }; })]).status, 0);
  writeFileSync(join(tmp, 'l.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#B5451B"/></svg>');
  assert.equal(mm(['brand', 'logo', dir, join(tmp, 'l.svg')]).status, 0);
  const want = { style: sha(join(dir, 'sounds/style.json')), picture: sha(join(dir, 'imagery/ref.png')), logo: sha(join(dir, 'logo/logo.svg')), mono: sha(join(dir, 'logo/logo-mono.svg')) };
  const made = join(tmp, 'skill-made'), skill = join(tmp, 'elsewhere', 'skill');
  const r = mm(['skill', 'new', '--brand', join(dir, 'brand.json'), '--out', made]);
  assert.equal(r.status, 0, r.out);
  mkdirSync(dirname(skill)); renameSync(made, skill); rmSync(dir, { recursive: true });
  for (const f of ['style/style.json', 'style/brand.json']) {
    const s = readJson(join(skill, f));
    assert.equal(sha(resolve(skill, 'style', s.sound.profile)), want.style, f);
    assert.equal(sha(resolve(skill, 'style', s.imagery.references[0])), want.picture, f);
  }
  assert.equal(sha(join(skill, 'logo/logo.svg')), want.logo);
  assert.equal(sha(join(skill, 'logo/logo-mono.svg')), want.mono);
  assert.ok(existsSync(join(skill, 'sounds/style.source.json')));
  assert.match(readFileSync(join(skill, 'SKILL.md'), 'utf8'), /logo\/logo\.svg/);
  assert.equal(mm(['style', 'compose', '--brand', join(skill, 'style/brand.json'), '--motion', join(skill, 'style/motion.json'), '--out', join(tmp, 'from-skill', 'style.json')]).status, 0);
  assert.equal(sha(resolve(tmp, 'from-skill', readJson(join(tmp, 'from-skill', 'style.json')).sound.profile)), want.style);
});

test('skill new carries a style only the motion half names', () => {
  const motion = readJson(join(ROOT, 'styles', 'motion', 'calm.json'));
  const from = half('h6', () => {});
  const file = save(join(dirname(from), 'motion.json'), { ...motion, sound: { ...motion.sound, profile: 'own/warm.json' } });
  const skill = join(tmp, 'skill-motion');
  assert.equal(mm(['skill', 'new', '--brand', from, '--motion', file, '--out', skill]).status, 0);
  for (const f of ['style/style.json', 'style/motion.json']) assert.equal(sha(resolve(skill, 'style', readJson(join(skill, f)).sound.profile)), sha(join(dirname(from), 'own/warm.json')), f);
});

test('style compose writes the style path so it works from the composed file; mm new copies the style and the pictures into the piece', () => {
  const from = half('h7', (b) => { b.sound = { profile: './own/warm.json' }; b.imagery = { style: 'quiet', references: ['a/ref.png'] }; });
  const out = join(tmp, 'deep', 'er', 'style.json');
  assert.equal(mm(['style', 'compose', '--brand', from, '--motion', 'calm', '--out', out]).status, 0);
  assert.equal(resolve(dirname(out), readJson(out).sound.profile), join(dirname(from), 'own/warm.json'));
  const piece = join(ROOT, `.tmp-style-${process.pid}`);
  try {
    const r = mm(['new', '--kind', 'film', '--style', out, '--dir', piece, '--id', 'styled']);
    assert.equal(r.status, 0, r.out);
    const style = readJson(join(piece, 'style.json'));
    for (const p of [style.sound.profile, style.imagery.references[0]]) assert.match(p, /^assets\//);
    assert.equal(sha(join(piece, style.sound.profile)), sha(join(dirname(from), 'own/warm.json')));
    assert.equal(sha(join(piece, style.imagery.references[0])), sha(join(dirname(from), 'a/ref.png')));
  } finally { rmSync(piece, { recursive: true, force: true }); }
});

test('an older brand that only names a style composes as before, and gets its copy when a command changes it', () => {
  const dir = oldBrand('older');
  const out = join(tmp, 'older-out', 'style.json');
  assert.equal(mm(['style', 'compose', '--brand', join(dir, 'brand.json'), '--motion', 'calm', '--out', out]).status, 0);
  assert.equal(readJson(out).sound.profile, NAME);
  const before = everything(dir);
  assert.equal(mm(['brand', 'set', dir, 'accent=#123456']).status, 0);
  assert.equal(readJson(join(dir, 'brand.json')).sound.profile, 'sounds/style.json');
  assert.equal(sha(join(dir, 'sounds/style.json')), sha(shipped(NAME)));
  assert.equal(mm(['brand', 'undo', dir]).status, 0);
  const now = everything(dir);
  assert.equal(now['/brand.json'], before['/brand.json']);
  assert.ok(!('/sounds/style.json' in now), 'the copy goes with the undo');
});

test('a font and a logo give an older brand its copy too', () => {
  for (const [what, args] of [['font', [join(ROOT, 'styles/fonts/manrope/manrope-latin-400-normal.woff2'), '--family', 'Acme', '--role', 'text']], ['logo', [join(tmp, 'l.svg')]]]) {
    const dir = oldBrand(`older-${what}`);
    assert.equal(mm(['brand', what, dir, ...args]).status, 0, what);
    assert.equal(readJson(join(dir, 'brand.json')).sound.profile, 'sounds/style.json', what);
  }
});

test('an older brand whose style is gone: a command that changes it stops, says which there are and changes nothing; sound-style gets it out', () => {
  const dir = oldBrand('orphan', 'dropped-style');
  const before = everything(dir);
  const r = mm(['brand', 'set', dir, 'accent=#123456']);
  assert.equal(r.status, 2, r.out);
  for (const s of ['dropped-style', 'mm brand sound-style', ...STYLES]) assert.ok(r.stderr.includes(s), r.stderr);
  assert.deepEqual(everything(dir), before);
  assert.equal(mm(['brand', 'sound-style', dir, NAME]).status, 0);
  assert.equal(mm(['brand', 'set', dir, 'accent=#123456']).status, 0);
});

test('brand sound-style sets a style by name or from a file; an unknown name or a file that is not a style exits 2 and changes nothing', () => {
  const dir = join(tmp, 'setter');
  assert.equal(mm(['brand', 'init', dir]).status, 0);
  const none = mm(['brand', 'sound-style', dir]);
  assert.equal(none.status, 2, 'a brand with no style has none to renew');
  for (const s of STYLES) assert.ok(none.stderr.includes(s));
  assert.equal(mm(['brand', 'sound-style', dir, NAME]).status, 0);
  assert.equal(sha(join(dir, 'sounds/style.json')), sha(shipped(NAME)));
  const own = join(dirname(half('h8', () => {})), 'own/warm.json');
  assert.equal(mm(['brand', 'sound-style', dir, own]).status, 0);
  assert.equal(readJson(join(dir, 'sounds/style.source.json')).from, 'file');
  const before = everything(dir);
  for (const bad of ['no-such-style', save(join(tmp, 'bad.json'), { name: 'x' })]) assert.equal(mm(['brand', 'sound-style', dir, bad]).status, 2, bad);
  assert.equal(mm(['brand', 'sound-style', dir]).status, 2, 'a style from a file has no newer version');
  assert.deepEqual(everything(dir), before);
});

test('in another engine: a newer style is said and taken only when asked; a dropped one leaves the brand as it is', () => {
  const dir = join(tmp, 'travels');
  assert.equal(mm(['brand', 'init', dir]).status, 0);
  assert.equal(mm(['brand', 'sound-style', dir, NAME]).status, 0);
  const status = () => sheetData(dir, readJson(join(dir, 'brand.json')), null).sound;
  assert.equal(status().style, NAME);
  assert.equal(status().newer, false);
  const again = mm(['brand', 'sound-style', dir]);
  assert.equal(again.status, 0);
  assert.match(again.stdout, /already/);

  const engine = engineCopy(join(tmp, 'engine'));
  const theirs = join(engine.dir, 'styles', 'sound', `${NAME}.json`);
  const json = readJson(theirs);
  save(theirs, { ...json, description: 'a newer version of it' });
  const mine = sha(join(dir, 'sounds/style.json'));
  assert.equal(engine.mm(['brand', 'set', dir, 'accent=#123456']).status, 0);
  assert.equal(sha(join(dir, 'sounds/style.json')), mine, 'nothing changes by itself');
  const take = engine.mm(['brand', 'sound-style', dir]);
  assert.equal(take.status, 0, take.out);
  assert.equal(sha(join(dir, 'sounds/style.json')), sha(theirs));
  assert.equal(status().newer, true, 'this engine now has another version than the one the brand took');

  renameSync(theirs, join(dirname(theirs), 'renamed-style.json'));
  save(join(dirname(theirs), 'renamed-style.json'), { ...json, name: 'renamed-style' });
  const own = sha(join(dir, 'sounds/style.json'));
  assert.equal(engine.mm(['style', 'compose', '--brand', join(dir, 'brand.json'), '--motion', 'calm', '--out', join(tmp, 'travel-out', 'style.json')]).status, 0);
  assert.equal(engine.mm(['brand', 'set', dir, 'accent=#654321']).status, 0);
  const gone = engine.mm(['brand', 'sound-style', dir]);
  assert.equal(gone.status, 2);
  assert.match(gone.stderr, /renamed-style/);
  assert.equal(sha(join(dir, 'sounds/style.json')), own);
  assert.ok(!engine.mm(['sound-listen', '--help']).out.includes(`--profile ${NAME}`), 'no help text offers a style that is gone');
});

test('the review page names the sound style, and says when the engine has a newer one', async () => {
  const { soundHtml } = await import('../../scripts/lib/brand-sheet-page.mjs');
  const base = { style: 'warm <b>', from: 'engine', engine: '1.0.0', newer: false, gone: false, own: true };
  assert.ok(!/newer/.test(soundHtml({ folder: '/b', sound: base })));
  assert.ok(soundHtml({ folder: '/b', sound: base }).includes('warm &lt;b&gt;'));
  const said = soundHtml({ folder: '/b', sound: { ...base, newer: true } });
  assert.match(said, /newer/);
  assert.ok(said.includes('mm brand sound-style'));
  assert.equal(soundHtml({ folder: '/b', sound: null }), '');
});

