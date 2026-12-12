# Worldtender: notes for Claude Code

Worldtender is a phone-first, isometric-style survival, base-building and terraforming game. Each scenario is a
broken world you restore, from a first shelter to a living ecosystem. Scenario 1 is a drained ocean you refill
(its final name is still open). TypeScript, Vite and Three.js; every model, texture and sound is made in code.
Plays fully on phone and PC.

The owner and Claude design it **together**. Who leads which area is in the **Reins** table in `docs/PROGRESS.md`.
How the owner likes to work, learned from their earlier projects, is in `docs/WORKFLOW.md`.

## Start of every conversation
1. If a start-up hook ran (Q-011), act on its status lines first (open PRs, unmerged branches).
   If it didn't run: `git fetch origin` and start from `origin/main`.
2. Read `docs/PROGRESS.md` only. It has the PR counter, the Reins table, the one **Next up**, and "Waiting on the owner".
3. Read only the docs that Next up names. `docs/INDEX.md` lists every doc and when to read it.
4. Anything in `docs/inbox/` besides `README.md`? Processing it is the first job.

## Reins: who decides what
- **Owner:** Claude offers 2–4 options (recommended first) and waits. Claude never invents names, story or world here.
- **Shared:** Claude offers options with a recommendation. If the owner is away, queue the question in
  `docs/QUESTIONS.md` and build the next ready item.
- **Claude:** Claude decides, builds, and lists every pick in the PR and the handoff ("change any with one line").
- The owner can take or hand over any area with one line. Update the table in the same PR and log a decision.
- **Never stall on a pending question.** The roadmap always keeps an item that needs nothing from the owner.
- A curious question ("could we…?", "what if…?") is not a request to change course. Answer it; let the owner decide.
- Doc lines are marked **Confirmed** (owner's call: changing one needs the owner), **Proposed** (may change freely)
  or **Open** (goes to `QUESTIONS.md`).

## Talking with the owner
- Short, plain replies. Explain a technical term the first time. Re-anchor after a gap ("we were about to do X").
- If a question repeats, answer it again plainly, without pointing out the repeat.
- Ask with the AskUserQuestion tool: up to 4 questions, 2–4 options each, recommended first, each readable on its own.
- Show, don't describe: a mock-up, screenshot or playable Artifact beats a paragraph. If text fails twice, draw it.
- Handoff: at most 5 lines (what changed, playtest link, what waits on the owner, next step), ending with
  "Say **continue** in a new conversation" when the batch is done. Never write prompts for the owner to paste.

## Work loop
- **"continue" alone** = up to **3 PRs** this conversation (hard cap), one topic each. **Every PR** (even a batch of
  one) goes to a fresh background subagent (brief in `docs/WORKFLOW.md`); check each result yourself (D-057).
- PR type rotates by the counter (n = the new PR's number): **Audit** if n % 10 == 0, **Design** if n % 5 == 0,
  otherwise **Build**. A milestone's end can add a **Learn** step (real players). Types: `docs/WORKFLOW.md`.
- Too big for one PR? Split so each slice leaves something playable, ship the first, put the rest in `ROADMAP.md`.
- Each PR: branch from `origin/main` → build → tests green → record (below) → push → open PR → merge per the
  merge rule in `PROGRESS.md` → confirm the Pages deploy. Never push to `main` directly, never force-push, never merge red.
- After pushing a playable change, publish or republish the built game as a private playtest Artifact (same link
  every time; it lives in `PROGRESS.md`) so the owner can play it on the phone before merging.

## Record (every PR)
- Bump `VERSION` (`0.<milestone>.<patch>`; the patch counts PRs and never resets; 1.0 = first public release).
- Player-facing entry at the top of `docs/CHANGELOG.md` (version must match).
- `docs/PROGRESS.md`: counter +1, exactly one Next up, update "Waiting on the owner". Keep it under 4 KB.
- One entry in `docs/LOG.md`: what changed, what you observed, bugs as B-xxx, every Claude-led pick.
- Decisions in `docs/decisions/` as D-xxx with the options not taken. Supersede, never silently edit.
- A rule asked for or learned goes into the docs **in the same PR**. **A rule broken twice gets a check**, not more words.

## Keeping context small
- Docs ≤ 8 KB each (`PROGRESS.md` ≤ 4 KB); code files ≤ 500 lines. Near the cap, split by topic.
  Nothing is deleted: old material moves word for word to `docs/archive/` (grep only).
- Grep or read line ranges; never read a whole big file. Mark code sections `// § name`.
- Tests print one line per failure and a count, never full logs. Iterate on one test file; run the full suite once before the PR.
- Use subagents when reading would far exceed the answer. Ask for one line per item back.
- One screenshot per visual change, at phone size (390×844) first.

## Hard technical rules (details in `docs/TECH.md`)
- Modules: `sim` (pure logic), `world`, `render`, `input`, `ui`, `audio`, `data`, `save`, `telemetry`, `pwa`. **`sim` imports only `sim`**,
  never Three.js, the DOM, real time or `Math.random`, so Vitest and bots run it headless.
- All models, textures and sounds are generated in code (realistic, smooth look per D-054; Web Audio). No image, model, font or
  audio files, no CDNs. Exception: `share.png` / app icons, generated by a tool script.
- Three.js is the one runtime dependency. Any other needs a Design-PR decision.
- Content (scenarios, stages, weather, events, creatures, blueprints, resources) is JSON in `data`, not code.
- Seeded randomness with a separate salt per draw. Tuning numbers live in config/data, not scattered in code.
- Touch, mouse and keyboard reach every action. Touch targets ≥ 44 px. Portrait first; landscape works.
- Wrap every `localStorage` access in try/catch. Save shape changes bump `SAVE_FORMAT` with an upgrade step and a test.
- Debug handle `window.__wt` (game state, renderer). Tests rely on it.
- Original work only: no names, text, art, sounds or UI layout from Planet Crafter or any other game (`docs/VISION.md`).

## Verification habits (from the owner's other games)
- Measure before deciding: frame time on a throttled CPU, text width on the narrowest phone, outcomes over many seeds.
- A new test must fail on the old code: prove it once.
- Bots are evidence, not players: include a "novice" bot, and believe real players over bots.
- Check every change against: pause/resume, a save from an older version, the page hidden then shown, a tiny phone.
