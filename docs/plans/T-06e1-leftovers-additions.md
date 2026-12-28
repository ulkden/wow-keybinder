# T-06e1: leftovers out, and simple additions

## 1. Goal and tier

The menu loses 10 entries that are leftovers of other versions of the game, and gains 53 that players bind. [The owner's decisions](owner-decisions.md), "T-06e1", say which.

**Tier B:** curated data. No change to the script, `src/core/*.ts` (except a test), the menu's groups or the link format.

**One PR.** About 140 changed lines without generated data and this spec, so no split.

## 2. The entries

All ids are from the exports in `tools/raw/client/1.60.1.71619`: `ItemSparse` for the name, `ItemXItemEffect` and `ItemEffect` (`TriggerType` 0) for whether the item can be used, `Spell` for what it does. **Each of the 53 can be used, and all but two have a name that no other item has.** Those two are under Gear. So no id was chosen by guessing.

### Out: 10

| Group | Entries |
|---|---|
| `hunter/beast-mastery` | Aspect of the Falcon 469145, Aspect of the Viper 415423 |
| `hunter/survival` | Heart of the Lion 409580 |
| `rogue/general` | Atrophic Poison 217347, Numbing Poison 217346, Sebacious Poison 217345, Occult Poison I 226374, Occult Poison II 234444 |
| `consumables/elixirs` | Elixir of Coalesced Regret 210708 |
| `utility/gadgets` | Mobile Alarm 10719 |

Each has a single id, so the whole entry goes. Mind-numbing Poison (three entries) stays.

### In: Consumables, World, 25

`consumables/world` grows from 30 to 55. This order: what is there up to Night Dragon's Breath; Razorlash Root; Winterfall Firewater; then the rest of this table from top to bottom; then the 24 scrolls.

| What | Entries, in this order | What the use does |
|---|---|---|
| | Razorlash Root 17747 | restores health and mana |
| The seven Jujus | Juju Chill 12457, Ember 12455, Escape 12459, Flurry 12450, Guile 12458, Might 12460, Power 12451 | resistances, dodge, attack speed, Intellect, attack power, Strength |
| The six Un'Goro crystals | Crystal Charge 11566, Force 11563, Restore 11562, Spire 11567, Ward 11564, Yield 11565 | damage, Spirit, healing, damage shield, armor, less armor for an enemy |
| The three Zanza potions | Sheen of Zanza 20080, Spirit of Zanza 20079, Swiftness of Zanza 20081 | reflects spells, Spirit and Stamina, run speed |
| R.O.I.D.S. | R.O.I.D.S. 8410 | Strength for 60 minutes |
| Its four companions | Cerebral Cortex Compound 8423, Gizzard Gum 8424, Ground Scorpok Assay 8412, Lung Juice Cocktail 8411 | Intellect, Spirit, Agility, Stamina for 60 minutes |
| Single ones | Crystal Basilisk Spine 1703, Frozen Rune 22682, Magic Dust 2091 | resistances, absorbs fire damage, puts an enemy to sleep |

- The Jujus and the crystals are `ClassID` 12, as quest items are. T-06c left such items out by rule; the owner has now decided otherwise for these thirteen.
- The four power crystals (Blue 11184, Green 11185, Red 11186, Yellow 11188) can't be used, so they aren't the ones meant.
- The "Permanent" versions of the Zanza potions and of R.O.I.D.S. and its companions (23715, 23718, 23719, 23721, 23722, 23794 to 23796) have names of their own and stay out. The owner didn't name them.

### In: Consumables, 22 without a recipe

| Group | After | Entries, in this order |
|---|---|---|
| `health` (35 to 54) | Major Discolored Healing Potion | Combat Healing Potion 18839, Superior Healing Draught 17349, Major Healing Draught 17348 |
| `health` | Crystal Infused Bandage | the 16 battleground bandages below |
| `power` (15 to 18) | Major Mana Potion | Combat Mana Potion 18841, Superior Mana Draught 17352, Major Mana Draught 17351 |

| Bandages, in this order | Silk | Mageweave | Runecloth |
|---|---|---|---|
| Warsong Gulch … Bandage | 19068 | 19067 | 19066 |
| Arathi Basin … Bandage | 20067 | 20065 | 20066 |
| Defiler's … Bandage (Arathi Basin) | 20235 | 20232 | 20234 |
| Highlander's … Bandage (Arathi Basin) | 20244 | 20237 | 20243 |
| Darkspear Islands … Bandage | 272056 | 272057 | 272058 |
| Alterac Heavy Runecloth Bandage | | | 19307 |

These are the 16 that the PR of T-06c1 listed as "Bandages of the battlegrounds". Their use says "Usable only inside" the battleground, and for Alterac the item's own description does. Darkspear Islands is a battleground as well: it has a Mark of Honor (274895) and rations, like the others.

### In: Gear, 4, all in `gear/accessories` (129 to 133)

By name, as the group is sorted:

| Entry | After | Evidence |
|---|---|---|
| Carved Ogre Idol 23716 | Bouquet of Red Roses | a trinket; turns the player into an ogre |
| Infernal Lasso 219345 | Hyper-Radiant Flame Reflector | a trinket. 220216 has the same name, but is a quest item that isn't worn |
| Mirage Mirror 277844 | Minor Recombobulator | a trinket. 278744 has the same name, but can't be used |
| Perpetual Purple Firework 23714 | Parachute-Priest Pager | a trinket |

The owner named the ids of Infernal Lasso and Mirage Mirror, so nothing is open here.

### In: Craftables/Utility, 2

| Entry | Group | After | Evidence |
|---|---|---|---|
| Holy Hand Grenade of Alterac 284868 | `utility/explosives` (41 to 42) | Hi-Explosive Bomb | its use deals Holy damage. That of Unsanctified Grenade 284869 blesses the grenade |
| Hearthstone 6948 | `utility/gadgets` (34, less Mobile Alarm: 34) | Harvester Override Signalcaster | its use returns the player home |

"Beside Unsanctified Grenade" means the same group. That group is sorted by name, so the two aren't neighbours.

### Tags

By the rule of T-06c, only where an item also belongs under another group and its name doesn't say so: `['mana', 'health']` on Razorlash Root, as on Night Dragon's Breath, and `['health']` on Crystal Restore. None on the others. "roids" finds R.O.I.D.S. without a tag.

## 3. What happens to a removed id

- **A link that holds one still opens.** The key shows "?" and is called "unknown assignment", and encoding gives the same text again (N1). Tried with 469145 and 10719. No code changes for that.
- **No link is live yet.** The page makes links from T-12a on, so nobody has one of these ids in a link.
- **Nothing else uses the ten ids:** not `link-v1.json` (final, and unchanged here), no other fixture, test or sample layout.
- **The link format doesn't change.** A link holds the kind and the id, never a group, a place or an order.

**Recording it.** The script can't check it: `leftOut` is for a spell of the same name as an entry that is still there, and items have no such check. A new field would be a tier A change for little use. Instead:

1. A unit test (section 6) lists the ten ids. It fails if one comes back into the data.
2. A comment where each was says that leftovers are out, and points to `docs/plans/owner-decisions.md`.

## 4. Files

| File | Change |
|---|---|
| `tools/curation/consumables.ts`, `gear.ts`, `utility.ts`, `hunter.ts`, `rogue.ts` | the entries; comments, below |
| `src/data/consumables.json`, `gear.json`, `utility.json`, `hunter.json`, `rogue.json` | written by `npm run data` |
| `src/core/describe.test.ts` | one test, section 6 |
| `e2e/menu.spec.ts` | the size of Accessories, section 6 |
| `docs/plans/README.md` | section 8 |

**Comments in the curation**, a line or two each:

- `hunter.ts`, `rogue.ts` (at the poisons), `consumables.ts`, `utility.ts`: leftovers of other versions of the game are out, see the owner's decisions.
- `gear.ts:15-16` and `utility.ts:18-20` say which spec explains the choice. Add this one: four trinkets of Gear were left out by the rules of T-06c, and Hearthstone and Holy Hand Grenade of Alterac aren't crafted.
- `consumables.ts`: World and the entries without a recipe also come from this spec.

`countRanks` isn't used in any new entry; all 53 are items.

**Counts and budgets (N8).** No data file is part of the initial JavaScript, which stays at 30.8 KB gzipped. Consumables is the largest group of additions, 3.45 KB gzipped in all. The search test for 50 ms passes.

## 5. Acceptance criteria

1. `npm run data -- tools/raw/client/1.60.1.71619` exits 0 without a problem. A second run changes nothing.
2. The script's summary says: Hunter 61 entries, Rogue 60, Consumables 252, Gear 175, Craftables/Utility 152. The other sections are as before.
3. In `src/data/`, only the five files of section 4 change. `menu.json` and the other eleven are the same, byte for byte.
4. Compared with `main`, the data lacks exactly the ten entries under "Out" and has exactly the 53 others more, each with the id, name, group, place and tags of section 2. Every other entry is unchanged and in the same order. The tester checks this with a script of their own.
5. Reviewer 1 looks up all 53 ids in the tables again: the name, that the item can be used, and which other items have the name.
6. Nothing listed under "Stays out" or T-06e2 to T-06e4 in the owner's decisions is in the data, except what already was.
7. In the page: the Rogue's search for "numbing poison" gives only the three Mind-numbing Poisons, "roids" gives R.O.I.D.S., and "juju" gives seven results. Hearthstone goes on a key by click, by keyboard and by dragging, and the key says so.
8. `src/core/fixtures/` and `docs/link-format.md` are unchanged. Nothing in `tools/` changes outside `tools/curation/`, and nothing in `src/` outside `src/data/` and `describe.test.ts`.
9. The new unit test fails if any one of the ten entries is put back (tried with one of each kind).
10. Only the count in `e2e/menu.spec.ts` changes. No check there is removed or made weaker.
11. The comments and the ledger are as sections 4 and 8 say.
12. `./scripts/gate.sh` passes, and so do the browser tests in Chromium and Firefox. WebKit runs only in CI.

## 6. Tests

- **Unit:** one new test in `src/core/describe.test.ts`, after "keeps the macros of the menu in a link". For each of the ten ids, with its kind: `describe` gives the unknown assignment, and a layout with it on Q is the same after `encodeLink` and `decodeLink`. In a draft it passes with the new data and fails with the old `utility.json`.
- **Unit, already there:** `tools/data.test.ts` compares the files with the curation, and `src/core/search.test.ts` runs over the real data. Both passed with a draft.
- **Property:** none new, because no logic changes. `link.test.ts` covers any id.
- **Browser:** "arrow keys, Home and End move in one list" in `e2e/menu.spec.ts` counts the entries of Accessories: 129 becomes 133, and 128 and 127 follow. Use one constant for the last index, so that the next addition changes one line. In a draft it was the only browser test that failed on the new data, in Chromium and Firefox, and it passed with the new count.

No other test depends on the size of a group. "Fits with everything open" only asks for more than 900 rows.

## 7. Out of scope

- T-06e2 (the Mage's scrolls, the Moose Mounts), T-06e3 (Atiesh, the two Talismans, the Faction Banner) and T-06e4 (the Insignias and the spells and items that wait for ids).
- What the owner's decisions list under "Stays out".
- New groups. World now has 55 rows and can still be scanned, because the 24 scrolls are last.
- The four nits from PR #79 (section 8), and the icons (T-13a).
- Changes to older specs. Where they differ, the owner's decisions win.

## 8. Ledger

1. T-11c2: `merged`, #79. T-06e1: `in review`, with its PR.
2. "Resume here" names T-12a. The owner's order then reads: T-12a and T-12b come next, then T-11d and the rest. The other sentences stay.
3. New nits from review 2 of PR #79:
   - From T-11c2: `e2e/macro.spec.ts:393-404` ("the second click of a double click presses neither button") repeats the test at line 406. It can go.
   - From T-11c2: no test fails without `fitMacroName` (`src/ui/MacroDialog.svelte:37`). `encodeLink` applies it again, so the risk is small.
   - From T-11c2: nor does one with `close()` after `onname` (`src/ui/MacroDialog.svelte:36`).
   - From T-11c2, for the owner to judge: with the dialog opened from the search field, a held Escape closes it and then clears the search text. No layout is lost.
4. Notes that this task makes out of date:
   - "From T-06c1: Lesser Arcane Elixir…": remove the last sentence, "The owner has decided the rest: T-06e1, T-06e2; T-11c1 has food and water."
   - "From T-06d2 (issue #39)…": remove the last sentence, "For T-06e1: the use of Unsanctified Grenade…".
   - "For T-13a: the icons to export…": "T-06e1 to e4" becomes "T-06e2 to e4".
5. The lines "T-06e1–e4" under "Done when" and T-12a's "Needs" stay.

## 9. What only a person can check

One `manual-test` issue. It doesn't hold up the merge.

**Title:** Manual test: the new consumables, trinkets and Hearthstone have the ids that players carry (T-06e1)

**Expected:** these items can be used from the action bar, and have the ids that players carry. The tables show the ids, but not whether a player can get an item.

**Steps:** get the item, or find a player who has it. Read its id with an addon that shows item ids, or type `/dump GetItemInfoInstant("NAME")` with the name of an item in your bags; the first value is the id (not tried in Forever yet). Write down any other id.

**Checklist:**

- [ ] Hearthstone 6948
- [ ] One battleground bandage: which name and id does the quartermaster sell? Arathi Basin has three sets: Arathi Basin (20065 to 20067), Defiler's (20232, 20234, 20235) and Highlander's (20237, 20243, 20244). Is the first one still sold?
- [ ] Darkspear Islands: does the battleground exist, and its bandages 272056 to 272058?
- [ ] One draught: Superior or Major Healing 17349, 17348; Superior or Major Mana 17352, 17351
- [ ] Combat Healing Potion 18839 or Combat Mana Potion 18841
- [ ] One Juju 12450, 12451, 12455, 12457 to 12460, and one Un'Goro crystal 11562 to 11567
- [ ] One Zanza potion 20079 to 20081
- [ ] R.O.I.D.S. 8410, or Lung Juice Cocktail 8411, Ground Scorpok Assay 8412, Cerebral Cortex Compound 8423, Gizzard Gum 8424
- [ ] Frozen Rune 22682, Razorlash Root 17747, Crystal Basilisk Spine 1703 or Magic Dust 2091
- [ ] Holy Hand Grenade of Alterac 284868: blessing an Unsanctified Grenade 284869 gives it, and using it throws it
- [ ] Infernal Lasso 219345 and Mirage Mirror 277844: a trinket with this id exists
- [ ] Carved Ogre Idol 23716 or Perpetual Purple Firework 23714
- [ ] Nothing is missed among the ten that went out: Aspect of the Falcon, Aspect of the Viper, Heart of the Lion, Atrophic, Numbing, Sebacious and Occult Poison I and II, Elixir of Coalesced Regret, Mobile Alarm

**Left out on purpose, named in the issue:**

- The "Permanent" versions of the Zanza potions, of R.O.I.D.S. and of its companions.
- For good: Polymorph Turtle, Pig and Cow, Comprehend Scroll, Hydra Shot, Blackfathom Sharpening Stone, Conductive Shield Coating, Magnificent Trollshine, Pop-Up Shrub, Scroll of Spatial Mending, and the buttons that open a list of spells.
- Until a player confirms them: Reckless Swings, Haunt, Unstable Affliction, the "Endless" elixirs and scrolls, the Restored and Perishable potions, Potion of Poison Cleansing, Purification Potion, Benediction, Anathema, Lesser Arcane Elixir, Bright Campfire, 9-60 Battery Pack.
- In later tasks: the Mage's own scrolls, the Moose Mounts, Atiesh, the Talisman of Arathor, the Defiler's Talisman, the Faction Banner, the Insignias, Noggenfogger Elixir, Seal of Righteousness, Summon Warhorse, Divine Steed, Voice of Truth, Lava Burst, Binding Heal, Growl and Cooking.

**Older issues.** The orchestrator adds one comment to each, with a link to the new issue, saying which lines are settled:

| Issue | Settled by this task |
|---|---|
| #31 | the three Hunter spells are out |
| #33 | step 4 names items that are in now; Elixir of Coalesced Regret is out |
| #35 | the five poisons are out; Mirage Mirror and Infernal Lasso are in, with the ids to check |
| #39 | Mobile Alarm is out; Holy Hand Grenade of Alterac is in |

## 10. Unconfirmed

- **Whether players can get each item in Forever.** The tables don't show it. Settled by the issue; the implementer doesn't need to settle it.
- **That a blessed Unsanctified Grenade becomes the Holy Hand Grenade.** Inferred from the names and the two use spells. The entry is right either way, because the owner named the id.
- **The changed browser test in WebKit.** It wasn't run on this Mac. CI's `e2e` job settles it.
