# text/translation

## Purpose
Sets a line and its translation, and threads each word to the word that answers it.

## Use when / Do not use when
**Use when**
- a language point: how the order or the count of words differs
- a bilingual line whose two halves should be read together

**Do not use when**
- only the translation matters: set it as a plain caption
- more than about eight words a line: the threads become a net

## Params
| name | type | default | meaning |
|---|---|---|---|
| `pairs` | string |  | which word answers which, counted from 1, e.g. "1-2, 2-1, 3-3+4"; empty pairs them in order |
| `each` | number | 0.45 | seconds each thread takes its turn (0.15 to 1.5) |
| `gap` | number | 1.3 | room for the threads between the lines, in type sizes (0.6 to 3) |
| `size` | number | 0.66 | the translation's size against the line's (0.4 to 1) |
| `thread` | enum(accent\|ink\|muted) | accent | the colour of the threads and of a word as its thread arrives |
| `layout` | enum(auto\|rows\|columns) | auto | one line under the other, two columns side by side, or columns only when a line is too long |

## Style variables consumed
- `--mm-color-accent`, `--mm-color-ink`, `--mm-color-muted`, `--mm-color-canvas`
- `--mm-font-text`, `--mm-weight-text`, `--mm-tracking-text`, `--mm-align`

## Legibility and rest notes
The beat's text is "line | translation". At rest both lines are whole words in natural kerning with every thread drawn and faded to a trace (words answering together share a bracket); lines are shrunk to one row each, and turned into two columns when that would take them much under three fifths of their size. The translation is the size param times the line, so keep it well above the brand's floor.

## Provenance
original: threads from each word of a line to its counterpart in another language; our own drawing

## Known limits
- The line must hold no "|" of its own; without one there is no translation and no thread.
- A bracket spans everything between its first and last word, so words of one group should stand together.
- Many crossings are hard to follow.

## Library
- elements: heading, paragraph, word, line
- behaviour: stroke-drawing, reveal, stagger
- style: editorial, minimal, geometric
- purpose: explain, guide
- needs: text
- sound: tap
- settings: content=pairs; timing=each; movement=gap,layout; look=size,thread
