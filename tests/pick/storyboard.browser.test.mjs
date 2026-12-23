// The storyboard with options (`mm storyboard`): a board is checked row by row, every option is photographed finished in the piece's
// own style without touching the piece, and the choices become the story.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../../scripts/lib/browser.mjs';
import { newPiece } from '../../scripts/new.mjs';
import { storyboardPage } from '../../scripts/pick/page.mjs';
import { chosenStory, photographBoard, previewStory, readAnswer, readBoard } from '../../scripts/storyboard.mjs';

const scene = (text, position) => ({ layout: 'layouts/statement', duration: 2, position, beats: [{ at: 0, slot: 'headline', fx: 'entrances/rise', text }] });
const board = {
  scenes: [
    { id: 'hook', about: 'The opening', say: 'Hello.', options: [{ title: 'Calm', scene: scene('Hello', 'opening') }, { title: 'Loud', why: 'It is heard', scene: scene('HELLO', 'opening') }] },
    { id: 'end', about: 'The ending', options: [{ title: 'Only one', scene: { ...scene('Bye', 'outro'), beats: [{ ...scene('Bye').beats[0], cue: 'pop-in' }] } }] },
  ],
};

test('a board is checked row by row, and the fault names the row', () => {
  const rows = readBoard(board);
  assert.deepEqual(rows.map((r) => r.options.map((o) => o.id)), [['a', 'b'], ['a']]);
  const broken = (f) => { const b = structuredClone(board); f(b); return () => readBoard(b); };
  assert.throws(() => readBoard({}), /no scenes/);
  assert.throws(broken((b) => { b.scenes[1].id = 'hook'; }), /scene 2 needs an id of its own/);
  assert.throws(broken((b) => { b.scenes[0].options = Array(4).fill(b.scenes[0].options[0]); }), /one to 3 options/);
  assert.throws(broken((b) => { delete b.scenes[0].options[1].scene.duration; }), /scene 1, option 2: .*duration/);
});

test('every row is answered, by a choice or in words', () => {
  const rows = readBoard(board);
  assert.deepEqual(readAnswer({ picks: { hook: 'b', end: 'a' } }, rows), { picks: { hook: 'b', end: 'a' }, notes: {} });
  assert.deepEqual(readAnswer({ picks: { end: 'a' }, notes: { hook: ' a dog ' } }, rows), { picks: { hook: null, end: 'a' }, notes: { hook: 'a dog' } });
  assert.throws(() => readAnswer({ picks: { hook: 'b' } }, rows), /end: nothing chosen/);
  assert.throws(() => readAnswer({ picks: { hook: 'z', end: 'a' } }, rows), /no such option/);
});

test('the options are photographed in the piece\'s style, the piece is not touched, and the choices become its story', async () => {
  const at = mkdtempSync(join(ROOT, '.tmp-board-')), dir = join(at, 'piece');
  try {
    newPiece({ kind: 'film', style: 'editorial', id: 'board-test', dir });
    const before = readFileSync(join(dir, 'story.json'), 'utf8'), story = JSON.parse(before), rows = readBoard(board);
    assert.deepEqual(previewStory(story, rows).scenes.map((s) => [s.id, s.cut, s.position]), [['hook-a', 'transitions/hard-cut', undefined], ['hook-b', 'transitions/hard-cut', undefined], ['end-a', 'transitions/hard-cut', undefined]]);
    assert.equal(previewStory(story, rows).scenes[2].beats[0].cue, undefined, 'a picture is silent: a cue is not looked for');
    const { rows: shot } = await photographBoard(dir, story, rows, { format: '1x1' });
    const pictures = shot.flatMap((r) => r.options.map((o) => o.frames));
    assert.ok(pictures.every((f) => f.length === 3 && f.every((x) => x.startsWith('data:image/jpeg;base64,'))));
    assert.equal(new Set(pictures.map((f) => f[2])).size, 3, 'each option is its own picture');
    assert.equal(readFileSync(join(dir, 'story.json'), 'utf8'), before);
    assert.deepEqual(readdirSync(at), ['piece']);
    const style = JSON.parse(readFileSync(join(dir, 'style.json'), 'utf8'));
    const html = storyboardPage({ style, styleFile: join(dir, 'style.json'), title: 'A <b> board', rows: shot });
    assert.match(html, /A &lt;b&gt; board/);
    assert.doesNotMatch(html, /https?:\/\//);
    const made = chosenStory(story, rows, { hook: 'b', end: 'a' });
    assert.deepEqual(made.scenes.map((s) => [s.id, s.position, s.say, s.beats[0].text]), [['hook', 'opening', 'Hello.', 'HELLO'], ['end', 'outro', '', 'Bye']]);
    assert.equal(made.scenes[1].beats[0].cue, 'pop-in', 'the chosen story keeps its sounds');
    assert.equal(chosenStory(story, rows, { hook: null, end: 'a' }), null);
  } finally { rmSync(at, { recursive: true, force: true }); }
});
