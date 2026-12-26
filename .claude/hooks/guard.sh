#!/usr/bin/env bash
# PreToolUse guard for agent Bash calls. Exit 2 blocks the call; stderr tells the agent why.
# It blocks pushes to main and force pushes by anyone, and PR merges by subagents.
# It stops mistakes, not a determined bypass: it only reads the command text. Branch protection on
# GitHub is the real barrier.
set -uo pipefail

block() {
  echo "guard: $1" >&2
  exit 2
}

input=$(cat) || block "could not read the hook input"
command -v jq >/dev/null || block "jq is required"
cmd=$(jq -er '.tool_input.command | strings' <<<"$input" 2>/dev/null) || block "could not parse the hook input"
agent=$(jq -r '.agent_id // empty' <<<"$input" 2>/dev/null) || block "could not parse the hook input"
cwd=$(jq -r '.cwd // empty' <<<"$input" 2>/dev/null) || block "could not parse the hook input"

# Join continued lines, then drop quotes so "main" and 'main' look like main.
flat=${cmd//$'\\\n'/ }
flat=$(tr -d "\"'" <<<"$flat")
has() { grep -Eq -- "$1" <<<"$flat"; }

start='(^|[;&|(`{[:space:]/])'
# Any flags between a command and its subcommand, each with an optional value.
opts='([[:space:]]+-[^[:space:]]+([[:space:]]+[^-[:space:]][^[:space:]]*)?)*'

# The branch that a push without a refspec, or of HEAD, would go to.
on_main() { [ "$(git -C "${cwd:-.}" symbolic-ref --short -q HEAD 2>/dev/null)" = main ]; }

# Every git push, one per line, from the word push to the end of that simple command.
while IFS= read -r call; do
  [ -n "$call" ] || continue
  read -ra words <<<"$(sed -E "s/^.*git$opts[[:space:]]+push//" <<<"$call")"
  positional=0
  refspecs=0
  skip=0
  for word in ${words[@]+"${words[@]}"}; do
    if [ "$skip" -eq 1 ]; then skip=0; continue; fi
    word=${word%%[)\`\}]*}
    case $word in
      '') continue ;;
      -o | --push-option | --receive-pack | --exec) skip=1; continue ;;
      --force | --force-with-lease* | --force-if-includes) block "force pushes aren't allowed" ;;
      --mirror | --all | --branches) block "push one named branch, not $word" ;;
      --*) continue ;;
      -*f*) block "force pushes aren't allowed" ;;
      -*) continue ;;
      *[\<\>]*) continue ;;
    esac
    positional=$((positional + 1))
    [ "$positional" -gt 1 ] || continue # the first one is the remote
    refspecs=$((refspecs + 1))
    case $word in +*) block "force pushes aren't allowed" ;; esac
    target=${word##*:}
    case ${target#refs/heads/} in
      main) block "main changes only through pull requests" ;;
      HEAD | @) on_main && block "you are on main: create a branch first" ;;
    esac
  done
  if [ "$refspecs" -eq 0 ] && on_main; then block "you are on main: create a branch first"; fi
done < <(grep -Eo "${start}git$opts[[:space:]]+push([[:space:]][^;&|]*|\$)" <<<"$flat")

# Only the subcommand counts: `gh pr view --json mergeable` is fine.
if [ -n "$agent" ]; then
  has "gh$opts[[:space:]]+pr$opts[[:space:]]+merge([[:space:];&|)]|\$)" && block "only the orchestrator merges"
  has "gh[[:space:]]+api[[:space:]][^;&|]*/merge([[:space:];&|)]|\$)" && block "only the orchestrator merges"
  has '(mergePullRequest|enablePullRequestAutoMerge)' && block "only the orchestrator merges"
fi
exit 0
