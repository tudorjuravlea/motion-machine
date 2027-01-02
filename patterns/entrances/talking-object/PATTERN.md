# entrances/talking-object

## Purpose
An everyday thing with a face hops in and tells its own story: its mouth opens on the syllables of the voice, it blinks, moves and wears a mood; drawn, or modelled in clay.

## Use when / Do not use when
**Use when**
- the subject can speak for itself ("I am your calendar, and I am tired") and no person should
- `layouts/object-story` (drawn) or `layouts/clay-set` (clay) needs its actor

**Do not use when**
- the brand has a mascot: that is `entrances/character`
- the thing is the brand's own product and must be recognised: show the product
- the subject is serious (health, money lost, people hurt): a face on a thing makes it a joke

## Params
| name | type | default | meaning |
|---|---|---|---|
| `what` | enum(mug\|calendar\|envelope\|battery\|bulb\|parcel\|plant) | `mug` | the thing |
| `mood` | enum(calm\|happy\|excited\|sad\|surprised\|worried\|sleepy\|proud) | `calm` | its face, cheeks and the way it moves |
| `look` | enum(center\|left\|right\|up\|down) | `center` | where its eyes look |
| `from` | enum(place\|left\|right) | `place` | place hops on the spot; left or right hops in from that side |
| `speaks` | boolean | `true` | whether the voice is its own: false keeps the mouth of its mood |
| `made` | enum(drawn\|clay) | `drawn` | drawn with an outline, or modelled in clay |
| `dents` | number | `1` | for clay: how deep the finger marks are, 0 to 2 |
| `idle` | number | `0.8` | how much it moves at rest, 0 (still) to 1.5 |

Brand knobs: idle, dents (under `style.patterns["entrances/talking-object"]`).

## Style variables consumed
- `--mm-color-accent`, `--mm-color-ink`, `--mm-color-surface` and mixes of them, through the kit's character rig
- `style.sound.bpm` (the beat its idle keeps)

## Legibility and rest notes
- The mouth reads the words' times (`<voice>.words.json`, or the recording's): open for the first half of each syllable, shut between words, twelve drawings a second. Without a voice it keeps the mouth of its mood.
- Clay moves in twelve poses a second and its surface changes four times a second; the film round it stays smooth.
- It stays inside its slot, as every pose of the rig does. In a deck it is still.

## Provenance
original

## Known limits
- Seven things, all seen from the front. Another one is a body, a face and its parts in `things.js`.
- The mouth follows syllables, not sounds: it opens on "me" as wide as on "ma".

## Library
- elements: figure, illustration
- behaviour: bounce, slide, floating
- style: playful, hand-drawn, organic
- purpose: introduce, explain, atmosphere
- needs: none
- sound: pop-in
- settings: content=what,mood,speaks; movement=look,from,idle; look=made,dents
