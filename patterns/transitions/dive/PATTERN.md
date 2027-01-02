# transitions/dive

## Purpose
The camera goes into one place of the outgoing scene, where the next scene already stands, small; or it starts close on a place of the incoming scene and pulls back.

## Use when / Do not use when
**Use when**
- the next scene explains a thing seen in this one
- from the speaker's head into what they think of, and back

**Do not use when**
- the two scenes are not related
- twice in a row

## Params
| name | type | default | meaning |
|---|---|---|---|
| `way` | enum(in\|out) | `in` | in: go into a place of the outgoing scene; out: pull back from a place of the incoming one |
| `at` | string | none | the place: a slot of that scene, or `head` for the speaker's head; empty is the middle of the frame |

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
- The zoom grows by equal ratios, so its speed looks even.
- At p = 1 nothing is left of it, and any frame of it can be drawn alone.

## Provenance
original code; the idea follows OneMoh/html-explainer (MIT) and office212/reely (MIT), restated as a pure function of time in the brand's own roles. No code or art taken.

## Known limits
- A place without a box in that scene is reported and the middle is used.

## Library
- elements: background
- behaviour: camera-movement, scale
- style: editorial, playful
- purpose: transition, explain, guide
- needs: none
- sound: whoosh, swipe
- settings: movement=way,at
