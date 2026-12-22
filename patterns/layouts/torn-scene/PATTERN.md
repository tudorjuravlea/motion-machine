# layouts/torn-scene

## Purpose
One scene of torn paper on a table: a coloured sheet fills the frame, a strip of pale paper across the top carries the few words of the line, and one large cut-out subject stands under it.

## Use when / Do not use when
**Use when**
- an explainer told one line a scene, each line one picture, in the look of torn paper
- with `transitions/tear-sheets`, so the next scene arrives as the sheets of this one are ripped and thrown off the table
- the film holds its steps (`motion.frameHold`), like photographed paper

**Do not use when**
- a scene with several items or a chart: it has one subject and one strip
- a long line: the strip carries a few words, five at most

## Params
| name | type | default | meaning |
|---|---|---|---|
| `ground` | slot (none) | none | the coloured sheet, filled by a beat that is instant at the start; its param `tone` is accent, canvas, ink, muted or surface (accent when it is not given) |
| `headline` | slot (text) | none | the few words on the strip across the top; carries `mm-fit` |
| `subject` | slot (asset) | none | the cut-out under the strip: a picture with a transparent surround, its edge drawn with a pale band of bare fibre; a beat's `asset` is the picture and its `text` is not shown |
| `data-format` | html attribute | set by the kit | Reflows by `<html data-format>` for 9x16, 1x1 and 16x9. |

## Style variables consumed
- `--mm-color-accent`
- `--mm-color-canvas`
- `--mm-color-ink`
- `--mm-color-muted`
- `--mm-color-surface`
- `--mm-color-surfaceInk`
- `--mm-font-display`
- `--mm-font-text`
- `--mm-headline-scale`
- `--mm-safe`
- `--mm-size-body`
- `--mm-size-h2`
- `--mm-space-1`
- `--mm-space-2`
- `--mm-space-4`
- `--mm-space-5`
- `--mm-tracking-display`
- `--mm-tracking-text`
- `--mm-weight-display`
- `--mm-weight-text`

## Legibility and rest notes
- The strip is pale paper with the surface ink on it, whatever the ground; the words are level, only the paper under them lies a degree off.
- The ground, the strip and the subject are marked as sheets for `transitions/tear-sheets`; the table (a faint fibre in the ink role) never tears.
- Each sheet has a pale band of bare fibre along its torn edge and one hard shadow down and to the right.
- Keep clear of an app's bands with `[data-platform]`.

## Provenance
original

## Known limits
- The three sheets are the same shape every scene; the change from scene to scene is the tear, the colour and the picture.
- The pale band is drawn from two different torn lines, so its width varies a little, never to nothing.
- A subject with no transparent surround is drawn as a rectangle with a pale edge.
