# emphasis/outline-echo

## Purpose
Outlines of the words or the plate step outward in rhythm, thinning and fading, while the thing taps for each one.

## Use when / Do not use when
**Use when**
- a short word or line that should ring out: an announcement, a call, a name
- a button or a card that should be noticed

**Do not use when**
- a long line or a paragraph: the outlines become a frame round a block
- a busy background: thin outlines are lost on it

## Params
| name | type | default | meaning |
|---|---|---|---|
| `count` | number | 4 | how many outlines step out (2 to 7) |
| `reach` | number | 1.1 | how far the last one gets, in type sizes (0.3 to 2.5) |
| `weight` | number | 0.07 | how thick an outline starts, in type sizes (0.02 to 0.15) |
| `rhythm` | number | 0.14 | the time between two outlines, as a share of the beat (0.05 to 0.2) |
| `color` | enum(accent|glow|ink|muted) | `accent` | the colour of the outlines |
| `tap` | boolean | true | the words give a small tap as each outline leaves |

## Style variables consumed
- `--mm-color-accent`, or `--mm-color-glow`, `--mm-color-ink`, `--mm-color-muted` with `color`

## Legibility and rest notes
- At p = 0 and p = 1 nothing is written: the slot is the plain element.
- The outlines start clear of the letters and never cross them; they are cut away around the scene's other words.

## Provenance
original: rings at a growing distance from a shape, sent out on a beat; our own drawing.

## Known limits
- On a slot with no plate, what is outlined is its words, not a picture inside it.
- Near the edge of the frame the reach is cut to the room there is.

## Library
- elements: word, heading, button, card
- behaviour: ripple, pulse, scale
- style: playful, geometric, retro
- purpose: emphasise, celebrate, rhythm
- needs: none
- sound: tick
- settings: timing=count,rhythm; movement=reach,tap; look=weight,color
