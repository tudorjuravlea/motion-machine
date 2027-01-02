# 3d/object

## Purpose
A thing of your own in real 3D: a `.glb` file stands on the stage, lit like a product photograph, and turns. The file comes from a modelling program, or from a picture: one thing taken out of a photograph (`mm gen image --look object-alone`) and made into a model by a picture-to-3D tool.

## Use when / Do not use when
**Use when**
- the product is an object (a bottle, a shoe, a machine) and one photograph is not enough
- the viewer should see it from more than one side while a line is said about it

**Do not use when**
- the product is an app: use `3d/phone`, `3d/laptop` or `3d/tablet`
- you have only a picture and no model: use `3d/point-cloud`, or a cut-out on the stage
- the thing carries small print that must be read: show the photograph

## Params
| name | type | default | meaning |
|---|---|---|---|
| `model` | string | none | the object: a `.glb` file under `assets/` |
| `move` | enum(hero\|turntable\|still\|showcase) | `hero` | `hero` turns in to face the viewer and sways; `turntable` turns slowly the whole time; `still` holds a slight angle; `showcase` starts with the back to the viewer and turns to face it, then holds. In a deck every rest faces the viewer |
| `face` | number | `0` | degrees to turn the object in its file so that its front is the front, -180 to 180 |
| `tip` | number | `8` | how far the camera looks down on it, in degrees, 0 to 40 |
| `size` | number | `0.82` | how much of the slot it fills, 0.3 to 1 |
| `glow` | number | `0` | a glow round the brightest parts, 0 to 1 (0 is off)  |
| `aa` | enum(auto|ssaa4|ssaa16|msaa|off) | `auto` | edge anti-aliasing. `ssaa4` and `ssaa16` render the frame 4 or 16 times, each shifted by sixteenths of a pixel, and average them: exact and the same on every machine (about 2.5 and 9 times the cost of `msaa` in software). `msaa` is the graphics card's multisampling, `off` leaves edges stepped. `auto` is `ssaa4` in an export, a stills run and a check, `msaa` in a preview |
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

Brand knobs: tip, size, aa, glow, contact, contactSoft, occlusion, reflection, reflectSoft, studio, dof, tilt, brushed, lightSweep

## Style variables consumed
- `--mm-color-canvas`, `--mm-color-accent` (only with `studio: brand`: the room's tint and the light at the edge)

## Legibility and rest notes
- The object keeps the colours and materials in its file; the brand sets the ground it stands on and the light.
- It is scaled so that its height, or its width at its widest turn, fills the slot, whatever the units in the file; it stands on the floor with one soft shadow.
- The pose is a pure function of p and of the seconds since the beat arrived; the file is read once, before the frame is drawn.
- The canvas is declared media: the gate's pixel rules mask it.

## Provenance
three.js (mrdoob/three.js), MIT: the vendored library (runtime/vendor/three/0.170.0, see NOTICE). The file reader, the pose and the demo's mug are original.

## Known limits
- One `.glb` with everything inside it. Files packed with a compression that needs a decoder (Draco, Meshopt, KTX2) are refused with a line that says so.
- A still object: bones, shape changes and animations in the file are not played.
- Above 400,000 triangles each frame takes seconds; it says so.
- Not tried: a model made by a picture-to-3D service, a one-file page.

## Library
- elements: shape, illustration
- behaviour: 3d-rotation, floating
- style: premium, skeuomorphic
- purpose: introduce, atmosphere
- needs: 3d
- sound: whoosh
- settings: content=model; movement=move,face,tip; look=size,aa,glow,contact,contactSoft,occlusion,reflection,reflectSoft,studio,dof,tilt,brushed,lightSweep
