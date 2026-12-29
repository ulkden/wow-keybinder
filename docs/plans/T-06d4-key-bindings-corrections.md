# T-06d4: what the game's Key Bindings window really shows

## 1. Goal and tier

The owner compared the menu with the game ([issue #37](https://github.com/ulkden/wow-keybinder/issues/37)). Three things change:

- Action Bars 6 to 8 leave the menu. Their numbers stay taken.
- The six bindings of the Ping System come in, as 267 to 272.
- "Raid Markers" becomes "Target Markers", in the window's order.

**Tier A:** it adds numbers that links hold, and records dropped ones for the first time (N1).

**One PR, before [#84](https://github.com/ulkden/wow-keybinder/pull/84)**, which makes the numbers final. About 180 changed lines without generated data, so no split. No ADR: ADR 0004 already says that numbers are never used again.

## 2. What the sources say

| Point | Source | Result |
|---|---|---|
| Ping commands and their order | `Blizzard_PingUI/Bindings.xml` in the public mirror (commit in section 2 of [the T-06d spec](T-06d-craftables-functions.md)) | the six in section 3, in the owner's order |
| Names | `GlobalStrings`, our export of 1.60.1.71619 | "Ping System", "Target Markers", and "Clear Target Marker Icon" without an "s" |
| Order of the markers | `Bindings_Camelot.xml` | Skull down to Star, then clear: the owner's order |
| Place of the Ping System | `KeybindingsOverrides.lua` of the settings | after the camera's section |
| Action Bars 6 to 8 | the same file, `Keybindings.lua` and `ActionBars.lua` | **the window lists a bar only while it is switched on** under Options > Action Bars |

**The last row speaks against the reason for dropping the bars:** the owner may not see them only because they are off. Nobody has checked that in the game. This spec drops them all the same, because that can be undone and the opposite can't: a dropped bar comes back under its old numbers without harm to any link, while a bar that is dropped after #84 turns real assignments into "unknown assignment". So **the bars are a commit of their own, the last one with code**, which can be reverted before the merge if the owner finds them. It holds everything about `DROPPED`, `dropped` and the paragraph in `docs/link-format.md`.

## 3. Changes

### `tools/curation/functions.ts`

- `actionBar(6, 122)`, `actionBar(7, 134)` and `actionBar(8, 146)` move from `GROUPS` to a new export, `DROPPED: readonly Binding[]`, the bindings of the three. Its comment: links can hold these numbers, so they stay taken, and a binding can only come back under its own.
- New group after `camera`: id `ping-system`, name "Ping System", icon 133706, commented as Shay's Bell. It is an item's icon (`inv_misc_bell_01`), not UI art (N7), and no other entry has it.

| Number | Command | Name | `short` |
|---|---|---|---|
| 267 | `TOGGLEPINGLISTENER` | Ping | |
| 268 | `PINGATTACK` | Ping: Attack | PAt |
| 269 | `PINGWARNING` | Ping: Warning | |
| 270 | `PINGONMYWAY` | Ping: On My Way | |
| 271 | `PINGASSIST` | Ping: Assist | PAs |
| 272 | `TOGGLEPINGTARGET` | Toggle Ping Target | |

The game calls 268 to 271 "Attack", "Warning", "On My Way" and "Assist". On a key or in the search those say too little, and "Attack" is a spell in the same section. A comment says so.

- The comment "in its order" is wrong: the groups follow the client's binding files, not the window. Correct the comment, not the order.

### `short`, a curated text for the key

A key shows the first letters of a function's name. "Ping: Attack" and "Ping: Assist" would both be "PA", as Pet Attack already is. A test allows 30 functions to share their text with another; without `short` it would be 33. Raising the 30 would loosen a test, which only the owner may do.

- `CuratedEntry` (`tools/catalog.ts`) and `Entry` (`src/core/catalog.ts`) get an optional `short`. The script reports one that isn't 1 to 4 characters without spaces, and writes it to `src/data/`.
- `Names` and `namesOf` (`src/core/describe.ts`) carry it, and `describe` prefers it to `shortText(name)` when the entry has no rank.
- `Binding` gets it as an optional fourth value. Only the two above use it.

### `tools/curation/markers.ts`

- Section and group are named "Target Markers". Both ids stay `markers`.
- Order: 8, 7, 6, 5, 4, 3, 2, 1, 0. Numbers, names and icons don't change. The names stay short ("Skull"), not the game's "Assign Skull to Target".
- Each of the nine gets the tag `raid`. Without it, "raid marker" finds nothing any more.

### `src/core/fixtures/function-numbers.json`

Typed by hand, never generated:

- `functions` keeps every number ever given: the 266 rows, and the six new ones at the end.
- A new list `dropped` holds 122 to 157, each written out.
- `note` also says: what `dropped` is, that a dropped row is never removed or changed, and that 268 to 271 have "Ping: " before the client's name.

### `docs/link-format.md`

- The last row of the table: `| 267 | TOGGLEPINGLISTENER, … |`, all six. The rows for 122, 134 and 146 stay. "From 267 on" becomes "from 273 on".
- A paragraph of its own after "0 is never used…": "**Dropped:** 122 to 157, the buttons of Action Bars 6 to 8. The page doesn't offer them, and these numbers are never used for anything else." The test reads the two numbers.
- "Raid marker" becomes "target marker" at lines 11 and 115. The sentence on markers says "are 1 to 8 as the game numbers them (Star, …, Skull)", because the window now has another order. It keeps the form that the test reads.
- #84 changes the end of the line "0 is never used…". Leave that end alone here. When #84 is updated, its line keeps both: "from 273 on", and "The numbers are final, because links hold them."

### Other files

- `docs/data-sources.md`: "target markers" where the present tense is meant (the trial's table stays). A function's names can differ on purpose, with the four pings as the example. `Blizzard_PingUI/Bindings.xml` is a third binding file. The window hides an action bar that is off, so a bar missing there proves nothing alone. **A function that the game drops** moves to `DROPPED`, and its number goes to `dropped` and to the paragraph in `docs/link-format.md`; its rows stay. Two corrections from the ledger's nits: comparing names needs `GlobalStrings` too, and the script does reject duplicates and impossible marker ids.
- `docs/brief.md`: the row "Target Markers", with the shapes in the new order.
- `tools/catalog.ts:52`: "target markers" in the comment.
- `src/data/`: only through `npm run data -- tools/raw/client/1.60.1.71619`.
- `docs/plans/README.md`: the planner has added the rows and "Resume here". The implementer sets this task's status and PR, and removes the four nits from T-06d1 that this settles (`GlobalStrings`, a dropped function, "too wide", "reads only the entries in `functions.ts`").

**Interface:** no component changes. The new entries are ordinary rows of the menu, with the same keyboard path, and screen readers get the names above. No new tokens.

## 4. Acceptance criteria

1. Game Functions has no Action Bar 6, 7 or 8, and has "Ping System" right after the camera's group, with the six names of section 3 in that order.
2. The section after Game Functions is "Target Markers": Skull, Cross, Square, Moon, Triangle, Diamond, Circle, Star, Clear Target Marker Icon.
3. A link with any of the functions 122 to 157 opens, the key says "unknown assignment", and encoding gives the same link.
4. No existing row in the fixture or in the table of `docs/link-format.md` is changed or removed (`git diff` against `main`).
5. Each of these makes `npm test` fail, and is undone after: a ping with the number 122; `actionBar(8, 146)` missing from `DROPPED`; "122 to 156" in `docs/link-format.md`; its row for 146 removed; 121 added to `dropped`.
6. On a key, Ping: Attack shows "PAt" and Ping: Assist "PAs". At most 30 functions share their short text, and that limit is unchanged in the test.
7. The script refuses a `short` of five characters, by name.
8. For the Mage, "ping" finds the six pings, and "raid marker" the nine markers.
9. Running the script again changes nothing. In `src/data/`, only `functions.json`, `markers.json` and `menu.json` differ from `main`.
10. The bars are a commit of their own. Reverting only that commit works without a conflict, and `npm test` passes after it (tried on a throwaway branch).
11. No file under `src/ui/` changes, and `./scripts/gate.sh` passes.

## 5. Tests

**Unit**

- `tools/curation/functions.test.ts`:
  - `BINDINGS` and `DROPPED` together, sorted, are `fixed.functions` (number, command, name).
  - The `function` entries of the whole curation (`CURATION`, not only `functions`) are `fixed.functions` without `fixed.dropped`.
  - The table in `docs/link-format.md` still equals all of `fixed.functions`, and the "Dropped" paragraph gives the first and last of `fixed.dropped`.
- `src/core/describe.test.ts`:
  - `REMOVED` also gets every function in `fixed.dropped`.
  - The names test expects `short` too.
  - The test for shared short texts counts what `describe` returns, not `shortText(name)`. 266 becomes 236; the 30 stays.
  - One case each for "PAt" and "PAs".
- `tools/catalog.test.ts`: a `short` of five characters is reported, and a valid one is written.
- `src/core/search.test.ts`: criterion 8, on the real data.

**Property:** none new. The round trips already cover any function number.

**Browser:** in `e2e/menu.spec.ts`, 'Raid Markers' becomes 'Target Markers'. Nothing new: rows, search and keys work as before, and unit tests cover the data. On the Mac run Chromium and Firefox only; WebKit runs in CI. In Firefox on a busy Mac, the three "with everything open" tests in `menu.spec.ts` can run over their limit of 30 s, on `main` too. Run them with `--workers=1`, and don't raise the limit.

## 6. Out of scope

- **Mod Bind** (T-11e) and choosing an icon (T-13c).
- Putting the other groups in the window's order (a note in the ledger).
- Changing `shortText`, or giving other functions a `short`.
- The ledger's notes on system shortcuts in `docs/data-sources.md` ("To correct soon…"): another topic.
- Older specs and `SEED.md`, which stay as history.

## 7. What only a person can check

One `manual-test` issue, "Action Bars 6 to 8 and pings". **Its first item should be answered before this PR is merged, and must be before #84 is.**

- [ ] Options > Action Bars: is there a checkbox for Action Bar 6, 7 or 8? If so, tick it and look at Key Bindings again. If the bar is listed there now, it goes back into the menu.
- [ ] The Ping System in the menu has the same six bindings as the game's window, and the longer names are clear.
- [ ] "PAt" and "PAs" on a key are understandable.
