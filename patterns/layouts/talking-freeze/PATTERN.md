# layouts/talking-freeze

## Purpose
The recording stops on a frame and is drawn on: a ring round the head and up to three labelled pointers below it, while the voice goes on.

## Use when / Do not use when
**Use when**
- one word of a talk deserves a closer look: stop on it, mark what matters, go on
- between `layouts/talking-full` scenes, for as long as the sentence about the picture lasts

**Do not use when**
- the mouth is the point: a frozen face under a voice wears out in a few seconds
- a wide shot with a small head: the ring needs a face to go round
- in a deck: decks do not play footage

## Params
| name | type | default | meaning |
|---|---|---|---|
| `headline` | slot (text) | none | a short line on a plate in the top band; removed when it has no beat |
| `ring` | slot (text) | none | a hand-drawn ring round the head; a beat with no text draws it |
| `note-1` .. `note-3` | slot (text) | none | up to three labels on plates, each with a pointer up to the ring; hidden when they have no beat |
| `tone` | beat param on a note: enum(accent\|ink\|muted) | `accent` | the pointer's and the plate's colour; give each tone one meaning for the whole film |
| `caption` | slot (text) | none | the spoken words on a plate at the foot; removed when it has no beat |
| `frame` | scene field | `hero` | where the speaker stands, as in `layouts/talking-full` |
| `data-format` | html attribute | set by the kit | Reflows by `<html data-format>` for 9x16, 1x1 and 16x9. |

## Style variables consumed
- `--mm-color-accent`
- `--mm-color-canvas`
- `--mm-color-ink`
- `--mm-color-muted`
- `--mm-font-display`
- `--mm-font-text`
- `--mm-frame-h`
- `--mm-frame-w`
- `--mm-headline-scale`
- `--mm-radius-1`
- `--mm-radius-2`
- `--mm-safe`
- `--mm-size-body`
- `--mm-size-h2`
- `--mm-space-1`
- `--mm-space-2`
- `--mm-space-3`
- `--mm-space-4`
- `--mm-space-5`
- `--mm-tracking-display`
- `--mm-tracking-text`
- `--mm-weight-display`
- `--mm-weight-text`

## Legibility and rest notes
- The picture is an `<img data-footage-hold>`: for the whole scene it shows the frame the recording is on when the scene starts.
- The voice and the film's time go on: the next scene shows the recording where the voice is, not where the picture stopped.
- The ring goes round the head the matte found at that frame, else round the default face box; labels stand below it, never on the face.

## Provenance
- kurbaitaev/ghost-editor, MIT: ideas only, in our own words and code; nothing copied.

## Known limits
- The gate may warn of stillness (the picture is still by design): land a mark at least every second or so.
- With no prepared matte the ring stands on the default face box, which a face off centre will miss: prepare the matte.
- Brand knobs are those of `layouts/talking-full`, under `style.patterns["layouts/talking-freeze"]`.
