# T-06c: consumables and gear

## 1. Goal, tier and split

The menu gets every consumable group of the brief, the gear that is used by pressing it, and the used items that only Rogues and Warlocks make. **Tier B**: curated data; no code changes.

| Task | What | Tier | Needs | Entries | Changed lines, about |
|---|---|---|---|---|---|
| **T-06c1** | Consumables: six groups | B | T-06a3 | 204 (201 new) | 280 |
| **T-06c2** | Gear: three groups. Poisons and the Warlock's stones, in the class sections | B | T-06c1 | 171 + 25 + 12 | 260 |

**The script needs no change.** A draft with all 412 entries went through `buildCatalog` and `checkLearned` without a problem. No icon was 136235 ("no icon"). The line counts come from that draft, formatted by Prettier.

## 2. Files

| Task | File | Change |
|---|---|---|
| c1 | `tools/curation/consumables.ts` | the six groups and their entries |
| c2 | `tools/curation/gear.ts` | new: section `gear`, "Gear" |
| c2 | `tools/curation/index.ts` | `gear` goes after `consumables` in `PARTS` |
| c2 | `tools/curation/rogue.ts`, `warlock.ts` | one more block each |
| both | `src/data/*.json` | written by `npm run data`, never by hand |
| both | `docs/plans/README.md` | section 9 |

### Groups

| Group | Name | Entries |
|---|---|---|
| `consumables/health` | Health Restoration | 34: 12 healing potions, 5 that restore health and mana, 5 healthstones, 12 bandages |
| `consumables/power` | Power Restoration | 14: 6 mana potions, 3 rage potions, 4 mana gems, Thistle Tea |
| `consumables/elixirs` | Elixirs | 70 |
| `consumables/potions` | Potions | 47 |
| `consumables/flasks` | Flasks | 9 |
| `consumables/world` | World | 30 |
| `gear/weapons` | Weapons | 10 |
| `gear/armor` | Armor (the client's spelling) | 32 |
| `gear/accessories` | Accessories | 129: 116 trinkets, 13 held in the off hand |
| `rogue/general` | exists | 25 poisons, after what is there |
| `warlock/demonology` | exists | 12 stones, in a block of their own after what is there |

**Order in a group:** families together, and in each family from the lowest tier to the highest. In Gear by name.

**Tags** only where an item also belongs under another group and its name doesn't say so: `mana` on the five that restore both, the four Mageblood elixirs, Demonic Rune and Dark Rune; `health` on the four Troll's Blood elixirs, Whipper Root Tuber and Windblossom Berries; `mana` and `health` on Elixir of Wicked Regeneration and Night Dragon's Breath; `energy` on Thistle Tea.

## 3. How items are chosen: both tasks

The implementer and the tester each find the candidates with a throwaway script of their own, outside the repo, from the tables in `tools/raw/client/1.60.1.71619`.

- **Usable:** `ItemXItemEffect` links the item to an `ItemEffect` with `TriggerType` 0. One link points to an effect that doesn't exist; skip it.
- **Has a recipe:** a spell with exactly the item's name has a row in `SkillLineAbility` in the line of a profession or in "Poisons", with an `AcquireMethod` other than 3 (3 means that nobody learns it). Another value, such as 0, doesn't prove that the recipe is live. Alchemy's `TradeSkillCategoryID` 2592 holds 15 recipes with 0, and 13 of them make nothing that exists (section 6). Other professions have similar categories: 2593 and 2595 to 2598. **For T-06c2:** a candidate whose recipe is in one of these six goes in by the usual rules, and the PR lists it for the owner. By a first check there is none.
- **Every tier is its own entry** (Minor, Lesser, Greater, II, III and so on), and all of them are listed: each has its own name and id, and a low-level player uses the low ones. "Show lower ranks" is for spells and doesn't hide them. The menu can hold an item name once, and one id for each entry.
- **Shared name:** if several items have the name, the entry goes in only when the tables single one out (section 6). Otherwise it stays out.
- **A clear id is enough.** The tables can't prove that a player can get an item. As in T-06b7a, an item that may be a leftover goes in if its rule holds, because an entry nobody has does no harm in a link. Doubts are listed for the owner.
- **Every candidate that stays out is in the PR with its reason;** similar ones can share a line.

## 4. T-06c1: which consumables

1. **Potions, elixirs, flasks and bandages:** `ClassID` 0 with `SubclassID` 1, 2, 3 or 7, usable, with a recipe. That gives 72 names of potions, 70 of elixirs (Lesser Arcane Elixir stays out, section 6), 9 flasks and 11 bandages. Players craft these kinds, so one without a recipe is doubtful and stays out.
2. **The same kinds in another subclass** (0/8), with an Alchemy or First Aid recipe: Dense Runecloth Bandage (232433), Elixir of Coalesced Regret (210708) and Oil of Immolation (8956, in Potions). Weapon oils, anti-venoms and camp features from those professions go to T-06d.
3. **Thistle Tea** (7676): a Cooking recipe, and it restores energy.
4. **What a class makes to restore health or mana:** the five healthstones and the four mana gems. The spells that make them are learned.
5. **World,** a fixed list, because the tables don't say what drops:
   - Demonic Rune 12662, Dark Rune 20520, Whipper Root Tuber 11951 (there already)
   - Night Dragon's Breath 11952, Windblossom Berries 11950, Winterfall Firewater 12820
   - the 24 scrolls Scroll of Agility, Intellect, Protection, Spirit, Stamina and Strength, each without a number and II to IV

**Which group:** by what the use spell's description in `Spell` says, not by the item's name.

| Restores | Group |
|---|---|
| health, or health and mana | Health Restoration |
| mana, rage or energy | Power Restoration |
| neither | Flasks, Elixirs or Potions, by subclass |

So the Discolored Healing Potions are in Health Restoration. The Mender's Potions are in Potions: they raise spell healing and restore nothing. Potion of Demon Slaying (9224), Potion of Predatory Senses (250327), Gift of Arthas (9088), Distilled Firewater (246948) and the Draughts are elixirs by subclass.

**Exception:** the nine elixirs that restore over time stay in Elixirs: four Mageblood, four Troll's Blood and Elixir of Wicked Regeneration. They are drunk ahead of a fight, like the other elixirs (section 10, question 12). Their tags find them under what they restore.

## 5. T-06c2: which gear and class items

**Gear** is what is worn or held: `InventoryType` other than 0, 18 (bag) and 24 (ammunition). Of the 301 usable ones, these stay out, in this order:

| Step | Out | Left |
|---|---|---|
| Name marks it: `Deprecated`, `TEST` or `Test `, `(DND)`, or it starts with `OLD` | 39 | 262 |
| `InventoryType` 28, relics: using one teaches a spell | 27 | 235 |
| `Bonding` 4, quest items | 5 | 230 |
| `RequiredLevel` above 60 | 2 | 228 |
| No recipe, and `OverallQualityID` below 2 | 7 | 221 |
| Shared name (section 6) | 51 | 170 |

Rune of Metamorphosis comes back from the last step, which makes 171. **Equip effects and procs don't count:** they aren't pressed.

**Group by slot:** Weapons 13, 17, 21, 26. Armor 1, 5, 6, 8, 10, 16, 20. Accessories 12 and 23.

**Engineering gadgets:** what is worn is Gear, such as Gnomish Death Ray and Goblin Rocket Boots. What isn't worn is for T-06d.

**Poisons:** usable items whose `AllowableClass` is 8 and that have a recipe in the line "Poisons": Crippling (2), Deadly (5), Instant (6), Mind-numbing (3), Wound (4), Atrophic, Numbing, Sebacious, Occult I and II. The spells that make them stay out, as T-06b4 decided.

**The Warlock's stones:** Minor, Lesser, plain, Greater and Major Soulstone (5232, 16892, 16893, 16895, 16896); Lesser, plain, Greater and Major Firestone (1254, 13699, 13700, 13701); plain, Greater and Major Spellstone (5522, 13602, 13603). Each is named in the description of a rank of Create Soulstone, Create Firestone or Create Spellstone that Warlocks learn.

## 6. Known cases: one name, several ids

| Name | In | Not | Evidence |
|---|---|---|---|
| Minor, Lesser Healing Potion | 118, 858 | 287966, 287967 | 1 |
| Greater Healing Potion | 1710 | 287977, 223914 | 1 |
| Superior, Major Healing Potion | 3928, 13446 | 288896, 223913 | 1 |
| Minor, Lesser, Superior Mana Potion | 2455, 3385, 13443 | 287968, 287969, 288897 | 1 |
| Free Action, Swiftness Potion | 5634, 2459 | 287976; 287975, 288898 | 1 |
| Invisibility Potion | 9172 | 217693 | 1; the other is a quest item |
| Minor, Lesser, plain, Greater, Major Healthstone | 5512, 5511, 5509, 5510, 9421 | 19004 to 19013 | 2 |
| Rune of Metamorphosis | 19340 | 210980 | The Druid's trinket. The other is for Warlocks and teaches a spell |
| Lesser Arcane Elixir | **out** | 217398, 250342 | 3. Probably 250342, but not proven |
| Insignia of the Alliance, of the Horde | **out** | 16 ids each | One per class, in two sets. An item can't have a `class` in the curation |
| Talisman of Arathor, Defiler's Talisman | **out** | 20071, 21117 to 21119; 20072, 21115, 21116, 21120 | One per level range |
| Atiesh, Greatstaff of the Guardian | **out** | 22589, 22630 to 22632 | Four with the same slot, level and use spell |
| Benediction, Anathema | **out** | 18608, 289296; 18609, 289297 | Two versions with different levels |
| Mirage Mirror | **out** | 277844, 278744 | Only the first can be used, but nothing says which one players have |
| Infernal Lasso | **out** | 219345, 220216 | The second is a quest item, and the first may be a leftover |

1. **Potions.** The chosen id isn't bound, stacks to 5 and needs the level that fits its tier. The others are bound, or need level 1 and stack to 20, or have a use spell of their own. *What this doesn't show:* which id the recipe makes. The table `SpellEffect` would.
2. **Healthstones.** The descriptions of the learned ranks of Create Healthstone refer to the use spells of the chosen ids (6262, 6263, 5720, 5723, 11732). Nothing learned refers to those of the others (23468 to 23477). There are two for each stone, and the talent Improved Healthstone has two ranks, so they are probably for Warlocks with that talent. *What this doesn't show:* that a Warlock with the talent gets another id. If so, the entry is right only without the talent.
3. **Lesser Arcane Elixir.** Two learned recipes have the name, in different categories of Alchemy (`TradeSkillCategoryID`).
   - Recipe 1250791 is in 2450, where all 62 recipes have an item of their name. It fits 250342: that id is in the new series (250327 to 250354) and needs level 25, like the other new Lesser elixirs.
   - Recipe 439960 is in 2592, with 14 others. Only it and Elixir of Coalesced Regret (426607) have an item of their name; the rest, such as Flask of the Old Gods, have none. So 217398 and Elixir of Coalesced Regret are probably leftovers.
   - *What this doesn't show:* which recipe makes which of the two ids. The match is by series and level, and `SpellEffect` would prove it. So Lesser Arcane Elixir waits for the owner, and Elixir of Coalesced Regret stays in provisionally.

## 7. Acceptance criteria

For each task:

1. `npm run data -- tools/raw/client/1.60.1.71619` exits 0 without a problem. A second run changes nothing.
2. The groups have the names and order of section 2, and the number of entries given there. Another number is explained in the PR.
3. **Nothing is missing and nothing is extra:** the tester makes the candidate list again from section 3 and section 4 or 5, without looking at the implementer's script. Every candidate is in the curation or in the PR's list with a reason.
4. Reviewer 1 checks every row of section 6 that belongs to the task against the tables.
5. No entry has a name marked as in section 5, and none is a row marked **out** in section 6.
6. Each entry is in the group that its use spell's description calls for, with the exception in section 4 (c1), or its slot (c2).
7. Tags are exactly those of section 2.
8. No raw table is in the PR. Its lists give names and ids only.
9. Only files of section 2 change. `./scripts/gate.sh` passes.

c2 only:

10. Existing entries of `rogue` and `warlock` keep their ids, groups and order in `src/data/`.

### Tests

- **Unit:** no new ones. `tools/data.test.ts` compares the committed files with the curation, and `tools/catalog.test.ts` covers duplicate names and ids, wrong names, missing icons and unknown groups.
- **Property:** none, because no logic changes.
- **Browser:** none. No page reads the data before T-08.

## 8. Out of scope

- `src/core/`, the link format, and any change to the script.
- For T-06d: weapon oils (including Frost Oil and Shadow Oil), sharpening stones and weightstones, bombs, dynamite and grenades, anti-venoms, keys, bots, camp features, and engineering gadgets that aren't worn.
- Food and drink, recipes, quest items, mounts, companions, fishing lures, fireworks, and holiday items that aren't worn.
- Icons (T-13a).

## 9. Ledger

T-06c1's PR:

1. T-06b7a: `merged`, #30.
2. The row T-06c becomes two rows, T-06c1 (`in review`, with its PR) and T-06c2 (`todo`), with the tier and needs of section 1. T-06d also needs T-06c2, so that "After T-06d the menu has every section" stays true.
3. "Resume here" names T-06c2. T-06b7b still waits for the owner.
4. "Done when": "T-06b2–b7b, T-06c, T-06d" becomes "T-06b2–b7b, T-06c1–c2, T-06d".
5. Remove the nit "For T-06c: an item name can be listed once…". Section 6 settles it.
6. The T-13a nit about 136235 also says: "T-13a doesn't need T-06b7b, so if the pets land after it, their icons must be exported again."
7. New nit for T-06d: the items that section 8 hands over, and that worn gadgets are in Gear.
8. New nit: the consumables left out for the owner (section 10, questions 3 to 5; Lesser Arcane Elixir), with a link here.

T-06c2's PR:

1. T-06c1: `merged`, with its PR. T-06c2: `in review`, with its PR.
2. "Resume here" names T-06d.
3. Remove the nit "For T-06c: the rogue's poisons are items that are used…".
4. New nit: the Insignias, Atiesh and the two Talismans need a rule for one name with several item ids. That is a tier A change to the script, and the owner decides it first.

## 10. Questions for the owner

**All of these are chosen provisionally.** The owner can't answer before 2026-12-28. Each can be changed later with a small PR, because links hold an item's id and not its group.

| # | Question | Chosen provisionally | Why |
|---|---|---|---|
| 1 | Where do poisons go? | `rogue/general`, beside Poisons | Only Rogues use them. Otherwise: Consumables, in a group of their own |
| 2 | And the Warlock's stones? | `warlock/demonology`, beside the spells that make them | They restore nothing, so no Consumables group fits |
| 3 | Food and drink (318 usable)? | out | The brief names no group for them, and they would swamp the rest |
| 4 | Consumables without a recipe? | out | The battleground bandages and draughts, Combat Healing and Mana Potion, the "Endless" elixirs and scrolls, and Noggenfogger Elixir. Most have one clear id, so they are easy to add |
| 5 | What else belongs in World? | only section 4's list | Left out: Juju (7), the Un'Goro crystals (6), the Zanza potions (3), R.O.I.D.S. and its four companions, Frozen Rune, Razorlash Root, Crystal Basilisk Spine, Magic Dust. The brief says "world drops", and the tables don't show where they come from |
| 6 | Potions that restore health and mana? | Health Restoration, tag `mana` | One home for each item; the tag finds it under mana |
| 7 | Worn engineering gadgets: Gear or Craftables? | Gear | The brief fits both. A slot is a rule that can be checked |
| 8 | Gear without a recipe, which may not be in the game? | in | 118 of the 171. Drops never have a recipe, and the id is clear |
| 9 | Healthstones: the plain ids? | in, with a check in the game | Section 6 |
| 10 | Insignias and other names with an id per class or level? | out | Needs a script change |
| 11 | The Mage's own scrolls (Imbue, Familiar and others)? | out | A new kind that the brief doesn't name |
| 12 | Elixirs that restore health or mana over time (nine)? | Elixirs | Section 4's exception. By the description alone they would be in Health or Power Restoration; the tags find them there |
| 13 | Elixir of Coalesced Regret, probably a leftover? | in | Section 6, evidence 3. The id is clear, and an entry nobody has does no harm in a link |
| 14 | Elixir of Sages (250338), perhaps a leftover? | in | It has the same effect text and level as Elixir of the Whale (250348). It isn't Elixir of the Sages (13447). Its id is clear, as in question 13 |

**Ids to look up:** Lesser Arcane Elixir (probably 250342, otherwise 217398; section 6), whether Elixir of Coalesced Regret (210708) and Elixir of Sages (250338) exist, the Insignia ids per class, one healthstone with and one without Improved Healthstone, Benediction and Anathema, Mirage Mirror, Infernal Lasso, Noggenfogger Elixir (8529 or 289081).

**One export would settle more:** `SpellEffect` shows which item a recipe or a Create spell makes. It isn't needed for these tasks.

## 11. What only a person can check

One `manual-test` issue for each PR. Neither holds up the merge.

- **T-06c1.** Expected: the menu's consumables have the ids that players carry. Steps: get the item, then read its id from an item link or a tooltip that shows ids. Checklist: one healing potion of a higher tier; Superior Mana, Swiftness and Free Action Potion; Lesser Arcane Elixir; a healthstone with and without Improved Healthstone; one new potion (Frenzy, Mender's or Spellblasting); one Discolored Healing Potion; Elixir of Coalesced Regret, does it exist? The issue names what was left out on purpose (questions 3 to 5 and 11).
- **T-06c2.** Expected: the listed gear can be used, and the poisons and stones have the ids that players carry. Checklist: an Insignia, with id and class; one engineering trinket; one new trinket (such as Everlook Pathcarver); Shawarmageddon, does it exist? A Rogue: Deadly Poison, and whether Atrophic, Numbing, Sebacious and Occult Poison can be learned. A Warlock: one soulstone. The issue names what was left out on purpose (question 10 and section 6).

## 12. Unconfirmed

- **Which item a recipe makes.** A recipe is matched by name only. Settled by `SpellEffect` or in the game.
- **Whether every item can be obtained,** above all the five poisons and the elixir named in section 11 and the newer gear without a recipe. Settled by players.
- **What the second and third healthstone ids are for.** Settled in the game.
- **The line counts** are from a draft. If T-06c1 goes well over 300 lines, its PR says so; the data isn't split further for that.
