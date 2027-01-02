# text/shared-letters

## Purpose
Runs a short list of phrases in one place, carrying the letters two neighbours share to their new places.

## Use when / Do not use when
**Use when**
- two to four short words or lines that share letters, such as a before and after or a set of verbs
- one line should turn into the next instead of being replaced

**Do not use when**
- for sentences that must stay on screen together
- for phrases with almost no letters in common: it then reads as a plain swap

## Params
| name | type | default | meaning |
|---|---|---|---|
| `sep` | string | `\|` | what separates the phrases in the beat text |
| `seconds` | number | 5 | length of the whole run in seconds (1 to 20) |
| `change` | number | 0.62 | share of each turn spent changing (0.3 to 0.9) |
| `rise` | number | 0.45 | how far the other letters lift and rise, in letter heights (0 to 1) |
| `arc` | number | 0.65 | how high a travelling letter arcs, in letter heights (0 to 1) |
| `tint` | boolean | true | travelling letters take the accent colour in flight |

## Style variables consumed
- `--mm-color-accent` for letters in flight
- the slot's own type

## Legibility and rest notes
Between changes and at p = 1 the slot shows the phrase as plain text, so its own kerning and wrapping hold. The slot keeps the room of its tallest phrase, so nothing below moves.

## Provenance
original: shared letters travel between phrases; our own matching, arcs and drawing

## Known limits
- a fitted headline slot (`mm-fit`) measures the whole list: put spaces around the separator so it can wrap
- letters are matched only when equal, capitals included
- two letters in flight can still touch for a few frames
- colour glyphs (emoji) do not take the flight tint

## Library
- elements: heading, word
- behaviour: transform, slide, fade, stagger
- style: editorial, minimal, playful
- purpose: transform, rhythm
- needs: text
- sound: slide, tick
- settings: content=sep; timing=seconds,change; movement=rise,arc; look=tint
