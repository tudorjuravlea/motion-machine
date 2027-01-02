# ui/foil-balloons

## Purpose
Spells a short word in shiny foil balloons that float up on strings and bob, for a party moment.

## Use when / Do not use when
Use when:
- a birthday, an anniversary, a welcome or a thank-you is the news
- one short word can carry the scene

Do not use when:
- the line is a sentence (use a text pattern)
- the tone is sober

## Params
| name | type | default | meaning |
|---|---|---|---|
| word | string | (empty) | a short word or two; empty uses the slot text |
| colors | string | accent | the palette roles of the foil, letter by letter, separated by \| |
| puff | number | 1 | how inflated the letters are (0.4 to 1.6) |
| strings | number | 1 | how long the strings hang (0 to 1.6) |
| bob | number | 1 | how much they float once there (0 to 2) |
| rise | number | 1.2 | seconds a balloon takes to come up (0.6 to 3) |
| size | number | 1 | its share of the room it stands in (0.3 to 1) |

## Style variables consumed
- `--mm-color-accent` (or the roles in `colors`), `--mm-color-canvas`, `--mm-color-ink`, `--mm-color-muted`
- `--mm-font-display`, `--mm-weight-display`

## Legibility and rest notes
The letters are the brand's display face, thickened a little, with room between them; they stay within a few degrees of upright. The svg carries the word as its label. Balloons keep bobbing to the end of the beat.

## Provenance
original: letters lit as swollen foil, each on its own string and spring, with one glint across them; our own drawing.

## Known limits
- Best with eight letters or fewer; longer words get small.
- A thin display face makes thin balloons: raise `puff`.
- The shine is an SVG lighting filter; many letters render slower.

## Library
- elements: word, heading
- behaviour: floating, spring, shimmer
- style: playful, skeuomorphic, premium
- purpose: celebrate, introduce
- needs: text
- sound: pop-in
- settings: content=word; timing=rise; physics=bob; look=colors,puff,strings,size
