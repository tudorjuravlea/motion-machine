# data/level-bars

## Purpose
A row of tall bars that jump with the music like the meter of a sound desk: each bar is hit on the beat (some also on the half beat), rises in 30 ms and falls back over a quarter of a beat.

## Use when / Do not use when
**Use when**
- a song or a beat leads and a scene needs the music to be seen: under or beside a lyric
- a stage in a film cut to music, with no fact to show

**Do not use when**
- the bars are a quantity: the heights follow the music, not a fact (use `data/bar-grow`)
- a film with no music: the bars then stand still

## Params
| name | type | default | meaning |
|---|---|---|---|
| `bars` | number | 9 | how many bars stand in the row (3 to 16) |
| `floor` | number | 0.12 | the height of a bar between hits, as a share of the row (0 to 0.5) |
| `gap` | number | 0.35 | the gap between bars, as a share of a bar's width (0.1 to 1) |
| `seed` | number | 7 | changes which bars are hit hardest on which beat |
| `every` | enum(beat|half) | `half` | half: the upper bars are also hit on the half beats; beat: every bar only on the beat |
| `tone` | enum(accent|ink|mixed) | `mixed` | the colour of the bars: all accent, all ink, or the accent with an ink bar in each three |

Brand knobs: bars, floor, gap, every, tone (under `style.patterns["data/level-bars"]`).

## Style variables consumed
- `--mm-color-accent`
- `--mm-color-ink`
- `--mm-frame-h`
- `--mm-level-gap`
- `--mm-radius-2`
- `--mm-space-2`

## Legibility and rest notes
- The beats come from the film's music (`mm beats`, or a tempo in the story's `audio`): a bar's height at an instant is worked out from the beat number and where in the beat the instant is, so any instant is the same in any seek order.
- How hard a bar is hit is fixed beforehand from its place and the beat's number (a seeded hash), so the same film moves the same way each time.
- The bass bars also follow how loud the bass is, the top bars the top, when the music was measured.
- In a deck, with no music, or with no beat to follow, every bar stands at a still height. The bars carry no words and no fact.

## Provenance
original: our own design, no source.

## Known limits
- The bars follow the beat and the measured bands, not the notes: they are a meter's look, not a spectrum.
- A hit lasts a quarter of a beat: at a slow tempo the bars are mostly at rest.
- Up to sixteen bars; more would be thinner than a finger on a phone.

## Library
- elements: shape, background
- behaviour: scale, pulse, wave
- style: digital, neon, retro, geometric
- purpose: rhythm, atmosphere
- needs: none
- sound: none
- settings: timing=every; movement=floor; look=bars,gap,seed,tone
