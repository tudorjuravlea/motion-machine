// entrances/talking-object: an everyday thing with a face hops in and tells its own story: its mouth opens on the
// syllables of the voice, it blinks, moves with the beat and wears a mood. The kit's character rig
// (runtime/kit/rig.js) poses it; things.js holds the things. `made: clay` models the same thing in clay
// (runtime/kit/clay.js): no outline, rounded lumps with finger marks, and twelve poses a second, each
// handled anew, as a figure moved by hand.
import { resolveMascot, characterPose, draw, ACT } from '../../../runtime/kit/rig.js';
import { clayFilter } from '../../../runtime/kit/clay.js';
import { optionsOf } from '../character/pattern.js';
import { MOODS, NAMES, THINGS, mouthAt } from './things.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const STEPS = 12;   // poses a second of a figure moved by hand
const params = {
  what: { type: 'enum(mug|calendar|envelope|battery|bulb|parcel|plant)', default: 'mug', meaning: 'the thing' },
  mood: { type: 'enum(calm|happy|excited|sad|surprised|worried|sleepy|proud)', default: 'calm', meaning: 'its face, cheeks and the way it moves' },
  look: { type: 'enum(center|left|right|up|down)', default: 'center', meaning: 'where its eyes look' },
  from: { type: 'enum(place|left|right)', default: 'place', meaning: 'place hops on the spot; left or right hops in from that side' },
  speaks: { type: 'boolean', default: true, meaning: 'whether the voice is its own: false keeps the mouth of its mood' },
  made: { type: 'enum(drawn|clay)', default: 'drawn', meaning: 'drawn with an outline, or modelled in clay' },
  dents: { type: 'number', default: 1, meaning: 'for clay: how deep the finger marks are, 0 to 2' },
  idle: { type: 'number', default: 0.8, meaning: 'how much it moves at rest, 0 (still) to 1.5' },
};
const DEFAULTS = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, v.default]));

export default {
  name: 'talking-object',
  group: 'entrances',
  dur: 'slow',
  params,
  words: true,   // the kit loads the voice's words for a piece that uses this pattern
  at(el, p, ctx) {
    const prm = { ...DEFAULTS, ...ctx.params }, clay = prm.made === 'clay';
    const step = (x) => (clay && !ctx.deck ? Math.floor(x * STEPS + 1e-6) / STEPS : x);
    const raw = Number.isFinite(ctx.u) ? ctx.u : ctx.d, u = raw >= ctx.d ? ctx.d + step(raw - ctx.d) : step(raw), q = ctx.d > 0 ? u / ctx.d : 1;
    if (q <= 0) return;
    const thing = THINGS[NAMES.includes(prm.what) ? prm.what : 'mug'], front = thing.views.front;
    const mascot = clay ? { ...thing, outline: 0, views: { front: { ...front, limbs: front.limbs.map((l) => ({ ...l, width: l.width * 1.45 })) } } } : thing;   // without its outline a clay limb is rolled thicker
    const m = resolveMascot({ color: ctx.style?.color, mascot });
    const o = optionsOf({ ...prm, view: 'front', facing: 'right' }, ctx), t = step(o.t), seed = ctx.random();
    const weight = o.deck ? 0 : clamp01((u - ctx.d) / ACT.blend), pose = characterPose({ ...o, t, mascot: m, mood: MOODS.includes(prm.mood) ? prm.mood : 'calm', q, dur: ctx.d, from: prm.from, seed, idleWeight: weight * weight * (3 - 2 * weight) });
    const words = ctx.footage?.words?.length ? ctx.footage.words : ctx.voice?.words, says = !ctx.deck && prm.speaks !== false && mouthAt(words, o.t);
    if (says) pose.face = { ...pose.face, mouth: says === 'open' ? 'open' : 'flat' };
    const svg = draw(el, m, pose, { id: `mmthing${Math.floor(seed * 1e9).toString(36)}` });
    svg.classList.add('talking-object');
    if (!clay) return;
    const id = `mmclay${Math.floor(seed * 1e9).toString(36)}`, hand = ctx.deck ? 0 : Math.floor(o.t * 4 + 1e-6) % 3;
    svg.classList.add('talking-object--clay');
    svg.setAttribute('data-media', '');   // the light on the clay is a picture of a material, not the brand's flat colour
    svg.insertAdjacentHTML('afterbegin', `<defs>${clayFilter(id, { unit: 0.26, region: [-12, -16, 24, 20], dents: Number(prm.dents ?? 1), seed: Math.floor(seed * 500) + hand * 17 })}</defs>`);
    for (const part of svg.querySelectorAll('.mm-rig__fill, .mm-rig__limb, .mm-rig__part')) part.style.filter = `url(#${id})`;
  },
};
