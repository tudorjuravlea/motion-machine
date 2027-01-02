# ui/deck-shuffle

## Purpose
Shows a few ideas one by one as a stack of cards whose front card goes round to the back.

## Use when / Do not use when
**Use when**
- two to five short ideas of equal weight: steps, principles, offers
- the order is a round, and ending where it began is right

**Do not use when**
- the cards must be compared side by side
- each card needs more than a few words

## Params
| name | type | default | meaning |
|---|---|---|---|
| `cards` | string | (empty) | the words on each card, separated by \|, two to five cards; empty uses the slot text |
| `notes` | string | (empty) | a second, smaller line for each card, separated by \| |
| `side` | enum(right\|left) | `right` | the side the front card goes round |
| `fan` | number | 1 | how much the cards behind are turned and stepped aside (0 to 2) |
| `size` | number | 1 | the deck's share of the room it stands in (0.5 to 1) |
| `front` | enum(surface\|accent) | `surface` | the colour of the cards: the surface role or the accent |

## Style variables consumed
- `--mm-color-surface`, `--mm-color-surfaceInk`, `--mm-color-line`, `--mm-color-accent`, `--mm-color-accentInk`, `--mm-device-shade`
- `--mm-font-display`, `--mm-font-text`, `--mm-font-mono`, their weights and tracking, `--mm-radius-3`
- the module's `dur` (7 s, one turn per card); a beat's `params.dur` sets another

## Legibility and rest notes
Each card holds still in front for the first third of its turn. The card that leaves passes clear of the stack before it goes behind, so words never cross. At p = 1 the first card is nearly home in front again.

## Provenance
original: a deck that leans aside to let its front card go round to the back; our own drawing

## Known limits
- A long word is set smaller; past a dozen letters it may still be cut by the card's edge.
- Needs a slot of some size; in a narrow one the cards are small.

## Library
- elements: card, heading, word
- behaviour: slide, rotate, 3d-rotation, stagger
- style: minimal, playful, corporate
- purpose: introduce, explain, rhythm
- needs: text
- sound: slide
- settings: content=cards,notes; movement=side,fan; look=size,front
