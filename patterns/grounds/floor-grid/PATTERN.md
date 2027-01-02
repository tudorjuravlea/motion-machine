# grounds/floor-grid

## Purpose
Runs a floor of lines towards the viewer without end, under a soft light on the horizon, with a row lighting now and then.

## Use when / Do not use when
**Use when**
- a scene about progress, a road map or what comes next
- a technical or digital brand on a dark style

**Do not use when**
- a scene with content in the lower third: use `grounds/dots` or none
- a warm, hand-made or editorial style

## Params
| name | type | default | meaning |
|---|---|---|---|
| `role` | string | `muted` | the palette role of the lines |
| `light` | string | `accent` | the palette role of the horizon light and the lit rows |
| `strength` | number | `0.9` | how strong it is, as a share of the most that leaves the words readable (0 to 1) |
| `cell` | number | `0.3` | the size of a cell, share of the floor's height at the near edge (0.15 to 0.8) |
| `speed` | number | `2` | cells that pass under the viewer each second (0.2 to 6) |
| `horizon` | number | `0.68` | where the horizon lies, share of the frame height from the top (0.4 to 0.8) |
| `cycle` | number | `10` | seconds until the picture is the first one again (4 to 60) |
| `seed` | number | `2` | which rows light (1 to 99) |

Params arrive as `ctx.params`: the defaults under the scene's `groundParams`.

## Style variables consumed
- the palette roles named by `role` and `light`

## Legibility and rest notes
The floor keeps to the lower part of the frame and fades before the horizon. Lines and light are bold in the open and the kit softens them behind the words; and the kit draws the scene's small muted text nearer to ink. A deck shows one still instant of it.

## Provenance
`original`: an endless perspective floor with a horizon light that answers each lit row, our own touch; our own drawing.

## Known limits
- on a light canvas the horizon light reads as a tint more than as light
- at a very low `speed` a lit row takes long to arrive

## Library
- elements: background
- behaviour: camera-movement, glow, pulse
- style: futuristic, digital, retro, geometric
- purpose: atmosphere, guide, introduce
- needs: none
- sound: none
- settings: look=role,light,strength,cell,seed; movement=speed,horizon; timing=cycle
