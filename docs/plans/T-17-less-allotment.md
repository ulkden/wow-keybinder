# T-17: use less of the weekly allotment

**Goal:** three rules that [the owner decided on 2027-01-02](owner-decisions.md) go into the workflow documents and agent files: Sonnet implements simple tier B tasks, the planner builds no prototype, and agents wait for CI with one background command.

**Tier C:** documents and agent files only. **Guardrail PR:** the owner approves it before the merge. Implementer: Sonnet medium.

## Files and wording

Each rule is stated in full in one place. The other places point to it. The wording below is meant to be used as it is.

### 1. Sonnet for simple tier B tasks (in full: `docs/workflow.md`)

**`docs/workflow.md`**, a new section after "Roles":

> ## Who implements a tier B task
>
> The planner names the implementer's model in the spec, and the orchestrator passes it on. It is **Sonnet medium** when the task is simple, otherwise Opus medium. A tier B task is simple when one of these describes everything it changes, apart from tests and documents:
>
> - **Data:** only `tools/curation/` and the `src/data/` files that the script writes from it.
> - **Look:** only `src/theme/` and files that already exist in `src/ui/`. It adds or changes no control, event handler, keyboard path, focus, drag, state, accessible name, role or live announcement, and nothing about what is shown or hidden.
>
> If a spec names no model, the orchestrator applies this list. Tier A never goes to Sonnet by this rule, a data task included.
>
> The work goes to a fresh Opus medium implementer, and stays with Opus until the merge, when:
>
> - a blocker or a failed criterion is still open after a fix round, or
> - the work turns out to need a change that the list doesn't cover.
>
> It gets the spec, the branch and the open findings. The fix rounds so far still count towards the three.
>
> When the implementer's model differs from the one in the spec, the orchestrator records it in the state file. The recorded model wins over the spec, in a new session too.

Also there:

- Below the roles table: "Defaults are for tier B. For tiers A and C, and for a tier B task whose spec names Sonnet, the orchestrator passes `model` and `effort` on the call, which overrides the agent file."
- Loop, step 1: add "the implementer's model" to the list of what the spec contains, after "tier".
- "Running the orchestrator", the list of what the state file holds ("Below them: branch, PR, …"): add "and the implementer's model when it differs from the spec" at the end.

**`CLAUDE.md`**:

- Tier table, row B, implementer: `opus medium; sonnet medium if the spec says it's simple`.
- The sentence above the table: "whenever the tier **or the spec** differs from the agent file".

**`.claude/agents/planner.md`**:

- Spec contents, item 1: "Goal, the risk tier with a one-line reason, and the implementer's model (for tier B, see "Who implements a tier B task" in `docs/workflow.md`)".
- Report: "the tier and the implementer's model".

**`.claude/agents/implementer.md`**: after "If the spec is wrong or incomplete, stop and report it. Don't improvise around it." add "The same goes for a tier B task given to Sonnet that needs more than the list in `docs/workflow.md` covers." The frontmatter stays `opus`, `medium`.

### 2. No prototype (in full: `.claude/agents/planner.md`)

A new rule in the list:

> - Build no prototype and draft no implementation. The exception is a spec that depends on something only a trial can settle, which reading the code, the types or the documentation can't. Then try only that, in the scratchpad or a `mktemp -d` folder, and say in the report what it settled.

"Use Bash for reading only" becomes "Use Bash for reading only, apart from such a trial (see the rules)". `docs/workflow.md` doesn't repeat this rule.

### 3. Waiting for CI (in full: `docs/ci.md`)

A new section after "Jobs":

> ## Waiting for CI
>
> Push first. Then start this once, as a background command, and do nothing about CI until it ends. Don't poll beside it.
>
> ```sh
> sha=$(git rev-parse HEAD) # after a merge: git fetch, then origin/main instead of HEAD
> id=
> for i in $(seq 60); do
>   id=$(gh run list --workflow ci.yml --commit "$sha" --limit 1 --json databaseId,status --jq '.[] | select(.status == "completed") | .databaseId')
>   [ -n "$id" ] && break
>   sleep 30
> done
> if [ -n "$id" ]; then
>   gh run view "$id" --json headSha,url,jobs --jq '.headSha, .url, (.jobs[] | "\(.name): \(.conclusion)")'
> else
>   echo "no finished run for $sha"; false
> fi
> ```
>
> - It prints each job's conclusion and doesn't judge it: exit code 0 only means that the run is over. `check`, the three `browser` jobs and `e2e` must say `success`; on `main`, `deploy` too. On a PR, `deploy` is `skipped`.
> - Read logs only when a job has failed: `gh run view <id> --log-failed`.
> - It gives up after about 30 minutes; a run takes about 9. Then look once at `gh run list --commit <full hash>`. Start it again only if the run is queued or in progress.
> - `--commit` needs the full hash. With a short one it finds nothing.
> - Not `gh pr checks --watch`: just after a push it ends at once, because there are no checks yet.
> - If you finish or push again before it ends, stop it by its task id.

Also there, the paragraph "To see that the three `browser` jobs ran every test …" starts with "After a change to `ci.yml` or to the projects in `playwright.config.ts`, …". Today it reads like a routine look at the logs of a passing run. No step of the workflow asks for it.

**`docs/workflow.md`**:

- Loop, step 7: after the first sentence add "Wait for them as `docs/ci.md` describes." The rest stays, the check for `success` and not `skipped` included.
- "The orchestrator stays lean": "Long CI logs go to an agent …" becomes "CI logs are read only when a job has failed. Long ones go to an agent …".

**`.claude/agents/implementer.md`**, a new line: "The orchestrator waits for CI. If you need its result yourself, wait as `docs/ci.md` describes."

### Checked, and no change needed

`tester.md` and both reviewer files, `.claude/skills/next-feature/SKILL.md` (it follows `docs/workflow.md`, and already says that a turn can end while CI runs), `scripts/orchestrate.sh` (it stops a session as stalled after 45 minutes without events, so the 30-minute limit is below it).

**Ledger:** the T-17 row with its PR link, T-09d3 marked merged, and "Resume here" if it needs it.

## Acceptance criteria

1. `docs/workflow.md` has the list for "simple", who decides, the model and effort, and when the work goes back to Opus. It says that tier A never goes to Sonnet by this rule.
2. By that list, T-06e2 (#95: curation, data, tests, documents) is simple. T-09d1 (#99: a new control, `src/core/`) and T-06e3 (#97: tier A) aren't.
3. Row B in `CLAUDE.md`, the roles section, `planner.md` and `implementer.md` agree with the list and don't repeat it.
4. `planner.md` has the prototype rule with its one exception, and its sentence on Bash allows that exception.
5. The command in `docs/ci.md`, copied from the file, prints six jobs and ends with exit code 0 for the full hash of a finished PR run, in bash and in zsh. With `seq 2`, `sleep 1` and a short hash it ends with exit code 1.
6. No document or agent file tells an agent to poll CI, to use `gh pr checks --watch`, or to read the logs of a run that passed, except after a change to the CI jobs or the Playwright projects.
7. Nothing is dropped or loosened: review 2 for tiers A and B, the tester's gate run, the merge conditions, the three fix rounds and the reviewers' models read as before.
8. The diff touches only `CLAUDE.md`, `docs/workflow.md`, `docs/ci.md`, `docs/plans/`, `planner.md` and `implementer.md`.

## Tests

No new automated tests: nothing here is code that ships. `scripts/gate.sh` passes. The tester runs the command of criterion 5 and checks the others with `git diff` and `grep`. No browser is needed.

## Out of scope

- The models of the orchestrator, the planner and the reviewers, and the tier of any task.
- A script for the CI wait, and changes to `scripts/`, hooks, settings or `.github/`.
- Measuring the saving.

## What only a person can check

Nothing for a `manual-test` issue. The owner approves the PR, because it is a guardrail PR.
