# layouts/talking-info

## Purpose
A person talks and what they say builds up as a picture on a card beside them, or under their face in an upright film, so the speaker stays large. A thin rail at the top can keep its place across cuts.

## Use when / Do not use when
**Use when**
- a talk has a number at stake, steps, a question or a claim and an objection to show while the person goes on talking
- the information grows over several scenes and must stay where it was

**Do not use when**
- the picture needs the whole frame: cut to `layouts/drawing` and come back
- only words are shown (use `layouts/talking-full` or `layouts/talking-page`)

## Params
| name | type | default | meaning |
|---|---|---|---|
| `rail` | slot (drawing) | none | where the film is, at the top, along the foot in a wide film: `data/story-rail` |
| `aside` | slot (drawing) | none | the picture on the card: `data/stake-ring`, `data/step-stack`, `data/guess`, `data/objection`, `entrances/shape-morph` or any drawing that fills its slot |
| `headline` | slot (text) | none | a question or a claim, on a coat of the ground; carries `mm-fit` |
| `shout` | slot (text) | none | one word beside the head: `text/shout`, with `side` |
| `caption` | slot (text) | none | one line of what is said |
| `note` | slot (text) | none | a small honest line at the foot: `Example figures`, `Not to scale` |
| `data-format` | html attribute | set by the kit | Upright and square frames put the card under the face, wide ones beside it. |
| `data-frame` | html attribute | the scene's `frame` | `side` and `bottom` give the card the whole region the speaker leaves |

Every colour is a palette role; there is no other brand knob.

## Style variables consumed
- `--mm-color-canvas`
- `--mm-color-ink`
- `--mm-font-display`
- `--mm-font-text`
- `--mm-frame-h`
- `--mm-frame-w`
- `--mm-panel-h`
- `--mm-panel-w`
- `--mm-panel-x`
- `--mm-panel-y`
- `--mm-radius-2`
- `--mm-safe`
- `--mm-size-body`
- `--mm-size-h1`
- `--mm-size-h2`
- `--mm-space-1`
- `--mm-space-2`
- `--mm-space-3`
- `--mm-space-4`
- `--mm-tracking-display`
- `--mm-tracking-text`
- `--mm-weight-display`
- `--mm-weight-text`

## Legibility and rest notes
- The card is the ground of the drawing in it: it comes and goes with the drawing, so an empty scene shows only the speaker.
- In a wide film the headline stands over the card and the rail runs along the foot, clear of the head. The card stops where the head begins; when the speaker sits in the middle, use the scene's `frame` of `side`.
- The caption has no plate: its letters carry a rim of the ground, so they read over any footage.
- In an upright film keep the whole frame for the speaker and let the card come and go; `frame: side` is for wide films, since it would leave an upright speaker a strip.
- On a platform the rail starts under the app's own buttons and the caption stands above them.

## Provenance
original

## Known limits
- A face that fills most of an upright frame is met by the card at the chin.
