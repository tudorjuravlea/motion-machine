# layouts/flat-lay

## Purpose
Things laid out neatly on a surface, seen from above: up to six items, each a picture of the user's or one the layout draws, and one large item in the middle that is opened.

## Use when / Do not use when
**Use when**
- a set of things to go through one by one: a kit, a box of parts, a list of what is inside
- a film that lays everything out, opens each thing with one short line, and shows the whole layout again at the end

**Do not use when**
- a sequence with an order that must be read (use `layouts/step`)
- items that need more than a word or two each: the label under an item is small

## Params
| name | type | default | meaning |
|---|---|---|---|
| `headline` | slot (text) | none | one line over the table; carries `mm-fit` |
| `item-1` .. `item-6` | slot (text or asset) | none | an item with an optional label under it; an `asset` is the user's picture (a cut-out, with a soft shadow), no asset is a drawn thing; hidden when it has no beat |
| `shape` | beat param on an item or `opened` | `box` | the drawn thing: `box`, `envelope`, `tin`, `tape` or `card` |
| `tone` | beat param | `surface` | the paper of a drawn thing: `surface`, `accent`, `ink` or `line` |
| `opened` | slot (no text) | none | one large item in the middle of the table, for the scene that opens one thing (put `entrances/unwrap` on it); `shape` and `tone` as for an item; its words are the `note`, never set over it |
| `inside` | beat param on `opened` | `none` | what shows inside once opened: `dot`, `line` or `none` |
| `note` | slot (text) | none | the words of the scene: large, under the table (beside it in 16x9), on the ground and never over an object |
| `data-format` | html attribute | set by the kit | Reflows by `<html data-format>`: two columns of three in 9x16 and 1x1, three columns of two in 16x9. |

Brand knobs: shape, tone (under `style.patterns["layouts/flat-lay"]`).

## Style variables consumed
- `--mm-color-accent`
- `--mm-color-accentInk`
- `--mm-color-canvas`
- `--mm-color-ink`
- `--mm-color-line`
- `--mm-color-surface`
- `--mm-color-surfaceInk`
- `--mm-density`
- `--mm-font-display`
- `--mm-font-text`
- `--mm-headline-scale`
- `--mm-radius-1`
- `--mm-radius-2`
- `--mm-safe`
- `--mm-size-body`
- `--mm-size-h1`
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
- `--mm-zone-bottom`
- `--mm-zone-side`
- `--mm-zone-top`

## Legibility and rest notes
- Every shadow falls the same way, down and to the right, soft: one light for the whole table.
- The table is the canvas tinted by the accent, so any brand has a surface that is not the bare canvas.
- Items keep their places while they have not arrived; `opened` is laid over the table, so use it in a scene whose items are not given.
- A label is a word or two, under its item, with a full row of space under it; the `note` is large and sits on the ground, so words are never set over a drawing or a picture.
- Items are set down with `entrances/lay-down`: its size, turn and shadow close in together, and the layout draws the shadow from the values the entrance sets.

## Provenance
original: our own design, no source.

## Known limits
- Six places in a fixed grid; no free positioning. Use all six or the last row is short: five items leave one place empty.
- The drawn things are five simple shapes, not products: a brand shows its own with a picture.
- A picture that is not a cut-out (a photo with its background) is laid as a rectangle with a shadow.
