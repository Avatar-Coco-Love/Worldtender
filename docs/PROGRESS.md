# Progress (read this first; keep under 4 KB)

PR counter: 54
Version: 0.4.54
Milestone: M3 Gather and build (0.3.x) done (PRs 24–34) with the owner extras free build (36) and Random base
(37), spec `systems/free-build.md`. M4 Survival (0.4.x): step 1 done in Builds 38 (suit charge) and 39 (beacon); Audit 40 done. Spec `systems/survival.md`. M1, M2 done.
Owner batch 41–46 done (slopes slice 1 in Build 46, `systems/slopes.md`). M4 step 2 done in Builds 47 (water, food) and 48 (tap, ration).
Owner batch 49–51 done (taps, Audit 50, camera slice 1). Builds 52 (solid walls, D-123), 53 (catalogue, D-124),
54 (camera panel + indoor zoom, D-127). Next: Design 55 (base freedom step 1, D-122), then M4 step 3.
Playtest: https://claude.ai/artifact/9iRefx3C49fnpqpeLJRkp2 (republish with npm run playtest)
Scope map: https://claude.ai/artifact/AK1uUUyG7bnrxuggVwKrzH
Catalogue: https://claude.ai/artifact/TAB5qJw5vu2SaKkxFSdwX2 (republish with npm run catalogue)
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
Design 55: **base freedom step 1 spec** (empty rooms, placed objects, themed rooms, Random base working kit;
D-122, D-125, Q-028) plus the feature map page (D-126). Then health from hazards. Plan: `ROADMAP.md` § Owner batches.

## Waiting on the owner
Each on your phone, from the playtest link; one line back is plenty ("fine" counts).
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
- **Tap and ration (PR 48):** Low meters, build a Tap (Build tray, last card) and stand by it: does W fill? Walk
  into a shelter, tap **Ration**, walk out: when F gets low do you eat it? Is 3 fibre fair? Should a tap need water
  nearby (Q-027)?
- **Water and food (PR 47):** Dev tools → Map → Low meters, then walk into a shelter: do the W/F bars, the note
  and the slower walk read well, and do they refill fast enough? Is 12 min water / 20 min food right?
- **Slopes (PR 46):** Build, pick Shelter, slide it onto a hillside: do the legs and "Needs support · +N metal"
  read well? Is 1 to 5 metal a room fair?
- **Delete three old branches** (processed, nothing lost): `claude/eager-cray-q9ybt4`, `claude/zen-carson-210ux4`,
  `claude/hopeful-albattani-10fgf1`.
- Older asks (PRs 16–44 incl. camera 42, walk stick 43, placing 44, beacon 39) are in `archive/progress-asks.md`; answer any time.
- **Feedback destination (Q-012):** you chose to decide at M7. Co-op (M8) will need one small free server.
