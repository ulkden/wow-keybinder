# WoW Keybinder

A static web page where players of **World of Warcraft: Forever** assign abilities, items, macros and game functions to a picture of their keyboard and mouse, and share the result as a link.

- What we're building: `docs/brief.md`. It settles the open points in `SEED.md` and wins where they differ.
- Decisions that are hard to reverse: `docs/adr/`.
- Tasks, order and status: `docs/plans/README.md` (the ledger).

## Layout

| Path | Rule |
|---|---|
| `src/core/` | **Pure TypeScript. No DOM, no Svelte.** Keys, modifiers, bindables, layout edits, undo, link format, search. |
| `src/data/` | Generated JSON, stamped with the game build. Never edited by hand: change the curation files or the script. |
| `src/theme/` | Colour, spacing and type tokens, and their contrast tests. Components use tokens, never raw colours. |
| `src/ui/` | Svelte 5 components (runes). They call `core` for every change to a layout. |
| `tools/` | The local data and icon scripts. CI and the page never run them. |
| `scripts/` | The gate, the bundle budget and the orchestrator. |
| `e2e/` | Playwright and axe tests. |

Folders appear with the task that needs them.

## Non-negotiables

- **N1. A link never breaks.** Every released link format decodes forever, with fixtures to prove it. An unknown id shows a placeholder and is kept when the layout is encoded again (ADR 0004).
- **N2. The link is the only save.** No `localStorage`, `sessionStorage`, IndexedDB or cookies, and nothing passes between tabs.
- **N3. Links are untrusted input.** Decoding never throws to the user, never hangs and bounds every length. Text from a link is rendered as text, never with `{@html}`.
- **N4. No tracking and no third-party requests.** The page loads only its own files. No analytics, CDN fonts or hotlinked icons.
- **N5. Everything works by click and by keyboard**, not only by drag. Selection is never shown by the glow or by colour alone. Reduced motion is respected.
- **N6. WCAG 2.2 AA contrast.** 4.5:1 for text; 3:1 for large text, control borders, focus rings and selected states. New colour pairs are tested as tokens first (ADR 0005).
- **N7. Blizzard's assets stay separable.** The app works with the neutral icon set alone. No ads or fees, no ripped UI art, and the non-affiliation notice is always reachable (ADR 0003).
- **N8. Budgets.** Initial JavaScript at most 60 KB gzipped. Search results within 50 ms. A drag never redraws the whole keyboard.

## Commands

```sh
npm ci
npm run dev                          # local server
npm run format                       # Prettier, writes
npm run check                        # svelte-check (types)
npm run lint
npm test                             # Vitest
npm run build && npm run preview     # the page as it ships
npm run e2e                          # Playwright and axe on dist/, in three browsers; build first
./scripts/gate.sh                    # everything CI's `check` job runs; run before every push
./scripts/orchestrate.sh [--once] [--quiet]   # one fresh orchestrator session per task; --quiet never waits for the owner
```

Node 24 or 26. TypeScript stays on 6.0 until `typescript-eslint` supports 7 (ADR 0002). Warnings from Svelte, ESLint and types are errors.

## Workflow

Tasks are delivered by the agents in `.claude/agents/`, following `docs/workflow.md`. Read it before starting or resuming a task.

**Spawn these agents as the workflow says, without asking**, and pass `model` and `effort` on the call whenever the tier or the spec differs from the agent file (tier B is the default):

| Tier | What | planner | implementer | reviews |
|---|---|---|---|---|
| **A** | link format, tab state, data script | opus xhigh | opus high | correctness opus high + design opus high |
| **B** | UI, theme, curated data, search | opus high | opus medium; sonnet medium if the spec says it's simple | correctness opus high + design opus medium |
| **C** | docs, build, CI, refactors with no behaviour change | opus medium | sonnet medium | correctness only, opus medium |

The tester is always sonnet medium. Run one agent at a time.

**Small PRs:** one piece of functionality each, aiming for under 300 changed lines without generated data and lockfiles.

**Merge authority (granted by the owner, 2026-12-26):** Claude's main session may squash-merge a PR when CI is green and its reviews have no open blockers or should-fixes. **The owner approves guardrail PRs first**: any that touch `.claude/`, `CLAUDE.md`, `docs/workflow.md`, `docs/adr/`, `.github/workflows/`, `scripts/gate.sh` or `scripts/orchestrate.sh`. Subagents never merge.

**Always the owner's.** Stop and ask; in a quiet run nobody can answer, so park it instead ("Quiet runs" in `docs/workflow.md`). When it's unclear whether something is on this list, it is.

- ADR-level or hard-to-reverse decisions; conflicts with a non-negotiable; scope changes; new runtime dependencies.
- Items whose category is unclear; anything needing the game client, an account or a payment. That includes choosing between ids that the game's tables don't settle.
- A flaky test that won't stabilise; blockers left after three fix rounds.
- Merging a guardrail PR (above), and changing the settings of the repository, Pages or the domain.
- Going against something the owner has decided (`docs/plans/owner-decisions.md`, `docs/brief.md`).
- What a revert can't undo: the merge that first makes a link format or a fixed number live, a release, and deleting or overwriting what git doesn't hold, such as the owner's exports.
- Removing or loosening a test, check or budget so that something passes.
- Licences and legal text (the non-affiliation notice, the privacy policy), and art, fonts or code from others.
- Speaking for the owner outside this repo, answering other people in it, and merging their PRs. Dependabot's follow `docs/ci.md`.
- A secret or personal detail found in the repo or its history.

**Manual tests:** anything only a person can check becomes a GitHub issue from the `manual-test` template: expected behaviour, steps and a checklist.

## Conventions

- Conventional commits. `main` changes only through squash-merged PRs from `feat/`, `fix/` or `chore/` branches named after the task (`feat/T-05-link-format`).
- Add an ADR (`docs/adr/NNNN-title.md`, one page) for any decision that's hard to reverse.
- The repo is public. Never commit personal details, game account data, raw game tables or secrets.
- WoW terms follow the game client's spelling.
