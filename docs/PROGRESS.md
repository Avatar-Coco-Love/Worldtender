# Progress (read this first; keep under 4 KB)

PR counter: 34
Version: 0.3.34
Milestone: M3 Gather and build (0.3.x): steps 1–4 done (PRs 24, 26–28), readability fixes (PR 29), Audit 30,
smoke hotfix 31; step 5 stacked floors (PRs 32–34: stack, ladder, window). Every listed M3 step is done. M2 done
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
Design 35 (0.3.35): wrap up M3 and spec M4 Survival (ROADMAP M4, `systems/survival.md`): what the M3 playtest asks
below say, which Audit 30 debt to pay first, and the next 3–5 M4 steps (suit charge and beacons, HUD v1 with four
meters, food and water) with options and a recommendation for the owner on the Shared mechanics.

## Waiting on the owner
- **Windows on your phone (PR 34):** with a shelter (a room on top is a plus), tap Build, swipe the cards left and
  pick **Window**. Tap the ground just beside a side wall, ✓. Does the framed pane read as a window from the
  overview and up close? Try Upper and add one upstairs. Is "⟳ picks the side" clear at a corner?
- **Climb upstairs on your phone (PR 33):** build a shelter with a room on top (PR 32 below), then in build mode
  pick **Ladder** and tap inside the shelter, ✓. Leave build mode and tap the room upstairs: does the explorer
  walk in, climb (about 1 s) and stand up there with the roof faded? Tap outside to come down. Is the dark hatch
  easy to spot? Is 1 s of climbing right?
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
- Older asks (PRs 16–26) moved word for word to `archive/progress-asks.md`; answer any time.
- **Look v1 on your phone:** does the look feel right, and is HQ smooth on your phone? (LQ if not.)
- **Asset gallery (look is your call):** Dev tools → Assets. Tell me any model that feels off.
- **Feedback destination (Q-012):** you chose to decide at M7.
- Co-op (M8) will need you to set up one small free server; Claude writes it and the steps.
