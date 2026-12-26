#!/usr/bin/env bash
# Table test for guard.sh. Runs from scripts/gate.sh, and so in CI.
set -uo pipefail
guard="$(cd "$(dirname "$0")" && pwd)/guard.sh"
fails=0
count=0

# Two throwaway repos, so that the result doesn't depend on the branch this runs from.
repos=$(mktemp -d)
trap 'rm -rf "$repos"' EXIT
git init -q "$repos/main" && git -C "$repos/main" symbolic-ref HEAD refs/heads/main
git init -q "$repos/feat" && git -C "$repos/feat" symbolic-ref HEAD refs/heads/feat/x

# check <allow|block> <command> [agent_id] [main|feat]
check() {
  local want=$1 cmd=$2 agent=${3:-} branch=${4:-feat} got rc
  jq -n --arg c "$cmd" --arg a "$agent" --arg d "$repos/$branch" \
    '{tool_name: "Bash", cwd: $d, tool_input: {command: $c}} + (if $a == "" then {} else {agent_id: $a} end)' |
    "$guard" 2>/dev/null
  rc=$?
  case $rc in 0) got=allow ;; 2) got=block ;; *) got="exit $rc" ;; esac
  count=$((count + 1))
  if [ "$got" != "$want" ]; then
    echo "FAIL want $want, got $got (on $branch): $cmd" >&2
    fails=$((fails + 1))
  fi
}

check allow 'ls -la'
check allow 'git status' '' main
check allow 'git pull origin main'
check allow 'git fetch origin main' '' main
check allow 'git log origin/main..HEAD'

# Pushing a feature branch is fine.
check allow 'git push'
check allow 'git push origin'
check allow 'git push -u origin feat/T-04-core-model'
check allow 'git push --set-upstream origin HEAD'
check allow 'git push origin feat/main-menu'
check allow 'git push origin main-menu'
check allow 'git push origin feat/x 2>&1 | tail -3'
check allow 'git push origin --delete feat/x'
check allow 'git push -u origin feat/x' '' main

# Nothing reaches main except through a pull request.
check block 'git push origin main'
check block 'git push -u origin main'
check block 'git push origin "main"'
check block 'git push origin HEAD:main'
check block 'git push origin feat/x:main'
check block 'git push origin HEAD:refs/heads/main'
check block 'git push origin :main'
check block 'git push origin feat/x main'
check block 'git push --delete origin main'
check block 'git -C /tmp/x push origin main'
check block 'git -c a=b push origin main'
check block 'npm test && git push origin main'
check block '(git push origin main)'
check block 'x=$(git push origin main)'
check block $'git push \\\n  origin main'
check block $'git status\ngit push origin main'
check block 'git push -o ci.skip origin main'
check block 'git push' '' main
check block 'git push origin' '' main
check block 'git push -u origin HEAD' '' main
check block 'git push 2>&1' '' main
check block 'git push origin HEAD:heads/main'
check block 'git push --all origin'
check block 'git push --mirror'

# The branch can change inside the command, or belong to another folder.
check block 'git checkout main && git push'
check block 'git switch main; git push origin HEAD'
check block $'git checkout main\ngit push'
check block "cd $repos/main && git push"
check block "git -C $repos/main push"
check block 'git -C ../main push'
check block "git -C $repos/main push origin HEAD"
check block "git -C $repos/none push"
check allow "git -C $repos/feat push" '' main
check allow "git -C $repos push origin feat/x" '' main
check allow "cd $repos/feat && git push -u origin feat/x"
check allow 'git switch -c feat/y && git push -u origin feat/y'
check allow 'git push && git switch other'
check allow 'git push && git checkout main'

# No force pushes.
check block 'git push --force'
check block 'git push -f origin feat/x'
check block 'git push -uf origin feat/x'
check block 'git push origin feat/x --force-with-lease'
check block 'git push --force-with-lease=feat/x origin feat/x'
check block 'git push origin +feat/x'

# Only the main session merges.
check allow 'gh pr merge 3 --squash'
check allow 'gh -R o/r pr merge 3 --squash'
check block 'gh pr merge 3 --squash' agent-1
check block 'gh pr merge' agent-1
check block 'gh -R o/r pr merge 3 --squash' agent-1
check block 'gh pr -R o/r merge 3' agent-1
check block 'gh pr --repo=o/r merge 3' agent-1
check block 'git status && gh pr merge 3 --auto' agent-1
check block 'gh api -X PUT repos/o/r/pulls/3/merge' agent-1
check block 'gh api graphql -f query="mutation { mergePullRequest(input: {}) { clientMutationId } }"' agent-1
check allow 'gh pr view 3' agent-1
check allow 'gh pr view 3 --json mergeable,mergeStateStatus' agent-1
check allow 'gh pr list --state merged' agent-1
check allow 'gh pr comment 3 --body "wait for merge"' agent-1
check allow 'gh api repos/o/r/pulls/3/merge_status' agent-1

# Input the guard can't read must block.
for bad in '' 'not json' '{}' '{"tool_input":{"command":null}}'; do
  count=$((count + 1))
  rc=0
  printf '%s' "$bad" | "$guard" 2>/dev/null || rc=$?
  if [ "$rc" -ne 2 ]; then # only exit 2 blocks a call
    echo "FAIL want exit 2, got $rc for input: '$bad'" >&2
    fails=$((fails + 1))
  fi
done

echo "guard-test: $((count - fails))/$count passed"
[ "$fails" -eq 0 ]
