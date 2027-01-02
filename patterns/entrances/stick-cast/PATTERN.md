# entrances/stick-cast

## Purpose
People drawn as sticks who act: each moves from one pose into another, one wears the accent, one may speak in a bubble.

## Use when / Do not use when
**Use when**
- a small human story explains the idea faster than words
- the tone is light and the people are nobody in particular

**Do not use when**
- a real person is meant (use their photograph, with their consent)
- the subject is grave

## Params
| name | type | default | meaning |
|---|---|---|---|
| `cast` | string | `wave` | who is there and what they do: `wave Ana \| stand > run Ben`, up to four; poses: stand, wave, think, walk, run, point, carry, cheer, shrug, sit, fall |
| `pick` | number | `1` | who wears the accent, counted from the left; 0 for nobody |
| `say` | string | none | a few words in a bubble over the one in the accent |
| `prop` | enum(none\|box\|chart\|door\|sign) | `none` | one thing beside them |
| `weight` | number | `1` | how thick the line is, 0.5 to 2 |

Brand knobs: weight (under `style.patterns["entrances/stick-cast"]`).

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
- The bones keep their length in every pose, so a body never stretches.
- At p = 1 everyone holds their pose.

## Provenance
original

## Known limits
- Eleven poses; another one is a line of angles in `POSES`.
- One bubble a scene.

## Library
- elements: figure, illustration
- behaviour: transform, stroke-drawing
- style: hand-drawn, playful, minimal
- purpose: explain
- needs: script
- sound: pop-in
- settings: content=cast,pick,say,prop; look=weight
