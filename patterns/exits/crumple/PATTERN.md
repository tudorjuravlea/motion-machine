# exits/crumple

## Purpose
Throws an element away: it is crumpled into a paper ball that arcs into a bin.

## Use when / Do not use when
**Use when**
- a draft, a bad idea or an old way is rejected
- the tone can be light

**Do not use when**
- what leaves is something people value: the gesture is dismissive
- the foot of the frame is full: the bin stands there

## Params
| name | type | default | meaning |
|---|---|---|---|
| `ball` | number | 1 | how big the crumpled ball is (0.6 to 1.5) |
| `side` | enum(right\|left) | `right` | the side the bin stands on |
| `arc` | number | 1 | how high the throw goes (0.3 to 2) |
| `rim` | enum(accent\|muted\|ink) | `accent` | the colour role of the bin's rim |
| `seed` | number | 1 | which way the creases fall (0 to 99) |

## Style variables consumed
- `--mm-color-surface`, `--mm-color-muted`, `--mm-color-accent`, `--mm-color-ink`, `--mm-device-shade`
- `--mm-radius-1`, `--mm-space-0`
- the module's `dur` (3 s); a beat's `params.exit.dur` sets another

## Legibility and rest notes
At the start nothing is written: the element is itself. The words fade on the paper as it becomes a ball, so no half letters cross. At the end it is hidden and the bin is gone.

## Provenance
original: a page crumpled in three steps and thrown into a bin; our own drawing

## Known limits
- The page is 24 flat facets, so the ball is faceted rather than smooth.
- Each facet is a copy of the element: a very heavy element costs more to draw.
- Pieces pass over whatever stands between the element and the bin.

## Library
- elements: heading, paragraph, card, image
- behaviour: transform, distortion, rotate
- style: paper, playful, hand-drawn
- purpose: state, transition, emphasise
- needs: none
- sound: slide, tap
- settings: movement=ball,side,arc; look=rim,seed
