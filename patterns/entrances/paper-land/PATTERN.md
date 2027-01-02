# entrances/paper-land

## Purpose
A cut piece of paper is carried in from an edge of the frame and set down, its hard shadow closing in under it as it lands.

## Use when / Do not use when
**Use when**
- the sheets, set pieces and labels of a paper film (`layouts/paper-collage`, `layouts/paper-stage`)
- with a motion style that holds frames (`frameHold` 3), so the piece moves as if placed by hand

**Do not use when**
- a slot that is not a piece of something: bare type flying in with a shadow looks like a mistake
- many pieces at once: land one, then the next

## Params
| name | type | default | meaning |
|---|---|---|---|
| `from` | enum(top\|bottom\|left\|right) | `top` | the frame edge the piece comes in from |
| `turn` | number | 4 | how far it is turned in the air, degrees, 0 to 12; it lands level |

## Style variables consumed
- `--mm-color-ink`
- `--mm-space-1`
- duration role `slow`; a beat's `params.dur` sets another

## Legibility and rest notes
- It starts wholly outside the frame and lands level and still, with no overshoot.
- At rest a thin hard shadow stays, down and to the right, the one light of the whole film.
- Which way it turns comes from the beat's seed, so any seek gives the same turn.

## Provenance
- audrey-560/hyperframes-tactile-collage, MIT: ideas only, in our own words and code; nothing copied.

## Known limits
- The shadow is a `drop-shadow` filter on the piece: a very large piece costs more per frame.
- A piece crosses whatever lies between its edge and its place: choose `from` so it does not cross a text being read.

## Library
- elements: card, image, shape, illustration
- behaviour: slide, rotate
- style: paper, skeuomorphic, playful
- purpose: introduce
- needs: none
- sound: slide, tap
- settings: movement=from,turn
