# Answered questions (word for word; grep only)

## Answered 2026-12-12
- **Q-001 Merge rule.** Who merges PRs? (a) Claude merges its own once CI is green, as in Watershed (recommended:
  keeps "continue" batches moving); (b) the owner merges every PR after playing the Artifact (as in Gloamdeep).
- **Q-011 Start-up hook.** Your other repos have a `.claude/` start-up hook that syncs git and flags open PRs and
  stale branches, plus a list of pre-approved git/test commands. Add the same here? (Recommended: yes. It changes
  what sessions may run without asking, so it needs your explicit OK.)
- **Q-013 Which ideas from `IDEAS.md` go into v1?** Claude's recommended set is tagged **v1?**. (Owner/Shared)
- Answers: Q-001 → D-036, Q-011 → D-037, Q-013 → D-035.

## Answered 2026-12-12 (owner, open-questions round)
- **Q-002 The owner's twists.** What unique ideas does the owner have beyond rising water, multiple scenarios,
  calm/hostile balance and phone-first play? Fragments welcome. (Owner)
- **Q-003 Scenario 1's name.** Tidewright is taken (D-003). Claude offers a list of options when asked. (Owner)
- **Q-004 Names for the drone and the radio voice** (and who the radio voice is: the contracting company, a guild,
  one person). (Owner)
- **Q-005 Research station.** In or out? If in, it should differ from stage unlocks, salvage and tending: e.g.
  spend materials and time to unlock upgrade tiers of known blueprints. Discuss before M4's crafting step.
- **Q-010 Water rise within a stage:** small announced steps as the Water meter grows, or only at stage changes?
  (Recommended: small steps, so the map changes often.)
- Answers: Q-002 → D-042, Q-003 → D-043, Q-004 → D-044 and D-045, Q-005 → D-046, Q-010 → D-047.
  Q-012 stays open: the owner chose to decide at M7.

## For M2 (Design 15; recommended first; Claude builds steps 1–4 meanwhile)
- **Q-014 The explorer's look** (Owner: look). (a) **Show me 3 code-made mock-ups first** in the asset gallery
  (recommended: you pick by seeing); (b) sturdy work suit: rounded helmet, dark visor, orange with grey panels,
  a backpack unit (today's colours); (c) slim light suit, pale with coloured trim, clear helmet; (d) heavy
  diving-style suit with a round porthole helmet. Until then the current explorer walks.
- **Q-015 Land you haven't walked yet** (Shared: mechanic; Owner: look). (a) **The world stays visible; only the
  map fills in** as you walk, and salvage and resources show once found (recommended: keeps the horizon and the
  realistic look); (b) a soft dust haze over unwalked land that clears as you walk; (c) dark until walked.
- **Q-016 The edge of a zone that is still locked** (Shared: mechanic; Owner: world). (a) **Natural barriers** that
  a later stage opens: a dust wall, a dry waterfall, fallen rock (recommended: the world explains itself);
  (b) you can walk on but the suit drains fast, so you turn back; (c) a soft invisible edge and a short Pip line.
- **Q-017 Map size and walking speed** (Shared: balance). (a) **256 m across** (128 tiles of 2 m), walking 3 m/s,
  about 1.5 min to cross (recommended; boats and diving later make it feel bigger); (b) 384 m (3 m tiles), about
  2 min; (c) 512 m (256 tiles), about 3 min, four times the ground to draw and search paths on.
- Answers (owner, 2026-12-13, all recommended): Q-014 → D-061 (three mock-ups first), Q-015 → D-062,
  Q-016 → D-063, Q-017 → D-064.

## Answered 2026-12-14 (owner, from chat)
- **Q-018 The explorer's look (D-061; Owner).** Asset gallery → Explorer mock-ups → "A, B, C side by side", then
  each one with Front and Spin. Options: (A) sturdy work suit, recommended: reads best from the overview and fits a
  worker who builds; (B) slim light suit; (C) diving-style suit with a bronze helmet; (mix) name the parts you want
  from each (say "A's body with C's helmet"). The pick replaces today's explorer in the next PR after the answer.
- Answer: Q-018 → D-071 (A, the sturdy work suit).

## Answered 2026-12-14 (owner, from chat, after PR 25)
- **Q-019 Gathering pace and pack size** (Shared). Proposed in D-072. Design 25 playtest: a nearby spot holds 3–5
  pieces, so a full pack is about 8 spots and 3–4 minutes. Options: (a) keep D-072's numbers (recommended);
  (b) twice as fast, half as much per spot; (c) a pack with a slot per kind; (d) bigger pack, 50 pieces.
- **Q-020 Starter blueprints** (Shared, M3 step 2). Options: (a) shelter, storage room, power unit (recommended:
  they set up steps 3–4); (b) shelter, storage room, workshop; (c) shelter, power unit, beacon.
- **Q-021 Paying, building time, moving** (Shared). Options: (a) the pack pays, the explorer builds for about 4 s,
  moving is free, take-down refunds in full (recommended); (b) the same but it appears at once;
  (c) moving costs a little material.
- **Q-022 Room size** (Shared, steps 2–3). Options: (a) rooms 3×3 tiles (6 m), an opening on each side
  (recommended); (b) rooms 2×2 tiles (4 m); (c) sizes differ by room type.
- Answers (all recommended): Q-020 → D-075, Q-021 → D-076, Q-022 → D-077, Q-019 → D-078.

## Answered 2026-12-15 (owner, from chat: "I will take all of your recommendations for now")
- **Q-023 Power reach** (Shared, steps 3–4). Options: (a) a linked base shares power and reaches 12 m
  (recommended); (b) only joined pieces share power; (c) placed poles carry power.
- **Q-024 Auto-deposit** (Shared, step 4). Options: (a) walking into a storage room empties the whole pack
  (recommended); (b) tap the storage room to deposit; (c) walking near any base piece deposits.
- Answers (both recommended): Q-023 → D-082, Q-024 → D-082.

## Answered 2026-12-16 (Design 35; the owner takes the recommendations, D-093)
- **Q-008 Survival numbers** (meter sizes, drain and refill rates) (Shared; Design PR before M4).
  Settled as Proposed by D-095 (numbers in `systems/survival.md`).

## Answered 2026-12-16 (owner, inbox note `2026-12-16-slope-answers.md`; processed in Build 46)
- **Q-025 How steep can you build?** (Shared; `systems/slopes.md`, D-110.) The most height difference under a room
  before "Too steep". Rooms that fit within 40 m of the landing today: 13 %. Options: (a) 4.8 m, legs up to 3.6 m:
  about half the spots fit (recommended; Build 46 uses it); (b) 3.6 m: about a third, shorter legs; (c) 6 m: about
  two thirds, tall stilts on hillsides.
- **Q-026 What does support cost?** (Shared; D-111.) Options: (a) metal per metre of leg, about +1 to +5 metal a
  room (recommended; Build 46 uses it); (b) +50 % of the piece's own cost; (c) a flat +2 metal whenever legs appear.
- Answers: Q-025 → (a) 4.8 m, Q-026 → (a) metal per metre of leg; both D-114 (D-110 and D-111 Confirmed).
