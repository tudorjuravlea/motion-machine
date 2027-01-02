# 3d/tablet

## Purpose
A tablet in real 3D rises into frame and turns, its screen playing a recording or showing a captured page, with every screen action carried over. It has a metal unibody, thin even bezels of black glass, a glossy screen that catches the light as it turns, a front camera in the top bezel, a top button and two volume keys, and one camera on the back; upright or on its side.

## Use when / Do not use when
**Use when**
- a hero moment for a tablet app or a page made for tablets: the tablet turns from edge-on to face the viewer
- a slow turntable while the screen scrolls or plays
- a showcase: the tablet shows its back, then makes a slow half-turn to face the viewer
- a wide screen on its side (`orientation: landscape`): a dashboard, a reading view, a video

**Do not use when**
- the screen must stay perfectly flat and sharp for reading (use a flat device)
- the product is a phone app (use `3d/phone`) or a desktop page (use `3d/laptop`)
- the scene is text-led; the 3D tablet is the scene's picture

## Params
| name | type | default | meaning |
|---|---|---|---|
| `move` | enum(hero|turntable|still|showcase) | `hero` | `hero` turns from edge-on to facing over the entrance, then sways slowly; `turntable` turns about 20° a second; `still` holds a slight angle; `showcase` starts with the back to the viewer and turns half a turn to face it over 3.2 s, then holds still. In a deck every rest faces the viewer |
| `orientation` | enum(portrait|landscape) | `portrait` | the tablet upright, a 3:4 screen, or on its side, 4:3: the slab is built that way (never a turned mesh) and the screen's picture takes those proportions; the front camera stays centred in the top bezel, the top button on the top edge and the volume keys on the right edge |
| `status` | enum(auto|true|false) | `auto` | the top bar drawn into the screen: `auto` shows it on a bare screen and a captured page (the page starts below it, as on a real screen) and leaves it to a recording or a still, which carry their own; its text goes dark or light with the content underneath |
| `statusTime` | string | `10:00` | the time in the top bar |
| `metal` | enum(aluminium|titanium) | `aluminium` | the body: satin aluminium in a neutral, faintly cool grey; or titanium, darker and faintly warm with a finer brushed sheen |
| `aa` | enum(auto|ssaa4|ssaa16|msaa|off) | `auto` | edge anti-aliasing. `ssaa4` and `ssaa16` render the frame 4 or 16 times, each shifted by sixteenths of a pixel, and average them: exact and the same on every machine (about 2.5 and 9 times the cost of `msaa` in software). `msaa` is the graphics card's multisampling, `off` leaves edges stepped. `auto` is `ssaa4` in an export, a stills run and a check, `msaa` in a preview |
| `glow` | number | `0.4` | the screen's glow, 0 to 1 (0 is off): the screen's bright picture blooms softly onto the bezel and the air around it, and never over the picture itself, which stays exact. Seen on a dark ground; on a light one it is a faint halation |
| `contact` | number | `0` | a contact shadow right under the device, 0 to 1 (0 is off, the default: the key light's soft long shadow on the floor is the only one): the device seen from under the floor as height above it, blurred twice, dark where it touches and a wide faint pool beyond; the key light's own shadow eases as it grows |
| `contactSoft` | number | `0.5` | how far the contact shadow spreads, 0 (tight) to 1 (wide) |
| `occlusion` | number | `0` | ambient occlusion (GTAO), 0 to 1 (0 is off): creases take a little shade. Costs about 100 ms a frame in software and can speckle a hard silhouette, so it is off unless a brand wants it |
| `reflection` | number | `0` | a mirror floor, 0 to 1 (0 is off): the device reflected in the floor, strongest at its foot, fading and softening away from it. Off by default: on a light ground the reflection of a light device is faint |
| `reflectSoft` | number | `0.5` | how soft the floor's reflection is, 0 (a mirror) to 1 (a polished table) |
| `studio` | enum(light|dark|brand) | `light` | the light the device is lit by: `light` is a white void with a few softboxes (rectangular lights for crisp highlights on glass and metal, strips mirrored in the metal); `dark` is a dark room; `brand` is the void tinted by the canvas role with the accent role as a rim |
| `dof` | number | `0` | depth of field, 0 to 1 (0 is off): what lies nearer or further than the device is blurred; the focus is set from the camera to the device at that instant, never found by looking at the picture |
| `tilt` | number | `0` | a tilt-shift blur, 0 to 1 (0 is off): the frame softens toward its top and bottom edges, the row through the device staying sharp |
| `brushed` | number | `0.35` | the brushed grain of the metal, 0 (smooth satin) to 1 (a strong streak along the grain); a physical material with anisotropy, no dearer to draw than the standard one here |
| `lightSweep` | number | `40` | how far the studio's reflections and softboxes turn across the device while it arrives, in degrees, 0 to 90 (0 is off): the highlights slide along the bevel and the glass during the move, the key light and its shadow stay put, and at rest they stand where the look has them, so a rest is unchanged |
| `asset` | beat field | none | a still, a recording folder (`mm media prep`) or a page folder (`mm capture site`) for the screen |
| `screen` | beat field | none | screen actions (`screen/scroll`, `play`, `swap`, `zoom-to`, `tap`) on the tablet's screen; tap rings are drawn into the glass |

Brand knobs: aa, glow, contact, contactSoft, occlusion, reflection, reflectSoft, studio, dof, tilt, brushed, lightSweep, metal, status

## Style variables consumed
- `--mm-device-body` (the camera block's glass; with the rim light, the metal's colour)
- `--mm-device-rim-light` (the metal body, rim and keys)
- `--mm-device-glass` (the front glass and bezel)
- `--mm-device-island` (the front camera)
- `--mm-device-lens`, `--mm-device-lens-ring` (camera lenses, front and back)
- `--mm-color-surface` (the screen behind its content)
- `--mm-color-accent` (tap rings)
- `--mm-font-text` (the status bar's words)
- `--mm-frame-h` (the hidden screen's size)

## Legibility and rest notes
- The top bar draws a tablet's status bar: the time on the left, network, signal and battery on the right, small as on a real tablet (its type about 1.5% of the screen's short side).
- Lit like a product shot: a studio of softbox strips mirrored in the metal as bright lines, a soft glow behind the device, and a sheen that sweeps the glass as it turns and rests just off the left edge, so the screen reads clean at rest.
- The camera frames the whole tablet in its slot in every format, with a little margin, upright or on its side.
- The pose is a pure function of p and of the seconds since the beat arrived; the renderer is cached per slot and holds no visible state, so the same t gives the same pixels after any seek.
- The screen texture is copied after the seek's decodes (`afterSettle`), from the live boxes of a hidden 2D screen the screen fold drives, so it always shows the frame for t.
- The top bar's words (time, network) are drawn into the screen texture and declared (`canvasText: true`): device chrome, never the scene's message.
- The canvas is declared media: the gate's pixel rules mask it, and text on its screen is not read.

## Provenance
three.js (mrdoob/three.js), MIT: the vendored library, its RoundedBoxGeometry addon and the post-processing addons (composer, supersampling, bloom, occlusion, output pass, reflector, rectangular lights) ported from r187 (runtime/vendor/three/0.170.0, see NOTICE); the tablet, its pose and the screen copy are original.

## Known limits
- No `cross` and no `drawn` move (those are the phone's).
- Each orientation is its own build: the keys sit on the top and right edges either way, as on two different tablets, not one tablet turned.
- Rendered in software (SwiftShader): slower than the flat devices to export. The default `ssaa4` draws the frame four times.
- The mirror floor shows a hard vertical cut at the edge of its reflection on some poses (seen on a dark ground); it is off by default.
- Screen overlays other than tap rings (callouts) are not drawn into the glass yet.
- One tablet per slot, drawn in code only (no frame image).

## Library
- elements: interface, image
- behaviour: 3d-rotation, slide, floating
- style: premium, skeuomorphic, corporate
- purpose: introduce
- needs: 3d
- sound: whoosh, slide
- settings: content=statusTime,asset,screen; movement=move; look=orientation,status,metal,aa,glow,contact,contactSoft,occlusion,reflection,reflectSoft,studio,dof,tilt,brushed,lightSweep
