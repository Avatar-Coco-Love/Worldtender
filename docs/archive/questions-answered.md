# Answered questions (word for word; grep only)

## Answered 2026-12-12
- **Q-001 Merge rule.** Who merges PRs? (a) Claude merges its own once CI is green, as in Watershed (recommended:
  keeps "continue" batches moving); (b) the owner merges every PR after playing the Artifact (as in Gloamdeep).
- **Q-011 Start-up hook.** Your other repos have a `.claude/` start-up hook that syncs git and flags open PRs and
  stale branches, plus a list of pre-approved git/test commands. Add the same here? (Recommended: yes. It changes
  what sessions may run without asking, so it needs your explicit OK.)
- **Q-013 Which ideas from `IDEAS.md` go into v1?** Claude's recommended set is tagged **v1?**. (Owner/Shared)
- Answers: Q-001 → D-036, Q-011 → D-037, Q-013 → D-035.
