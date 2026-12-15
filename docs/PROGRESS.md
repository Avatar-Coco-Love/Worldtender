# Progress (read this first; keep under 4 KB)

PR counter: 27
Version: 0.3.27
Milestone: M3 Gather and build (0.3.x): steps 1–3 done (PRs 24, 26, 27); step 4 specified (`systems/build-mode.md`). M2 Map done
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
Build 28 (0.3.28): M3 step 4 per `systems/build-mode.md`: power reach 12 m with code-drawn cables, storage rooms
(120 units, summed per link), auto-deposit on walking in (Q-023 / Q-024 recommended options as Proposed defaults).

## Waiting on the owner
- **Join rooms on your phone (PR 27):** build a power unit, then a corridor next to an opening (it jumps into place),
  then a shelter. Do the lamps light? Walk in through the shelter's door: do the fading roof and walls let you see
  well? Try the Door card on a free opening.
- **Build on your phone (PR 26):** tap Build (bottom left), tap a spot, pick the shelter, tap ✓. Drag it, take
  it down. Do the grid, the tray and the teal / amber preview read well? Is 4 s of building right?
- **Two building questions (Q-023, Q-024, `QUESTIONS.md`):** how far power reaches, and when the pack empties into
  storage. Step 3 uses the recommended options, step 4 will too; any answer changes them.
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
- Older asks (PRs 16–17) moved word for word to `archive/progress-asks.md`; answer any time.
- **Look v1 on your phone:** does the look feel right, and is HQ smooth on your phone? (LQ if not.)
- **Asset gallery (look is your call):** Dev tools → Assets. Tell me any model that feels off.
- **Feedback destination (Q-012):** you chose to decide at M7.
- Co-op (M8) will need you to set up one small free server; Claude writes it and the steps.
