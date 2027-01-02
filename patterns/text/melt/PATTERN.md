# text/melt

## Purpose
Runs a list of words in one place, each melting into the next like drops of one liquid.

## Use when / Do not use when
**Use when**
- a few single words or short phrases where one idea turns into the next
- a soft, fluid moment in an otherwise crisp film

**Do not use when**
- for sentences that must be read as a whole
- with very light or very small type: thin strokes vanish while soft

## Params
| name | type | default | meaning |
|---|---|---|---|
| `sep` | string | `\|` | what separates the words in the beat text |
| `seconds` | number | 5 | length of the whole run in seconds (1 to 20) |
| `change` | number | 0.7 | share of each turn spent melting (0.3 to 0.9) |
| `soft` | number | 1 | how soft the liquid gets at its softest (0.3 to 2) |
| `drips` | number | 2 | thin drops that sag from the melting letters (0 to 2) |

## Style variables consumed
- the slot's own type and text colour (the drops take the letters' colour)

## Legibility and rest notes
The change runs letter by letter from left to right, so most of the line stays readable; the first word fades in crisp. Between changes and at p = 1 the slot shows the word as plain text with no filter. The slot keeps the room of its tallest phrase.

## Provenance
original: words that flow into each other through blur and an alpha cut; our own drops and drawing

## Known limits
- a letter is unreadable while it is soft, and thin strokes round off
- the filter is costly on very large type
- put spaces around the separator in a fitted headline slot

## Library
- elements: heading, word
- behaviour: liquid, morph, blur
- style: liquid, organic, playful
- purpose: transform, rhythm
- needs: text
- sound: swipe
- settings: content=sep; timing=seconds,change; look=soft,drips
