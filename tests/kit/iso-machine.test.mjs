import test from 'node:test';
import assert from 'node:assert/strict';
import { MACHINES, PARTS, boundsOf, facesOf, frameOf, ordered, project, solidsAt } from '../../patterns/entrances/iso-machine/machines.js';

const things = (kind, t) => solidsAt(kind, t).filter((s) => s.item).map((s) => [s.kind, ...s.at.map((v) => +v.toFixed(3))].join()).sort();

test('every machine has every part a film can name, at every moment of its cycle', () => {
  for (const kind of MACHINES) for (let c = 0; c < 2; c += 0.05) {
    const parts = new Set(solidsAt(kind, c).map((s) => s.part));
    for (const p of PARTS) assert.ok(parts.has(p), `${kind} has no ${p} at ${c}`);
    for (const s of solidsAt(kind, c)) for (const f of facesOf(s)) for (const [x, y] of f.pts) assert.ok(Number.isFinite(x) && Number.isFinite(y));
  }
});

test('the same instant gives the same picture in any order of asking, and a cycle joins the next without a jump', () => {
  const late = JSON.stringify(solidsAt('press', 7.3)); solidsAt('press', 1.1);
  assert.equal(JSON.stringify(solidsAt('press', 7.3)), late);
  for (const kind of MACHINES) for (const n of [4, 5]) {
    const a = things(kind, n - 1e-6), b = things(kind, n);
    assert.deepEqual(b, a, `${kind} jumps at ${n}`);
  }
});

test('what is in front is drawn after what it hides', () => {
  const back = { kind: 'box', part: '', at: [0, 0, 0], size: [1, 1, 1] }, front = { ...back, at: [2, 0, 0] }, over = { ...back, at: [0, 0, 1] };
  assert.deepEqual(ordered([front, over, back]).indexOf(back), 0);
  for (const kind of MACHINES) for (const c of [0.1, 0.55, 0.65, 0.85, 1.65]) {
    const list = solidsAt(kind, c), b = list.map(boundsOf), E = 1e-3;
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const before = [0, 1, 2].some((a) => b[j][1][a] <= b[i][0][a] + E), after = [0, 1, 2].some((a) => b[i][1][a] <= b[j][0][a] + E);
      assert.ok(after || !before, `${kind} at ${c}: ${JSON.stringify(list[j].at)} ${list[j].part} is drawn after ${JSON.stringify(list[i].at)} ${list[i].part}`);
    }
  }
});

test('a part lies inside the picture of its machine', () => {
  for (const kind of MACHINES) { const all = frameOf(kind); for (const p of PARTS) { const r = frameOf(kind, p); assert.ok(r[0] >= all[0] - 0.01 && r[1] >= all[1] - 1.5 && r[2] <= all[2] + 0.01 && r[3] <= all[3] + 0.01, `${kind} ${p}`); } }
  assert.deepEqual(project([0, 0, 1]), [0, -1]);
});
