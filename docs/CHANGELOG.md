# Changelog (player-facing; newest first)

## 0.4.42 (2026-12-16)
- **Turn the camera all the way round.** On a phone, drag one finger on the right side of the screen: sideways
  turns the view (as far as you like, a full circle and more), up and down tilts it. A quick tap still walks there.
  Until the walking joystick arrives, the left side turns the view too. Let go mid-swipe and it glides a little.
- **Much wider tilt:** from low, almost along the ground, to nearly straight down, and now in the close view
  behind the explorer too, not just when zoomed out. The compass button (or Home) still brings the view back.
- On a computer, drag with the right mouse button to turn and tilt at once (Shift still tilts only); Q/E and R/F
  reach the new range. In build mode a drag that starts on a building still moves the building.

## 0.4.41 (2026-12-16)
- **Better walking.** Tap ahead of the explorer and it goes straight there: no more turning round and wandering
  off first. A tap just past the top of a steep step stops at its foot instead of walking a long way round, and a
  tap in deep water stops on the near bank, not the far one. Open ground is always walked in a straight line.
- Fixed: with the camera right beside a plant or rock off screen, every tap went to gather it instead of walking.
- **Twice as fast** while the game is in development. In the dev tools (Map tab) a **Walk speed** slider tries
  other speeds (0.5× to 5×).

## 0.4.40 (2026-12-16)
- Opening build mode no longer stops a walk you tapped: the explorer keeps walking to a site, a resource or a
  spot while you plan. Only a held walk key stops.
- Holding B or N on a keyboard acts once (it used to flicker build mode, or build a Random base per key repeat).

## 0.4.39 (2026-12-16)
- **Beacons.** A new card in Build: the **Beacon** (working name), a small mast with a soft teal light that slowly
  pulses. It costs 3 metal and 2 fibre, fits on one tile and needs no power: it has its own cell. Within 10 m of a
  finished beacon your suit charges, so you can build one far from base and range further.
- Fields show as faint teal rings on the ground (round each beacon and each powered base) while you are in build
  mode or your suit charge is low, so you can see where to head.

## 0.4.38 (2026-12-16)
- **Survival begins: suit charge.** A small strip of four meters sits at the top left: suit charge (bolt, S),
  water (drop, W), food (bowl, F) and health (cross, H). Only the suit charge is live: it runs down while you are
  away from base and fills up again within 8 m of a powered base. Low, its bar pulses and a note says to head back;
  empty, you walk slower (it never ends your game). Tap the strip to see the numbers. Water, food and health come
  in later updates. Free build has no meters.

## 0.3.37 (2026-12-16)
- **Random base** in free build: a new button above Build (or press N) builds a whole base near you at once: a
  shelter, a power unit, corridors, storage, a room upstairs with a ladder, windows and doors. Each tap builds a
  different one beside the last; the note says how many pieces. On cramped ground it says "No room here: try
  open ground". Take pieces down in build mode to clear them.

## 0.3.36 (2026-12-16)
- **Free build** on the title screen (below Start, or press F): its own world where the whole map is already
  shown and everything is free and built at once. The build cards read "Free" and a small "Free build" badge sits
  at the top left. Reload the page to go back to the title. Start plays the normal game as before.

## 0.3.35 (2026-12-16)
- No change to play: plans for what comes next. **Free build** is coming to the title screen: its own world where
  everything is free and built at once, with a **Random base** button. After that, survival begins: a suit charge
  that runs down away from your base, beacons to refill it, and four meters at the top of the screen.

## 0.3.34 (2026-12-15)
- Look out: in build mode, pick the new **Window** card and tap beside a plain wall of a finished room or corridor,
  inside or out, then confirm. A window with a clear pane and an orange frame goes in (2 stone) and comes back with
  the room if you take it down. It works upstairs too. Next to a corner, the turn button picks the other wall.
- A door's side says "An opening: doors go there"; a wall right against another room says "Faces another room".
- The build tray now scrolls sideways when the cards don't fit, so every name stays whole on a phone.

## 0.3.33 (2026-12-15)
- Climb up: in build mode, pick the new **Ladder** card and tap inside a room that has a room on top, then confirm.
  The ladder goes in (2 metal) and comes back with the room if you take it down.
- Tap the room upstairs and the explorer walks in through the door, climbs the ladder (about a second) and walks
  to the spot. Tap anywhere outside to climb back down. Tap the ladder itself to go up or down; with the keys, just
  walk onto it.
- Upstairs, that room's roof and the walls in front fade so you can see yourself; the rooms below stay whole.
  Build mode now opens on the floor you are standing on.

## 0.3.32 (2026-12-15)
- Build up: in build mode, tap **Upper** (left, above Build) to work on the floor above. Tap a finished room, pick
  a room card and confirm: it goes on top, shares the power and storage of the base below, and the room under it
  wears it as its ceiling. Tap **Ground** to go back. The floor you are not working on fades so you can see both.
- A room with another on top can't be moved or taken down until the top one goes ("Something stands on it").
- Walk into a room with a floor above and that floor fades away with the roof, so you still see yourself.
  Climbing up comes next, with a ladder.

## 0.3.31 (2026-12-15)
- Behind the scenes: the automatic play-through that checks each update no longer fails on a slow test machine,
  and an update can no longer go live while one of its checks is failing. Nothing changes in play.

## 0.3.30 (2026-12-15)
- Dragging a building and getting interrupted (a call, a system swipe) now puts it back where it was, instead of
  dropping it wherever your finger happened to be.
- Taking down a building when your pack can't hold the refund now keeps it selected and says "Pack full" right
  there, instead of quietly letting go.
- Bigger bases stay smooth: who has power and which rooms join up is worked out once, not every frame.

## 0.3.29 (2026-12-15)
- Easier to see what you gather: at the overview a soft cream glow sits under every stone pile, scrap heap and
  fibre clump that still holds something. It fades away as you zoom in, where they read on their own.
- A spot you have used shows a thin ring on the ground that fills round, green, as it grows back, so an emptied
  spot no longer looks like just a pebble.
- The explorer now steps beside a spot to gather, side-on to your view, instead of standing in front of it and
  hiding it.

## 0.3.28 (2026-12-15)
- Power reaches out: a power unit now lights any building within 12 m of its base, and a thin cable hangs across
  to it. Each unit gives 10 power; a shelter takes 3, a storage room 2, a corridor 1. Near a base, the pack
  readout shows "Power 6 / 10".
- Storage works: a storage room holds 120. Walk into any room joined to it and your pack empties into it
  ("Stored 23"); crates pile up inside as it fills. The readout shows "Storage 23 / 120".
- Building inside or next to your base takes what's missing from storage, and a take-down that won't fit in the
  pack goes to storage.
- Fixed: joining a corridor at the shelter's only door no longer shuts you out (the door moves to the corridor's
  far end). Doors that sit high off the ground get a ramp, and the explorer steps up smoothly instead of jumping.
