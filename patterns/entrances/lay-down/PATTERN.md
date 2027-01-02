# entrances/lay-down

## Purpose
A thing is set down on a surface seen from above: it starts a little larger and turned a few degrees, with its shadow far and soft, and lands as the size, the turn and the shadow close in together.

## Use when / Do not use when
**Use when**
- a flat-lay: objects, cards, parcels laid on a table one after another
- any item that is a thing on a surface, not type

**Do not use when**
- bare type (the turn and the size read as a mistake: use `entrances/rise`)
- a thing that comes in from outside the frame (use `entrances/paper-land`)

## Params
| name | type | default | meaning |
|---|---|---|---|
| `turn` | number | 5 | degrees it is turned in the air, 0 to 15; it lands level, the side of the turn is fixed for each element |
| `size` | number | 1.14 | how much larger it starts, as a multiple of its own size (1 to 1.4) |

Brand knobs: turn, size (under `style.patterns["entrances/lay-down"]`).

## Style variables consumed
- `--mm-color-ink`
- `--mm-lay-lift`
- `--mm-space-1`
- `--mm-space-3`

## Legibility and rest notes
- p is clamped: the thing never passes its place and never overshoots its size.
- At p = 1 nothing is left written on the element: the slot is exactly as its layout draws it, with its shadow at rest.
- The entrance sets `--mm-lay-cast` and `--mm-lay-blur` on the slot; the layout's own drawing reads them in its `drop-shadow` (`layouts/flat-lay` does), down and to the right at every height, so a whole table of things has one light.

## Provenance
original: our own design, no source.

## Known limits
- The turn is a few degrees: a thing seen from above that spins fully is not set down but thrown.
- It draws no shadow of its own: a layout that does not read `--mm-lay-cast` and `--mm-lay-blur` shows the size and turn only.

## Library
- elements: image, card, shape, illustration, icon
- behaviour: scale, rotate
- style: paper, skeuomorphic, premium
- purpose: introduce
- needs: none
- sound: tap, slide
- settings: movement=turn,size
