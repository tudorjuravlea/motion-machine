# entrances/pixels-clear

## Purpose
A picture starts as a few big squares that divide into smaller ones, in a wave across it, until it is sharp.

## Use when / Do not use when
**Use when**
- a picture is the answer to a question just asked: it becomes clear as the viewer watches
- a digital or data-minded brand opens a picture

**Do not use when**
- the picture is small on screen or nearly one colour: the squares barely differ
- the slot holds words

## Params
| name | type | default | meaning |
|---|---|---|---|
| `blocks` | number | 3 | how many big squares fit the picture's short side at the start (2 to 8) |
| `wave` | enum(across\|down\|corner\|out) | `corner` | which way the dividing runs: left to right, top to bottom, from the top corner, or from the middle out |
| `spread` | number | 0.42 | how far behind the first square the last one divides, as a share of the entrance (0 to 0.55) |
| `ragged` | number | 0.35 | how uneven the wave front is, 0 (a clean line) to 1 |
| `gap` | number | 1 | how wide the hairline between freshly divided squares is, 0 (none) to 3 |

## Style variables consumed
- duration: the module's own 2.2 s, or a beat's `params.dur`

## Legibility and rest notes
- At p = 1 the canvas is gone and the slot is the plain picture.
- The squares' colours are the picture's own means; it paints no colour of its own.

## Provenance
original: a wave of squares dividing until the picture is sharp; our own drawing.

## Known limits
- The slot must hold a picture; it is framed as `object-fit: cover`.
- On a picture with much empty space the first squares are close to one another in colour.

## Library
- elements: image
- behaviour: reveal, morph, wave
- style: digital, geometric, retro
- purpose: introduce, transform
- needs: picture
- sound: ready, tick
- settings: movement=wave,spread,ragged; look=blocks,gap
