# Progress (read this first; keep under 4 KB)

PR counter: 17
Version: 0.2.17
Milestone: M2 Map (0.2.x, spec in `systems/map.md`): steps 1–2 done (PRs 16–17)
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
Build 18: M2 step 3, camera spin, tilt and reset (`systems/map.md` step 3, D-038, D-055; `systems/controls-ui.md`).
Version 0.2.18.

## Waiting on the owner
- **Walk on your phone (PR 17):** tap the ground to walk there (WASD on PC). Is 3 m/s a good pace?
- **New map on your phone (PR 16):** the seabed is now a 256 m map in chunks; cliffs read as rock. Feels right?
- **Look v1 on your phone:** does the look feel right, and is HQ smooth on your phone? (LQ if not.)
- **Asset gallery (look is your call):** Dev tools → Assets. Tell me any model that feels off.
- **Feedback destination (Q-012):** you chose to decide at M7.
- Co-op (M8) will need you to set up one small free server; Claude writes it and the steps.
