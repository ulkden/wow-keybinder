# Agent workflow

How Claude delivers each task: plan, implement, test, two independent reviews, merge. The tier table, merge authority and stop conditions are in `CLAUDE.md`, because every session loads that file. This document covers the rest.

## Roles

| Role | Default model / effort | Context | Output |
|---|---|---|---|
| Orchestrator | Opus, started by `scripts/orchestrate.sh` | **One fresh session per task**, kept lean (see below) | Agent runs, merges, the hand-off in the state file |
| `planner` | Opus high | Fresh | Spec in `docs/plans/` |
| `implementer` | Opus medium | Fresh per task, then resumed with SendMessage for fixes | Branch and draft PR |
| `tester` | Sonnet medium | Fresh every time | Pass/fail table, and what needs a person |
| `reviewer-correctness` (review 1) | Opus high | Fresh | PR comment |
| `reviewer-design` (review 2) | Opus medium | Fresh, never sees review 1 | PR comment |

Defaults are for tier B. For tiers A and C the orchestrator passes `model` and `effort` on the call, which overrides the agent file.

The reviewers and the tester have no edit tools, but they do have Bash. After each of their runs the orchestrator checks that `git rev-parse HEAD` and `git status --porcelain` haven't changed.

## Loop for each task

1. **Plan.** The planner writes `docs/plans/T-NN-<slug>.md`: goal, tier, files, design notes, numbered acceptance criteria, tests, what's out of scope, and what needs a person. The orchestrator creates the branch and commits the spec as its first commit. An ADR-level decision stops here for the owner.
2. **Implement.** The implementer works on the branch, updates the ledger, runs `scripts/gate.sh` until it passes, and opens a **draft** PR linking the spec. If the spec is wrong, it goes back to the planner.
3. **Test.** A fresh tester runs the gate and checks each criterion, in a browser where it's visible. Failures go to the implementer, then to a fresh tester.
4. **Review 1.** Mark the PR ready, which starts the CI `e2e` job, and run `reviewer-correctness`. Blockers and should-fixes go to the implementer. Run the gate again.
5. **Review 2** (tiers A and B). Run `reviewer-design` without mentioning review 1, and handle its findings the same way. If those fixes exceed about 50 lines or touch tier-A code, a fresh `reviewer-correctness` run (Sonnet high) checks only the fix diff.
6. **Manual tests.** Whatever only a person can check becomes an issue from the `manual-test` template, linked from the PR. It doesn't hold up the merge unless the spec says so.
7. **Merge.** When `check` **and `e2e` have both run and passed on the PR's head commit** and no blocker or should-fix is open, squash-merge and delete the branch. GitHub counts a skipped job as successful, so a draft's green result proves nothing: check that `e2e` concluded `success`, not `skipped`. Guardrail PRs wait for the owner.

Nits go in the ledger and aren't fixed in the PR. After three fix rounds with a blocker still open, stop and ask.

## Running the orchestrator

A session that handles several tasks grows large, and re-reading its context costs more than the work. So each task gets a fresh orchestrator session. Start the supervisor in a terminal:

```sh
./scripts/orchestrate.sh          # task after task, until the ledger is done
./scripts/orchestrate.sh --once   # one task
```

It needs `claude`, `tmux` and `jq`. For each task it starts `/next-feature` (`.claude/skills/next-feature/SKILL.md`) in its own tmux server, `keybinder-orchestrator`, with Remote Control on, so the owner can watch and answer from a phone. Hooks (`.claude/orchestrator-settings.json`) record events for the supervisor and nothing else. When the status says the task is merged and the turn has ended, the supervisor closes that session and starts the next.

It waits out a usage limit by trying a small call every 15 minutes. The sessions run without the caller's `CLAUDE*` and `ANTHROPIC*` variables, so log in to `claude` normally first. It stops with exit 1, and says why, after two sessions in a row that change neither the task, the step nor `HEAD`; after three limited sessions in a row without progress; or after 8 failed probes in a row that aren't limits. Only a stalled session is left open then. Ctrl-C leaves a running session as it is. An open permission prompt counts as waiting for an answer, not as a stall. To look at it: `tmux -L keybinder-orchestrator attach -t keybinder`.

The state file `.claude/state/orchestrator.md` is gitignored. Before the first run, create it by hand (the supervisor refuses to start without it):

```sh
mkdir -p .claude/state && printf 'status: continue\nfeature: T-03\nstep: plan\n' >.claude/state/orchestrator.md
```

It is at most 60 lines, and rewritten rather than appended. Its first three lines are fixed, as in the command above.

| Status | Meaning |
|---|---|
| `working` | a session is on it |
| `needs-owner` | a question is open; its text, options and recommendation are in the file |
| `continue` | the task is merged; start a fresh session for the next one |
| `phase-done` | nothing is left in the ledger |

Below them: branch, PR, head commit, next action, open questions, what the owner decided, handoff evidence. A turn also ends while agents or CI run in the background, so a stop alone never means that the task is done; the status, written last, does. The state file can be wrong, so GitHub wins where they disagree.

The orchestrator stays lean:

- It doesn't re-read diffs or whole specs that another role checks. It still reads tier-A specs in full, the acceptance criteria of the others, every fix diff that won't get another review, and the evidence behind any claim that looks wrong.
- Long CI logs go to an agent that reports the cause with evidence.
- Every agent's report lists departures from the spec, anything that failed even once, and anything unverified.
- The implementer commits work in progress at sensible points, so that nothing is lost when a limit cuts it off.

## Files are the memory

- `.claude/state/orchestrator.md` hands one session's work to the next. It is local and short-lived.
- `docs/plans/README.md` is the **ledger**: tasks, tiers, status, PR links and deferred nits. Any new session can resume from it.
- `main` is protected, so the ledger changes only inside PRs. The implementer updates it in each task's PR: its own row with the PR link, the previous task marked merged, and any nits still to record. Between PRs, `gh pr list --state all` has the live status.
- Agents return short reports. Diffs and logs stay in their contexts.
- One agent at a time: they share the working tree and the dev server's port.

## The guard

`.claude/hooks/guard.sh` blocks pushes to `main`, force pushes, and merges by subagents. `guard-test.sh` covers it. It reads command text, so it catches mistakes rather than every possible bypass, and it can block a harmless command that quotes a forbidden one; write such text with the file tools. Branch protection on GitHub is the real barrier.

CI is described in `docs/ci.md`.
