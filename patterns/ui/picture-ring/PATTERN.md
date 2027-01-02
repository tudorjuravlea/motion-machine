# ui/picture-ring

## Purpose
Shows a handful of pictures in turn on a ring in space, the one in front large and named.

## Use when / Do not use when
**Use when**
- three to eight pictures of equal weight: work, places, products
- each needs only a name

**Do not use when**
- the pictures must be compared at the same size
- a picture holds small detail that must be read

## Params
| name | type | default | meaning |
|---|---|---|---|
| `words` | string | (empty) | a name for each picture, separated by \|; empty uses the slot text |
| `pictures` | string | (empty) | picture files, separated by \|, three to eight; empty draws plain plates |
| `turns` | number | 0 | how many places the ring turns; 0 goes all the way round (0 to 16) |
| `rise` | number | 1 | how much higher the far side stands, as if seen from above (0 to 2) |
| `dim` | number | 1 | how much the far pictures fade and soften (0 to 1.4) |
| `size` | number | 1 | the ring's share of the room it stands in (0.5 to 1) |

A beat's `asset` is used as the only picture when `pictures` is empty, and repeats on every place.

## Style variables consumed
- `--mm-color-surface`, `--mm-color-surfaceInk`, `--mm-color-line`, `--mm-color-accent`, `--mm-color-muted`, `--mm-color-canvas`, `--mm-color-ink`, `--mm-device-shade`
- `--mm-font-display`, its weight and tracking, `--mm-radius-2` to `--mm-radius-4`, `--mm-space-0`
- the module's `dur` (8 s); a beat's `params.dur` sets another, best about 1.3 s a place

## Legibility and rest notes
Only the front picture's name is shown, and one name is gone before the next appears. Each picture holds still in front before the ring moves on. At p = 1 the ring stands with a picture square to the viewer.

## Provenance
original: a turning ring of pictures with veils for distance and one name in front; our own drawing

## Known limits
- Pictures are cropped to a near square.
- Pictures named only in `pictures` are not loaded ahead by the kit; a still frame waits for them.
- A long name is not wrapped: keep it to two or three words.

## Library
- elements: image, card
- behaviour: 3d-rotation, rotate, scale, blur
- style: premium, minimal, corporate
- purpose: introduce, guide, rhythm
- needs: none
- sound: slide
- settings: content=words,pictures; timing=turns; movement=rise,size; look=dim
