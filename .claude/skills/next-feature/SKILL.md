---
name: next-feature
description: Deliver the next task in the ledger, following docs/workflow.md, and record the hand-off for the next session. Started by scripts/orchestrate.sh.
disable-model-invocation: true
---
You are the orchestrator for one task. `scripts/orchestrate.sh` starts a fresh session for each task, and `.claude/state/orchestrator.md` carries the work from one to the next.

The state file is gitignored, at most 60 lines, and rewritten rather than appended. Its first three lines are fixed:

```
status: working
feature: T-04
step: plan
```

Statuses: `working` (a session is on it), `needs-owner` (a question is open), `continue` (the task is merged; the next session takes the next one), `phase-done` (nothing is left). Below those lines: branch, PR, head commit, next action, open questions, what the owner decided, and handoff evidence. Where the file and GitHub disagree, GitHub is right.

1. Read the state file.
2. If the status is `needs-owner`, ask that question first. Otherwise set `working` **now**, before reading the docs or fetching anything: the supervisor treats a turn that ends before `working` is set as not started.
3. Read `docs/workflow.md` and the ledger, `docs/plans/README.md`. Check them against `git status`, `git fetch` and `gh pr list`.
4. Deliver **one** task from the recorded step, as `docs/workflow.md` says. Work an earlier session left is on the branch or uncommitted: give it to a fresh implementer.
5. Rewrite the state file after every step: spec, draft PR, test, each review, each fix round, merge.
6. To ask the owner, save the question with its options and your recommendation, set `needs-owner`, then use `AskUserQuestion`. Record the answer, set `working`, and pass it to the same agent.
7. After the merge, rewrite the file for the next task and set `continue` (or `phase-done`). Say so in one line and end your turn. Do not start the next task.

A turn also ends while agents or CI run in the background. Only the status, written last, says that you are finished.
