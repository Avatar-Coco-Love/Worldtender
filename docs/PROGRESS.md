# Progress (read this first; keep under 4 KB)

PR counter: 39
Version: 0.4.39
Milestone: M3 Gather and build (0.3.x) done (PRs 24–34) with the owner extras free build (36) and Random base
(37), spec `systems/free-build.md`. M4 Survival (0.4.x) began in Build 38 (suit charge) and 39 (beacon), spec `systems/survival.md`. M1, M2 done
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
Audit 40 (n % 10 == 0, `WORKFLOW.md` § PR types: Audit): parallel sweeps (bugs, performance, mobile/touch UX, code
health, docs vs code), fix the top issues, log the rest under Debt, archive old LOG entries. Pay first the debt
Design 35 picked (`ROADMAP.md` Debt): opening build mode stops the explorer, so a walk to an unfinished site ends
there and the work pauses; stop only a held direction, not a tap route. Then Build 41 (M4 step 2, food and water).

## Waiting on the owner
- **Beacon on your phone (PR 39):** tap Start, Build, swipe the cards to **Beacon** (3 metal, 2 fibre), place it
  well away from the start, ✓. Walk out until the S bar is low: faint teal rings show each field; walk into the
  beacon's ring and the bar fills. Does the mast and its light read as "charge here"? Are the rings clear enough?
- **Suit charge on your phone (PR 38):** tap Start, walk far from the start for a few minutes: the S bar (top
  left) runs down; under 25 it pulses and says to head back. Build a shelter and a power unit and stand near them:
  it fills. Tap the strip for numbers. Are the bars readable? Is about 5 minutes away the right length?
- **Free build and Random base (PRs 36–37):** on the title tap **Free build**, build anything (free, at once),
  then tap **Random base** (above Build) a few times. Do the bases look like places someone would build? Anything to add or change?
- **Delete two old branches** (processed, nothing lost): `claude/eager-cray-q9ybt4`, `claude/zen-carson-210ux4`.
- Older asks (PRs 16–34) moved word for word to `archive/progress-asks.md`; answer any time.
- **Look v1 on your phone:** does the look feel right, and is HQ smooth on your phone? (LQ if not.)
- **Asset gallery (look is your call):** Dev tools → Assets. Tell me any model that feels off.
- **Feedback destination (Q-012):** you chose to decide at M7.
- Co-op (M8) will need you to set up one small free server; Claude writes it and the steps.
