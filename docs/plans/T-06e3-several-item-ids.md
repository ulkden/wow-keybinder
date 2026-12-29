# T-06e3: items with several right ids under one name

**Goal:** Atiesh, the Talisman of Arathor, the Defiler's Talisman and the Faction Banner are in the menu, one row each. The data script has a rule for items that share a name, and a name that nobody decided about fails.

**Tier A:** it changes the data script and which ids of a live link the page knows.

The owner decided that these four go in: "T-06e3" in [owner-decisions.md](owner-decisions.md). T-06e4 uses the same rule for the Insignias, which aren't added here.

## 1. The rule

**One name is one entry.** The entry has one id that the menu gives. The other right ids stand beside it, so the page knows them too.

```ts
// One for each level: 58, 48, 38 and 28.
{ kind: 'item', name: 'Talisman of Arathor', ids: [20071], alsoIds: [21117, 21118, 21119] },
```

| Question | Answer |
|---|---|
| Menu and search | One row for every class, as for all gear. Nothing has to be told apart |
| What goes in a link | The id in `ids` |
| Another id of the name, from a link | It has the same name, short text and icon. It stays that id when the layout is encoded again |
| Which id goes in `ids` | The one with the highest required level. If that doesn't decide, the lowest id |
| Items of the name that are wrong | `leftOut`, with a comment that says why, as for spells |

**What fails:**

| Mistake | Message | Where |
|---|---|---|
| The game has another item of the name, in neither `alsoIds` nor `leftOut` | the game has other items of this name, so put each in `alsoIds` or `leftOut` (item …) | `npm run data` |
| `leftOut` has an id that isn't another item of the name, or is also in `ids` or `alsoIds` | its `leftOut` isn't needed (item …) | `npm run data` |
| `alsoIds` on another kind | only an item can have `alsoIds` | also in CI |
| An id twice in one entry, across both fields | it lists an id twice (item …) | also in CI |
| An id in `alsoIds` that is in another entry | already in … as '…' (item …) | also in CI |
| Another icon than the first id's | its icon differs from the first id's (item …) | `npm run data` |
| Another name, or no such id | the messages that exist | `npm run data` |

CI doesn't have the game's tables. It rebuilds them from `src/data/`, so it can't see a missing item, or a name or icon that isn't the game's. The checks of spells have the same limit. Whoever tests or reviews a data PR runs the script.

**This closes a gap.** Today several ids are refused, but one id of an ambiguous name passes without a word. Tried on `main`: Atiesh with 22737, the wrong one, builds. So 23 entries that are in the menu already need a `leftOut` too (section 3).

**It fits the Insignias.** Tried in a draft: one entry for each faction, with the confirmed set in `ids` and `alsoIds` and the other set in `leftOut`. With both sets in `alsoIds` it builds too. With one id alone it fails and names the other 15.

### Rejected

- **Several `ids` on an item.** The code reads several ids as ranks from 1 up, so "Show lower ranks" would list the same name four times.
- **An entry for each class, with `class`.** Atiesh's classes aren't in the tables, and it doesn't serve levels or factions. It would also loosen tests that refuse one item in two classes.
- **A row for each level or faction, with our own names,** such as "Faction Banner (Horde)". The script takes only the game's names, because that is how it notices a wrong id. The detail doesn't help a layout either.
- **The class's own id in the link.** It needs a new table of classes, and nothing on the page uses it. It can come later without harm to links, because the page knows every id.

No ADR: the link format doesn't change, and which id goes in `ids` can change later without breaking a link.

## 2. The four entries

From the tables of build 1.60.1.71619. No item is limited to a class.

| Entry | `ids` | `alsoIds` | `leftOut` | Group, before |
|---|---|---|---|---|
| Atiesh, Greatstaff of the Guardian | 22589 | 22630, 22631, 22632 | 22737 | `gear/weapons`, first |
| Defiler's Talisman | 20072 | 21115, 21116, 21120 | – | `gear/accessories`, Earthen Sigil |
| Talisman of Arathor | 20071 | 21117, 21118, 21119 | – | `gear/accessories`, Talisman of Ascendance |
| Faction Banner | 279972 | 279973 | – | `utility/camp`, Fermenter |

No `tags` and no `short`. On a key they read AotG, DT, ToA and FB.

- **Atiesh:** the four are staves with the same icon, slot, level (60) and use, Portal: Karazhan (28148). They differ in their stats and in what they give the party: spell critical chance, spell damage and healing, healing, or mana. Which class has which isn't in the tables, and the rule doesn't need it. **22737 is left out:** it can't be worn, and its use is Exorcise Atiesh, "only usable on consecrated earth". It is a step of the quest. The T-06c spec doesn't mention it.
- **The Talismans:** trinkets with the same icon, faction and kind of use (absorbs physical damage). One for each required level: 58 (20071, 20072), 48 (21117, 21115), 38 (21118, 21116) and 28 (21119, 21120).
- **Faction Banner:** 279972 names "members of the Horde", 279973 "members of the Alliance". The rest is the same.

## 3. `leftOut` on 23 entries that are in already

No id in the menu changes, and `src/data/` stays the same for them. The reasons are in section 6 of [the T-06c spec](T-06c-consumables-gear.md), in [the T-06d spec](T-06d-craftables-functions.md) ("How items are chosen") and in [the T-06e1 spec](T-06e1-leftovers-additions.md).

| Entry | `leftOut` | Comment |
|---|---|---|
| Minor, Lesser Healing Potion | 287966; 287967 | one comment for all potions: they are bound, need only level 1, or have a use of their own |
| Greater, Superior, Major Healing Potion | 223914, 287977; 288896; 223913 | |
| Minor, Lesser, Superior Mana Potion | 287968; 287969; 288897 | |
| Swiftness, Free Action, Invisibility Potion | 287975, 288898; 287976; 217693 | |
| Minor, Lesser, plain, Greater, Major Healthstone | 19004, 19005; 19006, 19007; 19008, 19009; 19010, 19011; 19012, 19013 | probably for the talent Improved Healthstone; issue #33 asks |
| Lesser Wizard Oil, Rough and Elemental Sharpening Stone | 287979; 287978; 287980 | bound, and need only level 1 |
| Infernal Lasso | 220216 | a quest item |
| Mirage Mirror, Field Guide | 278744; 213563 | can't be used |
| Rune of Metamorphosis | 210980 | teaches Warlocks a spell |

If issue #33 shows that the talent gives another Healthstone, its ids move from `leftOut` to `alsoIds`.

## 4. Files and design

| File | Change |
|---|---|
| `src/core/catalog.ts` | `Entry.alsoIds?: readonly number[]`, and `everyIdOf(entry): EntryId[]`: `ids`, then each of `alsoIds` with the icon of the first |
| `src/core/describe.ts` | `namesOf` uses `everyIdOf` |
| `tools/catalog.ts` | `CuratedEntry.alsoIds`; the comment on `leftOut` covers items; the checks of section 1; the search for "already in" and `tablesOf` use `everyIdOf` |
| `tools/namesakes.ts` (new) | `checkNamesakes(curation, tables)`, the two checks that need every item |
| `tools/build-data.ts` | calls it beside `checkLearned` |
| `tools/curation/` | `consumables.ts`, `gear.ts`, `utility.ts`: sections 2 and 3 |
| `src/data/gear.json`, `utility.json` | generated: four new lines |
| `docs/data-sources.md` | "The data script": the rule, its checks, and which of them CI can't see. "After a patch": the script also reports a new item with an old name |
| `docs/link-format.md` | one sentence at "Spells and items": some items share a name, one for each class, level or side. The page writes one of them, so a reader that looks for the item in the game should also look for its name |
| `docs/plans/README.md` | section 8 |

- **In the data file** `alsoIds` is a list of plain numbers after `ids`, only where there are any. `ids` keeps its form.
- **`rowsOf`, `rowsFor` and the search don't change:** they read `ids`.
- **`checkNamesakes` isn't part of `buildCatalog`.** With the tables that `tablesOf` rebuilds in CI, every `leftOut` would look needless.
- `Map.groupBy` isn't in the project's TypeScript `lib`. A plain filter over the items is fast enough: the whole script takes under a second.
- **UI:** no component, keyboard path or token changes. A screen reader hears the name of the row or key, as for any item, such as "Q, Faction Banner".

**Size, from a draft:** about 250 added and 45 removed lines in code, tests and curation, and some 30 in docs. That is at the limit. If it grows, split it: first `checkNamesakes` with the 23 `leftOut`s, then `alsoIds` with the four entries.

## 5. Acceptance criteria

1. `npm run data -- tools/raw/client/1.60.1.71619` exits 0, and a second run changes nothing. It prints 178 entries for Gear, 156 for Craftables/Utility, and the same as before for the others.
2. The diff of `src/data/` is four new lines: three in `gear.json`, one in `utility.json`. The ids, their fields and their places are those of section 2.
3. With `alsoIds` and `leftOut` taken off Atiesh, the script exits 1, names 22630, 22631, 22632 and 22737, and leaves `src/data/` unchanged.
4. With any one `leftOut` of section 3 taken off, the script exits 1 and names those ids. With a `leftOut` added to an entry whose name is unique, it exits 1 too.
5. Each other mistake in the table of section 1 is refused with its message.
6. For each of the 14 ids in `ids` and `alsoIds` of section 2, a link with it shows the entry's name, not "?". Decoding and encoding the link again gives the same layout.
7. 22737 in a link shows "?" and stays in the link.
8. For every class, "atiesh" and "faction banner" find one row each, with "Show lower ranks" on too. Choosing a row puts the id in `ids` on the key.
9. Every `alsoIds` and `leftOut` that this task adds has a comment that covers it.
10. `src/core/fixtures/` and `src/core/link.ts` are unchanged, and `docs/link-format.md` changes by the one sentence only.
11. No existing test is removed or loosened. The number of rows in Accessories in `e2e/menu.spec.ts` goes from 133 to 135 (`last` from 132 to 134), because the data grew.
12. The docs and the ledger are as sections 4 and 8 say.
13. `./scripts/gate.sh` passes, and so do the browser tests in Chromium and Firefox. WebKit runs only in CI.

## 6. Tests

**Unit**

- `tools/namesakes.test.ts` (new), with made-up tables. Accepts: a unique name, a decision about each id, a spell. Refuses: no decision, a decision about some, a needless `leftOut` (the entry's own id, one of `alsoIds`, another name, an unknown id).
- `tools/catalog.test.ts`: writes `alsoIds` after `ids`; one case for each mistake of section 1 that `buildCatalog` finds, among them an id that another entry has in `alsoIds`; a misspelt `alsoId` in the test of the types.
- `src/core/describe.test.ts`: "finds every id of the data" also covers `alsoIds`. For each of the four names: every id has the name and short text, the menu gives only the first, and each is the same after a link. 22737 is unknown and is kept.
- `src/core/search.test.ts`: criterion 8, for every class in `prepared`.

**Property,** in "any valid curation" of `tools/catalog.test.ts`: items get up to three `alsoIds`. "gives the same files again from what the files hold" then covers `tablesOf`, on which CI's check of `src/data/` depends.

**Browser:** none new. The names on keys and the rows come from the functions above, and `e2e/address.spec.ts` covers a link that is opened. `e2e/menu.spec.ts` changes as criterion 11 says.

In a draft, a mutation of each of these made a test fail: `namesOf`, `tablesOf`, "already in", the icon, the kind, and the missing ids. That `build-data.ts` calls `checkNamesakes` shows only in criteria 3 and 4, so the tester runs those.

## 7. Out of scope

- The Insignias, and all else that waits for an id (T-06e4).
- Benediction and Anathema: they wait for a player (issue #35).
- Showing gear only to some classes, levels or factions, or choosing the id by class.
- Changing which id an entry has today, or moving the Healthstones to `alsoIds` before issue #33 is answered.
- Older specs, `docs/brief.md` and `.github/workflows/ci.yml`.

## 8. Ledger

1. T-06e2: `merged`, #95. T-06e3: `in review`, with its PR.
2. "Resume here": T-06e2 is merged, and T-09d is next, because T-06e4 waits for ids.
3. The note "For T-06e3, and T-06e4 for the Insignias…" becomes one for T-06e4: the Insignias go in with the rule of this spec, one entry for each faction, with the set that isn't confirmed in `leftOut`. Benediction and Anathema wait for a player (issue #35).
4. "For T-13a: the icons to export…": "T-06e3 and T-06e4" becomes "and T-06e4".
5. The note from T-16 on `ci.yml` names line 35. The comment is on line 33.
6. New notes, from T-06e2's reviews and test:
   - For T-13a: the Mage's 27 scrolls share 5 icons, and items lose their short text there. So Imbue Lesser Flame, Greater Flame and Spark would look the same on keys.
   - On keys of 40 px, four wide letters (WDMM, BDMM) are cut off at the right edge. Not compared with the page before T-06e2.
   - `docs/brief.md:43` doesn't mention the Mounts group. Add it with the next change to the brief.

## 9. What only a person can check

One `manual-test` issue. It doesn't hold up the merge.

**Title:** Manual test: Atiesh, the Talismans and the Faction Banner have ids that players have (T-06e3)

**Expected:** each of the four is one row in the menu, and the page knows every id that players have for it. The game's tables show the ids, but not which of them players can get.

**Steps**

1. Get the item, or find a player who has it.
2. Read its id with an addon that shows ids. Or type `/dump GetItemInfoInstant("NAME")` with the item in your bags: the first value is the id. The command hasn't been tried in Forever yet.
3. Compare it with the checklist, and write down any other id.
4. For the last line, open https://www.bindon.click/ once the PR is merged.

**Checklist**

- [ ] Atiesh, with the class of its owner: 22589, 22630, 22631 or 22632
- [ ] Talisman of Arathor, with its level: 20071 (58), 21117 (48), 21118 (38) or 21119 (28)
- [ ] Defiler's Talisman, with its level: 20072 (58), 21115 (48), 21116 (38) or 21120 (28)
- [ ] Faction Banner: 279972 for the Horde, 279973 for the Alliance
- [ ] An Insignia of the Alliance or of the Horde, with your class. It isn't in the menu yet, and one id shows which of two sets is right (also in #35)
- [ ] In the page: the Faction Banner is easy to find under Craftables/Utility, Camp Features, and the others under Gear

**Left out on purpose, named in the issue:** Atiesh 22737, the step of the quest.

**Older issues.** The orchestrator adds one comment to each, with a link to the new issue. They name these items as left out, and now they are in:

| Issue | Items |
|---|---|
| #35 | Atiesh and both Talismans |
| #39 | the Faction Banner |
| #81 | all four |

## 10. Unconfirmed

- **Which of these ids players can get in Forever.** The issue asks. If one can't be had, it does no harm in `alsoIds`.
- **Which class has which Atiesh.** The rule doesn't need it, so no comment in the code should claim it.
- **The browser tests in WebKit.** They weren't run on this Mac. CI settles it.
