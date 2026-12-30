# layouts/drawing

## Purpose
One large drawn picture that explains, with a short headline and a line over it, and its source and the spoken words under it; on a wide frame the words stand beside it.

## Use when / Do not use when
**Use when**
- a drawing is the scene: a map, a ranking, an exploded view, a plan, a receipt
- the picture must keep its place while words come and go

**Do not use when**
- a photograph or a device (use `layouts/picture` or `layouts/stage`)
- a chart drawn by a pencil with figures as beats of their own (use `layouts/chart-sheet`)

## Params
| name | type | default | meaning |
|---|---|---|---|
| `picture` | slot (drawing) | none | the drawing: any pattern that fills its slot; with the beat param `full` true it reaches the frame's edges and the words stand on it, each on a coat of the ground |
| `headline` | slot (text) | none | a few words; carries `mm-fit` |
| `line` | slot (text) | none | one sentence under the headline |
| `source` | slot (text) | none | where the figures come from, one muted line |
| `caption` | slot (text) | none | one line of subtitles |
| `data-format` | html attribute | set by the kit | Reflows by `<html data-format>` for 9x16, 1x1, 4x5 and 16x9. |



## Style variables consumed
- `--mm-color-canvas`
- `--mm-color-ink`
- `--mm-color-muted`
- `--mm-font-display`
- `--mm-font-text`
- `--mm-safe`
- `--mm-size-body`
- `--mm-size-h1`
- `--mm-space-1`
- `--mm-space-2`
- `--mm-space-3`
- `--mm-space-5`
- `--mm-tracking-display`
- `--mm-tracking-text`
- `--mm-weight-display`
- `--mm-weight-text`

## Legibility and rest notes
- The picture takes the room the words leave, worked out once, so nothing moves when a word arrives.
- A slot without a beat takes no room.

## Provenance
original

## Known limits
- One picture a scene.
