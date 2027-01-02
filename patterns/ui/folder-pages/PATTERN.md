# ui/folder-pages

## Purpose
Shows what is inside something: a folder opens and two or three pages rise out, fanned.

## Use when / Do not use when
**Use when**
- a pack, a kit or a plan holds a few named parts
- the parts should be seen to belong together

**Do not use when**
- there are more than three parts
- each page needs reading at length

## Params
| name | type | default | meaning |
|---|---|---|---|
| `pages` | string | (empty) | the large words on each page, separated by \|, two or three pages; empty uses the slot text |
| `notes` | string | (empty) | a smaller line on each page, separated by \| |
| `label` | string | (empty) | the words on the front of the folder |
| `fan` | number | 1 | how far the pages spread (0.6 to 1.2) |
| `back` | boolean | false | the pages slip back and the folder shuts before the beat ends |
| `tone` | enum(accent\|muted\|line) | `accent` | the colour role of the folder |
| `size` | number | 1 | the folder's share of the room it stands in (0.5 to 1) |

## Style variables consumed
- `--mm-color-surface`, `--mm-color-surfaceInk`, `--mm-color-accent`, `--mm-color-accentInk`, `--mm-color-muted`, `--mm-color-canvas`, `--mm-color-line`, `--mm-color-ink`, `--mm-device-shade`
- `--mm-font-display`, `--mm-font-text`, their weights and tracking, `--mm-radius-1` to `--mm-radius-3`, `--mm-space-2`, `--mm-space-3`, `--mm-space-5`
- the module's `dur` (4.5 s); a beat's `params.dur` sets another

## Legibility and rest notes
A page that another overlaps keeps its words in the part left open. At p = 1 the pages stand still and readable; with `back` the folder is shut and only its front words show.

## Provenance
original: a folder whose pages rise and fan with index tabs, and can return; our own drawing

## Known limits
- Page words should be one or two short words a line.
- With `back` the beat wants 4.5 s or more, or the pages are gone before they are read.

## Library
- elements: card, heading, paragraph
- behaviour: reveal, slide, spring, stagger
- style: skeuomorphic, paper, corporate
- purpose: introduce, explain
- needs: text
- sound: slide, open
- settings: content=pages,notes,label; timing=back; movement=fan; look=tone,size
