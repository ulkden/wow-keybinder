# T-06e4: spells and items whose ids the owner confirmed

## 1. Goal, split and tier

The menu gets what the owner confirmed in the game, and loses six spells that can't be learned. The source is "T-06e4: everything else" in [the owner's decisions](owner-decisions.md).

| Task | What | Tier | Size without generated data |
|---|---|---|---|
| **T-06e4a** | All that the exported tables have: six new entries, six out, and Find Herbs' old rank. Two small rules in the script make that possible. Sections 2 to 8 | A: the data script changes | about 200 lines |
| **T-06e4b** | Three trinkets that the tables have no name for. Section 9 | A: the data script changes | about 120 lines |
| **T-06e4c** | What waits for the owner. Section 10 | B | not planned yet |

T-06e4b comes after T-06e4a, because both change `tools/catalog.ts`. **It also waits for the owner's yes:** `typedName` exempts three items from the check of their names, and whether that loosens a check is the owner's to say. Each is one PR. The entries alone would be tier B, but they need the rules, so they go together.

**The page doesn't change.** No component, token, control or link format does. Both rules are in the script, and the page already reads `alsoIds`.

## 2. T-06e4a: the entries

**In.** Ranks count from 1. Every list is alphabetical, apart from the elixirs, which go by strength.

| Group | Entry | Place |
|---|---|---|
| `warrior/fury` | Reckless Swings, `ids: [1329555]` | after Pummel |
| `paladin/holy` | Seal of Righteousness, section 5 | after Seal of Light |
| `paladin/general` | Summon Warhorse, `ids: [13819]`, `alsoIds: [1279399]` | last |
| `consumables/elixirs` | Lesser Arcane Elixir, `ids: [250342]`, `leftOut: [217398]` | after Minor Arcane Elixir |
| `gear/weapons` | Anathema, `ids: [18609]`, `leftOut: [289297]` | first |
| `gear/weapons` | Benediction, `ids: [18608]`, `leftOut: [289296]` | after Atiesh |

**Changed:** Find Herbs in `utility/professions` becomes `ids: [2383]`, `alsoIds: [8387]`, `icon: 133939` (section 4).

**Out.** The whole entry goes, and no `leftOut` takes its place:

| Group | Entries |
|---|---|
| `paladin/protection` | Hammer of the Righteous (407632) |
| `shaman/elemental` | Call of the Ancestors (66843), Call of the Elements (66842), Call of the Spirits (66844), Totemic Recall (36936) |
| `shaman/enhancement` | Totemic Call (437009) |

**Comments in the curation** say what tells the ids apart:

| Entry | What it says |
|---|---|
| Summon Warhorse | 13819 is the Alliance's, 1279399 the Undead's (issue #27) |
| Find Herbs | Rank 2 (8387) can't be reached (issue #39), but links from before T-06d3 have it. Its own icon is 134183 |
| Lesser Arcane Elixir | The other is probably a leftover. The owner confirmed this one (issue #33) |
| Anathema, Benediction | The others need only level 1. The owner confirmed these (issue #35) |
| Mirage Mirror (only the comment) | "The other can't be used" becomes: the other starts a quest |

No `tags` and no `short`. "RS" and "SW" are also the letters of other entries, such as Raptor Strike and Shield Wall, but of none in the same class section.

**Nothing to do for the other names in the owner's "Out" lists.** I searched `src/data/` for each. None is there, and the script asks for none of them: Divine Steed, Voice of Truth, Lava Burst, Binding Heal, Haunt, Unstable Affliction, Hydra Shot, Shadowstrike, Elixir of Coalesced Regret, Mobile Alarm, the three aspects, the five poisons, the buttons that open a list, the plain Insignias, and more Polymorph books.

Nor do Reckless Swings (1329554, 1337215) and Summon Warhorse (13820, 1279400) need a `leftOut`. Their namesakes have no row in `SkillLineAbility`, so the script refuses a `leftOut` for them as needless.

## 3. Rule 1: `alsoIds` for a spell without ranks

`alsoIds` are ids that the page knows in a link, while the menu doesn't offer them. Today only an item can have them. **From now on a spell can too, if it has one id in `ids` and no rank.**

| Question | Answer |
|---|---|
| What does a new assignment write? | The id in `ids`: 13819. The items' rule in `docs/data-sources.md` gives the lowest id if no level decides, and the page doesn't know the player's race |
| What does a link with 1279399 show? | "Summon Warhorse", with the same icon and short text |
| Does the search find it? | It finds one row, 13819. 1279399 is no row of its own |
| What happens on encoding again? | 1279399 stays 1279399, also after other edits (N1). Only choosing the spell from the menu again writes 13819 |
| And with a rank? | Refused. A rank has its own row, so an id that looks like the first would hide its rank |

**Still refused, as for items:** another name, another icon, an id that the tables lack, an id twice, and an id that another entry has. **And as for other spells:** an id that nobody learns, and a learned id of the name that is in none of the three lists.

| Option | Why not |
|---|---|
| **`alsoIds` for spells without ranks (chosen)** | The smallest: the data format, the page and the search stay as they are |
| Two rows, one for each side | Two rows with the same name, which the script refuses for good reason. Names of our own would differ from the game's |
| Both in `ids` | Those are ranks: the menu would show "Rank 1" and "Rank 2" |
| The id by race | The page doesn't ask for the race. T-10c may change that, and nothing here stands in its way |

An Undead Paladin's link therefore holds the Alliance's id. For the page that makes no difference. Someone who reads links for the game should also look for the name; `docs/link-format.md` says so for items already.

### In the code

- **`tools/catalog.ts`:** the check `only an item can have alsoIds` becomes: "only an item, or a spell without ranks, can have \`alsoIds\`". "Without ranks" means that no id in `ids` has a rank, whether from the table, `countRanks` or `rankByPlace`. So the check moves below the lines that work out the rows.
- **`tools/learned.ts`:** the learned check, the search for the entry's skill lines, and the list of ids that are dealt with (`listed`) all take `ids` and `alsoIds` together. Otherwise an `alsoIds` id is reported as missing, or a wrong one isn't noticed.
- **Its message for a missing id** becomes "the game also teaches this name, so add the id as a rank, or put it in \`alsoIds\` or \`leftOut\`". With a `class`, "with its \`class\`" still replaces "as a rank".
- **The comments** on `alsoIds` in `tools/catalog.ts` and `src/core/catalog.ts` say "items or spells", and that it also holds an id that left the menu.
- **Two nits on the lines that change:** `[...new Set(ids)]` in the learned check is needless, and no test holds `entry.kind === 'spell'` in `listed`.

## 4. What old links show

**Find Herbs rank 2 (8387) goes into `alsoIds`.** An old link then says "Find Herbs", without a rank, instead of "?". The menu still offers only 2383, as the owner wants.

The two ids have different icons, 133939 and 134183, which `alsoIds` refuses. The entry's own `icon` settles it: it stands for every id of the entry. This is how the script works today, and no check changes. The ledger has it as a nit ("turns off the icon check"). Here it is what we want, so the comment on `icon` should say it, and a test should hold it.

**The six spells show "?" in old links.** Keeping their names is out of scope:

| Option | What it means |
|---|---|
| **The placeholder (chosen)** | No code. It is the rule in `docs/data-sources.md` for an id without a successor, and N1 is kept: the id stays in the link |
| A hidden entry, which the page knows but the menu leaves out | A new field in the data and a filter for the menu and the search, about 40 lines with tests |

The six can't be learned in the game, so a key that has one does nothing, and "?" shows that there is something to replace. With Find Herbs it is different: the player has the spell, only under the other id. Links have been live since 2026-12-28, and the first release is still to come. The hidden entry can be added later, and the names come back then.

## 5. Seal of Righteousness

```ts
{
  kind: 'spell',
  name: 'Seal of Righteousness',
  ids: [20154, 21084, 20288, 20289, 20290, 20291, 20292, 20293],
  rankByPlace: [21084],
  leftOut: [20287],
}
```

| Rank | Id | Whose word |
|---|---|---|
| 1 | 20154 | The owner's, and the tables' |
| 2 | 21084 | **The owner's.** The tables call it rank 1 |
| 3 to 8 | 20288, 20289, 20290, 20291, 20292, 20293 | The tables'. Each is the only learned spell of its rank |
| none | 20287 | **Inference.** The tables call it rank 2, but the owner gives that place to 21084 |

**What supports leaving 20287 out:** the tables have nine learned ids of this name, but only the numbers 1 to 8. With 21084 as rank 2, no number is left for 20287. The owner also ticked "Its top rank should be 8" in issue #27, which fits.

**What it doesn't show:** whether players have 20287 as well. The tables list it as learned, like the ranks after it. The tick doesn't decide that, because 20293 is called rank 8 in the tables too, whatever comes before it. And in the tables 21084 replaces 20154, which would also fit two spells that are both called rank 1, with 20287 after them.

**So whether 20287 has a place is the owner's (section 10), and the comment in the curation says so.** If it gets one, the ranks after it move up by one in the menu. No link breaks: each keeps its id, and 20287 gets a name.

| Option | Why not |
|---|---|
| **Eight ranks, 20287 left out (chosen)** | Each id has the rank that the owner or the tables give it |
| Nine ranks, with 20287 as the third | Gives seven ids a rank that neither the owner nor the tables give |
| Only ranks 1 and 2 | The menu would offer a level 60 Paladin rank 2, although the tables settle the others |
| Leave the seal out | Against the owner's decision. The ids of all eight ranks are known |

### Rule 2: `rankByPlace`

The script takes the rank from the table, so it refuses 21084 in second place: "its ranks are 1, 1, 3, …". The new field lists the ids whose rank is their place in `ids`, although the table gives another.

- **Only for what the owner has decided,** with a comment that says where. The field's comment in `tools/catalog.ts` says this.
- **All other ids are checked as before.** The ranks must still count up from 1, and the name, the icon and the learned check still hold for 21084.
- **Refused:** an id that isn't in `ids`, or any kind but a spell: "only an id in the \`ids\` of a spell can be in \`rankByPlace\`".
- **Refused, with the game's tables only:** an id whose rank in the table is its place anyway: "its \`rankByPlace\` isn't needed". This belongs in `tools/learned.ts`, because CI builds its tables from `src/data/`, where 21084 has rank 2. So a patch that renumbers the seal gets noticed.
- `countRanks` stays as it is. It fills in a rank that is missing and never replaces one, and a test holds that.

## 6. T-06e4a: files

| File | Change |
|---|---|
| `tools/catalog.ts`, `tools/learned.ts` | The two rules |
| `tools/curation/` | `consumables.ts`, `gear.ts`, `paladin.ts`, `shaman.ts`, `utility.ts`, `warrior.ts`: section 2 |
| `src/data/` | Generated: the same six sections. `menu.json` stays as it is |
| `src/core/catalog.ts` | Only the comment on `alsoIds` |
| `tools/catalog.test.ts`, `tools/learned.test.ts`, `src/core/describe.test.ts`, `src/core/search.test.ts` | Section 8 |
| `docs/data-sources.md` | `alsoIds` for spells, `rankByPlace`, and that an id in `alsoIds` shows no placeholder |
| `docs/link-format.md` | The sentence on items that share a name also covers a spell with an id for each side |
| `docs/plans/README.md`, `docs/plans/owner-decisions.md` | Ledger |

No ADR: nothing here is hard to reverse. Which id is in `ids` can change later without harm to a link.

### Ledger

1. T-06d3's row: `merged`, [#106](https://github.com/ulkden/wow-keybinder/pull/106).
2. The row T-06e4 becomes three: T-06e4a (`in review`, its PR), T-06e4b (`todo`, needs T-06e4a and the owner's yes to `typedName`) and T-06e4c (`todo`, needs T-06e4b and the owner), with the tiers of section 1.
3. "Resume here": what T-06e4a added, next is T-08b and then the table's order, and T-06e4b and T-06e4c wait for the owner.
4. "Done when": "T-06e1–e4" becomes "T-06e1–e4c".
5. Remove these notes: every "For T-06e4", except the next two points; Mirage Mirror's comment; the entry's own `icon`; `[...new Set(ids)]`; the missing test for `entry.kind === 'spell'` in `tools/learned.ts`.
6. Noggenfogger Elixir's note becomes "For T-06e4c", and a new one beside it names 20287 and links to section 5.
7. The note about items without a row in `ItemSparse` says that T-06e4b adds three of them, and that Sang'thraze waits for its full name.
8. In the notes "For T-13a: the icons to export…" and "For T-14b: if T-06b7b…", T-06e4c takes the place of T-06e4. T-13a's also names T-06e4b until that is merged.
9. `owner-decisions.md`: "T-06d3's part is in, and the rest isn't yet" also names T-06e4a's part. Nothing else changes there.

**Leave T-09d3's row, T-17's row and the nits of #103 alone:** [#105](https://github.com/ulkden/wow-keybinder/pull/105) has them. Both change "Resume here", so the second to merge gets a small conflict.

## 7. T-06e4a: acceptance criteria

1. `npm run data -- tools/raw/client/1.60.1.71619` exits 0 without a problem, and a second run changes nothing. It prints these, and the other sections as on `main`:

   | Section | Entries | Ids |
   |---|---|---|
   | Warrior | 46 | 121 |
   | Paladin | 53 | 165 |
   | Shaman | 49 | 173 |
   | Consumables | 253 | 253 |
   | Gear | 180 | 180 |
   | Craftables/Utility | 157 | 161 |

2. The new and changed entries have the ids, lists, groups and places of sections 2 and 5. In `src/data/`, only those lines and the six removed ones differ, apart from a comma at the end of a neighbouring line.
3. The six spells are neither in `tools/curation/` nor in `src/data/`. Nor is any name of the "Out" lists in section 2, except in existing comments and tests.
4. A spell without ranks can have `alsoIds`. With any rank it is refused, and so is a function, marker or macro.
5. Each of these, tried on the real curation, makes the script exit 1, name the entry and the id, and change nothing:
   - Summon Warhorse without 1279399 anywhere
   - Summon Warhorse with 13820 as one more `alsoIds` id
   - Find Herbs without its `icon`
   - the seal without `rankByPlace`, or with 20288 or 20287 as one more id in it
   - the seal without its `leftOut`
6. A link with 1279399 shows "Summon Warhorse". Encoded again, also after an edit on another key, it still holds 1279399. The menu and the search offer one Summon Warhorse, and it writes 13819.
7. A link with 8387 shows "Find Herbs" without the note on unknown assignments, and keeps 8387. The menu and the search offer only 2383.
8. A link with one of the six spells shows the placeholder and keeps the id.
9. With "Show lower ranks" the menu has ranks 1 to 8 of Seal of Righteousness, with the ids of section 5 in that order. Without it, 20293.
10. No existing test is removed or checks less. Only the text of the two messages in section 3 changes.
11. Reviewer 1 looks up every id of sections 2 and 5 in the tables, also those in `alsoIds` and `leftOut`.
12. `src/ui/`, `src/theme/` and `e2e/` don't change, and `src/core/` only in the comment and its tests. No raw table is in the PR.
13. `./scripts/gate.sh` passes, and so does CI in all three browsers.

## 8. T-06e4a: tests

**Unit, `tools/catalog.test.ts`:**

- A spell without ranks with `alsoIds` is written like an item with them.
- An entry's own `icon` lets `alsoIds` hold an id with another icon.
- An id in `rankByPlace` gets the rank of its place.
- Refused: `alsoIds` on a spell with several ranks (the existing row, with the new text), on one with the single rank 1, and on a function; `rankByPlace` with an id outside `ids`, and on an item; ranks that still don't count up, with `rankByPlace` on another id.

**Unit, `tools/learned.test.ts`:**

- Accepted: a spell whose namesakes are in `alsoIds`.
- Refused: an `alsoIds` id that nobody learns; one that is in `leftOut` too; a needless `rankByPlace`. The test's tables have no ranks yet, so give one spell a rank.
- An item with the number of a missing spell, in the same group, doesn't hide that spell. This is the nit.

**Unit, `src/core/`:**

- `describe.test.ts`: the table of names with several ids gets a column for the kind, and rows for Summon Warhorse (13819, 1279399) and Find Herbs (2383, 8387). The six spells go into `REMOVED`, and its comment names both decisions.
- `search.test.ts`: "find herbs" gives the one row 2383, for every class and with lower ranks too. That table needs the kind as well.

**Property, `tools/catalog.test.ts`:** the generator of valid curations also makes spells without ranks that have `alsoIds`, all with one icon. Both properties then cover them, above all "gives the same files again from what the files hold", which is what CI relies on.

**Browser:** no new tests. Nothing in the page changes, and the unit tests cover names, links and search with the real data.

**Time:** the three "with everything open" tests get 3 more rows, 1,120 instead of 1,117. In WebKit in CI they have taken up to 27.2 s of their 30. If one times out, don't raise the limit and don't check less.

## 9. T-06e4b: items without a name in the tables

**This section isn't part of T-06e4a's PR, and waits for the owner's yes to `typedName` (section 1).**

The owner confirms four items that are in `Item` but not in `ItemSparse`, so the tables have their icon and no name. Three go in:

| Entry in `gear/accessories` | Id | Place | The name in our own export |
|---|---|---|---|
| Burst of Knowledge | 11832 | after Bouquet of Red Roses | the spell that it casts, 15646 |
| Diamond Flask | 20130 | after Defiler's Talisman | the effect of wearing it, 1318073 |
| Second Wind | 11819 | after Scrolls of Blinding Light | the spell that it casts, 15604 |

**Where the names come from:** the owner gave each with its id in issue #35, and the item's own spell has the same name. No third-party site is involved, so this fits ADR 0003 and `docs/data-sources.md`. The names of functions and markers are typed by hand too.

No `short`, like most entries that share their letters. But "BoK" is also Blessing of Kings, so for a Paladin two keys can look alike until there are icons.

**Sang'thraze (11086) waits (section 10).** The owner gave only this short name. Its partner is called "Jang'thraze the Protector", so the full one is probably longer, and the tables have it nowhere.

### The rule: `typedName`

`typedName: true` on an item says that the tables have no name for its ids, so the typed one stands. A comment says who confirmed it.

- **`tools/tables.ts`:** `readTables` also gives `unnamed`, the icon of each item that `Item` has and `ItemSparse` lacks. It works the icon out as for other items. The field is optional: tables built from `src/data/` have a name for everything.
- **`tools/catalog.ts`:** with `typedName`, an id that isn't in `item` is looked up in `unnamed`. Without it, nothing changes: such an id is still "the game has no such id". Refused on any other kind: "only an item can have \`typedName\`".
- **`tools/namesakes.ts`:** refused if the tables do have a name for the id: "its \`typedName\` isn't needed, because the table has a name". Only the game's tables can tell, so this check is here. After a patch that adds the name, the script asks to take the field out, and then checks the name.
- **What it can't tell:** whether the typed name is right, and whether another item without a name has the same one. The comment at the top of `tools/namesakes.ts` and `docs/data-sources.md` say today that the tables have every item of a name. Both get this exception, which settles the nit from T-06e3.

| Option | Why not |
|---|---|
| **A field on the entry (chosen)** | Every other entry is checked as before |
| Put items without a name into the same map, with an empty name | 12,610 items would get a worse message, and a cut `ItemSparse` would be noticed less clearly |
| Take the name from the item's spell | An item and its spell often have different names, as with Sang'thraze |
| Another table of the game, such as `ItemSearchName` | Unconfirmed: nobody has looked whether Forever has it, or whether it has these names. It needs an export by the owner |

### Files

`tools/tables.ts`, `tools/catalog.ts`, `tools/namesakes.ts` and their three tests; `tools/curation/gear.ts`; `src/data/gear.json` (generated); `e2e/menu.spec.ts`; `docs/data-sources.md` (also its line "the script can't take it"); the ledger and `owner-decisions.md`, in the same way as in section 6.

### Acceptance criteria

1. Criterion 1 of section 7 holds, with "Gear: entries 183, ids 183". In `src/data/`, only three lines in `gear.json` are new.
2. The three entries have the ids and places above, and the icons 133282 (Burst of Knowledge), 132788 (Diamond Flask) and 133439 (Second Wind).
3. Each of these, tried on the real curation, makes the script exit 1 and change nothing: Diamond Flask without `typedName`; `typedName` on Carved Ogre Idol, which has a name; `typedName` with an id that `Item` lacks.
4. A cut `ItemSparse` is reported as before: that test doesn't change.
5. No other entry has `typedName`. Reviewer 1 compares the three names and ids with issue #35, and with the tables.
6. Criteria 10, 12 and 13 of section 7 hold, except for the one number in `e2e/menu.spec.ts`.

### Tests

- **Unit, `tools/tables.test.ts`:** the expected tables also have `unnamed`, with item 27 and its icon. Add an item without a name whose icon comes from its appearance.
- **Unit, `tools/catalog.test.ts`:** accepted with an icon from `unnamed`; refused on a spell, for an id in neither map, and without the field.
- **Unit, `tools/namesakes.test.ts`:** a needless `typedName`.
- **Property:** no new one. `tools/data.test.ts` holds the round trip for the three real entries.
- **Browser:** in `e2e/menu.spec.ts`, `last` in "arrow keys, Home and End move in one list" goes from 134 to 137, because Accessories then has 138 rows. The "with everything open" tests get 3 more rows, 1,123.

## 10. T-06e4c: what waits for the owner

None of this holds up T-06e4a or T-06e4b.

| Question | If yes, or once known |
|---|---|
| Is 20287 a rank of Seal of Righteousness, next to 20154 and 21084? | It goes into `ids` in its place, and the ranks after it move up (section 5) |
| What is the full name of Sang'thraze (11086)? | It goes into `gear/weapons` with `typedName` |
| Which id does Noggenfogger Elixir have, 8529 or 289081? | It goes into `consumables`, and the other id into `leftOut`. Its planner picks the group |

## 11. Out of scope

- All of section 10.
- Names for the six spells in old links (section 4).
- Short texts for entries with the same letters, and the other nits from T-06e3: an id twice in `leftOut`, and the missing test for `isMeant`.
- Summon Warhorse by the player's race (T-10c), icons (T-13a), faster browser tests, and the older specs.

## 12. What only a person can check

One `manual-test` issue, with T-06e4a's PR. It doesn't hold up the merge.

**Title:** Manual test: Seal of Righteousness, and what T-06e4 still needs

**Expected:** the seal has eight ranks. 20154 is rank 1, 21084 rank 2, and 20288 to 20293 are ranks 3 to 8. 20287 isn't one of them.

**Steps:** on a Paladin, open the spellbook with all ranks shown. Put a rank in action slot 1 and type `/dump GetActionInfo(1)`. For the two items, a tooltip or an item link is enough.

**Checklist:**

- [ ] How many ranks of Seal of Righteousness are there, and which number does each show? Any level above the first ranks helps
- [ ] The id of the rank right after 21084: is it 20288, or 20287?
- [ ] At level 60: the top rank is 20293
- [ ] The exact name of Sang'thraze (11086), as its tooltip has it
- [ ] The id of Noggenfogger Elixir: 8529 or 289081?
- [ ] In the page: [this link](https://www.bindon.click/#BBIFFOHAww) has the old rank 2 of Find Herbs on Q. The key says "FH"
- [ ] In the page: [this link](https://www.bindon.click/#BBHFFOIEEg) has Totemic Recall on Q, which has left the menu. The key shows "?". Is that fine?

**Comments on older issues,** each with a link to the new one:

| Issue | What it says |
|---|---|
| #25 | Reckless Swings is in |
| #27 | Summon Warhorse and the seal are in, and the six spells are out. 20287 is the open question |
| #33 | Lesser Arcane Elixir is in |
| #35 | Benediction and Anathema are in. With T-06e4b's PR: so are the three trinkets |
| #107 | Its last box is settled: a link with the old rank 2 says "Find Herbs" again |

T-06e4b needs no issue of its own, because the owner has confirmed the three in the game.

## 13. Unconfirmed

- **Where 20287 belongs,** and what the tick about rank 8 meant. Settled by section 12.
- **That the three trinkets' names are spelt exactly like their spells'.** The owner wrote them the same way. A tooltip settles it.
- **That `/dump GetActionInfo(1)` works in Forever.** The older issues say that nobody has tried it there. An addon that shows ids in tooltips does as well.
- **The time of the "with everything open" tests in WebKit.** Only CI shows it.

**Tried in a copy of the repo, outside it:** a draft of both parts gives the numbers of sections 7 and 9, and the script refuses the cases of criterion 5 and of criterion 3 in section 9. Not drafted: the new text for a missing id (section 3), the new tests and the documents. Of the 807 unit tests, one fails with T-06e4a's draft, because of the new text about `alsoIds`. With T-06e4b's, the two in `tools/tables.test.ts` that compare whole tables fail too, until they expect `unnamed`. No browser test was run.
