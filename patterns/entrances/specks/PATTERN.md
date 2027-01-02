# entrances/specks

## Purpose
Hides a phrase in a shimmering cloud of specks that clears outward from a chosen word.

## Use when / Do not use when
**Use when**
- a reveal where one word should be found first
- a short answer or name after a moment of suspense

**Do not use when**
- for long paragraphs
- when the words must be readable from the first moment

## Params
| name | type | default | meaning |
|---|---|---|---|
| `from` | string | empty | the word where the cloud starts to clear; empty takes the first |
| `seconds` | number | 2.8 | length of the shimmer and the clearing in seconds (1 to 8) |
| `density` | number | 1 | how many specks, 0.3 to 2 |
| `size` | number | 1 | how big each speck is, 0.5 to 2 |
| `glints` | number | 0.3 | share of specks in the accent colour (0 to 1) |

## Style variables consumed
- `--mm-color-ink` and `--mm-color-accent` for the specks
- the slot's own type

## Legibility and rest notes
At p = 1 the slot is its plain text with no canvas and no mask. The words are hidden until the clearing passes them.

## Provenance
original: a cloud of winking specks that clears from a named word; our own drawing

## Known limits
- the word is matched without its punctuation or capitals; an unknown word falls back to the first
- the cloud reaches a little past the line and may touch elements set close to it

## Library
- elements: heading, word
- behaviour: reveal, shimmer, particle-explosion, masking
- style: digital, premium, futuristic
- purpose: introduce, emphasise
- needs: text
- sound: riser
- settings: content=from; timing=seconds; look=density,size,glints
