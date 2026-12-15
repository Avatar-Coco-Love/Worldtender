# Changelog (player-facing; newest first)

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
