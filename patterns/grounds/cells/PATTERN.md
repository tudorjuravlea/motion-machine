# grounds/cells

## Purpose
Lays a very fine grid behind the scene where single cells light in colour and the light moves on, in a slow rhythm.

## Use when / Do not use when
**Use when**
- a scene about steps, systems, coverage or work in progress
- a product or data style

**Do not use when**
- a table or a grid layout of its own
- a soft, organic look

## Params
| name | type | default | meaning |
|---|---|---|---|
| `role` | string | `accent` | the palette role of a lit cell |
| `grid` | string | `line` | the palette role of the fine grid |
| `strength` | number | `0.9` | how strong it is, as a share of the most that leaves the words readable (0 to 1) |
| `size` | number | `0.075` | a cell's side, share of the frame's short side (0.03 to 0.2) |
| `lights` | number | `16` | how many lights are on the move (1 to 40) |
| `cycle` | number | `16` | seconds until the picture is the first one again (6 to 60) |
| `seed` | number | `6` | another set of paths for the lights (1 to 99) |

Params arrive as `ctx.params`: the defaults under the scene's `groundParams`.

## Style variables consumed
- the palette roles named by `role` and `grid`

## Legibility and rest notes
Cells and lines are capped at the share of their role that keeps the main text at 8:1 (less only where the palette gives less), and the middle of the frame is drawn at about a third of the edges. A deck shows one still instant.

## Provenance
`original: cells of a fine grid lighting in turn, with the grid lines round each lit cell running a little further; our own drawing`

## Known limits
- in the middle a lit cell behind a word reads as a very faint patch
- where the brand's `line` role is close to the canvas the grid nearly disappears

## Library
- elements: background
- behaviour: pulse, fade, glow
- style: geometric, minimal, digital, corporate
- purpose: atmosphere, rhythm
- needs: none
- sound: none
- settings: look=role,grid,strength,size,seed; content=lights; timing=cycle
