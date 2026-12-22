# layouts/engraving

## Purpose
One plate for a line that matters, an old-style line engraving on paper, with the line in the display face under it and a strip that carries the film's one dashed thread.

## Use when / Do not use when
**Use when**
- a film of four to six lines that matter, each with one drawn picture
- a calm, printed look, where the picture is made by line, not photographed

**Do not use when**
- a scene that needs a photo, a screen or a chart (use a layout made for it)
- more than one picture in a scene: the plate holds one

## Params
| name | type | default | meaning |
|---|---|---|---|
| `plate` | slot (empty) | none | the square of paper the engraving is drawn in; give it `entrances/engrave` with a `subject` |
| `thread` | slot (empty) | none | the strip the dashed thread crosses; give it `entrances/thread` |
| `headline` | slot (text) | none | the line that matters, in the display face; carries `mm-fit` |
| `label` | slot (text) | none | a small line above the plate, in capitals; removed when it has no beat |
| `data-format` | html attribute | set by the kit | Reflows by `<html data-format>` for 9x16, 1x1 and 16x9; a wide frame puts the plate on the left and the thread along the foot. |

## Style variables consumed
- `--mm-color-ink`
- `--mm-color-line`
- `--mm-color-muted`
- `--mm-color-surface`
- `--mm-density`
- `--mm-font-display`
- `--mm-font-text`
- `--mm-headline-scale`
- `--mm-safe`
- `--mm-size-body`
- `--mm-size-display`
- `--mm-space-0`
- `--mm-space-1`
- `--mm-space-3`
- `--mm-space-4`
- `--mm-space-6`
- `--mm-tracking-display`
- `--mm-tracking-text`
- `--mm-weight-text`
- `--mm-zone-bottom`
- `--mm-zone-side`
- `--mm-zone-top`

## Legibility and rest notes
- The plate is a fixed square from the first frame, so nothing moves when the drawing is made.
- The headline stands on plain paper, never across the drawing.
- With a platform named, the layout starts below the app's top band and ends above its bottom band.

## Provenance
original (our own design; no source)

## Known limits
- a long headline in the wide shape is fitted smaller, so a short line reads best
- the plate is square; a picture that wants a wide frame is drawn with space above and below it
