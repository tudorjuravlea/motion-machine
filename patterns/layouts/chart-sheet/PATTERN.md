# layouts/chart-sheet

## Purpose
One large chart under a short headline, with its source on a line of its own beneath it, for a chart that is drawn as it is explained.

## Use when / Do not use when
**Use when**
- a chart is the scene: a few figures drawn one by one while a voice names them (`data/pencil-chart`)
- the source must stay in view the whole time the chart is on screen

**Do not use when**
- a chart among other content (the plot takes the frame's width)
- a figure that is the whole message (use `layouts/stat-hero`)

## Params
| name | type | default | meaning |
|---|---|---|---|
| `headline` | slot (text) | none | what the chart shows, a few words; carries `mm-fit`; removed when it has no beat |
| `closing-1` .. `closing-3` | slot (text) | none | closing lines, one over the other, each taking the headline's place over it in turn, once the chart is drawn; give each an instant beat at the moment it is said |
| `chart` | slot (data) | none | the chart itself, filled by `data/pencil-chart` |
| `mark-1` .. `mark-8` | slot (text) | none | one figure beside its mark, placed over the plot by the chart's own geometry |
| `source` | slot (text) | none | the source, one muted line under the chart; remove it and the chart has none, so give it a beat from the first frame |
| `caption` | slot (text) | none | one line of subtitles; removed when it has no beat |
| `data-format` | html attribute | set by the kit | Reflows by `<html data-format>` for 9x16, 1x1, 4x5 and 16x9. |

## Style variables consumed
- `--mm-font-display`
- `--mm-font-text`
- `--mm-frame-h`
- `--mm-headline-scale`
- `--mm-safe`
- `--mm-size-body`
- `--mm-size-caption`
- `--mm-size-h1`
- `--mm-size-h2`
- `--mm-space-2`
- `--mm-space-3`
- `--mm-space-4`
- `--mm-color-ink`
- `--mm-color-muted`
- `--mm-tracking-display`
- `--mm-tracking-text`
- `--mm-weight-display`
- `--mm-weight-text`

## Legibility and rest notes
- The plot keeps its shape from the first frame, so nothing moves when the figures arrive.
- The source is muted caption-size text; it is a line, never over the chart.
- Keep clear of an app's bands with `[data-platform]`.

## Provenance
original

## Known limits
- The figures are placed by their share of the plot, so the plot must keep the proportions `data/pencil-chart` draws in (the layout sets them for each shape).
- One chart a scene; a second chart is a second scene.
