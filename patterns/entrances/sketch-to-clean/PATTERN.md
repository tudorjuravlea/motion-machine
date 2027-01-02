# entrances/sketch-to-clean

## Purpose
A rough, slightly wrong sketch of a simple drawing snaps into the clean drawing, line by line.

## Use when / Do not use when
**Use when**
- an idea becoming a plan: a draft, a first version, a redesign
- a process, a screen or a trend shown without real figures

**Do not use when**
- the drawing must show real data or a real product screen: these are simple stock drawings
- the slot also holds words: the drawing takes the whole slot

## Params
| name | type | default | meaning |
|---|---|---|---|
| `drawing` | enum(flow|phone|chart) | `flow` | what is drawn: boxes and circles joined by arrows, a phone, or a chart |
| `error` | number | 1 | how wrong the sketch is (0.3 to 2) |
| `size` | number | 0.86 | how much of the slot the drawing fills (0.4 to 0.95) |
| `weight` | number | 1 | how heavy the clean line is (0.5 to 2) |
| `mark` | enum(accent|glow|ink) | `accent` | the colour of the lines that lead the eye |
| `spark` | boolean | true | short strokes burst where a line lands |

## Style variables consumed
- `--mm-color-ink`, `--mm-color-muted`
- `--mm-color-accent`, or `--mm-color-glow` with `mark`

## Legibility and rest notes
- At p = 1 only the clean lines are drawn: no sketch, ghost or spark.
- It writes no words, so nothing can be cropped or crossed.
- The sketch's error is seeded from the drawing's name, so every seek draws the same one.
- A flow runs across a wide slot and down a tall one.

## Provenance
original: a wrong pencil draft that corrects itself one line at a time; our own drawing.

## Known limits
- Three drawings only; the chart's shapes are a picture of a chart and state no value.
- In a small slot the phone's inner lines crowd.

## Library
- elements: illustration, shape, line, interface
- behaviour: stroke-drawing, morph, spring
- style: hand-drawn, minimal, geometric
- purpose: transform, explain
- needs: none
- sound: slide, tick
- settings: content=drawing; movement=error,size; look=weight,mark,spark
