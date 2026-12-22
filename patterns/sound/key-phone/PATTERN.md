# sound/key-phone

## Purpose
Marks one key of the keyboard on a phone's screen: a bright tick a few milliseconds long, with no echo. The space bar is lower and rounder, delete lower still. Glass has no key to come back up, so there is no release.

## Use when / Do not use when
Use when:
- a message or a code typed on a phone
- a search on a phone's screen

Do not use when:
- typing on a computer (use `key-desktop`)
- a touch on a button (use `tap`)
- a text that fades in whole

## Params
A recipe cue: `recipe.json` holds the cue as layers (contracts/sound-recipe.schema.json) and the sound system draws it with `layers()` in `runtime/kit/synth.js`. `render(ctx, at, feel, opts)` is the same call as for a code cue; `feel` is not read, because a recipe is voiced by the style's `sound.profile` and not by the palette. `opts` may carry the params below. The module's `durationS` is 0.03.

| name | type | default | meaning |
|---|---|---|---|
| gain | number | 1 | a multiplier on the cue; 1 is its matched level |
| seed | number | 1787686337 | seed for the noise, the spread and the variation; the same seed renders the same samples |
| emphasis | string | normal | `subtle`, `normal` or `strong`: which layers play |
| variant | string | letter | `letter` (a bright tick), `space` (the space bar: lower, with a faint ring) or `delete` (lowest) |

A beat sets them in `params.cue`: `{ "cue": "key-phone", "params": { "cue": { "variant": "delete" } } }`.

Brand knobs: emphasis, gain. A brand sets them for every use with `style.patterns["sound/key-phone"]`; the beat's own values win.

## Style variables consumed
None of the `--mm-*` variables: a sound pattern has no CSS. The style's `sound.profile` (a name in `styles/sound/` or a path) sets the key, the register, the attack and length ceilings, the room, the width and the level this cue is voiced at; without one the recipe renders as written. The mix applies the style's `loudnessLufs`, not this pattern.

## Legibility and rest notes
Meaning: a key of a phone's on-screen keyboard is touched. A cue with no visible event does not exist (W-CUE). Material: one sine and a 3 ms trace of noise at 3.4 kHz: `letter` at 1.8 kHz, about seven cycles; `space` at 1.35 kHz with a faint ring at 1.64 kHz for 17 ms; `delete` at 735 Hz, which takes 4 ms to swell. No room of its own. Contour: `letter` is at its loudest at once, 10 dB down at 2.5 ms and gone by 4 ms; no second sound. Length: 0.03 s (surface family); a letter is heard for 4 ms. Emphasis arrangements: subtle: the tone; normal and strong: add the noise. Level: `masterGain` is set by measuring so the loudest 100 ms, K-weighted, lands on -30 LUFS rendered as written; under glass it measures -29.9 LUFS and under soft-ui -31.8 LUFS (the profiles ask -30 and -32, within 1.5 dB at normal emphasis). Passes W-PALETTE under soft-ui; glass reports peak, because a few milliseconds at the matched loudness peak near -12 dBFS. Render is deterministic: seeded noise and seeded variation, no clock, no Math.random.

## Provenance
original: synthesised from oscillators, filters and seeded noise, with numbers set by rendering and measuring in `mm sound-listen`; no audio is sampled. The pitch, the length and the shape of each version follow measurements of a phone's keyboard in a screen recording.

## Known limits
- Every letter sounds nearly the same (0.4 % in pitch), as a phone's do.
- The interface patterns choose `space` by themselves where the text has a space; `delete` is chosen by hand.
- It was set by measurement against a recording, not by ear; `mm sound-listen` writes a page of players beside the numbers.
