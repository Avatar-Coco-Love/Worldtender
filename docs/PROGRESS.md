# Progress (read this first; keep under 4 KB)

PR counter: 22
Version: 0.2.22
Milestone: M2 Map (0.2.x, spec in `systems/map.md`): steps 1–5 done (PRs 16–19, 21), Audit 20 done; step 6 mock-ups built (PR 22), pick waits on Q-018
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
Build 23: M3 step 1, resource nodes, auto-gather on tap, the pack, node regrowth (`ROADMAP.md`). Neutral working
names only (names wait on Q-009). Version 0.3.23. Design 25 comes after.

## Waiting on the owner
- **Explorer look (Q-018, PR 22):** Dev tools → Assets → Explorer mock-ups → "A, B, C side by side". Pick A, B,
  C or a mix; the pick goes into the game next.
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
