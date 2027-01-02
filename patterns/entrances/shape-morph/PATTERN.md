# entrances/shape-morph

## Purpose
One drawing becomes the next: a plain sign changes its outline into another without a cut, and the name under it changes with it. There are eighteen signs, and any can become any other.

## Use when / Do not use when
**Use when**
- a thought turns into another: an idea, then its cost, then the time it takes
- as an `orb` beside a speaker, showing what they think of

**Do not use when**
- the sign must be a product or a logo
- the two things have nothing to do with each other: cut instead

## Params
| name | type | default | meaning |
|---|---|---|---|
| `signs` | string | none | what it is, one after another, each with its name if it needs one: `idea: An idea \| coin: It costs \| heart`, up to eight; the signs: idea, clock, coin, target, heart, star, house, shield, chat, lock, arrow, person, phone, page, cloud, gear, box, tick |
| `look` | enum(solid\|line\|orb) | `solid` | solid: a filled sign; line: its outline only; orb: the outline lit inside a disc, for a sign that floats beside a person |

Brand knobs: look (under `style.patterns["entrances/shape-morph"]`).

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
- Each sign is held; a change takes about 0.6 seconds however long the beat is.

## Provenance
original code; the idea follows Safiullah-Rahu/claude-video-skills (MIT), restated as a pure function of time in the brand's own roles. No code or art taken.

## Known limits
- The signs are drawn in the pattern; a new one is a ring of points in `SIGNS`.

## Library
- elements: icon, illustration
- behaviour: morph, transform
- style: geometric, minimal, playful
- purpose: transform, explain
- needs: script
- sound: pop-in
- settings: content=signs; look=look
