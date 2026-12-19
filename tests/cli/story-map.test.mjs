// The timed story map (scripts/lib/story-map.mjs) and `mm story map`: the four anchor maps, the length between and beyond them, a beat under a
// second left out, the scene `beat` field and a format part's beat copied onto its scenes, and the command (a length, a piece, --json, usage errors).
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, mm } from './cli-helpers.mjs';
import { buildPiece } from '../../scripts/format-build.mjs';
import { formatStory, patternIndex } from '../../scripts/lib/format.mjs';
import { validators } from '../../scripts/lib/validate.mjs';
import { BEATS, beatAt, storyMap, storyMapText } from '../../scripts/lib/story-map.mjs';

const windows = (len) => storyMap(len).beats.map((w) => `${w.beat} ${w.from}-${w.to}`);
const read = (p) => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));

test('the four anchor lengths give their maps', () => {
  assert.deepEqual(windows(15), ['hook 0-2.5', 'turn 2.5-8', 'payoff 8-12.5', 'action 12.5-15']);
  assert.deepEqual(windows(30), ['hook 0-3', 'stake 3-8', 'turn 8-14', 'proof 14-22', 'payoff 22-27', 'action 27-30']);
  assert.deepEqual(windows(60), ['hook 0-3', 'stake 3-10', 'turn 10-20', 'proof 20-40', 'payoff 40-52', 'action 52-60']);
  assert.deepEqual(windows(90), ['hook 0-4', 'stake 4-14', 'turn 14-28', 'proof 28-62', 'payoff 62-80', 'action 80-90']);
});

test('a length between two anchors is read between them; one beyond scales the nearest', () => {
  assert.deepEqual(windows(45), ['hook 0-3', 'stake 3-9', 'turn 9-17', 'proof 17-31', 'payoff 31-39.5', 'action 39.5-45']);
  assert.deepEqual(windows(120).slice(0, 2), ['hook 0-5.3', 'stake 5.3-18.7']);
  assert.deepEqual(windows(7.5), ['hook 0-1.3', 'turn 1.3-4', 'payoff 4-6.3', 'action 6.3-7.5']);
});

test('every map is contiguous from 0 to its length, to 0.1 s, with no window under a second', () => {
  for (let len = 3; len <= 140; len += 0.7) {
    const m = storyMap(len);
    assert.equal(m.beats[0].from, 0);
    assert.equal(m.beats.at(-1).to, m.length);
    m.beats.forEach((w, i) => {
      assert.ok(w.to - w.from >= 1 - 1e-9, `${len}: ${w.beat} ${w.from}-${w.to}`);
      assert.equal(Math.round(w.to * 10), w.to * 10);
      if (i) assert.equal(w.from, m.beats[i - 1].to);
      assert.ok(BEATS.includes(w.beat) && w.show && w.mistake);
    });
    assert.deepEqual(m.beats.map((w) => w.beat), BEATS.filter((b) => m.beats.some((w) => w.beat === b)), 'in order');
  }
});

test('a beat narrower than a second is left out and its time goes to the beat after it', () => {
  // 16 s: the stake would run 2.5 to 2.8, so the turn starts where the stake did
  assert.deepEqual(windows(16).slice(0, 2), ['hook 0-2.5', 'turn 2.5-8.4']);
  assert.throws(() => storyMap(0), /above 0/);
});

test('beatAt names the beat whose window holds the instant', () => {
  const m = storyMap(30);
  assert.equal(beatAt(m, 0), 'hook');
  assert.equal(beatAt(m, 3), 'stake');
  assert.equal(beatAt(m, 21.9), 'proof');
  assert.equal(beatAt(m, 30), 'action');
  assert.equal(beatAt(m, 99), 'action');
});

test('the text ends on one line that says it is a working model, and lists scenes beside the windows', () => {
  const text = storyMapText(storyMap(30), [{ id: 'a', start: 0, beat: 'hook' }, { id: 'b', start: 9, beat: 'proof' }]);
  assert.match(text.split('\n').at(-1), /^A working model: the windows are a starting point, not measured data\.$/);
  assert.match(text, /hook .*\ba\n/);
  assert.match(text, /turn .*\bb \[proof\]\n/);
});

test('mm story map --length prints the table; --json prints the map; a bad length or both arguments exit 2', () => {
  const r = mm(['story', 'map', '--length', '15']);
  assert.equal(r.status, 0, r.out);
  assert.match(r.stdout, /hook +0-2\.5 s +the claim, already moving/);
  assert.doesNotMatch(r.stdout, /^stake /m);
  const j = mm(['story', 'map', '--length', '45', '--json']);
  assert.equal(JSON.parse(j.stdout).beats.length, 6);
  for (const args of [['--length', 'abc'], ['--length', '0'], [], ['--length', '15', 'x'], ['--bogus']]) assert.equal(mm(['story', 'map', ...args]).status, 2, args.join(' '));
  assert.equal(mm(['story']).status, 2);
  assert.equal(mm(['story', 'map', '--help']).status, 0);
});

test('a scene may name its beat, and a format part gives it to the scenes it writes (a content scene may name another)', () => {
  const v = validators();
  const story = read('fixtures/kit-smoke/film/story.json');
  story.scenes[0].beat = 'hook';
  assert.ok(v.story(story), JSON.stringify(v.story.errors));
  story.scenes[0].beat = 'ending';
  assert.ok(!v.story(story));
  const format = read('fixtures/format/format.json'), content = read('fixtures/format/content.json');
  format.parts.claim.beat = 'hook';
  assert.ok(v.format(format), JSON.stringify(v.format.errors));
  content.scenes[1].beat = 'proof';
  assert.ok(v.formatContent(content), JSON.stringify(v.formatContent.errors));
  const { story: built } = formatStory({ format, content, id: 'fx', fps: 30, patterns: patternIndex() });
  assert.deepEqual(built.scenes.map((s) => s.beat), ['hook', 'proof', undefined]);
});

test('the shipped formats name their beats', () => {
  const beats = (name) => Object.fromEntries(Object.entries(read(`styles/formats/${name}.json`).parts).filter(([, p]) => p.beat).map(([k, p]) => [k, p.beat]));
  assert.deepEqual(beats('page-turn'), { open: 'hook', turn: 'turn', close: 'action' });
  assert.deepEqual(beats('night-pitch'), { open: 'hook', price: 'payoff', quote: 'proof', ask: 'action' });
  assert.deepEqual(beats('word-cut'), { open: 'hook', last: 'payoff' });
  assert.deepEqual(beats('call-clip'), {});
  assert.deepEqual(beats('plain-talk'), {});
  assert.match(mm(['format', 'show', 'night-pitch']).stdout, /ask: .*beat action/);
});

const REL = `.tmp-story-map-${process.pid}`;
before(async () => { await buildPiece({ format: 'fixtures/format/format.json', content: 'fixtures/format/content.json', style: 'editorial', id: `story-map-${process.pid}`, dir: REL, fps: 30 }); });
after(() => rmSync(join(ROOT, REL), { recursive: true, force: true }));

test('mm story map <piece> uses the piece\'s own length and lists the scenes that start in each window', () => {
  const file = join(ROOT, REL, 'story.json'), story = JSON.parse(readFileSync(file, 'utf8'));
  const plain = mm(['story', 'map', REL]);
  assert.equal(plain.status, 0, plain.out);
  assert.match(plain.stdout, /^A \d+(\.\d)? s film/);
  assert.doesNotMatch(plain.stdout, /scenes/, 'no scene names a beat: no scene column');
  story.scenes[0].beat = 'hook';
  story.scenes[1].beat = 'payoff';
  writeFileSync(file, JSON.stringify(story));
  const r = mm(['story', 'map', REL]);
  assert.equal(r.status, 0, r.out);
  assert.match(r.stdout, new RegExp(`hook .*\\b${story.scenes[0].id}\\b`));
  assert.equal(JSON.parse(mm(['story', 'map', REL, '--json']).stdout).scenes.length, story.scenes.length);
});
