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

Defaults are for tier B. For tiers A and C, and for a tier B task whose spec names Sonnet, the orchestrator passes `model` and `effort` on the call, which overrides the agent file.

The reviewers and the tester have no edit tools, but they do have Bash. After each of their runs the orchestrator checks that `git rev-parse HEAD` and `git status --porcelain` haven't changed.

## Who implements a tier B task

The planner names the implementer's model in the spec, and the orchestrator passes it on. It is **Sonnet medium** when the task is simple, otherwise Opus medium. A tier B task is simple when one of these describes everything it changes, apart from tests and documents:

- **Data:** only `tools/curation/` and the `src/data/` files that the script writes from it.
- **Look:** only `src/theme/` and files that already exist in `src/ui/`. It adds or changes no control, event handler, keyboard path, focus, drag, state, accessible name, role or live announcement, and nothing about what is shown or hidden.

If a spec names no model, the orchestrator applies this list. Tier A never goes to Sonnet by this rule, a data task included.

The work goes to a fresh Opus medium implementer, and stays with Opus until the merge, when:

- a blocker or a failed criterion is still open after a fix round, or
- the work turns out to need a change that the list doesn't cover.

It gets the spec, the branch and the open findings. The fix rounds so far still count towards the three.

When the implementer's model differs from the one in the spec, the orchestrator records it in the state file. The recorded model wins over the spec, in a new session too.

## Loop for each task

1. **Plan.** The planner writes `docs/plans/T-NN-<slug>.md`: goal, tier, the implementer's model, files, design notes, numbered acceptance criteria, tests, what's out of scope, and what needs a person. The orchestrator creates the branch and commits the spec as its first commit. An ADR-level decision stops here for the owner.
2. **Implement.** The implementer works on the branch, updates the ledger, runs `scripts/gate.sh` until it passes, and opens a **draft** PR linking the spec. If the spec is wrong, it goes back to the planner.
3. **Test.** A fresh tester runs the gate and checks each criterion, in a browser where it's visible. Failures go to the implementer, then to a fresh tester.
4. **Review 1.** Mark the PR ready and run `reviewer-correctness`. Blockers and should-fixes go to the implementer. Run the gate again.
5. **Review 2** (tiers A and B). Run `reviewer-design` without mentioning review 1, and handle its findings the same way. If those fixes exceed about 50 lines or touch tier-A code, a fresh `reviewer-correctness` run (Sonnet high) checks only the fix diff.
6. **Manual tests.** Whatever only a person can check becomes an issue from the `manual-test` template, linked from the PR. It doesn't hold up the merge unless the spec says so.
7. **Merge.** When `check` **and `e2e` have both run and passed on the PR's head commit** and no blocker or should-fix is open, squash-merge and delete the branch. Wait for them as `docs/ci.md` describes. GitHub counts a skipped job as successful, so check that both concluded `success`, not `skipped`. Guardrail PRs wait for the owner.

Nits go in the ledger and aren't fixed in the PR. After three fix rounds with a blocker still open, stop and ask.

## Running the orchestrator

A session that handles several tasks grows large, and re-reading its context costs more than the work. So each task gets a fresh orchestrator session. Start the supervisor in a terminal:

```sh
./scripts/orchestrate.sh          # task after task, until the ledger is done
./scripts/orchestrate.sh --once   # one task
./scripts/orchestrate.sh --quiet  # overnight: never waits for the owner ("Quiet runs" below)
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
| `needs-owner` | a question is open; its text, options and recommendation are in the file. In a quiet run: nothing can go on without the owner |
| `continue` | the task is merged, or parked by a quiet run; start a fresh session for the next one |
| `phase-done` | nothing is left in the ledger |

Below them: branch, PR, head commit, next action, open questions, what the owner decided, handoff evidence, and the implementer's model when it differs from the spec. A turn also ends while agents or CI run in the background, so a stop alone never means that the task is done; the status, written last, does. The state file can be wrong, so GitHub wins where they disagree.

The orchestrator stays lean:

- It doesn't re-read diffs or whole specs that another role checks. It still reads tier-A specs in full, the acceptance criteria of the others, every fix diff that won't get another review, and the evidence behind any claim that looks wrong.
- CI logs are read only when a job has failed. Long ones go to an agent that reports the cause with evidence.
- Every agent's report lists departures from the spec, anything that failed even once, and anything unverified.
- The implementer commits work in progress at sensible points, so that nothing is lost when a limit cuts it off.

## Quiet runs

With `--quiet` the owner is away, usually overnight, and no session waits for an answer. Everything else in this document still holds: the same roles, reviews, gate and merge rules.

**Decide and log** whatever isn't on the "Always the owner's" list in `CLAUDE.md`, a planner's or an implementer's question included. Follow the owner's earlier decisions first, then the recommendation. Between equal options, take the one that is easier to undo.

**Park** whatever is on that list. Never decide it, and never look for a way around it or around a refused tool call.

1. If the rest of the task can go on without the answer, leave that part out, or have the planner split the task. Log the part as parked and finish the rest.
2. Otherwise commit and push the work, comment on its PR, if there is one, that it waits for the owner, and leave the working tree clean on `main`. A PR that only lacks the owner's approval or merge gets its tests and reviews first.
3. Add the task to "Parked" in the state file: task, branch, PR, step and question. That list stays until the owner has answered.
4. Record the next task in the ledger whose needs are all merged and that isn't parked or waiting for something else, and set `continue`. If there is none, set `needs-owner`.

If `check`, `e2e` or the deploy fails on `main` after a merge, fix or revert that in a PR before anything else. If that fails too, park it and set `needs-owner`: nothing is built on a broken `main`.

**The log** is the end of `.claude/state/owner-review.md`. The supervisor adds a heading for each run, and at the end says how much was decided and parked and where to start reading. Sessions only append, at the moment of the decision, one entry each:

```md
### Decided: T-11a, <the question>

- Options: <each in a few words>
- Choice: <which one, and why>
- To undo: <what it takes, and what already builds on it>
- PR: <link>

### Parked: T-12a, <the question>

- Options: <each in a few words>
- Recommendation: <which one, and why>
- Waiting: <branch, PR, step, and the tasks that need this one>
```

Log every choice that the owner might have made differently, those in the agents' reports too. What the spec, the brief or an earlier decision settles isn't a choice. The PR's description lists its "Decided" entries in a line each, because the log is only on this machine.

**Afterwards** the owner answers in the file, with a line `- Owner: <answer>` under an entry, or lets the next normal run ask what is parked. Only the owner writes such a line. The next session of either kind carries out each answer that has no `- Done:` line yet, in the task's PR or as a new row in the ledger, and adds that line. An entry under "Decided" without an answer stands.

The supervisor makes Claude Code refuse whatever would open a prompt (`permissions.denyInsteadOfPrompting`, 2.1.319 or later), so nothing can wait. It refuses to start while the status is `needs-owner`. After two sessions in a row without progress it starts a third one that only parks the task, and stops with exit 1 if that changes nothing either. The Mac is kept from idle sleep, but closing the lid still puts it to sleep.

The list and the log are instructions to the sessions, not barriers. Branch protection and the guard below still are.

## Files are the memory

- `.claude/state/orchestrator.md` hands one session's work to the next. It is local and short-lived.
- `docs/plans/README.md` is the **ledger**: tasks, tiers, status, PR links and deferred nits. Any new session can resume from it.
- `main` is protected, so the ledger changes only inside PRs. The implementer updates it in each task's PR: its own row with the PR link, the previous task marked merged, and any nits still to record. Between PRs, `gh pr list --state all` has the live status.
- Agents return short reports. Diffs and logs stay in their contexts.
- One agent at a time: they share the working tree and the dev server's port.

## The guard

`.claude/hooks/guard.sh` blocks pushes to `main`, force pushes, and merges by subagents. `guard-test.sh` covers it. It reads command text, so it catches mistakes rather than every possible bypass, and it can block a harmless command that quotes a forbidden one; write such text with the file tools. Branch protection on GitHub is the real barrier.

CI is described in `docs/ci.md`.
