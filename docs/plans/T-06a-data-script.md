# T-06a: data script and validation

## 1. Goal and tier

A local script reads the owner's exported game tables, applies a list written by hand (the **curation**), checks it, and writes small JSON files to `src/data/`. T-06b, T-06c and T-06d then only add to the curation.

**Tier A:** links hold the ids that this data offers. A wrong id that a player has put in a link stays there.

It touches no guardrail file and needs no new dependency.

### Split

A draft of the code, run on the real exports, has 360 lines without tests. So this becomes three PRs, all from this spec:

| ID | Task | Tier | Needs | Lines, about |
|---|---|---|---|---|
| T-06a1 | Read the exported tables: name, rank and icon of every spell and item | A | T-03, T-05b | 260 |
| T-06a2 | The curation's format, its validation, and the text of the data files | A | T-06a1 | 380 |
| T-06a3 | The script, the first real entries, and the check in CI | A | T-06a2 | 150 and the generated files |

- Branches: `feat/T-06a1-read-tables`, `feat/T-06a2-catalog`, `feat/T-06a3-data-script`.
- T-06a2 stays over 300 lines, because code and tests stay together.
- T-06b, T-06c and T-06d now need T-06a3.

### Who does what

| | Done by |
|---|---|
| Reading tables, checking, writing files | T-06a. Later tasks don't change it |
| Which ids, in which group, with which search tags | T-06b, T-06c, T-06d, in `tools/curation/` |
| Unclear categories | the owner, before the entry is added |
| Whether an icon id has a picture | T-13a |

### What CI can check

CI doesn't have the exports and never runs the script.

| Check | CI, on committed files | Locally, with the exports |
|---|---|---|
| Duplicate ids, two homes, unknown categories, empty groups, gaps in ranks, missing icon ids | yes | yes |
| `src/data/` is what the curation gives: same entries, order, categories, tags and format, no file too many or missing, one build stamp | yes | yes |
| Names, ranks and icon ids are the game's | **no** | yes: `npm run data` leaves `git status` clean |

So a number changed by hand in `src/data/` can pass CI. The tester and review 1 of every data PR run the script.

## 2. The exports

All examples in this spec come from the owner's own export. **Nothing comes from wago.tools, and nothing may.** `tools/raw/1.60.1.71619` holds older tables from there: don't read it.

The script reads one folder that is named after the build, `tools/raw/client/<build>/`, with these seven files. T-06a3's implementer copies them there from `tools/raw/wow-export-trial/run2` and `run3`. `tools/raw/` is gitignored.

| Table | Columns used |
|---|---|
| `SpellName` | `ID`, `Name_lang` |
| `Spell` | `ID`, `NameSubtext_lang` |
| `SpellMisc` | `SpellID`, `DifficultyID`, `SpellIconFileDataID` |
| `ItemSparse` | `ID`, `Display_lang` |
| `Item` | `ID`, `IconFileDataID` |
| `ItemModifiedAppearance` | `ItemID`, `ItemAppearanceModifierID`, `ItemAppearanceID` |
| `ItemAppearance` | `ID`, `DefaultIconFileDataID` |

Found in the real files:

- UTF-8 without a byte order mark. Lines end in `\n`, but cells in `Spell` and `ItemSparse` hold `\r\n`. A quote inside a quoted cell is doubled.
- **Rows aren't sorted by id.** The order must never reach the output.
- **`SpellMisc` has up to three rows for one spell,** one for each `DifficultyID`. Exactly one has 0, and that is the one to use. Some spells have no row at all.
- **Ranks:** `NameSubtext_lang` is `Rank 4`, or for pets `Gorilla - Rank 3` or `Any Pet - Rank 2`. Other values aren't ranks: `Racial`, `Summon`, `Passive`, `Apprentice`, also `Rank 0` and `Rank 1.5`.
- **Icon 136235 stands for "no icon".** Thousands of spells have it, mostly internal ones such as item bonuses, triggers and recipes, but also Attack (6603) and Smelt Copper (2657).
- Icon 0 in `Item`: the two appearance tables give an icon for all of these items except nine, nearly all of them test and placeholder items.
- `ItemModifiedAppearance` also has items that `Item` lacks, and one appearance that doesn't exist. That is normal and no error.
- A few names and subtexts have a space at the start or end (`Apprentice `).
- **The same name and rank can belong to several spells.** Conjure Food rank 2 is 597, but also 1250, which has no description and is probably not the one players cast (unconfirmed). Many items share a name too: Major Healing Potion is 13446 and 223913.

## 3. T-06a1: files and design

| File | Change |
|---|---|
| `tools/csv.ts`, `tools/csv.test.ts` | New |
| `tools/tables.ts`, `tools/tables.test.ts` | New |
| `docs/data-sources.md` | "For the data script": the findings above that it lacks. "These two haven't been exported or tried" goes |
| `docs/plans/README.md` | See "Ledger" |

```ts
// csv.ts
export function parseCsv(text: string): string[][];

// tables.ts
export interface Row {
  readonly name: string;
  readonly icon: number; // file id, 0 if it has none of its own
  readonly rank?: number;
}
export interface Tables {
  readonly spell: ReadonlyMap<number, Row>;
  readonly item: ReadonlyMap<number, Row>;
}
export function readTables(read: (table: string) => string): Tables;
```

- **Our own parser,** about 40 lines, no dependency. It throws on a quote that is never closed, on text after a closing quote, and on a row with another number of cells than the header.
- **`readTables` takes a function,** so that tests need no files.
- **Fail loudly.** Throw, and name the table, for: a missing column; an id or icon that isn't a whole number; a second row for the same key (after the filter on `DifficultyID` or `ItemAppearanceModifierID` = 0).
- **Tables from different builds:** they are exported one by one, so they can be mixed up. Throw if `SpellName` and `Spell` don't hold the same ids, or if `ItemSparse` has an item that `Item` lacks.
- **Rank:** `/\bRank ([1-9]\d*)$/` on the trimmed subtext.
- **Names are trimmed.** Items without a row in `ItemSparse` have no name and are left out.
- **Icon:** a spell without a `SpellMisc` row, or with 136235, gets 0. An item with 0 in `Item` gets the icon of its appearance, or 0.

### Ledger

- T-05c `merged`. The three rows from section 1 replace T-06a; T-06a1 `in review` with its PR; "Resume here" names T-06a2. T-06b, T-06c and T-06d need T-06a3.
- "Done when", instead of the line for T-06a–d:
  - "**T-06a1:** every spell and item in the exports has its name, rank and icon, or a clear 'none'."
  - "**T-06a2:** validation catches duplicate ids, missing icons, unknown categories and items with two homes."
  - "**T-06a3:** the script gives the same output for the same input, and CI fails when `src/data/` isn't what the curation gives."
  - "**T-06b–d:** the script runs without a problem, and running it again changes nothing. Unclear categories have the owner's answer first. After T-06d the menu has every section and group of the brief."

## 4. T-06a2: files and design

| File | Change |
|---|---|
| `src/core/catalog.ts` | New: the types of the data files, for the page too. No code |
| `tools/catalog.ts`, `tools/catalog.test.ts` | New |
| `docs/plans/README.md` | T-06a1 merged; T-06a2 in review; "Resume here" names T-06a3 |

### The data files

`src/data/menu.json` is the list of sections, small enough to load at the start. Each section has a file of its own, `src/data/<section id>.json`, so the page can load only the chosen class. **Each class is a section,** and so are Racials, Consumables and the rest.

```ts
export interface Stamp {
  readonly game: number; // FOREVER
  readonly build: string;
}
export interface Menu extends Stamp {
  readonly sections: readonly Section[];
}
export interface Section {
  readonly id: string; // also the file name
  readonly name: string;
  readonly class?: number; // set: shown for this class only
  readonly icon?: number; // file id, for the class page
}
export interface SectionData extends Stamp {
  readonly groups: readonly Group[];
}
export interface Group {
  readonly id: string;
  readonly name: string;
  readonly entries: readonly Entry[];
}
export interface Entry { // one row of the menu
  readonly kind: 'spell' | 'item' | 'function' | 'marker';
  readonly name: string;
  readonly tags?: readonly string[];
  readonly ids: readonly EntryId[]; // one, or each rank from 1 up
}
export interface EntryId {
  readonly id: number;
  readonly icon: number; // file id
  readonly rank?: number;
}
```

The text is JSON with one line for each section, group and entry, so a diff after a patch shows what changed. `JSON.stringify` with an indent gives a line for each number instead. Example:

```text
{"game":1,"build":"1.60.1.71619","groups":[
{"id":"world","name":"World","entries":[
{"kind":"item","name":"Dark Rune","tags":["mana"],"ids":[{"id":20520,"icon":136192}]}
]}
]}
```

### The curation

It is TypeScript, not JSON: comments can say why an id was chosen, and a misspelt field is a type error.

```ts
export interface Curation {
  readonly menu: readonly MenuSection[]; // Section, plus groups: { id, name }[]
  readonly blocks: readonly Block[];
}
export interface Block {
  readonly group: string; // '<section id>/<group id>'
  readonly entries: readonly CuratedEntry[];
}
export interface CuratedEntry {
  readonly kind: Entry['kind'];
  readonly name: string;
  readonly ids: readonly number[];
  readonly countRanks?: boolean;
  readonly icon?: number;
  readonly tags?: readonly string[];
}

export function buildCatalog(
  curation: Curation,
  tables: Tables,
  build: string,
): { files: ReadonlyMap<string, string>; problems: readonly string[] };
export function tablesOf(sections: readonly SectionData[]): Tables;
```

- **Every id is listed by hand.** The tables are full of test spells, copies and leftovers, so nothing gets into the menu by a rule.
- **The name is written next to the ids and must be the game's name for each.** That catches a mistyped id, and a patch that gives an id to something else.
- **`countRanks`** gives the ranks 1, 2, 3 by place where the game doesn't number them all: Cooking (Apprentice, Journeyman and so on), or Find Herbs (none, then rank 2). A rank that the game does give must still match its place.
- **`icon`** replaces the table's icon. Functions and markers have no table, so they always need one.
- **Order:** the menu's order comes from `menu`, and the order of entries from `blocks`. Nothing else has an influence. Several blocks for one group follow each other.
- `MenuSection` narrows `class` to the values of `CLASS_IDS`, so an unknown class is a type error.
- **`tablesOf`** reads names, ranks and icons back out of the data files. With it, CI can run the same `buildCatalog` without the exports.

### Validation

`buildCatalog` collects every problem instead of stopping at the first. Each message names the group and the entry.

| Problem | Rule |
|---|---|
| Unknown category | a block's group isn't in `menu` |
| Empty group | each group in `menu` has an entry. So a task adds a group together with its entries |
| Id taken | section ids are unique and not `menu`; group ids are unique within a section |
| Duplicate id, two homes | see below |
| Unknown id | the tables have no such spell or item |
| Wrong name | the id has another name in the tables |
| Wrong ranks | a spell with several ids has the ranks 1, 2, 3 and so on, in this order and without a gap. A spell with one id has rank 1 or none |
| Differs by class | a spell in several classes has the same icon and rank in each. Otherwise `tablesOf` couldn't give both back |
| Several ids | only spells can have them. An entry without an id is a problem too |
| Missing icon | there is none in the tables (0) and none in the curation |
| Impossible id | not whole, below 0, above `MAX_ID`, or a marker above 8 |
| Bad build | not four numbers with dots |

**One home:** what a player sees is the section of one class, plus every section without a class. In there, an id occurs once. So a spell can be in the sections of several classes (Shoot, 5019, for wands), but not twice in one class, and not in a class and in Racials. Items, functions and markers occur once in all.

**Same name:** two entries for items with the same name are a problem, wherever they are, because nobody could tell the rows apart. The same goes for functions and markers. Spells with the same name are a problem only within one group.

Traps found while drafting:

- `{ groups: _, ...rest }` fails lint (`no-unused-vars`). Write the fields out, which also fixes their order.
- With `exactOptionalPropertyTypes`, `rank: undefined` is a type error. Leave the field out.

## 5. T-06a3: files and design

| File | Change |
|---|---|
| `tools/build-data.ts` | New: the script |
| `tools/curation/index.ts`, `mage.ts`, `racials.ts`, `consumables.ts` | New: the first entries |
| `tools/data.test.ts` | New: the check in CI |
| `src/data/*.json` | New, generated |
| `package.json` | Script `"data": "node tools/build-data.ts"` |
| `.prettierignore` | `src/data/` |
| `docs/data-sources.md` | A section "The data script", about 25 lines: the folder, the command, what to do after a patch, how to add an entry, what CI can't see |
| `docs/ci.md` | Row `check`: data validation is there now, as a test on the committed files |
| `docs/plans/README.md` | See "Ledger" |

### The script

```sh
npm run data -- tools/raw/client/1.60.1.71619
```

- **The build is the folder's name.** The exports don't contain it.
- With problems it prints them all, writes nothing and exits 1. A table that can't be read does the same.
- Otherwise it writes the files, removes any other `.json` from `src/data/`, and prints each section with its number of entries and ids.
- Its output has no date, no path and nothing else that differs between runs.
- Node runs it without a build step, like `scripts/check-budget.ts`. It uses only Node's own modules.

### The first entries

They prove the whole way with real data, and the brief leaves no doubt about where they go. The menu holds only these three groups; later tasks add the rest.

| Group | Entries |
|---|---|
| `mage/frost` (class 8) | Frostbolt, ranks 1 to 11: 116, 205, 837, 7322, 8406, 8407, 8408, 10179, 10180, 10181, 25304 |
| `racials/tauren` | War Stomp 20549 |
| `consumables/world` | Demonic Rune 12662, Dark Rune 20520, Whipper Root Tuber 11951 |

Each has one file in `tools/curation/`, and `index.ts` puts them together by name. No folder is searched, so the order is always the same.

### The check in CI

`tools/data.test.ts` reads every file in `src/data/`, takes the build from `menu.json`, and runs `buildCatalog(CURATION, tablesOf(sections), build)`. It expects no problems, and exactly the committed file names and texts.

It also expects at least one spell and one item, so that an empty folder can't pass.

### Ledger

- T-06a2 `merged`, T-06a3 `in review` with its PR, "Resume here" names T-06b.
- New lines under "Open nits":
  - "For T-06b: name and rank don't tell the spell that players cast from another with the same ones (Conjure Food rank 2: 597 and 1250; Growl rank 1: 1853 and 2649). Choose ids with the owner's export of `SkillLineAbility`."
  - "For T-06b: fill in `icon` for each class section; T-08 shows it."
  - "For T-06c: an item name can be listed once. Where the game has several ids for it (Major Healing Potion, each healthstone), choose the one players have. If that's unclear, ask the owner."
  - "For T-10a: load only `src/data/menu.json` at the start and the sections with a dynamic import. A static import counts towards the JavaScript budget."
  - "For T-13a: the icons to export are the `icon` numbers in `src/data/`. 136235 stands for 'no icon' in the game's tables."

## 6. Acceptance criteria

### T-06a1

1. For each of the seven real files, `parseCsv` gives the same cells as Python's `csv` module (`delimiter=';'`, `newline=''`).
2. `readTables` on the real files gives exactly the ids of `SpellName` and of `ItemSparse`, and these rows:

   | | Name | Rank | Icon |
   |---|---|---|---|
   | spell 116 | Frostbolt | 1 | 135846 |
   | spell 25304 | Frostbolt | 11 | 135846 |
   | spell 5505 | Conjure Water | 2 | 132794 |
   | spell 20549 | War Stomp | none | 132368 |
   | spell 2550 | Cooking | none | 133971 |
   | spell 6603 | Attack | none | 0 |
   | item 25 | Worn Shortsword | none | 135274 |
   | item 3469 | Copper Chain Boots | none | 132535, through its appearance |
   | item 20520 | Dark Rune | none | 136192 |

3. Shuffling the rows of every table, or the order of its columns, doesn't change the result.
4. It throws, and names the table, for: a file separated by commas; a missing column; a file cut off in the middle; `SpellName` without its last rows; an `ItemSparse` item that `Item` lacks; a second row with the same id; an icon that isn't a number.
5. The tests can fail: each of these makes `npm test` fail, and the tester restores the file after each: ignoring `DifficultyID`, keeping 136235 as an icon, not looking up appearances, not trimming, reading `Rank 1.5` as a rank.
6. `docs/data-sources.md` and the ledger are as section 3 says. `./scripts/gate.sh` passes.

### T-06a2

1. Each row of the table "Validation" has a test that gives exactly that problem, and a valid curation gives none.
2. Several mistakes at once are all reported.
3. Accepted: a spell in the sections of two classes; the same spell name in two groups; pet ranks (`Any Pet - Rank 2`); `countRanks` with ranks that the game gives in part. Refused: a spell twice in one class; a spell in a class and in a section without one; an item in two class sections; two item ids with one name.
4. The text is as in section 4: one line for each section, group and entry, a line break at the end, and valid JSON of the types in `src/core/catalog.ts`.
5. The same curation with the tables in any order gives the same text, character for character.
6. `buildCatalog(curation, tablesOf(sections), build)` gives the same files again for any valid curation.
7. A misspelt field, an unknown kind and an unknown class in a curation are type errors.
8. The tests can fail: leaving out the name check, the check for two homes or the check for gaps in ranks each makes `npm test` fail. The tester restores the file after each.
9. `src/core/catalog.ts` holds only types. The initial JavaScript hasn't grown. `./scripts/gate.sh` passes.

### T-06a3

1. `npm run data -- tools/raw/client/1.60.1.71619` exits 0, and `git status` stays clean. So the committed files are what the real tables give.
2. The five entries of section 5 are in `src/data/` with the game's names, ranks 1 to 11 for Frostbolt, and icon ids. Every file has game 1 and build 1.60.1.71619.
3. With a mistake in the curation, the script prints every problem, exits 1 and changes no file. The same goes for a missing table, a folder not named after a build, and no argument.
4. A `.json` file in `src/data/` that the script didn't make is gone after a run, and fails `npm test` before it.
5. **CI's check can fail:** each of these makes `npm test` fail without the exports, and the tester restores the files after each: moving an entry to another group in `src/data/`, changing a tag there, changing the build in one file, reformatting one file, adding an entry to the curation without running the script, deleting one file.
6. A test shows that validation still works on the committed data: an id listed twice is reported.
7. `package.json` still has no `dependencies`. `git ls-files tools/raw` is empty, and no `.csv` or `.png` is committed.
8. `docs/data-sources.md`, `docs/ci.md` and the ledger are as section 5 says. `./scripts/gate.sh` passes.

## 7. Tests

- **Unit,** with small made-up tables, never copied from the exports: all criteria of T-06a1 except 1 and 2, and T-06a2's 1 to 4.
- **Property,** with fast-check: any cells written as CSV and parsed come back equal, including `;`, `"`, `\r\n` and empty cells (T-06a1). Shuffled rows and columns (T-06a1, criterion 3). Shuffled tables, and the way back through `tablesOf` (T-06a2, criteria 5 and 6).
- **On committed files:** `tools/data.test.ts`.
- **By the tester, with the exports:** T-06a1's criteria 1 and 2, T-06a3's 1 to 4. The script takes well under a second, so this is no load.
- **Browser:** none. No page reads the data before T-08.

## 8. Out of scope

- Any further section, group or entry (T-06b, T-06c, T-06d), and tools for finding ids. A throwaway script outside the repo can do that.
- Whether an id is one that players can cast or use. The seven tables don't say.
- Function numbers and their frozen copy (T-06d; see the ledger).
- Icon pictures (T-13a), the neutral set (T-13b), loading and searching the data (T-10a, T-10b). How tags are matched is T-10b's.
- Descriptions, cooldowns, levels and other fields.
- Other games and languages.

## 9. What only a person can check

Nothing in T-06a itself, so no `manual-test` issue.

**T-06b, T-06c and T-06d each need more tables from the game client,** which only the owner can export, in the same way and from the same build:

| For | Tables |
|---|---|
| T-06b | `SkillLine`, `SkillLineAbility`, `TalentTab`, `Talent`, `ChrClasses`, `ChrRaces` |
| T-06c | `ItemEffect`, `ItemXItemEffect` |
| T-06d | `GlobalStrings` |

wow.export's table definitions ([WoWDBDefs](https://github.com/wowdev/WoWDBDefs)) cover all nine for build 1.60.1.71619. Whether the client's files hold what we need is unconfirmed until they are exported. If the game has been patched by then, the seven tables above are exported again too, into a folder with the new build's name.

## 10. Unconfirmed

- **Both export runs are from build 1.60.1.71619.** The files don't say. The checks in `readTables` for mixed builds pass on them, which fits. A later export that differs would show it.
- **What picture 136235 shows.** That it stands for "no icon" is concluded from the spells that have it. If that is wrong, the only effect is that a few entries need their icon written by hand. T-13a sees the picture.
- **Node 24:** the draft ran on Node 26 only. CI's tests cover `tools/` on 24; nothing runs the script itself there.
