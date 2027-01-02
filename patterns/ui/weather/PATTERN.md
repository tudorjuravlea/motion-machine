# ui/weather

## Purpose
Shows the weather as a living icon that loops softly, alone or as a set of eight.

## Use when / Do not use when
Use when:
- the story is about a forecast, a season, a trip, or a mood told as weather
- a product that shows weather needs its states side by side (`kind: all`)

Do not use when:
- real readings must be shown as figures (use a data pattern beside it)
- a whole scene should rain or snow (use a ground)

## Params
| name | type | default | meaning |
|---|---|---|---|
| kind | enum(sun\|cloud\|rain\|snow\|wind\|storm\|fog\|partly\|all) | partly | the weather, or all eight together |
| words | string | (empty) | the words under the icons, separated by \|, in the order shown; empty shows none |
| cycle | number | 4 | seconds for one round; the beat holds whole rounds (2 to 12) |
| coat | boolean | true | clouds filled with the surface role, so they hide what is behind them; off is line only |
| weight | number | 1 | how thick the lines are (0.5 to 1.6) |
| size | number | 1 | its share of the room it stands in (0.3 to 1) |

## Style variables consumed
- `--mm-color-ink`, `--mm-color-accent`, `--mm-color-surface`, `--mm-color-canvas`
- `--mm-font-display`, `--mm-weight-display`, `--mm-tracking-display`

## Legibility and rest notes
The beat holds whole rounds, so its last frame is its first and every icon is readable there. Words are the story's own.

## Provenance
original: eight weathers from one cloud, each with one soft motion; our own drawing.

## Known limits
- Sun and lightning are the accent, whatever colour that is in the brand: not yellow.
- In a narrow slot the eight are small; give `all` a wide or a tall room.

## Library
- elements: icon, illustration
- behaviour: floating, rotate, wave, pulse
- style: minimal, organic, digital
- purpose: state, atmosphere
- needs: none
- sound: none
- settings: content=kind,words; timing=cycle; look=coat,weight,size
