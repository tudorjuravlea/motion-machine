# sound/check

## Purpose
Marks a checkmark being drawn: two light notes, up, one for each stroke of the mark.

## Use when / Do not use when
Use when:
- a checkmark that draws itself after a save, a copy, a code or a payment
- a done item in a short list

Do not use when:
- the end of a piece (use `complete`)
- a big success with a reaction (use `success`)
- a message arriving (use `ding`)

## Params
A recipe cue: `recipe.json` holds the cue as layers (contracts/sound-recipe.schema.json) and the sound system draws it with `layers()` in `runtime/kit/synth.js`. `render(ctx, at, feel, opts)` is the same call as for a code cue; `feel` is not read, because a recipe is voiced by the style's `sound.profile` and not by the palette. `opts` may carry the params below. The module's `durationS` is 0.34.

| name | type | default | meaning |
|---|---|---|---|
| gain | number | 1 | a multiplier on the cue; 1 is its matched level |
| seed | number | 3010534471 | seed for the noise, the spread and the variation; the same seed renders the same samples |
| emphasis | string | normal | `subtle`, `normal` or `strong`: which layers play |

A beat sets them in `params.cue`: `{ "cue": "check", "params": { "cue": { "gain": 0.8 } } }`.

Brand knobs: emphasis, gain. A brand sets them for every use with `style.patterns["sound/check"]`; the beat's own values win.

## Style variables consumed
None of the `--mm-*` variables: a sound pattern has no CSS. The style's `sound.profile` (a name in `styles/sound/` or a path) sets the key, the register, the attack and length ceilings, the room, the width and the level this cue is voiced at; without one the recipe renders as written. The mix applies the style's `loudnessLufs`, not this pattern.

## Legibility and rest notes
Meaning: a checkmark is drawn: something is done. A cue with no visible event does not exist (W-CUE). Material: two sines, G5 (784 Hz) and C6 (1046.5 Hz), with a trace of a fourth partial, and a faint stroke of noise from normal. Contour: the first note with the short stroke, the second 85 ms later with the long one, a fourth higher and longer. Length: 0.34 s (outcome family); 0.26 s above -40 dB. Emphasis arrangements: subtle: the two notes; normal: adds the stroke; strong: adds an octave on the second note. Level: `masterGain` is set by measuring so the loudest 100 ms, K-weighted, lands on -30 LUFS rendered as written; under glass it measures -29.9 LUFS and under soft-ui -32.2 LUFS (the profiles ask -30 and -32, within 1.5 dB at normal emphasis). Passes W-PALETTE under both shipped profiles at every emphasis. Render is deterministic: seeded noise and seeded variation, no clock, no Math.random.

## Provenance
original: synthesised from oscillators, filters and seeded noise, with numbers set by rendering and measuring in `mm sound-listen`; no audio is sampled.

## Known limits
- Two notes only; a run of checkmarks repeats them, so mark a long list with `tick`.
- It was set by measurement, not by ear; `mm sound-listen` writes a page of players beside the numbers.
