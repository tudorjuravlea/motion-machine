# text/ticker-roll

## Purpose
A strip of short items, one on show at a time: each rolls up into place from below the strip's edge as the one before rolls out above it, and between rolls the text does not move.

## Use when / Do not use when
**Use when**
- a news ticker or a status strip with a few lines that change one at a time (`layouts/news-desk`)
- a line that must be read in full: the text is still between rolls

**Do not use when**
- an endless crawl: nothing here scrolls sideways or loops
- one line that changes once (use `text/kinetic-words`)
- items that are long: each is one line and is cut with an ellipsis

## Params
The slot's text is the items, written `one|two|three`.

| name | type | default | meaning |
|---|---|---|---|
| `span` | number | 5 | seconds from the first item rolling in to the last standing, 1.2 to 30: the items share it evenly |
| `dwell` | number | 2.4 | most seconds an item stands before the next rolls in, 0.8 to 6: with few items they do not stretch to fill `span` |
| `sep` | string | `\|` | what separates the items in the beat's text |

Brand knobs: dwell.

## Style variables consumed
- easing role `enter` carries each roll (a roll is 0.4 s)
- the strip takes the type of its slot: nothing else is read

## Legibility and rest notes
- Each item is one line in the strip's own type and size, so the layout's body floor holds; an item that is too long ends in an ellipsis.
- A roll moves the item by the strip's own height inside a clip, so nothing is ever drawn outside the strip.
- At p = 1 the last item stands in place and the others are hidden; before each roll an item is exactly in place.
- The last item has landed by `span` when there are items enough for `dwell` not to be shortened below 0.8 s.

## Provenance
original

## Known limits
- Fewer than two items show one item that rolls in once.
- Items are paced evenly, not on spoken words: keep the ticker for lines that need not be said.
- The strip is a single line high: the layout gives it a height of its own.

## Library
- elements: paragraph, word
- behaviour: slide, masking
- style: corporate, editorial, digital
- purpose: state, introduce
- needs: text
- sound: slide, tick
- settings: content=sep; timing=span,dwell
