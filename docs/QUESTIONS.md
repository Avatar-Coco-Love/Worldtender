# Open questions

Each with options and a recommendation. Ask with AskUserQuestion when the reins say so; answered ones become a
decision (D-xxx) and move to `archive/questions-answered.md`.

- **Q-001 Merge rule.** Who merges PRs? (a) Claude merges its own once CI is green, as in Watershed (recommended:
  keeps "continue" batches moving); (b) the owner merges every PR after playing the Artifact (as in Gloamdeep).
- **Q-002 The owner's twists.** What unique ideas does the owner have beyond rising water, multiple scenarios,
  calm/hostile balance and phone-first play? Fragments welcome. (Owner)
- **Q-003 Scenario 1's name.** Tidewright is taken (D-003). Claude offers a list of options when asked. (Owner)
- **Q-004 Names for the drone and the radio voice** (and who the radio voice is: the contracting company, a guild,
  one person). (Owner)
- **Q-005 Research station.** In or out? If in, it should differ from stage unlocks, salvage and tending: e.g.
  spend materials and time to unlock upgrade tiers of known blueprints. Discuss before M4's crafting step.
- **Q-006 Money and stores.** Free for now (D-027). Later: Google Play / Steam, price, supporter extra?
- **Q-007 Stage thresholds** for Water, Current and Life per stage (Shared; Claude proposes in a Design PR).
- **Q-008 Survival numbers** (meter sizes, drain and refill rates) (Shared; Design PR before M4).
- **Q-009 Scenario 1 content lists:** materials, machines, gear, species, salvage logs, final machine, ending
  (mechanics Shared, names Owner).
- **Q-010 Water rise within a stage:** small announced steps as the Water meter grows, or only at stage changes?
  (Recommended: small steps, so the map changes often.)
- **Q-011 Start-up hook.** Your other repos have a `.claude/` start-up hook that syncs git and flags open PRs and
  stale branches, plus a list of pre-approved git/test commands. Add the same here? (Recommended: yes. It changes
  what sessions may run without asking, so it needs your explicit OK.)
- **Q-012 Feedback and telemetry destination.** GitHub Pages is static, so the feedback button and play stats need
  somewhere to send to. Options: (a) a tiny free serverless endpoint the owner sets up (recommended once players
  arrive); (b) feedback opens a pre-filled GitHub issue or email, no stats; (c) stats stay on the device and the
  feedback button copies a report to paste. Needed by M7.
- **Q-013 Which ideas from `IDEAS.md` go into v1?** Claude's recommended set is tagged **v1?**. (Owner/Shared)
