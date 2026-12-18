# Changelog archive (word for word from `CHANGELOG.md`; grep only)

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

## 0.3.27 (2026-12-15)
- Rooms join up. Each room has an opening in the middle of every side, and there is a new **corridor** (1 × 3
  tiles). Bring a piece near another's opening and it jumps into line; the joint glows. Joined openings become open
  passages, so two rooms and a corridor make one base.
- A **door** card: tap next to a free opening, then ✓, to put a door in it (2 metal). The shelter comes with one.
  Openings without a door or a joint are plain wall.
- Walk inside: through a door, along the corridor, into the next room. Walls block you everywhere else.
- See in: step inside and the roofs fade away, and the walls between you and the camera turn see-through. Step out
  and the base looks whole again.
- Power: a finished power unit lights a small lamp on every piece joined to it (a ring round the bulb when lit).
- Fixed: rocks and coral no longer poke through a building's floor.

## 0.3.26 (2026-12-15)
- You can build now. Tap **Build** (bottom left, or press B): a grid appears around the explorer and a tray shows
  three buildings: a **shelter**, a **storage room** and a **power unit** (working names), each with what it costs
  and what you have.
- Tap a spot, pick a building, then tap ✓ (or the same spot again). A see-through preview shows first: teal when it
  fits, amber and striped with a reason when it does not ("Too steep", "Under water", "Something is in the way").
- The pack pays, and the explorer walks over and builds it in about 4 seconds while scaffolding rises. Walk off and
  it waits half-built; come back and the work goes on.
- In build mode, drag a building to move it (free), or tap it and choose **Take down** to get everything back.
  ⟳ or T turns a building. Buildings block walking; the explorer goes round.
- Dev tools: the Map tab has **Free build** and **Clear buildings**; the asset gallery shows the three buildings.

## 0.3.25 (2026-12-14)
- Planning, no game changes: the plan for building is written: a Build button, a grid to place a first shelter,
  storage room and power unit, dragging them around, rooms that snap together with doors, a see-inside view, and
  power and storage that link up on their own. Six questions for you on how it should play.
- Noted from playing: at the zoomed-out view the explorer can hide the spot it gathers, and the spots blend into
  the ground. Fixes are queued.

## 0.3.24 (2026-12-14)
- Things to gather lie around the seabed now: pale stone piles, rusty metal scrap and clumps of dry fibre (working
  names until you name them). Tap one: the explorer walks over and gathers it, a piece at a time.
- Your pack shows at the top of the screen: how much you carry out of 30, what it is, and a bar while gathering.
  It says so when the pack is full or a spot is used up.
- Used-up spots shrink, then slowly grow back.
- Dev tools: the Map tab shows the spots as dots and has **Fill pack**, **Empty pack** and **Regrow all**.

## 0.2.23 (2026-12-14)
- The explorer wears the sturdy work suit now (look A, your pick): a padded orange suit with grey joints, a
  rounded helmet with a wide visor, and a pack with two tanks. It turns and bobs as it walks, as before.
- The other two looks (B and C) stay in the asset gallery as history.

## 0.2.22 (2026-12-14)
- Three candidate looks for the explorer, to choose from: A, a sturdy work suit; B, a slim light suit; C, a
  diving-style suit with a bronze helmet. See them in the asset gallery (Dev tools → Assets → Explorer mock-ups),
  one at a time or side by side. The game keeps today's explorer until one is picked.
- The asset gallery has a **Front** button that stops the turntable and faces the model, and a short note under
  models that have one.

## 0.2.21 (2026-12-14)
- The map now fills in as you walk: everything around the explorer counts as seen. The land itself stays in view
  everywhere; only the map waits for you.
- The Salt Flats are closed for now behind a long fall of boulders. Taps and keys stop at its edge; a later stage
  will open the way.
- Dev tools: the Map tab has a **Seen** layer, a **Reveal all** button, and a button to open or close the area of
  the picked spot.

## 0.2.20 (2026-12-14)
- Zoomed in close, the camera no longer dips inside a hill behind the explorer when you turn the view: it rises
  over the ground and settles back down gently.
- Tapping or sending the explorer past the edge of the map now stops at the edge instead of walking off it.
- Dev tools on small phones: the tab buttons keep their size (the row scrolls sideways) and the Map tab's layer
  buttons stay whole at the top while you scroll. On a phone turned sideways the panel sits on the right.

## 0.2.19 (2026-12-14)
- Dev tools have a new **Map** tab: a flat map of the seabed by height, ground type, area, water depth or how
  hard it is to walk. Tap a spot to see everything about it, and "Look here" to send the camera there.
- A water slider in the Map tab raises or lowers the sea to preview flooding: the water in the world rises with
  it and the map shows how many spots are under water. Reset water puts it back.
- A new dev switch shows the terrain's chunk borders; a chunk flashes when it is redrawn.

## 0.2.18 (2026-12-14)
- Turn and tilt the view. On a phone, twist two fingers to spin all the way round and drag two fingers up or down
  to tilt; pinch still zooms, and each gesture sticks once it starts, so they never fight.
- On a PC, right-drag spins (Shift + right-drag tilts), or hold Q/E to spin and R/F to tilt.
- A new compass-needle button under the zoom buttons shows how far the view is turned; tap it (or press Home) to
  glide back to the usual view. Walking with WASD follows the way the camera faces.

## 0.2.17 (2026-12-14)
- You can walk. Tap or click the ground and the explorer finds a way there, around cliffs and deep water; a ring
  marks the spot. On a keyboard, WASD or the arrow keys walk too.
- The camera follows the explorer at every zoom, and a soft ring under them keeps them easy to find when zoomed out.
- The explorer turns to face where they walk, with a small bob in their step.

## 0.2.16 (2026-12-13)
- The seabed is now a real map: 256 m across, built from a readable recipe, with two areas (the Landing Basin
  and the Salt Flats) ready for walking and exploring in the next updates.
- Cliffs and steep slopes now look like rock instead of sand stretched down the wall.
- Much lighter to draw: about 1,150 draw calls down to about 100 at the overview, so it runs smoother, most of
  all on low quality.
- Dead coral is lighter to draw too (one piece instead of forty), and there are three coral and three rock shapes.

## 0.1.15 (2026-12-12)
- Behind the scenes: the first milestone (the scaffold) is done. The plan for the next one is written: a real
  map in pieces, walking by tap, click or keys with the camera following, and turning and tilting the view.

## 0.1.14 (2026-12-12)
- Dev tools get an **Assets** tab: every model in the game (seabed, water, explorer, rocks, coral, dust) as a
  picture grid. Pick one to turn it on a turntable (drag, pinch or scroll), light it as day, dusk, night, dust
  storm, fog, rain or underwater, see its wireframe, the game's own camera angle, its size and colours, and a bar
  showing how heavy it is to draw. A palette page checks every colour against the menus and the water.
- The same viewer as its own page, the asset gallery (`tools/gallery.html`), for reviewing the look on a phone.

## 0.1.13 (2026-12-12)
- Dev tools now open on iPhone too, also in the installed app: tap the version number on the title 5 times
  quickly. From the second tap it counts down ("3 more taps for dev tools").

## 0.1.12 (2026-12-12)
- Dev tools arrive, for testers: tap the version number on the title screen 5 times, add `?dev` to the address,
  or press the backtick key (`). A red DEV badge opens and closes the panel: a sheet from the bottom on phones,
  a side dock on computers. Three tabs for now: Flags (switch features on and off), Log (warnings and errors
  with what the game was doing, copy or clear) and Performance (frame time, draw calls, the quality switch).
- A small frame-time overlay with a graph can sit in the top corner while you play (a flag in the panel).

## 0.1.11 (2026-12-12)
- The new look arrives: smooth sand dunes with fine ripples, soft shadows, a sky that fades into haze, a still
  pool reflecting the sky, drifting dust, and your explorer standing on the old sea floor.
- Zoom from the overview down to a low view right behind your explorer, with the horizon in sight: pinch, scroll
  the mouse wheel, press + and −, or tap the + / − buttons. The HQ / LQ button switches the quality; LQ keeps
  older phones cooler and smoother. The game remembers your choice.

## 0.1.10 (2026-12-12)
- Behind the scenes: a check-up. The game no longer draws an unseen scene behind the title screen (less battery
  and heat), stays sharp after moving between screens, and a new update can no longer leave the offline copy blank.
  The installed app may now turn sideways. Taps no longer flash or select text.

## 0.1.9 (2026-12-12)
- A new look is chosen: smooth, realistic ground with sand ripples, soft shadows, shimmering water and haze.
  Zoom out for an overview of your base, zoom in for a low view right behind your explorer. The game itself
  still shows the old look until the next build.

## 0.1.8 (2026-12-12)
- Add the game to your phone's home screen: it opens full screen with its own icon, and plays offline once
  loaded. The title screen keeps clear of notches and rounded corners.

## 0.1.7 (2026-12-12)
- The game opens for the first time: a title screen with a Start button, then a first look at the empty, sandy
  sea floor from above. Nothing to do there yet.

Entries 0.0.0 to 0.0.6 moved word for word to `archive/changelog-2026-12.md`.

## 0.0.6 (2026-12-12)
- Behind the scenes: each work session now starts by syncing with the latest game and listing unfinished work,
  so nothing gets lost between sessions. Still nothing to play yet.

## 0.0.5 (2026-12-12)
- Pip will have two modes: let it fly ahead to scout and warn you, or attach it to your suit for a lamp, a scanner
  and a little extra air and speed. Still nothing to play yet.

## 0.0.4 (2026-12-12)
- Co-op is coming: up to four friends in one world, joining with a short code you share. It arrives after the solo
  game is complete, and the game is built from the start to make room for it. Still nothing to play yet.

## 0.0.3 (2026-12-12)
- The first world has a name, **The Dry Deep**. Your drone is **Pip**, the voice on the radio is **Wren**, a research
  station will upgrade your machines, and the sea comes back in small steps you can watch. Still nothing to play yet.

## 0.0.2 (2026-12-12)
- The plan for the camera and the base: spin the view all the way round, zoom smoothly, and build big bases from
  linked rooms stacked floor on floor, with the roof cut away when you step inside. Still nothing to play yet.

## 0.0.1 (2026-12-12)
- The plan grows: a full set of dev tools (an asset viewer for every model, a sound board, map and save tools) and a
  catalog of ideas for what else the first world could hold. Still nothing to play yet.

## 0.0.0 (2026-12-12)
- Worldtender is designed: the plan for the first world, a drained ocean you refill. Nothing to play yet.
