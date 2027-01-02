# moves/ring

## Purpose
What stands on a layout's ring goes round: behind the speaker and in front of them again, running evenly or stepping one seat on the beat.

## Use when / Do not use when
**Use when**
- cards, pictures or small objects circle a speaker's head on `layouts/talking-depth`
- the music should turn the ring: `on: beat`

**Do not use when**
- a layout with no `data-seat` elements: the move does nothing there
- the cards must be read one at a time (use `layouts/talking-pitch`)

## Params
| name | type | default | meaning |
|---|---|---|---|
| `turns` | number | 0.12 | turns a second when it runs (0.02 to 0.5) |
| `way` | enum(left|right) | `left` | the way the near half travels |
| `on` | enum(time|beat) | `time` | time: it runs evenly; beat: it moves one seat forward on a beat and waits (needs the piece's music) |
| `beats` | number | 2 | with on = beat: beats from one step to the next (1, 2 or 4) |

Brand knobs: turns, way, on, beats (under `style.patterns["moves/ring"]`).

## Style variables consumed
- none: it writes `--mm-ring-x`, `--mm-ring-y`, `--mm-ring-near` and the layer of each seat; the layout places and sizes them

## Legibility and rest notes
- A card is at least readable while it is in the near half; at 0.12 turns a second that is about four seconds. Keep the words to one or two.
- Seats with no beat are left out, so three cards stand a third of a turn apart.
- Pure in the film's time. In a deck the ring stands still.

## Provenance
original

## Known limits
- The camera is not moved: use a push on another scene.

## Library
- elements: background
- behaviour: rotate, 3d-rotation, floating
- style: playful, digital
- purpose: atmosphere, rhythm, introduce
- needs: none
- sound: none
- settings: timing=turns,on,beats; movement=way
