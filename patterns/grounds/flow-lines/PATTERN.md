# grounds/flow-lines

## Purpose
Fills the scene with hair-thin lines that sway like long grass and part, in the accent, round a slow wandering point.

## Use when / Do not use when
**Use when**
- a calm statement about flow, direction or change
- a product or technology style that wants crisp movement, not soft light

**Do not use when**
- a scene with a dense chart or small print: use `grounds/dots` or none
- footage or pictures that already carry fine stripes

## Params
| name | type | default | meaning |
|---|---|---|---|
| `role` | string | `muted` | the palette role of the lines |
| `glow` | string | `accent` | the palette role they take round the wandering point |
| `strength` | number | `0.8` | how strong it is, as a share of the most that leaves the words readable (0 to 1) |
| `lines` | number | `76` | how many lines cross the frame (20 to 200) |
| `sway` | number | `0.06` | how far the lines lean in the wind, share of the frame's short side (0 to 0.15) |
| `angle` | number | `82` | the way the lines run, in degrees from level (0 to 180) |
| `cycle` | number | `16` | seconds until the picture is the first one again (6 to 60) |
| `seed` | number | `7` | another arrangement of the same field (1 to 99) |

Params arrive as `ctx.params`: the defaults under the scene's `groundParams`.

## Style variables consumed
- the palette roles named by `role` and `glow`

## Legibility and rest notes
Lines are capped at the share of each role that keeps the main text at 8:1 (less only where the palette gives less), and the middle of the frame is drawn at about a third of the edges. A deck shows one still instant.

## Provenance
`original: parallel lines as grass in wind, with a gust and a wandering point that parts them; our own drawing`

## Known limits
- very fine lines can shimmer in a small or heavily compressed video
- a count near 200 reads as a texture more than as lines

## Library
- elements: background
- behaviour: wave, distortion, floating
- style: minimal, geometric, organic, digital
- purpose: atmosphere
- needs: none
- sound: none
- settings: look=role,glow,strength,lines,seed; movement=sway,angle; timing=cycle
