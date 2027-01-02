# data/vessel

## Purpose
A share as a thing that fills: a glass, a jar or a tank is poured to its level while the figure counts, with a line for the level that would be enough.

## Use when / Do not use when
**Use when**
- how much of something is there, out of a whole people can picture
- a goal and how near it is

**Do not use when**
- shares of several things (use `data/share`)
- an exact comparison: a bar is read more precisely

## Params
| name | type | default | meaning |
|---|---|---|---|
| `value` | number | `50` | how much is in it |
| `from` | number | `0` | how much was in it before |
| `max` | number | `100` | how much it holds |
| `unit` | string | `%` | written after the figure |
| `form` | enum(glass\|jar\|tank) | `glass` | the vessel |
| `label` | string | none | what it holds |
| `mark` | string | none | a level worth reaching, with its name: `80: enough` |

Brand knobs: form (under `style.patterns["data/vessel"]`).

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
- The level is the share of the height of the vessel, and at rest the surface is flat.

## Provenance
original code; the idea follows office212/reely (MIT), restated as a pure function of time in the brand's own roles. No code or art taken.

## Known limits
- A glass is wider at the top, so read the level, not the area; the figure says it exactly.

## Library
- elements: illustration, chart, number
- behaviour: liquid, wave, counting
- style: liquid, playful, skeuomorphic
- purpose: state, highlight-number, explain
- needs: number
- sound: loading, pop-in
- settings: content=value,from,max,unit,label,mark; look=form
