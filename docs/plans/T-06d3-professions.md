# T-06d3: Cooking, and Find Herbs without rank 2

## 1. Goal and tier

The menu gains Cooking, and Find Herbs loses its rank 2. The owner settled both in [issue #39](https://github.com/ulkden/wow-keybinder/issues/39): "T-06d3" in [the owner's decisions](owner-decisions.md).

**Tier B:** curated data only. The script, the page and the link format don't change. One PR, about 15 changed lines without generated data, the ledger and this spec.

**The task was split.** The plan was all nine professions that open a window or fish. The owner was asked only about Cooking, and choosing between ids that the tables don't settle is the owner's. So the other eight wait for the owner as T-06d3b. Section 9 has what is known about them. Sections 2 to 8 are about this PR only.

## 2. The entries

Both are in `utility/professions`, in `tools/curation/utility.ts`:

- **Cooking** is a spell with `ids: [2550, 3102, 3413, 18260]`, `countRanks: true` and `leftOut: [1240945, 1240956, 1240967, 1240980]`. The game calls the ranks Apprentice, Journeyman, Expert and Artisan, so the script finds no number and needs `countRanks`.
- **Find Herbs** becomes `{ kind: 'spell', name: 'Find Herbs', ids: [2383], leftOut: [8387] }`, without `countRanks`.

The group stays in alphabetical order and has 9 entries: Bait and Tackle, Cooking, Disenchant, Find Fish, Find Herbs, Find Minerals, Gardening, Smelting, Tanning.

No `tags` and no `short`. The group's name already finds Cooking under "professions", and its short text is "Coo". Skinning, Herbalism and Mining stay out.

Comments say why, in the code:

| Where | What it says |
|---|---|
| Cooking | The ids in `leftOut` are a second set, which looks like an unfinished copy. The owner saw the first set in the game (issue #39) |
| Find Herbs | Its rank 2 can't be reached (issue #39) |
| Find Minerals | The game numbers only its second rank. The old comment also names Find Herbs |
| The header of the file | This spec, for Cooking and Find Herbs |

## 3. Links that hold 8387

The menu shows the highest rank by default. So a player who chose Find Herbs there has 8387 in the link, not 2383. Links have been live since T-12a3.

**After this task such a key shows the placeholder for an unknown id.**

| What | Today | After |
|---|---|---|
| The key | FH, with the rank 2 | ? |
| Its name for screen readers | Q, Find Herbs (Rank 2) | Q, unknown assignment |
| The note on the page | none | 'A "?" on a key is an assignment that this page doesn't know. All of it stays in the link. …' It ends with "the link may be old or damaged" |
| The link | 8387 | 8387, also after other edits |

The key can still be swapped, cleared and replaced. A link with 2383 says "Find Herbs" instead of "Find Herbs (Rank 1)".

**This is what N1 asks for**, and what `docs/data-sources.md` says about an id that leaves the menu. It needs no code. The options were:

| Option | What it means |
|---|---|
| **A. The placeholder (chosen)** | No code. Players with such a link choose Find Herbs again |
| B. The page still knows 8387, but the menu doesn't offer it | The key says "Find Herbs". `alsoIds` does this, but only for items. Allowing it for spells changes the data script, which is tier A. T-06e4 needs something like it for Summon Warhorse, so it can move 8387 there |
| C. Keep rank 2 in the menu | Against the owner's decision |

A doesn't rule out B: the link keeps 8387, so the name comes back if T-06e4 does B.

## 4. Files

| File | Change |
|---|---|
| `tools/curation/utility.ts` | section 2 |
| `src/data/utility.json` | written by `npm run data` |
| `docs/plans/README.md` | section 7 |
| `docs/link-format.md` | It said that normally only an out-of-date reader meets unknown numbers. 8387 is the first id to leave the menu since links went live, so that is no longer true for ids. No rule of the format changes |
| `docs/plans/owner-decisions.md` | It said that no data has changed yet. The decisions stay as they are |

The new row uses the existing components, with the same keyboard path, names for screen readers and tokens.

## 5. Acceptance criteria

1. `npm run data -- tools/raw/client/1.60.1.71619` exits 0 without a problem. Its summary says "Craftables/Utility: entries 157, ids 161". On `main` it is 156 and 158. A second run changes nothing.
2. In `src/data/`, only `utility.json` changes.
3. Compared with `main`, the data has exactly Cooking more, with 2550, 3102, 3413 and 18260 as ranks 1 to 4. Find Herbs has only 2383, without a rank. Every other entry is the same. The tester checks this with a script of their own.
4. The group "Professions" has the 9 entries of section 2, in that order. None of the eight professions of T-06d3b is in the data.
5. Reviewer 1 looks up Cooking's 8 ids and 8387 in the tables: the name, the rank's name and the skill line.
6. Each `leftOut` has its reason in a comment, and no comment says more than the tables or the owner do.
7. On the page, "cooking" finds only Cooking Rank 4, and with "Show lower ranks" all four ranks. "find herbs" finds one row without a rank. Checked for two classes.
8. Cooking goes on a key and comes back after a reload, with its rank.
9. A link that holds 8387 on a key opens as section 3 says. After an edit of another key, `decodeLink` still finds 8387 in the new link. To make one, use `encodeLink`, or assign Find Herbs on the live page before the merge.
10. Nothing changes outside the files of section 4 and this spec. No test changes.
11. `./scripts/gate.sh` passes, and so do the browser tests in Chromium and Firefox. WebKit runs only in CI.

## 6. Tests

**No new ones, and none has to change.**

- **Unit:** `tools/data.test.ts` compares the file with the curation. `src/core/describe.test.ts` covers unknown ids.
- **Property:** none new, because no logic changes. `src/core/link.test.ts` covers any id.
- **Browser:** `e2e/address.spec.ts` already opens, swaps, clears and replaces an unknown assignment.

**Search.** A read-only script made the new data in memory and compared the results of the queries in the tests, for every class. None of the queries that the tests type finds anything else than before.

**Time.** The three "with everything open" tests in `e2e/menu.spec.ts` get 3 more rows, 1,117 instead of 1,114. That shouldn't be noticeable. But in WebKit in CI they took up to 27.2 s in the last ten runs, and their limit is 30 s. If one times out, don't raise the limit and don't check less.

## 7. Ledger

1. The row T-06d3 becomes "Data: Cooking, and Find Herbs without rank 2", `in review`, with its PR.
2. A new row after it: T-06d3b, "Data: the other eight professions that open a window or fish", tier B, `todo`. It needs T-06d3 and the owner's answer on the eight ids (section 9 of this spec, and the manual-test issue).
3. "Resume here":
   - Cooking is in the menu, and Find Herbs has no rank 2 (T-06d3).
   - T-06d3b waits for the owner.
   - T-17 waits for the owner in [#105](https://github.com/ulkden/wow-keybinder/pull/105).
   - Next is T-06e4 instead of T-17, without Noggenfogger Elixir as long as its id is unknown.
   - "The ids for T-06d3 and T-06e4 are there" becomes "The ids for T-06e4 are there".
4. "Done when": "T-06d1–d3" becomes "T-06d1–d3b", and "the nine professions if T-06d3 does" becomes "eight professions if T-06d3b does".
5. Remove the note "For T-06d3: Cooking's ids are the first set…". It is done.
6. The note "For T-06d3: Engineering has a ninth learned id…" becomes "For T-06d3b: …", and points to section 9 of this spec.
7. In the notes "For T-13a: the icons to export…" and "For T-14b: if T-06b7b, T-06d3…", T-06d3b takes the place of T-06d3.
8. The note "From T-06d4: the three 'with everything open' tests": WebKit took up to 27.2 s before T-06d3. T-06d3b adds 32 rows.
9. New note: "For T-06e4, from T-06d3: links from before T-06d3 can hold Find Herbs rank 2 (8387), which shows as unknown now. If `alsoIds` is allowed for spells, 8387 can go there. The six spells that T-06e4 takes out of the menu will show as unknown in the same way."

**Leave T-09d3's row, T-17's row and the nits of #103 alone:** #105 has them. Both PRs change "Resume here", so the second one to merge gets a small conflict.

## 8. Out of scope

- The other eight professions (T-06d3b).
- Rank 2 of Find Minerals (8388). It looks just like the one of Find Herbs, but the owner hasn't said anything about it. The manual test asks.
- Option B of section 3, faster browser tests, icons (T-13a), and the older specs.

## 9. T-06d3b: the other eight professions

**This section isn't part of the PR of T-06d3.** T-06d3b is a small PR of its own, tier B, once the owner has answered: **do players have the first set of ids for these eight?** One id of each, from the manual test, answers it. So does the owner's word that the evidence below is enough.

### Entries

Alchemy, Blacksmithing, Enchanting, Engineering, First Aid, Fishing, Leatherworking and Tailoring, in `utility/professions`, in the same form as Cooking. The table in section 4 of [the T-06d spec](T-06d-craftables-functions.md) has both sets. If the owner confirms the first set, it goes in `ids`, and the second in `leftOut`.

**Engineering** has a fifth id in `leftOut`: 1235244. It is one of three spells with the same flags and icon: 1235230 Mining, 1235236 Herb Gathering and 1235244 Engineering. All three come automatically with the skill, and have no rank and no text. They are probably what the game casts when a player gathers from something, which is inferred. It isn't a rank of Engineering. If the spellbook shows it, ask the owner.

### Evidence for the first set

It is strong, but no proof:

- **The second sets were made together.** 1240943 to 1240988 go through eleven professions in alphabetical order, first all of rank 1, then rank 2, and so on. Cooking's second set is part of that row, and the owner has seen that players don't have it.
- **All the pairs differ in the same way as Cooking's.** The second set's text only points to the first set's, and its `NumSkillUps` is 0. In the exports, nothing outside the second sets refers to them.
- **Fishing is the clearest.** Only its first set has a duration and a range, as casting a line needs.
- **First Aid is the least clear.** Its second set (1240927 to 1240930) is outside that row and has the right icon. The text and `NumSkillUps` still show the same pattern.

### Acceptance criteria, in short

1. Criteria 1, 2, 6, 8, 10 and 11 of section 5 hold, with the summary "entries 165, ids 193".
2. The group has 17 entries: Alchemy, Bait and Tackle, Blacksmithing, Cooking, Disenchant, Enchanting, Engineering, Find Fish, Find Herbs, Find Minerals, First Aid, Fishing, Gardening, Leatherworking, Smelting, Tailoring, Tanning.
3. The ids are those that the owner confirmed. Reviewer 1 looks up all 64 of the two sets, and 1235244.
4. "fishing" and "first aid" find the profession first.

**Tests:** no new ones. In the same script, the only query of the tests that finds more is "a": Alchemy and First Aid. No expected result changes.

**Time:** the "with everything open" tests get 32 more rows, 1,149 instead of 1,117, about 3%. In WebKit that leaves little to spare. If one times out, stop: a PR of its own makes the tests faster first. Raising the limit is the owner's decision.

**Ledger:** its own row, "Resume here", and the notes that name T-06d3b.

## 10. What only a person can check

One `manual-test` issue, with T-06d3's PR. It doesn't hold up the merge, but **T-06d3b waits for its first eight boxes**.

**Title:** Manual test: the ids of eight professions, and Find Herbs in old links (T-06d3)

**Expected:** the eight professions have ids of the first set, like Cooking (#39). They aren't in the menu yet: T-06d3b adds them once their ids are known.

**Steps:** on a character with the profession, put it in action slot 1 and type `/dump GetActionInfo(1)`. Any rank will do, and one id for each profession is enough. Write down any other id.

**Checklist:**

- [ ] First Aid: 3273, 3274, 7924 or 10846. This one is the least certain
- [ ] Fishing: 7620, 7731, 7732 or 18248
- [ ] Alchemy: 2259, 3101, 3464 or 11611
- [ ] Blacksmithing: 2018, 3100, 3538 or 9785
- [ ] Enchanting: 7411, 7412, 7413 or 13920
- [ ] Engineering: 4036, 4037, 4038 or 12656
- [ ] Leatherworking: 2108, 3104, 3811 or 10662
- [ ] Tailoring: 3908, 3909, 3910 or 12180
- [ ] Is there a second "Engineering" in the spellbook (1235244), and can it be pressed?
- [ ] Can Find Minerals reach rank 2 (8388)? Find Herbs can't
- [ ] In the page: open a link from before this change with Find Herbs on a key. It shows "?". Is that fine, or should the key still say "Find Herbs"?

**Older issues.** The orchestrator adds a comment with a link to the new issue to #39 (Cooking is in, rank 2 of Find Herbs is out, and the other eight wait) and to #81 (Cooking is in).

## 11. Unconfirmed

- **The ids of the eight professions, and what 1235244 does.** The manual test settles both, for T-06d3b.
- **That the WebKit tests stay under 30 s.** CI settles it.
