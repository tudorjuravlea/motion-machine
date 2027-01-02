# data/objection

## Purpose
A claim, what people say against it, and the answer: three cards that come one after another, the answer in the accent.

## Use when / Do not use when
**Use when**
- the audience has a fair doubt and the film meets it
- beside a speaker who argues both sides

**Do not use when**
- the doubt is made up to be knocked down
- more than three turns (use `data/step-stack`)

## Params
| name | type | default | meaning |
|---|---|---|---|
| `claim` | string | none | what is claimed, in a few words |
| `but` | string | none | what is said against it, fairly |
| `answer` | string | none | the answer |
| `names` | string | `The claim | But | So` | the small names over the three cards |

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
- All three stay readable to the end; the objection is never dimmed away.

## Provenance
original code; the idea follows benelser/docent (MIT), restated as a pure function of time in the brand's own roles. No code or art taken.

## Known limits
- One short sentence a card.

## Library
- elements: card
- behaviour: stagger, slide, fade
- style: corporate, editorial, minimal
- purpose: explain, introduce
- needs: text
- sound: slide, pop-in
- settings: content=claim,but,answer,names
