# data/step-drawing

## Purpose
A drawing of our own that shows one step happening, in lines and flat shapes in the palette roles: molecules loose and moving, molecules freezing into a grid, a balance tipping, ice rising to float in a glass.

## Use when / Do not use when
**Use when**
- an explainer told in steps where each step is a thing that moves (`layouts/held-question`, or any slot with room)
- no picture to hand: the drawing needs no asset, and takes the brand's colours

**Do not use when**
- the thing drawn is a quantity (use `data/bar-grow`)
- a subject that is not one of the four: use a picture

## Params
| name | type | default | meaning |
|---|---|---|---|
| `subject` | enum(water|freeze|balance|float) | `water` | what is drawn: loose molecules, molecules freezing into a grid, a balance that tips, ice rising to float in a glass |
| `dur` | number | 0 | seconds the step takes to happen, 0.5 to 8; 0 takes the subject's own time (water 0.6, freeze 4.4, balance 2.2, float 2.4) |
| `tip` | number | -9 | for the balance: degrees it tips to (negative: the left side goes down), -20 to 20 |

Brand knobs: subject (under `style.patterns["data/step-drawing"]`).

## Style variables consumed
- `--mm-color-accent`
- `--mm-color-ink`
- `--mm-color-surface`

## Legibility and rest notes
- Everything is worked out from the entrance's progress and from the film's time alone: the loose pack's places and wander are fixed beforehand (a seeded hash, never a random draw), so any instant is the same in any seek order.
- The entrance lasts as long as the step takes (water 0.6 s, freeze 4.4 s, balance 2.2 s, float 2.4 s). When it is over the drawing is finished but never dead: the molecules keep wandering or shiver in the grid, the balance sways a degree, the floating ice bobs, for as long as the scene lasts.
- In a deck, or with no film time, every drawing is still.
- The drawing carries no words and no fact.

## Provenance
original: our own design, no source.

## Known limits
- Four subjects; another is a picture.
- The molecules are circles joined by bonds, not a model of water.
- The drawing is fitted to the element's box without cropping: a very wide box leaves space at the sides.

## Library
- elements: illustration, shape
- behaviour: transform, floating, rotate
- style: hand-drawn, geometric, playful
- purpose: explain, atmosphere
- needs: none
- sound: none
- settings: content=subject; timing=dur; movement=tip
