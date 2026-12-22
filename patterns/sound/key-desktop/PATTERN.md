# sound/key-desktop

## Purpose
Marks one key of a keyboard on a desk or a laptop: pressed to the bottom, then let go. A plastic click over a small thud, and a second, quieter click as the key comes back up.

## Use when / Do not use when
Use when:
- a line, a figure or a command typed on a computer
- a field filled in with a mouse beside it
- the key that commits a line

Do not use when:
- typing on a phone's screen (use `key-phone`)
- a click on a control (use `click`)
- a text that fades in whole

## Params
A recipe cue: `recipe.json` holds the cue as layers (contracts/sound-recipe.schema.json) and the sound system draws it with `layers()` in `runtime/kit/synth.js`. `render(ctx, at, feel, opts)` is the same call as for a code cue; `feel` is not read, because a recipe is voiced by the style's `sound.profile` and not by the palette. `opts` may carry the params below. The module's `durationS` is 0.14.

| name | type | default | meaning |
|---|---|---|---|
| gain | number | 1 | a multiplier on the cue; 1 is its matched level |
| seed | number | 3435149697 | seed for the noise, the spread and the variation; the same seed renders the same samples |
| emphasis | string | normal | `subtle`, `normal` or `strong`: which layers play |

A beat sets them in `params.cue`: `{ "cue": "key-desktop", "params": { "cue": { "gain": 0.8 } } }`.

Brand knobs: emphasis, gain. A brand sets them for every use with `style.patterns["sound/key-desktop"]`; the beat's own values win.

## Style variables consumed
None of the `--mm-*` variables: a sound pattern has no CSS. The style's `sound.profile` (a name in `styles/sound/` or a path) sets the key, the register, the attack and length ceilings, the room, the width and the level this cue is voiced at; without one the recipe renders as written. The mix applies the style's `loudnessLufs`, not this pattern.

## Legibility and rest notes
Meaning: a key of a desktop or laptop keyboard goes down and comes up. A cue with no visible event does not exist (W-CUE). Material: two bands of seeded noise, 4.3 kHz for the touch and 1.9 kHz for the key meeting its plate 6 ms later, over a short 430 Hz body and a 190 Hz thud; the release is a 3.6 kHz click 88 ms after the touch. About a fifth of its power is under 300 Hz and four tenths are between 2 and 10 kHz. Contour: a hard start, down 30 dB within 40 ms, then the release about 13 dB under the press; no pitch. Length: 0.14 s (surface family); 0.10 s above -40 dB. Emphasis arrangements: subtle: touch, plate, body and a bare release; normal: adds the thud and the body of the release; strong: adds air over 7 kHz. Level: `masterGain` is set by measuring so the loudest 100 ms, K-weighted, lands on -30 LUFS rendered as written; under glass it measures -29.7 LUFS and under soft-ui -32.1 LUFS (the profiles ask -30 and -32, within 1.5 dB at normal emphasis). Does not pass W-PALETTE, by design: a real key is a 6 ms click over a small thud, so at the matched loudness it peaks near -13 dBFS (glass reports peak), and its centre of sound is 2.7 kHz, a little over soft-ui's 2.5 kHz (soft-ui reports register). Render is deterministic: seeded noise and seeded variation, no clock, no Math.random.

## Provenance
original: synthesised from oscillators, filters and seeded noise, with numbers set by rendering and measuring in `mm sound-listen`; no audio is sampled.

## Known limits
- Held down to 2.5 kHz it would stop sounding like a keyboard; the table in tests/sound/engine-cues.test.mjs names what the gate says.
- Each stroke varies in pitch and force from one seeded draw; `mm sound` gives a run several seeds.
- It was set by measurement, not by ear; `mm sound-listen` writes a page of players beside the numbers.
