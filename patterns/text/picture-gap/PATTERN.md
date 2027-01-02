# text/picture-gap

## Purpose
Sets a sentence, then opens it between two words and unrolls a picture in the gap.

## Use when / Do not use when
**Use when**
- one picture belongs in the middle of the thought, not under it
- a short headline names a thing that can be shown

**Do not use when**
- the picture must be studied: it stands only about a line tall
- a long paragraph

## Params
| name | type | default | meaning |
|---|---|---|---|
| `between` | string |  | the two words the gap opens between, e.g. "see idea"; one word opens after it; empty is the middle |
| `width` | number | 1.9 | how wide the picture is, in type sizes (0.8 to 5) |
| `height` | number | 0.86 | how tall the picture is, in type sizes (0.6 to 1.8) |
| `plate` | enum(accent\|surface\|ink) | accent | the colour of the plate when there is no picture |
| `curl` | boolean | true | a rolled edge leads the picture as it unrolls |

## Style variables consumed
- `--mm-color-accent`, `--mm-color-surface`, `--mm-color-ink`, `--mm-color-canvas`
- `--mm-radius-2`
- the module's `dur` (2.4 s; a beat's `params.dur` wins)

## Legibility and rest notes
At rest the words are plain inline text, kerned and wrapped by the browser, with the picture as one box between two of them. The picture is the beat's `asset`, cropped to fill the box; with none, the plate shows. Case and punctuation are ignored when the two words are matched.

## Provenance
original: a sentence parting to let a picture unroll between two words; our own drawing

## Known limits
- The sentence is broken into lines as the parted one needs from the start, so it can wrap one line earlier than the plain sentence would.
- The picture is cropped to the box's shape.

## Library
- elements: heading, image
- behaviour: reveal, slide, masking
- style: editorial, playful, premium
- purpose: introduce, explain
- needs: text
- sound: whoosh
- settings: content=between; movement=width,height; look=plate,curl
