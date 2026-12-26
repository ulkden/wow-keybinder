#!/usr/bin/env bash
# The one definition of the gate: used locally and by the CI `check` job.
# The checks don't depend on each other, so they run side by side. An early failure never hides the
# others: every check is reported, with its output if it failed.
# Works on macOS bash 3.2 and on Ubuntu.
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.." || exit 1
[ -d node_modules ] || { echo "gate.sh: run npm ci first" >&2; exit 1; }

out=$(mktemp -d) || exit 1
names=()
pids=()
cleanup() { # stops only what this script started
  local pid
  for pid in ${pids[@]+"${pids[@]}"}; do kill "$pid" 2>/dev/null || true; done
  rm -rf "$out"
}
trap cleanup EXIT
trap 'exit 130' INT TERM

start() { # name command...
  local name=$1
  shift
  "$@" >"$out/$name" 2>&1 &
  names+=("$name")
  pids+=("$!")
}

build_and_budget() { npm run --silent build && npm run --silent budget; }

start guard .claude/hooks/guard-test.sh
start orchestrate scripts/orchestrate-test.sh
start format npm run --silent format:check
start lint npm run --silent lint
start types npm run --silent check
start tests npm test --silent
start build build_and_budget

failed=0
summary=
for i in "${!names[@]}"; do
  name=${names[$i]}
  if wait "${pids[$i]}"; then
    summary="${summary}ok    $name"$'\n'
  else
    failed=1
    summary="${summary}FAIL  $name"$'\n'
    echo "--- $name ---"
    cat "$out/$name"
  fi
done
pids=()
echo "--- gate summary ---"
printf '%s' "$summary"
grep -h '^initial JavaScript' "$out/build" || true
exit "$failed"
