# layouts/phone-side

## Purpose
A large upright phone and a short card that names the step: the step's number, a few words, and where we are.

## Use when / Do not use when
**Use when**
- an instructional film about a phone's own screens, one step a scene (`devices/phone-os` in the `phone` slot)
- a how-to where the viewer must see where to tap and read what the step is for

**Do not use when**
- the phone is a picture beside a long text (use `layouts/caption-bar` or `layouts/split`)
- there is no step to name: the phone alone goes on `layouts/stage`

## Params
| name | type | default | meaning |
|---|---|---|---|
| `phone` | slot (device) | none | the handset, `devices/phone-os` (or `devices/phone`); it keeps its place and size in every scene |
| `step` | slot (text) | none | the step's number, short ("Step 2"), on a chip in the canvas role; hidden when it has no beat |
| `headline` | slot (text) | none | what the step does, a few words; carries `mm-fit` |
| `path` | slot (text) | none | where we are, a breadcrumb ("Settings › Notifications › Your app"); hidden when it has no beat |
| `card` | enum(auto\|start\|end\|top\|bottom) | `auto` | where the card stands: auto is above the phone in 9x16 and before it (left) in 1x1, 4x5 and 16x9; start, end, top or bottom put it there in every frame |
| `data-format` | html attribute | set by the kit | Reflows by `<html data-format>` for 9x16, 1x1, 4x5 and 16x9. |

Brand knobs: `card` (`style.patterns["layouts/phone-side"] = { "card": "end" }`).

## Style variables consumed
- `--mm-color-canvas`
- `--mm-color-ink`
- `--mm-color-muted`
- `--mm-color-surface`
- `--mm-color-surfaceInk`
- `--mm-font-display`
- `--mm-font-text`
- `--mm-frame-h`
- `--mm-frame-w`
- `--mm-headline-scale`
- `--mm-radius-4`
- `--mm-safe`
- `--mm-size-body`
- `--mm-size-h1`
- `--mm-size-h2`
- `--mm-space-1`
- `--mm-space-2`
- `--mm-space-3`
- `--mm-space-5`
- `--mm-tracking-display`
- `--mm-tracking-text`
- `--mm-weight-display`
- `--mm-weight-text`

## Legibility and rest notes
- The phone is the frame's height less the margins in a square or wide frame and about 0.7 of it in a tall one, so its screen's words stay at the body size; at more than half the width in 9x16.
- The card's place and the phone's are fixed by the grid, not by the words: a scene with a longer headline or no breadcrumb moves nothing, so a hard cut between steps reads as the screen moving on.
- The card is the surface role with a soft shadow of the ink; the step chip is the canvas role, so the accent at full strength stays on the phone's screen.

## Provenance
original

## Known limits
- A headline of more than about 30 characters takes three lines in 9x16 and is fitted smaller.
- In 1x1 the card has about 40 % of the width: keep the breadcrumb to three short names.
