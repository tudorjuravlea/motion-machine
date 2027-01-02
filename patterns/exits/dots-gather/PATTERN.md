# exits/dots-gather

## Purpose
Takes words away by turning them into dots that gather into one point or a short line.

## Use when / Do not use when
**Use when**
- a thought is being boiled down: many words, then one point
- the next scene starts from a dot or a rule in the middle

**Do not use when**
- a long paragraph: the letters are too small to break into dots
- the words must leave quickly: use `fade-out`

## Params
| name | type | default | meaning |
|---|---|---|---|
| `to` | enum(point\|line) | point | where the dots gather: one round point, or a short line |
| `dots` | number | 1800 | how many dots the words break into (400 to 4000) |
| `drift` | number | 0.9 | how far they wander on the way, in type sizes (0 to 2) |
| `length` | number | 2.4 | the line's length, in type sizes (0.5 to 6) |
| `tint` | enum(accent\|ink) | accent | the colour the dots take as they gather |

## Style variables consumed
- `--mm-color-accent`
- `--mm-travel` scales the wander
- easing role `exit` (turned back, so the drift runs on real time)
- as an exit its length is `params.exit.dur`

## Legibility and rest notes
At p = 0 and p = 1 nothing is written; the kit hides the slot when the exit completes. Each letter stays as type until its own dots set off. Played backwards (p from 1 to 0) the point sends a ring inward, bursts into dots that fly out from the left-over middle and write the words from right to left, and the type takes over from them.

## Provenance
original: words breaking into dots of their own shape that gather to a point or a line; our own drawing

## Known limits
- An exit is short unless the beat says `params.exit.dur`; give it 2 to 3 seconds.
- The point is gone the moment the kit hides the slot: a scene that should keep it must draw its own.
- Small type gives few dots per letter and reads as grain.

## Library
- elements: heading, word, particles
- behaviour: particle-explosion, morph, trail
- style: digital, futuristic, minimal
- purpose: transition, transform
- needs: text
- sound: whoosh
- settings: content=to; movement=drift,length; look=dots,tint
