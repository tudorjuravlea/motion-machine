# data/journey

## Purpose
How it feels, step by step: the steps of a journey in a row and one smooth line of mood over them, with a few words where it matters.

## Use when / Do not use when
**Use when**
- a service, a purchase or a day has a low point worth seeing
- the moods come from people who went through it

**Do not use when**
- nobody was asked
- more than seven steps

## Params
| name | type | default | meaning |
|---|---|---|---|
| `stages` | string | none | the steps: `Find it: 3 \| Pay: -4 no receipt \| Get it: 4`, a mood from -5 (awful) to 5 (great) and, if it matters, what happened; two to seven |
| `pick` | number | `0` | the step in the accent, counted from 1; 0 takes the lowest one |
| `moods` | string | `Good | Bad` | the names of the top and the foot of the picture |

Every colour is a palette role; there is no other brand knob.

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
- The line passes through every point and never beyond its neighbours, so it shows no mood nobody gave.
- The step in the accent is the lowest unless `pick` names another.

## Provenance
original code; the idea follows benelser/docent (MIT), restated as a pure function of time in the brand's own roles. No code or art taken.

## Known limits
- A mood runs from -5 to 5.

## Library
- elements: chart, line
- behaviour: stroke-drawing, stagger, fade
- style: corporate, editorial, minimal
- purpose: explain, emphasise
- needs: series
- sound: step, tick
- settings: content=stages,pick,moods
