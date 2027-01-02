# exits/dust-away

## Purpose
A picture comes apart from one side into fine dust that the wind carries off.

## Use when / Do not use when
**Use when**
- something is over: the old version, a problem, the thing being replaced
- a picture should leave with more weight than a fade

**Do not use when**
- a light or cheerful moment: dust reads as loss
- a person's portrait, unless the piece is about their leaving and they agreed

## Params
| name | type | default | meaning |
|---|---|---|---|
| `wind` | enum(right\|left) | `right` | which way the wind blows; the picture goes from the other side first |
| `reach` | number | 0.55 | how far the dust is carried, as a share of the picture's width (0.15 to 1) |
| `grain` | number | 4 | the size of a grain of dust, as a share of the picture's width in thousandths (2 to 10) |
| `gust` | number | 1 | how much the dust curls in the gusts, 0 (straight) to 2 |
| `lift` | number | 0.3 | how much the wind carries the dust up (1) or lets it sink (-1) |
| `front` | number | 1 | how torn the edge is where the picture comes apart, 0 (a straight line) to 2 |

## Style variables consumed
- duration: the module's own 2.2 s, or a beat's exit `dur`
- easing role `exit` (applied by the kit to the exit progress)

## Legibility and rest notes
- The first frame is the plain picture; at p = 1 the slot is bare.
- Dust is gone before it rises past the picture's top, so it never crosses the words above.

## Provenance
original: a picture blown away as dust; our own drawing.

## Known limits
- The slot must hold a picture; with another slot the element only leaves at the end.
- The dust is the picture's own colour: on a picture close to the canvas colour it is faint.

## Library
- elements: image
- behaviour: particle-explosion, distortion, floating
- style: organic, experimental, editorial
- purpose: transform, transition
- needs: picture
- sound: whoosh, downlifter
- settings: movement=wind,reach,gust,lift,front; look=grain
