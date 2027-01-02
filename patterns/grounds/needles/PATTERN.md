# grounds/needles

## Purpose
Fills the scene with a field of small needles that turn, as a wave, towards a wandering point.

## Use when / Do not use when
**Use when**
- a scene about attention, alignment or news that spreads
- a technical style that wants order that is alive

**Do not use when**
- a dense chart or a table: use `grounds/dots` or none
- a soft, organic look

## Params
| name | type | default | meaning |
|---|---|---|---|
| `role` | string | `muted` | the palette role of the needles |
| `glow` | string | `accent` | the palette role of the ones near the point |
| `strength` | number | `0.95` | how strong it is, as a share of the most that leaves the words readable (0 to 1) |
| `spacing` | number | `0.055` | between two needles, share of the frame's short side (0.025 to 0.15) |
| `length` | number | `0.76` | a near needle's length, share of the spacing (0.2 to 0.95) |
| `lag` | number | `2.4` | seconds the turn takes to cross the frame (0 to 6) |
| `cycle` | number | `14` | seconds until the point is back where it began (6 to 60) |
| `seed` | number | `5` | another path for the point (1 to 99) |

Params arrive as `ctx.params`: the defaults under the scene's `groundParams`.

## Style variables consumed
- the palette roles named by `role` and `glow`

## Legibility and rest notes
Needles are capped at the share of each role that keeps the main text at 8:1 (less only where the palette gives less), and the middle of the frame is drawn at about a third of the edges. A deck shows one still instant.

## Provenance
`original: compass needles following a point, the news reaching far ones later, with rings of length travelling outwards; our own drawing`

## Known limits
- a very small spacing costs drawing time and reads as noise
- the wave is lost at a lag of 0

## Library
- elements: background
- behaviour: wave, ripple, rotate
- style: geometric, minimal, digital, futuristic
- purpose: atmosphere, guide
- needs: none
- sound: none
- settings: look=role,glow,strength,spacing,length,seed; timing=lag,cycle
