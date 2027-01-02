# entrances/picture-trail

## Purpose
Pictures are dropped one after another along a curved path and the last, the slot's own, grows into the hero over them.

## Use when / Do not use when
**Use when**
- one picture was chosen from many, or is the latest of a series
- a picture needs a lead-up before it stands alone

**Do not use when**
- every picture must be read: the earlier ones are covered within two seconds
- the slot holds words, not a picture

## Params
| name | type | default | meaning |
|---|---|---|---|
| `pictures` | string | `` | the pictures dropped before this one, paths under assets/ separated by \|; empty drops plates in the brand's colours |
| `count` | number | 6 | how many pictures land, the hero included (3 to 10) |
| `size` | number | 0.46 | the size of a dropped picture as a share of the hero (0.25 to 0.65) |
| `bend` | number | 1 | how much the path curves, 0 (a straight line) to 1.4 |
| `turn` | number | 8 | the most a picture lies turned, in degrees (0 to 20) |

## Style variables consumed
- `--mm-color-canvas`
- `--mm-color-ink`
- `--mm-color-accent`
- `--mm-color-surface`
- `--mm-color-muted`

## Legibility and rest notes
- At p = 1 the canvas is gone and the slot is the plain picture in its frame.
- The pictures stay on the slot's own box (their corners and shadows may pass it a little); the headline and caption are not crossed.

## Provenance
original: a trail of dropped pictures ending in the hero; our own drawing.

## Known limits
- The slot must hold a picture; with none the pattern does nothing.
- The pictures named in `pictures` are not checked before the page loads them; with none loaded, plates are drawn.
- The dropped pictures are cropped to the hero's shape.

## Library
- elements: image
- behaviour: stagger, scale, rotate, trail
- style: playful, editorial, paper
- purpose: introduce, rhythm
- needs: picture
- sound: pop-in, swipe
- settings: content=pictures; timing=count; movement=bend,turn; look=size
