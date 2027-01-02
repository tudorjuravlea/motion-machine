# entrances/iso-machine

## Purpose
A machine that really works, seen from the corner, in four tones: things come in, are worked on, go out, and one part at a time is lit and comes nearer while the voice names it.

## Use when / Do not use when
**Use when**
- a process has the shape of a machine (something comes in, something is done to it, something comes out) and the film names its parts
- several scenes in a row stay on the same machine: the light and the view move from part to part, the machine never stops
- a quiet engineered look is wanted (`layouts/machine`)

**Do not use when**
- the real machine or product must be recognised: show it (`entrances/engrave`, `3d/object`, a picture)
- the steps have names but no working parts: use `layouts/step`
- exact sizes or a technical drawing are needed

## Params
| name | type | default | meaning |
|---|---|---|---|
| `kind` | enum(press\|sorter\|coffee) | `press` | which machine: a stamping press on a belt, a belt that sorts round from square, a coffee machine |
| `lit` | enum(none\|feed\|work\|drive\|out) | `none` | the part in the accent: where things come in, where the work is done, the wheel that drives it, where things come out |
| `from` | enum(build\|none\|feed\|work\|drive\|out) | `build` | where the view and the light come from: `build` puts the machine together piece by piece, `none` starts from the whole of it, a part starts from that part (give the `lit` of the scene before) |
| `near` | number | `1.28` | how close the view comes to the lit part, 1 (the whole machine stays) to 2.5 |
| `period` | number | `2.4` | seconds of one working cycle, 1 to 8 |

Brand knobs: near, period (under `style.patterns["entrances/iso-machine"]`).

## Style variables consumed
- `--mm-color-accent`
- `--mm-color-ink`
- `--mm-color-surface`

## Legibility and rest notes
- The cycle runs on the piece's time, so a cut to the next scene does not restart it; keep `kind` and `period` the same from scene to scene.
- At p = 1 the view stands still and only the machine moves, inside the slot. In a deck it stands at one instant of its cycle.
- The tones are shares of ink over the surface colour: top, left and right faces, and openings. What the machine handles is ink, so the accent means only "this part".

## Provenance
original

## Known limits
- Three machines. Another one is a list of boxes, cylinders and wheels in `machines.js`, each with the part it belongs to.
- Solids may touch but not cross each other: what is in front is worked out from where each one ends.
- No words on the machine: the layout names the part.

## Library
- elements: illustration
- behaviour: camera-movement, transform, glow
- style: geometric, corporate, digital
- purpose: explain, guide
- needs: none
- sound: step
- settings: content=kind,lit; movement=from,near; timing=period
