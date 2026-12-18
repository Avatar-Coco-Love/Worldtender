# Progress (read this first; keep under 4 KB)

PR counter: 55
Version: 0.4.55
Milestone: M3 Gather and build (0.3.x) done (PRs 24–34) with the owner extras free build (36) and Random base
(37), spec `systems/free-build.md`. M4 Survival (0.4.x): step 1 done in Builds 38 (suit charge) and 39 (beacon); Audit 40 done. Spec `systems/survival.md`. M1, M2 done.
Owner batch 41–46 done (slopes slice 1 in Build 46, `systems/slopes.md`). M4 step 2 done in Builds 47 (water, food) and 48 (tap, ration).
Owner batch 49–51 done (taps, Audit 50, camera slice 1). Builds 52 (solid walls, D-123), 53 (catalogue, D-124),
54 (camera panel + indoor zoom, D-127). Design 55: base freedom step 1 spec `systems/base-freedom.md` (D-128),
feature map `FEATURES.md` (D-129). Next: Builds 56–59 (base freedom), Audit 60, then health from hazards.
Playtest: https://claude.ai/artifact/9iRefx3C49fnpqpeLJRkp2 (republish with npm run playtest)
Scope map: https://claude.ai/artifact/AK1uUUyG7bnrxuggVwKrzH
Catalogue: https://claude.ai/artifact/TAB5qJw5vu2SaKkxFSdwX2 (republish with npm run catalogue)
Feature map: not published yet (npm run features, then publish feature-map-out/index.html)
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
Build 56: **the empty Room and the first objects** (water unit, food store, bed, lamp; place and take down; refills
from them; Ration at a food store). Spec `systems/base-freedom.md` § Slices, D-128.

## Waiting on the owner
Each on your phone, from the playtest link; one line back is plenty ("fine" counts).
- **Base freedom (Design 55):** three picks, each built on (a) unless you say: Q-028 Shelter becomes the empty
  Room; Q-029 water and food objects need no power; Q-030 the generator burns no fuel (`QUESTIONS.md`).
- **Feature map (D-126):** tick Keep / Change / Skip per row, then "Copy my picks" (Feature map link above).
- **Camera panel (PR 54):** View button → Settings (or key C): are the choices clear? Walk into a base: does the
  view zoom in nicely, and back out when you leave?
- **Catalogue (PR 53):** open the catalogue: is anything unclear or missing?
- **Solid walls (PR 52):** walk into walls and crates in a base (stick and taps): does the explorer stop cleanly and
  slide along?
- **Camera (PR 51):** walk around: does the view swing behind you nicely, too fast or too slow? Do the presets
  (compass button: Overview, Close, Top-down) help? Is Follow me on by default right?
- **Easier taps (PRs 49, 50):** walk up to a base door: does **Enter** show at the bottom, and take you in? Inside by
  the ladder, **Climb**? Tap near (not on) the ladder or a door, and a base's wall from outside: do you go in?
  Zoomed out, inside a room, does a tap on the floor walk there (not climb or go out)?
- **Delete three old branches** (processed, nothing lost): `claude/eager-cray-q9ybt4`, `claude/zen-carson-210ux4`,
  `claude/hopeful-albattani-10fgf1`.
- Older asks (PRs 16–48 incl. tap and ration 48, water and food 47, slopes 46, beacon 39) are in `archive/progress-asks.md`; answer any time.
- **Feedback destination (Q-012):** you chose to decide at M7. Co-op (M8) will need one small free server.
