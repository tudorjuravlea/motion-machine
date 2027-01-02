# grounds/starfield

## Purpose
Streams layered, twinkling stars gently towards the viewer behind the scene, with an optional rush into long streaks.

## Use when / Do not use when
**Use when**
- an opening or a close about what is ahead
- a moment of launch or change: set `jump` to the second it happens

**Do not use when**
- a light, printed or hand-made style, where stars read as specks of dirt
- a scene full of small text or a dense chart

## Params
| name | type | default | meaning |
|---|---|---|---|
| `role` | string | `ink` | the palette role of most stars |
| `tint` | string | `accent` | the palette role of one star in four |
| `strength` | number | `0.95` | how strong they are, as a share of the most that leaves the words readable (0 to 1) |
| `count` | number | `800` | how many stars there are (100 to 2000) |
| `jump` | number | `-1` | the second of the scene at which the stars rush into streaks, -1 for never (-1 to 60) |
| `cycle` | number | `18` | seconds until the calm drift is the first picture again (8 to 60) |
| `seed` | number | `9` | another sky (1 to 99) |

Params arrive as `ctx.params`: the defaults under the scene's `groundParams`.

## Style variables consumed
- the palette roles named by `role` and `tint`

## Legibility and rest notes
Small points, dimmer where the words stand. Stars are bright in the open and the kit softens them behind the words. The kit draws the scene's small muted text nearer to ink. A deck shows one still instant of it.

## Provenance
`original`: flying through a starfield with a single jump, the nearest stars catching a cross of light as our own touch; our own drawing.

## Known limits
- the loop closes for the calm drift only: with `jump` set the picture after it is further along than before
- stars are never pure white: their strength follows what the palette allows
- on a light canvas they are dark specks

## Library
- elements: background
- behaviour: camera-movement, particle-explosion, motion-blur, trail
- style: futuristic, digital, neon
- purpose: atmosphere, introduce, celebrate
- needs: none
- sound: none
- settings: look=role,tint,strength,count,seed; timing=jump,cycle
