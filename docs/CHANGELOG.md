# Changelog (player-facing; newest first)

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
