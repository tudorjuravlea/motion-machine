# entrances/plucked

## Purpose
Brings a line in on a taut string that is plucked at its start, the letters riding the wave until it is still.

## Use when / Do not use when
**Use when**
- a short headline with music, sound or rhythm in its subject
- a lively arrival that ends calm

**Do not use when**
- for paragraphs
- with a very short duration: the wave needs time to travel and come back

## Params
| name | type | default | meaning |
|---|---|---|---|
| `seconds` | number | 3 | length of the pluck and the settling in seconds (1.5 to 8) |
| `height` | number | 0.55 | how far the string is pulled, in letter heights (0.1 to 1.2) |
| `speed` | number | 1.4 | how many times a second the string swings (0.5 to 3) |
| `damping` | number | 1 | how fast the swinging dies, 0.4 (long ring) to 3 |
| `pluck` | number | 0.14 | where it is plucked, as a share of the line from its start (0.05 to 0.5) |
| `keep` | boolean | false | keep the string under the line at rest |

## Style variables consumed
- `--mm-color-muted` at 55 % for the string and its pegs
- the slot's own type

## Legibility and rest notes
At p = 1 the slot is its plain text with nothing added; with `keep` the still string stays under each line. Wrapped lines swing in phase and their letters never run into each other. Descenders cross the string.

## Provenance
original: letters riding a plucked string's standing waves; our own numbers and drawing

## Known limits
- each line of a wrapped headline gets its own string, as wide as the widest line
- the pull can touch an element set close above

## Library
- elements: heading, word, line
- behaviour: wave, elastic, stroke-drawing, text-splitting
- style: playful, geometric, organic
- purpose: introduce, rhythm
- needs: text
- sound: tap
- settings: timing=seconds; movement=height,pluck; physics=speed,damping; look=keep
