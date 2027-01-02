#!/usr/bin/env bash
# Tests scripts/orchestrate.sh and .claude/hooks/orchestrator-event.sh without a real claude or tmux.
# Each case builds a temporary git repo with fakes on PATH: a fake `tmux` that runs the session command in
# the background and understands only the calls the supervisor should make, and a fake `claude` that plays
# a script (state writes and hook events) and leaves when it receives /exit. Fakes log every call, and a
# call outside our own tmux server or session is a violation. Runs in the gate.
# ORCH_UNDER_TEST and HOOK_UNDER_TEST point at other copies of the two scripts, to try a deliberate break.
# Works on macOS bash 3.2 and on Ubuntu.
set -uo pipefail
unset KEYBINDER_ORCH_QUIET # a quiet session has it set; the cases that need it set it themselves
src=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
orch_script=${ORCH_UNDER_TEST:-$src/scripts/orchestrate.sh}
hook_script=${HOOK_UNDER_TEST:-$src/.claude/hooks/orchestrator-event.sh}

# The cases take a few seconds each, mostly waiting, so they run in lanes side by side: lane k takes every
# eighth case. Without ORCH_TEST_LANE this script starts the lanes and adds up their results.
lanes=8
if [ -z "${ORCH_TEST_LANE:-}" ]; then
  lane_dir=$(mktemp -d)
  lane_pids=""
  stop_lanes() { # only the lanes this script started
    local pid
    for pid in $lane_pids; do kill "$pid" 2>/dev/null || true; done
    rm -rf "$lane_dir"
  }
  trap stop_lanes EXIT
  trap 'exit 130' INT TERM
  for k in $(seq 0 $((lanes - 1))); do
    ORCH_TEST_LANE=$k bash "${BASH_SOURCE[0]}" >"$lane_dir/$k" 2>&1 &
    lane_pids="$lane_pids $!"
  done
  # A lane counts only if it ends with its own summary line, an exit status that fits it, and as many
  # "ran" lines as it says. Every defined case must have run exactly once. The list of cases comes from the
  # script itself (ORCH_TEST_LIST), not from a number kept by hand.
  bad=0
  total=0
  failed=0
  k=0
  for pid in $lane_pids; do
    st=0
    wait "$pid" || st=$?
    f=$lane_dir/$k
    nsum=$(grep -c '^orchestrate-test: ' "$f")
    if [ "$nsum" -ne 1 ]; then
      echo "orchestrate-test: lane $k ended without its summary line (exit status $st)"
      bad=1
    else
      c=$(sed -n 's/^orchestrate-test: \([0-9]*\) cases, \([0-9]*\) failed$/\1/p' "$f")
      fl=$(sed -n 's/^orchestrate-test: \([0-9]*\) cases, \([0-9]*\) failed$/\2/p' "$f")
      nran=$(grep -c '^orchestrate-test-ran: ' "$f")
      if [ -z "$c" ] || [ -z "$fl" ]; then
        echo "orchestrate-test: lane $k has a summary line that cannot be read"
        bad=1
      else
        total=$((total + c))
        failed=$((failed + fl))
        if [ "$c" -ne "$nran" ]; then
          echo "orchestrate-test: lane $k says $c cases but ran $nran"
          bad=1
        fi
        if { [ "$fl" -eq 0 ] && [ "$st" -ne 0 ]; } || { [ "$fl" -gt 0 ] && [ "$st" -ne 1 ]; }; then
          echo "orchestrate-test: lane $k exit status $st does not fit its summary ($fl failed)"
          bad=1
        fi
      fi
    fi
    k=$((k + 1))
  done
  want=$(ORCH_TEST_LIST=1 ORCH_TEST_LANE=0 bash "${BASH_SOURCE[0]}" 2>&1 | sed -n 's/^orchestrate-test-defined: //p' | sort -n)
  got=$(cat "$lane_dir"/* | sed -n 's/^orchestrate-test-ran: //p' | sort -n)
  if [ -z "$want" ] || [ "$want" != "$got" ]; then
    echo "orchestrate-test: the cases that ran are not the cases that are defined (each exactly once):"
    diff <(printf '%s\n' "$want") <(printf '%s\n' "$got") | sed 's/^/  /'
    bad=1
  fi
  cat "$lane_dir"/* | grep -v '^orchestrate-test'
  printf 'orchestrate-test: %d cases, %d failed\n' "$total" "$failed"
  [ "$failed" -eq 0 ] && [ "$bad" -eq 0 ]
  exit $?
fi
lane=$ORCH_TEST_LANE
turn=0

fails=0
cases=0
root=$(mktemp -d)
bin=$root/bin
mkdir -p "$bin"
export GIT_AUTHOR_NAME=t GIT_AUTHOR_EMAIL=t@t GIT_COMMITTER_NAME=t GIT_COMMITTER_EMAIL=t@t

kill_fakes() {
  local f pid
  for f in "$root"/case*/fake/sess.pid "$root"/case*/fake/claude.pid "$root"/case*/fake/probe.pid "$root"/case*/helper.pid; do
    [ -f "$f" ] || continue
    pid=$(cat "$f")
    kill "$pid" 2>/dev/null || true
    rm -f "$f" # a later process could reuse the id
  done
}
cleanup() {
  kill_fakes
  rm -rf "$root"
}
trap cleanup EXIT
trap 'exit 130' INT TERM

# --- The fakes ---

cat >"$bin/tmux" <<'FAKE'
#!/usr/bin/env bash
echo "$*" >>"$FAKE/tmux.log"
bad() { echo "$*" >>"$FAKE/violations"; }
if [ "${1:-}" != -L ] || [ "${2:-}" != keybinder-orchestrator ]; then
  bad "not our server: $*"
  exit 1
fi
shift 2
sub=${1:-}
shift
alive() { [ -f "$FAKE/sess.pid" ] && kill -0 "$(cat "$FAKE/sess.pid")" 2>/dev/null; }
case "$sub" in
  new-session)
    if alive; then echo "duplicate session" >&2; exit 1; fi
    dir=.
    while [ $# -gt 1 ]; do
      case $1 in
        -d) shift ;;
        -s) [ "$2" = keybinder ] || bad "unexpected session name $2"; shift 2 ;;
        -c) dir=$2; shift 2 ;;
        *) bad "unexpected new-session argument $1"; shift ;;
      esac
    done
    # With the mode "linger", the tmux session outlives claude, as if tmux were slow to let go.
    if [ -f "$FAKE/linger" ]; then
      (cd "$dir" && bash -c "$1"; exec sleep 30) </dev/null >/dev/null 2>&1 &
    else
      (cd "$dir" && exec bash -c "$1") </dev/null >/dev/null 2>&1 &
    fi
    echo $! >"$FAKE/sess.pid"
    ;;
  has-session)
    [ "$1" = -t ] && [ "$2" = keybinder ] || bad "has-session on $*"
    alive
    ;;
  send-keys)
    [ "$1" = -t ] && [ "$2" = keybinder ] || bad "send-keys to $*"
    shift 2
    # As real tmux does when the session has just gone, or in the mode "sendkeys-fail": nothing arrives.
    if [ -f "$FAKE/sendkeys-fail" ] || ! alive; then exit 1; fi
    echo "$*" >>"$FAKE/keys.log"
    echo "$(date +%s) $*" >>"$FAKE/keys.times"
    ;;
  kill-session)
    [ "$1" = -t ] && [ "$2" = keybinder ] || bad "kill-session on $*"
    if [ -f "$FAKE/claude.pid" ]; then kill "$(cat "$FAKE/claude.pid")" 2>/dev/null; fi
    if alive; then kill "$(cat "$FAKE/sess.pid")" 2>/dev/null; fi
    for _ in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do alive || break; sleep 0.1; done
    ;;
  *) bad "unexpected tmux command $sub $*"; exit 1 ;;
esac
FAKE

cat >"$bin/caffeinate" <<'FAKE'
#!/usr/bin/env bash
echo "$*" >>"$FAKE/caffeinate.log"
FAKE

cat >"$bin/claude" <<'FAKE'
#!/usr/bin/env bash
. "$FAKE/lib.sh"
echo "$PWD $*" >>"$FAKE/claude-args.log"
{ echo "call: $*"; env | grep -E '^(CLAUDE|ANTHROPIC)' || true; echo "events=${KEYBINDER_ORCH_EVENTS:-}"; } >>"$FAKE/claude-env.log"
case " $* " in
  *" -p "*)
    date +%s >>"$FAKE/probe-times.log"
    first=$(head -n 1 "$FAKE/probes" 2>/dev/null || true)
    sed '1d' "$FAKE/probes" >"$FAKE/probes.new" 2>/dev/null && mv "$FAKE/probes.new" "$FAKE/probes"
    case "${first:-false}" in
      hang) echo $$ >"$FAKE/probe.pid"; exec sleep 300 ;;
      true) echo '{"is_error":true,"api_error_status":429,"result":"limited"}' ;;
      false) echo '{"is_error":false,"api_error_status":null,"result":"ok"}' ;;
      raw:*) echo "${first#raw:}" ;;
      err:*) echo "${first#err:}" >&2; exit 1 ;;
      *) echo "$first" ;;
    esac
    exit 0
    ;;
esac
n=$(($(cat "$FAKE/count" 2>/dev/null || echo 0) + 1))
echo "$n" >"$FAKE/count"
echo $$ >"$FAKE/claude.pid"
export CLAUDE_PROJECT_DIR=$PWD
KEYS_BASE=$(wc -l <"$FAKE/keys.log" 2>/dev/null | tr -d ' ')
export KEYS_BASE
[ ! -f "$FAKE/session-$n" ] || . "$FAKE/session-$n"
wait_s 100
FAKE

cat >"$bin/lib.sh" <<'FAKE'
# Helpers for the scripts a fake session plays.
want_exit() { # have enough /exit lines arrived since this session started?
  local n
  n=$(tail -n +$((${KEYS_BASE:-0} + 1)) "$FAKE/keys.log" 2>/dev/null | grep -c '/exit' || true)
  [ "${n:-0}" -ge "$(cat "$FAKE/exits-needed" 2>/dev/null || echo 1)" ]
}
wait_s() { # seconds; leaves as soon as it is told to exit
  local i=0 max
  max=$(awk -v s="$1" 'BEGIN { print int(s * 5) }')
  while [ "$i" -lt "$max" ]; do
    ! want_exit || exit 0
    sleep 0.2
    i=$((i + 1))
  done
}
st() { # status feature step
  printf 'status: %s\nfeature: %s\nstep: %s\n\nbranch: x\n' "$1" "$2" "$3" >"$CLAUDE_PROJECT_DIR/.claude/state/o.tmp"
  mv "$CLAUDE_PROJECT_DIR/.claude/state/o.tmp" "$CLAUDE_PROJECT_DIR/.claude/state/orchestrator.md"
}
ev() { # event [error] [agent_id] [notification_type]
  jq -nc --arg e "$1" --arg err "${2:-}" --arg a "${3:-}" --arg n "${4:-}" \
    '{hook_event_name: $e, prompt: "SECRET"} + (if $err != "" then {error: $err} else {} end) + (if $a != "" then {agent_id: $a} else {} end) + (if $n != "" then {notification_type: $n} else {} end)' |
    "$CLAUDE_PROJECT_DIR/.claude/hooks/orchestrator-event.sh"
}
commit() { git -C "$CLAUDE_PROJECT_DIR" commit -q --allow-empty -m x; }
FAKE
chmod +x "$bin/tmux" "$bin/caffeinate" "$bin/claude"

# --- The cases ---

# new_case <name> <status> [feature] [step]: a fresh repo in $t, with the state file written unless status is "-".
new_case() {
  cases=$((cases + 1))
  case_start=$SECONDS
  name=$1
  t=$root/case$cases
  mkdir -p "$t/scripts" "$t/.claude/hooks" "$t/fake"
  cp "$orch_script" "$t/scripts/orchestrate.sh"
  cp "$hook_script" "$t/.claude/hooks/orchestrator-event.sh"
  cp "$bin/lib.sh" "$t/fake/lib.sh"
  cp "$src/.claude/orchestrator-settings.json" "$t/.claude/orchestrator-settings.json"
  : >"$t/fake/violations"
  (cd "$t" && git init -q && git commit -q --allow-empty -m init)
  if [ "$2" != - ]; then
    mkdir -p "$t/.claude/state"
    printf 'status: %s\nfeature: %s\nstep: %s\n\nbranch: x\n' "$2" "${3:-F-06}" "${4:-plan}" >"$t/.claude/state/orchestrator.md"
  fi
  o_stall=30 o_probe=0.5 o_close=1 o_pause=0.2 o_status=1 o_ptimeout=5
  problems=""
  out=""
  rc=0
}

sess() { printf '%s\n' "$2" >"$t/fake/session-$1"; } # n, script

# run_orch [args]: sets rc and out. A run that takes over 40 s is killed.
run_orch() {
  local pid waited=0
  (cd "$t" && exec env FAKE="$t/fake" PATH="$bin:$PATH" ORCH_POLL=0.2 ORCH_STALL_SECS=$o_stall ORCH_PROBE_SECS=$o_probe \
    ORCH_CLOSE_SECS=$o_close ORCH_KEY_PAUSE=$o_pause ORCH_STATUS_SECS=$o_status ORCH_PROBE_TIMEOUT=$o_ptimeout CLAUDECODE=1 CLAUDE_CODE_X=1 ANTHROPIC_API_KEY=sk-test \
    bash scripts/orchestrate.sh "$@" >"$t/out" 2>&1) &
  pid=$!
  while kill -0 "$pid" 2>/dev/null && [ "$waited" -lt 400 ]; do
    sleep 0.1
    waited=$((waited + 1))
  done
  if kill -0 "$pid" 2>/dev/null; then
    kill -9 "$pid" 2>/dev/null
    rc=124
  else
    rc=0
    wait "$pid" || rc=$?
  fi
  out=$(cat "$t/out")
}

expect() { # description, then a command that must succeed
  local desc=$1
  shift
  "$@" >/dev/null 2>&1 || problems="$problems
    - $desc"
}
not() { ! "$@"; }
has() { grep -Fq -- "$1" <<<"$out"; }
lacks() { ! grep -Fq -- "$1" <<<"$out"; }
count() { cat "$t/fake/count" 2>/dev/null || echo 0; }
status_now() { sed -n 's/^status: //p' "$t/.claude/state/orchestrator.md"; }
feature_now() { sed -n 's/^feature: //p' "$t/.claude/state/orchestrator.md"; }
pid_alive() { [ -f "$1" ] && kill -0 "$(cat "$1")" 2>/dev/null; }
session_alive() { pid_alive "$t/fake/sess.pid"; }
keys() { tr '\n' ',' <"$t/fake/keys.log" 2>/dev/null; }

finish() {
  expect "no fake was misused (see violations)" [ ! -s "$t/fake/violations" ]
  expect "the lock is gone" [ ! -e "$t/.claude/state/orchestrator.lock" ]
  if session_alive; then
    expect "the session is left open only where the case says so" [ "$left_open" = 1 ]
    kill "$(cat "$t/fake/sess.pid")" 2>/dev/null
  fi
  if [ -f "$t/fake/claude.pid" ]; then kill "$(cat "$t/fake/claude.pid")" 2>/dev/null; fi
  if [ -f "$t/fake/probe.pid" ]; then kill "$(cat "$t/fake/probe.pid")" 2>/dev/null; fi
  left_open=0
  if [ -n "$problems" ]; then
    echo "FAIL  $name$problems"
    echo "      exit code $rc, sessions $(count), keys: $(keys)"
    echo "      output was:"
    sed 's/^/        /' <<<"$out"
    fails=$((fails + 1))
  else
    echo "ok    $name ($((SECONDS - case_start)) s)"
  fi
}
left_open=0

# run_case <function> [args]: runs the case if it is this lane's turn.
run_case() {
  turn=$((turn + 1))
  if [ -n "${ORCH_TEST_LIST:-}" ]; then echo "orchestrate-test-defined: $turn"; return 0; fi
  [ $((turn % lanes)) -eq "$lane" ] || return 0
  echo "orchestrate-test-ran: $turn"
  "$@"
}

# bash loses a SIGINT that arrives during a command substitution, so the Ctrl-C cases signal the script from
# inside a nap: a fake `sleep`, which only those cases put on the supervisor's PATH, sends it.
nap_signaller() {
  mkdir "$t/fake/bin"
  # 0.2 is the ORCH_POLL of those cases, so the hung probe's `sleep 300` never sends. The $PPID check keeps
  # the fake session's own `sleep` calls from sending.
  cat >"$t/fake/bin/sleep" <<'FAKE'
#!/usr/bin/env bash
if [ "$1" = 0.2 ] && [ "$(cat "$FAKE/send.pid" 2>/dev/null)" = "$PPID" ] && mv "$FAKE/send.pid" "$FAKE/sent"; then
  kill -"$(cat "$FAKE/send.sig")" "$PPID"
fi
exec /bin/sleep "$@"
FAKE
  chmod +x "$t/fake/bin/sleep"
}
signal_in_nap() { # signal, pid
  echo "$1" >"$t/fake/send.sig"
  echo "$2" >"$t/fake/send.pid.new" && mv "$t/fake/send.pid.new" "$t/fake/send.pid"
}

# A feature that finishes: the status is set, a Stop comes while it is still `working`, then `continue` and a Stop.
FINISH='st working F-06 build
ev PostToolUse
ev Stop
wait_s 0.5
st continue F-07 plan
ev Stop'

case_1() {
  new_case "an unknown argument, or two, prints usage and exits 2" working
  run_orch --twice
  expect "exit 2" [ "$rc" -eq 2 ]
  expect "usage" has usage
  run_orch --once --once
  expect "two arguments: exit 2" [ "$rc" -eq 2 ]
  expect "no session" [ "$(count)" -eq 0 ]
  finish
}
run_case case_1

case_missing() { # tool
  missing=$1
  new_case "$missing is missing" working
  mkdir "$t/sysbin"
  # System tools come from PATH, the two fakes from $bin: a real claude or tmux must not matter.
  for tool in bash env sed tr date sleep mkdir rm mv cat git head tail wc kill dirname awk grep jq; do
    [ "$tool" = "$missing" ] || ln -s "$(command -v "$tool")" "$t/sysbin/$tool"
  done
  for tool in claude tmux; do
    [ "$tool" = "$missing" ] || ln -s "$bin/$tool" "$t/sysbin/$tool"
  done
  rc=0
  out=$(cd "$t" && env FAKE="$t/fake" PATH="$t/sysbin" /bin/bash scripts/orchestrate.sh 2>&1) || rc=$?
  expect "exit 1" [ "$rc" -eq 1 ]
  expect "names the tool" has "$missing is not installed"
  expect "no session" [ "$(count)" -eq 0 ]
  finish
}
for tool in claude tmux jq; do run_case case_missing "$tool"; done

case_2() {
  new_case "the state file is missing" -
  run_orch
  expect "exit 1" [ "$rc" -eq 1 ]
  expect "says why" has "orchestrator.md"
  expect "no session" [ "$(count)" -eq 0 ]
  finish
}
run_case case_2

case_3() {
  new_case "the state file has no valid status" bogus
  run_orch
  expect "exit 1" [ "$rc" -eq 1 ]
  expect "no session" [ "$(count)" -eq 0 ]
  finish
}
run_case case_3

case_4() {
  new_case "phase-done at the start exits 0 without a session" phase-done
  run_orch
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "says so" has "nothing is left"
  expect "no session" [ "$(count)" -eq 0 ]
  finish
}
run_case case_4

case_5() {
  new_case "the session is started as specified, without the caller's variables" continue F-06
  sess 1 "$FINISH"
  run_orch --once
  expect "exit 0" [ "$rc" -eq 0 ]
  args=$(cat "$t/fake/claude-args.log" 2>/dev/null || true)
  expect "runs in the repo root" grep -Fq "$t " <<<"$args"
  for want in "--remote-control keybinder F-06" "--model opus" "--autocompact 250000" "--permission-mode auto" \
    "--settings .claude/orchestrator-settings.json /next-feature"; do
    expect "argument: $want" grep -Fq -- "$want" <<<"$args"
  done
  expect "no CLAUDE or ANTHROPIC variable" [ -z "$(grep -E '^(CLAUDE|ANTHROPIC)' "$t/fake/claude-env.log")" ]
  expect "the event file is passed on" grep -Fq "events=$t/.claude/state/run/events.jsonl" "$t/fake/claude-env.log"
  expect "the Mac is kept awake" grep -Eq '^-i -w [0-9]+$' "$t/fake/caffeinate.log"
  finish
}
run_case case_5

case_6() {
  new_case "a Stop while the status is working does not end the session" continue F-06
  o_close=8 # wide: a loaded machine must not turn a slow /exit into a second try
  sess 1 "st working F-06 build
  ev PostToolUse
  ev Stop
  wait_s 0.8
  st continue F-07 plan
  ev Stop"
  run_orch --once
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "one session" [ "$(count)" -eq 1 ]
  expect "it ran to the end" [ "$(status_now)" = continue ] && [ "$(feature_now)" = F-07 ]
  expect "closed with Escape, then /exit" [ "$(keys)" = "Escape,/exit Enter," ]
  finish
}
run_case case_6

case_7() {
  new_case "a Stop from before the status became continue does not end it" continue F-06
  sess 1 "st working F-06 build
  ev Stop
  st continue F-06 build"
  sess 2 "$FINISH"
  o_stall=3
  run_orch --once
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "the first session stalled instead of finishing" has "session over: stalled"
  expect "two sessions" [ "$(count)" -eq 2 ]
  finish
}
run_case case_7

case_8() {
  new_case "a Stop right after the status is written ends it (fast case)" continue F-06
  sess 1 "st working F-06 build
  st continue F-07 plan
  ev Stop"
  run_orch --once
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "finished" has "session over: finished"
  expect "one session" [ "$(count)" -eq 1 ]
  finish
}
run_case case_8

case_9() {
  new_case "a Stop from a subagent does not end it" continue F-06
  sess 1 "st continue F-07 plan
  ev Stop '' agent-1
  wait_s 0.8
  ev Stop"
  run_orch --once
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "one session" [ "$(count)" -eq 1 ]
  expect "it ran to its own Stop" [ "$(grep -c '"event":"Stop"' "$t/.claude/state/run/events.jsonl")" -eq 2 ]
  finish
}
run_case case_9

case_10() {
  new_case "phase-done ends it, and the next round exits 0" continue F-06
  sess 1 "st working F-06 build
  ev PostToolUse
  st phase-done F-06 done
  ev Stop"
  run_orch
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "one session" [ "$(count)" -eq 1 ]
  expect "says so" has "nothing is left"
  finish
}
run_case case_10

case_11() {
  new_case "--once stops after one feature; without it the next one starts" continue F-06
  sess 1 "$FINISH"
  run_orch --once
  expect "--once: exit 0" [ "$rc" -eq 0 ]
  expect "--once: one session" [ "$(count)" -eq 1 ]
  finish
}
run_case case_11
case_12() {
  new_case "without --once the next feature follows" continue F-06
  sess 1 "$FINISH"
  sess 2 "st working F-07 build
  ev PostToolUse
  st phase-done F-07 done
  ev Stop"
  run_orch
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "two sessions" [ "$(count)" -eq 2 ]
  finish
}
run_case case_12

case_13() {
  new_case "claude exits: next round, and an exit alone is not a finish" continue F-06
  sess 1 "st working F-06 build
  exit 3"
  sess 2 "st continue F-07 plan
  exit 0"
  sess 3 "$FINISH"
  run_orch --once
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "three sessions" [ "$(count)" -eq 3 ]
  expect "exits were not finishes" [ "$(grep -c 'session over: exited' "$t/out")" -eq 2 ]
  finish
}
run_case case_13

case_14() {
  new_case "the tmux session disappears: next round" continue F-06
  sess 1 "st working F-06 build
  kill -9 \$PPID
  exit 0"
  sess 2 "$FINISH"
  run_orch --once
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "two sessions" [ "$(count)" -eq 2 ]
  expect "reported as exited" has "session over: exited"
  finish
}
run_case case_14

case_15() {
  new_case "a rate limit: probes, then a fresh session, and it is not counted" continue F-06
  printf 'true\ntrue\nfalse\n' >"$t/fake/probes"
  o_probe=1
  sess 1 "ev StopFailure rate_limit"
  sess 2 "exit 0"
  sess 3 "$FINISH"
  run_orch --once
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "three sessions" [ "$(count)" -eq 3 ]
  expect "three probes" [ "$(grep -c -- ' -p ' "$t/fake/claude-args.log")" -eq 3 ]
  expect "probe uses haiku and json" grep -Fq -- "-p --model opus --output-format json" "$t/fake/claude-args.log"
  expect "probes have no CLAUDE or ANTHROPIC variable" [ -z "$(grep -E '^(CLAUDE|ANTHROPIC)' "$t/fake/claude-env.log")" ]
  expect "waited for the limit" has "the limit is over"
  # The probes are at least a second apart, so their whole-second times differ by at least 1.
  expect "the probes wait between attempts" awk 'NR > 1 && $1 - prev < 1 { bad = 1 } { prev = $1 } END { exit bad }' "$t/fake/probe-times.log"
  expect "the limited session was closed" [ "$(grep -c '^/exit' "$t/fake/keys.log")" -ge 1 ]
  expect "no stop for missing progress" lacks "made no progress"
  finish
}
run_case case_15

case_16() {
  new_case "a session that makes no sign of life stalls and is replaced" continue F-06
  sess 1 "st working F-06 plan
  ev PostToolUse
  wait_s 100"
  sess 2 "$FINISH"
  o_stall=3
  run_orch --once
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "stalled" has "session over: stalled"
  expect "two sessions" [ "$(count)" -eq 2 ]
  finish
}
run_case case_16

case_17() {
  new_case "signs of life keep a session from stalling" continue F-06
  sess 1 "st working F-06 build
  for i in 1 2 3 4 5 6 7 8; do
    ev PostToolUse '' agent-1
    wait_s 0.5
  done
  st continue F-07 plan
  ev Stop"
  o_stall=3
  run_orch --once
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "one session" [ "$(count)" -eq 1 ]
  expect "not stalled" lacks "stalled"
  finish
}
run_case case_17

case_18() {
  new_case "needs-owner waits without a time limit, and the clock restarts afterwards" continue F-06
  sess 1 "st needs-owner F-06 plan
  ev PostToolUse
  wait_s 3.5
  st working F-06 plan
  wait_s 1
  ev PostToolUse
  wait_s 0.5
  st continue F-07 plan
  ev Stop"
  o_stall=3
  run_orch --once
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "one session" [ "$(count)" -eq 1 ]
  expect "not stalled" lacks "stalled"
  finish
}
run_case case_18

case_19() {
  new_case "two sessions in a row without progress stop the supervisor and leave the stalled one open" continue F-06
  sess 1 "ev PostToolUse
  exit 0"
  sess 2 "ev PostToolUse
  wait_s 100"
  o_stall=3
  left_open=1
  run_orch
  expect "exit 1" [ "$rc" -eq 1 ]
  expect "says why" has "made no progress"
  expect "two sessions" [ "$(count)" -eq 2 ]
  expect "the last session is still there" session_alive
  expect "nothing was sent to the stalled one" [ ! -s "$t/fake/keys.log" ]
  expect "tells how to attach" has "tmux -L keybinder-orchestrator attach -t keybinder"
  finish
}
run_case case_19

case_20() {
  new_case "two exits without progress stop it too, and progress resets the count" continue F-06
  sess 1 "exit 0"
  sess 2 "st working F-06 build
  exit 0"
  sess 3 "exit 0"
  sess 4 "$FINISH"
  run_orch --once
  expect "exit 0: one session without progress at a time is fine" [ "$rc" -eq 0 ]
  expect "four sessions" [ "$(count)" -eq 4 ]
  finish
}
run_case case_20
case_21() {
  new_case "a new commit counts as progress" continue F-06
  sess 1 "commit
  exit 0"
  sess 2 "commit
  exit 0"
  sess 3 "exit 0"
  sess 4 "exit 0"
  run_orch
  expect "exit 1 after the two that changed nothing" [ "$rc" -eq 1 ]
  expect "four sessions" [ "$(count)" -eq 4 ]
  finish
}
run_case case_21

case_22() {
  new_case "an existing lock held by a live process stops it, and stays" continue F-06
  mkdir -p "$t/.claude/state/orchestrator.lock"
  sleep 60 &
  echo $! >"$t/helper.pid"
  echo $! >"$t/.claude/state/orchestrator.lock/pid"
  run_orch
  expect "exit 1" [ "$rc" -eq 1 ]
  expect "says so" has "another supervisor"
  expect "says how to delete the lock" has "delete"
  expect "no session" [ "$(count)" -eq 0 ]
  expect "the other's lock is untouched" [ "$(cat "$t/.claude/state/orchestrator.lock/pid")" = "$(cat "$t/helper.pid")" ]
  kill "$(cat "$t/helper.pid")" 2>/dev/null
  rm -rf "$t/.claude/state/orchestrator.lock"
  finish
}
run_case case_22

case_23() {
  new_case "a lock whose process is gone is taken over and released" phase-done
  mkdir -p "$t/.claude/state/orchestrator.lock"
  sleep 0 &
  dead=$!
  wait "$dead"
  echo "$dead" >"$t/.claude/state/orchestrator.lock/pid"
  run_orch
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "says it took over" has "taking over"
  finish
}
run_case case_23

case_24() {
  new_case "Ctrl-C leaves the session running, and the next start refuses" continue F-06
  sess 1 "st working F-06 build
  wait_s 100"
  # A background job of a shell without job control starts with SIGINT ignored, and bash can't trap that. So perl
  # resets it. Without perl the test sends TERM, which the script handles in the same way.
  sig=TERM
  reset_int=
  if command -v perl >/dev/null 2>&1; then
    sig=INT
    reset_int='perl -e $SIG{INT}="DEFAULT";exec(@ARGV) --'
  fi
  nap_signaller
  # shellcheck disable=SC2086
  (cd "$t" && exec env FAKE="$t/fake" PATH="$t/fake/bin:$bin:$PATH" ORCH_POLL=0.2 ORCH_STALL_SECS=30 \
    $reset_int bash scripts/orchestrate.sh >"$t/out" 2>&1) &
  orch=$!
  echo "$orch" >"$t/helper.pid"
  waited=0
  while ! { [ -f "$t/fake/count" ] && grep -q working "$t/.claude/state/orchestrator.md"; } && [ "$waited" -lt 300 ]; do
    sleep 0.1
    waited=$((waited + 1))
  done
  signal_in_nap "$sig" "$orch"
  rc=0
  waited=0
  while kill -0 "$orch" 2>/dev/null && [ "$waited" -lt 300 ]; do
    sleep 0.1
    waited=$((waited + 1))
  done
  if kill -0 "$orch" 2>/dev/null; then
    kill -9 "$orch"
    rc=124
  else
    wait "$orch" || rc=$?
  fi
  rm -f "$t/helper.pid"
  out=$(cat "$t/out")
  left_open=1
  expect "the signal was sent" [ -f "$t/fake/sent" ]
  expect "exit 130" [ "$rc" -eq 130 ]
  expect "the session is still running" session_alive
  expect "nothing was sent to it" [ ! -s "$t/fake/keys.log" ]
  expect "tells how to attach" has "tmux -L keybinder-orchestrator attach -t keybinder"
  expect "the lock is released" [ ! -e "$t/.claude/state/orchestrator.lock" ]
  first_out=$out
  run_orch
  expect "the next start: exit 1" [ "$rc" -eq 1 ]
  expect "the next start: says how to attach" has "tmux -L keybinder-orchestrator attach -t keybinder"
  expect "the next start: the session survives" session_alive
  expect "the next start: no second session" [ "$(count)" -eq 1 ]
  finish
}
run_case case_24

case_25() {
  new_case "closing: /exit is enough when claude obeys" continue F-06
  o_close=8 # wide: a loaded machine must not turn a slow /exit into a second try
  sess 1 "$FINISH"
  run_orch --once
  expect "only /exit was sent" [ "$(keys)" = "Escape,/exit Enter," ]
  expect "no kill-session" not grep -q kill-session "$t/fake/tmux.log"
  finish
}
run_case case_25

case_26() {
  new_case "closing: Escape and a second /exit, still without a kill" continue F-06
  echo 2 >"$t/fake/exits-needed"
  sess 1 "$FINISH"
  run_orch --once
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "/exit, Escape, /exit" [ "$(keys)" = "Escape,/exit Enter,Escape,/exit Enter," ]
  expect "no kill-session" not grep -q kill-session "$t/fake/tmux.log"
  finish
}
run_case case_26

case_27() {
  new_case "closing: our own session is killed when claude never leaves" continue F-06
  echo 99 >"$t/fake/exits-needed"
  sess 1 "$FINISH"
  run_orch --once
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "/exit, Escape, /exit" [ "$(keys)" = "Escape,/exit Enter,Escape,/exit Enter," ]
  expect "kill-session on our session only" [ "$(grep -c '^-L keybinder-orchestrator kill-session -t keybinder$' "$t/fake/tmux.log")" -eq 1 ]
  expect "the session is gone" not session_alive
  expect "every tmux call used our server" [ -z "$(grep -v '^-L keybinder-orchestrator ' "$t/fake/tmux.log")" ]
  expect "no server-wide command" not grep -Eq 'kill-server|list-sessions|attach' "$t/fake/tmux.log"
  finish
}
run_case case_27

case_28() {
  new_case "the script never kills a process by name" -
  expect "no pkill or killall" not grep -Eq 'pkill|killall' "$orch_script"
  finish
}
run_case case_28

rep() { local i; for i in $(seq 1 "$1"); do printf '%s\n' "$2"; done; } # count, line
GOOD='{"is_error":false,"api_error_status":null,"result":"ok"}'
E404='{"is_error":true,"api_error_status":404,"result":"model not found"}'
E429='{"is_error":true,"api_error_status":429,"result":"x"}'
ELIMIT='{"is_error":true,"api_error_status":null,"result":"You hit your usage LIMIT"}'
case_s1a() {
  new_case "a turn that ends before the skill sets working is not a finished feature" continue F-06
  sess 1 "ev Stop
  wait_s 100"
  sess 2 "$FINISH"
  o_stall=3
  run_orch --once
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "the first session stalled" has "session over: stalled"
  expect "two sessions" [ "$(count)" -eq 2 ]
  finish
}
run_case case_s1a
case_s1b() {
  new_case "a turn that ends, and work that starts after it, still finishes the feature" continue F-06
  sess 1 "ev Stop
  wait_s 0.3
  st working F-06 build
  ev PostToolUse
  wait_s 0.3
  st continue F-06 merged
  ev Stop"
  run_orch --once
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "one session" [ "$(count)" -eq 1 ]
  expect "finished" has "session over: finished"
  finish
}
run_case case_s1b
case_s2a() {
  new_case "a rate limit in a subagent is not a limit" continue F-06
  sess 1 "st working F-06 build
  ev PostToolUse
  ev StopFailure rate_limit agent-1
  wait_s 0.5
  st continue F-07 plan
  ev Stop"
  run_orch --once
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "no limit" lacks "limit"
  expect "no probe" [ ! -f "$t/fake/probe-times.log" ]
  finish
}
run_case case_s2a
case_s2b() {
  new_case "three limited sessions in a row without progress stop the supervisor" continue F-06
  for n in 1 2 3; do sess $n "ev StopFailure rate_limit
  wait_s 100"; done
  o_probe=0.1
  run_orch
  expect "exit 1" [ "$rc" -eq 1 ]
  expect "says why" has "3 sessions in a row hit a limit"
  expect "three sessions" [ "$(count)" -eq 3 ]
  expect "two probes, none after the last session" [ "$(wc -l <"$t/fake/probe-times.log" | tr -d ' ')" -eq 2 ]
  finish
}
run_case case_s2b
case_s2c() {
  new_case "progress resets the count of limited sessions" continue F-06
  for n in 1 2 4 5; do sess $n "ev StopFailure rate_limit
  wait_s 100"; done
  sess 3 "st working F-06 build
  ev StopFailure rate_limit
  wait_s 100"
  sess 6 "$FINISH"
  o_probe=0.1
  run_orch --once
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "six sessions" [ "$(count)" -eq 6 ]
  finish
}
run_case case_s2c
case_s2d() {
  new_case "a finished feature stops --once even when the session ended with a limit" continue F-06
  sess 1 "st working F-06 build
  ev PostToolUse
  st continue F-07 plan
  ev StopFailure rate_limit
  ev Stop"
  o_probe=0.1
  run_orch --once
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "one session" [ "$(count)" -eq 1 ]
  expect "no probe" [ ! -f "$t/fake/probe-times.log" ]
  finish
}
run_case case_s2d
case_s3a() {
  new_case "a 429, and an answer that says limit, both count as a limit" continue F-06
  printf '%s\n%s\n%s\n' "$E429" "$ELIMIT" "$GOOD" >"$t/fake/probes"
  sess 1 "ev StopFailure rate_limit"
  sess 2 "$FINISH"
  o_probe=0.1
  run_orch --once
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "two limited answers" [ "$(grep -c 'still limited' "$t/out")" -eq 2 ]
  expect "no failure logged" lacks "the probe failed"
  finish
}
run_case case_s3a
case_s3b() {
  new_case "eight probes in a row that fail for another reason stop the supervisor" continue F-06
  rep 8 "$E404" >"$t/fake/probes"
  sess 1 "ev StopFailure rate_limit"
  o_probe=0.1
  run_orch
  expect "exit 1" [ "$rc" -eq 1 ]
  expect "says why" has "8 times in a row"
  expect "logs the error text" has "model not found"
  expect "logs the exit code" has "exit code 0"
  expect "eight probes" [ "$(wc -l <"$t/fake/probe-times.log" | tr -d ' ')" -eq 8 ]
  finish
}
run_case case_s3b
case_s3c() {
  new_case "a limited answer resets the count of other failures, and stderr is logged" continue F-06
  { rep 7 'err:network down'; echo "$E429"; rep 7 "$E404"; echo "$GOOD"; } >"$t/fake/probes"
  sess 1 "ev StopFailure rate_limit"
  sess 2 "$FINISH"
  o_probe=0.05
  run_orch --once
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "the stderr text is logged" has "network down"
  expect "the limit is over" has "the limit is over"
  finish
}
run_case case_s3c
case_s4a() {
  new_case "a missing state file at the start of a round stops it with a reason" continue F-06
  sess 1 "st working F-06 build
  rm -f \"\$CLAUDE_PROJECT_DIR/.claude/state/orchestrator.md\"
  exit 0"
  run_orch
  expect "exit 1" [ "$rc" -eq 1 ]
  expect "says why" has "missing or has no valid"
  expect "one session" [ "$(count)" -eq 1 ]
  finish
}
run_case case_s4a
case_s4b() {
  new_case "a state file that is half-written for a moment does not end it" continue F-06
  sess 1 "st working F-06 build
  rm -f \"\$CLAUDE_PROJECT_DIR/.claude/state/orchestrator.md\"
  ( sleep 0.5; st phase-done F-07 done ) &
  exit 0"
  o_status=4
  run_orch
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "nothing is left" has "nothing is left"
  finish
}
run_case case_s4b
case_s4c() {
  new_case "keys that can't be sent, because the session is gone, do not end the script" continue F-06
  touch "$t/fake/sendkeys-fail"
  sess 1 "$FINISH"
  run_orch --once
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "our session was killed in the end" grep -q kill-session "$t/fake/tmux.log"
  finish
}
run_case case_s4c
case_s4d() {
  new_case "the next session starts only when the old tmux session is gone" continue F-06
  touch "$t/fake/linger"
  sess 1 "$FINISH"
  sess 2 "st working F-07 build
  ev PostToolUse
  st phase-done F-07 done
  ev Stop"
  o_close=1
  run_orch
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "two sessions" [ "$(count)" -eq 2 ]
  expect "the lingering session was killed" grep -q kill-session "$t/fake/tmux.log"
  finish
}
run_case case_s4d
case_b2a() {
  new_case "Escape comes first, and /exit follows after the pause" continue F-06
  o_close=8 # wide: a loaded machine must not turn a slow /exit into a second try
  sess 1 "$FINISH"
  o_pause=1
  run_orch --once
  expect "keys in order" [ "$(keys)" = "Escape,/exit Enter," ]
  expect "a pause between them" awk 'NR == 1 { e = $1 } NR == 2 && $1 - e < 1 { bad = 1 } END { exit bad }' "$t/fake/keys.times"
  finish
}
run_case case_b2a
case_b2b() {
  new_case "an open permission prompt is waiting, not a stall" continue F-06
  sess 1 "st working F-06 build
  ev PostToolUse
  ev Notification '' '' permission_prompt
  wait_s 4.5
  st continue F-07 plan
  ev Stop"
  o_stall=3
  run_orch --once
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "one session" [ "$(count)" -eq 1 ]
  expect "not stalled" lacks "stalled"
  finish
}
run_case case_b2b
case_b2c() {
  new_case "an idle prompt is not waiting for an answer" continue F-06
  sess 1 "st working F-06 build
  ev PostToolUse
  ev Notification '' '' idle_prompt
  wait_s 100"
  sess 2 "$FINISH"
  o_stall=3
  run_orch --once
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "stalled" has "session over: stalled"
  finish
}
run_case case_b2c
case_b2d() {
  new_case "the stall clock restarts with the first event after a permission prompt" continue F-06
  sess 1 "st working F-06 build
  ev Notification '' '' permission_prompt
  wait_s 1
  ev PostToolUse
  wait_s 100"
  sess 2 "$FINISH"
  o_stall=3
  run_orch --once
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "stalled" has "session over: stalled"
  finish
}
run_case case_b2d

# --- Quiet runs ---

review() { cat "$t/.claude/state/owner-review.md" 2>/dev/null; }
quiet_settings() { cat "$t/.claude/state/run/quiet-settings.json" 2>/dev/null; }

case_q1() {
  new_case "--quiet: the session is told, can't wait for an answer, and the log gets a heading" continue F-06
  mkdir -p "$t/.claude/state"
  printf '# Review\n\n### Decided: old\n' >"$t/.claude/state/owner-review.md"
  sess 1 "st working F-06 build
  printf '\n### Decided: a\n\n### Decided: b\n\n### Parked: c\n' >>\"\$CLAUDE_PROJECT_DIR/.claude/state/owner-review.md\"
  echo \"quiet=\$KEYBINDER_ORCH_QUIET\" >\"\$FAKE/quiet-env\"
  st continue F-07 plan
  ev Stop"
  run_orch --quiet --once
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "the skill gets the mode" grep -Fq -- "--settings .claude/state/run/quiet-settings.json /next-feature quiet" "$t/fake/claude-args.log"
  expect "not told to park" not grep -Fq "quiet park" "$t/fake/claude-args.log"
  expect "the hooks see the mode" grep -Fxq "quiet=1" "$t/fake/quiet-env"
  expect "prompts are refused" jq -e '.permissions.denyInsteadOfPrompting == true' <<<"$(quiet_settings)"
  expect "the hooks are kept" [ "$(jq -S .hooks <<<"$(quiet_settings)")" = "$(jq -S .hooks "$src/.claude/orchestrator-settings.json")" ]
  expect "what was in the log stays" grep -Fxq "### Decided: old" <<<"$(review)"
  expect "one heading" [ "$(review | grep -c '^## Quiet run, 20')" -eq 1 ]
  expect "only this run's entries are counted" has "2 decided, 1 parked"
  expect "says where to read" has "owner-review.md:$(review | grep -n '^## Quiet run' | cut -d: -f1)"
  finish
}
run_case case_q1

case_q2() {
  new_case "a normal run is not quiet" continue F-06
  sess 1 "echo \"quiet=\${KEYBINDER_ORCH_QUIET:-}\" >\"\$FAKE/quiet-env\"
  $FINISH"
  run_orch --once
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "no mode for the hooks" grep -Fxq "quiet=" "$t/fake/quiet-env"
  expect "no mode for the skill" not grep -Fq "next-feature quiet" "$t/fake/claude-args.log"
  expect "no log" [ ! -e "$t/.claude/state/owner-review.md" ]
  expect "no summary" lacks "quiet run"
  finish
}
run_case case_q2

case_q3() {
  new_case "--quiet refuses to start on an open question, and twice --quiet is a mistake" needs-owner F-06
  run_orch --quiet
  expect "exit 1" [ "$rc" -eq 1 ]
  expect "says why" has "a question for you is open"
  expect "no session" [ "$(count)" -eq 0 ]
  expect "no log" [ ! -e "$t/.claude/state/owner-review.md" ]
  run_orch --quiet --quiet
  expect "twice: exit 2" [ "$rc" -eq 2 ]
  finish
}
run_case case_q3

case_q4() {
  new_case "--quiet: a parked task makes way for the next, and needs-owner ends the run" continue F-06
  sess 1 "st working F-06 plan
  ev PostToolUse
  st continue F-07 plan
  ev Stop"
  sess 2 "st working F-07 plan
  ev PostToolUse
  st needs-owner F-07 parked
  ev Stop"
  run_orch --quiet
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "two sessions" [ "$(count)" -eq 2 ]
  expect "ended at the Stop, not by a stall" has "session over: needs-owner"
  expect "says why" has "nothing is left that can go on without you"
  expect "the status is kept for the next run" [ "$(status_now)" = needs-owner ]
  expect "a summary" has "0 decided, 0 parked"
  finish
}
run_case case_q4

case_q5() {
  new_case "--quiet: neither needs-owner without a Stop nor a prompt is waited for" continue F-06
  sess 1 "st needs-owner F-06 plan
  ev PostToolUse
  wait_s 0.5
  st working F-06 build
  ev Notification '' '' permission_prompt
  wait_s 100"
  sess 2 "$FINISH"
  o_stall=3
  run_orch --quiet --once
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "stalled" has "session over: stalled"
  expect "two sessions" [ "$(count)" -eq 2 ]
  finish
}
run_case case_q5

case_q6() {
  new_case "--quiet: after two sessions without progress, a third only parks the task" continue F-06
  sess 1 "exit 0"
  sess 2 "exit 0"
  sess 3 "$FINISH"
  sess 4 "st working F-07 plan
  ev PostToolUse
  st phase-done F-07 done
  ev Stop"
  run_orch --quiet
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "four sessions" [ "$(count)" -eq 4 ]
  expect "only the third is told to park" [ "$(grep -n 'quiet park$' "$t/fake/claude-args.log" | cut -d: -f1)" = 3 ]
  finish
}
run_case case_q6

case_q7() {
  new_case "--quiet: three sessions without progress stop it, with a summary" continue F-06
  for n in 1 2 3; do sess $n "exit 0"; done
  run_orch --quiet
  expect "exit 1" [ "$rc" -eq 1 ]
  expect "says why" has "3 sessions in a row made no progress"
  expect "three sessions" [ "$(count)" -eq 3 ]
  expect "a summary" has "0 decided, 0 parked"
  finish
}
run_case case_q7

case_q8() {
  new_case "--quiet: a log that lost its heading is reported" continue F-06
  sess 1 "rm -f \"\$CLAUDE_PROJECT_DIR/.claude/state/owner-review.md\"
  $FINISH"
  run_orch --quiet --once
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "a warning" has "heading is gone"
  finish
}
run_case case_q8

case_q9() {
  new_case "after a compaction, only a quiet run is reminded that nobody can answer" -
  local cmd
  cmd=$(jq -r '.hooks.SessionStart[0].hooks[0].command' "$t/.claude/orchestrator-settings.json")
  expect "normal: exit 0" env -u KEYBINDER_ORCH_QUIET sh -c "$cmd"
  expect "normal: no reminder" [ -z "$(env -u KEYBINDER_ORCH_QUIET sh -c "$cmd" | grep 'quiet run')" ]
  expect "quiet: a reminder" [ -n "$(KEYBINDER_ORCH_QUIET=1 sh -c "$cmd" | grep 'quiet run')" ]
  finish
}
run_case case_q9

# --- The event hook ---

hook() { # json: run the hook with $FAKE_EVENTS, quietly; sets rc
  rc=0
  printf '%s' "$1" | env CLAUDE_PROJECT_DIR="$t" KEYBINDER_ORCH_EVENTS="$2" bash "$t/.claude/hooks/orchestrator-event.sh" || rc=$?
}

case_29() {
  new_case "the hook records an event, the status and the error, and no text" continue F-06
  hook '{"hook_event_name":"Stop","prompt":"SECRET-PROMPT","last_assistant_message":"SECRET-MESSAGE","tool_input":{"command":"SECRET-TOOL"},"agent_id":null}' "$t/events"
  hook '{"hook_event_name":"StopFailure","error":"rate_limit","error_details":"SECRET-DETAILS"}' "$t/events"
  hook '{"hook_event_name":"PostToolUse","agent_id":"a1","tool_response":"SECRET-RESPONSE"}' "$t/events"
  hook '{"hook_event_name":"Notification","notification_type":"permission_prompt","message":"SECRET-NOTE"}' "$t/events"
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "four lines" [ "$(wc -l <"$t/events" | tr -d ' ')" -eq 4 ]
  expect "the notification type" jq -es 'any(.[]; .event == "Notification" and .notification_type == "permission_prompt")' "$t/events"
  expect "no message text" [ -z "$(grep SECRET "$t/events")" ]
  expect "a Stop with the status" jq -es 'any(.[]; .event == "Stop" and .status == "continue" and .agent_id == null and (.time | type == "number"))' "$t/events"
  expect "the error type" jq -es 'any(.[]; .event == "StopFailure" and .error == "rate_limit")' "$t/events"
  expect "the agent id" jq -es 'any(.[]; .event == "PostToolUse" and .agent_id == "a1")' "$t/events"
  finish
}
run_case case_29

case_30() {
  new_case "the hook exits 0 on broken input, a missing folder and a missing state file" -
  hook 'this is not json' "$t/events"
  expect "broken input: exit 0" [ "$rc" -eq 0 ]
  hook '' "$t/events"
  expect "empty input: exit 0" [ "$rc" -eq 0 ]
  hook '{"hook_event_name":"Stop"}' "$t/no/such/folder/events"
  expect "missing folder: exit 0" [ "$rc" -eq 0 ]
  hook '{"hook_event_name":"Stop"}' ""
  expect "no event file: exit 0" [ "$rc" -eq 0 ]
  expect "no event file: nothing written" [ ! -e "$t/no" ]
  hook '{"hook_event_name":"Stop"}' "$t/events"
  expect "missing state file: exit 0" [ "$rc" -eq 0 ]
  expect "missing state file: still recorded, with an empty status" jq -es 'any(.[]; .event == "Stop" and .status == "")' "$t/events"
  finish
}
run_case case_30

case_hook_lines() {
  new_case "the hook finds the status where the supervisor does: in the first three lines" -
  mkdir -p "$t/.claude/state"
  printf 'feature: F-06\nstatus:   working  \nstep: plan\n' >"$t/.claude/state/orchestrator.md"
  hook '{"hook_event_name":"Stop"}' "$t/events"
  expect "line 2, trimmed" jq -es 'any(.[]; .status == "working")' "$t/events"
  printf 'feature: F-06\nstep: plan\nbranch: x\nstatus: continue\n' >"$t/.claude/state/orchestrator.md"
  hook '{"hook_event_name":"Stop"}' "$t/events2"
  expect "line 4 is not read" jq -es 'any(.[]; .status == "")' "$t/events2"
  finish
}
run_case case_hook_lines

case_probe_hang() {
  new_case "a probe that hangs is stopped after its time limit and counted as another failure" continue F-06
  printf 'hang\nfalse\n' >"$t/fake/probes"
  sess 1 "ev StopFailure rate_limit"
  sess 2 "$FINISH"
  o_probe=0.1 o_ptimeout=1
  run_orch --once
  expect "exit 0" [ "$rc" -eq 0 ]
  expect "logged as a failed probe, with the time limit" has "timed out after 1s"
  expect "counted as 1 of 8" has "(exit code"
  expect "the hung probe is gone" not pid_alive "$t/fake/probe.pid"
  expect "the limit is over" has "the limit is over"
  finish
}
run_case case_probe_hang

case_probe_int() {
  new_case "Ctrl-C during a probe ends the script and leaves no probe behind" continue F-06
  printf 'hang\n' >"$t/fake/probes"
  sess 1 "ev StopFailure rate_limit"
  sig=TERM
  reset_int=
  if command -v perl >/dev/null 2>&1; then
    sig=INT
    reset_int='perl -e $SIG{INT}="DEFAULT";exec(@ARGV) --'
  fi
  nap_signaller
  # shellcheck disable=SC2086
  (cd "$t" && exec env FAKE="$t/fake" PATH="$t/fake/bin:$bin:$PATH" ORCH_POLL=0.2 ORCH_STALL_SECS=30 ORCH_PROBE_SECS=0.1 ORCH_PROBE_TIMEOUT=100 \
    ORCH_CLOSE_SECS=1 ORCH_KEY_PAUSE=0.2 $reset_int bash scripts/orchestrate.sh >"$t/out" 2>&1) &
  orch=$!
  echo "$orch" >"$t/helper.pid"
  waited=0
  while [ ! -f "$t/fake/probe.pid" ] && [ "$waited" -lt 300 ]; do
    sleep 0.1
    waited=$((waited + 1))
  done
  signal_in_nap "$sig" "$orch"
  rc=0
  waited=0
  while kill -0 "$orch" 2>/dev/null && [ "$waited" -lt 100 ]; do
    sleep 0.1
    waited=$((waited + 1))
  done
  if kill -0 "$orch" 2>/dev/null; then
    kill -9 "$orch"
    rc=124
  else
    wait "$orch" || rc=$?
  fi
  rm -f "$t/helper.pid"
  out=$(cat "$t/out")
  expect "a probe was running" [ -f "$t/fake/probe.pid" ]
  expect "the signal was sent" [ -f "$t/fake/sent" ]
  expect "exit 130" [ "$rc" -eq 130 ]
  expect "the probe is gone" not pid_alive "$t/fake/probe.pid"
  expect "the lock is released" [ ! -e "$t/.claude/state/orchestrator.lock" ]
  finish
}
run_case case_probe_int

[ -z "${ORCH_TEST_LIST:-}" ] || exit 0
echo "orchestrate-test: $cases cases, $fails failed"
[ "$fails" -eq 0 ]
