# transitions/tear-sheets

## Purpose
The sheets lying on the table are ripped in two (or in four) and thrown off it; the table under them stays whole.

## Use when / Do not use when
**Use when**
- a collage, where separate pieces of paper lie on a ground that is not paper
- the next scene lies on the same table

**Do not use when**
- the whole scene is one sheet of paper (use `transitions/tear`, which opens the scene itself)
- a layout that marks no sheet: the cut is then a plain one
- every cut of a film with the same `rip`: the variety is the point

## Params
| name | type | default | meaning |
|---|---|---|---|
| `rip` | enum(down\|across\|corner\|quarters) | `down` | how each sheet is ripped: in two from top to bottom, in two from side to side, in two on a slant, or in four |
| `rough` | number | 1 | how ragged the torn edge is, 0.3 to 2 |
| `rim` | number | 1 | how wide the bare fibre along the edge is, 0 (none) to 2 |
| `seed` | number | 1 | another number rips another edge |

## Style variables consumed
- `--mm-color-ink`
- `--mm-space-1`
- duration role `slow`

## Legibility and rest notes
- A layout marks what is paper with `data-sheet` (`layouts/paper-collage`: the headline, the cards, the picture, the sticker). A caption band is not marked, so it stays.
- The incoming scene is drawn as itself from the first frame; the pieces are copies over it, marked `data-mm-overlay`, and none is left at p = 1.
- The edge is a hash of the point and `seed`: any seek draws the same rip.

## Provenance
- A public page on torn-paper explainers, no licence stated: ideas only, in our own words and code; nothing copied.

## Known limits
- The table does not change during the cut: two scenes with different grounds change at once, under the flying pieces.
- A sheet that holds a film, a canvas or a device screen is copied blank.

## Library
- elements: background
- behaviour: slide, rotate, reveal
- style: paper, hand-drawn
- purpose: transition
- needs: none
- sound: slide, whoosh
- settings: look=rip,rough,rim,seed
