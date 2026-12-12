#!/bin/bash
# Worldtender start-up hook (D-037): sync git, flag open PRs and unmerged branches,
# install npm packages when package files changed. Prints short status lines for Claude.
# Never blocks a session: git/GitHub problems only print a warning.
set -uo pipefail
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0

say() { echo "[start-up] $*"; }

# § git sync
if git fetch --quiet --prune origin 2>/dev/null; then
  branch=$(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo "?")
  behind=$(git rev-list --count HEAD..origin/main 2>/dev/null || echo "?")
  say "branch $branch; $behind commit(s) behind origin/main (start new work from origin/main)"
  if [ -n "$(git status --porcelain 2>/dev/null)" ]; then say "WARNING: uncommitted changes in the checkout"; fi
  # § unmerged branches: remote branches with commits that main lacks
  unmerged=""
  for ref in $(git for-each-ref --format='%(refname:short)' refs/remotes/origin | grep -v -e '^origin/main$' -e '^origin/HEAD$' -e '^origin$'); do
    n=$(git rev-list --count "origin/main..$ref" 2>/dev/null || echo 0)
    if [ "$n" -gt 0 ]; then unmerged="$unmerged ${ref#origin/}($n)"; fi
  done
  if [ -n "$unmerged" ]; then say "UNMERGED branches (commits not on main):$unmerged"; else say "no unmerged branches"; fi
else
  say "WARNING: git fetch failed; run 'git fetch origin' before starting"
fi

# § open PRs
if command -v gh >/dev/null 2>&1; then
  repo=$(git remote get-url origin 2>/dev/null | sed -E 's#.*github\.com[:/]##; s#\.git$##; s#^git/##')
  case "$repo" in */*) ;; *) repo="Avatar-Coco-Love/worldtender";; esac
  prs=$(timeout 20 gh api "repos/$repo/pulls?state=open&per_page=100" --jq '.[] | "#\(.number) \(.head.ref): \(.title)"' 2>/dev/null)
  if [ $? -ne 0 ]; then say "could not list open PRs (GitHub unreachable)"
  elif [ -n "$prs" ]; then say "OPEN PRs:"; echo "$prs" | sed 's/^/[start-up]   /'
  else say "no open PRs"; fi
fi

# § inbox
extra=$(ls docs/inbox 2>/dev/null | grep -v '^README.md$' || true)
if [ -n "$extra" ]; then say "INBOX has owner drops: $(echo $extra)"; fi

# § npm install, only when package files changed since the last good install (remote sessions only)
if [ "${CLAUDE_CODE_REMOTE:-}" = "true" ] && [ -f package.json ]; then
  hashes=node_modules/.session-start.sha256
  if ! sha256sum --check --status "$hashes" 2>/dev/null; then
    rm -f "$hashes"
    if npm install --no-audit --no-fund --loglevel=error >/dev/null 2>&1; then
      sha256sum .claude/hooks/session-start.sh package.json package-lock.json 2>/dev/null > "$hashes" || rm -f "$hashes"
      say "npm packages installed"
    else
      say "WARNING: npm install failed; run it by hand"
    fi
  fi
fi
exit 0
