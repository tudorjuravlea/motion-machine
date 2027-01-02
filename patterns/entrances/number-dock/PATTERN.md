# entrances/number-dock

## Purpose
A number fills the frame, stands still for a moment, then shrinks on a spring to the corner its layout gave it, so the step it numbers can be shown beside it.

## Use when / Do not use when
**Use when**
- a numbered step, rule or chapter that opens on its number (`layouts/step`)
- a count that must be read before anything else is on screen

**Do not use when**
- a number that is data: a figure that counts up (use `entrances/count`)
- a slot that is not in a corner: the number shrinks toward whatever place its layout gave it, so a centred slot would only blink

## Params
| name | type | default | meaning |
|---|---|---|---|
| `hold` | number | 0.5 | seconds the number stands big and still before it shrinks, 0 to 1.5 |
| `fill` | number | 0.88 | how much of the frame the big number covers, as a share of the frame's width and height, 0.4 to 1 |

Brand knobs: hold, fill

## Style variables consumed
- spring role `ui` carries the shrink; the entrance lasts `hold` plus 0.7 s (`params.dur` is not read)

## Legibility and rest notes
- The big number is on screen from its first instant, so a film that opens on it has words on its first frame.
- The move is the centre of the number to the centre of its place, and the scale about that centre, so nothing but the number moves.
- A number is type: the spring never carries it past its place. At rest nothing is written.
- Whatever else the scene shows should arrive after the hold; the layout's other slots are hidden until their own beat.

## Provenance
original: our own design, no source.

## Known limits
- The big number is sized from its own ink, so a number of three digits is scaled less than one of one digit and is never wider than the frame.
- A camera move over the scene moves the big number with the rest.

## Library
- elements: number
- behaviour: spring, scale, slide
- style: editorial, geometric, corporate
- purpose: highlight-number, introduce, transition
- needs: number
- sound: slide, whoosh
- settings: timing=hold; movement=fill
