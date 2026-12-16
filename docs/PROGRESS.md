# Progress (read this first; keep under 4 KB)

PR counter: 41
Version: 0.4.41
Milestone: M3 Gather and build (0.3.x) done (PRs 24–34) with the owner extras free build (36) and Random base
(37), spec `systems/free-build.md`. M4 Survival (0.4.x): step 1 done in Builds 38 (suit charge) and 39 (beacon); Audit 40 done. Spec `systems/survival.md`. M1, M2 done.
Owner batch 41–46 (`ROADMAP.md`, D-102 to D-105) runs before M4 step 2: 41 done.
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
Build 42 (owner batch, `ROADMAP.md` § Owner batch 41–46, D-102; `systems/controls-ui.md` camera): one-finger drag
on the right half of the screen turns and tilts the camera; full 360° spin; wider tilt; works in the close view
too. A quick tap still walks. After 46, M4 step 2 (water and food) is Next up again.

## Waiting on the owner
Each on your phone, from the playtest link; one line back is plenty ("fine" counts).
- **Walking (PR 41):** walk somewhere, then tap just ahead of the explorer a few times, also near steep bits and
  water. Does it always head where you tapped? Is 2× speed right for now? (Dev tools → Map → Walk speed to try.)
- **Beacon (PR 39):** Start, Build, swipe to **Beacon**, place it 20 m out, ✓. Walk out until the S bar is low,
  then into its teal ring: does the bar fill? Do the mast and light say "charge here"? Rings clear enough?
- **Suit charge (PR 38):** Start, walk far for a few minutes: the S bar (top left) runs down and pulses under 25.
  Stand near a shelter with a power unit: it fills. Tap the strip for numbers. Readable? Is ~5 min away right?
- **Build mode (Audit 40):** tap a far spot, then Build while the explorer walks: it should keep walking.
- **Delete two old branches** (processed, nothing lost): `claude/eager-cray-q9ybt4`, `claude/zen-carson-210ux4`.
- Older asks (PRs 16–37, Look v1, assets) are in `archive/progress-asks.md`; answer any time.
- **Feedback destination (Q-012):** you chose to decide at M7. Co-op (M8) will need one small free server.
