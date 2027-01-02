# entrances/exploded

## Purpose
One thing comes apart into its layers in the air, one over the other, each with its name on a line.

## Use when / Do not use when
**Use when**
- what is inside a product, a service or a system is the story
- two to six layers stand one on another

**Do not use when**
- the parts are steps in time (use `data/timeline` or `layouts/step`)
- the real product must be recognised

## Params
| name | type | default | meaning |
|---|---|---|---|
| `layers` | string | none | the parts from top to bottom: `Glass \| Board: chips \| Battery: cells`; after the colon what is drawn on the plate (plain, lines, chips, cells, ring, rim), up to six |
| `shape` | enum(plate\|tall\|disc) | `plate` | the outline of the thing: a square plate, a tall one like a phone, a round one |
| `pick` | number | `0` | the layer in the accent, counted from the top; 0 for none |
| `apart` | number | `1` | how far the layers part, 0.4 to 1 (all the room there is) |

Brand knobs: shape, apart (under `style.patterns["entrances/exploded"]`).

## Style variables consumed
- `--mm-color-accent`
- `--mm-color-accentInk`
- `--mm-color-canvas`
- `--mm-color-ink`
- `--mm-color-muted`
- `--mm-color-surface`
- `--mm-color-surfaceInk`
- `--mm-device-shade`
- `--mm-font-display`
- `--mm-font-mono`
- `--mm-font-text`
- `--mm-radius-1`
- `--mm-size-body`
- `--mm-size-h1`
- `--mm-size-h2`
- `--mm-space-1`
- `--mm-space-2`
- `--mm-tracking-display`
- `--mm-tracking-mono`
- `--mm-tracking-text`
- `--mm-weight-display`
- `--mm-weight-mono`
- `--mm-weight-text`

## Legibility and rest notes
- It stands whole first, then the top layer lifts first; a name arrives when its layer has stopped.
- Every name stands on the same side, in the order of the layers.

## Provenance
original

## Known limits
- Flat layers only: a thing whose parts sit beside each other needs a drawing of its own.

## Library
- elements: illustration
- behaviour: stagger, slide, transform
- style: geometric, corporate, digital
- purpose: explain
- needs: script
- sound: open, step
- settings: content=layers,pick; look=shape; movement=apart
