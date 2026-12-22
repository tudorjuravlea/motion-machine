# layouts/desk-note

## Purpose
A small label, one large headline at its regular weight and one small working object under it: a card of up to four rows whose dots fill in the accent as things get done.

## Use when / Do not use when
**Use when**
- a calm film about a few things being done: a plan, a week, a checklist
- the state of the list is the story: one colour, the accent, means done

**Do not use when**
- steps of different weight that climb (use `layouts/ladder`)
- a list that arrives item by item with ticks and crosses (use `layouts/list-reveal`)

## Params
| name | type | default | meaning |
|---|---|---|---|
| `label` | slot (text) | none | the small line above the headline; removed when it has no beat |
| `headline` | slot (text) | none | the large line, in the display face at its regular weight; carries `mm-fit`; removed when it has no beat |
| `item-1` .. `item-4` | slot (text) | none | the rows of the card; a row with no beat takes no room, and a card with no rows is not drawn |
| `done-1` .. `done-4` | slot (empty) | none | the disc that fills row 1 to 4's ring in the accent role; give it a beat (an entrance such as `entrances/pop`) when the thing is done; an empty slot is hidden, so the ring stays open |
| `data-format` | html attribute | set by the kit | Reflows by `<html data-format>` for 9x16, 1x1 and 16x9; a wide frame puts the card on the right. |

## Style variables consumed
- `--mm-color-accent`
- `--mm-color-ink`
- `--mm-color-line`
- `--mm-color-muted`
- `--mm-color-surface`
- `--mm-color-surfaceInk`
- `--mm-density`
- `--mm-font-display`
- `--mm-font-text`
- `--mm-headline-scale`
- `--mm-radius-2`
- `--mm-safe`
- `--mm-size-body`
- `--mm-size-display`
- `--mm-size-h2`
- `--mm-space-0`
- `--mm-space-2`
- `--mm-space-3`
- `--mm-space-4`
- `--mm-space-5`
- `--mm-tracking-display`
- `--mm-tracking-text`
- `--mm-weight-text`
- `--mm-zone-bottom`
- `--mm-zone-side`
- `--mm-zone-top`

## Legibility and rest notes
- The rows keep their places from the first frame, so nothing already read moves when a dot fills.
- State is never in colour alone: a done row has a filled disc, an open one an empty ring.
- A done row settles back a tone and is struck through by a thin line, so done is never colour alone.
- With no rows the card is not drawn and the headline stands alone, large, in the middle.
- The accent is used for the done discs only, so a viewer learns one meaning for it.
- With a platform named, the layout starts below the app's top band and ends above its bottom band.

## Provenance
original (our own design; no source)

## Known limits
- Four rows at most; a fifth needs another card.
- The disc's fill is whatever its entrance does: with `entrances/pop` it scales in from 0.94 and fades; there is no sweep inside the ring.
- A row's text may wrap; four long wrapped rows can push the card up into the headline in a square frame, and the headline's fit then shrinks it.
