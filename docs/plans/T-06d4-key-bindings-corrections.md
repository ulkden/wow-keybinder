# T-06d4: what the game's Key Bindings window really shows

## 1. Goal and tier

The owner compared the menu with the game ([issue #37](https://github.com/ulkden/wow-keybinder/issues/37)). Two things change:

- The six bindings of the Ping System come in, as 267 to 272.
- "Raid Markers" becomes "Target Markers", in the window's order.

**Tier A:** it adds numbers that links hold (N1).

**One PR, before [#84](https://github.com/ulkden/wow-keybinder/pull/84)**, which makes the numbers final. About 130 changed lines without generated data. No ADR.

**Sources:** the names are in `GlobalStrings`, our export of 1.60.1.71619. The commands and their order are in the public mirror (commit in section 2 of [the T-06d spec](T-06d-craftables-functions.md)): `Blizzard_PingUI/Bindings.xml` for the pings, `Bindings_Camelot.xml` for the markers. Both agree with what the owner sees.

## 2. Changes

### `tools/curation/functions.ts`

New group after `camera`, where the game's window has it too: id `ping-system`, name "Ping System", icon 133706, commented as Shay's Bell. It is an item's icon (`inv_misc_bell_01`), not UI art (N7), and no other entry has it.

| Number | Command | Name | `short` |
|---|---|---|---|
| 267 | `TOGGLEPINGLISTENER` | Ping | |
| 268 | `PINGATTACK` | Ping: Attack | PAt |
| 269 | `PINGWARNING` | Ping: Warning | |
| 270 | `PINGONMYWAY` | Ping: On My Way | OMW |
| 271 | `PINGASSIST` | Ping: Assist | PAs |
| 272 | `TOGGLEPINGTARGET` | Toggle Ping Target | |

The game calls 268 to 271 "Attack", "Warning", "On My Way" and "Assist". On a key or in the search those say too little, and "Attack" is a spell in the same section. A comment says so.

The comment "in its order" above `GROUPS` is wrong: the groups follow the client's binding files, not the window. Correct the comment, not the order.

### `short`, a curated text for the key

A key shows the first letters of a function's name. "Ping: Attack" and "Ping: Assist" would both be "PA", as Pet Attack already is. A test allows 30 functions to share their text with another, and there are exactly 30 today; with the pings it would be 33. Raising the limit would loosen a test, which only the owner may do. With `short` it stays at 30. "Ping: On My Way" would be "POMW", which is too wide for a key and gets cut off, so it has one too.

- `CuratedEntry` (`tools/catalog.ts`) and `Entry` (`src/core/catalog.ts`) get an optional `short`. The script reports one that isn't 1 to 4 characters without spaces, and writes it to `src/data/`.
- `Names` and `namesOf` (`src/core/describe.ts`) carry it, and `describe` prefers it to `shortText(name)` when the entry has no rank.
- `Binding` gets it as an optional fourth value. Only the three above use it.

### `tools/curation/markers.ts`

- Section and group are named "Target Markers". Both ids stay `markers`.
- Order: 8, 7, 6, 5, 4, 3, 2, 1, 0. Numbers, names and icons don't change. The names stay short ("Skull"), not the game's "Assign Skull to Target".
- Each of the nine gets the tag `raid`. Without it, "raid marker" finds nothing any more.

### Other files

- `src/core/fixtures/function-numbers.json`, typed by hand: the six rows at the end. `note` also says that 268 to 271 have "Ping: " before the client's name.
- `docs/link-format.md`:
  - A last row in the table, `| 267 | TOGGLEPINGLISTENER, … |`, with all six. "From 267 on" becomes "from 273 on".
  - "Raid marker" becomes "target marker" at lines 11 and 115. The sentence on markers says "are 1 to 8 as the game numbers them (Star, …, Skull)", because the window has another order. It keeps the form that the test reads.
  - #84 changes the end of the line "0 is never used…", so leave that end alone. When #84 is updated, its line keeps both: "from 273 on", and "The numbers are final, because links hold them."
- `docs/data-sources.md`:
  - "Target markers" where the present is meant. The trial's table stays.
  - `Blizzard_PingUI/Bindings.xml` is a third binding file.
  - A function's name can differ from the client's on purpose, as those of the four pings do.
  - The window lists Action Bars 2 to 8 only while they are switched on under Options > Action Bars, so a bar missing there proves nothing.
  - Two corrections from the ledger's nits: comparing names needs `GlobalStrings` too, and the script does reject duplicates and impossible marker ids.
- `docs/brief.md`: the row "Target Markers", with the shapes in the new order. Under "Later", "Choosing an icon for a macro" becomes "Mod Bind, a short name for a mod's binding, and choosing an icon for it or for a macro".
- `tools/catalog.ts:52`: "target markers" in the comment.
- `src/data/`: only through `npm run data -- tools/raw/client/1.60.1.71619`.
- `docs/plans/README.md`: the implementer sets this task's status and PR, and removes the two nits from T-06d1 that this settles (`GlobalStrings`, "too wide"). The planner has done the rest.

**Interface:** no component changes. The new entries are ordinary rows of the menu, with the same keyboard path, and screen readers get the names above. No new tokens.

## 3. Acceptance criteria

1. Game Functions has "Ping System" right after the camera's group, with the six names of section 2 in that order. Its other groups are as on `main`.
2. The section after Game Functions is "Target Markers": Skull, Cross, Square, Moon, Triangle, Diamond, Circle, Star, Clear Target Marker Icon.
3. No existing row in the fixture or in the table of `docs/link-format.md` is changed or removed (`git diff` against `main`).
4. Each of these makes `npm test` fail, and is undone after: a ping with the number 122; 272 missing from the table in `docs/link-format.md`; "Ping: Warning" renamed in the code only.
5. On a key, Ping: Attack shows "PAt", Ping: On My Way "OMW" and Ping: Assist "PAs". At most 30 functions share their short text, and that limit is unchanged in the test.
6. The script refuses a `short` of five characters, by name.
7. For the Mage, "ping" finds the six pings, and "raid marker" the nine markers.
8. Running the script again changes nothing. In `src/data/`, only `functions.json`, `markers.json` and `menu.json` differ from `main`.
9. No file under `src/ui/` changes, and `./scripts/gate.sh` passes.

## 4. Tests

**Unit**

- `tools/curation/functions.test.ts`: compares number, command and name, without `short`. The rest stays, and reads the new rows.
- `src/core/describe.test.ts`: the names test expects `short` too. The test for shared short texts counts what `describe` returns, not `shortText(name)`; 266 becomes 272, the 30 stays. One case each for "PAt", "OMW" and "PAs".
- `tools/catalog.test.ts`: a `short` of five characters is reported, and a valid one is written.
- `src/core/search.test.ts`: criterion 7, on the real data.

**Property:** none new. The round trips already cover any function number.

**Browser:** in `e2e/menu.spec.ts`, 'Raid Markers' becomes 'Target Markers'. Nothing new: rows, search and keys work as before, and unit tests cover the data. On the Mac run Chromium and Firefox only; WebKit runs in CI. In Firefox on a busy Mac, the three "with everything open" tests in `menu.spec.ts` can run over their limit of 30 s, on `main` too. Run them with `--workers=1`, and don't raise the limit.

## 5. Out of scope

- Mod Bind (T-11e) and choosing an icon (T-13c), both after the first release.
- What to do with a function that the game drops (a nit in the ledger).
- Putting the other groups in the window's order (another one).
- Changing `shortText`, or giving other functions a `short`.
- The ledger's notes on system shortcuts in `docs/data-sources.md` ("To correct soon…"): another topic.
- Older specs and `SEED.md`, which stay as history.

## 6. What only a person can check

One `manual-test` issue, "The pings and Target Markers in the menu":

- [ ] The longer names of the four pings are clear.
- [ ] "PAt", "OMW" and "PAs" on a key are understandable.
- [ ] Someone who looks for the raid markers finds them under "Target Markers".
