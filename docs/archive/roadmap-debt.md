# Roadmap Debt: paid items, word for word (grep only)

Moved from `ROADMAP.md` "Debt" in Audit 30.

- Paid in PR 16: 1,156 draw calls and 807 geometries at HQ overview (PR 12), and a coral head at 40 draw calls
  (PR 14). Now 107 calls, 30 geometries, coral 1 call (props instanced per chunk, coral merged).
- B-017 (Design 25): at the overview the explorer stands between the camera and the node it gathers (11 px apart
  on a 390 px screen), hiding it. Stand beside the node, square to the camera's view, instead of in front.
- B-018 (Design 25): at the overview (about 9 px per metre) nodes are 10–20 px and read as scenery: stone piles
  match the pale salt patches and pebbles, fibre the dry tufts, rusty scrap the orange suit. A soft marker under
  gatherable nodes at the overview (fading when close) and shape cues; the models' look stays the owner's call.
- B-019 (Design 25): an emptied node (35 % size) looks like any pebble up close; nothing says it regrows.
  B-017 to B-019 fixed in Build 29 (D-083); the owner's phone check is still to come.
- Paid in Audit 40 (D-101). Audit 30 (**pay first**, Audit 40, Design 35: free build makes build mode a constant): opening build mode stops the explorer (a held-key stop), so a walk to an unfinished site ends there and
  the work pauses until it walks back. Stop only a held direction, not a tap route.

Moved from `ROADMAP.md` "Debt" in Build 53 (Audit 50 has run):

- Design 45 playtest, for Audit 50: B-034 (shadows as black pits from overhead), B-035 (ring an oval on slopes),
  B-036 (`buildMode.check` free, the tapped ghost "in the way").
