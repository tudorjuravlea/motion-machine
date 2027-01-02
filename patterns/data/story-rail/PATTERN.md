# data/story-rail

## Purpose
Shows where the film is: a thin track with a mark for each stop and a tag riding at its head, or a bar in sections with the chapter's name and number.

## Use when / Do not use when
**Use when**
- a story runs through dates or steps
- a longer film has chapters the viewer should be able to count

**Do not use when**
- the film has no real stops: a progress bar for its own sake says nothing
- more than nine stops

## Params
| name | type | default | meaning |
|---|---|---|---|
| `stops` | string | none | the stops in order: `1998: First shop \| 2004: Online`, up to nine |
| `from` | number | `0` | the stop the head stood on before, counted from 1; 0 (or the same as `to`) leaves it standing |
| `to` | number | `1` | the stop it moves to |
| `look` | enum(track\|chapters) | `track` | track: a line with marks and a tag that rides on it; chapters: a bar in sections, the chapter's name and its number |

Brand knobs: look (under `style.patterns["data/story-rail"]`).

## Style variables consumed
- `--mm-color-accent`
- `--mm-color-accentInk`
- `--mm-color-canvas`
- `--mm-color-ink`
- `--mm-color-muted`
- `--mm-color-surface`
- `--mm-color-surfaceInk`
- `--mm-device-shade`
- `--mm-font-display`
- `--mm-font-mono`
- `--mm-font-text`
- `--mm-radius-1`
- `--mm-size-body`
- `--mm-size-h1`
- `--mm-size-h2`
- `--mm-space-1`
- `--mm-space-2`
- `--mm-tracking-display`
- `--mm-tracking-mono`
- `--mm-tracking-text`
- `--mm-weight-display`
- `--mm-weight-mono`
- `--mm-weight-text`

## Legibility and rest notes
- Give every scene the same `stops`, and set `from` to the last scene's `to`: the rail then stands still across the cut and only the head moves.
- With no `from` it stands still from its first frame.

## Provenance
original code; the idea follows ravvdevv/viral-animations-skill (MIT) and ifahimkhan/explainer-reel-engine (MIT), restated as a pure function of time in the brand's own roles. No code or art taken.

## Known limits
- The stops are evenly spaced; the gaps between dates are not to scale.

## Library
- elements: line, interface
- behaviour: slide, fade
- style: minimal, editorial, corporate
- purpose: guide, state, transition
- needs: series
- sound: slide, tick
- settings: content=stops,from,to; look=look
