// W-FORMAT (SPEC §3a, §7; provisional): the piece still follows its format. A piece with a format.json beside its story (`mm new --format`,
// `mm format build`) was made in a kind of film: its parts in an order, each with a layout, a frame, a scheme, a camera move, a cut, a length and
// slots that arrive and leave in set ways; captions shown or hidden; an opening; cuts and arrivals on the beat; a number of sound cues; music.
// This warns for each kind of drift from that, naming the scene and what the format asks (it never fails: a format is a default, and a
// piece may leave it on purpose, in which case the format.json is edited or removed):
//   a scene with no part, or one the format does not have; the order of the parts broken;
//   a scene's layout, frame (in each shape, when the part's frame is keyed by shape), scheme, move or cut differs from its part's (a cut outside cuts.allow too); a slot's entrance, exit or emphasis differs;
//   (a slot with `holdS` and an exit leaves only when its scene outlasts the hold by 0.3 s); a scene outside its part's length; the film's length, kind or shape outside what the format fits;
//   captions shown where the format hides them, or missing where it shows them; the first scene's first words not on the first frame
//   (when the format asks it), nothing changing in the opening seconds (a film with no recording);
//   with a usable beat grid and a format that puts cuts or arrivals on the beat, fewer of them on the grid than `beat.share` (the worst three, with their distance);
//   the style or a scene changing what the format keeps whatever the brand (`brandable.fixed`: a pattern's params, a style value);
//   more sound cues in a scene than `sound.cues.perSceneMax`, or any when the format has none; music missing when the format requires it.
// A piece with no format.json is SKIP. Evidence: `reason` (the first finding, with a count of the rest), `all` (every finding: kind, scene, reason, and `instant` and `selector` where there is one).
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { rule } from '../lib/rule.mjs';
import { fixedBroken, frameIn, isShaped, matchOrder, patternIndex, schemeOf } from '../lib/format.mjs';
import { loadGrid } from '../sound.mjs';
import { hasMusic } from './W-DEAD.mjs';

export const scope = 'piece';

const r3 = (x) => Math.round(x * 1000) / 1000;
const sec = (x) => `${r3(x)} s`;
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
/** `item-2` is the slot `item` of a part, when the part has `item` and not `item-2`. */
const slotKey = (slots, slot) => (slots[slot] ? slot : slots[slot.replace(/-\d+$/, '')] ? slot.replace(/-\d+$/, '') : null);
const lengthOf = (r) => `${r3(r[0])} to ${r3(r[1])} s`;

export default async function (ctx) {
  const file = join(ctx.dir, 'format.json');
  if (!existsSync(file)) return rule('W-FORMAT', 'SKIP', { reason: 'the piece has no format.json (mm new --format <name> copies one in; mm format build writes one)' });
  let f;
  try { f = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { return rule('W-FORMAT', 'WARN', { reason: `format.json cannot be read: ${e.message}`, file: 'format.json' }); }
  if (!f?.parts || !Array.isArray(f.order)) return rule('W-FORMAT', 'WARN', { reason: 'format.json is not a format (mm format lint <path> says what is wrong)', file: 'format.json' });

  const patterns = patternIndex();
  const scenes = ctx.story.scenes, sched = ctx.schedule.scenes, items = ctx.schedule.items ?? [], events = ctx.schedule.events ?? [];
  let written = [];   // the scenes as written: the checked story has no `variants` left, and a frame may differ by shape there
  try { written = JSON.parse(readFileSync(join(ctx.dir, 'story.json'), 'utf8')).scenes ?? []; } catch { /* the story the gate read stands */ }
  const found = [];
  const add = (kind, reason, extra = {}) => found.push({ kind, reason, ...extra });
  const at = (i) => `scene ${scenes[i].id}`;
  const pos = (scene, slot) => { const it = items.find((x) => x.scene === scene && x.slot === slot); return it ? { instant: r3(it.start), selector: it.selector } : {}; };

  // the parts and their order
  const names = Object.keys(f.parts);
  scenes.forEach((s, i) => {
    if (!s.part) add('part', `${at(i)} has no part; the format ${f.name} has ${names.join(', ')}`, { scene: s.id, instant: r3(sched[i].start), selector: `[data-scene="${s.id}"]` });
    else if (!f.parts[s.part]) add('part', `${at(i)} names the part "${s.part}", which the format ${f.name} does not have (${names.join(', ')})`, { scene: s.id, instant: r3(sched[i].start), selector: `[data-scene="${s.id}"]` });
  });
  if (!found.length) {
    const o = matchOrder(scenes.map((s) => s.part), f.order);
    if (!o.ok) {
      const want = o.expected.join(' or ');
      const i = Math.min(o.at, scenes.length - 1);
      add('order', o.got == null ? `the film ends after ${at(scenes.length - 1)} (${scenes.at(-1).part}); the format expects ${want} next` : `${at(o.at)} (${o.got}) breaks the order: ${o.at === 0 ? 'the format starts with' : 'the format expects'} ${want || 'no more scenes'}`, { scene: scenes[i].id, instant: r3(sched[i].start) });
    }
  }

  // each scene against its part
  const seen = {};
  scenes.forEach((s, i) => {
    const p = f.parts[s.part];
    if (!p) return;
    const n = (seen[s.part] = (seen[s.part] ?? -1) + 1);
    const where = { scene: s.id, instant: r3(sched[i].start), selector: `[data-scene="${s.id}"]` };
    if (s.layout !== p.layout) add('layout', `${at(i)} (${s.part}) uses ${s.layout}; the format asks ${p.layout}`, where);
    // a part's frame may be keyed by shape: each shape of the story is judged on the frame it draws (its variant's, else the scene's) against the part's for that shape
    for (const shape of isShaped(p.frame) ? (ctx.story.formats ?? []).filter((x) => p.frame[x] != null) : [null]) {
      const got = (shape && written[i]?.variants?.[shape]?.frame) ?? s.frame, want = frameIn(p.frame, shape);
      if (!same(got, want)) add('frame', `${at(i)} (${s.part}) has frame ${JSON.stringify(got ?? null)}${shape ? ` in ${shape}` : ''}; the format asks ${JSON.stringify(want ?? null)}`, where);
    }
    const wantScheme = schemeOf(p, n) ?? 'base';
    if ((s.scheme ?? 'base') !== wantScheme) add('scheme', `${at(i)} (${s.part}) has scheme ${s.scheme ?? 'base'}; the format asks ${wantScheme}`, where);
    if ((s.move ?? null) !== (p.move ?? null)) add('move', `${at(i)} (${s.part}) moves with ${s.move ?? 'nothing'}; the format asks ${p.move ?? 'no move'}`, where);
    if ((s.cut ?? null) !== (p.cut ?? null)) add('cut', `${at(i)} (${s.part}) is cut in with ${s.cut}; the format asks ${p.cut}`, where);
    if (s.cut && !f.cuts.allow.includes(s.cut)) add('cut', `${at(i)} (${s.part}) is cut in with ${s.cut}, which is not one of the cuts the format allows (${f.cuts.allow.join(', ')})`, where);
    const len = sched[i].end - sched[i].start;
    if (len < p.lengthS[0] - 0.02 || len > p.lengthS[1] + 0.02) add('length', `${at(i)} (${s.part}) lasts ${sec(len)}; the format asks ${lengthOf(p.lengthS)}`, where);
    for (const b of s.beats ?? []) {
      const key = slotKey(p.slots ?? {}, b.slot);
      if (!key) continue;
      const d = p.slots[key];
      const there = { scene: s.id, ...pos(s.id, b.slot), selector: `[data-scene="${s.id}"] [data-slot="${b.slot}"]` };
      if (d.enter && b.fx !== d.enter) add('enter', `${at(i)}, slot ${b.slot}: enters with ${b.fx}; the format asks ${d.enter}`, there);
      const held = d.exit && d.holdS != null && b.exit == null && len <= (b.at ?? 0) + d.holdS + 0.3 + 0.02;   // a scene that ends before the hold is over leaves with the scene
      if (!held && (b.exit ?? null) !== (d.exit ?? null)) add('exit', `${at(i)}, slot ${b.slot}: leaves with ${b.exit ?? 'nothing'}; the format asks ${d.exit ?? 'no exit'}`, there);
      if ((b.emphasis ?? null) !== (d.emphasis ?? null)) add('emphasis', `${at(i)}, slot ${b.slot}: emphasis ${b.emphasis ?? 'none'}; the format asks ${d.emphasis ?? 'none'}`, there);
    }
  });

  // what stays whatever the brand
  for (const b of fixedBroken(f, { style: ctx.style, scenes })) add('fixed', b.reason, b.scene ? { scene: b.scene, ...(b.slot ? pos(b.scene, b.slot) : { selector: `[data-scene="${b.scene}"]` }) } : {});

  // the film
  const total = ctx.schedule.duration, fit = f.fits;
  if (total < fit.lengthS[0] - 0.02 || total > fit.lengthS[1] + 0.02) add('fits', `the film lasts ${sec(total)}; the format fits ${lengthOf(fit.lengthS)}`);
  const kind = ctx.kind ?? ctx.story.kind;
  if (kind && kind !== fit.kind) add('fits', `the piece is a ${kind}; the format fits a ${fit.kind}`);
  for (const sh of ctx.formats ?? []) if (!fit.formats.includes(sh)) add('fits', `the piece is made for ${sh}; the format fits ${fit.formats.join(', ')}`);

  // captions
  const cap = f.captions;
  scenes.forEach((s, i) => {
    const p = f.parts[s.part];
    if (!p) return;
    const wanted = cap.show === 'always' || (cap.show === 'speaker' && patterns.speaker.has(s.layout));
    const has = (s.beats ?? []).some((b) => b.slot === 'caption');
    const where = { scene: s.id, instant: r3(sched[i].start), selector: `[data-scene="${s.id}"] [data-slot="caption"]` };
    if (has && !wanted) add('captions', `${at(i)} (${s.part}) shows captions; the format ${cap.show === 'never' ? 'shows none' : 'shows them only with the speaker'}`, where);
    if (!has && wanted) add('captions', `${at(i)} (${s.part}) has no captions; the format shows them${cap.show === 'speaker' ? ' with the speaker' : ''}`, where);
  });

  // the opening
  const first = scenes[0];
  if (f.opening.wordsAtFirstFrame && first) {
    const b = (first.beats ?? []).find((x) => x.text != null && x.slot !== 'caption');
    if (b && !(b.at === 0 && b.params?.instant === true)) add('opening', `the first words (slot ${b.slot} of ${at(0)}) are not on the first frame (at ${sec(b.at ?? 0)}${b.params?.instant ? '' : ', not instant'}); the format asks for words from the first frame`, { scene: first.id, instant: r3(sched[0].start + (b.at ?? 0)), selector: `[data-scene="${first.id}"] [data-slot="${b.slot}"]` });
  }
  if (fit.footage === 'none' && f.opening.changeByS > 0) {
    const moved = events.some((e) => e.t > 1e-6 && e.t <= f.opening.changeByS + 1e-6 && ['arrive', 'cut', 'move', 'emphasis', 'exit'].includes(e.kind));
    if (!moved && total > f.opening.changeByS) add('opening', `nothing changes in the first ${sec(f.opening.changeByS)}; the format asks for a change by then`, { instant: 0 });
  }

  // the beat
  const beat = f.beat;
  if (beat.cuts !== 'free' || beat.arrivals === 'beat') {
    const g = loadGrid(ctx.dir, ctx.story);
    if (g.beats?.length) {
      const bars = (() => {
        try { const j = JSON.parse(readFileSync(g.file, 'utf8')); const from = Number(ctx.story.audio?.music?.from) || 0; const d = Array.isArray(j) ? null : j.downbeats; return d ? d.map((t) => t - from).filter((t) => t >= 0) : g.beats.filter((_, i) => i % 4 === 0); } catch { return g.beats.filter((_, i) => i % 4 === 0); }
      })();
      const judge = (what, times, lines) => {
        if (!times.length) return;
        const rows = times.map((t) => ({ ...t, ms: Math.round(Math.min(...lines.map((l) => Math.abs(l - t.t))) * 1000) }));
        const onGrid = rows.filter((r) => r.ms <= beat.toleranceMs).length;
        if (onGrid / rows.length >= beat.share - 1e-9) return;
        const worst = [...rows].sort((a, b) => b.ms - a.ms).slice(0, 3);
        add('beat', `${onGrid} of ${rows.length} ${what} are within ${beat.toleranceMs} ms of the ${what === 'cuts' && beat.cuts === 'bar' ? 'bar lines' : 'beats'}; the format asks ${Math.round(beat.share * 100)} %; furthest: ${worst.map((w) => `${w.label} ${w.ms} ms`).join(', ')}`, { instant: r3(worst[0].t), ...(worst[0].selector ? { selector: worst[0].selector } : {}), worst: worst.map((w) => ({ at: r3(w.t), ms: w.ms })) });
      };
      if (beat.cuts !== 'free') judge('cuts', sched.slice(1).map((s) => ({ t: s.start, label: `the cut at ${sec(s.start)}` })), beat.cuts === 'bar' ? bars : g.beats);
      if (beat.arrivals === 'beat') judge('arrivals', items.filter((x) => !x.beat?.params?.instant || x.start > 0).map((x) => ({ t: x.start, label: `${x.scene} ${x.slot} at ${sec(x.start)}`, selector: x.selector })), g.beats);
    }
  }

  // the sound
  const cues = (i) => {
    const id = scenes[i].id;
    const fromEvents = events.filter((e) => e.kind === 'cue' && e.scene === id).length;
    return fromEvents || (scenes[i].beats ?? []).filter((b) => b.cue).length;
  };
  scenes.forEach((s, i) => {
    const n = cues(i), max = f.sound.cues === 'none' ? 0 : f.sound.cues.perSceneMax;
    if (n > max) add('sound', f.sound.cues === 'none' ? `${at(i)} has ${n} sound cue${n === 1 ? '' : 's'}; the format has none` : `${at(i)} has ${n} sound cues; the format allows ${max} in a scene`, { scene: s.id, instant: r3(sched[i].start), selector: `[data-scene="${s.id}"]` });
  });
  if (fit.music === 'required' && !(ctx.story.audio?.music?.track || hasMusic(ctx.story, ctx.voiced))) add('music', 'the format requires music, and the piece has none (audio.music, or audio.track with no voice)');

  if (!found.length) return rule('W-FORMAT', 'PASS', { format: f.name, scenes: scenes.length });
  const head = found[0];
  return rule('W-FORMAT', 'WARN', { reason: found.length > 1 ? `${head.reason} (+${found.length - 1} more)` : head.reason, format: f.name, ...(head.selector ? { selector: head.selector } : {}), ...(head.instant != null ? { instant: head.instant } : {}), all: found });
}
