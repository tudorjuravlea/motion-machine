# ui/one-shape

## Purpose
One shape that is never cut: a button becomes a loader, a player, a slider, a switch, tabs, a chart, a search, a note, a number and a name, always the same element, with a cursor causing the changes.

## Use when / Do not use when
**Use when**
- a product's whole day, or its launch, is told in one breath without a cut
- a short loop for a page: `loop` brings the first state back, so the last frame is the first

**Do not use when**
- one component has to be understood in detail (use `ui/component` or `ui/widget`)
- the real screen must be shown (use a device with `screen/` actions)
- the states have nothing to do with each other: the change of shape then means nothing

## Params
| name | type | default | meaning |
|---|---|---|---|
| `states` | string | none | the script, one state a line, in order: `button Label`, `loader`, `done Label`, `player Title \| By`, `slider Label \| 20 > 80`, `switch Label`, `tabs One \| Two \| Three > 3`, `chart Title \| 3, 5, 9, 6`, `search words \| result \| result`, `note Title \| text`, `number Label \| 120 > 480`, `word Name` |
| `loop` | boolean | `false` | the first state comes back at the end, so the last frame is the first |
| `fill` | number | `1` | how large the shape stands in the frame, 0.6 to 1.2 |

Brand knobs: fill (`style.patterns["ui/one-shape"] = { fill: 0.9 }`). Every colour is a palette role: the accent for what is pressed or lit, the surface for the rest.

## Style variables consumed
- `--mm-color-accent`
- `--mm-color-accentInk`
- `--mm-color-line`
- `--mm-color-surface`
- `--mm-color-surfaceInk`
- `--mm-device-shade`
- `--mm-font-display`
- `--mm-font-text`
- `--mm-size-body`
- `--mm-space-3`
- `--mm-space-6`
- `--mm-surface-muted`
- `--mm-tracking-display`
- `--mm-tracking-text`
- `--mm-weight-display`
- `--mm-weight-text`

## Legibility and rest notes
- The length comes from the script: each state holds the shape for 1.4 to 2.7 seconds, a search as long as its words take to type.
- What is in the shape leaves in 0.13 s, blurred, before the new content comes, so two words are never read on top of each other.
- The width runs ahead of the height, and the front edge of a switch or a tab ahead of its back edge: that is the stretch.
- At p = 1 it stands on the last state; a drag, a press and typing are read from the clock, so any frame can be drawn alone.
- Give the beat `cue: "click"`: each press, key, drag, tick and arrival then has its own sound at its own moment.

## Provenance
original; the idea of one uncut shape that changes size, corners and colour follows product-launch-motion (MIT), restated as a pure function of time. No code or art taken.

## Known limits
- A line whose kind is unknown is left out.
- A chart takes eight figures at most, and they must be real ones.
- Words are set on one line: keep a label under about 20 characters.

## Library
- elements: shape, button, interface, cursor
- behaviour: morph, elastic, transform
- style: minimal, geometric, liquid
- purpose: transform, introduce
- needs: script
- sound: slide, click
- settings: content=states; timing=loop; look=fill
