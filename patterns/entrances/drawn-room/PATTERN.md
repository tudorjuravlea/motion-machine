# entrances/drawn-room

## Purpose
Draws a room in wandering pen lines, for a person cut out of their recording to stand in: a study, a kitchen, a street, a shop or a stage, and what stands in front of them in it.

## Use when / Do not use when
**Use when**
- `layouts/talking-drawn` needs its room and its table
- a plain ground needs a place, told in a second

**Do not use when**
- the viewer must learn something from the drawing: it is a setting, not a diagram
- the place is a real one that matters

## Params
| name | type | default | meaning |
|---|---|---|---|
| `kind` | enum(study\|kitchen\|street\|shop\|stage) | `study` | which room |
| `place` | enum(back\|front) | `back` | the room behind the person, or the table, counter, fence or microphone in front of them |
| `weight` | number | `1` | the line's thickness, 0.5 to 2 |
| `roughness` | number | `1` | how far the pen wanders, 0 (ruled) to 2 (a quick scrawl) |

Brand knobs: weight, roughness (under `style.patterns["entrances/drawn-room"]`). The shiver is the style's `motion.boil`.

## Style variables consumed
- `--mm-color-accent`
- `--mm-color-canvas`
- `--mm-color-ink`

## Legibility and rest notes
- Things count from the left edge, the right edge, the top or the floor, so each room fits a tall frame and a wide one and leaves its middle free.
- One or two things a room wear the accent. What stands in front hides the lines behind it.
- Four pens draw at once; at p = 1 every line is whole and only shivers. In a deck it is still.

## Provenance
original

## Known limits
- Five rooms. Another one is a list of strokes in `rooms.js`.
- No people and no signs with words in it.

## Library
- elements: illustration, background
- behaviour: stroke-drawing, reveal
- style: hand-drawn, playful, paper
- purpose: atmosphere, introduce
- needs: none
- sound: none
- settings: content=kind,place; look=weight,roughness
