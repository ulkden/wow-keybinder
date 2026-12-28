#!/usr/bin/env bash
# Runs one fresh Claude session per feature, so that no session carries the whole history.
# The state file .claude/state/orchestrator.md hands the work from one session to the next (docs/workflow.md).
# Each session runs /next-feature in its own tmux server. Hooks record what happens in an event file.
# Usage: scripts/orchestrate.sh [--once] [--quiet]
#   --once   stops after one finished feature
#   --quiet  nobody is there to answer: no session waits for the owner. What is the owner's to decide is parked, the
#            rest is decided and logged in .claude/state/owner-review.md ("Quiet runs" in docs/workflow.md)
# Works on macOS bash 3.2 and on Ubuntu.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
root=$PWD

usage() { echo "usage: scripts/orchestrate.sh [--once] [--quiet]" >&2; exit 2; }
once=0
quiet=0
for arg in "$@"; do
  case $arg in
    --once) [ "$once" -eq 0 ] || usage; once=1 ;;
    --quiet) [ "$quiet" -eq 0 ] || usage; quiet=1 ;;
    *) usage ;;
  esac
done

# Intervals, in seconds. The tests shorten them.
poll=${ORCH_POLL:-1}
stall_secs=${ORCH_STALL_SECS:-2700}
probe_secs=${ORCH_PROBE_SECS:-900}
probe_timeout=${ORCH_PROBE_TIMEOUT:-120}  # one probe call may take this long
close_secs=${ORCH_CLOSE_SECS:-20}
key_pause=${ORCH_KEY_PAUSE:-1}      # between Escape and /exit
status_secs=${ORCH_STATUS_SECS:-5}  # how long a missing or half-written state file may last
model=${ORCH_MODEL:-opus}           # for the sessions and for the probes: limits can be per model
max_limited=3                       # limited sessions in a row without progress
max_other=8                         # probes in a row that fail for another reason
max_stuck=2                         # sessions in a row without progress
[ "$quiet" -eq 0 ] || max_stuck=3   # the third is told to park the task, so that one task can't end the night

state_dir=.claude/state
state=$state_dir/orchestrator.md
lock=$state_dir/orchestrator.lock
events=$state_dir/run/events.jsonl
exitfile=$state_dir/run/exit
settings=.claude/orchestrator-settings.json
quiet_settings=$state_dir/run/quiet-settings.json
review=$state_dir/owner-review.md
run_heading=
server=keybinder-orchestrator
session=keybinder

log() { printf '%s %s\n' "$(date +%H:%M:%S)" "$*"; }
die() { log "error: $*" >&2; exit 1; }
tm() { tmux -L "$server" "$@"; }
attach_help() { echo "attach:  tmux -L $server attach -t $session"; echo "close:   tmux -L $server kill-session -t $session"; }

nap_pid=
probe_pid=
nap() { sleep "$1" & nap_pid=$!; wait "$nap_pid" || true; }

# What a session must not inherit: the caller's own Claude and API variables.
unset_args() { env | sed -n -E 's/^((CLAUDE|ANTHROPIC)[A-Za-z0-9_]*)=.*/-u \1/p' | tr '\n' ' '; }

field() { sed -n "1,3s/^$1:[[:space:]]*\(.*[^[:space:]]\)[[:space:]]*\$/\1/p" "$state" 2>/dev/null || true; }
# Sets $status. A file that is half-written for a moment is tried again for a few seconds.
read_status() {
  local deadline=$(($(date +%s) + status_secs))
  while :; do
    status=$(field status)
    case "$status" in working | needs-owner | continue | phase-done) return 0 ;; esac
    [ "$(date +%s)" -lt "$deadline" ] || die "$state is missing or has no valid 'status:' line (working, needs-owner, continue, phase-done)"
    nap "$poll"
  done
}
signature() { printf '%s|%s|%s' "$(field feature)" "$(field step)" "$(git rev-parse HEAD 2>/dev/null || true)"; }

# --- Before the loop ---

for tool in claude tmux jq; do
  command -v "$tool" >/dev/null 2>&1 || die "$tool is not installed or not on PATH"
done
read_status
if [ "$quiet" -eq 1 ] && [ "$status" = needs-owner ]; then
  die "a question for you is open in $state. Answer it before a quiet run (scripts/orchestrate.sh asks it)"
fi

release_lock() { # only if it is ours
  if [ "$(cat "$lock/pid" 2>/dev/null || true)" = "$$" ]; then rm -rf "$lock"; fi
}
quiet_summary() { # what this quiet run left for the owner, however it ended
  local line part
  [ -n "$run_heading" ] || return 0
  line=$(grep -nFx -- "$run_heading" "$review" 2>/dev/null | tail -n 1 | cut -d: -f1 || true)
  if [ -z "$line" ]; then
    log "warning: this run's heading is gone from $review, so its log may be incomplete"
    return 0
  fi
  part=$(tail -n "+$line" "$review")
  log "quiet run: $(grep -c '^### Decided' <<<"$part" || true) decided, $(grep -c '^### Parked' <<<"$part" || true) parked. Your review starts at $review:$line"
}
on_exit() {
  quiet_summary
  release_lock
}
trap on_exit EXIT

mkdir -p "$state_dir/run"
if ! mkdir "$lock" 2>/dev/null; then
  owner=$(cat "$lock/pid" 2>/dev/null || true)
  [ -n "$owner" ] || die "$lock has no pid. If no supervisor is running, delete it"
  kill -0 "$owner" 2>/dev/null && die "another supervisor is running (pid $owner). If that is not a supervisor, delete $lock"
  log "taking over a lock left by pid $owner"
  mv "$lock" "$lock.stale.$$" 2>/dev/null || die "another supervisor took the lock first"
  rm -rf "$lock.stale.$$"
  mkdir "$lock" 2>/dev/null || die "another supervisor took the lock first"
fi
echo $$ >"$lock/pid"

interrupted() {
  [ -z "$nap_pid" ] || kill "$nap_pid" 2>/dev/null || true
  [ -z "$probe_pid" ] || kill "$probe_pid" 2>/dev/null || true
  log "interrupted. A running session is left as it is."
  attach_help
  exit 130
}
trap interrupted INT TERM

if tm has-session -t "$session" 2>/dev/null; then
  attach_help >&2
  die "a session of ours is already running. Attach to it or close it"
fi
if command -v caffeinate >/dev/null 2>&1; then caffeinate -i -w $$ & fi

if [ "$quiet" -eq 1 ] && [ "$status" != phase-done ]; then
  # Claude Code then refuses whatever would wait for an answer, and offers no question tool (2.1.319 or later).
  jq '.permissions.denyInsteadOfPrompting = true' "$settings" >"$quiet_settings" || die "could not write $quiet_settings"
  settings=$quiet_settings
  run_heading="## Quiet run, $(date '+%Y-%m-%d %H:%M:%S')"
  printf '\n%s\n' "$run_heading" >>"$review"
fi

# --- One session ---

start_session() { # feature
  local cmd prompt=/next-feature mode=
  if [ "$quiet" -eq 1 ]; then
    mode="KEYBINDER_ORCH_QUIET=1 "
    prompt="'/next-feature quiet'"
    if [ "$stuck" -eq $((max_stuck - 1)) ]; then prompt="'/next-feature quiet park'"; fi
  fi
  rm -f "$events" "$exitfile"
  # A tmux server keeps the environment it started with, so the variables are removed in the command itself.
  cmd="cd $(printf '%q' "$root") && env $(unset_args)${mode}KEYBINDER_ORCH_EVENTS=$(printf '%q' "$root/$events") claude"
  cmd="$cmd --remote-control $(printf '%q' "keybinder $1") --model $(printf '%q' "$model") --autocompact 250000 --permission-mode auto"
  cmd="$cmd --settings $settings $prompt; echo \$? >$(printf '%q' "$root/$exitfile")"
  tm new-session -d -s "$session" -c "$root" "$cmd" || die "could not start the tmux session"
  log "started a session for $1"
}

event_seen() { [ -f "$events" ] && jq -e -s "any(.[]; $1)" "$events" >/dev/null 2>&1; }
# The hook stores the status it reads at each Stop, so this is a Stop that came after the status was written.
# It counts only if the run had seen `working` or `needs-owner` before it, or if the feature has changed. Otherwise
# it is a turn that ended before the skill set `working`, with the previous feature's `continue` still in the file.
final_stop() {
  local changed=0 now_feature
  now_feature=$(field feature)
  if [ -n "$now_feature" ] && [ "$now_feature" != "$feature" ]; then changed=1; fi
  [ -f "$events" ] && jq -e -s --argjson changed "$changed" '
    . as $all | any(range(0; length);
      . as $i | $all[$i] | select(.event == "Stop" and .agent_id == null and (.status == "continue" or .status == "phase-done"))
      | $changed == 1 or ($all[:$i] | any(.[]; .status == "working" or .status == "needs-owner")))' "$events" >/dev/null 2>&1
}

# In a quiet run a turn that ends with `needs-owner` is the end: nothing is left that can go on without the owner.
owner_stop() { [ "$quiet" -eq 1 ] && event_seen '.event == "Stop" and .agent_id == null and .status == "needs-owner"'; }

# Waits until the session ends, and sets $reason to exited, limit, finished, needs-owner or stalled.
watch_session() {
  local count=0 now last_change prompt
  last_change=$(date +%s)
  while :; do
    if [ -f "$exitfile" ] || ! tm has-session -t "$session" 2>/dev/null; then
      if final_stop; then reason=finished; else reason=exited; fi
      return
    fi
    if event_seen '.event=="StopFailure" and .error=="rate_limit" and .agent_id==null'; then reason=limit; return; fi
    if final_stop; then reason=finished; return; fi
    if owner_stop; then reason=needs-owner; return; fi
    now=$(date +%s)
    if [ -f "$events" ] && [ "$(wc -l <"$events" | tr -d ' ')" != "$count" ]; then
      count=$(wc -l <"$events" | tr -d ' ')
      last_change=$now
    fi
    prompt=$(tail -n 1 "$events" 2>/dev/null | jq -r 'select(.event == "Notification") | .notification_type // empty' 2>/dev/null || true)
    if [ "$quiet" -eq 0 ] && { [ "$(field status)" = needs-owner ] || [ "$prompt" = permission_prompt ]; }; then
      # An answer is awaited. That has no time limit, and the clock restarts with the next event. In a quiet run
      # nobody will give one, so the clock runs on.
      last_change=$now
    elif [ $((now - last_change)) -ge "$stall_secs" ]; then
      reason=stalled
      return
    fi
    nap "$poll"
  done
}

ended() { [ -f "$exitfile" ] || ! tm has-session -t "$session" 2>/dev/null; }
wait_for_end() { # seconds
  local deadline=$(($(date +%s) + $1))
  while ! ended; do
    [ "$(date +%s)" -lt "$deadline" ] || return 1
    nap "$poll"
  done
}

alive() { tm has-session -t "$session" 2>/dev/null; }
wait_for_gone() { # seconds
  local deadline=$(($(date +%s) + $1))
  while alive; do
    [ "$(date +%s)" -lt "$deadline" ] || return 1
    nap "$poll"
  done
}

# Only our own tmux server and session are touched. Escape comes first, so that an open prompt is dismissed
# and Enter can't confirm it. The next session starts only when this one is really gone.
close_session() {
  local n
  for n in 1 2; do
    ended && break
    tm send-keys -t "$session" Escape || true
    nap "$key_pause"
    tm send-keys -t "$session" /exit Enter || true
    wait_for_end "$close_secs" && break
  done
  if ended && wait_for_gone "$close_secs"; then return 0; fi
  log "claude or its tmux session did not end. Killing our tmux session."
  tm kill-session -t "$session" || true
  wait_for_gone "$close_secs" || die "our tmux session $session would not go away"
}

# One probe call, with a time limit (macOS has no `timeout`). Sets out, code and timed_out. Only the process
# we started is stopped.
run_probe() {
  local deadline=$(($(date +%s) + probe_timeout)) i
  timed_out=0
  code=0
  # shellcheck disable=SC2046
  env $(unset_args) claude -p --model "$model" --output-format json "Reply with one word." \
    </dev/null >"$state_dir/run/probe.out" 2>"$state_dir/run/probe.err" &
  probe_pid=$!
  while kill -0 "$probe_pid" 2>/dev/null; do
    if [ "$(date +%s)" -ge "$deadline" ]; then
      timed_out=1
      kill "$probe_pid" 2>/dev/null || true
      for i in 1 2 3 4 5 6 7 8 9 10; do
        kill -0 "$probe_pid" 2>/dev/null || break
        nap 0.2
      done
      kill -9 "$probe_pid" 2>/dev/null || true
      break
    fi
    nap "$poll"
  done
  wait "$probe_pid" 2>/dev/null || code=$?
  probe_pid=
  out=$(cat "$state_dir/run/probe.out" 2>/dev/null || true)
}

# A small call shows whether the limit is over. Unlike a full session, it leaves no entry in the Claude app.
wait_for_limit() {
  local kind detail other=0
  log "rate limit reached. Trying again every ${probe_secs}s."
  while :; do
    nap "$probe_secs"
    run_probe
    # A limit is a 429, or an answer that mentions one. Both are checks, because a real limit was never seen.
    kind=$(printf '%s' "$out" | jq -r 'if .is_error == false then "ok"
      elif .api_error_status == 429 or ((.result // "") | tostring | test("limit"; "i")) then "limited" else "other" end' 2>/dev/null || true)
    [ "$timed_out" -eq 0 ] || kind=other
    case "$kind" in
      ok) break ;;
      limited)
        other=0
        log "still limited"
        ;;
      *)
        other=$((other + 1))
        detail=$(printf '%s' "$out" | jq -r '.result // empty' 2>/dev/null | head -c 200 || true)
        [ -n "$detail" ] || detail=$(head -c 200 "$state_dir/run/probe.err" 2>/dev/null || true)
        [ -n "$detail" ] || detail=$(printf '%s' "$out" | head -c 200 || true)
        [ "$timed_out" -eq 0 ] || detail="timed out after ${probe_timeout}s. $detail"
        log "the probe failed (exit code $code, $other of $max_other): $(printf '%s' "$detail" | tr '\n' ' ')"
        [ "$other" -lt "$max_other" ] || die "the probe failed $max_other times in a row, and it doesn't look like a limit"
        ;;
    esac
  done
  log "the limit is over"
}

# --- The loop ---

stuck=0
limited=0
while :; do
  read_status
  if [ "$status" = phase-done ]; then log "nothing is left in the ledger"; exit 0; fi
  if [ "$quiet" -eq 1 ] && [ "$status" = needs-owner ]; then
    log "nothing is left that can go on without you"
    exit 0
  fi
  feature=$(field feature)
  before=$(signature)
  start_session "$feature"
  reason=
  watch_session
  log "session over: $reason"
  if [ "$reason" = needs-owner ]; then
    close_session
    continue
  fi

  # Progress is a change of feature, step or commit. A limited session is counted apart from the others.
  if [ "$(signature)" != "$before" ]; then
    stuck=0
    limited=0
  elif [ "$reason" = limit ]; then
    limited=$((limited + 1))
  else
    stuck=$((stuck + 1))
    limited=0
  fi
  if [ "$limited" -ge "$max_limited" ]; then
    close_session
    die "$max_limited sessions in a row hit a limit without progress. Stopping."
  fi
  if [ "$stuck" -ge "$max_stuck" ]; then
    [ "$reason" = stalled ] || close_session
    log "$max_stuck sessions in a row made no progress (feature, step and commit are unchanged). Stopping."
    [ "$reason" != stalled ] || { log "the stalled session is left open."; attach_help; }
    exit 1
  fi

  close_session
  # Judged after closing, so that a Stop written just after a limit is not missed.
  finished=0
  if final_stop; then finished=1; fi
  if [ "$finished" -eq 1 ] && [ "$once" -eq 1 ]; then log "one feature is finished"; exit 0; fi
  if [ "$reason" = limit ]; then wait_for_limit; fi
done
