# Progress (read this first; keep under 4 KB)

PR counter: 24
Version: 0.3.24
Milestone: M3 Gather and build (0.3.x): step 1 done (PR 24, D-072). M2 Map done (PRs 16–23)
Playtest: https://claude.ai/artifact/9iRefx3C49fnpqpeLJRkp2 (republish with npm run playtest)
Scope map: https://claude.ai/artifact/AK1uUUyG7bnrxuggVwKrzH
Live site: https://avatar-coco-love.github.io/Worldtender/
Merge rule: **Confirmed** (D-036): Claude merges its own PR once tests are green.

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
Design 25: playtest M3 step 1 with screenshots, settle Open items, write specs for M3 steps 2–4 (build mode,
blueprints, snapping).

## Waiting on the owner
- **Try gathering on your phone (PR 24):** tap a pale stone pile, a rusty scrap heap or a dry fibre clump near the
  start. The explorer walks over and fills the pack (top of the screen). Do the three read at a glance, and does
  the pace feel right (about a second a piece, 30 to fill)?
- **Walk with the new explorer (PR 23):** your pick, A, the sturdy work suit, is now the explorer. Walk around on
  your phone at the overview and up close: does it read well, and does it feel like yours?
- **Map reveal and the closed zone (PR 21):** walk east from the start: a long fall of boulders closes off the Salt
  Flats. Dev tools → Map → Seen shows what you have walked. Does a rockfall read as "not yet"?
- **Map tab on your phone (PR 19, fixed in PR 20):** Dev tools → Map. Tap a spot, try "Look here", slide the water.
  The layer buttons no longer get cut under the tabs. Useful?
- **Turn the view on your phone (PR 18):** twist two fingers to spin, drag two up/down to tilt, needle button
  resets. Do the gestures feel right, and is 30°–60° enough tilt?
- **Walk on your phone (PR 17):** tap the ground to walk there (WASD on PC). Is 3 m/s a good pace?
- **New map on your phone (PR 16):** the seabed is now a 256 m map in chunks; cliffs read as rock. Feels right?
- **Look v1 on your phone:** does the look feel right, and is HQ smooth on your phone? (LQ if not.)
- **Asset gallery (look is your call):** Dev tools → Assets. Tell me any model that feels off.
- **Feedback destination (Q-012):** you chose to decide at M7.
- Co-op (M8) will need you to set up one small free server; Claude writes it and the steps.
