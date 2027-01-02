# entrances/picture-strips

## Purpose
Several pictures stand as narrow tall strips; each opens wide in turn while the others make room, and the slot's own takes the frame.

## Use when / Do not use when
**Use when**
- a few things of one kind are shown before the one that matters: a range, a series, the options
- the last picture is the point of the scene

**Do not use when**
- every picture must stay on screen to be compared
- the pictures only read whole: a closed strip shows a slice

## Params
| name | type | default | meaning |
|---|---|---|---|
| `pictures` | string | `` | the pictures opened before this one, paths under assets/ separated by \|; empty stands plates in the brand's colours |
| `count` | number | 5 | how many strips when no pictures are named, the slot's own included (3 to 8) |
| `open` | number | 0.62 | how much of the width the open strip takes (0.4 to 0.8) |
| `gap` | number | 1 | the space between strips, 0 (none) to 3 |
| `dim` | number | 0.5 | how far a closed strip falls back into the canvas (0 to 0.8) |
| `mark` | enum(accent\|ink\|surface\|none) | `accent` | the palette role of the short line under the open picture, or none |

## Style variables consumed
- `--mm-color-canvas`
- `--mm-color-ink`
- `--mm-color-accent`
- `--mm-color-surface`
- `--mm-color-muted`

## Legibility and rest notes
- At p = 1 the canvas is gone and the slot is the plain picture.
- All of it happens inside the picture's frame; no words are crossed.

## Provenance
original: strips that open in turn and end on one picture; our own drawing.

## Known limits
- The slot must hold a picture.
- The pictures named in `pictures` (at most 7) are not checked before the page loads them; one missing is drawn as a plate.
- Each picture is cropped to the open strip's shape.

## Library
- elements: image
- behaviour: masking, reveal, stagger
- style: editorial, geometric, premium
- purpose: introduce, rhythm, guide
- needs: picture
- sound: swipe, slide
- settings: content=pictures; timing=count; look=open,gap,dim,mark
