# moves/lean-in

## Purpose
The camera goes closer to a phrase of a page that fills the frame, and carries on from phrase to phrase across scenes: each scene starts where the last one ended and settles on its own phrase.

## Use when / Do not use when
**Use when**
- a page, an article or a sheet that fills the frame and is read phrase by phrase (`layouts/article`)
- scenes in a row that should read as one camera moving over one surface

**Do not use when**
- a layout with a headline and a few blocks inside a safe margin (use `moves/push-in` or `moves/reframe`: they keep every slot inside the margin, this one does not)
- a picture to drift while the type stays (use `moves/push-in` with `target: media`)

## Params
| name | type | default | meaning |
|---|---|---|---|
| `focus` | string | empty | the `data-focus` element the scene settles on; empty settles on the whole page; `auto` takes the phrase whose slot is neither `done` nor `pending` (as set on `text/marker-sweep`) |
| `from` | string | empty | the `data-focus` element the scene starts on, where the scene before it ended; empty starts on the whole page; `auto` takes the last phrase marked `done` |
| `zoom` | number | 1.5 | how close the camera goes to a focus, 1.1 to 2.2 (before the style's travel multiplier) |
| `height` | number | 0.42 | where in the frame the focus stands, from the top, 0.25 to 0.6 |
| `share` | number | 0.55 | the share of the scene the camera takes to arrive, 0.2 to 1; after it the picture holds |

Brand knobs: zoom, height, share

## Style variables consumed
Reads `ctx.style.motion.travel` (the value of `--mm-travel`) from the composed style, which scales how close the camera goes (at most the zoom asked); the kit supplies the style's `move` easing. No colour, family, size or duration is read.

## Legibility and rest notes
- At p = 0 the camera is on the `from` focus (or the whole page), and from `share` of the scene on it is still on `focus`, so the rest is a still picture and the text is not moving when it is read.
- The pose is the zoom that puts the focus at the middle of the frame across and at `height` down, clamped so the page always covers the frame: the camera never shows what lies past the page's edge, so a focus near an edge stands nearer the edge.
- Scene n's `from` is scene n-1's `focus`, so a hard cut between them does not jump.
- Pure in p: any seek order draws the same frame. The slots are not kept inside the safe margin: the layout must be one sheet that covers the whole frame.

## Provenance
original (our own design; no source)

## Known limits
- Only films.
- The camera is the first element with `.mm-camera`'s box: a layout whose sheet does not fill the frame shows its edge when the camera leans.
- A focus name that is not in the scene is the whole page: the camera then does not move.

## Library
- elements: background
- behaviour: camera-movement, scale
- style: editorial, paper
- purpose: guide, explain, emphasise
- needs: text
- sound: none
- settings: content=focus,from; timing=share; movement=zoom,height
