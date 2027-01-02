# text/shout

## Purpose
A word called out beside the speaker's head, in heavy type with two outlines: what a friend would say at that moment, never the transcript.

## Use when / Do not use when
**Use when**
- one reaction in ten seconds or so of talk
- a light, quick film

**Do not use when**
- the word is already in the caption
- a calm or formal brand

## Params
| name | type | default | meaning |
|---|---|---|---|
| `side` | enum(left\|right\|top) | `left` | where it stands in `layouts/talking-info`: left or right of the head, or over it |
| `burst` | boolean | `true` | short strokes round the word as it lands |
| `tilt` | number | `-6` | how it leans, in degrees, -15 to 15 |

Brand knobs: tilt, burst (under `style.patterns["text/shout"]`).

## Style variables consumed
- `--mm-color-accent`
- `--mm-color-canvas`
- `--mm-color-ink`

## Legibility and rest notes
- The word is laid out whole from the first frame, so nothing shifts as its letters pop up.
- The double outline keeps it readable over any footage.

## Provenance
original code; the idea follows Oviainc/cinecode-ovia-inc (MIT), restated as a pure function of time in the brand's own roles. No code or art taken.

## Known limits
- One or two short words.

## Library
- elements: word
- behaviour: scale, stagger, bounce, text-splitting
- style: playful, hand-drawn
- purpose: emphasise, celebrate
- needs: text
- sound: pop-in
- settings: movement=side,tilt; look=burst
