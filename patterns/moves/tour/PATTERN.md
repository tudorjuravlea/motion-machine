# moves/tour

## Purpose
One camera that travels across one board: close on a card, along a drawn line to the next, and at the end out to see the whole board.

## Use when / Do not use when
**Use when**
- the scene is a board of cards (`layouts/canvas-tour`), each card arriving on its word, and the story is the path between them
- one surface and one camera say that the stops belong together

**Do not use when**
- the layout has no `[data-card]` slots (use `moves/push-in` or `moves/along-path`)
- the stops must be separate scenes with cuts between them

## Params
| name | type | default | meaning |
|---|---|---|---|
| `fill` | number | 0.7 | how much of the frame a card takes at its stop, in its tighter direction, 0.45 to 0.9 |
| `travel` | number | 1.1 | seconds a trip of one frame width takes, 0.5 to 2.5 |
| `dwell` | number | 1.2 | the least seconds the camera stays on a stop, so its words can be read, 0.6 to 4 |
| `land` | number | 0.45 | seconds after a card arrives that the camera lands on it, 0 to 1.5 |
| `out` | number | 1.6 | seconds the camera takes to draw back to the whole board at the end, 0.6 to 3; 0 stays on the last card |
| `pull` | number | 0.5 | how far the camera draws back in the middle of a long trip, 0 to 1 |
| `push` | number | 0.04 | the slow push in on a stop, as a share of its size, 0 to 0.1 |
| `line` | enum(draw\|none) | draw | draw a line along each trip, under the cards |
| `ink` | enum(accent\|ink\|muted) | accent | the palette role of the line |
| `stop` | beat param on a card, enum(visit\|none) | visit | `none`: the camera does not go to this card; it arrives while the camera is drawing back and is joined to the last stop by a line, so the film ends with the whole board and the last card seen with it |
| `weight` | number | 0.006 | the line's weight as a share of the frame's short side |

## Style variables consumed
- `--mm-color-accent`, `--mm-color-ink`, `--mm-color-muted` (the line), `--mm-safe` (the margin round the whole board at the end)
- the style's move easing

## Legibility and rest notes
- Each card is landed on `land` s after its beat starts and held at least `dwell` s, so its title is large and still for 1.2 s or more.
- The camera moves on a curve that leaves the card along the axis the two cards lie on, eases out of one stop and into the next, and draws back a little in the middle of a long trip so the trip reads as a journey.
- If the scene is shorter than the tour needs, every time is scaled down together so the camera always ends on the whole board and never jumps.
- At rest the camera is the whole board, centred, with every line drawn; with reduced motion it is not moved at all, which is the same whole board.

## Provenance
original: our own design, no source.

## Known limits
- It reads the order and the times of the cards from their beats; a card with no beat is not visited, and neither is a card with `stop: none`.
- The line is straight S-curves between card centres, cut at the cards' edges; it does not avoid a card that lies between two others.
- With no clock to read (a deck), the cards are landed on evenly across the scene.

## Library
- elements: background
- behaviour: camera-movement, stroke-drawing, scale
- style: geometric, corporate, digital
- purpose: explain, guide
- needs: none
- sound: whoosh
- settings: content=stop; timing=travel,dwell,land,out; movement=fill,pull,push; look=line,ink,weight
