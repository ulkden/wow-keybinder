# T-06b: classes, pets, racials and ranks

## 1. Goal, tier and split

Every ability that a class, its pets or its race can press gets into the menu, with the id that the player really has and with every rank.

The row becomes nine PRs. T-06b3a and T-06b3b have [a spec of their own](T-06b3-racials.md); the rest come from this one. The nine classes alone have about 480 entries with about 1,550 ids, before pets and races, too many for one PR to be checked with care.

| ID | Task | Tier | Needs | Lines, about |
|---|---|---|---|---|
| **T-06b1** | The script checks each spell against the game's list of who learns what | **A** | T-06a3 | 300 |
| T-06b2 | Data: Mage | B | T-06b1 | 160 |
| T-06b3a | The data script allows an entry for one class, and a spell in two groups | **A** | T-06b1 | 290 |
| T-06b3b | Data: racials | B | T-06b3a | 110 |
| T-06b4 | Data: Warrior and Rogue | B | T-06b2 | 200 |
| T-06b5 | Data: Paladin and Shaman | B | T-06b2 | 260 |
| T-06b6 | Data: Priest and Druid | B | T-06b2 | 290 |
| T-06b7a | Data: Hunter and Warlock, without their pets | B | T-06b2 | 290 |
| T-06b7b | Data: the abilities of their pets | B | T-06b7a, question 5 | 100 |

- **T-06b1 comes first.** It needs no answer from the owner and adds no entry. Sections 2 to 4 describe it completely.
- **T-06b1 is tier A** because it changes the data script (`CLAUDE.md`), and a wrong id stays in shared links forever.
- Sections 5 and 6 hold for all the data slices. If a slice gets longer than 300 lines, split it by class.
- **T-06b7 was split on 2026-12-27,** because question 5 can't be checked before 2026-12-28 and blocks only the pets. Abilities that the Hunter or the Warlock casts, such as Tame Beast, Mend Pet or Summon Imp, are in T-06b7a.
- Branches: `feat/T-06b1-learned-check`, `feat/T-06b2-mage-data`, and so on.

### Why a check in the script

The script can't tell the right id from another with the same name, and says nothing when the last rank is missing. `SkillLineAbility` answers both: it lists which skill line has which spell, for which classes. A check by hand would have to be repeated by the implementer, the tester and the reviewer of six PRs, and after every patch. In the script it runs each time.

A throwaway draft, run on the real exports of build 1.60.1.71619, reported nothing for the entries we have and gave the results in criterion 2.

## 2. T-06b1: what the table holds

Columns used: `Spell`, `SkillLine`, `ClassMask`, `AcquireMethod`.

- **`AcquireMethod` 3 means that nobody learns it.** 0 is learned, 1 and 2 come automatically. TrinityCore's source names the values (`SkillLineAbilityAcquireMethod` in [DBCEnums.h](https://github.com/TrinityCore/TrinityCore/blob/master/src/server/game/DataStores/DBCEnums.h): `Learned` 0, `AutomaticSkillRank` 1, `AutomaticCharLevel` 2, `NeverLearned` 3), and our table fits: the rows with 3 are parts of other spells and leftovers, such as a second Fire Blast rank 1 (400618).
- **`ClassMask`** has the bit `1 << (class - 1)` for each class. `-1` means all.
- **0 says nothing about the class.** Many talents have it (Arcane Power, 12042), and so do all abilities in the pets' lines. So for a row with 0, the skill line decides: it counts for a class if another row of that line has the class's bit. `-1` doesn't make a line a class's own.
- One spell can have several rows, in one line or in many (Bite is in the line of nearly every pet). That is normal.
- About 1,000 rows name spells that `SpellName` lacks. That is normal too: skip them.
- **Sanctity Aura (20218) is a talent and isn't in the table at all.** Feral Charge (Bear) (16979) is a talent whose row has 3. No other active talent is like that.

## 3. T-06b1: files and design

| File | Change |
|---|---|
| `tools/learned.ts`, `tools/learned.test.ts` | New |
| `tools/tables.ts` | The part of `column` that finds a header's place becomes an exported helper, so that both readers use it. `readTables` behaves as before |
| `tools/catalog.ts` | Three optional fields in the curation's types. `buildCatalog` doesn't change |
| `tools/build-data.ts` | Reads the table and runs the check |
| `docs/data-sources.md` | See "Documents" |
| `docs/plans/README.md` | See "Ledger" |

`src/data/` and `src/core/` don't change.

```ts
// learned.ts
/** A skill line has this spell, for these classes. */
export interface Learned {
  readonly spell: number;
  readonly line: number;
  readonly classes: number; // bit mask, 0 if the row doesn't say
}
/** All rows of SkillLineAbility, without those that nobody learns. */
export function readLearned(read: (table: string) => string): readonly Learned[];
/** Every problem, in the same form as those of `buildCatalog`. */
export function checkLearned(
  curation: Curation,
  tables: Tables,
  learned: readonly Learned[],
): readonly string[];

// catalog.ts
export interface Block {
  /** Skill lines besides the class's own, for the abilities of its pets. */
  readonly lines?: readonly number[];
}
export interface CuratedEntry {
  /** Spells of this name that the game also lists, left out on purpose. A comment says why. */
  readonly leftOut?: readonly number[];
  /** For a talent that SkillLineAbility lacks. */
  readonly talentOnly?: boolean;
}
```

**The rows that count for a group:** in a section with a class, the rows for that class (section 2) and those in the block's `lines`. In a section without a class, all rows.

For each entry of kind `spell`:

| Problem | Rule |
|---|---|
| Not learned | each id has a row that counts |
| Missing | take the skill lines in which the entry's ids have a row that counts. Every other spell there with the same name, in a row that counts, must be in `ids` or `leftOut`. This finds a missing top rank, a rank that a patch adds, and the right id when a wrong one was used. With `talentOnly`, take all rows that count, whatever their line: otherwise a wrong id of a spell that the class learns would pass |
| `leftOut` not needed | each id in `leftOut` is one that would otherwise be reported as missing |
| `talentOnly` not needed | the entry has no row that counts. With `talentOnly`, "Not learned" isn't reported |

- One line for each problem and entry, with all ids that have it: `mage/frost, Frostbolt: the game also teaches this name (spell 25304)`. The text should say what to do: add the id as a rank, or put it in `leftOut`.
- **It is a function of its own, not part of `buildCatalog`,** because CI runs `buildCatalog` without the exports. CI can't run this check.
- `build-data.ts` prints the problems of both and changes nothing if there are any. A missing `SkillLineAbility.csv` fails like any other missing table.
- An unknown group is already reported by `buildCatalog`. `checkLearned` mustn't throw on it.
- `readLearned` throws, and names the table, for a missing column or a cell that isn't a whole number. `ClassMask` can be negative, so `toNumber` can't be used for it as it is.
- `buildCatalog` writes out the fields of an entry one by one, so the new fields don't reach `src/data/`. A test holds that.

**What it can't tell:** the two halves of one spell when both are listed (a trap and its effect), and the training version of a pet ability from the pet's own. Section 5 covers those.

### Documents

`docs/data-sources.md`, "The data script":

- `SkillLineAbility` joins the tables that the script needs, and "all seven tables" becomes "all eight".
- What the check does, and `leftOut`, `lines` and `talentOnly`, in two or three sentences. The meaning of `AcquireMethod` and `ClassMask` goes to "For the data script".
- "What CI can't see" also names this check.
- The sentence "An id that players may have in a link is not swapped for another" becomes "While players can still learn or get what an id stands for, it isn't swapped for another."
- "After a patch" becomes:

> **After a patch:** export all eight tables again, into a folder with the new build's name, and run the script on it. The build changes in every file; any other change in the diff is the game's. The script reports a spell or item that was renamed or removed, a spell that nobody learns any more, and a new rank.
>
> - Only the name changed: change `name`.
> - The id is gone, nobody can learn or get it any more, or it means something else now, and the game has a new one for the same thing: put the new id in the old one's place. For one rank of several, that is the rank's place.
> - There is no new id: take out the whole entry. If it is only one rank of several, ask the owner. Don't just remove it: the ranks after it would no longer fit their places, and with `countRanks` they would be renumbered without a report.
>
> Links that hold an old id keep it and show a placeholder (N1).

### Ledger

- T-06a3 `merged`. The seven rows of section 1 replace T-06b; T-06b1 `in review` with its PR. "Resume here" names T-06b2.
- T-08 needs T-06b7 instead of T-06b (T-06b3 to b6 come before it in the order). T-06d needs T-06b1, because professions are spells too.
- "Done when":
  - "**T-06b1:** the script reports a spell that nobody in its section learns, and a missing rank."
  - "**T-06b2–b7:**" joins the line of "T-06b–d", which becomes "**T-06b2–b7, T-06c, T-06d:**".
- **Remove** these nits, because they are settled: "name and rank don't tell the spell that players cast", "a spell whose last ranks are missing gives no problem", and "'After a patch' in `docs/data-sources.md`…", whose advice was wrong for one rank of several.
- Change "For T-06b: fill in `icon` for each class section" to "For T-06b2 to b7".
- **Add** these nits:
  - "`playwright.config.ts:4`, `vite.config.ts:32` and `docs/ci.md:24` still speak of `/wow-keybinder/` as the current path. The page is at the root of `www.bindon.click` now. Testing under the old path stays useful, because it catches absolute asset paths; only the comments are out of date."
  - "For T-06d: with Cooking's four ids (2550, 3102, 3413, 18260), the script reports four more of the same name (1240945, 1240956, 1240967, 1240980). Find out what they are before choosing."
  - "For T-06c: the rogue's poisons are items that are used. Ask the owner where they go. T-06b4 leaves out the spells that make them."

## 4. T-06b1: acceptance criteria and tests

1. `npm run data -- tools/raw/client/1.60.1.71619` exits 0, and `git status` stays clean.
2. With the real tables, and each of these as the only entry of a trial curation (the tester doesn't commit it), `checkLearned` gives:

   | Class | Entry | Result |
   |---|---|---|
   | Mage | Frostbolt without 25304 | missing: 25304 |
   | Mage | Conjure Food 587, 597, 990, 6129, 10144, 10145, 28612 | no problem |
   | Mage | the same with 1250 for 597 | not learned: 1250; missing: 597 |
   | Mage | Fire Blast 400618 | not learned: 400618 |
   | Mage | Polymorph 118, 12824, 12825, 12826 | missing: 28271, 28272. With both in `leftOut`: no problem |
   | Mage | Frostbolt, all ranks, with `leftOut` 28271 | `leftOut` not needed: 28271 |
   | Mage | Arcane Power 12042 | no problem |
   | Mage, Warrior | Shoot 5019 | no problem for Mage; not learned for Warrior |
   | Druid | Claw 1082, 3029, 5201, 9849, 9850 | no problem |
   | Druid | Claw 16827 to 16832, 3010, 3009 (a pet's) | not learned: all eight |
   | Hunter | the same eight | not learned; with `lines: [209]` no problem |
   | Paladin | Sanctity Aura 20218 | not learned; with `talentOnly` no problem |
   | Mage | Frostbolt, all ranks, with `talentOnly` | `talentOnly` not needed |
   | none | War Stomp 20549 | no problem |

3. If a problem is found, the script prints it together with those of `buildCatalog`, exits 1 and changes no file. The same goes for a missing `SkillLineAbility.csv`. The tester shows it by removing 25304 from `tools/curation/mage.ts`, and restores the file.
4. `readLearned` throws, and names the table, for a missing column and for a cell that isn't a whole number. It accepts `-1` in `ClassMask`.
5. The order of the table's rows and columns doesn't change which problems are reported.
6. `leftOut`, `lines` and `talentOnly` don't change the text of the data files, and a misspelt one is a type error.
7. The tests can fail: each of these makes `npm test` fail, and the tester restores the file after each: keeping the rows with `AcquireMethod` 3; counting a row with class mask 0 for every class; treating `-1` as making a line a class's own; ignoring `lines`; not reporting a needless `leftOut`.
8. The existing tests of `tools/tables.ts` pass unchanged.
9. `docs/data-sources.md` and the ledger are as section 3 says. `package.json` has no `dependencies`, and `git ls-files tools/raw` is empty. `./scripts/gate.sh` passes.

Tests:

- **Unit,** with small made-up tables, never copied from the exports: each row of the problem table, with a case that is reported and one that isn't; criteria 4, 6 and 7.
- **Property,** with fast-check: criterion 5.
- **By the tester, with the exports:** criteria 1 to 3. The script takes under a second.
- **Browser:** none.

## 5. The data slices: how ids are chosen

These rules hold for T-06b2 to b7. The implementer finds the candidates with a throwaway script outside the repo.

1. **Candidates:** every spell that somebody learns in one of the class's three own skill lines (the ones named after its talent tabs), every spell elsewhere in `SkillLineAbility` whose `ClassMask` names the class, and the active talents (`Talent.SpellRank`, by `TabID`). Leave out the lines of professions, "Engraving" and "Runes": the last two are leftovers. In a class slice, also leave out the racial lines, which T-06b3b covers. Take out the passive ones and those that the game hides (`SpellMisc`, the row with `DifficultyID` 0, first number of `Attributes`: `0x40` and `0x80`). A passive ability can't be pressed. **This doesn't show a class's spell whose row has class mask 0 in a shared line,** such as Summon Forsaken Charger (1296534) in Mounts (777), so go through those lines by hand. Nor does it show a spell without any row, such as Haunt (403501); the ledger lists those we found.
2. **In:** what a player presses. **Out:** effects that another spell sets off. Most have no description in `Spell`, or one that speaks only of the effect. For the Mage these are Chilled, Clearcasting, Fire Vulnerability, Frostbite, Impact, Magic Absorption and Master of Elements.
3. **Every candidate that stays out is listed in the PR with its reason,** so that a reviewer can check that nothing is missing.
4. **Several ids for one rank:** take the one that the player casts, which is the one whose description tells what casting it does. The others go in `leftOut` with a comment. The table below lists those we found. If the descriptions don't settle it, the entry waits for the owner.
5. **The top rank** is the highest one that the class learns; the script now reports it if it is missing. A higher rank of the same name that nobody learns stays out. Two of those have a real description, so a patch may bring them: Vanish rank 3 (1285372) and Primal Bite rank 4 (1238073). The script will report them then.
6. **`countRanks` isn't used in any class, pet or racial entry.** The tables give every rank there. If one seems to need it, an id is wrong.
7. **Group:** an active talent goes in its talent tab, everything else in the tab of its skill line. They differ only for Insect Swarm (5570): its tab is Restoration, its line is Balance, so it goes in Restoration. What belongs to no talent tab goes in a group "General" (id `general`), as in `tools/curation/mage.ts`.
8. **Order:** groups as in `TalentTab.OrderIndex`, then pets, and General last; entries by name.
9. **Names** of groups are those of the talent tabs ("Shadow", not "Shadow Magic").
10. **Section icon,** from `ChrClasses.IconFileDataID`: Warrior 626008, Paladin 626003, Hunter 626000, Rogue 626005, Priest 626004, Shaman 626006, Mage 626001, Warlock 626007, Druid 625999.
11. An unclear entry stays out until the owner has answered. It can be added later without harm; a wrong id in a link can't be taken back.

### Known cases

"Cast" goes in `ids`, "other" in `leftOut`.

| Slice | Spell | Cast | Other |
|---|---|---|---|
| b2 | Polymorph | 118, 12824, 12825, 12826 | 28271, 28272: question 2 |
| b2 | Comprehend Scroll | **unclear:** all five descriptions are the same. Likely 1296017, the only one whose row names the Mage and has `AcquireMethod` 0; question 6 | 1309965, 1309973, 1310029, 1310030 |
| b4 | Deadly Poison and the other poisons | only Poisons (2842), which opens the window: question 1 | the spells that make a poison stay out |
| b5 | Seal of Righteousness, rank 1 | **unclear:** 20154 or 21084, question 6 | |
| b5 | Lightning Shield | 324, 325, 905, 945, 8134, 10431, 10432 | 26363 to 26367, 26369, 26370 |
| b5 | Lightning Mastery | 16166 | 16579 to 16582, passive |
| b5 | Sanctity Aura | 20218, `talentOnly` | |
| b6 | Holy Nova | 15237, 15430, 15431, 27799, 27800, 27801 | 23455, 23458, 23459, 27803, 27804, 27805 |
| b6 | Shadowguard | 18137, 19308 to 19312 | 28377 to 28382 |
| b6 | Touch of Weakness | 2652, 19261, 19262, 19264, 19265, 19266 | 2943, 19249, 19251 to 19254 |
| b6 | Frenzied Regeneration | 22842 | 22845 |
| b6 | Feral Charge | 1238122, the owner's answer (question 6). The talent gives 16979, Feral Charge (Bear), which nobody learns | |
| b6 | Tiger's Fury | nobody learns it (5217, 417045), so it stays out | |
| b7a | Explosive Trap | 13813, 14316, 14317 | 13812, 14314, 14315 |
| b7a | Immolation Trap | 13795, 14302 to 14305 | 13797, 14298 to 14301 |
| b7a | Tame Beast | 1515 | 13481, 13535 |
| b7a | Intimidation | 19577 | 24394 |
| b5 | Summon Warhorse | **unclear:** 13819 or 1279399, questions 1 and 6 | |
| b7a | Explorer Imp | 445459, under question 1 | |
| b7a | Summon Felsteed, Summon Dreadsteed | 5784, 23161, in a block with `lines: [777]`, because their rows name no class | |

### Pets (T-06b7b)

- One group each, `hunter/pet` and `warlock/pet`, named "Pet Abilities".
- **The id is the one that the pet has,** in its own skill line, not the one with which the hunter teaches it (line 261, "Beast Training"). So Growl is 2649, 14916 to 14921, and not 1853. Most training versions have no description, but Growl's does. Question 5 checks this in the game, and T-06b7b waits for the answer.
- `lines` names the pets' skill lines. Hunter: 203, 208 to 215, 217, 218, 236, 251, 270, 653 to 656, 2897, 3015, 3016. Warlock: 188, 189, 204, 205. The Felguard's line (2887) stays out: its spells are hidden, passive or learned by nobody.
- An ability that several kinds of pet have is one entry.
- From line 261 only Beast Training itself (5149) goes in, under Beast Mastery, in T-06b7a.

### Racials (T-06b3b)

The list, what stays out, and why: [T-06b3-racials.md](T-06b3-racials.md), section 5.

## 6. The data slices: acceptance criteria and tests

1. `npm run data -- tools/raw/client/1.60.1.71619` exits 0 without a problem, and `git status` stays clean.
2. Each talent tab of the class is a group with its name, in the order of rule 8. Pets have theirs in T-06b7b. In T-06b3b, the groups are the ten races, in the order of the brief.
3. **Nothing is missing:** every candidate of rule 1 is in the curation, in a `leftOut`, or in the PR's list with its reason. The tester makes the list of candidates again, without looking at the implementer's script.
4. **Each `leftOut` has a comment** with the reason, and reviewer 1 checks every one against the descriptions in `Spell`.
5. `countRanks` doesn't occur in `tools/curation/` for a class, pet or race.
6. Each class section has the icon of rule 10.
7. Nothing that waits for the owner was added, and every answer is in this spec's section 8.
8. Only files in `tools/curation/`, `src/data/` and `docs/plans/` change, unless an answer needs the tool. Then the tool changes first, in a tier A PR of its own. `./scripts/gate.sh` passes.

Tests: `tools/data.test.ts` already covers the committed files, so the data needs no new tests. No browser tests, because no page reads the data before T-08.

## 7. Out of scope

- Mage, or any other new entry, in T-06b1. Its fields `leftOut`, `lines` and `talentOnly` are used from T-06b2, T-06b7a and T-06b5 on.
- A check that every candidate is in the menu. Rule 3 does it by hand; which effects aren't pressed needs judgement.
- A table check for class icons, talent tabs or races. (T-06b3a checks the class of an entry, but not its race.)
- Consumables, gear, poisons as items, professions, Attack and raid markers (T-06c, T-06d).
- Showing ranks and the lower-ranks toggle (T-10a), and pictures for the icons (T-13a).
- Changing the comments about the old path. The nit records it.

## 8. Questions for the owner

The owner answered 1 to 4 on 2026-12-26, and 6 in part on 2026-12-27. **5 and the rest of 6 are open;** each blocks only the entries it names.

1. **Abilities that belong to no talent tab** (first needed in T-06b2). The brief has one group for each talent tab, and pets. Left over are: Shoot (wands) for Mage, Priest and Warlock; Throw, Shoot Bow, Shoot Gun and Shoot Crossbow for Warrior and Rogue, and Throw for the Hunter; the Mage's Study and Comprehend Scroll; the Rogue's Pick Lock and Poisons; the class mounts of Paladin and Warlock; the Warlock's Explorer Imp.
   - a) A last group "General" in each class that needs one. **Recommended:** the player looks for them under the class.
   - b) Under Game Functions, or Craftables/Utility.
   - c) Leave them out.

   **Answer: a.** A last group "General" in each class that needs one.

   The Attack toggle isn't part of this. It is the same for everyone, so T-06d takes it up with Game Functions.
2. **Polymorph: Turtle and Pig** (T-06b2; 28271 and 28272). In the game both are called just "Polymorph", so the menu would show equal rows, and the script refuses that. Polymorph: Cow (28270) is the same kind of spell, but has a name of its own. The tables say that Mages can learn all three, but not whether the books can be found in Forever.
   - a) Leave the three out until someone has seen them in the game. **Recommended:** they can be added at any time.
   - b) Add them now, with a label of our own such as "Polymorph: Turtle". This changes the tool.

   **Answer: a.** Turtle, Pig and Cow stay out until someone has seen them in the game. 28271 and 28272 are in Polymorph's `leftOut`; Cow is on the PR's list, because of its own name.
3. **Two racials that don't fit "one entry, one group"** (T-06b3).
   - **Eureka!** (Gnome) has a different id for each of the five classes a Gnome can be. a) One entry under Gnome for each class, shown only to that class. This changes the tool and the data format, not links. **Recommended:** a Gnome looks there. b) In each class's own section, with the tag "gnome". The tool allows it today.
   - **Walk on Air** belongs to both Skyborne races. a) In both groups, as an exception in the tool. **Recommended:** then each race's list is complete. b) One group "Skyborne" for both races, unlike the brief. c) In one group only.

   **Answer: a for both.** Eureka! goes under Gnome, one entry per class, shown only to that class. Walk on Air goes in both Skyborne groups, as an exception in the tool. So the tool changes first, in T-06b3a (tier A).
4. **Priest spells that only one race has** (T-06b6), such as Starshards (Night Elf), Desperate Prayer (Dwarf) and Hex of Weakness (Troll).
   - a) In the Priest's tabs, with the race as a tag. **Recommended:** the game puts them there, and only Priests have them.
   - b) Under Racials, where every class would see them.

   **Answer: a.** In the Priest's tabs, with the race as a tag.
5. **Pet ability ids** (before T-06b7b; needs the game). With a Hunter's pet out, type `/dump GetPetActionInfo(4)` for the slot with Growl, and tell us the spell id it shows. We expect 2649 or one of 14916 to 14921.

   **Still open (2026-12-27):** the owner can check it on 2026-12-28 at the earliest. It blocks only T-06b7b.
6. **Which id the character has** (before T-06b5 and T-06b6; needs the game). Hover over Seal of Righteousness rank 1 in a Paladin's spellbook, and over the Druid's Feral Charge, with an addon that shows spell ids, or drag the spell to action slot 1 and type `/dump GetActionInfo(1)`. We expect 20154 or 21084, and 1238122 or 16979. The same goes for a Paladin's Summon Warhorse (13819 or 1279399), and for the Mage's Comprehend Scroll (we expect 1296017), which doesn't hold up T-06b2. Without an answer, that one entry stays out.

   **Answer for T-06b5: leave out Seal of Righteousness, with all its ranks, and Summon Warhorse for now,** because the ids couldn't be checked in the game. The question stays open for both, and for Comprehend Scroll. Both ids of each may be right: Summon Warhorse may depend on the race, and rank 1 of the seal on whether it was trained (21084 supersedes 20154, which comes automatically). So ask for the race, the level and the training too.

   **Answer for T-06b6 (2026-12-27): Feral Charge is 1238122.** It goes in the Feral Combat tab, by rule 7.

## 9. What only a person can check

- **T-06b1:** nothing, so no `manual-test` issue.
- **T-06b2 to b7:** one `manual-test` issue for each PR. The owner, or any player of the class, opens the spellbook and compares it with the list of names and top ranks in the issue. It doesn't hold up the merge, because entries can be added later. Questions 5 and 6 are different: those entries wait.

## 10. Unconfirmed

- **What `AcquireMethod` means** comes from another project's source, not from Blizzard. It fits every case we looked at. If a slice finds a spell with 3 that players do have, stop and correct section 2 first.
- **Whether everything in `SkillLineAbility` can be learned in the game today.** A spell may be prepared for later. The manual tests show it.
- **The export doesn't say its build.** Mixed builds can't be recognised in `SkillLineAbility`, because it normally names spells that `SpellName` lacks. An old copy would show as reported ranks.
- **The meaning of `0x40` and `0x80` in `Attributes`** is common knowledge about the format and fits our samples: Ruthless has the first, Attacking the second, Frostbolt neither.
- **Felfire (24530):** the Mage's Fire line has it with a description but without a class or rank. It stays out, on the PR's list.
- **Whether the slash commands in questions 5 and 6 work in Forever.** They weren't tried.
- **Line counts** of the data slices are estimates from the number of candidates.
