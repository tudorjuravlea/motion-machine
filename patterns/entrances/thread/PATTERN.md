# entrances/thread

## Purpose
Lays the one dashed accent thread of a film across its strip from the left edge to the right, entering each scene at the height where it left the last.

## Use when / Do not use when
**Use when**
- one line should run through the whole film and tie its scenes, as the thread in `layouts/engraving`
- every scene of the film has a thread strip, so the thread is seen to continue

**Do not use when**
- a line that draws a shape or a chart: use `entrances/draw`
- more than one thread in a film: the height of each scene's edges is one fixed curve

## Params
| name | type | default | meaning |
|---|---|---|---|
| `index` | number | -1 | the scene's place in the film, from 0; -1 reads it from the page |
| `waves` | number | 1.5 | how many ripples the thread makes in a scene, 0 to 4 |
| `drawS` | number | 2.4 | seconds the thread takes to cross, 0.8 to 6 |

Params arrive as `data-p-*` attributes and as `ctx.params`; the kit casts them from the beat's `params` object.

Brand knobs: waves, drawS (under `style.patterns["entrances/thread"]`).

## Style variables consumed
- `--mm-color-accent`
- `--mm-space-1`
- `--mm-space-2`
- `--mm-space-3`
- the `drawS` param sets the entrance's length (no duration role)

## Legibility and rest notes
At p = 1 the thread is whole and nothing moves. Both ends leave flat, at fixed heights shared with the next scene's start, so a cut from one scene to the next shows one line continuing. Dashes are laid from the start of the path, so they do not slide as it grows. It is decoration and carries no words.

## Provenance
original (our own design; no source)

## Known limits
- the thread is redrawn from the left in each scene, not carried across the cut as one moving line
- the heights come from the scene's place in the film, so a film that drops or reorders scenes changes where the thread meets the cut only between those scenes

## Library
- elements: line, background
- behaviour: stroke-drawing, wave
- style: organic, editorial, hand-drawn
- purpose: guide, transition
- needs: none
- sound: none
- settings: content=index; movement=waves; timing=drawS
