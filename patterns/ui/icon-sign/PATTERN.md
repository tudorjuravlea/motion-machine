# ui/icon-sign

## Purpose
Shows what can be done to a thing: its icon stays still while the sign on its corner turns from plus to minus to cross or tick.

## Use when / Do not use when
Use when:
- the story lists actions on one thing: add, remove, clear, done
- the eye should stay on one object while only its state changes

Do not use when:
- the whole icon changes (use ui/icon-states or ui/moment's icons)
- the things are counted (use a data pattern)

## Params
| name | type | default | meaning |
|---|---|---|---|
| icon | enum(bag\|folder\|file\|user\|cart\|bell) | bag | the drawn icon that stays still; the beat's asset, your own icon or logo, takes its place |
| signs | string | plus\|minus\|cross | the signs in order, separated by \|: plus, minus, cross, tick |
| words | string | (empty) | one word for each sign, separated by \|; empty shows none |
| hold | number | 1.3 | seconds each sign stays before the next (0.6 to 5) |
| badge | enum(accent\|ink) | accent | the palette role of the sign's disc |
| weight | number | 1 | how thick the lines are (0.5 to 1.6) |
| size | number | 1 | its share of the room it stands in (0.3 to 1) |

## Style variables consumed
- `--mm-color-ink`, `--mm-color-accent`, `--mm-color-accentInk`, `--mm-color-canvas`
- `--mm-font-display`, `--mm-weight-display`, `--mm-tracking-display`

## Legibility and rest notes
The beat ends on the last sign and its word. Signs share the beat evenly when `hold` would not fit them all.

## Provenance
original: a still icon whose corner sign turns into the next one, in a notch of its own; our own drawing.

## Known limits
- The sign takes the lower right corner; an asset with its point there loses it. An asset keeps its own colours.
- Two strokes only, so no other signs (no question mark, no number).

## Library
- elements: icon, logo, word
- behaviour: morph, rotate, spring
- style: minimal, digital, geometric
- purpose: explain, state
- needs: none
- sound: tick, click
- settings: content=icon,signs,words; timing=hold; look=badge,weight,size
