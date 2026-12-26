#!/usr/bin/env bash
# Records one line per hook event for scripts/orchestrate.sh: name, time, agent id, error type and the
# state file's status (found as scripts/orchestrate.sh finds it), and the type of a Notification. It stores no prompt, message or tool input. It never fails a session.
# The status is read at the moment of the event, so the supervisor can tell a Stop that came after the
# skill wrote `continue` from one that came before.
# KEYBINDER_ORCH_EVENTS names the event file; without it (an unsupervised session) nothing happens.
[ -n "${KEYBINDER_ORCH_EVENTS:-}" ] || exit 0
{
  state=${CLAUDE_PROJECT_DIR:-.}/.claude/state/orchestrator.md
  status=$(sed -n '1,3s/^status:[[:space:]]*\(.*[^[:space:]]\)[[:space:]]*$/\1/p' "$state" 2>/dev/null)
  jq -c --arg status "$status" --argjson time "$(date +%s)" \
    '{event: .hook_event_name, time: $time, agent_id: (.agent_id // null), error: (.error // null), notification_type: (.notification_type // null), status: $status}' \
    >>"$KEYBINDER_ORCH_EVENTS"
} 2>/dev/null
exit 0
