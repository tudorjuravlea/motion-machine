# data/guess

## Purpose
A question the viewer answers first: up to four choices come in, a ring empties while they think, then the right one fills with the accent.

## Use when / Do not use when
**Use when**
- the answer is not what most people expect
- the speaker can hold a pause for the viewer to think

**Do not use when**
- the answer is obvious
- the question has no right answer (use `data/drop-bins` with what people said)

## Params
| name | type | default | meaning |
|---|---|---|---|
| `choices` | string | none | two to four answers: `One \| Three \| Nine` |
| `answer` | number | `1` | which one is right, counted from 1 |
| `why` | string | none | a few words under the right answer when it shows |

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
- The ring counts whole seconds of the film's own clock.
- The right answer is marked by its letter in the ring as well as by its colour.

## Provenance
original code; the idea follows ifahimkhan/explainer-reel-engine (MIT) and DebankurS/explainer-studio (MIT), restated as a pure function of time in the brand's own roles. No code or art taken.

## Known limits
- The question itself is the layout's headline.

## Library
- elements: card
- behaviour: stagger, fade, stroke-drawing
- style: playful, corporate
- purpose: explain, guide, state
- needs: text, series
- sound: tick, success
- settings: content=choices,answer,why
