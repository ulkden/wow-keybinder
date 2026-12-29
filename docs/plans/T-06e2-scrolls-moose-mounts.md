# T-06e2: the Mage's scrolls and the Moose Mounts

## 1. Goal and tier

The Mage gains 27 scrolls of their own, and every class gains the three Moose Mounts. [The owner's decisions](owner-decisions.md), "T-06e2", ask for both.

**Tier B:** curated data. The curation format and the script carry both additions as they are, and the link format doesn't change. A change to the script would have been tier A.

**One PR.** About 65 changed lines without generated data and this spec.

**One entry needed the owner's answer:** Scroll of Cryoblast. It makes an existing test fail (section 4). The owner chose option A on 2026-12-29, so the PR has all 27 scrolls, and that test types "socrc".

## 2. The scrolls

All ids are from the exports in `tools/raw/client/1.60.1.71619`: `ItemSparse` for the name and the class, `ItemXItemEffect` and `ItemEffect` for the use, `Spell` for what it does.

**They are items, not spells.** Each of the 27 is for Mages only (`AllowableClass` 128), can be used (`TriggerType` 0), and has a name that no other item has. So no id was chosen by guessing.

**They go into `mage/general`,** in a block of their own after Shoot and Study, as the poisons do in `rogue/general`. The order is that of this table, from top to bottom. The number in brackets is the required level.

| What | Entries, in this order | What the use does |
|---|---|---|
| Damage | Scroll of Cryoblast 217495 (16), Scroll of Greater Cryoblast 277499 (46) | Frost damage in an area |
| Control | Scroll of Polymorph: Odd Melon 213550 (16), Scroll of Confuse Beast 277484 (16), Scroll of Rebuke Elemental 277491 (25) | as the names say |
| Help | Scroll of Minor Evocation 213564, Scroll of Khadgar's Unlocking 277492 (25), Scroll of Liminal Passage 213548 | restores mana; opens locks; teleports to a party member |
| Familiars | Scroll of Rat Familiar 275069 (5), Scroll of Frog Familiar 277483 (16), Scroll of Cat Familiar 277493 (25) | an Intellect buff |
| Imbue, fire and frost | Scroll of Imbue Lesser Flame 274947 (5), Flame 277497 (25), Greater Flame 277500 (46), Frost 277485 (16), Greater Frost 277501 (46), Baleflame 277487 (16), Balefrost 277496 (25) | a weapon buff for an hour, like all of Imbue |
| Imbue, other | Scroll of Imbue Accuracy 277494 (25), Precision 277502 (46), Striking 277486 (16), Quickening 277495 (25), Spellbreak 277503 (46), Spark 277489 (16), Chillknife 275067 (5), Iceknife 277488 (16), Manablade 277498 (25) | |

- Every Imbue entry has the full name, such as "Scroll of Imbue Greater Flame".
- **Tag:** `['mana']` on Scroll of Minor Evocation, by the rule of T-06c: it also belongs with what restores mana, and its name doesn't say so. No other entry gets one.
- **Spellbreak:** its use points to spell 1295720, which is called "Imbue Lesser Flame". That looks unfinished in the game's data. The item's id is clear, so it is in, and the manual test asks about it.

### Mage items that stay out

| Entries | Why |
|---|---|
| Scroll of the Blade 217496, Scroll of the Saber 277490, Scroll of Wit 277504 | Each is used once on one named weapon, never from a key. T-06d left out enchanting scrolls for that reason |
| Scroll of Comprehension 215257 | It only raises the skill for Comprehend Scroll, which the owner left out for good |
| Scroll of Reintegration 211800, Arcane Recovery I 211953, Arcane Accuracy I 211954, Arcane Protection - Fire I 211955 and - Frost I 211956, Arcane Power I 211957, Scroll of Geomancy 223171 | Leftovers of another version of the game, judged by their old ids and icons |
| Scroll of Arcane Angling 213549, Scroll of Controlled Displacement 213551, and the scrolls with scrambled names, such as "Scroll: KWYJIBO" | They have no use |
| Mysterious Troll Scroll 216879, Scroll: Essence of Fire 230903 and Frost 230947, SEENECS FO ROFTS 230946, SERELS PATALIS GNEMIND 231304, and all "Spell Notes" | For quests, or for learning a spell |

Scroll of Spatial Mending and the "Endless" scrolls stay out as the owner decided.

### `leftOut`

No `leftOut` field names a scroll. That field is for a spell of the same name as an entry, and items have no such check. The scrolls are recorded as left out only in `T-06c-consumables-gear.md` (question 11), the PR of T-06c1, and issues #33 and #81. So nothing in the curation has to be removed, and `leftOut: [28271, 28272]` at Polymorph stays.

## 3. The Moose Mounts

They are spells. A new last group, **"Mounts"** (`utility/mounts`), in Craftables/Utility holds them, sorted by name:

| Entry | Id |
|---|---|
| Black Druid Moose Mount | 1309377 |
| Green Druid Moose Mount | 1309380 |
| White Druid Moose Mount | 1309379 |

- **The names are the game's.** The script refuses any other, so "Druid" stays, although every class sees them.
- **The class** can't be read from the tables. The spells are in the Mounts line (777) with class mask 0, and the items that teach them (280600 to 280602) have no row in `ItemSparse`. The owner's word settles it.
- **A fourth moose,** Mossmane Groverunner 1309381, isn't one of the three that the owner named. It stays out, and so do all other mounts.

## 4. The search, and the test that fails

| Typed | Found |
|---|---|
| imbue | the 16 Imbue scrolls, for the Mage only |
| familiar | the three Familiars, for the Mage only |
| moose, mounts, druid | the three mounts, for every class |
| polymorph | Polymorph, then Scroll of Polymorph: Odd Melon |
| evocation | Evocation, then Scroll of Minor Evocation |
| cryoblast | Scroll of Cryoblast, Scroll of Greater Cryoblast |

**The failing test.** "finds a word with a mistake that is still being typed" (`src/core/search.test.ts:79`) types "socr" as the Mage and expects Scorch among the results. With Scroll of Cryoblast in the data, "socr" is an abbreviation: **S**croll **o**f **Cr**yoblast. Typing mistakes only count if nothing matches better, so Scorch is no longer found. One letter later, "socrc" finds it again.

`CLAUDE.md` leaves it to the owner to loosen a test so that something passes. Whether another query loosens this one is a matter of opinion, so it was the owner's choice. **The owner chose A on 2026-12-29.** The options were:

| Option | What it means |
|---|---|
| **A. Type "socrc" in the test (recommended)** | One letter changes. The test checks the same thing as strictly: "socrc" has two mistakes against the whole word "scorch", so it is only found because the word is still being typed. It passes on the old data too. A Mage who mistypes Scorch sees only the scroll for one key press |
| B. Look for mistakes also if only an abbreviation matches | The test stays, and "socr" gives both. It changes how the search works for every abbreviation, so it belongs in a PR of its own before this entry |
| C. Leave Scroll of Cryoblast out | Nothing else changes, but the owner asked for the Mage's scrolls |

All unit tests passed in a draft of each option.

Where this spec says what holds while the entry waits, that no longer applies: the numbers for 27 scrolls do.

## 5. Files

| File | Change |
|---|---|
| `tools/curation/mage.ts` | the block with the scrolls. A comment says that they are items, and names this spec for what is left out |
| `tools/curation/utility.ts` | the group and its block. The comment at the top says that the mounts aren't crafted, and names this spec |
| `src/data/mage.json`, `utility.json` | written by `npm run data` |
| `src/core/search.test.ts` | one new test (section 7); with option A, also the one query |
| `docs/plans/README.md` | section 9 |

There is no change to the UI code. The new rows and the group heading use the existing components, with the same keyboard path, names for screen readers and tokens.

**N1.** Links hold the kind and the id, never a group, a place or an order. This task only adds ids. In a draft, each of the 30 came back the same from a link. None of them is in `src/core/fixtures/`, and no number in `link-numbers.ts` changes. A page from before this task shows such an id as "unknown assignment" and keeps it.

**N8.** The initial JavaScript stays at 34.2 KB gzipped. The data files load later.

**Short texts on keys.** Until the icons arrive (T-13a), some scrolls share a text: Imbue Flame and Imbue Frost are both "SoIF". The label shows the full name. Don't add `short` for that.

## 6. Acceptance criteria

"27 (26)" means: 27 with Scroll of Cryoblast, 26 while it waits.

1. `npm run data -- tools/raw/client/1.60.1.71619` exits 0 without a problem. A second run changes nothing.
2. Its summary says: Mage 86 (85) entries and 223 (222) ids, Craftables/Utility 155 entries and 157 ids. The other sections are as on `main`.
3. In `src/data/`, only `mage.json` and `utility.json` change. `menu.json` is the same, byte for byte.
4. Compared with `main`, the data has exactly the 27 (26) scrolls and three mounts more, with the names, ids, groups, order and tag of sections 2 and 3. Every other entry is unchanged and in the same order. The tester checks this with a script of their own.
5. Reviewer 1 looks up all ids in the tables again: the name, that no other item has it, that it is for Mages only, and that it can be used. For the mounts: the name and the Mounts line.
6. Nothing from "Mage items that stay out" or from "Stays out" in the owner's decisions is in the data, except what already was.
7. In the page, the search gives what section 4 says, for the Mage and for one other class.
8. The Mage still has the four groups Arcane, Fire, Frost and General. "Mounts" is the last group of Craftables/Utility for every class.
9. One scroll and one mount go on a key by click, by keyboard and by dragging, and come back from the link after a reload.
10. `src/core/fixtures/` and `docs/link-format.md` are unchanged. Nothing in `tools/` changes outside `tools/curation/`, and nothing in `src/` outside `src/data/` and `search.test.ts`.
11. No existing test changes, except the one query if the owner has chosen option A. The PR then links to that answer.
12. The comments and the ledger are as sections 5 and 9 say.
13. `./scripts/gate.sh` passes, and so do the browser tests in Chromium and Firefox. WebKit runs only in CI.

## 7. Tests

- **Unit, new,** in `src/core/search.test.ts`: "shows the Moose Mounts to every class, and the scrolls of the Mage to no other". For every class in `prepared`, "moose" gives the three mounts in order, and "imbue" gives 16 results for the Mage and none for the others. It passed in a draft.
- **Unit, already there:** `tools/data.test.ts` compares the files with the curation. "puts every entry of the Mage first when its name is typed" covers each scroll.
- **Property:** none new, because no logic changes. `link.test.ts` covers any id.
- **Browser:** none new. In a draft with all 27 scrolls, the existing tests passed in Chromium and Firefox. No count in them depends on these groups.

## 8. Out of scope

- T-06e3 and T-06e4, and what the owner's decisions list under "Stays out".
- Other mounts, and the class mounts of the Paladin and the Warlock, which stay where they are.
- Changes to the search (option B), the icons (T-13a), and older specs.
- The comment in `.github/workflows/ci.yml` (section 9): that file needs the owner's approval.

## 9. Ledger

1. T-16: `merged`, #94. T-06e2: `in review`, with its PR.
2. "Resume here": T-06e3 is next instead of T-06e2. The other sentences stay. If Scroll of Cryoblast waits, add it to what waits, with a link to section 4.
3. New nit: "From T-16: the comment at `.github/workflows/ci.yml:35` says 'e2e tests it', but the `browser` jobs do that now. Fix it with the next change to CI."
4. Remove the note "For T-06e2, from T-06b6: three mounts named…".
5. "For T-13a: the icons to export…": "T-06e2 to e4" becomes "T-06e3 and T-06e4".
6. "T-06e1–e4" under "Done when" stays.

## 10. What only a person can check

One `manual-test` issue. It doesn't hold up the merge.

**Title:** Manual test: the Mage's scrolls and the Moose Mounts have the ids that players have (T-06e2)

**Expected:** a Mage can use these scrolls from the action bar, and any class can use the Moose Mounts. The tables show the ids, but not whether a player can get them.

**Steps:** get the scroll or mount, or find a player who has it. Read its id with an addon that shows ids. Or type `/dump GetItemInfoInstant("NAME")` for a scroll in your bags: the first value is the id. For a mount, drag it to action slot 1 and type `/dump GetActionInfo(1)`. Neither command has been tried in Forever yet. Write down any other id.

**Checklist:**

- [ ] Where do the scrolls come from? We expect Study
- [ ] One Familiar: Rat 275069, Frog 277483 or Cat 277493
- [ ] Two Imbue scrolls, such as Lesser Flame 274947 and Chillknife 275067, the two for level 5
- [ ] Scroll of Imbue Spellbreak 277503: does it exist, and what does it do? The tables give it the spell of Imbue Lesser Flame
- [ ] Scroll of Cryoblast 217495 or Greater Cryoblast 277499
- [ ] Scroll of Confuse Beast 277484, Rebuke Elemental 277491 or Khadgar's Unlocking 277492
- [ ] Do these three with older ids exist: Minor Evocation 213564, Liminal Passage 213548, Polymorph: Odd Melon 213550?
- [ ] A Moose Mount: black 1309377, white 1309379 or green 1309380. Can a class other than the Druid use it?
- [ ] Does a Mage bind any scroll that is missing from the menu?
- [ ] In the page: are the scrolls easy to find under General, and the mounts under Craftables/Utility, Mounts?

**Left out on purpose, named in the issue:** the first three rows of "Mage items that stay out", Comprehend Scroll, and Mossmane Groverunner. If Scroll of Cryoblast waits, say so there and drop its id from the checklist.

**Older issues.** The orchestrator adds one comment to each, with a link to the new issue:

| Issue | Settled by this task |
|---|---|
| #29 | the question about the Moose Mounts: they are in, for every class |
| #33 | step 4 names the Mage's scrolls as left out; they are in now |
| #81 | the same, and the Moose Mounts |

## 11. Unconfirmed

- **Whether players can get each scroll and mount in Forever.** The issue settles it; the implementer doesn't need to.
- **That Study makes the scrolls.** Inferred from its description, "a bundle of scrolls". The entries are right either way, so no comment in the code should claim it.
- **That Reintegration, Geomancy and the five "I" scrolls are leftovers.** Inferred from their ids and icons. The issue asks what is missing.
- **The browser tests in WebKit.** They weren't run on this Mac. CI settles it.
