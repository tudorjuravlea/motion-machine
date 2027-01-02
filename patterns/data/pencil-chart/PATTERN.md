# data/pencil-chart

## Purpose
A chart drawn by a pencil you can see: first the axis, then the line or the bars grow to each figure on the word that says it, each figure appears in ink beside its mark as it lands, and one mark is in the accent while the line settles to muted.

## Use when / Do not use when
**Use when**
- a voice explains a few figures one after another and the chart should be built as it is said
- one figure is the point of the chart and the others are context
- a film with no sound: the order of the strokes tells the order of the words

**Do not use when**
- more than eight figures, or two series (there is one line, one scale and one pick)
- a scale that must not start at zero: the scale always starts at zero, so a negative figure is read as zero
- exact reading of a value off the axis: only the zero, the top of the scale and the figures of the marks are written

## Params
The slot `chart` draws; each of `mark-1` .. `mark-8` is a figure whose beat starts on the word that says it (its `text` is the figure as written, its first word the word the voice says), and the line reaches that mark 0.1 s after the beat starts. Params are `data-p-*` attributes on the slot `chart`; the marks read the chart's.

| name | type | default | meaning |
|---|---|---|---|
| `type` | enum(line\|bars) | `line` | a line through the marks, or one bar for each |
| `values` | string | (empty) | the figures, a comma list, up to eight; they set the heights, the mark slots set the words |
| `labels` | string | (empty) | one short name for each figure under the axis, separated by `\|`, or by `,` when there is no `\|` |
| `pick` | number | 0 | the mark picked out in the accent, counted from 1; 0 is the last |
| `weight` | number | 1 | how thick the pencil line is, a multiple of its own size, 0.5 to 2 |
| `rough` | number | 1 | how much the hand shakes along a stroke, 0 (ruled) to 2 |
| `grid` | boolean | true | two faint rules across the plot, at half and at the top of the scale |

Brand knobs: weight, rough, grid (under `style.patterns["data/pencil-chart"]`). The pencil, its tip on the end of the stroke, and the scale from zero are not knobs.

## Style variables consumed
- `--mm-color-accent`
- `--mm-color-canvas`
- `--mm-color-ink`
- `--mm-color-line`
- `--mm-color-muted`
- `--mm-color-surface`
- `--mm-font-text`
- `--mm-size-caption`
- `--mm-tracking-text`
- `--mm-weight-text`
- duration role `standard` for the figure's pop

## Legibility and rest notes
- The pencil is our own drawing: a barrel in three facets, a wooden cone and a lead, lit from the upper left with a hard shadow down and to the right. Its tip is the origin of its drawing and is moved to the end of the stroke being drawn, so tip and line end are one point at every instant; between strokes it is lifted (the shadow moves further off) and carried to where the next stroke starts.
- A stroke ends exactly on the mark's landing, so a figure is on screen as the line reaches it; marks said closer than 0.55 s apart land late, one after the other.
- At the end of the scene, and at rest, everything is drawn: the line or bars, the figures, the axis, and the pencil lying on the end of the last stroke. Nothing moves.
- The axis, the grid and the settled strokes are muted; a fresh stroke is ink for half a second and falls back by opacity (two strokes laid one over the other, so every colour is a palette role). The picked mark is the accent in its stroke, its dot and its figure.
- The hand's shake is a function of the distance along the stroke and zero at both ends, so the line meets the mark exactly; any seek order draws the same picture.
- A demo or example chart says "Example data" on its source line (`layouts/chart-sheet`); the pattern invents no figure.

## Provenance
original

## Known limits
- The chart is drawn in a box of a fixed shape for each frame (9x16, 1x1, 4x5, 16x9) that `layouts/chart-sheet` gives its plot; in another layout give the slot the same proportions.
- A figure label is placed up and left of its mark (below and left where the line falls into it); a very long figure written as text can reach the axis.
- The pencil lies over the figures it passes for a moment while it travels to the next mark.
- A deck has no clock: the chart is drawn finished.

## Library
- elements: chart
- behaviour: stroke-drawing, reveal, stagger
- style: hand-drawn, paper, editorial, skeuomorphic
- purpose: explain, highlight-number
- needs: series
- sound: tick, tap
- settings: content=values,labels,pick; look=type,weight,rough,grid
