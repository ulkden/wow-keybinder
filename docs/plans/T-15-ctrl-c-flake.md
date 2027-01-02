# T-15: The flaky Ctrl-C test

## 1. Goal and tier

"Ctrl-C leaves the session running, and the next start refuses" in `scripts/orchestrate-test.sh` stops failing at random on CI, with every assertion kept. The same fix goes into "Ctrl-C during a probe ends the script and leaves no probe behind".

**Tier C:** test code only. **Not a guardrail PR:** `scripts/orchestrate.sh` doesn't change. **No ADR.**

## 2. Cause

**bash loses a SIGINT that arrives while it waits for a command substitution to end.** While bash waits for a child, it replaces the trap's signal handler with its own, which only notes the signal. The trap is run afterwards only if the child belongs to a job, and a command substitution `$(...)` doesn't. So if the command in it ends normally, the signal is forgotten. The window is the moment between the command closing its output and its exit. The supervisor runs several substitutions per poll (`now=$(date +%s)`, `$(field status)`), and the test sent its one signal at a random moment of that loop.

**All three CI failures are this one symptom.** The "exit code 1" in the output isn't the interrupted run's: the test prints the code of the *next start*, which rightly was 1. The interrupted run was killed by the test after 30 s ("Killed" in the log). By then the supervisor had found the session stalled (`ORCH_STALL_SECS=30`), closed it (the keys `Escape,/exit Enter`) and started a second one. The log of PR #77 shows the same lines as #80 and #82.

| | Status |
|---|---|
| A signal sent inside the window: INT lost 10 of 10, TERM 0 of 10. During `wait` or a foreground command: INT lost 0 of 10 | Shown, macOS bash 3.2 |
| With the window held open (section 4), today's tests fail with CI's symptoms: both cases, 8 of 8 | Shown, macOS bash 3.2 |
| bash 5.2 and 5.3 have the same path: `waitchld()` in `jobs.c` skips the trap for `job == NO_JOB`, and `command_substitute()` in `subst.c` repeats the signal only if the child died of SIGINT | Read in the source, not run |
| The CI failures were this window, which a loaded Linux runner hits more often than a Mac | Inferred: no Linux here, and 150 random signals per kind of command lost none on the Mac |

**What is at fault: both.** The test sent its one signal at a random moment, and `scripts/orchestrate.sh` can lose a signal that arrives in a substitution. A Ctrl-C from a terminal, which goes to the whole foreground process group, can be lost too:

| Loop of `$(/bin/date +%s)` under `trap 'exit 130' INT`, signalled at a random moment | Status |
|---|---|
| SIGINT to the whole process group: lost 7 of 4800 times. To the one process: 6 of 4800 | Measured in review 1, macOS bash 3.2 |
| The control, a loop of `sleep & wait` only: lost 0 of 2000 (both targets) | Measured, as above |
| 5 of the losses were followed up: still running 3 s later, and a second SIGINT ended each | Measured, as above |
| `scripts/orchestrate.sh` itself, which runs such substitutions, loses a Ctrl-C in the same way | Inferred from the loop |
| The same on Linux | Inferred: not run |

An earlier trial for this spec lost 0 of 5 group signals and 5 of 5 signals to the one process. It held the window open with `exec sleep 1`, at one moment only, where SIGINT still kills the command, and then bash does run the trap. It says nothing about the rest of the window.

This task changes only the test, which now avoids the moment at which the script can lose a Ctrl-C. The owner decided on 2027-01-02 to merge it so and to fix the script next, in a task of its own, T-18. Until then the loss should be rare, as most of each poll is a nap, and a second Ctrl-C should end the script.

The test doesn't signal a group itself, because the fake session would be in that group and die with it. The real one belongs to the tmux server.

## 3. Files and design

Only `scripts/orchestrate-test.sh`, about 30 lines.

**Send the signal from inside a nap.** `nap` runs `sleep "$1" &` and then `wait`, where bash doesn't lose a SIGINT. If the nap's own `sleep` sends the signal, the supervisor can't be anywhere else, however slow the machine is. A longer poll or a check from outside would only make the race rarer.

Two helpers next to `run_case`, used by `case_24` and `case_probe_int`:

- `nap_signaller` writes a fake `sleep` to `$t/fake/bin`. Only these two cases put that folder first in the supervisor's `PATH`.
- `signal_in_nap` replaces `kill -"$sig" "$orch"`. It writes the signal to `$t/fake/send.sig`, then the pid to `$t/fake/send.pid`, the latter through a temporary file and `mv`.

The fake, tried in a scratch copy:

```bash
#!/usr/bin/env bash
if [ "$1" = 0.2 ] && [ "$(cat "$FAKE/send.pid" 2>/dev/null)" = "$PPID" ] && mv "$FAKE/send.pid" "$FAKE/sent"; then
  kill -"$(cat "$FAKE/send.sig")" "$PPID"
fi
exec /bin/sleep "$@"
```

- The `$PPID` check matters: the fake session's own `sleep` calls find this fake too, and would signal at a random moment again.
- The `0.2` check matters: the hung probe's `sleep 300` is also a child of the supervisor. `0.2` is the `ORCH_POLL` of both cases; say so in a comment.
- Each case also gets `expect "the signal was sent" [ -f "$t/fake/sent" ]`.
- A comment gives the reason in two or three lines: bash loses a SIGINT during a command substitution.
- The perl reset of SIGINT, the wait for readiness, the time limits and all other `expect` lines stay.

**`KEYBINDER_ORCH_QUIET` leak:** add `unset KEYBINDER_ORCH_QUIET` after `set -uo pipefail`, with a short comment. It belongs in this PR: one line, same file, and without it the gate fails in every quiet session. Cases that need the variable set it themselves.

## 4. Acceptance criteria

1. `git diff main -- scripts/` touches only `scripts/orchestrate-test.sh`. No `expect` line is removed or changed, no time limit is raised, and nothing is retried or skipped.
2. **The flake is gone.** With the window held open by the `date` below, first in `PATH`, both Ctrl-C cases fail on `main`'s test script and pass on the branch's, 5 runs each:

   ```bash
   #!/bin/bash
   /bin/date "$@"
   [ -p /dev/stdout ] || exit 0   # only in a command substitution
   exec >&- 2>&-                  # the output is complete, but the process stays
   exec /bin/sleep 1
   ```

   Judge only these two cases: the slow `date` may upset others. Keep the file and any filtered copy of the test script in a scratch folder, and don't commit them.
3. **The test still catches a script that ignores Ctrl-C.** With `ORCH_UNDER_TEST` pointing at a copy of `orchestrate.sh`, both cases fail for each of these breaks:
   - `trap interrupted INT TERM` becomes `trap : INT TERM`
   - that line is removed
   - `exit 130` in `interrupted` becomes `:`

   Don't use `trap '' INT TERM`: children inherit it, so the fake probe survives its clean-up for five minutes.
4. `KEYBINDER_ORCH_QUIET=1 scripts/orchestrate-test.sh` and the same without the variable both pass, with the same number of cases as on `main`.
5. `./scripts/gate.sh` passes here, and `check` passes on the PR (Linux).
6. No process started by the tests is left afterwards.

## 5. Tests

The two changed cases are the tests. No unit, property or browser tests: the page doesn't change.

To run single cases, use a scratch copy of the test script whose `run_case` filters by function name, with `ORCH_TEST_LANE=0`. The copy needs `scripts/orchestrate.sh`, `.claude/hooks/orchestrator-event.sh` and `.claude/orchestrator-settings.json` beside it in the same layout. Stop only processes you started, by pid: a real supervisor may be running on this Mac.

## 6. Out of scope

- Any change to `scripts/orchestrate.sh`. T-18 fixes the lost Ctrl-C (section 2).
- Printing the interrupted run's exit code separately in the failure output.

## 7. What only a person can check

Nothing, so no `manual-test` issue. Linux is covered by CI. If this test fails there again after the merge, the cause in section 2 is incomplete: keep the log and reopen the task.
