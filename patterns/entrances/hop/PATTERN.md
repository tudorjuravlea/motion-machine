# entrances/hop

## Purpose
Brings a short line in letter by letter, each crouching, jumping and landing with a small squash.

## Use when / Do not use when
**Use when**
- a cheerful title or invitation of one to five words
- a moment that should feel like a group joining in

**Do not use when**
- for long sentences: the hops overlap into a blur
- for a serious or quiet message

## Params
| name | type | default | meaning |
|---|---|---|---|
| `seconds` | number | 2.2 | length of the whole line of hops in seconds (0.8 to 6) |
| `height` | number | 0.55 | how high a letter jumps, in letter heights (0.1 to 1.2) |
| `finale` | number | 2 | how many times higher the last letter jumps (1 to 3) |
| `squash` | number | 1 | how much a letter crouches and squashes, 0 (stiff) to 2 |
| `shadow` | number | 0.6 | strength of the shadow under a jumping letter, 0 (none) to 1 |

## Style variables consumed
- `--mm-color-ink` for the shadow
- the slot's own type and colours

## Legibility and rest notes
At p = 1 the slot is its plain text, untouched. Each moving letter stands exactly where the plain line sets it, kerning included.

## Provenance
original: a line of letters hopping in turn, like children; our own timing, shapes and shadow

## Known limits
- the jump rises above the line: a high finale can pass over an element just above
- underlines or painted boxes around words stay hidden until the end

## Library
- elements: heading, word, character
- behaviour: bounce, stagger, scale, text-splitting
- style: playful, organic
- purpose: introduce, celebrate
- needs: text
- sound: pop-in
- settings: timing=seconds; movement=height,finale; physics=squash; look=shadow
