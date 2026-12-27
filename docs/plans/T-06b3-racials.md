# T-06b3: racials

Part of [T-06b](T-06b-class-data.md). The owner answered its question 3: Eureka! goes under Gnome, one entry for each class, shown only to that class; Walk on Air goes in both Skyborne groups.

## 1. Goal, tier and split

Every racial ability that a player can press is in the menu, under its race. The tool has to learn two things first, so this is two PRs:

| ID | Task | Tier | Needs | Lines, about |
|---|---|---|---|---|
| **T-06b3a** | The data script allows an entry for one class, and a spell in two groups | **A** | T-06b1 | 290, of which 190 are tests |
| **T-06b3b** | Data: racials | B | T-06b3a | 110 |

- **T-06b3a is tier A** because it changes the data script and loosens its check for duplicates. Sections 2 to 4. It adds no entry.
- **T-06b3b is tier B** like the other data slices. Section 5, with sections 5 and 6 of the T-06b spec.
- Branches: `feat/T-06b3a-racial-rules` and `feat/T-06b3b-racials`.

A throwaway draft of both, run on the exports of build 1.60.1.71619, gave the results in criteria 7 and 5b.

## 2. T-06b3a: design

| File | Change |
|---|---|
| `src/core/catalog.ts` | `Entry.class` |
| `tools/catalog.ts` | `CuratedEntry.class`, `Block.alsoIn`, and their rules in `buildCatalog` |
| `tools/learned.ts` | `checkLearned` knows entries for one class |
| `tools/catalog.test.ts`, `tools/learned.test.ts` | Section 4 |
| `docs/data-sources.md`, `docs/plans/README.md` | See below |

Nothing else changes: not `src/data/`, not `tools/curation/`, and in `src/core/` only that one type. **Links don't change:** they hold a spell's id and nothing about groups or classes.

```ts
// src/core/catalog.ts
export interface Entry {
  /** If set, only this class sees the entry. */
  readonly class?: number;
}

// tools/catalog.ts
type ClassId = (typeof CLASS_IDS)[keyof typeof CLASS_IDS]; // MenuSection.class uses it too
export interface Block {
  /** A second group of the section, with the same entries: for a racial that two races share. */
  readonly alsoIn?: string;
}
export interface CuratedEntry {
  /** Only this class sees the entry: for a racial with another id for each class. */
  readonly class?: ClassId;
}
```

**Why `alsoIn` on the block, and not a mark on both listings:** there is one listing, so the two can't differ. It names the group, so a third copy is still an accident and is reported. One string is enough; a list would need more rules.

### In the data files

- `class` comes after `name`: `{"kind":"spell","name":"Eureka!","class":8,"ids":[…]}`. An entry without a class is written as before.
- An entry with `alsoIn` is written in full in both groups, so a reader needs no rule for it.
- `tablesOf` doesn't change, and CI checks both fields as it checks tags.

### Rules in `buildCatalog`

**Who sees an entry:** the class of its section, or else the entry's own `class`, or else everyone. `seenTogether` uses this for both checks below.

| Case | Result |
|---|---|
| Two spells of one name in one group, for different classes | accepted (new) |
| The same, but some player sees both | `another spell in <group> has this name`, as before |
| One id twice, and some player sees both | `already in <group> as '<name>'`, as before |
| One id in a block with `alsoIn` | accepted in these two groups (new). Listed anywhere else that the same player sees, also in one of the two: `already in …` |
| Another id of the same name in the second group | `another spell in <second group> has this name`, whichever comes first |
| Item, function or marker, with or without `class` | still one home and one name in the whole menu |
| `alsoIn` on a block with something other than a spell | `only a spell can be in two groups`, on the entry |
| `alsoIn` is the group itself, or in another section | ``<group>: its `alsoIn` must be another group of the same section`` |
| `alsoIn` is unknown | `<alsoIn>: the menu has no such group`, and no second line |
| `class` in a section that has one | ``its section is for one class, so it has no `class` of its own`` |

- `alsoIn` stays within a section, so `checkLearned` needs no rule for it.
- `names` keeps every entry of a name, not only the first, because the first may be for another class.
- The condition `clashes.length === 0 ||` goes, since this code is rewritten anyway (a nit from T-06a3).

### Rules in `checkLearned`

In a section without a class, all rows count so far. With that alone, a mage's Eureka! would report the other four as missing, and a wrong class wouldn't be noticed. So, for an entry with a `class`:

- **Not learned:** only the rows for its class count, by the same function as for a class section (`rowsFor`).
- **Missing:** all rows of the section still count, in the skill lines found that way. So a forgotten class is reported, and so is one that a patch adds.

For every entry, an id isn't missing if any spell entry of the same group lists it. That changes nothing for entries without a class, because `buildCatalog` refuses a second one of the same name.

Three changes to the texts:

- `nobody in this section learns it, …` becomes `nobody who sees this entry learns it, …`. The rest of the text stays.
- For an entry with a `class`, "missing" says ``so add the id with its `class`, or put it in `leftOut` `` instead of "as a rank".
- Equal lines are printed once. Otherwise each of the other classes reports the forgotten one.

**What it can't tell:** a needless `class`, such as Escape Artist for the Mage only. The rows of most racials name no class. The reviewer checks that `class` is used for Eureka! only.

### What the page's tasks must know

These go in the ledger as nits:

- "For T-10a: an entry can have a `class`, like a section. Show it only if that is the layout's class; without a class, or with an unknown one, it stays hidden. Walk on Air is in two groups, so its id is unique in a group but not in a section: a keyed `{#each}` over a whole section would fail."
- "For T-10b: leave out entries of another class, and show a spell that is in two groups once."
- "For T-09a and T-11a: find the name and icon of an assigned id among all entries, whatever their `class`. Changing the class keeps assignments, so a key can hold another class's Eureka!."

T-08 isn't affected: it reads `menu.json`, which doesn't change.

### Documents

`docs/data-sources.md`, "The data script":

- "somebody in its section must learn every id" becomes "somebody who sees the entry must learn every id".
- A new point: "**A player sees each id once.** There are two exceptions, both for racials. `class` on an entry shows it to that class only, so that one name can have another id for each class. `alsoIn` on a block puts its spells in a second group of the section too."

Ledger:

- **T-06b2 becomes `merged`** (PR #19).
- These rows replace T-06b3, and "Resume here" names T-06b3b:

  ```
  | T-06b3a | The data script allows an entry for one class, and a spell in two groups | A | T-06b1 | in review | [#NN](…) |
  | T-06b3b | Data: racials | B | T-06b3a | todo | |
  ```

- "Done when" gets: "**T-06b3a:** the script accepts one name with an id for each class, and a spell in two groups named on purpose. Any other duplicate is still reported."
- Add the three nits above. Remove "From T-06a3: `clashes.length === 0 ||`…". From "From T-06a2: no test holds the kind in `nameKey`…", keep only the half about the unknown and the known group.

## 3. T-06b3a: acceptance criteria

1. `npm run data -- tools/raw/client/1.60.1.71619` exits 0 and `git status` stays clean.
2. `git diff main -- src/` shows only the new field in `src/core/catalog.ts`. The fixtures and `docs/link-format.md` don't change.
3. An entry with `class` and one in a block with `alsoIn` are written as section 2 says. The files without them are the same, byte for byte.
4. Each row of the table for `buildCatalog` holds, with that text.
5. `checkLearned` works as section 2 says for: all classes listed; one forgotten (one line); two swapped (one line for each); a class that doesn't learn the id.
6. All existing tests pass. In them, only the changed text in `learned.test.ts` and the generator of "any valid curation" change.
7. **With the real tables,** and the racials of section 5 as a trial curation outside the repo, both functions together give the following. Listings that a row adds come after all other blocks.

   | Change to the racials | Problems |
   |---|---|
   | none | none |
   | Eureka! without the Priest's | missing: 1259823, once |
   | Mage's and Warlock's ids swapped | not learned: 1259821; not learned: 1259817 |
   | the Mage's with the Rogue's id | missing: 1259817; not learned: 1259812 |
   | the Mage's without `class` | "another spell … has this name", for it and for the Warlock's after it |
   | the Mage's with class Druid | not learned: 1259817 |
   | the Mage's twice | already in `racials/gnome` |
   | Eureka! 1259817 also in `mage/arcane` | already in `racials/gnome` |
   | Walk on Air in two blocks without `alsoIn` | already in `racials/high-order-skyborne` |
   | Walk on Air also under Orc, or again in either Skyborne group | already in `racials/high-order-skyborne` |

8. The tests can fail. Each of these makes `npm test` fail, and the tester restores the file after each: `seenTogether` ignoring the entry's class; the name check ignoring the class; the name check looking only at the first group; the entry not written in the second group; `alsoIn` accepted in any section; `checkLearned` ignoring the entry's class; `checkLearned` ignoring the ids of the other entries.
9. A misspelt `alsoIn` or `class` and an unknown class are type errors.
10. `docs/data-sources.md` and the ledger are as section 2 says. `./scripts/gate.sh` passes.

## 4. T-06b3a: tests

Made-up tables only, as in the existing tests. Await every `fc.assert`: without that, a failing property shows as passed.

- **Unit, `catalog.test.ts`:** the exact text of a file with an entry with class and tags, one of the same name for another class, and one in two groups. Every row of the `buildCatalog` table, accepted or with its text; "another id of the same name in the second group" in both orders. A function with the name of an item is accepted (this closes half a nit). Criterion 9.
- **Unit, `learned.test.ts`:** criterion 5, with one made-up name that has another id for each of three classes in one skill line; and an entry with a class whose spell two classes learn.
- **Property, "any valid curation":** entries in the section without a class get a random `class`, and spells a random `alsoIn`. Both existing properties must hold.
- **Property, new:** a few spells (four ids, two names), listed at random in two groups each of two class sections and one without a class, with random `class` and `alsoIn` where they're allowed. `buildCatalog` reports a problem exactly if one of the two classes sees an id in two listings, or two listings of one name in one group. Work out "sees" in the test from the listings, not with the tool's functions. In the draft, half of the random curations were valid.
- **By the tester, with the exports:** criteria 1 and 7.
- **Browser:** none, because no page reads the data yet.

## 5. T-06b3b: the data

Only `tools/curation/racials.ts`, `src/data/racials.json` and the ledger change. The rules in section 5 of the T-06b spec hold, except that the groups are the races, in the order of the brief. War Stomp is there already.

| Group (id) | Entries, in this order |
|---|---|
| Human (`human`) | Perception 20600, Will to Survive 1259718 |
| Dwarf (`dwarf`) | Find Treasure 2481, Stoneform 20594 |
| Night Elf (`night-elf`) | Elune's Light 1259799, Shadowmeld 20580 |
| Gnome (`gnome`) | Escape Artist 20589, then Eureka! five times, by class number: Warrior 1259813, Rogue 1259812, Priest 1259823, Mage 1259817, Warlock 1259821 |
| High Order Skyborne (`high-order-skyborne`) | Read Leyline 1259705, Walk on Air 1259416 |
| Orc (`orc`) | Blood Fury 20572, Shatter Curse 1299026 |
| Undead (`undead`) | Cannibalize 20577, Will of the Forsaken 7744 |
| Tauren (`tauren`) | Cultivation 20552, War Stomp 20549 |
| Troll (`troll`) | Berserking 20554, Rapid Regeneration 1260270 |
| Windshaper Skyborne (`windshaper-skyborne`) | Skysight 1259686, Walk on Air 1259416 |

- **Walk on Air** has a block of its own after all others, with `group` High Order Skyborne and `alsoIn` Windshaper Skyborne. Then it comes last in both, which is also its place by name.
- No entry needs `leftOut`, `icon`, `tags`, `talentOnly` or `countRanks`.
- **Where the classes come from:** `ClassMask` in the Gnomes' skill line names these five and no other class. The descriptions fit: one speaks of Rage, one of Energy, one of healing.
- **Which Skyborne has what** comes from `RaceMasks`, whose second number stands for the races from bit 32 up (`ChrRaces.PlayableRaceBit`: High Order 32, Windshaper 33). Walk on Air has both.

### Checked: nothing is missing

These are all spells in the nine racial skill lines (101, 124, 125, 126, 220, 733, 753, 754, 2980) that are neither passive nor hidden. For the PR's list (rule 3), what stays out:

| Spell | Reason |
|---|---|
| Cultivation 1312643, Walk on Air 1308663, Gliding on Air 1271020 and 1271049, Drums of War 1259907 | the game calls them racial, but they are in no skill line, so as far as the tables say nobody learns them |
| Artisan's Precision, Beast Slaying, Big Game Hunter, Command, Elemental Insight, Endurance, Engineering Specialization, Expansive Mind, Hardiness, Plainsrunning, Quickness (also as "Quickness Passive"), Regeneration, Ruthless, The Human Spirit, Touch of the Grave, Underwater Breathing, Wind Blessed, Wisp Spirit | passive |
| Priest spells of one race, such as Starshards | T-06b6, in the Priest's tabs (question 4) |
| Class mounts, teleports and portals limited to some races | in their class |
| Languages and riding skills | passive |
| Faction Banner 1229504, 1263425 | made by tailors, so T-06d looks at it |

### Acceptance criteria

Those of section 6 of the T-06b spec, and:

- 1b. The groups, entries, order and ids are those of the table above.
- 2b. `class` occurs only on the five Eureka! entries, and `alsoIn` only on the block with Walk on Air.
- 3b. Each class sees exactly one Eureka! or none: Warrior, Rogue, Priest, Mage and Warlock one; Paladin, Hunter, Shaman and Druid none.
- 4b. Walk on Air is the same line in both Skyborne groups of `src/data/racials.json`.
- 5b. The script prints `Racials: entries 24, ids 24`. That counts Walk on Air twice; there are 23 different ids.
- 6b. Ledger: T-06b3a `merged`, T-06b3b `in review`, "Resume here" names T-06b4.

Tests: none new. `tools/data.test.ts` covers the committed files.

## 6. Out of scope

- Any page or function that filters by class or looks up ids: T-09a, T-10a, T-10b. The nits tell them how.
- Marking a race anywhere in the data beyond its group, or asking the player for a race.
- `alsoIn` across sections, or for items. The brief gives each item one home.
- Passive racials.

## 7. What only a person can check

- **T-06b3a:** nothing, so no `manual-test` issue.
- **T-06b3b:** one issue. With a character of each race that is at hand, compare the active racials in the spellbook with the table. Look above all at the two of each Skyborne race, at Rapid Regeneration (Troll; the only one that the game's table doesn't mark as racial), and at a Gnome of any of the five classes. It doesn't hold up the merge.

## 8. Unconfirmed

- **Whether a Gnome can be only these five classes.** The table that pairs races and classes isn't exported. If there is a sixth, it has no Eureka! in the tables, and nothing here is wrong.
- **Whether players have all of these today.** The tables can't show it (section 10 of the T-06b spec). The manual test does.
- **Line counts** come from the draft, without this spec.
