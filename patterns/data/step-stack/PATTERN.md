# data/step-stack

## Purpose
An argument that stays on screen: numbered rows that grow one at a time, the newest in the accent, and every number turned into a tick at the end.

## Use when / Do not use when
**Use when**
- a person is talking and the picture must stay beside them
- the same picture comes back in later scenes, changed
- three to seven steps, reasons or rules

**Do not use when**
- a single list shown at once (use `data/checklist`)

## Params
| name | type | default | meaning |
|---|---|---|---|
| `rows` | string | none | all the steps of the film, in order: `Ask \| Draft \| Show it`, up to seven; the same text in every scene |
| `have` | number | `0` | how many are there already when the beat starts |
| `upto` | number | `0` | how many are there when it ends; 0 is all of them |
| `done` | boolean | `false` | turn every number into a tick |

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
- Give every scene the same `rows`: the stack keeps its places from the first scene, so nothing jumps when a row is added.
- The state is written by position and by number, not by colour alone.

## Provenance
original code; the idea follows Safiullah-Rahu/claude-video-skills (MIT), restated as a pure function of time in the brand's own roles. No code or art taken.

## Known limits
- A row holds two short lines at most.

## Library
- elements: card, paragraph
- behaviour: stagger, slide, transform
- style: corporate, minimal, editorial
- purpose: explain, state, guide
- needs: series
- sound: pop-in, check
- settings: content=rows,have,upto,done
