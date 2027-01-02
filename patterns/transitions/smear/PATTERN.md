# transitions/smear

## Purpose
The first picture stretches into long streaks along one direction, and the streaks settle as the next one.

## Use when / Do not use when
**Use when**
- going from one picture to another with speed: before and after, then and now
- both scenes hold a large picture

**Do not use when**
- a calm or serious turn: the streaks are fast and loud
- the next sentence must be read during the cut

## Params
| name | type | default | meaning |
|---|---|---|---|
| `direction` | enum(right\|left\|down\|up) | `right` | which way the streaks run |
| `thickness` | number | 9 | how thick a streak is, in thousandths of the frame's short side (2 to 30) |
| `ragged` | number | 1 | how unevenly the streaks set off, 0 (together) to 2 |
| `sparks` | number | 14 | how many thin bright streaks run with them (0 to 40) |
| `spark` | enum(accent\|ink\|surface) | `accent` | the palette role of those streaks |

Brand knobs: thickness, sparks, spark (under `style.patterns["transitions/smear"]`).

## Style variables consumed
- `--mm-color-accent`
- `--mm-color-ink`
- `--mm-color-surface`
- `--mm-color-muted`
- `--mm-color-canvas`

## Legibility and rest notes
- At p = 1 nothing is left of it, and any frame of it can be drawn alone.
- The page dims to its canvas before the streaks grow over it, and the frame changes scene while they cover it whole; words are never drawn doubled.

## Provenance
original: a picture drawn out into streaks that settle as the next; our own drawing.

## Known limits
- The picture smeared is the scene's largest `img`, as it stands at rest; give the next scene's picture an instant entrance, or it jumps in after the cut.
- A scene with no picture smears as stripes of the brand's colours, which says less.
- A mostly pale picture gives a pale, quiet middle to the change.
- Footage and device screens are not read.

## Library
- elements: background
- behaviour: distortion, motion-blur, transform
- style: futuristic, experimental, editorial
- purpose: transition, transform
- needs: picture
- sound: whoosh, swipe
- settings: movement=direction,ragged; look=thickness,sparks,spark
