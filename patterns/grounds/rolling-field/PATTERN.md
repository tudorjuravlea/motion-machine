# grounds/rolling-field

## Purpose
Rolls waves through a field of small slats or dots on a floor behind the scene, the crests catching the accent.

## Use when / Do not use when
**Use when**
- a scene about many things moving together: a team, a crowd, a system
- a calm stretch under a short statement

**Do not use when**
- a scene with content in the lower half of the frame: use `grounds/dots` or none
- a dense chart or table

## Params
| name | type | default | meaning |
|---|---|---|---|
| `shape` | string | `slat` | what stands on the floor (slat or dot) |
| `role` | string | `muted` | the palette role of the field at rest |
| `crest` | string | `accent` | the palette role the wave crests catch |
| `strength` | number | `0.9` | how strong it is, as a share of the most that leaves the words readable (0 to 1) |
| `across` | number | `18` | how many stand across the nearest row of a wide frame (10 to 22) |
| `height` | number | `0.5` | how high the waves lift them (0 to 1) |
| `cycle` | number | `12` | seconds until the picture is the first one again (6 to 60) |
| `seed` | number | `3` | another set of waves (1 to 99) |

Params arrive as `ctx.params`: the defaults under the scene's `groundParams`.

## Style variables consumed
- the palette roles named by `role` and `crest`
- `--mm-color-canvas`, which the colours are mixed into

## Legibility and rest notes
The floor lies in the lower part of the frame and fades with distance, so the far rows that pass behind the words are faint. The field is bold in the open and the kit softens it behind the words; and the kit draws the scene's small muted text nearer to ink. A deck shows one still instant of it.

## Provenance
`original`: waves through a field of small upright pieces in perspective, with a broader swell that crosses once a cycle as our own touch; our own drawing.

## Known limits
- each piece is flat and unlit: it is not a 3D render
- the far rows are very small in a small preview

## Library
- elements: background
- behaviour: wave, parallax, floating
- style: geometric, digital, futuristic
- purpose: atmosphere, rhythm
- needs: none
- sound: none
- settings: look=shape,role,crest,strength,across,height,seed; timing=cycle
