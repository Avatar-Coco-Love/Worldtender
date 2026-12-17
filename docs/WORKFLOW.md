# How we work

Gathered on 2026-12-12 from the owner's earlier projects (Gloamdeep, Watershed, Foldwork, Lumen Core, Emergent
Arcade, Animal Mail Route, the GDevelop game). Those repos are **not** used by Worldtender conversations; this page
is what carried over. Each Audit adds what it learned about working together under "Since the last audit".

## The owner
- Works a full-time job and plays from the phone on breaks, in bursts, as much as from a PC. Don't assume continuity
  between messages: re-anchor ("we were about to do X").
- May message in fragments or out of order. Ask a short clarifying question rather than guessing big.
- Short replies land better than walls of text. Break big answers into small pieces.
- Repeated questions are normal: answer again plainly, never point out the repeat.
- Learns best by seeing: when a text explanation fails once or twice, change medium (diagram, mock-up, playtest),
  not just wording. Mock-ups made from the real game's own code worked best (Gloamdeep).
- Picks fast from multiple choice with a recommendation, and often picks the recommended one. Always leave room for
  their own answer, and read "Other" answers carefully: they often redirect.
- A curious "what if…?" is curiosity, not a decision to pivot.
- Wants the whole scope written down before building (2026-12-12), then small steps.

## What worked across projects (keep)
- **One small visible change per PR.** Never a new mechanic bundled with a new system.
- **Repo docs are the memory.** `PROGRESS.md` read first with one Next up; small docs; archive, never delete.
- **Decisions with rejected options** (D-xxx). Weeks later, "why is it like this?" has an answer, and the owner can
  come back for a rejected option in one line.
- **Playtest Artifact** for every playable PR, same link republished, so the owner can try it on the phone before merge.
- **Start-up hook** that syncs git and flags open PRs and unmerged branches (old copies and stale branches cost whole
  sessions before it existed).
- **"continue" = a batch of up to 3 PRs**, then a fresh conversation. Long conversations reread too much.
- **A subagent per PR, always** (owner, D-057): the main conversation briefs a fresh background subagent for every
  PR, even a batch of one, so the main context stays small and several PRs fit in one conversation.
- **Bookkeeping by tool, checked by tests** (version = changelog, doc sizes). Hand copying caused slips.
- **Seeded bots for balance** (one line per bot), plus a novice bot. Real players beat bots.
- **Dev tools in every build** (spawn, skip stage, set meters) make playtests fast.

## What went wrong before (avoid)
- **Stalls after a pause** (Gloamdeep): the next step waited on the owner's own ideas and a pile of draft checks.
  Fix: always keep a ready Claude-led step; when the owner returns, offer to approve the pile and move on.
- **"Waiting on the owner" lists grow** to 8+ old playtest asks. Keep asks specific and current; move stale ones to
  the archive rather than letting them pile up (no hard cap: owner's choice, 2026-12-12).
- **Few players:** several projects built a lot and were played by few. Worldtender has a Learn step (real players)
  after Stages 1–3 (M5) before building Stages 4–6.
- **`main` behind a branch:** a fresh conversation starts from `main`; docs only on a branch were invisible. Merge.

## PR types
- **Build** (default): the next step in `ROADMAP.md`.
- **Design** (n % 5 == 0): no gameplay code. Playtest with screenshots, settle Open items (with the owner where the
  reins say so), write specs for the next 3–5 steps, cut what doesn't serve the pillars.
- **Audit** (n % 10 == 0): parallel subagent sweeps (bugs, performance, mobile/touch UX, code health, docs vs code).
  Verify each finding yourself; fix the top issues; log the rest under "Debt" in `ROADMAP.md`. Archive old `LOG.md`
  entries. Add a few lines below on working together.
- **Learn** (end of some milestones): share with real players, collect what they did into `docs/inbox/`.

## Subagent brief (one per PR, every PR)
"Read `CLAUDE.md` and `docs/PROGRESS.md`, then only the docs Next up names. Do the Next up step as one PR on a fresh
branch from `origin/main`: build, run tests, record (VERSION, CHANGELOG, PROGRESS, LOG, decisions), push, open the PR.
Reply in ≤ 10 lines: PR number, what changed, test count, Claude-led picks, next step." The main conversation checks
the PR (diff, tests, a screenshot), merges per the merge rule with `npm run merge-pr -- <n>`, confirms the deploy
and republishes the playtest, then briefs the next PR's subagent (one at a time: each starts from the merged `main`).

## Since the last audit
- Audit 10: the owner drops ideas mid-chat and asks for them to be filed later; an inbox note on a side branch
  worked. Bookkeeping slips (lock-file version, LOG/PROGRESS drift) now fail tests instead of needing care.
- Audit 20: the owner asked for a 6-PR batch in one conversation (one-off, above the usual 3); it worked with one
  subagent per PR. CI's software WebGL runs the game slower than real time, so smoke checks poll for a state, never
  wait a fixed time (a fixed 700 ms wait failed in CI, PR 17). Parallel work in one checkout needs a git worktree for
  any side build, or the two builds overwrite each other's `dist/`. Owner reports from the phone ("looks clipped")
  are best checked by a smoke layout check at 390×844, 320×568 and a phone on its side.
- Audit 30: the owner asked for 6 PRs again and said "I will take all of your recommendations for now", so Shared
  mechanics picks went ahead on the recommended option, each logged as a decision with the options not taken
  (D-082, D-085); the owner can still undo any in one line. Subagent PR runs spent ~8 min on the local Playwright
  smoke: while iterating, run one smoke file through a small runner, and the full smoke once before the PR.
  A run without a subagent tool sweeps by hand; say so in the LOG. Stale branches holding processed inbox notes are
  listed in the LOG for the owner to delete (Claude does not delete branches).
- Hotfix 31: never merge until every check run on the PR head has conclusion success; a script must stop on failure
  (Audit 30 was merged red). The check: `npm run merge-pr -- <n>` (stops unless all green; `--check` only reports).
  A smoke budget in real seconds failed on a slow CI runner and passed on a rerun: walks, builds and gathers wait in
  game seconds (`untilSim`), the second broken "never a fixed time" rule, so now a helper.
  The smoke plays at low quality except the view checks: high in software WebGL starved CI (30 min, 12 fails).
- Audit 40: the owner asked for 6 PRs and answered 4 questions up front before bed; with the answers in hand the
  batch never stalled. CI's software WebGL needed smoke polls of 15–30 s and every UI timer in game time (B-029:
  a 3 s note on the wall clock vanished before the smoke saw it). A smoke that reads a screen point must wait for
  the camera to settle first (`steadyScreen`, B-030). No subagent tool in this run: the sweeps were by hand.
- Audit 50: the owner reported a feel problem from the phone ("hard to tap the ladder", "too easy to tap somewhere
  unintended", "better camera") and picked from options at once (all four camera ideas, "if they work well
  together"), so the batch never waited. A feel report is best checked by measuring it: a probe tapping a grid of
  points found 27 of 41 taps in a shelter climbed the ladder zoomed out, which no screenshot shows. PR 49's CI smoke
  failure was a test tapping under the view buttons (B-041); smoke map taps now go through `tapMap`, which refuses a
  point under the HUD, and a repo test holds every smoke to it. No subagent tool here either: sweeps by hand.
