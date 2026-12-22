# sound/click

## Purpose
Marks a button pressed and let go: a bright click with its release. Four layers into a high-pass, a dip, soft saturation and a hard end.

## Use when / Do not use when
Use when:
- a button press in a recorded interface
- a toggle or a key on a pad
- a click with its release when the finger is shown lifting

Do not use when:
- a touch on a surface (use `tap`)
- a hover
- a keystroke in a text (use `key`)

## Params
A recipe cue: `recipe.json` holds the cue as layers (contracts/sound-recipe.schema.json) and the sound system draws it with `layers()` in `runtime/kit/synth.js`. `render(ctx, at, feel, opts)` is the same call as for a code cue; `feel` is not read, because a recipe is voiced by the style's `sound.profile` and not by the palette. `opts` may carry the params below. The module's `durationS` is 0.11 for the press and release version.

| name | type | default | meaning |
|---|---|---|---|
| gain | number | 1 | a multiplier on the cue; 1 is its matched level |
| seed | number | 1551804527 | seed for the noise and the spread; the same seed renders the same samples |
| emphasis | string | normal | `subtle`, `normal` or `strong`: which layers play |
| variant | string | press-release | which mouse: `press-release` (bright, a quieter release 85 ms later), `full` (a big mouse with a wooden body), `crisp` (small and thin, all top), `clack` (a faint tick, then the clack), `firm` (slow, 126 ms between press and release), `soft` (quiet and short), or `press` alone; one for the whole film |
| durS | number | 0 | seconds the cue is aimed to last (`runtime/kit/aim.js`: every time of the recipe is scaled, then the cue ends on that second); 0 plays it as written |

A beat sets them in `params.cue`: `{ "cue": "click", "params": { "cue": { "variant": "press" } } }`.

One film has one mouse: every click in it is the same sound, sample for sample, so set `variant` in the style and not on a beat. `mm new` writes one into the piece's `style.json`, picked by the piece's name, unless the brand names its own.

Brand knobs: variant, emphasis, gain. A brand sets them for every use with `style.patterns["sound/click"]`; the beat's own values win.

## Style variables consumed
None of the `--mm-*` variables: a sound pattern has no CSS. The style's `sound.profile` (a name in `styles/sound/` or a path) sets the key, the register, the attack and length ceilings, the room, the width and the level this cue is voiced at; without one the recipe renders as written. The mix applies the style's `loudnessLufs`, not this pattern.

## Legibility and rest notes
Meaning: a button is pressed and let go: a click with its release. A cue with no visible event does not exist (W-CUE). Material: a short burst of band-passed noise at 6 kHz, a tink of three damped partials at 6.2 kHz and its inharmonic partners, a body at 600 Hz that falls to 510, a grit tail at 3.2 kHz; then a 200 Hz high-pass, a 3 dB dip at 3.2 kHz, soft saturation and a hard end. Contour: a snap and a short tail; the release is 85 ms later and about 1.5 dB under the press. Length: 0.11 s (surface family) with the release, 0.05 s for the press alone. Emphasis arrangements: subtle: burst, tink and body; normal: adds the grit; strong: adds an air burst. Level: `masterGain` is set by measuring so the loudest 100 ms, K-weighted, lands on -30 LUFS rendered as written; under glass it measures -30.7 (press and release), -30.4 (press) LUFS and under soft-ui -33.2, -32.8 LUFS (the profiles ask -30 and -32, within 1.5 dB at normal emphasis). Passes W-PALETTE under both shipped profiles as `press-release`, `press`, `full` and `soft`; `crisp` and `firm` report their centre (they live over 9 kHz) and `clack` its peak. The other mice, by measuring: `full` a snap, then 820 Hz and 1.7 kHz 22 ms later, its release at 700 Hz and 2.6 kHz; `crisp` 12.6 kHz over traces of 7.2 and 3.3 kHz, twice, 76 ms apart; `clack` a tick at 8.5 kHz 8 dB down, then 2 to 3 kHz for 4 ms at 49 ms; `firm` 3.9 and 13.5 kHz, twice; `soft` 3.8 kHz, then 1 kHz at 40 ms. Render is deterministic: seeded noise, no clock, no Math.random.

## Provenance
Leonxlnx/earshot, MIT. Ported in idea from its UI click: a squared-decay noise burst, one to three tink partials at 5 to 8 kHz, a 150 to 1200 Hz body, a grit tail, then a high-pass, a de-harsh dip at 2.5 to 4 kHz, soft saturation and a hard-end gate, with an optional quieter release click. The code is our own. The numbers are our own, set by rendering and measuring in `mm sound-listen`; no code is run from it and no sound file is taken. The pitches, the gaps and the lengths of `full`, `crisp`, `clack`, `firm` and `soft` follow measurements of recorded mice; no audio is sampled.

## Known limits
- The dip and the saturation are the cue's `finish`, applied before the room, so a profile's room is not harsh.
- It does not vary: a film's clicks are one mouse.
- It was set by measurement, not by ear; `mm sound-listen` writes a page of players beside the numbers.
