# data/stake-ring

## Purpose
One figure at stake through a whole talk: a ring holds it, and each new fact moves it with a chip that says by how much and why.

## Use when / Do not use when
**Use when**
- a person is talking and the picture must stay beside them
- the same picture comes back in later scenes, changed
- one real figure goes up and down through the story

**Do not use when**
- the figure is a feeling dressed as a number, unless a note says so
- two figures are compared (use `data/drop-off`)

## Params
| name | type | default | meaning |
|---|---|---|---|
| `from` | number | `0` | the figure before |
| `to` | number | `0` | the figure after |
| `max` | number | `100` | the figure of a full ring |
| `unit` | string | none | written after the figure |
| `label` | string | none | what the figure is |
| `why` | string | none | the fact that moved it, beside the change |
| `good` | enum(up\|down) | `up` | which way is good: a good change wears the accent, a bad one the ink |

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
- The chip and the ring agree at every moment; at rest the ring stands on the new figure and what was lost or won stays marked.
- A good change wears the accent, a bad one the ink, so it reads without a red or a green.

## Provenance
original code; the idea follows Safiullah-Rahu/claude-video-skills (MIT), restated as a pure function of time in the brand's own roles. No code or art taken.

## Known limits
- Figures under zero are drawn as an empty ring.

## Library
- elements: chart, number
- behaviour: stroke-drawing, counting, fade
- style: corporate, digital, editorial
- purpose: state, highlight-number, explain
- needs: number
- sound: tick, pop-in
- settings: content=from,to,max,unit,label,why,good
