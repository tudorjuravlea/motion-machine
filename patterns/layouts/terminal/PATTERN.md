# layouts/terminal

## Purpose
A command window that fills most of the frame: a dark panel with a title, up to six mono lines typed or answered one after the other.

## Use when / Do not use when
**Use when**
- a command, a build, a deploy or a check is the story: something is typed, and the answer comes back
- a technical film that wants a plain window, not a drawn product

**Do not use when**
- code to be read as code, with syntax and edits (use `text/code`)
- a product that has a real screen to record (use a device with `screen/` actions)
- more than six lines: the lines are large, a window does not scroll

## Params
| name | type | default | meaning |
|---|---|---|---|
| `title` | slot (text) | none | a few words in the bar of the window; hidden when it has no beat |
| `line-1` .. `line-6` | slot (text) | none | the lines, top to bottom; hidden when they have no beat |
| `kind` | beat param, enum(command\|output\|ok\|error) | none | on a line's beat: `command` has a prompt before it; `output` is a softer line stepped in; `ok` is an answer in full colour that ends in a tick; `error` is an answer in the alert colour that ends in a cross |
| `mark` | beat param, enum(tick\|cross) | none | on an `ok` or `error` line: the stroke drawn at the far end of the line, over the line's arrival |
| `data-format` | html attribute | set by the kit | Reflows by `<html data-format>` for 9x16, 1x1 and 16x9. |
| `data-platform` | html attribute | set by the kit | Keeps the window clear of the app's own bands in a 9x16 film. |

## Style variables consumed
- `--mm-color-ink`, `--mm-color-canvas`, `--mm-color-accent`, `--mm-color-alert`
- `--mm-font-mono`, `--mm-weight-mono`, `--mm-tracking-mono`
- `--mm-size-h2`, `--mm-size-caption`
- `--mm-space-3`, `--mm-space-4`, `--mm-radius-2`, `--mm-safe`, `--mm-density`

## Legibility and rest notes
- The panel is the ink role and its type the canvas role: give the scene the light scheme (`scheme: light`), where the ink is the darker of the brand's two grounds, and the window is dark in every brand.
- The lines keep their rows from the first frame, so nothing moves as they arrive; a line that has no beat takes no room.
- A tick is the accent and a cross the alert colour (the accent when the brand has none); the answer is also in words, never in colour alone.
- No window chrome of any operating system: a flat title line with a square mark.

## Provenance
original: our own design, no source.

## Known limits
- Six lines of about thirty keys; in a 9x16 frame a line of more than about twenty keys wraps.
- The window is as dark as the brand's darker ground: a brand whose two grounds are both light has a window that is only a little darker than the scene.
- The mark is drawn by the kit before the line's text and moved to the far end by the layout, so a line that is typed (`text/typed-line`) takes no mark: give a typed line none.
