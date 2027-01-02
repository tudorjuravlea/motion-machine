# grounds/contours

## Purpose
Draws a living height map behind the scene, its contour lines slowly reshaping while a pulse runs along one height.

## Use when / Do not use when
**Use when**
- a scene about place, terrain, discovery or a plan
- an opening that should build itself in its first second

**Do not use when**
- a scene full of small text or a dense chart: use `grounds/dots` or none
- a picture or footage that fills the frame

## Params
| name | type | default | meaning |
|---|---|---|---|
| `role` | string | `muted` | the palette role of the contour lines |
| `pulse` | string | `accent` | the palette role of the pulse that runs along one height |
| `strength` | number | `0.9` | how strong it is, as a share of the most that leaves the words readable (0 to 1) |
| `lines` | number | `16` | how many heights are drawn between the lowest and the highest ground (6 to 30) |
| `hills` | number | `2.4` | how many hills fit the short side of the frame (1 to 6) |
| `cycle` | number | `20` | seconds until the picture is the first one again (8 to 60) |
| `seed` | number | `12` | another land (1 to 99) |

Params arrive as `ctx.params`: the defaults under the scene's `groundParams`.

## Style variables consumed
- the palette roles named by `role` and `pulse`

## Legibility and rest notes
Thin lines over the canvas, bold in the open. The kit softens them behind the words. The kit draws the scene's small muted text nearer to ink. The land rises from nearly flat in the first second of `ctx.u`. A deck shows one still instant of it.

## Provenance
`original`: a contour map of drifting hills, drawn as real iso-lines, with a pulse and its echo on the neighbouring heights as our own touch; our own drawing.

## Known limits
- the hills are invented: it is not a map of anywhere and shows no data
- more than about 24 lines crowd a small preview

## Library
- elements: background
- behaviour: wave, stroke-drawing, trail
- style: geometric, minimal, futuristic
- purpose: atmosphere, introduce, explain
- needs: none
- sound: none
- settings: look=role,pulse,strength,lines,hills,seed; timing=cycle
