# entrances/spiral-portrait

## Purpose
A picture is drawn by one single spiral line from the middle out, its thickness carrying the light and dark.

## Use when / Do not use when
**Use when**
- a picture with strong shapes and contrast is introduced as something made by hand or by a machine
- a portrait illustration, a product or a mark deserves a moment of its own

**Do not use when**
- the picture is full of small text or thin detail: the line is coarser than it
- the picture is pale all over: the line stays thin

## Params
| name | type | default | meaning |
|---|---|---|---|
| `lines` | number | 32 | how many turns the line makes from the middle to the edge: more is finer (16 to 80) |
| `weight` | number | 0.92 | the thickest the line grows, as a share of the room between turns (0.4 to 1) |
| `square` | number | 1 | how far the spiral squares up to fill the frame, 0 (a round portrait) to 1 |
| `colour` | enum(ink\|accent\|muted\|picture) | `ink` | the line's colour: a palette role, or the picture's own colours |
| `rest` | enum(picture\|line) | `picture` | what stays: the picture, which the line swells into, or the spiral drawing |
| `pen` | enum(accent\|ink\|none) | `accent` | the palette role of the pen's point while it draws, or none |

## Style variables consumed
- `--mm-color-ink`
- `--mm-color-canvas`
- `--mm-color-accent`
- `--mm-color-muted`

## Legibility and rest notes
- With `rest: picture`, at p = 1 the canvas is gone and the slot is the plain picture.
- With `rest: line` the drawing stays over the hidden picture, the same at every rest.
- On a dark brand the thickness carries the light, so the drawing is never a negative.

## Provenance
original: one spiral line, thick and thin, that draws a picture; our own drawing.

## Known limits
- The slot must hold a picture; it is framed as `object-fit: cover`.
- Detail finer than the room between two turns is lost.

## Library
- elements: image
- behaviour: stroke-drawing, reveal, morph
- style: hand-drawn, geometric, experimental
- purpose: introduce, transform
- needs: picture
- sound: ready, riser
- settings: content=rest; movement=square; look=lines,weight,colour,pen
