# entrances/unwrap

## Purpose
A thing wrapped in paper is opened: four flaps turn back around their outer edges in perspective, one after another, and the thing inside rises on a spring.

## Use when / Do not use when
**Use when**
- a flat-lay of boxes, envelopes, tins: one item is opened to show what it holds, with one short line
- a reveal that should feel physical and tidy, not a wipe

**Do not use when**
- text that must be readable while the flaps are still over it: the flaps cover the element until they have turned back
- an element that is itself a headline (use `entrances/mask-reveal`)

## Params
| name | type | default | meaning |
|---|---|---|---|
| `rise` | number | 0.84 | the size the thing inside starts at, as a share of its own, before it rises (0.5 to 1) |
| `paper` | enum(surface|line|accent) | `surface` | the colour of the paper |

Brand knobs: paper, rise (under `style.patterns["entrances/unwrap"]`).

## Style variables consumed
- `--mm-color-accent`
- `--mm-color-ink`
- `--mm-color-line`
- `--mm-color-surface`
- `--mm-frame-w`
- `--mm-space-1`
- `--mm-space-2`
- `--mm-space-3`
- `--mm-unwrap-shade`

## Legibility and rest notes
- The flaps open in order top, right, bottom, left, each a quarter-triangle of the element's box, so before the first moves the thing is wholly covered and after the last it is wholly clear.
- At p = 1 the flaps lie open beyond the element and the thing stands at its own size; the flaps stay as the paper of the opened parcel.
- Every angle is worked out from p alone, and the rise is a spring in the seconds since the flaps began, so any instant is the same in any seek order.
- One soft shadow, down and to the right, for the whole layer.

## Provenance
original: our own design, no source.

## Known limits
- The element it opens must be positioned (relative or absolute): the flaps are laid over it by position.
- The paper is one flat colour: no printing, fold lines or tape.
- The flaps use the element's own box, so a thing that does not fill its box shows paper beyond its shape.
- Perspective is the browser's, one vanishing point for all four flaps.

## Library
- elements: image, card, illustration, shape
- behaviour: 3d-rotation, reveal, spring, scale
- style: paper, skeuomorphic, playful
- purpose: introduce, celebrate
- needs: none
- sound: open
- settings: movement=rise; look=paper
