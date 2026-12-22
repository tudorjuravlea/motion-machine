# layouts/machine

## Purpose
One working machine over most of the frame, and beside it the name of the part that is lit, with one line; the text keeps its place from scene to scene, so only the light and the view move.

## Use when / Do not use when
**Use when**
- `entrances/iso-machine` explains a process part by part
- another drawing with moving parts needs a large stage and one name at a time

**Do not use when**
- several parts must be named at once: use `layouts/label-column`
- the picture is a photograph: use `layouts/evidence-card` or a stage

## Params
| name | type | default | meaning |
|---|---|---|---|
| `machine` | slot (no text) | none | the drawing: an `entrances/iso-machine` beat |
| `step` | slot (text) | none | a short tag over the name, in the accent (optional) |
| `headline` | slot (text) | none | the name of the part, one to four words; carries `mm-fit` |
| `line` | slot (text) | none | one line under it |
| `data-format` | html attribute | set by the kit | the text stands above the machine in 9x16 and 1x1, on its left in 16x9 |

## Style variables consumed
- `--mm-color-accent`
- `--mm-color-accentInk`
- `--mm-color-canvas`
- `--mm-color-ink`
- `--mm-font-display`
- `--mm-font-text`
- `--mm-radius-2`
- `--mm-safe`
- `--mm-size-body`
- `--mm-size-display`
- `--mm-space-1`
- `--mm-space-3`
- `--mm-tracking-display`
- `--mm-weight-display`
- `--mm-weight-text`

## Legibility and rest notes
- The drawing is clipped to its stage, so a close view never runs under the text.

## Provenance
original

## Known limits
- The line is for a short sentence: two lines in a tall frame, three in a wide one.
