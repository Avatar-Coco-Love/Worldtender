# Progress (read this first; keep under 4 KB)

PR counter: 1
Version: 0.0.1
Milestone: M0 Design docs (done). Next: M1 Scaffold.
Playtest: none yet (the first one comes with M1; republish the same link every PR)
Live site: none yet (GitHub Pages, set up in M1)
Merge rule: **Proposed**: Claude merges its own PR once CI is green (as in Watershed). Confirm with the owner (Q-001).

## Reins
| Area | Who leads | Notes |
| --- | --- | --- |
| World, story, names | Owner | Claude proposes options, never invents |
| Feel and look (art direction) | Owner | Confirmed: isometric-style, low-poly, flat colours (D-004) |
| Mechanics (what the player can do, what the systems do) | Shared | Claude offers options, owner picks |
| Numbers that change play (balance) | Shared | Claude may tune within a range the owner approved |
| Visual and sound details, wording, UI layout | Claude | Every pick listed in the PR |
| Code, tests, tools, performance, bug fixes | Claude | |

## Next up
If not yet answered, ask Q-001 (merge rule), Q-011 (start-up hook) and Q-013 (which `IDEAS.md` items go into v1), then
Build 2: M1 Scaffold step 1 (`docs/ROADMAP.md`): Vite + TypeScript + Three.js project, Vitest, an empty isometric
scene, `VERSION`, the GitHub Pages workflow, and a docs-size test.

## Waiting on the owner
- **Your twists (Q-002):** the unique ideas you have beyond rising water and multiple scenarios. Fragments are fine.
- **Names (Q-003, Q-004):** Scenario 1's name (Tidewright is taken by your Arcade game); the drone and the radio voice.
- **Research station (Q-005):** in or out, and how it differs from salvage and stage unlocks.
- **Start-up hook (Q-011):** OK to add the git-sync hook and pre-approved commands from your other repos?
- **v1 ideas (Q-013):** which **v1?** items in `IDEAS.md` join v1. Dev tools plan: `systems/devtools.md`.
- **Feedback destination (Q-012):** needed by M7 only.
- Not blocking: M1 needs none of these.
