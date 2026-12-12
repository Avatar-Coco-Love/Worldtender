# Progress (read this first; keep under 4 KB)

PR counter: 15
Version: 0.1.15
Milestone: M1 Scaffold done (PR 15); next M2 Map (0.2.x, spec in `systems/map.md`)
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
Build 16: M2 step 1, map format and terrain chunks (`systems/map.md` step 1, D-058; `TECH.md`). Version 0.2.16.

## Waiting on the owner
- **Four M2 questions** (`QUESTIONS.md`): the explorer's look (Q-014), land you haven't walked yet (Q-015), the
  edge of a locked zone (Q-016), map size and walking speed (Q-017). Steps 1–4 don't need them; step 5 does.
- **Look v1 on your phone:** does the look feel right, and is HQ smooth on your phone? (LQ if not.)
- **Asset gallery (look is your call):** Dev tools → Assets. Tell me any model that feels off.
- **Feedback destination (Q-012):** you chose to decide at M7.
- Co-op (M8) will need you to set up one small free server; Claude writes it and the steps.
