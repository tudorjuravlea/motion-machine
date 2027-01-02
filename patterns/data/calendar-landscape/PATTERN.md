# data/calendar-landscape

## Purpose
A flat calendar of days tips over and rises into a small landscape of columns, with the highest day named.

## Use when / Do not use when
**Use when**
- a month or a few weeks of daily figures where the shape and the busiest day matter
- a habit, an activity, a load over time

**Do not use when**
- the viewer must read each day's figure: only the highest is written
- fewer than about two weeks: a bar chart says it better

## Params
| name | type | default | meaning |
|---|---|---|---|
| `values` | string |  | one number for each day in order, separated by commas, up to 42 |
| `columns` | number | 7 | days in a row (4 to 10) |
| `start` | number | 0 | empty places before the first day, for the weekday it falls on (0 to 6) |
| `label` | string |  | a few words for the highest day, under its value |
| `suffix` | string |  | text after the highest value, such as a unit |
| `color` | enum(accent|glow|ink) | `accent` | the colour a high day turns |
| `height` | number | 1 | how tall the landscape stands (0.4 to 1.8) |
| `turn` | number | -32 | how far the grid is turned as it is seen, in degrees (-45 to 45) |

## Style variables consumed
- `--mm-color-accent` (or `--mm-color-glow`, `--mm-color-ink`), `--mm-color-surface`, `--mm-color-canvas`, `--mm-color-muted`, `--mm-color-ink`
- `--mm-font-display`, `--mm-weight-display`, `--mm-font-text`, `--mm-weight-text`
- `--mm-size-h2`, `--mm-size-body`, `--mm-space-1`, `--mm-space-3`, `--mm-radius-2`

## Legibility and rest notes
- At p = 1 the columns stand at their values and the highest day shows its number as written in `values`.
- The name stands on a plate of the canvas and is held inside the slot.
- With no values nothing is drawn; none is ever made up.

## Provenance
original: a month seen first as a flat calendar, then as terrain; our own drawing.

## Known limits
- Negative values are drawn as zero. Two days with the same highest value: the first is named.
- Near columns hide part of the ones behind them, so small differences are hard to judge.

## Library
- elements: chart
- behaviour: 3d-rotation, transform, stagger, spring
- style: geometric, minimal, corporate
- purpose: explain, highlight-number
- needs: series
- sound: tick
- settings: content=values,columns,start,label,suffix; movement=height,turn; look=color
