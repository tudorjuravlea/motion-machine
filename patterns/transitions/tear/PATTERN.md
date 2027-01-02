# transitions/tear

## Purpose
The outgoing scene is a sheet of paper that tears open and shows the incoming scene behind it.

## Use when / Do not use when
**Use when**
- a paper or collage film, where every scene opens as a new sheet
- a change of subject that should feel physical

**Do not use when**
- a calm piece in a flat, clean look: the torn edge is the loudest thing on screen
- every cut of a film with the same `shape`: the variety is the point
- a style with no paper in it

## Params
| name | type | default | meaning |
|---|---|---|---|
| `shape` | enum(hole\|slit\|band\|burst) | `hole` | how the paper opens: a widening hole, an upright slit that parts, a band across the frame, a spiked burst |
| `rough` | number | 1 | how ragged the edge is, 0.3 to 2 |
| `rim` | number | 1 | how wide the bare torn rim is, 0 (none) to 2 |
| `seed` | number | 1 | another number tears another edge |

## Style variables consumed
- duration role `slow`

## Legibility and rest notes
- The incoming section is clipped to the opening and the outgoing one lies whole under it, so every pixel shows one scene.
- The rim and its shadow are one SVG marked `data-mm-overlay` on the outgoing section; at p = 1 the clip is removed and nothing is left.
- The edge is a hash of the point and `seed`: any seek draws the same tear.

## Provenance
- A public page on torn-paper explainers, no licence stated: ideas only, in our own words and code; nothing copied.

## Known limits
- On a wide frame a `slit` opens fast in its last third: its sides have further to go than its ends.
- The rim takes the lighter of the outgoing scene's ink and canvas; a brand whose two are close in lightness gets a faint rim.

## Library
- elements: background
- behaviour: reveal, masking
- style: paper, hand-drawn, organic
- purpose: transition, introduce
- needs: none
- sound: whoosh
- settings: look=shape,rough,rim,seed
