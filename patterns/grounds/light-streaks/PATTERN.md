# grounds/light-streaks

## Purpose
Sends thin streaks of light with long fading tails across the scene, at one angle and several depths.

## Use when / Do not use when
**Use when**
- a scene about speed, arrival or momentum that should stay calm
- a dark style, where light reads as light

**Do not use when**
- a dense chart or small print: use `grounds/dots` or none
- a deck slide that must look still and flat

## Params
| name | type | default | meaning |
|---|---|---|---|
| `angle` | number | `24` | the way they travel, in degrees down from level, to the right (-180 to 180) |
| `amount` | number | `36` | how many streaks there are (4 to 80) |
| `length` | number | `0.26` | a middle streak's tail, share of the frame's longer side (0.05 to 0.6) |
| `role` | string | `accent` | the palette role of the light |
| `strength` | number | `1` | how strong it is, as a share of the most that leaves the words readable (0 to 1) |
| `cycle` | number | `12` | seconds until the picture is the first one again (4 to 60) |
| `seed` | number | `8` | another arrangement of the same shower (1 to 99) |

Params arrive as `ctx.params`: the defaults under the scene's `groundParams`.

## Style variables consumed
- the palette role named by `role`

## Legibility and rest notes
Each streak is capped at the share of the role that keeps the main text at 8:1 (less only where the palette gives less), and the middle of the frame is drawn at about 40 % of the edges. Where two soft streaks cross they add up a little. A deck shows one still instant.

## Provenance
`original: streaks with fading tails at three depths, travelling in loose pairs; our own drawing`

## Known limits
- on a light canvas they read as fine strokes more than as light
- very large amounts stop being calm

## Library
- elements: background
- behaviour: trail, parallax, glow
- style: futuristic, premium, minimal, neon
- purpose: atmosphere, rhythm
- needs: none
- sound: none
- settings: movement=angle; look=length,role,strength,seed; content=amount; timing=cycle
