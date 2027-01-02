# ui/spec-sheet

## Purpose
Takes one small interface moment apart on a drawing board. The moment plays large with its measures written beside it while they change; under it stand its number, its name, how it is made, three steps that light up one after another, and a graph of what moves.

## Use when / Do not use when
Use when:
- the film teaches how a detail works, to designers, developers or a curious customer
- several ways to do one thing are gone through one by one, with a dash for each

Do not use when:
- the detail only has to be seen (use ui/moment) or chosen (use ui/moment-wall)
- the scene is shorter than about five seconds: three steps need time to be read

## Params
| name | type | default | meaning |
|---|---|---|---|
| kind | string | tab-bars/sliding-pill | the moment taken apart, as set/name |
| title | string | (empty) | its name on the sheet; empty keeps its own |
| tech | string | (empty) | one line on how it is made; empty keeps its own |
| steps | string | (empty) | two to four steps, separated by \|; empty keeps its own |
| words | string | (empty) | the words in the moment, separated by \| |
| number | number | 1 | which sheet this is |
| of | number | 1 | how many sheets the film has; 1 shows no progress |
| hatch | boolean | true | thin coats are drawn as diagonal hatching, as on a drawing board |
| pace | number | 1 | how fast the moment plays |

Brand knob: `hatch` (`style.patterns["ui/spec-sheet"] = { hatch: false }`).

## Style variables consumed
- `--mm-color-canvas`, `--mm-color-ink`, `--mm-color-accent`, `--mm-color-accentInk`, `--mm-color-surface`, `--mm-color-surfaceInk`, `--mm-color-muted`, `--mm-color-line`
- `--mm-font-display`, `--mm-font-text`, `--mm-font-mono` and their weights, `--mm-tracking-text`, `--mm-size-body`
- `--mm-space-2`, `--mm-space-3`, `--mm-space-4`, `--mm-space-5`

## Legibility and rest notes
At rest all steps stand lit, the graph is complete and the moment is in its finished state. The measures and the graph's words are marked small (`data-micro`): they may not carry a fact. The steps are set at the body size.

## Provenance
Public UI motion collections, films watched frame by frame in January 2027: the drawing-board sheet with steps and a graph is a form seen there. Drawn and timed here; no code, art or footage taken.

## Known limits
- In a square the graph is left out and the steps are shown one at a time, so the moment stays large.
- Only the tab bars have steps and measures of their own; any other moment shows its steps when the story gives them in `steps`, and its graph then shows when it is heard.
- The numbers beside a moment are drawing units, not pixels of a real product.

## Library
- elements: interface, button, chart
- behaviour: stagger, reveal
- style: editorial, geometric, paper
- purpose: explain
- needs: none
- sound: step, tick
- settings: content=kind,title,tech,steps,words,number,of; timing=pace; look=hatch
