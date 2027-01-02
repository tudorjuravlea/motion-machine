# entrances/case-board

## Purpose
The wall of someone working something out: paper cards pinned a little crooked, tied by a thread from pin to pin, one of them the answer.

## Use when / Do not use when
**Use when**
- several clues lead to one answer
- who or what is connected to what is the story

**Do not use when**
- the links have a direction or a rank (use `data/org-chart` or `data/flow`)
- real people would be accused of something

## Params
| name | type | default | meaning |
|---|---|---|---|
| `cards` | string | none | what is pinned: `person The buyer: never seen \| house The shop: shut at noon`; an optional drawing (block, tower, peak, person, ball, tree, house), a name, a note, up to six |
| `threads` | string | none | which cards are tied together, in the order the thread is pulled: `1-2, 2-4`; empty ties each to the next |
| `pick` | number | `0` | the card that is the answer, in the accent, counted from 1; 0 for none |
| `crooked` | number | `1` | how crooked the cards hang, 0 (straight) to 2 |

Brand knobs: crooked (under `style.patterns["entrances/case-board"]`).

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
- Cards first, thread after, so each knot ties two things already read; the thread runs behind the cards and never crosses a word.
- The shadow of a card is whole; at p = 1 nothing swings.

## Provenance
original

## Known limits
- The drawings are plain silhouettes.
- A note holds about six words.

## Library
- elements: card, illustration, line
- behaviour: stroke-drawing, reveal, stagger
- style: paper, hand-drawn, skeuomorphic
- purpose: explain, guide
- needs: script
- sound: tap, slide
- settings: content=cards,threads,pick; movement=crooked
