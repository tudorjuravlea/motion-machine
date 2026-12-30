import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { arrow, slotOf, turn } from '../../runtime/kit/figure.js';
import race, { rowsOf, standing } from '../../patterns/data/race/pattern.js';
import lineup, { FORMS as THINGS, thingsOf, viewOf as lineupView } from '../../patterns/data/lineup/pattern.js';
import receipt, { linesOf, sumOf } from '../../patterns/data/receipt/pattern.js';
import atlas, { flight, placesOf, project, reachOf, viewOf } from '../../patterns/data/atlas/pattern.js';
import exploded, { layersOf } from '../../patterns/entrances/exploded/pattern.js';
import blueprint, { forcesOf } from '../../patterns/entrances/blueprint/pattern.js';
import cast, { POSES, bodyOf, castOf } from '../../patterns/entrances/stick-cast/pattern.js';
import dominoes, { anglesAt, hitsOf, rowOf } from '../../patterns/entrances/dominoes/pattern.js';
import play, { movesOf, spotsOf } from '../../patterns/entrances/play-board/pattern.js';
import board, { cardsOf, threadsOf, wall } from '../../patterns/entrances/case-board/pattern.js';
import { LAND, PER_DEGREE } from '../../runtime/kit/land.js';

const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);

test('things that arrive in turn start at nothing, end whole and keep their order', () => {
  for (const n of [1, 4, 7]) for (let i = 0; i < n; i++) { assert.equal(turn(0, i, n), 0); assert.equal(turn(1, i, n), 1); if (i) assert.ok(slotOf(i, n).from > slotOf(i - 1, n).from); }
  assert.deepEqual(arrow(0, 0, 10, 0, { k: 0 }), []);
});

test('a ranking reads its rows, keeps every figure honest and changes places only around a crossing', () => {
  const rows = rowsOf('Tea: 40, 42, 30 | Coffee: 20, 30, 60 | Milk: 5', 3);
  assert.deepEqual(rows.map((r) => r.name), ['Tea', 'Coffee', 'Milk']); assert.deepEqual(rows[2].v, [5, 5, 5]);
  standing(rows, 0).forEach((s, i) => near(s.place, i));
  const end = standing(rows, 2); assert.deepEqual(end.map((s) => s.v), [30, 60, 5]); near(end[1].place, 0); near(end[0].place, 1);
  near(standing(rows, 0.5)[0].v, 41);
});

test('things in a line-up are drawn to one scale at every moment and fit the room', () => {
  const t = thingsOf('Tower: 60 tower | You: 1.7 person | Nothing: 0 | House: 8 castle');
  assert.deepEqual(t.map((x) => [x.name, x.form]), [['You', 'person'], ['House', 'block'], ['Tower', 'tower']]);
  for (const n of [1, 1.5, 2, 2.7, 3]) { const v = lineupView(t, n, 900, 1200, 20, 100); assert.ok(Number.isFinite(v.s) && v.s > 0); assert.ok(v.xs.every(Number.isFinite)); }
  const whole = lineupView(t, 3, 900, 1200, 20, 100); assert.ok(whole.s * 60 <= 1200 + 1e-6);
  t.forEach((x, i) => { const w = x.v * THINGS[x.form].w * whole.s / 2; assert.ok(whole.xs[i] - w >= 0 && whole.xs[i] + w <= 900); });
});

test('a receipt adds up, discounts included', () => {
  assert.equal(sumOf(linesOf('Paper: 1.20 | Ink: 0.90 | Discount: -0.10 | Nothing')), 2);
  assert.equal(sumOf(linesOf('A: 0.1 | B: 0.2')), 0.3);
});

test('the map stands where the world is: land and sea at places everyone knows', () => {
  const rings = LAND.split('z').filter(Boolean).map((r) => { const n = r.match(/-?\d+/g).map(Number); let [x, y] = n; const p = [[x, y]]; for (let i = 2; i < n.length; i += 2) { x += n[i]; y += n[i + 1]; p.push([x, y]); } return p; });
  const land = (lon, lat) => { const x = lon * PER_DEGREE + 0.013, y = lat * PER_DEGREE + 0.017; let on = false; for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) on = !on; return on; };
  for (const [name, lon, lat] of [['Paris', 2.3, 48.8], ['Nairobi', 36.8, -1.3], ['Kansas', -98, 38.5], ['Alice Springs', 133.9, -23.7], ['Brasilia', -47.9, -15.8]]) assert.ok(land(lon, lat), `${name} is on land`);
  for (const [name, lon, lat] of [['mid Atlantic', -35, 30], ['Bay of Bengal', 88, 14], ['North Sea', 3, 56], ['mid Pacific', -140, 5]]) assert.ok(!land(lon, lat), `${name} is at sea`);
  near(project(0, 0)[1], 0); assert.ok(project(0, 60)[1] < project(0, 30)[1]);
});

test('a map view holds every place, and a flight starts and ends where it says', () => {
  const p = placesOf('Lisbon: -9.1, 38.7 | Cape Town: 18.4, -33.9 | Nowhere'); assert.equal(p.length, 2);
  for (const aspect of [0.6, 1, 1.8]) { const v = viewOf('', p, aspect); for (const c of p) { const [x, y] = project(c.lon, c.lat); assert.ok(Math.abs(x - v.x) < v.w / 2 && Math.abs(y - v.y) < v.w / aspect / 2); } }
  const a = viewOf('0, 0, 300', [], 1), b = viewOf('10, 40, 20', [], 1); assert.equal(flight(a, b, 0), a); assert.equal(flight(a, b, 1), b); near(flight(a, b, 0.5).w, Math.sqrt(300 * 20), 1e-6);
  assert.deepEqual(reachOf(p, { route: 'arc' }), [0, 0.85]); assert.ok(reachOf(p, { look: 'radar' }).every((r) => r >= 0 && r <= 0.85));
});

test('a stick body keeps its bones in every pose and stands on the ground', () => {
  const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  for (const [name, pose] of Object.entries(POSES)) { const b = bodyOf(pose); near(len(...b.spine), 0.32, 1e-9); for (const l of ['al', 'ar']) { near(len(b[l][0], b[l][1]), 0.17, 1e-9); near(len(b[l][1], b[l][2]), 0.17, 1e-9); } for (const l of ['ll', 'lr']) near(len(b[l][1], b[l][2]), 0.23, 1e-9); const low = Math.max(...[b.ll, b.lr, b.al, b.ar].flat().map((p) => p[1])); near(low, -(pose.jump ?? 0), 1e-9); assert.ok(b.head[1] < 0, name); }
  const c = castOf('wave Ana | stand > run Ben | dance'); assert.equal(c[0].to, POSES.wave); assert.equal(c[1].to, POSES.run); assert.equal(c[1].name, 'Ben'); assert.equal(c[2].to, POSES.stand);
});

test('tiles fall in order, touch before they rest, and stop at the one taken out', () => {
  for (const grow of [true, false]) { const row = rowOf(5, 900, 900, { grow }), one = anglesAt(row, 0); assert.deepEqual(one, [0, 0, 0, 0, 0]); anglesAt(row, 1).forEach((a, i) => near(a, row[i].rest)); row.slice(0, -1).forEach((t) => assert.ok(t.touch < t.rest)); assert.ok(row.at(-1).x + row.at(-1).h <= 900 + 1e-6 && row[0].x - row[0].t >= -1e-6); }
  const cut = rowOf(4, 900, 900, { out: 2 }); assert.deepEqual(anglesAt(cut, 1, 2).slice(2), [0, 0]); assert.equal(hitsOf(cut, 2).length, 2); near(hitsOf(cut, 2).at(-1), 1);
});

test('plans, plates, arrows and cards are read as they are written', () => {
  assert.deepEqual(spotsOf('10,20 30,40'), [[10, 20], [30, 40]]); assert.deepEqual(movesOf('2 > 40,70 | ball > 50,95 | x > 1'), [{ who: 1, to: [40, 70] }, { who: 'ball', to: [50, 95] }]);
  assert.deepEqual(layersOf('Glass | Board: chips | Odd: thing'), [{ name: 'Glass', mark: 'plain' }, { name: 'Board', mark: 'chips' }, { name: 'Odd: thing', mark: 'plain' }]);
  assert.deepEqual(forcesOf('Load: 50,14 > 50,38 | bad'), [{ name: 'Load', a: [50, 14], b: [50, 38] }]);
  assert.deepEqual(cardsOf('person The buyer: never seen | A clue'), [{ form: 'person', name: 'The buyer', note: 'never seen' }, { form: null, name: 'A clue', note: '' }]);
  assert.deepEqual(threadsOf('', 3), [[0, 1], [1, 2]]); assert.deepEqual(threadsOf('1-3, 9-1', 3), [[0, 2]]);
  for (const [W, H] of [[900, 1500], [900, 700], [1100, 900]]) for (let n = 1; n <= 6; n++) { const w = wall(n, W, H); for (const [x, y] of w.at) assert.ok(x - w.w / 2 >= -1 && x + w.w / 2 <= W + 1 && y - w.h / 2 >= -1 && y + w.h / 2 <= H + 1, `${n} cards in ${W} by ${H}`); }
});

test('every action in a drawing is heard, inside its beat and in order', () => {
  const say = [[race, { years: '1,2,3', rows: 'A: 1,2,3' }, 3], [lineup, { things: 'A: 1 | B: 2 | C: 3' }, 5], [receipt, { lines: 'A: 1 | B: 2' }, 4], [atlas, { places: 'A: 1, 2 | B: 3, 4', from: '0,0,300' }, 3], [exploded, { layers: 'A | B | C' }, 3], [blueprint, { across: '1 m', forces: 'A: 1,1 > 2,2' }, 3], [cast, { cast: 'wave A | run B', say: 'Hi' }, 3], [dominoes, { names: 'A | B | C' }, 4], [play, { moves: '1 > 2,2 | ball > 3,3' }, 3], [board, { cards: 'A | B | C' }, 5]];
  for (const [m, prm, n] of say) { const c = m.contactsOf(prm, { d: 3 }); assert.equal(c.length, n, m.name); c.forEach((x, i) => { assert.ok(x.t >= 0 && x.t <= 3, `${m.name} ${x.t}`); if (i) assert.ok(x.t >= c[i - 1].t); }); assert.deepEqual(m.contactsOf({}, { d: 3 }).length >= 0, true); }
});

test('the tones a drawing names exist in its stylesheet', () => {
  const css = readFileSync(new URL('../../runtime/kit/figure.css', import.meta.url), 'utf8');
  for (const p of ['data/race', 'data/lineup', 'data/receipt', 'data/atlas', 'entrances/exploded', 'entrances/blueprint', 'entrances/stick-cast', 'entrances/dominoes', 'entrances/play-board', 'entrances/case-board']) {
    const js = readFileSync(new URL(`../../patterns/${p}/pattern.js`, import.meta.url), 'utf8');
    for (const [kind, k] of [['fill', 'f'], ['stroke', 's'], ['plate', 'p'], ['role', 't']]) for (const m of js.matchAll(new RegExp(`\\b${kind}: (?:[\\w.]+ \\? )?'(\\w+)'(?: : '(\\w+)')?`, 'g'))) for (const n of [m[1], m[2]].filter(Boolean)) assert.ok(css.includes(`.fig-${k}-${n}`), `${p}: ${kind} ${n}`);
  }
});
