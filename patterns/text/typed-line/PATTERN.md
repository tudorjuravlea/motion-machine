# text/typed-line

## Purpose
A line typed by a person: the keys land at an uneven, seeded pace under a block cursor that waits where the next line will begin.

## Use when / Do not use when
**Use when**
- a command or a query typed in a terminal window (`layouts/terminal`), where the hesitation is what makes it read as typing
- a short mono line, up to about thirty keys

**Do not use when**
- a line to be read at a glance: the end is not there until the end (use `entrances/words`)
- an even, mechanical typing (set `pace: even`, or use `entrances/typewriter`)
- text that arrives with the voice: nothing here follows the voice

## Params
| name | type | default | meaning |
|---|---|---|---|
| `cursor` | enum(block\|none) | `block` | `block`: a block cursor at the typing position, waiting there after the line is typed; `none`: no cursor |
| `pace` | enum(even\|human) | `human` | `human`: uneven, seeded by the line (a gap after a word, a hesitation now and then; the first two keys are down from the first frame); `even`: every key the same |
| `end` | enum(solid\|blink) | `solid` | the cursor on the last line of the layout once typed: solid, or blinking until the scene ends |
| `kind` | enum(command\|output\|ok\|error) | `command` | `command`: typed key by key over `dur`; the others are an answer, shown whole, with no cursor |
| `blink` | number | 1 | seconds a waiting cursor takes for one on-off, 0.6 to 2; 0 keeps it solid |

The typing takes the beat's own duration (`params.dur`, a role or seconds); the seed decides only where the time goes. Brand knobs: pace, cursor, blink (`style.patterns["text/typed-line"] = { cursor: "none" }`)

## Style variables consumed
- the slot's own colour (`currentColor`) for the cursor and its size
- `--mm-font-mono`, `--mm-weight-mono`, `--mm-tracking-mono`: typed text is always in the mono face
- duration role `hold`, or the beat's `dur`, is the whole typing time

## Legibility and rest notes
- The keys not yet typed stay in the flow, hidden, so the line never wraps differently as it grows.
- The pace is seeded by the line itself: the same line types the same way at every seek, whatever order the instants are drawn in.
- After the line is typed the cursor waits at its end, blinking on the film's clock, until the next line of the layout has arrived; on the last line it stays, solid. At rest the plain text stays, with the solid cursor only on the last line.
- The first two keys are down from the first frame, so a scene that opens on a command never opens empty.

## Provenance
original: our own design, no source.

## Known limits
- With `cue` `key-desktop`, `key-phone` or `key` a command is heard key by key, each key where the line shows it; any other cue, and an answer (`kind` ok, error or output), sounds once.
- The typing time is the beat's, not the line's length: give a longer command a longer `dur`, about a tenth of a second a key.
- The next line is found as the next slot of the layout with a time of arrival; a layout that does not put its lines in order has no waiting cursor.
- Surrogate pairs and combining marks type as one key each only when they are one code point.

## Library
- elements: paragraph, word
- behaviour: typewriter, reveal
- style: digital, retro, minimal
- purpose: explain, introduce
- needs: text
- sound: key-desktop, key
- settings: content=kind; timing=pace,blink; look=cursor,end
