# Progress (read this first; keep under 4 KB)

PR counter: 10
Version: 0.1.10
Milestone: M1 Scaffold (in progress)
Playtest: https://claude.ai/artifact/9iRefx3C49fnpqpeLJRkp2 (republish with npm run playtest)
Scope map: https://claude.ai/artifact/AK1uUUyG7bnrxuggVwKrzH
Live site: https://avatar-coco-love.github.io/Worldtender/ (once Pages is switched on; see below)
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
Build 11: M1 step 3, Look v1 (`ROADMAP.md`; D-054, D-055; read `TECH.md`, `systems/controls-ui.md` camera part).

## Waiting on the owner
- **Switch on GitHub Pages:** repo Settings → Pages → Source: "GitHub Actions" (Claude's API call was blocked).
  Until then the deploy step fails; tests and build still run.
- **Feedback destination (Q-012):** you chose to decide at M7.
- Co-op (M8) will need you to set up one small free server; Claude writes it and the steps.
- Nothing else. The next answers come in Design PRs (twist details, research tiers, water step sizes).
