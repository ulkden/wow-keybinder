# CI/CD

What `.github/workflows/ci.yml` and the repository settings do, and why.

## Jobs

| Job | When | What |
|---|---|---|
| `check` | every PR, push to `main`, manual | `scripts/gate.sh`: guard and orchestrator tests, format, lint, types, unit tests, build, bundle budget. The unit tests also validate the committed `src/data/` ([what they can't see](data-sources.md#the-data-script)). They check the theme's contrast too |
| `browser` | every PR, push to `main`, manual, after `check` passes | Playwright and axe against the built page: one job each for Chromium, Firefox and WebKit, side by side |
| `e2e` | every PR, push to `main`, manual, whatever the others did | Fails unless `check` and all three `browser` jobs succeeded. It is the one result for the browser tests that the ruleset requires |
| `deploy` | push to `main` or a manual run on it, after `check` and `e2e` pass | Publishes the build that `check` made to GitHub Pages |

`scripts/gate.sh` is the only definition of `check`, so a local run and CI can't drift apart.

After a change to `ci.yml` or to the projects in `playwright.config.ts`, to see that the three `browser` jobs ran every test, compare their `Running N tests` lines with the total of `npx playwright test --list` on the same commit. The three add up to it, and in each job passed and skipped add up to N:

```sh
gh run view <id> --log | grep -aE "Running [0-9]+ tests|[0-9]+ (passed|skipped)"
npx playwright test --list | tail -1
```

## Waiting for CI

Push first. Then start this once, as a background command, and do nothing about CI until it ends. Don't poll beside it.

```sh
sha=$(git rev-parse HEAD) # after a merge: git fetch, then origin/main instead of HEAD
id=
for i in $(seq 60); do
  id=$(gh run list --workflow ci.yml --commit "$sha" --limit 1 --json databaseId,status --jq '.[] | select(.status == "completed") | .databaseId')
  [ -n "$id" ] && break
  sleep 30
done
if [ -n "$id" ]; then
  gh run view "$id" --json headSha,url,jobs --jq '.headSha, .url, (.jobs[] | "\(.name): \(.conclusion)")'
else
  echo "no finished run for $sha"; false
fi
```

- It prints each job's conclusion and doesn't judge it: exit code 0 only means that the run is over. `check`, the three `browser` jobs and `e2e` must say `success`; on `main`, `deploy` too. On a PR, `deploy` is `skipped`.
- Read logs only when a job has failed: `gh run view <id> --log-failed`.
- It gives up after about 30 minutes; a run takes about 9. Then look once at `gh run list --commit <full hash>`. Start it again only if the run is queued or in progress.
- `--commit` needs the full hash. With a short one it finds nothing.
- Not `gh pr checks --watch`: just after a push it ends at once, because there are no checks yet.
- If you finish or push again before it ends, stop it by its task id.

## Rules

1. **What was tested is what ships.** `check` builds `dist/` once. `browser` and `deploy` use that build and don't build again.
2. **Previews.** Pages has no PR previews, so each PR keeps `dist/` as a download for 7 days.
3. **Rollback.** Re-run all jobs of an earlier run on `main` (`gh run rerun <id>`), which GitHub allows for 30 days. It builds, tests and publishes that commit again. The next merge replaces it, so revert the bad change in a PR as well.
4. **Least privilege.** `contents: read` by default. Only `deploy` gets `pages: write` and `id-token: write`, in the `github-pages` environment, which accepts `main` only.
5. **Pinned actions**, by full commit hash with the version in a comment. Checkouts don't keep credentials.
6. **Concurrency.** A newer push to a PR cancels the older run. Runs on `main` wait for each other, so deploys stay in order and are never cut off.
7. **No game data downloads and no secrets** in any job.
8. **Relative asset paths**, so the same build works under `/wow-keybinder/` and at the root of a later domain.
9. **Dependabot** (`.github/dependabot.yml`) for npm and actions, weekly, grouped. Its PRs go through the same CI and need no agent review, except major versions of Svelte, Vite and TypeScript, which are tier C. Updates to actions change `.github/workflows/`, so the owner approves those.
10. **Stay inside GitHub.** Prefer what GitHub provides over outside apps and services for CI/CD.
11. **No leftover branches.** GitHub deletes a branch when its PR merges. Delete the local copy too, and any merged branch that is still around.

## Repository settings

Applied on 2026-12-26 with the owner's agreement. Ask before changing them.

- Ruleset `main`, with no bypass: PRs only, `check` and `e2e` required and up to date, no force pushes, no deletion. GitHub counts a skipped required job as passed, so neither job may have a condition that skips it. `check` has no condition. `e2e` has `if: always()` and nothing else: it needs other jobs, so without that it would be skipped, and count as passed, when one of them fails.
- Squash merges only; branches deleted after merge.
- Pages source: GitHub Actions. The `github-pages` environment accepts `main` only.
- Pages custom domain: `www.bindon.click`, with Enforce HTTPS. At the registrar, `www` is a CNAME to `ulkden.github.io`, and `bindon.click` has GitHub's four A records.
- Labels: `manual-test`.
- Dependabot security alerts and automatic security fix PRs: on.
