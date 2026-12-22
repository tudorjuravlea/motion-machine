# sound/slide

## Purpose
Marks a card, a row, a chip or a sheet sliding to a new place and settling there: a short brush of a surface and a soft touch as it stops.

## Use when / Do not use when
Use when:
- a card picked, swiped or fanned out
- a row pushing the others down, a chip flying to its slot
- a sheet or a next screen sliding in

Do not use when:
- a cut between scenes (use `swipe` or `whoosh`)
- a part that appears in place (use `pop-in`)
- every item of a long list

## Params
A recipe cue: `recipe.json` holds the cue as layers (contracts/sound-recipe.schema.json) and the sound system draws it with `layers()` in `runtime/kit/synth.js`. `render(ctx, at, feel, opts)` is the same call as for a code cue; `feel` is not read, because a recipe is voiced by the style's `sound.profile` and not by the palette. `opts` may carry the params below. The module's `durationS` is 0.27.

| name | type | default | meaning |
|---|---|---|---|
| gain | number | 1 | a multiplier on the cue; 1 is its matched level |
| seed | number | 1469179366 | seed for the noise, the spread and the take; the same seed renders the same samples |
| emphasis | string | normal | `subtle`, `normal` or `strong`: which layers play |
| variant | string | card | `card` (a card, a row or a chip that moves) or `window` (a window, a panel or a pop-up coming in: longer, lower, with a soft landing) |

A beat sets them in `params.cue`: `{ "cue": "slide", "params": { "cue": { "gain": 0.8 } } }`.

Brand knobs: variant, emphasis, gain. A brand sets them for every use with `style.patterns["sound/slide"]`; the beat's own values win.

## Style variables consumed
None of the `--mm-*` variables: a sound pattern has no CSS. The style's `sound.profile` (a name in `styles/sound/` or a path) sets the key, the register, the attack and length ceilings, the room, the width and the level this cue is voiced at; without one the recipe renders as written. The mix applies the style's `loudnessLufs`, not this pattern.

## Legibility and rest notes
Meaning: a card, a row, a chip or a sheet slides to a new place and settles. A cue with no visible event does not exist (W-CUE). Material: seeded noise at 1.2 kHz for the surface, a lower band at 480 Hz from normal, and a small 210 Hz touch as it settles. Contour: it sets off at once, is loudest 70 to 100 ms in, dies away and touches down at 0.17 s; no pitch. Length: 0.27 s (surface family); 0.2 s above -40 dB. `window` is the same gesture for something larger: noise at 780 and 330 Hz, a 160 Hz touch at 0.24 s, 0.37 s in all. Emphasis arrangements: subtle: the brush; normal: adds its body and the touch; strong: adds an edge at 2.3 kHz. Level: `masterGain` is set by measuring so the loudest 100 ms, K-weighted, lands on -30 LUFS rendered as written; under glass it measures -30.0 LUFS and under soft-ui -32.8 LUFS (the profiles ask -30 and -32, within 1.5 dB at normal emphasis). Passes W-PALETTE under both shipped profiles at every emphasis. Every take differs: `mm sound` gives each slide in a film its own seed, which moves the pitch up to 0.4 octave, the length up to 25 % and the loudest moment up to 35 % either way; the first is the recipe as written, and no take comes back. The mix lines each up by its loudest moment, 60 ms after the move begins, so a long take is not a late one. Render is deterministic: seeded noise and seeded variation, no clock, no Math.random.

## Provenance
original: synthesised from oscillators, filters and seeded noise, with numbers set by rendering and measuring in `mm sound-listen`; no audio is sampled.

## Known limits
- Two sizes: for a long travel use `whoosh`, whose length is a param.
- It was set by measurement, not by ear; `mm sound-listen` writes a page of players beside the numbers.
