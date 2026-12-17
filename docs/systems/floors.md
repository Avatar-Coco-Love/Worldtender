# Stacked floors (M3 step 5; D-085, Proposed)

Mechanics are Shared; the owner said "I will take all of your recommendations for now" (2026-12-15), so Claude
picked the recommended option for each and logged the rest as not taken in D-085. Looks are Claude-led; names are
working names (Q-009). Builds on `build-mode.md` (pieces, openings, links, cutaway).

**Plays as:** put a second room on top of your shelter, climb a ladder to it, look out through a window.

## Rules (Proposed)
- **Levels:** ground (0) and one upper floor (1) in M3. `Building.level` (0 by default, so old states and tests
  read as ground). Upper floors sit at the lower piece's floor height plus its wall height.
- **Support:** an upper piece's whole footprint must lie on finished ground-level pieces of **one link**. Refused
  otherwise: "Needs a finished room under it". Openings on the upper level join upper pieces the same way as below.
- **Link and power:** an upper piece joins the link of what it stands on (power and storage shared, no cable).
- **Locks:** a piece with something on top cannot be moved or taken down: "Something stands on it".
- **Ladder part (2 metal):** like the door, a part: tap a free floor tile inside a finished ground room that has
  a room above it. It joins the two floors at that tile; the explorer walks onto it and climbs (about 1 s).
- **Walking:** the sim keeps one wall mask per level; a player has a `level`. Pathing stays on the player's level
  and changes level only on a ladder tile.
- **View:** the cutaway follows the explorer's level: on the ground floor inside, the floor above fades with the
  roof; upstairs, the upper roof fades. Build mode has a floor switch, two buttons "Ground" and "Upper" (≥ 44 px,
  above the Build button, keys PageUp / PageDown), that shows and edits one level; the other level dims.
- **Window part (2 stone):** goes in a plain wall side of a finished piece (not an opening). Looks only until M4
  adds daylight and comfort. Take-down refunds it with the piece.

## Slices (each one playable)
- **5a, Build 32 (built, D-087):** `Building.level`, support and locks in `sim/build.ts`; the floor switch in build mode; upper
  pieces drawn on top (walls, roof, lamp, link power). The explorer stays on the ground (no ladder yet): the upper
  floor can be built, seen, moved and taken down. Tests: support refused / allowed, locks, link shared, old states.
- **5b, Build 33 (built, D-088):** the ladder part, `Player.level`, per-level walls and pathing, the climb, cutaway by level.
- **5c, Build 34 (built, D-089):** the window part (wall-side parts, refund, a see-through pane). Step 5 is done.

## As built in 5a (D-087, Proposed)
Upper pieces stand on the wall tops below (no foundation) and come without doors; the room below hides its roof
and hangs its lamp outside, under the floor above. The switch opens on Ground; the floor not shown dims to 28 %.
Upstairs, taps land on a flat plane at the nearest base's wall tops. Walls and pathing are the ground's only.

## As built in 5b (D-088, Proposed)
The ladder belongs to its ground room (one a room) and joins the floors only while a finished room is over its
tile. A tap on a shown upper floor walks there by the ladder; a tap on the ladder climbs it; keys climb on stepping
onto it. Build 49 (D-118): a tap near the ladder snaps to it, and the action button says Climb
(upstairs Climb down). The climb is 1 s standing still. A floor taken away puts anyone on it back on the ground.

## As built in 5c (D-089, Proposed)
A window is kept on its piece like an opening (a side and the tile along it), so it moves and turns with it. Any
finished piece on either floor takes one, corridors too, but not in an opening or a side facing another piece. A
tap picks the wall sides of that tile; the turn button steps through them. The build tray now scrolls sideways.

## Not in step 5
Three or more levels; stairs pieces; lifts; balconies and roofs you can walk on; floors over water (M5 floods).
