# ui/voice-orb

## Purpose
A soft living orb shows a voice assistant listening, thinking and speaking, one state flowing into the next.

## Use when / Do not use when
**Use when**
- a voice product, an assistant or an agent is the subject
- a quiet centre of the frame while a narrator speaks

**Do not use when**
- the film shows a real product whose voice mark looks otherwise
- the slot also holds other words: the orb takes the whole slot

## Params
| name | type | default | meaning |
|---|---|---|---|
| `states` | string | listening,thinking,speaking | the states in order: listening, thinking, speaking, separated by commas |
| `hold` | number | 2.7 | seconds each state lasts (1.2 to 8); the last one stays |
| `labels` | string |  | a caption for each state in order, separated by \|; empty shows none |
| `size` | number | 0.56 | the orb's width as a share of the slot's shorter side (0.25 to 0.7) |
| `color` | enum(accent|glow|ink) | `accent` | the orb's main colour |
| `lively` | number | 1 | how much it moves (0.3 to 2) |
| `seed` | number | 7 | another number, another way of moving (0 to 999) |

## Style variables consumed
- `--mm-color-accent`, `--mm-color-glow`, `--mm-color-canvas`, `--mm-color-ink`
- `--mm-font-text`, `--mm-weight-text`, `--mm-size-h2`, `--mm-safe`

## Legibility and rest notes
- The caption is real text under the orb; one shows at a time and the orb never covers it.
- Every frame is a function of the beat's clock; the orb keeps breathing after its last state has arrived.
- With music the swelling follows its bands; with narrator word times it speaks only while a word is said.

## Provenance
original: a sphere whose edge, inside and rings behave differently for hearing, working and talking; our own drawing.

## Known limits
- It does not hear anything: without music or word times the syllables are made up from the clock and the seed.
- Tried with a words file; the music's bands were not tried on a real film.

## Library
- elements: interface, shape, background
- behaviour: liquid, pulse, ripple, glow
- style: futuristic, organic, liquid, digital
- purpose: state, explain, atmosphere
- needs: none
- sound: none
- settings: content=states,labels; timing=hold; movement=size,lively; look=color,seed
