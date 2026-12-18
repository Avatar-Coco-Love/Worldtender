# Camera, controls and UI

## Camera (Confirmed, D-038, D-055; supersedes D-004's fixed angle)
- **Isometric-style** default view when zoomed out. **Zooming in** swings the camera down to a low close view
  behind the character with perspective and horizon (D-055). Built (PR 11): one perspective camera, 20° lens and ~35° down when far,
  60° lens and ~13° down 12 m behind the explorer when close; tuning in `src/render/camera-rig.ts`. Look: realistic and smooth (D-054).
- **Spin 360°**: one-finger drag on the right half (D-102, Build 42) or two-finger twist on phone; right-drag or Q/E
  on PC. **Smooth zoom**: pinch / mouse wheel. A quick release flings the spin a little (not with reduced motion).
- **Tilt 15°–85°** (Build 42, D-107; was 30°–60°): one-finger drag up/down, two-finger drag, right-drag, R/F. Closer in,
  the tilt keeps its place in the range around that zoom's own angle (never lower). Built first in PR 18 (D-067):
  one two-finger gesture locks to pinch, twist or tilt; Q/E spin, R/F tilt, Home or Overview (View card) resets. Never so flat that the
  ground, paths or HUD are hidden. A **reset view** button (and Home key) returns to the default.
- **No first-person view** (D-039). Zoomed all the way in, the camera drops to a low angle just behind the player.
- Inside the base, the **cutaway** shows the player's floor (D-040, `building.md`).
- Portrait first, since one-handed phone play matters. Landscape is supported.
- **Next (Confirmed, owner, D-119; 2026-12-17):** the owner picked all four, to work together: **follow behind me**
  (the view turns to stay behind the explorer as it walks; a drag still turns it, and following resumes after a
  pause), **view preset buttons** (a few one-tap views, e.g. close behind, overview, top-down), a **camera settings
  panel** (follow on/off, speeds, invert) and **auto-zoom indoors** (closer inside a base, back out on leaving).
  Slice 1 (Build 51): follow + presets. Slice 2: panel + indoor zoom. Details Claude-led, listed in each PR.
- **Built in Build 51 (D-121):** follow behind me (`render/camera-follow.ts`, numbers in `CAMERA.behind`): after
  0.6 s of walking the spin eases behind the averaged travel direction, past a 12° dead zone; a turn by hand pauses
  it for 2.5 s of walking; off in build mode; slower with reduced motion. The stick and WASD walk by `walkForward`:
  the camera's facing less follow's own turns while they are held, and follow turns for them only within 60° of
  ahead. Presets (`camera-presets.ts`, `CAMERA.presets`): the needle button is now **View** and opens a 2 × 2 card
  beside it: Overview (= Reset and Home, zoom too), Close, Top-down, Follow me (switch). Keys 1, 2, 3, V. Settings
  object `wt.camera` (`{ follow }`); slice 2's panel edits it. Findings 2–4 done; finding 1 is in Debt.
- **Built in Build 54 (D-127):** the camera panel (`ui/camera-panel.ts`): View card → **Settings** (key C):
  Follow behind me, Follow speed and Turn speed (Slow, Normal, Fast; `CAMERA.speeds`), Invert sideways / up-down
  drag, Zoom in indoors; stored in `wt.camera` (`render/camera-settings.ts`). Auto-zoom indoors
  (`camera-indoor.ts`, `CAMERA.indoor`): 0.3 s inside a finished piece eases in to zoom ≥ 0.6; 0.4 s outside gives
  the old zoom back, unless the player zoomed or picked a view inside; off in build mode.
- **Audit 50 findings for Build 51** (Proposed): (1) Outside beside a base, the close view can hide the explorer
  behind it: the cutaway fades only the base you stand in, and the camera can sit inside another piece (`groundLift`
  knows only the terrain). Following behind makes this common (walk away from a base and it is between you and the
  camera): fade the pieces on the sight line, or pull the camera in. (2) The stick and WASD walk relative to the
  camera and re-send each frame: if the view turns to follow while the stick is held sideways, the explorer walks
  in circles. Follow only while walking roughly forward, or hold the walk's ground direction while a stick or key
  is held. (3) Reset turns back spin and tilt but not zoom; a preset should set all three, and Reset = the default
  preset. (4) The tap snap is measured on the ground where the tap lands, so a top-down preset needs no change.

## Touch (Confirmed)
- Tap the ground to walk there. An optional on-screen joystick covers fine movement.
- **Split screen** (D-102, owner; built in Build 43, D-108): a one-finger drag on the left half walks like a stick
  that appears under the thumb (past a tap's 12 px; screen-up = the camera's facing, full speed); the right half
  turns the view; a quick tap still walks. The **Walk** button (view controls) picks: stick left + tap (default),
  stick right + tap, tap only, stick only. A second finger before the stick walks makes a pinch or twist; while it
  walks, the other thumb turns the view. Build mode: no stick, a drag anywhere turns the view.
- Tap a resource to walk over and gather it automatically.
- **Forgiving taps and the action button** (D-118, owner; Build 49): a tap within 44 CSS px (mouse 22) of the
  ladder, a doorway or a resource goes to it, nearest first, but never more than 1.2 m of ground away (D-120, Audit 50:
  zoomed out 44 px was ~5 m); a tap on a base's wall or roof from outside walks in; inside, a tap meets the floor.
  By the ladder or a door a bottom-centre button says Climb / Climb down / Enter / Exit (key Enter). `data/touch.json`.
- **Build** button opens a grid overlay: tap a tile, pick a blueprint, tap again to confirm. Drag to move a building.
- **Placing** (D-104, owner; built in Build 44, D-109): drag the ghost with one finger (it keeps its grab point and
  snaps to an opening it nears); with that finger down, a second finger's twist turns it 90° per 40°; ⟳ or T turns
  clockwise on screen, Shift+T back; a pinch stays the camera's zoom. Mouse: left-drag the ghost; keys: arrows move it.
- One-tap shortcuts for the pack, the map, and the current stage goals.

## PC (Confirmed, D-026: full parity)
- Click to move and gather; WASD/arrows optional for movement; wheel zoom; right-drag or Q/E to spin.
- Keys for Build, Pack, Map, Goals, Journal, Pulse, Photo mode, Pause (Proposed: B, I, M, G, J, Space, P, Esc).
- Every action reachable by touch, mouse and keyboard.

## HUD (Proposed)
- Always visible: suit charge, food, water, health (four separate meters, D-016), and a small day/night clock.
  Meter strip layout: `survival.md` Build 38 (D-096). Hidden in a free build world.
- Goals panel (one tap): the three restoration meters with the next stage's thresholds.
- Warnings: flood steps, events and storms appear as a short banner plus a map marker.
- HTML/CSS overlay on top of the 3D view. Touch targets ≥ 44 px.

## Accessibility (Confirmed, D-025)
Colourblind-safe palette (never colour alone), reduced motion, text size, adjustable game speed.

## Photo mode (Confirmed, D-025)
Hide the HUD, pan and zoom, a few framing options, save or share a picture of your restored world.

## Settings (Proposed)
Sound and music volume, text size, reduced motion, game speed, joystick on/off, left/right-handed layout, telemetry opt-out.
