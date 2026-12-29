# T-16: One browser-test job per browser

## 1. Goal and tier

Chromium, Firefox and WebKit are tested in jobs side by side. A last job keeps the name `e2e`, which the ruleset requires, and fails unless all three succeeded.

Why: the suite has outgrown the job's 15 minutes. In [run 52492922696](https://github.com/ulkden/wow-keybinder/actions/runs/52492922696) (attempt 1) all 735 tests passed in 14.4 min, the job was cancelled right after, and nothing deployed. The owner chose this over a longer limit on 2026-12-29.

**Tier C:** CI only. The page doesn't change. **Guardrail PR:** the owner approves it before the merge. **No ADR:** a revert undoes it.

> **Never launch WebKit on this Mac** (owner's order; implementer, tester and reviewers): no `--project=webkit` run, no plain `npm run e2e` or `npx playwright test`. `npx playwright test --list` is fine, because it starts no browser. CI tests WebKit.

## 2. Files and design

### `.github/workflows/ci.yml`

`check` and `deploy` stay as they are. The job `e2e` becomes two:

**`browser`**, today's `e2e` job with these changes:

```yaml
  browser:
    needs: check
    strategy:
      fail-fast: false
      matrix:
        browser: [chromium, firefox, webkit]
    # runs-on, timeout-minutes: 15 and the first steps as today
      - run: npx playwright install --with-deps ${{ matrix.browser }}
      - run: npm run e2e -- --project=${{ matrix.browser }}
      # upload-artifact as today, with
          name: playwright-report-${{ matrix.browser }}
```

- `fail-fast` is `true` by default and would cancel the other browsers.
- The jobs are called `browser (chromium)` and so on. None may be called `e2e`.
- A misspelt project makes Playwright exit with 1, so it can't pass with no tests.

**`e2e`**, new:

```yaml
  e2e:
    needs: [check, browser]
    if: always()
    runs-on: ubuntu-latest
    timeout-minutes: 5
    permissions: {}
    steps:
      - env:
          CHECK: ${{ needs.check.result }}
          BROWSERS: ${{ needs.browser.result }}
        run: |
          echo "check: $CHECK, browsers: $BROWSERS"
          [ "$CHECK" = success ] && [ "$BROWSERS" = success ]
```

- **`always()`, not `!cancelled()`:** with the latter, cancelling a run would skip the job, and GitHub counts a skipped required job as passed.
- **Compare with `success`,** never "isn't `failure`": the other results are `cancelled` (a timeout too) and `skipped` (when `check` failed).
- One result covers the whole matrix. GitHub's documentation doesn't say how it combines the three, so proofs 1 and 2 below show it. If either proof leaves `e2e` green, stop and report: the fallback is three separate jobs, each with its own result.
- **`deploy` needs no change.** Its `if` has no status function, so GitHub adds `success()`, and it is skipped unless `check` and `e2e` succeeded. The `always()` on `e2e` doesn't carry over to it. Don't add a status function there.

Replace the comment above `e2e`. It must say why the job has `always()` and why it compares with `success`.

### Other files

- **`playwright.config.ts`:** only a comment at `projects`, that CI runs one job per project, so a new one also goes into the matrix in `ci.yml`. The `e2e` script in `package.json` doesn't change.
- **`docs/ci.md`:** the table gets a row for `browser` and a new text for `e2e`; rule 1 names `browser` instead of `e2e`; the ruleset's bullet says that `check` has no condition, that `e2e` has `always()` and nothing else, and why. Add how to compare the counts (criterion 6).
- **`docs/plans/README.md`:** a row for T-16 (tier C, needs nothing) between T-11d2 and T-06e2, with the PR's link; T-11d2 `merged`; in "Resume here", CI tests each browser in its own job, and T-06e2 stays next.
- `CLAUDE.md` and `docs/workflow.md` stay true as they are: no change.

## 3. Acceptance criteria

1. On the final commit, `check`, the three `browser (…)` jobs and `e2e` all conclude `success`, and the three ran side by side.
2. A failing test in one browser makes `e2e` conclude `failure`. The other two browsers finish, and the artifact `playwright-report-<browser>` exists for the one that failed.
3. A browser job that hits its time limit makes `e2e` conclude `failure`.
4. When `check` fails, the browser jobs are skipped and `e2e` still runs and concludes `failure`, not `skipped`.
5. Each browser job installs only its own browser, and tests the `dist` artifact without building.
6. The three "Running N tests" lines add up to the "Total" of `npx playwright test --list` on the same commit (747 on `main` at `a211244`, 249 each). Passed and skipped add up to N in each job.
7. `deploy` is unchanged. No test, time limit of a test job, retry or budget is loosened. Actions keep their hashes, no action or dependency is new, and no job has more permissions than before.
8. The final diff holds nothing of the proofs, and `docs/ci.md` and the ledger say what section 2 asks.

## 4. Tests

No new unit or browser tests: only a real run can show this. `scripts/gate.sh` passes on the final commit.

**Proofs on the draft PR,** by the implementer, before the review. Each is one temporary commit, undone with `git revert` (never a force push). Let each run finish before the next push, because a push cancels it. Put the three run links and the result of every job in the PR's description.

| Proof | Temporary commit | Expected | Time |
|---|---|---|---|
| 1. A browser fails | A new `e2e/proof.spec.ts` with one test: `expect(browserName).not.toBe('firefox')` | `browser (firefox)` fails, the others pass, `e2e` fails | about 7 min |
| 2. A browser times out | `timeout-minutes: ${{ matrix.browser == 'chromium' && 1 \|\| 15 }}` in `browser` | `browser (chromium)` is cancelled, the others pass, `e2e` fails | about 7 min |
| 3. `check` fails | A formatting mistake in `playwright.config.ts`, pushed although the gate fails | `browser` is skipped, `e2e` runs and fails | about 1 min |

Proof 3 is the one that matters most: without `always()`, this is where `e2e` would be skipped and count as passed.

**The tester** pushes nothing. It checks criteria 2 to 4 from the linked runs, with `gh run view <id> --json jobs`, and the rest like this:

- Criteria 1 and 5: `gh run view <id> --json jobs` for the times and results, and the jobs' logs for what was installed.
- Criterion 6: `gh run view <id> --log | grep -aE "Running [0-9]+ tests|[0-9]+ (passed|skipped)"`, and `npx playwright test --list | tail -1`.
- Criteria 7 and 8: `git diff main...HEAD`.

## 5. Out of scope

- The ruleset and other repository settings; longer limits; sharding, more workers or caching the browsers.
- Slow tests, such as "with everything open" in `e2e/menu.spec.ts` (a nit in the ledger), and T-15.
- A slow `playwright install`. Each job now has room for it: at 11.2 min for the suite, the tests took about 2.3 min in Chromium, 4 in Firefox and 4.9 in WebKit (estimated from the log). An install of 13.5 min, the slowest seen, could still hit the limit. `gh run rerun <id> --failed` then repeats only that browser and what follows it.

## 6. What needs a person

- The owner's approval before the merge. No `manual-test` issue.
- After the merge, the orchestrator checks on `main` that `deploy` ran after a green `e2e`. A PR can't show that, because `deploy` never runs there.
