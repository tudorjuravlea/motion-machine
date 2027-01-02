# devices/phone-os

## Purpose
The generic handset of `devices/phone` showing the phone's own screens, drawn from simple shapes: the lock screen, the home screen with the brand's own app among the icons, a settings list, a notification; one action a beat, a tap ring landing before anything changes.

## Use when / Do not use when
**Use when**
- an instructional film about the phone itself: where the brand's icon is, how to move it to the dock, which settings to open, which toggle to turn on
- the `phone` slot of `layouts/phone-side`, one step a scene, the handset staying where it is across the cuts

**Do not use when**
- the app's own screens are the subject (a recording on `devices/phone` with `screen/` actions, or a `ui/` story)
- a real operating system must be shown exactly: this one only suggests rows, toggles, a grid and a dock

## Params
| name | type | default | meaning |
|---|---|---|---|
| `screen` | enum(lock\|home\|settings) | `home` | the system screen shown: the lock screen with the time, the home screen of icons and a dock, or a settings list |
| `action` | enum(none\|wake\|unlock\|banner\|find\|lift\|move\|badge\|push\|toggle) | `none` | the one thing that happens: wake (the dark glass lights and the time rises), unlock (a swipe up lifts the lock screen off the home screen), banner (a notification drops from the top, or onto the lock screen), find (the ring presses the brand's icon while the others dim), lift (a long press: the icon lifts, the icons wiggle and end still), move (the icon is carried to the dock and the grid closes the gap), badge (a count pops on the icon), push (a row is tapped and the next list slides in from the right), toggle (a switch flips) |
| `rise` | boolean | false | the handset first rises with `devices/phone`'s own entrance; the opening scene only, so the phone stays put across the steps |
| `app` | string | `Your app` | the brand's app: its label on the home screen, its row in a list, the banner's title |
| `mark` | string | (empty) | one or two letters on the brand's icon; empty draws a ring and a dot |
| `place` | number | 7 | the brand's icon's place in the home grid, 1-based, row by row |
| `docked` | boolean | false | the brand's icon already sits in the dock (the result of a move) |
| `badge` | string | (empty) | a count on the brand's icon; `badge` pops it, other actions show it as it is |
| `title` | string | `Settings` | the settings list's title |
| `back` | string | (empty) | the list one level up, written as the back link over the title |
| `rows` | string | `Notifications\|Sounds\|Display\|Privacy\|Battery` | the list's rows split on `\|`: `Label` has a chevron, `Label:on` or `Label:off` a toggle; a row named as `app` wears the brand's icon |
| `tap` | number | 1 | push and toggle: the row touched, 1-based |
| `next` | string | (empty) | push: the title of the list that slides in; empty uses the tapped row |
| `nextRows` | string | (empty) | push: the rows of the list that slides in, as `rows` |
| `note` | string | (empty) | the banner's line under the app's name; on the lock screen it stays as a notification |
| `time` | string | `10:00` | the time on the lock screen and in the status bar |
| `columns` | number | 4 | the home grid's columns: 3, 4 or 5 |
| `corner` | number | 0.26 | the icons' corner radius as a share of their side, 0.1 (squarer) to 0.5 (round) |
| `wallpaper` | enum(blobs\|plain) | `blobs` | the lock and home wallpaper: two soft blobs of the accent and the muted role over the ink role, or the ink role alone |
| `model` | enum(island\|punch\|notch\|plain) | `island` | `devices/phone`'s cutout |
| `status` | enum(auto\|true\|false) | `auto` | `devices/phone`'s status bar |
| `size` | enum(regular\|large) | `large` | `devices/phone`'s height where the layout gives it none |
| `frame` | string | (empty) | `devices/phone`'s own frame image (`assets/frames/<n>`); the screens draw inside its hole |

Brand knobs: `corner`, `columns`, `wallpaper`, `model` and `mark` (`style.patterns["devices/phone-os"] = { "corner": 0.5, "columns": 5, "wallpaper": "plain", "model": "punch", "mark": "Y" }`); where the step card stands is `layouts/phone-side`'s `card`.

## Style variables consumed
- everything `devices/phone` consumes (its stylesheet is imported)
- `--mm-color-ink` (the wallpaper), `--mm-color-accent` (the brand's icon, the toggle on, the ring, the back link), `--mm-color-accentInk`, `--mm-color-muted`, `--mm-color-surface` (the lists, the banner), `--mm-color-surfaceInk`, `--mm-color-line` (hairlines, the toggle off), `--mm-color-canvas` (the time and labels on the wallpaper)
- `--mm-device-glass` (the screen before it wakes)
- `--mm-font-display`, `--mm-font-text`, `--mm-weight-display`, `--mm-weight-text`, `--mm-tracking-display`
- `--mm-size-body`, `--mm-size-micro`, `--mm-frame-h`

## Legibility and rest notes
- Every word on the screen is at the format's body size (rows, titles, the banner) or at the micro size (the brand's label, the back link, the badge, the mark, the status bar); give it a tall handset: 0.7 of the frame height or more.
- The tap ring arrives a quarter second before the touch, presses, and ripples away after the finger lifts; nothing on the screen changes before the press.
- The wiggle rises over 0.15 s after the long press and dies to exactly nothing before the beat ends: at p = 1 every icon is level and still, the toggle at its new side, the pushed list alone, the banner in place.
- Every colour is a palette role, or one role mixed with transparent; the blobs are gradients over the ink role.
- The icons are abstract: six simple glyphs on tiles in four roles; only the brand's own is the accent.

## Provenance
original

## Known limits
- The brand's label on the home screen is one short line at the micro size: about ten characters fit a 16x9 frame.
- A row's label is one line at the body size: in 1x1 and 16x9 about nine characters fit beside a toggle, longer ones end in an ellipsis.
- A list shows what fits: about eight rows in 9x16, six in 16x9; longer lists are cut at the foot of the screen.
- The dock holds four places; a move always goes to its last one.
- With `frame`, the screens fill the frame's measured hole; a frame whose hole is not upright and rounded shows the corners square.

## Library
- elements: interface, icon, button
- behaviour: slide, ripple, scale
- style: skeuomorphic, digital
- purpose: explain, guide
- needs: none
- sound: tap, toggle-on
- settings: content=screen,action,app,mark,docked,badge,title,back,rows,tap,next,nextRows,note,time,frame; movement=rise,place; look=columns,corner,wallpaper,model,status,size
