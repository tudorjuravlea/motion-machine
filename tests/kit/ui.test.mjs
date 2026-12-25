// The authored-UI core: the clock, the script of steps, cursor travel and the press. All pure.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { elapsed, timeline, travelS, cursorAt, pressAt, shownOf, cutAt, leaderRoute, lengthOf, FEEL, feel, swapAt, keysAt } from '../../runtime/kit/ui.js';
import { spreadKinds, cutFiller } from '../../patterns/ui/bento/pattern.js';
import { keyframes } from '../../scripts/check/W-DEAD.mjs';
import { paceWindows } from '../../scripts/check/W-PACE.mjs';

test('elapsed is the seconds since the beat, and the whole beat at a rest or in a deck', () => {
  assert.equal(elapsed(0.4, { u: 1.5, d: 6 }), 1.5);
  assert.equal(elapsed(1, { u: 1.5, d: 6 }), 6, 'a finished element is finished, whatever u says');
  assert.equal(elapsed(0.4, { u: Infinity, d: 6 }), 6);
  assert.equal(elapsed(0.4, { u: 9, d: 6 }), 6);
  assert.equal(elapsed(0, { u: -1, d: 6 }), 0);
});

test('a timeline runs its steps in order, and each reads 0 to 1 over its own span', () => {
  const tl = timeline([['open', 0.4], ['type', 1], ['send', 0.2]]);
  assert.ok(Math.abs(tl.total - 1.6) < 1e-9);
  assert.equal(tl.at('open', 0), 0);
  assert.equal(tl.at('open', 0.2), 0.5);
  assert.equal(tl.at('type', 0.2), 0, 'not started');
  assert.equal(tl.at('type', 0.9), 0.5);
  assert.equal(tl.at('send', 5), 1, 'held once done');
  assert.throws(() => tl.at('nope', 1), /unknown step/);
});

test('a step may overlap the one before it, and may be spaced from it', () => {
  const tl = timeline([['a', 1], ['b', 1, { after: -0.25 }], ['c', 1, { after: 0.5 }]]);
  assert.equal(tl.start('b'), 0.75);
  assert.equal(tl.start('c'), 2.25);
  assert.equal(tl.total, 3.25);
});

test('cursor travel is timed by distance and clamped, in the frame of the type size', () => {
  assert.equal(travelS(0), 0.3);
  assert.ok(Math.abs(travelS(200) - 0.44) < 1e-9);
  assert.equal(travelS(5000), 0.65);
  assert.ok(Math.abs(travelS(400, 2) - 0.44) < 1e-9, 'twice the type size, twice the pixels for the same time');
});

test('the cursor rests at each stop, travels on a bow between them, and is pure', () => {
  const path = [{ x: 0, y: 0, at: 0 }, { x: 100, y: 0, at: 1 }, { x: 100, y: 100, at: 3 }];
  assert.deepEqual(cursorAt(-1, path), { x: 0, y: 0 });
  const startMove = 1 - travelS(100);
  assert.deepEqual(cursorAt(startMove - 0.01, path), { x: 0, y: 0 }, 'still until it has to leave');
  const mid = cursorAt(1 - travelS(100) / 2, path);
  assert.ok(mid.x > 40 && mid.x < 60);
  assert.ok(Math.abs(mid.y) > 1, 'a hand bows, it does not rule a line');
  assert.ok(Math.abs(mid.y) <= 8 + 1e-9, 'the bow is 8% of the distance at most');
  assert.deepEqual(cursorAt(1, path), { x: 100, y: 0 }, 'it is on the stop at the stop\'s time');
  assert.deepEqual(cursorAt(9, path), { x: 100, y: 100 });
  assert.deepEqual(cursorAt(1.7, path), cursorAt(1.7, path));
});

test('a press dips and comes back, and a press that has not come is 1', () => {
  assert.equal(pressAt(0.9, 1), 1);
  assert.ok(Math.abs(pressAt(1.08, 1) - 0.9) < 1e-9);
  assert.ok(Math.abs(pressAt(1.12, 1) - 0.9) < 1e-9, 'it holds a moment');
  assert.equal(pressAt(1.5, 1), 1);
});

test('shownOf reveals n items in turn across a window, each with its own short fade', () => {
  const at = (t, i) => shownOf(t, i, 4, { start: 1, span: 2, fade: 0.2 });
  assert.equal(at(0.5, 0), 0);
  assert.equal(at(3.5, 3), 1);
  assert.ok(at(1.1, 0) > at(1.1, 1));
  assert.equal(at(3, 3), 1, 'the last item is whole when the window ends');
});

test('a story inside one beat is not dead air: its steps count as change', () => {
  const schedule = { duration: 10, events: [{ t: 0, kind: 'arrive' }, { t: 3, kind: 'step' }, { t: 6, kind: 'step' }] };
  assert.deepEqual(keyframes(schedule), [0, 3, 6, 10]);
  assert.equal(paceWindows(schedule)[0].count, 3);
});

test('leaderRoute arrives along the line it left on and stops short of its target', () => {
  const r = leaderRoute({ x: 300, y: 40 }, { x: 100, y: 120 }, 6);
  assert.deepEqual(r[0], { x: 300, y: 40 });
  assert.deepEqual(r.at(-1), { x: 106, y: 120 });
  assert.equal(r.at(-2).y, 120, 'the last leg is level, so it meets the target\'s facing edge square on');
  assert.deepEqual(leaderRoute({ x: 0, y: 50 }, { x: 80, y: 50 }, 5), [{ x: 0, y: 50 }, { x: 75, y: 50 }], 'level ends need no turn');
});

test('cutAt gives the first part of a route, so a dashed line reveals without its dashes stretching', () => {
  const r = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }];
  assert.equal(lengthOf(r), 20);
  assert.deepEqual(cutAt(r, 5), [{ x: 0, y: 0 }, { x: 5, y: 0 }]);
  assert.deepEqual(cutAt(r, 15), [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 5 }]);
  assert.deepEqual(cutAt(r, 99), r);
  assert.deepEqual(cutAt(r, 0), [{ x: 0, y: 0 }]);
});

const kinds = (x) => [...x].map((kind, id) => ({ kind, id }));
const spelled = (a) => a.map((t) => t.kind).join('');

test('spreadKinds keeps a spread order, parts neighbours of a kind, keeps the lead and drops nothing', () => {
  assert.equal(spelled(spreadKinds(kinds('abcab'))), 'abcab');
  assert.equal(spelled(spreadKinds(kinds('abbc'))), 'abcb');
  assert.equal(spelled(spreadKinds(kinds('abcc'))), 'acbc');
  assert.equal(spelled(spreadKinds(kinds('acc'))), 'acc', 'no order parts them, so it stays');
  assert.equal(spreadKinds(kinds('abbbcc')).length, 6);
});

test('cutFiller cuts only filler, only a third or more of the grid, and only where room is short', () => {
  const tiles = (...k) => k.map((kind) => ({ kind }));
  assert.equal(cutFiller(tiles('figure', 'filler', 'bars', 'filler', 'chip', 'list'), '9x16').length, 4);
  assert.equal(cutFiller(tiles('figure', 'filler', 'bars', 'chip'), '9x16').length, 4, 'one of four is under a third');
  assert.equal(cutFiller(tiles('figure', 'filler', 'bars', 'filler'), '16x9').length, 4);
});

test('each job has its spring: it ends on its place, the calm one never goes past it', () => {
  for (const job of Object.keys(FEEL)) {
    assert.equal(feel(0, job), 0);
    assert.ok(Math.abs(feel(3, job) - 1) < 0.005, `${job} settles`);
    for (let t = 0; t < 2; t += 0.01) assert.ok(feel(t, job, true) <= 1 + 1e-9, `${job} calm goes past at ${t}`);
  }
  const past = (job) => Math.max(...Array.from({ length: 200 }, (_, i) => feel(i / 100, job))) - 1;
  assert.ok(past('track') < 0.01, 'a part under a finger does not swing');
  assert.ok(past('pop') > past('land') && past('land') > past('panel'), 'the smaller the part, the livelier');
  assert.ok(feel(0.12, 'lead') > feel(0.12, 'trail') + 0.2, 'the front edge is well ahead, so the shape stretches');
});

test('two states cross: neither is cut, and they are never both plain to read', () => {
  assert.deepEqual(swapAt(0), { out: 1, in: 0 });
  assert.deepEqual(swapAt(9), { out: 0, in: 1 });
  let before = swapAt(0);
  for (let t = 0; t <= 0.3; t += 1 / 60) {
    const s = swapAt(t);
    assert.ok(Math.abs(s.out - before.out) < 0.5 && Math.abs(s.in - before.in) < 0.5, 'no jump from frame to frame');
    assert.ok(Math.min(s.out, s.in) < 0.2);
    before = s;
  }
});

test('a cue on an interface beat sounds at each press and answer, and once as the component arrives', async () => {
  const load = async (n) => (await import(`../../patterns/ui/${n}/pattern.js`)).default;
  const [widget, handoff, formFix] = await Promise.all(['widget', 'handoff', 'form-fix'].map(load));
  const times = (m, prm = {}, of = undefined) => m.contactsOf(prm).filter((c) => c.cue === of && c.variant !== 'window').map((c) => c.t);   // a press takes the beat's own cue
  assert.deepEqual(times(widget, { kind: 'plan' }), [1.4]);
  assert.deepEqual(times(widget, { kind: 'confirm' }), [1.1]);
  assert.deepEqual(times(widget, { kind: 'wallet' }), [2]);
  for (const kind of ['confirm', 'submit', 'copy', 'code', 'streak']) assert.equal(times(widget, { kind, label: '12' }, 'check').length, 1, `${kind}: its checkmark is heard`);
  assert.equal(times(widget, { kind: 'wallet', rows: 'a|b|c' }, 'slide').length, 3, 'the cards rising and the one taken are heard');
  const code = times(widget, { kind: 'code', label: '12 34 56' }, 'key-desktop');
  assert.equal(times(widget, { kind: 'code', label: '123456', keyboard: 'phone' }, 'key-phone').length, 6);
  assert.equal(code.length, 6, 'one sound a digit, the spaces are not digits');
  assert.ok(Math.abs(code[0] - 0.7) < 1e-9 && Math.abs(code[5] - 1.8) < 1e-9);
  assert.equal(times(formFix).length, 2);
  assert.deepEqual([times(handoff).length, times(handoff, {}, 'slide').length, times(handoff, {}, 'pop-in').length], [1, 1, 1], 'pressed, on its way, landed');
});

test('typing is heard key by key, and every press; where nothing is pressed no press is heard', async () => {
  const load = async (n) => (await import(`../../patterns/ui/${n}/pattern.js`)).default;
  const said = {
    'form-fix': { wrong: 'BETA12', right: 'BETA2026' }, answer: { ask: 'When can we ship?', sources: 'Plan' }, 'table-edit': { to: 3000 }, presence: { typed: 'Agreed' }, cascade: {},
    component: { kind: 'menu', steps: '0.8 open\n1.4 highlight 1\n2.7 press 1' }, status: {}, exchange: {}, skeleton: { rows: 'a|b' }, bento: { tiles: 'chip:Plan:Pro|filler' }, annotate: { notes: '0:x|1:y' },
  };
  const count = {};
  for (const [n, prm] of Object.entries(said)) {
    const c = (await load(n)).contactsOf(prm);
    count[n] = [c.filter((x) => !x.cue).length, c.filter((x) => x.cue === 'key-desktop').length];
    assert.deepEqual(c.map((x) => x.n), c.map((_, i) => i), n);
    c.slice(1).forEach((x, i) => assert.ok(x.t > c[i].t, `${n}: in time order`));
    for (const cue of ['key-desktop', 'pop-in', 'slide']) { const t = c.filter((x) => x.cue === cue).map((x) => x.t); t.slice(1).forEach((x, i) => assert.ok(x - t[i] >= 0.045, `${n}: ${cue} not faster than its cooldown`)); }
  }
  assert.deepEqual(count, { 'form-fix': [2, 12], answer: [1, 9], 'table-edit': [2, 5], presence: [2, 6], cascade: [1, 0], component: [2, 0], status: [0, 0], exchange: [0, 0], skeleton: [0, 0], bento: [0, 0], annotate: [0, 0] });
  const [k] = keysAt(1, 2, 4);
  assert.deepEqual(k, { t: 1.125, cue: 'key-desktop', levelDb: -5 });
  assert.equal(keysAt(1, 2, 4, 'phone')[0].cue, 'key-phone');
  assert.deepEqual(keysAt(0, 2, 'a b', 'phone').map((x) => x.variant), [undefined, 'space', undefined], 'the space bar sounds like one');
  assert.ok(keysAt(0, 2, 'a b').every((x) => !x.variant), 'a desk keyboard has one sound');
  for (const c of (await load('bento')).contactsOf({ tiles: said.bento?.tiles ?? 'a|b' })) assert.ok(c.variant === 'deep' && c.levelDb <= -5 && c.levelDb >= -8, 'bento: a tile lands as a deep thump');
  for (const n of ['annotate', 'answer', 'cascade', 'component', 'exchange', 'form-fix', 'handoff', 'presence', 'skeleton', 'status', 'table-edit', 'widget']) {
    const first = (await load(n)).contactsOf({})[0];
    assert.deepEqual([first.t, first.cue, first.variant], [0, 'slide', 'window'], `${n}: its window is heard coming in`);
    for (const prm of [{}, { notes: '0:x', sources: 'a', rows: 'a|b', kind: 'menu', steps: '0.8 open' }]) for (const c of (await load(n)).contactsOf(prm)) assert.ok(c.cue !== 'pop-in' || (c.variant === 'deep' && c.levelDb <= -5 && c.levelDb >= -8), `${n}: a pop-up is a deep thump, under a click but heard`);
  }
  const gaps = keysAt(0, 3, 24).map((x) => x.t).map((t, i, a) => t - a[i - 1]).slice(1);
  assert.ok(Math.max(...gaps) - Math.min(...gaps) > 0.02 && Math.min(...gaps) >= 0.085, 'a hand is not a clock, and no two keys run together');
});
