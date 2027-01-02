// Adding to a film: which place of the layout a new element takes, which layouts have room when it is full, and the
// edits that write it. Pure: Node and the browser.
import { applyEdits, expandAll, freeId, roundTime } from './ops.js';
import { forFormat } from '../../runtime/kit/schedule.js';
import { figureIn } from './library-pick.js';

/** What can be added, in the order a person is offered it. `fits`: the places it prefers, best first. */
export const KINDS = [
  { kind: 'words', label: 'Words', fits: /^(headline|title|sub|body|deck|quote|line|phrase|item|caption|note|label|kicker|word)/ },
  { kind: 'number', label: 'Number', fits: /^(figure|number|measure|stat|closing|headline|item|tile|card|body)/ },
  { kind: 'picture', label: 'Picture', fits: /^(picture|photo|image|figure|media|plate|hero|object|thing|subject|drawing|tile|card|block|left|right|item)/ },
  { kind: 'icon', label: 'Icon', fits: /^(icon|mark|sticker|figure|picture|tile|card|block|object|item)/ },
  { kind: 'button', label: 'Button', fits: /^(cta|button|call|action|figure|tile|card|block|caption|body)/ },
  { kind: 'chart', label: 'Chart', fits: /^(chart|figure|picture|plate|tile|card|block|left|right)/ },
  { kind: 'interface', label: 'Interface', fits: /^(phone|screen|panel|figure|picture|object|card|tile|block|left|right)/ },
];
const TEXTUAL = /^(headline|title|sub|body|deck|quote|line|phrase|caption|note|label|kicker|word|folio|attribution|source|masthead|handle|topic)/;

/** Layouts any content sits well on; the others are made for one kind of scene, and are offered by nobody but themselves. */
const GENERAL = ['split', 'media', 'step', 'stat-hero', 'comparison', 'bento-3', 'grid-break', 'six-grid', 'list-reveal', 'fan-stack', 'shortlist'].map((n) => `layouts/${n}`);

/** The free place of `slots` that suits `kind`, or null. A picture never takes a line of text's place. */
function placeFor(kind, slots) {
  const { fits } = KINDS.find((k) => k.kind === kind), names = fits.source.slice(2, -1).split('|');
  const rank = (s) => names.findIndex((n) => s.startsWith(n));
  return slots.filter((s) => fits.test(s)).sort((a, b) => rank(a) - rank(b))[0] ?? (kind === 'words' ? slots.find((s) => TEXTUAL.test(s)) : null) ?? null;
}

/** Each place of `used` on `to`: its own name where that exists, else a like one; null when one finds none. */
function movedTo(used, to) {
  const out = {}, free = new Set(to);
  for (const s of used) if (free.has(s)) { out[s] = s; free.delete(s); }
  for (const s of used) {
    if (out[s]) continue;
    const text = TEXTUAL.test(s), like = [...free].find((x) => x.replace(/-\d+$/, '') === s.replace(/-\d+$/, '')) ?? [...free].find((x) => TEXTUAL.test(x) === text);
    if (!like) return null;
    out[s] = like; free.delete(like);
  }
  return { slots: out, free: [...free] };
}

/**
 * Where a new element of `kind` goes in a scene: { slot } in its layout, or { slot: null, layouts: [{ layout, slots, slot }] },
 * the layouts that hold every element it has (`slots`: old place → new) and have one left for the new one (none when a
 * format has a layout of its own).
 */
export function roomFor(story, { scene, kind, layouts, format }) {
  const sc = (format ? forFormat(story, format) : story).scenes.find((s) => s.id === scene), all = story.scenes.find((s) => s.id === scene);
  const used = [...new Set([all, ...Object.values(all.variants ?? {})].flatMap((v) => (v.beats ?? []).map((b) => b.slot)))];
  // the element goes to every format, so its place is one each format's layout has
  const own = Object.values(all.variants ?? {}).flatMap((v) => (v.layout ? [v.layout] : []));
  const slot = placeFor(kind, (layouts[sc.layout] ?? []).filter((s) => !used.includes(s) && [all.layout, ...own].every((l) => layouts[l]?.includes(s))));
  if (slot || own.length) return { slot: slot ?? null, layouts: [] };   // a format with a layout of its own keeps it, so no one layout makes room for all
  const talks = /\/talking-/.test(sc.layout), offers = [];
  for (const [layout, slots] of Object.entries(layouts)) {
    if (layout === sc.layout || !(talks ? /\/talking-/.test(layout) : GENERAL.includes(layout))) continue;
    const to = movedTo(used, slots), at = to && placeFor(kind, to.free);
    if (at) offers.push({ layout, slots: to.slots, slot: at, moved: used.filter((s) => to.slots[s] !== s).length, spare: to.free.length });
  }
  offers.sort((a, b) => a.moved - b.moved || a.spare - b.spare);
  return { slot: null, layouts: offers.slice(0, 6).map(({ layout, slots, slot: at }) => ({ layout, slots, slot: at })) };
}

const BARS = { values: '30, 45, 60, 80', labels: 'One, Two, Three, Four' };
/** What a new element is before the person changes it. */
function beatOf({ kind, slot, text, value, asset }) {
  const words = (fx, t) => ({ slot, fx, text: text || t });
  switch (kind) {
    case 'words': return words(/^(headline|title)/.test(slot) ? 'style:headline' : 'style:body', 'New words');
    case 'number': {
      const v = value ?? 42, said = figureIn(text), { fix, ...around } = said?.value === v ? said.params : { fix: (String(v).split('.')[1] ?? '').length };
      return { slot, fx: 'data/counter', value: v, text: String(text || v), params: Object.fromEntries(Object.entries({ fix, ...around }).filter(([, x]) => x)) };
    }
    case 'picture': return { slot, fx: 'entrances/fade', asset };
    case 'icon': return { slot, fx: 'ui/moment', params: { kind: 'icons/alert' } };
    case 'button': return { slot, fx: 'ui/moment', text: text || 'Continue', params: { kind: 'buttons/press-down', words: text || 'Continue' } };
    case 'chart': return { slot, fx: 'data/bar-grow', params: { ...BARS } };
    default: return { slot, fx: 'ui/moment', params: { kind: 'menus/dropdown' } };
  }
}
const PLAYS = { icon: 4, button: 4, interface: 4 };   // seconds a small interface moment takes; the others need about one and a half
const SHOWS_DATA = new Set(['number', 'chart']);

/** The edits that add an element, in every format the scene is drawn in on its own. A number or a chart needs its `source`, or `sample: true`. */
export function addEdits(story, { scene, kind, slot, at, text, value, asset, source, sample = false }) {
  const sc = story.scenes.find((s) => s.id === scene), beat = { at: roundTime(Math.min(Math.max(0, at), Math.max(0, sc.duration - (PLAYS[kind] ?? 1.5)))), ...beatOf({ kind, slot, text, value, asset }) }, edits = [];
  if (SHOWS_DATA.has(kind)) {
    if (!sample && !source?.trim()) throw new Error('say where the number is from, or mark it as a sample');
    const id = `f${Math.max(0, ...(story.facts ?? []).map((f) => Number(f.id.slice(1)))) + 1}`, what = text?.trim() || (kind === 'chart' ? 'The values of the chart' : String(beat.value));
    edits.push({ op: 'fact.add', value: { id, text: what, source: sample ? 'sample: replace it with a real number and where it comes from' : source.trim(), ...(sample ? { sample: true, label: 'Illustrative' } : {}) } });
    beat.fact = id;
  }
  edits.push(...expandAll(story, { op: 'beat.add', scene, beat }).edits);
  return edits;
}

/** A scene to start from on `layout`: a headline and nothing else, after the film's own way of cutting. */
export function emptyScene(story, layout, slots = ['headline']) {
  const slot = slots.find((s) => /^(headline|title)/.test(s)) ?? slots[0];
  return { id: freeId(story, 'scene'), layout, duration: 4, cut: story.scenes.findLast((s) => s.cut)?.cut ?? 'transitions/crossfade', move: null, say: '', beats: [{ at: 0.2, slot, fx: 'style:headline', text: 'New scene' }] };
}

const plainName = (ref) => ref.split('/')[1].replace(/-/g, ' ');
/**
 * Every way to add an element now: in the scene as it stands, or on another layout when it is full, and always in a new
 * scene after it. [{ where: 'here' | 'layout' | 'new', name, edits, scene, beat }], with `scene` and `beat` naming what was added, as `format` draws it.
 */
export function additions(story, { scene, kind, layouts, format, at, ...what }) {
  const out = [], index = story.scenes.findIndex((s) => s.id === scene), plain = ({ generator, ...s }) => ({ ...s, kind: 'film' });
  const offer = (where, name, first, id, slot, when) => {
    const mid = first.length ? applyEdits(JSON.stringify(plain(story)), first, { layoutSlots: layouts }).story : story, edits = [...first, ...addEdits(mid, { ...what, kind, scene: id, slot, at: when })];
    const made = applyEdits(JSON.stringify(plain(story)), edits, { layoutSlots: layouts }).story;
    out.push({ where, name, edits, scene: id, beat: (format ? forFormat(made, format) : made).scenes.find((s) => s.id === id).beats.length - 1 });
  };
  const room = roomFor(story, { scene, kind, layouts, format });
  if (room.slot) offer('here', 'In this scene', [], scene, room.slot, at);
  for (const o of room.layouts) { try { offer('layout', `On the ${plainName(o.layout)} layout`, [{ op: 'scene.layout', scene, layout: o.layout, slots: o.slots }], scene, o.slot, at); } catch (e) { if (!e.code) throw e; } }   // a format of its own may not take the layout
  const layout = ['layouts/split', 'layouts/statement', ...Object.keys(layouts)].find((l) => layouts[l]?.includes('headline') && placeFor(kind, layouts[l].filter((s) => s !== 'headline')));
  const made = emptyScene(story, layout, layouts[layout]);
  offer('new', 'In a new scene', [{ op: 'scene.add', index: index + 1, value: made }], made.id, placeFor(kind, layouts[layout].filter((s) => s !== made.beats[0].slot)), 0.6);
  return out;
}
