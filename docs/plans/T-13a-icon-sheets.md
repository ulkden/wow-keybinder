# T-13a: Icon sheets

## 1. Goal, tier and split

The class page, the menu and the keys show the game's icons. The icons ship as a few sheets, and only the sheets that are needed load.

**Tier B:** UI, and a local script that writes pictures. The link format, `src/data/` and its script don't change. No ADR: ADR 0003 already decides to use the icons, and a revert takes them off the page. It doesn't take them out of git's history, so the owner is asked first (section 5).

Only the owner can export the icons. So the task is split, and **one PR of four can go ahead without the export**:

| PR | What | Waits for the owner | Lines, about |
|---|---|---|---|
| **T-13a1** | `npm run icons`: says which icons to export, and makes the sheets from them | no | 290 |
| **T-13a2** | The sheets themselves, and the icons on the class page | the export, and the yes of section 5 | 230 |
| **T-13a3** | Icons in the menu and in search results | T-13a2 | 130 |
| **T-13a4** | Icons on the keys | T-13a3 | 280 |

Each leaves the live page whole: first all nine classes have an icon, then every row, then every key. T-13a1 changes nothing on the page.

**Why T-13a2 to a4 don't start early.** They could be written against made-up pictures, but would be merged as code that does nothing, and their criteria are about how real icons look. Ten trial icons aren't enough for that. After T-13a1 the next task that can go on is T-14a.

**T-13b stays after T-13a4**, as the owner's order says. Until then N7 holds in a simpler way: without the folder `src/icons/` the page builds and looks as it does today (criterion 15). If the export has to wait for long, T-13b could go before T-13a2, with sheets of our own drawing. That changes the order and puts another look on the live page, so it is the owner's choice. Not recommended: the export is one list and one button.

## 2. What was found

- **857 icons** are in `src/data/` at b6a4531: 849 in `interface/icons/` and the eight markers in `interface/targetingframe/`. 136235, "no icon", isn't among them.
- **The names aren't needed.** wow.export lists a texture as `interface/icons/<name>.blp [<id>]`, and with **Name Exported Files** off it writes `interface/icons/<id>.png`. Its file list on this Mac has a name for all 857, so no id is wrong. That the client holds every one of them is unconfirmed; the app shows how many it finds.
- **A list can be given to it as a filter.** With **Regular Expression Filtering** on, the filter `\[(132089|132090|…)\]$` finds exactly the wanted ones. For today's data it is about 6,100 characters. Tried in Node on the app's file list, not in the app.
- **A failed texture stops the export** in 0.2.21 (`exportFiles` uses an undefined name in its `catch`). Read in the source, not seen. `npm run icons` then asks for what is missing.
- **Size:** a trial sheet made by Playwright's Chromium took 2.2 KB for each icon as WebP at quality 0.9, 1.6 KB at 0.8, and 5.7 KB as PNG. That is about 2 MB for everything, and 165 KB for the Mage. Two runs gave the same bytes. The trial had ten icons, repeated, so the real figures can differ.
- **Shared icons:** 468 icons are in the sections that every class sees, and a class's own section has 43 to 76. In one class's menu, 2 to 15 of its 73 to 93 spells share an icon with another entry, and some 42% of the items do.
- The trial's icons are 64 × 64 px, and have the game's own rim.

## 3. T-13a1: the script

### Design

`npm run icons [-- <folder>]`, by default `tools/raw/icons`, which is gitignored like the rest of `tools/raw/`.

1. It collects the `icon` numbers of each file in `src/data/`, `menu.json` included.
2. It looks for `<id>.png` anywhere in the folder. Other files are ignored.
3. **If any is missing or unusable** it changes nothing in `src/icons/`, writes the filter for only those icons to `tools/raw/icons-filter.txt`, says how many of how many and where the filter is, and exits 1. A missing folder counts as an empty one. Unusable means: not a PNG, not square, or cut off, because an export can stop midway. Read the first two from the file's header, and the last from its end, which must be a complete `IEND` chunk.
4. **Otherwise** it makes all the sheets in memory, then replaces what is in `src/icons/`, and prints each sheet's icons and KB, and the total.

So the same command says what to export at first, after a data task, and after a patch.

**One sheet for each data file:** `mage.webp` holds the icons of `mage.json`, and `menu.webp` the nine class icons. An icon that two files use is in both sheets. That makes 988 cells for 857 icons, and in return a class never needs another section's sheet for its own spells.

**`src/icons/sheets.json`** lists each sheet's icon numbers in the order of its cells, which is ascending: `{"druid":[…],"mage":[…]}`. The page finds an icon by this list and never by the data, so a data change without an export can't show a wrong icon. What isn't in the list has no icon.

**A cell** is 64 × 64 px with 2 px of its own edge repeated around it, so that a neighbour never shines through when the browser scales. At most 16 cells in a row.

**No new dependency.** Chromium from `@playwright/test`, which the repo has, draws the sheets on a canvas and encodes them as WebP. Writing a decoder and encoder with `node:zlib` would only give PNG, at more than twice the size. `sharp` would be a new package for a job that is run a few times a year.

### Files

| File | What |
|---|---|
| `src/core/icon-sheets.ts` (new) | The layout of a sheet, which the script and the page share. `Sheets` is the type of `sheets.json`. `cellOf(icons, icon)` gives the cell's place in px and the sheet's size, or `undefined`. Pure |
| `tools/icons.ts` (new) | `wantedIcons(files)` by data file, `filterFor(ids)`, `isUsable(png)`, and `drawSheet(page, icons)`, which takes a Playwright page and the PNGs |
| `tools/build-icons.ts` (new) | The command: reads, reports, starts Chromium and closes it in a `finally`, writes |
| `src/core/icon-sheets.test.ts`, `tools/icons.test.ts` (new) | Unit tests |
| `e2e/icon-sheets.spec.ts` (new) | `drawSheet` in a real browser |
| `package.json` | The script `icons`. `package-lock.json` doesn't change |
| `.prettierignore` | `src/icons/` |
| `docs/data-sources.md` | A section "The icons": the command, what to export in wow.export (section 5), the two settings that matter, and when to do it again. Step 5 of "Steps" points to it. "To add an entry" and "After a patch" each get a sentence |

`src/icons/` itself isn't in this PR.

**How it is tested in CI:** CI has no exported icons and never runs the command. The unit tests use made-up data and bytes. The browser test makes its PNGs on the page's own canvas, calls `drawSheet`, and reads the pixels of the result. It runs in the `browser` job for Chromium only, because only Chromium is ever used for this; it says so where it skips. That Chromium on Linux encodes WebP as on the Mac is unconfirmed until that job has run.

### Criteria

1. `npm run icons` without exported icons exits 1, says "857 of 857" (or what the data then holds), and writes a filter. `src/icons/` doesn't exist afterwards, and `git status` is clean. *By hand*
2. The filter matches `interface/icons/a.blp [<id>]` for each wanted id, and not for an id that only begins or ends the same. *Unit, and a property over random sets of ids*
3. If some icons are there, the filter has only the others. An icon that is not a PNG or not square counts as missing. *Unit*
4. Every `icon` number in the committed `src/data/` is in the sheet of its file, once, in ascending order. *Unit, on the real data*
5. No two cells of a sheet overlap, and all lie inside it, for 1 to 400 icons. An unknown icon gives `undefined`. *Property*
6. Each icon's pixels are in the cell that `cellOf` gives, and the 2 px around it repeat its edge. Three plain colours, 17 icons, so two rows. A picture of 128 px is scaled to the cell. *Browser, Chromium*
7. With a complete folder the command writes one sheet for each data file and `sheets.json`, and a second run changes no byte. *By hand, with a folder of made-up PNGs outside the repo; delete the resulting `src/icons/` afterwards*
8. An error while drawing leaves `src/icons/` as it was and no Chromium running. *By hand*
9. The built page is byte for byte the same as on `main`. *By hand: compare `dist/`*

## 4. T-13a2 to a4: the page

These are complete enough to start from. Whoever starts T-13a2 checks sections 4 and 5 against the real icons first.

### The shared part, in T-13a2

**Loading,** in `src/ui/icons.svelte.ts` (new):

- The addresses of the sheets and `sheets.json` come from `import.meta.glob`, so that an empty or missing folder is no error. `sheets.json` loads on its own, not in the first script. The sheets use `?url&no-inline`, which the installed Vite 8.4.6 has: a small sheet would otherwise be text inside the script.
- `pictureOf(sheet, icon)` gives what CSS needs, or `undefined` as long as that sheet isn't there. The first call for a sheet starts loading it with `new Image()` and `decode()`. The result goes into a `SvelteMap`, so everything that asked is drawn again. In the installed Svelte 5.63.1, `get` of an absent key is tracked. Starting the load from a `$derived` must not write state at once; if Svelte complains, start it in an `$effect`.
- **If a sheet or the list doesn't load,** the page stays as it is without icons: names in the menu, short texts on the keys. No message, no broken picture. The next page load tries again.

**Drawing:** CSS backgrounds, not `<img>`. One sheet serves all its icons at any size, the browser can't start dragging a background, and nothing needs an empty alternative text. In `components.css`:

- `.row.pictured::before` is a square of `--size-icon` with `flex: none`. It adds no element, which matters with 1,000 rows open.
- `.slot > .picture` is for the keys (T-13a4).
- Both use `--picture`, `--picture-at` and `--picture-size`, declared there with harmless values, and set on the element with Svelte's `style:` directives. The content security policy allows those. `background-size` and `background-position` are percentages from `cellOf`, so they hold at every size.
- The rules `.row > img` and `.slot > img` go, and `e2e/components.spec.ts` uses the new ones with the same checks.

An icon says nothing to a screen reader: the names stay as they are. No new token, and nothing new in the keyboard path.

### T-13a2: sheets and class page

- The sheets that `npm run icons` makes from the owner's export, as they are.
- `classesOf` in `src/core/catalog.ts` also returns `icon`. Each row on the class page has its icon on the left, before the name in its class colour. The room is there from the start, so nothing moves when the sheet arrives.
- `tools/icons.test.ts` also checks the committed folder: `sheets.json` and the sheets belong together, and each sheet has the size that its list asks for (from the WebP header). It doesn't fail when the data has an icon that the sheets lack. Otherwise T-06b7b, T-06d3b, T-06e4b and T-06e4c couldn't be merged without another export.

| | Criterion | Test |
|---|---|---|
| 10 | Each class has its icon on the left, at 1280 and 320 px. The accessible names are the nine class names, as before | Browser |
| 11 | The icon is the right one and has no stripe of a neighbour, at a pixel ratio of 1 and 2 | Browser: the sheet's request is answered with a sheet of nine plain colours, and the picture is read back. And the eye, on the real ones |
| 12 | The class page loads `menu` and no other sheet, and nothing from another site (N4) | Browser |
| 13 | If the sheet or `sheets.json` fails, the page works, and no row moves | Browser, with blocked requests |
| 14 | The initial JavaScript stays under 60 KB (35.3 KB now), and `sheets.json` isn't in it | Gate, and by hand |
| 15 | Without `src/icons/`, the build works and the page is as before this PR (N7) | By hand, with the folder moved away for the check |
| 16 | `npm run icons` on the owner's export reports nothing missing, and afterwards `git status` is clean | By hand, on the owner's Mac |
| 17 | The notice about Blizzard is still on the class page and in the editor (N7) | Existing test |

### T-13a3: the menu

- Every entry and every search result has its icon on the left. Sections and groups keep only their arrow.
- The names in `describe.ts` also say which data file an entry is from. `loadData` already knows it. `Bindables.svelte` gets the names and finds each row's sheet and icon there, so that a search result needs no section of its own.
- The sheet of the chosen class loads when the editor opens. Any other loads with the first of its rows or keys that shows.

| | Criterion | Test |
|---|---|---|
| 18 | Each row that assigns something shows its icon: in a class's groups, in every other section, for lower ranks, and in results from several sections | Browser, on the background's sheet and place |
| 19 | The editor of an empty Mage layout has loaded the sheets `menu` and `mage`. Opening a group of Consumables adds `consumables` and no other | Browser |
| 20 | In a row whose name wraps, the icon is 24 × 24 px, before its sheet has loaded too | Browser, with the sheet held back |
| 21 | A drag that begins on the icon assigns like one that begins on the name | Browser |
| 22 | A search stays within 50 ms on the full data (N8), and rows have no more elements than before | Existing test, browser |
| 23 | The three "with everything open" tests pass within their limit of 30 s in all three browsers. They took up to 27.2 s before. If they don't, make the page or the test faster; raising the limit is the owner's | CI |

### T-13a4: the keys

- **The icon** is a square as high as the key's inside, at the left, under the key's label. On a wide key the rest stays dark. So it is never stretched, and a label always begins on the icon.
- **The label** is black with a white outline (`--color-key-letter`, `--color-key-outline`, whose contrast is tested), as the brief says. The outline is a `text-shadow` in eight directions, which all three browsers draw alike. Only on keys that show an icon. In forced colours shadows go, so the label gets a ground of `ButtonFace` there.
- **The rank** stays at the bottom right, on a ground of `--color-well`.
- **The short text goes where the icon says enough, and stays where it doesn't:** for functions and macros always, and for a spell, item or marker if another entry with another name in this class's menu has the same icon. So Imbue Lesser Flame, Greater Flame and Spark stay apart. It stands at the bottom left, on `--color-well`. A function in `src/core/` works this out once for each class, not for each key.
- `data-short` stays on the element, and CSS decides whether it is drawn. So the tests that read it stay as they are.
- **While the sheet loads, or if it doesn't,** the key looks as it does today. So does an unknown assignment, with "?".
- **A macro** has the question mark. One that is called exactly "Food" or "Water" has that entry's icon, because a link holds only the name.
- **Faded keys:** the icon is grey and paler (`filter: grayscale(1) opacity(0.6)`, on the icon alone). The dotted border, the muted colour of the text and the spoken name stay, so it isn't colour alone (N5).
- **The "!" and the tick** stay where they are, above the icon, each on its own ground.
- `Key` gets only its own picture, so an edit still redraws only the keys that it changes.

| | Criterion | Test |
|---|---|---|
| 24 | An assigned key shows the icon and its own character. The icon is square on Q, Tab, the space bar, Num Pad Enter and M3 | Browser, pictures |
| 25 | Fireball has no short text, and its rank. Action Button 1, a macro and the three scrolls keep theirs. A spell that shares its icon only with another class's spell has none | Unit, browser |
| 26 | The macros "Food" and "Water" have those icons, and "food" and "Burst" the question mark | Unit |
| 27 | A faded key differs by its border and its icon. Its text keeps 4.5:1 and its name is as before | Browser |
| 28 | An unknown assignment shows "?" and no icon. With the sheet blocked, every key looks as it did before this PR | Browser |
| 29 | Label, rank, "!" and tick are readable on the lightest, the darkest and the busiest icon, at 1280 and 320 px, and in forced colours (ADR 0005) | Pictures for the tester and the reviewer, and the eye |
| 30 | A drag that begins on a key's icon swaps, and redraws only the keys involved (N8) | Browser |
| 31 | The names of all keys, the keyboard path and axe's result are as before | Existing tests |

The implementer finds the lightest and darkest icon by average brightness, and names them in the PR.

## 5. What the owner is asked

One issue, made after T-13a1 is merged, because `npm run icons` writes the filter. It has the filter in a code block to copy, and these two points.

**1. The export.** In wow.export's **Textures** tab:

- **What:** the 857 textures that this filter finds. It is a list of their numbers: eight are the target markers, and the rest are icons.
- **How they must come out:** as PNG, named by number. So **Regular Expression Filtering** is on, and **Name Exported Files** is off.
- Paste the filter, check that the list says "857 textures found", click the first, go to the end and click the last with Shift held. It then says "(857 selected)". **Export as PNG.**
- **If it finds fewer, or stops in between,** export what there is and say so. The script lists what is missing, and the next session gives you a new filter.
- **If it stopped at a texture that fails,** that one is now the first in the new list, because the app exports in the list's order. Select from the second on, or it stops there again. Read in the app's source, not seen.
- **If an icon can't be exported at all,** tell Claude. The script needs every icon, so Claude then decides between another `icon` in the curation and asking you.
- Leave the files in `wow.export/interface/`. The next session copies them into `tools/raw/icons/` and runs the script.

The number is today's. The issue takes it from the command's output.

**2. The yes.** "The finished sheets, 857 of Blizzard's icons, go into the public repo, as the page is built from it. They can be taken off the page at any time, but they stay in git's history. Is that all right?" ADR 0003 decides to use the icons, and doesn't mention this. Recommended: yes. The page can't be built with icons otherwise, short of a second place to keep them, and anyone can already save the icons from the live page.

**Again after a data change:** run `npm run icons`. If the new entries have icons of their own, it writes a filter for only those, and the owner exports them the same way. Until then those entries show as they do today.

## 6. The ledger's notes for T-13a

| Note | Where it is settled |
|---|---|
| The icons to export are the `icon` numbers; 136235; later data tasks | T-13a1. Those tasks can land before or after, and show text until their icons are exported |
| The markers are in `interface/targetingframe/` | T-13a1: the filter goes by number, so the folder doesn't matter |
| Name files by id (`docs/data-sources.md`, step 5) | T-13a1, section 5 |
| The single marker files weren't checked (`docs/data-sources.md`, "Trial") | T-13a2: the export shows them, and the manual test compares them |
| The class page needs each class's icon; `classesOf` doesn't return it | T-13a2 |
| `.slot > img` distorts an icon on a wide key | T-13a2 removes the rule, T-13a4 (24) |
| The icon is 20 px wide in a row that wraps | T-13a2 (`flex: none`), T-13a3 (20) |
| `draggable="false"`, and a drag that starts on the icon | No `<img>`, so nothing to drag. T-13a3 (21), T-13a4 (30) |
| Functions and macros keep their short text; the rank stays | T-13a4 (25) |
| The Mage's 27 scrolls share 5 icons | T-13a4 (25) |
| The icon of a faded key | T-13a4 (27) |
| The "!" on the lightest icon | T-13a4 (29) |
| "Food" and "Water" from a link | T-13a4 (26) |
| A disabled slot with an icon looks like a default one (T-14a's note) | Stays with T-14a |

Each PR removes the notes that it settles.

**T-13a1 also updates the ledger:** the row of T-08b to `merged` (PR #105 does that for T-09d3), its own row with its PR, and "Resume here": T-13a2 to a4 and T-13b wait for the owner, and T-14a is next. A new note for the next change to `CLAUDE.md`: `src/icons/` belongs in "Layout", and `npm run icons` in "Commands".

## 7. Out of scope

- The neutral set and its switch (T-13b). It can be a second folder of the same form, chosen in `src/ui/icons.svelte.ts`.
- Choosing an icon for a macro (T-13c), and the phone view (T-14a).
- Icons in the label that follows a drag, in the line below the keyboard and in messages: they name the entry already.
- Tests that compare a committed icon with the game's. Only a person can.

## 8. What only a person can check

One `manual-test` issue, after T-13a4 is live:

- Are the icons the game's: the nine classes, the eight markers, and five entries from each section?
- Can every key's character, rank and "!" be read at a glance, also on bright icons?
- Can faded keys be told from assigned ones?
- Is the short text beside an icon useful where it stays, or too much?

## 9. Choices made while the owner was away

| Question | Options | Choice and reason | To undo |
|---|---|---|---|
| What goes ahead without the export? | nothing; the script; the page too, with made-up pictures | The script. The page's code would do nothing until the export, and couldn't be judged | – |
| Sheets or single files? | sheets; one file for each icon | Sheets, as the task says. One request for a section instead of up to 177 | Another output of the script, and one file of the page |
| How to cut the sheets? | one for each data file; shared icons apart | One for each data file, for 988 cells instead of 857. A class's own icons are then one file | Run the script again |
| What makes them? | Playwright's Chromium; `sharp`; own PNG code | Chromium: nothing new to install, and WebP | The script |
| Format and quality | WebP 0.9; WebP 0.8; PNG | WebP 0.9, about 2 MB in all | Run the script again |
| Does CI fail when an entry has no icon? | yes; no | No: data tasks would wait for an export. The entry shows its text | One test |
| Which keys keep the short text? | functions and macros only; also where icons are shared | Also where they are shared, or some keys look the same | One function |
| Where is the icon on a wide key? | left; middle; stretched | Left, under the label, which always begins there | One CSS rule |
| How do icons fade? | paler; grey; both | Both, and the dotted border stays | One CSS rule |
