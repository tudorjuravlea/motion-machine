# ui/moment-wall

## Purpose
Shows many small interface moments side by side, all alive at once, while a light walks from one to the next: thirty-six ways to press a button, six tab bars, a dozen loaders. It opens a comparison, or says how large a library is.

## Use when / Do not use when
Use when:
- the point is the number or the variety of ways to do one thing
- the viewer is asked to pick one ("which would you ship?")

Do not use when:
- one of them has to be understood (use ui/moment, or ui/spec-sheet to take it apart)
- the cells would be smaller than a thumbnail: about 12 in a wide frame and 20 in a tall one read well

## Params
| name | type | default | meaning |
|---|---|---|---|
| set | string | tab-bars | the set the wall shows |
| from | number | 1 | the first moment of the set shown, counted from 1 |
| count | number | 12 | how many, 42 at most |
| kinds | string | (empty) | moments by name instead, as set/name, separated by commas |
| names | boolean | true | the name of each under it |
| walk | boolean | true | a light that goes from one to the next; off, all stand alike and are silent |
| board | boolean | false | each cell as a sheet on a drawing board: corner marks, its number, its measures, hatched coats and how it is made |
| columns | number | 0 | columns; 0 takes as many as let the moments stand largest |

Brand knob: `names` and `walk` (`style.patterns["ui/moment-wall"] = { names: false }`).

## Style variables consumed
- `--mm-color-canvas`, `--mm-color-ink`, `--mm-color-accent`, `--mm-color-accentInk`, `--mm-color-surface`, `--mm-color-surfaceInk`, `--mm-color-muted`, `--mm-color-line`
- `--mm-font-display`, `--mm-font-text`, `--mm-font-mono` and their weights, `--mm-tracking-text`, `--mm-size-micro`, `--mm-space-3`

## Legibility and rest notes
At rest every cell stands on its finished state and the light stays on the last. The names are set at the micro size, so a name may not carry a fact. The grid takes the number of columns that lets the moments stand largest in the room.

## Provenance
Public UI motion collections, films watched frame by frame in January 2027: the ruled wall with a light that walks is a common form there. No code, art or footage taken.

## Known limits
- Only the lit moment is heard, at most three sounds of it; give each about half a second.
- Forty-two moments drawn in every frame export more slowly than one.

## Library
- elements: interface, button, icon
- behaviour: glow, stagger, transform
- style: digital, geometric, experimental
- purpose: introduce, rhythm
- needs: none
- sound: tick, click
- settings: content=set,from,count,kinds; look=names,walk,board,columns
