# data/race

## Purpose
A ranking that runs through the years: bars grow with their figures and change places as one passes another, with the year large at the foot.

## Use when / Do not use when
**Use when**
- who led, and when that changed, is the story
- the same measure is known for every name in every year

**Do not use when**
- one moment in time (a plain bar chart reads faster)
- more than ten names, or figures below zero
- the figures are guessed: never invent one

## Params
| name | type | default | meaning |
|---|---|---|---|
| `years` | string | none | the years (or months, or rounds), a comma list in order |
| `rows` | string | none | who runs: `Name: 1, 2, 3 \| Name: 2, 2, 4`, one figure for each year, up to ten names |
| `pick` | string | none | the name followed in the accent; empty follows whoever ends first |
| `unit` | string | none | what the figures are in: `$`, `€` or `£` stands before the figure, anything else after it |
| `show` | number | `6` | how many places are in view, 2 to 10 |

Brand knobs: show (under `style.patterns["data/race"]`).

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
- Bars start at zero and share one scale at every moment.
- A row crosses another over a short stretch, so names are never on top of each other for long. At p = 1 it stands on the last year.
- It takes 6 seconds unless the beat gives `dur` in seconds.

## Provenance
original

## Known limits
- Between two years a figure moves in a straight line: that is a drawing choice, not data.

## Library
- elements: chart
- behaviour: slide, scale, counting
- style: digital, editorial, playful
- purpose: explain, rhythm
- needs: series
- sound: slide, tick
- settings: content=years,rows,pick,unit; look=show
