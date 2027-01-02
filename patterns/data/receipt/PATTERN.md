# data/receipt

## Purpose
What a price is made of, printed line by line on a till receipt, with a total that is always the sum of its lines.

## Use when / Do not use when
**Use when**
- a cost, a saving or a budget has parts worth naming
- a sum should be believed: the viewer sees it add up

**Do not use when**
- more than nine lines
- a comparison of several prices (use a chart)

## Params
| name | type | default | meaning |
|---|---|---|---|
| `lines` | string | none | what it is made of: `Paper: 1.20 \| Print: 0.80`, up to nine lines; a discount is below zero |
| `title` | string | none | what the receipt is for, at its head |
| `total` | string | `Total` | the word beside the sum; the sum itself is always worked out from the lines |
| `unit` | string | none | the currency: `$`, `€` or `£` stands before a figure, anything else after it |
| `pick` | number | `0` | the line marked in the accent, counted from 1; 0 marks the total |

Brand knobs: unit (under `style.patterns["data/receipt"]`).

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
- The strip comes out a line at a time and the total grows with it.
- Figures are set in the mono face so they stand in columns.

## Provenance
original

## Known limits
- One receipt a scene. No tax is worked out: write it as a line.

## Library
- elements: card, illustration
- behaviour: reveal, slide, counting, stagger
- style: paper, skeuomorphic, retro
- purpose: explain, highlight-number
- needs: series
- sound: tick, ding
- settings: content=lines,title,total,unit,pick
