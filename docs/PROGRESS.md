# Progress (read this first; keep under 4 KB)

PR counter: 47
Version: 0.4.47
Milestone: M3 Gather and build (0.3.x) done (PRs 24–34) with the owner extras free build (36) and Random base
(37), spec `systems/free-build.md`. M4 Survival (0.4.x): step 1 done in Builds 38 (suit charge) and 39 (beacon); Audit 40 done. Spec `systems/survival.md`. M1, M2 done.
Owner batch 41–46 done (slopes slice 1 in Build 46, `systems/slopes.md`). M4 step 2a done in Build 47 (water, food).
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
Build 48: M4 step 2b — the tap and the ration (spec § Next slices in `systems/survival.md`; write § Build 48 there).

## Waiting on the owner
Each on your phone, from the playtest link; one line back is plenty ("fine" counts).
- **Water and food (PR 47):** Dev tools → Map → Low meters, then walk into a shelter: do the W/F bars, the note
  and the slower walk read well, and do they refill fast enough? Is 12 min water / 20 min food right?
- **Slopes (PR 46):** Build, pick Shelter, slide it onto a hillside: do the legs and "Needs support · +N metal"
  read well? Is 1 to 5 metal a room fair?
- **Placing (PR 44):** Build, pick Corridor, put one finger on the see-through corridor and slide it next to a
  room's doorway: does it jump in? Keep that finger down and twist a second one round it: does a 40° twist per
  quarter turn feel right? Should letting go build it (now it waits for ✓)?
- **Walk stick (PR 43):** drag your left thumb anywhere on the left half and walk around a rock while your right
  thumb turns the view. Does it go the way you push? Is full speed at once right, or should a small push walk
  slower? Try the stick button (above +): which walk option do you keep?
- **Camera (PR 42):** drag one finger on the right side: sideways turns the view all the way round, up/down tilts
  it (low to straight down), zoomed in too. Does a quick tap still walk? Do the turn and tilt speeds feel right?
- **Walking (PR 41):** walk somewhere, then tap just ahead of the explorer a few times, also near steep bits and
  water. Does it always head where you tapped? Is 2× speed right for now? (Dev tools → Map → Walk speed to try.)
- **Beacon (PR 39):** Start, Build, swipe to **Beacon**, place it 20 m out, ✓. Walk out until the S bar is low,
  then into its teal ring: does the bar fill? Do the mast and light say "charge here"? Rings clear enough?
- **Delete three old branches** (processed, nothing lost): `claude/eager-cray-q9ybt4`, `claude/zen-carson-210ux4`,
  `claude/hopeful-albattani-10fgf1`.
- Older asks (PRs 16–40 incl. suit charge 38, Look v1, assets) are in `archive/progress-asks.md`; answer any time.
- **Feedback destination (Q-012):** you chose to decide at M7. Co-op (M8) will need one small free server.
