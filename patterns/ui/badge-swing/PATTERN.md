# ui/badge-swing

## Purpose
Introduces a person or a role with a name badge that drops on its strap and swings to rest.

## Use when / Do not use when
**Use when**
- a new person, a speaker, a role or a guest is introduced
- an event or a first day is the subject

**Do not use when**
- several people are shown at once
- the moment is solemn: the swing is cheerful

## Params
| name | type | default | meaning |
|---|---|---|---|
| `name` | string | (empty) | the large words on the badge; empty uses the slot text |
| `role` | string | (empty) | a smaller line under the name |
| `mark` | string | (empty) | the words across the top of the badge |
| `strap` | string | (empty) | words printed along the strap; empty repeats the mark |
| `swing` | number | 20 | how far to one side it starts, in degrees (0 to 30) |
| `calm` | number | 0.9 | seconds for the swing to lose half its width (0.4 to 2) |
| `size` | number | 1 | the badge's share of the room it stands in (0.5 to 1) |

A beat's `asset` fills the round picture; without one it carries the initials of the name.

## Style variables consumed
- `--mm-color-surface`, `--mm-color-surfaceInk`, `--mm-color-line`, `--mm-color-accent`, `--mm-color-accentInk`, `--mm-color-muted`, `--mm-device-shade`
- `--mm-font-display`, `--mm-font-text`, `--mm-font-mono`, their weights and tracking, `--mm-radius-2`, `--mm-radius-3`, `--mm-space-2`, `--mm-space-4`
- the module's `dur` (5 s); a beat's `params.dur` sets another

## Legibility and rest notes
At p = 1 the badge hangs straight, square and still. The words on the strap are decoration: say nothing there that must be read.

## Provenance
original: a badge caught on its strap and swinging out, card lagging behind; our own drawing

## Known limits
- The pegs are at the top of the slot, not the top of the frame.
- With a swing past 25 degrees in a tall frame the card comes near the edges.

## Library
- elements: card, word, image
- behaviour: spring, rotate, bounce
- style: playful, skeuomorphic, corporate
- purpose: introduce, celebrate
- needs: text
- sound: slide, tap
- settings: content=name,role,mark,strap; movement=swing; physics=calm; look=size
