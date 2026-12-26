# CI/CD

The requirements for T-02, which builds this. Afterwards this file describes what exists.

## Jobs

| Job | When | What |
|---|---|---|
| `check` | every PR, push to `main` | `scripts/gate.sh`: guard and orchestrator tests, format, lint, types, unit tests, build, bundle budget. Theme contrast and data validation join as tests with T-07 and T-06 |
| `e2e` | non-draft PRs, push to `main`, manual | Playwright and axe against the built page, in Chromium, Firefox and WebKit |
| `deploy` | push to `main`, after `check` and `e2e` pass; manual | Publishes the build that `check` made to GitHub Pages |

`scripts/gate.sh` is the only definition of `check`, so a local run and CI can't drift apart.

## Requirements

1. **What was tested is what ships.** `check` uploads `dist/` once. `e2e` and `deploy` use that artifact and don't build again.
2. **Previews.** Pages has no PR previews, so each PR keeps `dist/` as a download for 7 days.
3. **Rollback.** Run the workflow by hand on an earlier commit.
4. **Least privilege.** `contents: read` by default. Only `deploy` gets `pages: write` and `id-token: write`, in the `github-pages` environment, which accepts `main` only.
5. **Pinned actions**, by full commit hash with the version in a comment. Checkouts don't keep credentials.
6. **Concurrency.** A newer push to a PR cancels the older run. Deploys never cancel each other half-way.
7. **No game data downloads and no secrets** in any job.
8. **Relative asset paths**, so the same build works under `/wow-keybinder/` and at the root of a later domain.
9. **Renovate** for npm and actions, weekly, grouped. Its PRs go through the same CI and need no agent review, except major versions of Svelte, Vite and TypeScript, which are tier C.

## Repository settings

These change the GitHub repo, so T-02 asks the owner before applying them:

- `main` protected: PRs only, `check` and `e2e` required and up to date, no force pushes, no deletion.
- Squash merges only; branches deleted after merge.
- Pages source: GitHub Actions.
- Labels: `manual-test`.
