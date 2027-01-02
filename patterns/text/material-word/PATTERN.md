# text/material-word

## Purpose
One or two large words that look made of something: brushed metal with one passing light, a print with a hard second colour, or a lit sign.

## Use when / Do not use when
**Use when**
- a scene stands on one word and the style has a material
- `layouts/talking-set` needs its word behind the head

**Do not use when**
- body text or more than three words
- the brand asks for flat type only

## Params
| name | type | default | meaning |
|---|---|---|---|
| `finish` | enum(metal\|print\|lit) | `metal` | metal: a brushed gradient and one light that crosses it; print: a hard shadow in a second colour; lit: a glow round the letters |
| `tint` | enum(ink\|accent) | `ink` | the role the letters are made in |

Brand knobs: finish, tint (under `style.patterns["text/material-word"]`).

## Style variables consumed
- `--mm-color-accent`
- `--mm-color-canvas`
- `--mm-color-ink`

## Legibility and rest notes
- The material is a gradient, a shadow or a glow of the brand's own roles; the word stays text.
- It comes out of a short blur; at p = 1 the light has passed and nothing moves.

## Provenance
original

## Known limits
- A thin face shows little of the metal: use the display weight.

## Library
- elements: word, heading
- behaviour: shimmer, glow, fade, scale
- style: premium, skeuomorphic, neon
- purpose: introduce, emphasise, atmosphere
- needs: text
- sound: ready
- settings: look=finish,tint
