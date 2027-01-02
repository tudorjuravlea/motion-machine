# exits/shred

## Purpose
Removes a row or a card for good by pulling it through a slot that turns it into falling strips.

## Use when / Do not use when
**Use when**
- something is discarded: an old version, a cancelled item, a habit being dropped
- the removal is the point and may take a few seconds

**Do not use when**
- the words must stay readable while they leave
- something sits right under the element: the strips fall over it

## Params
| name | type | default | meaning |
|---|---|---|---|
| `strips` | number | 12 | how many strips it comes out as (6 to 20) |
| `curl` | number | 1 | how much the strips curl (0 to 2) |
| `drop` | number | 1 | how far the strips fall before they are gone (0.3 to 2) |
| `slot` | enum(line\|accent\|muted) | `accent` | the colour role of the slot's lip |
| `seed` | number | 1 | which way each strip curls and falls (0 to 99) |

## Style variables consumed
- `--mm-color-surface`, `--mm-color-line`, `--mm-color-accent`, `--mm-color-muted`, `--mm-device-shade`
- `--mm-radius-2`, `--mm-radius-4`, `--mm-space-0`, `--mm-space-2`, `--mm-space-3`
- the module's `dur` (2.8 s); a beat's `params.exit.dur` sets another

## Legibility and rest notes
At the start nothing is written: the element is itself. At the end it is hidden and no node of the exit is left to see.

## Provenance
original: a row pulled through a slot and dropped as curling strips; our own drawing

## Known limits
- It needs room below the element of about its own height.
- Each strip is a stack of copies of the element, so a very heavy element (many pictures) costs more to draw.
- A bare line gets a card of the surface role for the time of the exit.

## Library
- elements: heading, paragraph, card, image
- behaviour: transform, distortion, slide
- style: skeuomorphic, paper, playful
- purpose: state, transition, emphasise
- needs: none
- sound: slide, close
- settings: movement=strips,curl,drop; look=slot,seed
