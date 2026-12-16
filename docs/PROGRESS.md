# Progress (read this first; keep under 4 KB)

PR counter: 38
Version: 0.4.38
Milestone: M3 Gather and build (0.3.x) done (PRs 24–34) with the owner extras free build (36) and Random base
(37), spec `systems/free-build.md`. M4 Survival (0.4.x) began in Build 38, spec `systems/survival.md`. M1, M2 done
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
Build 39 (0.4.39), M4 step 1b: the beacon, `systems/survival.md` § Build 39 only (D-096, D-099): Beacon in
`blueprints.json` (1 × 1, field 10 m, no power), mast with a teal light, field rings, `Player.lastBeacon`; tests and
a smoke (CI-length waits). Then Audit 40.

## Waiting on the owner
- **Suit charge on your phone (PR 38):** tap Start, walk far from the start for a few minutes: the S bar (top
  left) runs down; under 25 it pulses and says to head back. Build a shelter and a power unit and stand near them:
  it fills. Tap the strip for numbers. Are the bars readable? Is about 5 minutes away the right length?
- **Free build and Random base (PRs 36–37):** on the title tap **Free build**, build anything (free, at once),
  then tap **Random base** (above Build) a few times. Do the bases look like places someone would build? Anything to add or change?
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
- Older asks (PRs 16–29) moved word for word to `archive/progress-asks.md`; answer any time.
- **Look v1 on your phone:** does the look feel right, and is HQ smooth on your phone? (LQ if not.)
- **Asset gallery (look is your call):** Dev tools → Assets. Tell me any model that feels off.
- **Feedback destination (Q-012):** you chose to decide at M7.
- Co-op (M8) will need you to set up one small free server; Claude writes it and the steps.
