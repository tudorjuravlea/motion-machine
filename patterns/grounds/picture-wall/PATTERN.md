# grounds/picture-wall

## Purpose
A tilted wall of pictures in rows that slide slowly past each other behind a scene, fading into the canvas at the edges.

## Use when / Do not use when
**Use when**
- a scene about a body of work, a range or a community: many things at once, with one sentence over them
- an opening or closing card that needs the pictures of the piece behind it

**Do not use when**
- the viewer must look at one picture: use `layouts/media`
- long body copy: the wall is softened behind words, but it keeps moving beside them

## Params
| name | type | default | meaning |
|---|---|---|---|
| `pictures` | string | `` | the pictures on the wall, paths under assets/ separated by \|; empty hangs plain plates in the brand's colours |
| `rows` | number | 4 | how many rows fit the frame's short side: fewer is bigger pictures (2 to 7) |
| `tilt` | number | -9 | how far the wall leans, in degrees (-25 to 25) |
| `strength` | number | 0.85 | how strongly the pictures show over the canvas (0 to 1) |
| `under` | enum(ink\|muted\|accent) | `ink` | the palette role of the words in front: the wall softens behind them as much as that role needs |
| `cycle` | number | 20 | seconds until the wall is the first one again; longer is slower (8 to 60) |

## Style variables consumed
- `--mm-color-canvas`
- `--mm-color-ink`
- `--mm-color-accent`
- `--mm-color-surface`
- `--mm-color-muted`
- `--mm-color-line`

## Legibility and rest notes
- The kit lays soft patches of canvas under the scene's words, measured once; the wall stays strong beside them.
- The picture is a function of the clock alone and is the same again every `cycle` seconds; a deck holds one still instant.

## Provenance
original: a wall of pictures in counter-sliding rows; our own drawing.

## Known limits
- Each row repeats after three pictures; with fewer than four pictures the repeats are easy to see.
- The pictures named in `pictures` are not checked before the page loads them; a missing one is left out of the wall.
- Pictures are cropped to 3:2, from near their top.

## Library
- elements: background, image
- behaviour: slide, parallax, floating
- style: editorial, premium, geometric
- purpose: atmosphere
- needs: picture
- sound: none
- settings: content=pictures; movement=tilt,cycle; look=rows,strength,under
