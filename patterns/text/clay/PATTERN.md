# text/clay

## Purpose
Words modelled in clay in the brand's own face and colour: pressed flat, pulled up to their height in a few poses, with finger marks that change as if handled between pictures.

## Use when / Do not use when
**Use when**
- one to four large words stand on a clay set (`layouts/clay-set`)

**Do not use when**
- the text is small, thin or long: the dents cost reading
- the rest of the film is not made of clay

## Params
| name | type | default | meaning |
|---|---|---|---|
| `dents` | number | `0.7` | how deep the finger marks are, 0 to 2 |

Brand knobs: dents (under `style.patterns["text/clay"]`).

## Style variables consumed
- none (the slot's own face and colour)

## Legibility and rest notes
- The letters stay text. The dents are a share of the letter's size, so they never grow past a stroke.
- In a deck the surface is still.

## Provenance
original

## Known limits
- Best in a heavy face: a thin stroke has no room for a rounded edge.

## Library
- elements: heading, word
- behaviour: scale, distortion, elastic
- style: playful, organic, experimental
- purpose: introduce, atmosphere
- needs: text
- sound: pop-in
- settings: look=dents
