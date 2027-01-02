# ui/icon-loop

## Purpose
Shows an everyday object doing its own job in a loop without a seam, to keep a wait or an idea alive.

## Use when / Do not use when
Use when:
- a scene needs one living picture for an idea: work, a reminder, time, writing, a break, a launch
- several such ideas belong together (`object: all`)

Do not use when:
- the icon must tell a result (use ui/icon-states)
- the words need the whole attention

## Params
| name | type | default | meaning |
|---|---|---|---|
| object | enum(gear\|bell\|clock\|pen\|cup\|rocket\|all) | gear | which object works, or all six together |
| cycle | number | 3 | seconds for one round; the beat holds whole rounds (1.5 to 10) |
| word | string | (empty) | a word under a single object; empty shows none |
| disc | boolean | true | a soft disc of the accent behind each object |
| weight | number | 1 | how thick the lines are (0.5 to 1.6) |
| size | number | 1 | its share of the room it stands in (0.3 to 1) |

## Style variables consumed
- `--mm-color-ink`, `--mm-color-accent`, `--mm-color-muted`
- `--mm-font-display`, `--mm-weight-display`, `--mm-tracking-display`

## Legibility and rest notes
The beat holds a whole number of rounds, so its last frame is its first: every object ends in a readable pose. A still picture shows the start of the round.

## Provenance
original: six objects each with a job of its own, looped on whole turns; our own drawing.

## Known limits
- The six objects are fixed; your own icon cannot be made to work (it has no moving parts to name).
- At the start of the round the pen has not written yet, so a poster of it shows the pen alone.

## Library
- elements: icon, illustration
- behaviour: rotate, floating, stroke-drawing, wave
- style: minimal, playful, digital
- purpose: explain, atmosphere
- needs: none
- sound: none
- settings: content=object,word; timing=cycle; look=disc,weight,size
