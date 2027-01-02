# text/poster-lines

## Purpose
The one line that is the idea, set like a poster: short lines of one width stacked tight, each word appearing as it is said and staying.

## Use when / Do not use when
**Use when**
- the sentence people should remember
- the words are spoken: it follows the voice or the recording by itself

**Do not use when**
- ordinary captions
- more than about twelve words

## Params
| name | type | default | meaning |
|---|---|---|---|
| `lines` | number | `0` | how many lines, when the text does not say with `\|`; 0 works it out from the length |
| `leadMs` | number | `50` | milliseconds before its spoken moment that a word appears, 0 to 300 |
| `most` | number | `0.38` | the tallest type a line may have, as a share of the slot's width, 0.1 to 0.6: a short word does not grow past it |

Brand knobs: most, leadMs (under `style.patterns["text/poster-lines"]`).

## Style variables consumed
- `--mm-color-accent`
- `--mm-font-display`
- `--mm-tracking-display`
- `--mm-weight-display`

## Legibility and rest notes
- Every line is laid out before its first word shows, so nothing moves while it fills.
- With no voice the words are spread over the beat.

## Provenance
original code; the idea follows office212/reely (MIT), restated as a pure function of time in the brand's own roles. No code or art taken.

## Known limits
- Break the lines yourself with `|` when the even break reads badly.

## Library
- elements: heading, paragraph
- behaviour: stagger, scale, text-splitting
- style: editorial, geometric, retro
- purpose: emphasise, rhythm
- needs: text
- sound: tick, sub-drop
- settings: timing=leadMs; look=lines,most
