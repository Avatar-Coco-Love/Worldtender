# Progress (read this first; keep under 4 KB)

PR counter: 32
Version: 0.3.32
Milestone: M3 Gather and build (0.3.x): steps 1–4 done (PRs 24, 26–28), readability fixes (PR 29), Audit 30,
smoke hotfix 31; step 5 (`systems/floors.md`, D-085): 5a stack and switch done (PR 32). M2 Map done
Playtest: https://claude.ai/artifact/9iRefx3C49fnpqpeLJRkp2 (republish with npm run playtest)
Scope map: https://claude.ai/artifact/AK1uUUyG7bnrxuggVwKrzH
Live site: https://avatar-coco-love.github.io/Worldtender/
Merge rule: **Confirmed** (D-036): Claude merges its own PR once every check is green: `npm run merge-pr -- <n>`.

## Reins
| Area | Who leads | Notes |
| --- | --- | --- |
| World, story, names | Owner | Claude proposes options, never invents |
| Feel and look (art direction) | Owner | Confirmed: realistic and smooth look (D-054); overview ↔ close camera (D-055) |
| Mechanics (what the player can do, what the systems do) | Shared | Claude offers options, owner picks |
| Numbers that change play (balance) | Shared | Claude may tune within a range the owner approved |
| Visual and sound details, wording, UI layout | Claude | Every pick listed in the PR |
| Code, tests, tools, performance, bug fixes | Claude | |

## Next up
Build 33 (0.3.33): M3 step 5b, the ladder (`systems/floors.md`, D-085, D-087): the ladder part, `Player.level`,
per-level walls and pathing, the climb (about 1 s), the cutaway by the explorer's floor.

## Waiting on the owner
- **Build upstairs on your phone (PR 32):** build a shelter, tap Build, then **Upper** (left, above Build). Tap
  the shelter, pick the storage room, tap ✓. Does it sit right on top? Do the dimmed rooms below and the
  Upper / Ground buttons read well? Try taking the shelter down: does "Something stands on it" make sense?
  (Plan D-085 goes on: a ladder next, then a window. Change any part with one line.)
- **Delete two old branches** (processed, nothing lost): `claude/eager-cray-q9ybt4`, `claude/zen-carson-210ux4`.
- **Gathering reads better (PR 29):** at the overview, do the soft glows under stone, scrap and fibre make them easy
  to spot? Empty a spot: does the green ring that fills say "it grows back"? Does the explorer now stand beside it?
- **Power and storage on your phone (PR 28):** build a power unit a few steps from your base: does the cable read?
  Fill the pack, walk into a room joined to a storage room: does "Stored" and the base line read well?
- **Join rooms on your phone (PR 27):** build a power unit, then a corridor next to an opening (it jumps into place),
  then a shelter. Do the lamps light? Walk in through the shelter's door: do the fading roof and walls let you see
  well? Try the Door card on a free opening.
- **Build on your phone (PR 26):** tap Build (bottom left), tap a spot, pick the shelter, tap ✓. Drag it, take
  it down. Do the grid, the tray and the teal / amber preview read well? Is 4 s of building right?
- **Try gathering on your phone (PR 24):** tap a pale stone pile, a rusty scrap heap or a dry fibre clump near the
  start. The explorer walks over and fills the pack (top of the screen). Do the three read at a glance, and does
  the pace feel right (about a second a piece, 30 to fill)?
- **Walk with the new explorer (PR 23):** your pick, A, the sturdy work suit, is now the explorer. Walk around on
  your phone at the overview and up close: does it read well, and does it feel like yours?
- **Map reveal and the closed zone (PR 21):** walk east from the start: a long fall of boulders closes off the Salt
  Flats. Dev tools → Map → Seen shows what you have walked. Does a rockfall read as "not yet"?
- Older asks (PRs 16–19) moved word for word to `archive/progress-asks.md`; answer any time.
- **Look v1 on your phone:** does the look feel right, and is HQ smooth on your phone? (LQ if not.)
- **Asset gallery (look is your call):** Dev tools → Assets. Tell me any model that feels off.
- **Feedback destination (Q-012):** you chose to decide at M7.
- Co-op (M8) will need you to set up one small free server; Claude writes it and the steps.
