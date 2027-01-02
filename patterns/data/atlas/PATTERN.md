# data/atlas

## Purpose
A map that tells a story: the view flies in, places light up in turn, a route is drawn between them, an area is shaded, or a sweep finds them.

## Use when / Do not use when
**Use when**
- where something happens is the point
- a journey, a supply line, a spread from place to place

**Do not use when**
- borders matter: the map has land and sea, no countries
- a street or a town: the outline is good to about twelve degrees across

## Params
| name | type | default | meaning |
|---|---|---|---|
| `places` | string | none | the places in the order they are told: `Lisbon: -9.1, 38.7 \| Rio: -43.2, -22.9` (longitude, latitude), up to eight |
| `view` | string | none | where the view ends: `longitude, latitude, degrees across` (12 to 360); empty holds every place |
| `from` | string | none | where the view starts, written the same way; empty starts on the final view |
| `route` | enum(none\|line\|arc) | `none` | the way from each place to the next |
| `area` | string | none | a shaded area: longitude and latitude pairs round its edge |
| `look` | enum(map\|radar) | `map` | map: land on a plain sea; radar: thin outlines, rings and one sweep that finds the places |
| `pick` | number | `0` | the place in the accent with the larger name, counted from 1; 0 is the last |
| `full` | boolean | `false` | the map fills the frame to its edges (`layouts/drawing` stands the words on it) |

Brand knobs: look, route, full (under `style.patterns["data/atlas"]`).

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
- Check every longitude and latitude against a source: the map shows what it is told.
- At p = 1 the view, the route and the sweep are still.

## Provenance
original; the land is Natural Earth's (public domain), see `runtime/kit/land.js` and PROVENANCE.md

## Known limits
- The Mercator projection makes land near the poles look too large; it stops at 80 degrees, and Antarctica is not drawn.
- A route does not cross the edge of the map at 180 degrees.
- The land is Natural Earth's, which is in the public domain.

## Library
- elements: chart, illustration
- behaviour: camera-movement, stroke-drawing, ripple, reveal
- style: editorial, geometric, digital
- purpose: explain, guide, introduce
- needs: series
- sound: whoosh, tick
- settings: content=places,area,pick; movement=view,from; look=route,look,full
