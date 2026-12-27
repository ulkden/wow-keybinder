# T-06d: game functions, raid markers and craftables

## 1. Goal, tier and split

The menu gets its last three sections: Craftables/Utility, Game Functions and Raid Markers. Three PRs, in this order:

| Task | What | Tier | Why this tier | Needs |
|---|---|---|---|---|
| T-06d1 | Game functions with their fixed numbers, and raid markers | **A** | It fixes numbers that links hold forever (N1), and adds them to `docs/link-format.md` | T-06c2 |
| T-06d2 | Craftables/Utility | B | Curated data only | T-06d1 |
| T-06d3 | The nine professions that open a window or fish | B | Curated data only | T-06d2, question 1 in section 9 |

**No change to `src/core/*.ts`, to the format's fields, or to the data script.** The script already takes the kinds `function` and `marker`. A trial with all entries of T-06d1 and T-06d2 gave no problem from `buildCatalog` or `checkLearned`.

T-06d1 comes to about 330 changed lines, a little over the aim. Over half are one-line rows of one list, and splitting that list would split the numbers that a reviewer has to compare. T-06d2 comes to about 200.

## 2. T-06d1: functions and markers

### Files

| File | Change |
|---|---|
| `tools/curation/functions.ts` | new: the list of bindings, and the section made from it |
| `tools/curation/functions.test.ts` | new: section 6 |
| `src/core/fixtures/function-numbers.json` | new: the frozen copy |
| `tools/curation/markers.ts` | new |
| `tools/curation/index.ts` | `functions` and `markers` after `gear`, in this order |
| `src/core/link-numbers.test.ts` | the key table is read from its own section only |
| `docs/link-format.md` | the table of function numbers |
| `src/data/` | generated: `functions.json`, `markers.json`, `menu.json` |
| `docs/data-sources.md`, `tools/curation/warlock.ts` | two small corrections, below |
| `docs/plans/README.md` | section 8 |

### Which bindings

Every binding that the game's own Key Bindings window shows, except the nine for raid markers: **266**.

- **The list and its order** come from `Interface/AddOns/Blizzard_FrameXML/Bindings_Camelot.xml` and, for the group finder, `Blizzard_GroupFinder_VanillaStyle/Bindings.xml`. Read in the public mirror [Gethe/wow-ui-source](https://github.com/Gethe/wow-ui-source), branch `forever`, commit `2b3f09328bec9bc7ccc08aa3a15090d0307d86ac`, build 1.60.1 (71619), the same build as our tables. That is somebody else's copy of Blizzard's files, not the owner's export (section 11).
- **The names** come from the owner's `GlobalStrings.csv`: the `TagText_lang` of `BINDING_NAME_<command>`. All 266 have one, and no two are the same. `GlobalStrings` can't give the list, because it also names bindings that Forever lacks, such as those for housing.
- **Out:** hidden and debug bindings, among them `TURNORACTION` and `CAMERAORSELECTORMOVE` (the left and right mouse button), the gamepad's, and those of features that Forever doesn't load. `RAIDTARGET1` to `RAIDTARGET8` and `RAIDTARGETNONE` have the kind `marker`, so they aren't functions too.

### The numbers

A function's number is our own. This table maps it to the client's **binding command**, the name that addons use too (`SetBinding`), because a command doesn't depend on the language as its name does.

- 0 is never used, so an empty field can't pass for a function.
- A new binding gets the next free number, 267, whatever its group. No number is changed or used again. If the game drops a binding, its number stays taken.
- The numbers follow the client's file, so that a reviewer can compare them. After this PR the order means nothing.
- **They are final with T-12a**, when the page first makes links. Until then the owner can still correct the list.

| From | Bindings, counting up |
|---|---|
| 1 | MOVEANDSTEER, MOVEFORWARD, MOVEBACKWARD, TURNLEFT, TURNRIGHT, STRAFELEFT, STRAFERIGHT, JUMP, SITORSTAND, TOGGLESHEATH, TOGGLEAUTORUN, STARTAUTORUN, STOPAUTORUN, PITCHUP, PITCHDOWN, TOGGLERUN, FOLLOWTARGET |
| 18 | OPENCHAT, OPENCHATSLASH, CHATPAGEUP, CHATPAGEDOWN, CHATBOTTOM, REPLY, REPLY2 |
| 25 | COMBATLOGPAGEUP, COMBATLOGPAGEDOWN, COMBATLOGBOTTOM, TOGGLE_VOICE_SELF_MUTE, TOGGLE_VOICE_SELF_DEAFEN, TOGGLE_VOICE_PUSH_TO_TALK, TEXT_TO_SPEECH_STOP |
| 32 | ACTIONBUTTON1 to ACTIONBUTTON12 |
| 44 | SHAPESHIFTBUTTON1 to SHAPESHIFTBUTTON10 |
| 54 | BONUSACTIONBUTTON1 to BONUSACTIONBUTTON10 |
| 64 | ACTIONPAGE1 to ACTIONPAGE6, PREVIOUSACTIONPAGE, NEXTACTIONPAGE, TOGGLEACTIONBARLOCK, TOGGLEAUTOSELFCAST |
| 74 | MULTIACTIONBAR1BUTTON1 to MULTIACTIONBAR1BUTTON12 |
| 86 | MULTIACTIONBAR2BUTTON1 to MULTIACTIONBAR2BUTTON12 |
| 98 | MULTIACTIONBAR3BUTTON1 to MULTIACTIONBAR3BUTTON12 |
| 110 | MULTIACTIONBAR4BUTTON1 to MULTIACTIONBAR4BUTTON12 |
| 122 | MULTIACTIONBAR5BUTTON1 to MULTIACTIONBAR5BUTTON12 |
| 134 | MULTIACTIONBAR6BUTTON1 to MULTIACTIONBAR6BUTTON12 |
| 146 | MULTIACTIONBAR7BUTTON1 to MULTIACTIONBAR7BUTTON12 |
| 158 | TARGETNEARESTENEMY, TARGETPREVIOUSENEMY, TARGETSCANENEMY, TARGETNEARESTFRIEND, TARGETPREVIOUSFRIEND, TARGETNEARESTENEMYPLAYER, TARGETPREVIOUSENEMYPLAYER, TARGETNEARESTFRIENDPLAYER, TARGETPREVIOUSFRIENDPLAYER |
| 167 | TARGETSELF, TARGETPARTYMEMBER1 to TARGETPARTYMEMBER4, TARGETPET, TARGETPARTYPET1 to TARGETPARTYPET4, TARGETLASTHOSTILE, TARGETLASTTARGET |
| 179 | NAMEPLATES, FRIENDNAMEPLATES, ALLNAMEPLATES, INTERACTMOUSEOVER, INTERACTTARGET, ASSISTTARGET, ATTACKTARGET, STARTATTACK, PETATTACK, FOCUSTARGET, TARGETFOCUS, TARGETMOUSEOVER, TARGETTALKER |
| 192 | TOGGLEGAMEMENU, TOGGLEBACKPACK, TOGGLEREAGENTBAG1, TOGGLEBAG1 to TOGGLEBAG4, OPENALLBAGS |
| 200 | TOGGLECHARACTER0, TOGGLECHARACTER2, TOGGLECURRENCY, TOGGLECHARACTER4, TOGGLESPELLBOOK, TOGGLEPROFESSIONBOOK, TOGGLELEGACYSYSTEM, TOGGLEPETBOOK, TOGGLETALENTS, TOGGLECOOLDOWNVIEWERSETTINGS, TOGGLEQUESTLOG, TOGGLEWORLDMAP, TOGGLEWORLDMAPSIZE, TOGGLEMINIMAP, TOGGLEBATTLEFIELDMINIMAP, TOGGLEWORLDSTATESCORES |
| 216 | TOGGLEGUILDTAB, TOGGLESOCIAL, TOGGLEFRIENDSTAB, TOGGLEWHOTAB, TOGGLECHATTAB, TOGGLERAIDTAB, TOGGLETEXTTOSPEECH, TOGGLECOLLECTIONS, TOGGLECOLLECTIONSMOUNTJOURNAL, TOGGLECOLLECTIONSPETJOURNAL, TOGGLECOLLECTIONSTOYBOX, TOGGLECOLLECTIONSWARDROBE |
| 228 | STOPCASTING, STOPATTACK, DISMOUNT, MINIMAPZOOMIN, MINIMAPZOOMOUT, TOGGLEMUSIC, TOGGLESOUND, MASTERVOLUMEUP, MASTERVOLUMEDOWN, TOGGLEUI, TOGGLEFPS, SCREENSHOT, ITEMCOMPARISONCYCLING, TOGGLEGRAPHICSSETTINGS, TOGGLESELFHIGHLIGHT, TOGGLEWINDOWED |
| 244 | NEXTVIEW, PREVVIEW, CAMERAZOOMIN, CAMERAZOOMOUT, SETVIEW1 to SETVIEW5, SAVEVIEW1 to SAVEVIEW5, RESETVIEW1 to RESETVIEW5, FLIPCAMERAYAW, CENTERCAMERA |
| 265 | VEHICLEEXIT, TOGGLEGROUPFINDER |

"X1 to X12" stands for all twelve. From 267 on, numbers are free.

### Design

- **`functions.ts` holds each binding once**, as `[number, command, name]`, in its group. The numbers are written out and not counted by place, so that a later binding can join its group with the number 267. A helper writes out rows like `ACTIONBUTTON1` to `ACTIONBUTTON12` from the first number, the count, the command and the name. It exports the flat list for the test, and the `Curation`.
- **The command isn't written to `src/data/`.** The page doesn't need it. Whoever reads a link outside the page has the table in `docs/link-format.md`.
- **The frozen copy** has one row for each function, `[number, command, name]`: all 266 written out, without "to". The name is in it because it is what the page shows for the number. Its note says that the numbers and commands are typed from this spec, that the names are those of `GlobalStrings`, and that nothing is made from the code. A name changes only if the game renames that same binding.
- **`docs/link-format.md`:** a new part `### Functions` after `### Games, classes and ids`, with the table above, the rules under "The numbers" in two or three sentences, and the sentence "None is assigned yet…" replaced by a pointer to it. It also says that `n` ↔ `RAIDTARGETn` for markers, and 0 ↔ `RAIDTARGETNONE`.
- **`link-numbers.test.ts`:** the pattern for keys runs over the whole page today, so the new table would break it. Limit it to the text between `### Keys` and `### Kinds`. While there, take the pattern from the ledger's nit, which also recognises a row with one key, and compare the modifiers' numbers with the sentence that starts "**Layer** is the sum".
- `/^(.*?)(\d+) to \1(\d+)$/` expands a range of functions. The one for keys fails on `MULTIACTIONBAR1BUTTON1`, because of its first digit.

### Groups

Section `functions`, "Game Functions". Groups have the client's names (`BINDING_HEADER_*`) and order. All entries of a group share an icon from an item in the tables:

| Group id | Name | Entries | Icon | Taken from the item |
|---|---|---|---|---|
| `movement-keys` | Movement Keys | 17 | 132539 | Tattered Cloth Boots 195 |
| `chat` | Chat | 14 | 133471 | A Dusty Unsent Letter 889 |
| `action-bar` | Action Bar | 42 | 133015 | Harvester Override Signalcaster 277132 |
| `action-bar-2` to `action-bar-8` | Action Bar 2 to Action Bar 8 | 12 each | 133015 | the same |
| `targeting` | Targeting | 34, and Attack | 134440 | Ornate Spyglass 5507 |
| `interface-panel` | Interface Panel | 37, with the group finder last | 133741 | Codex of Renew 1084 |
| `miscellaneous` | Miscellaneous | 16 | 134063 | Gyromechanic Gear 3084 |
| `camera` | Camera | 21 | 133884 | Murloc Eye 730 |
| `vehicle-controls` | Vehicle Controls | 1 | 132261 | Pinto Bridle 2414 |

**Attack** is the spell 6603, which T-06b left to this task: `{ kind: 'spell', name: 'Attack', ids: [6603], icon: 135274 }`, last in `targeting`. The tables give it 136235, "no icon". 135274 is the icon of the client's other Attack, 88163, and of Worn Shortsword 25. The binding Start Attack (186) is a function and stays one.

Section `markers`, "Raid Markers", with one group `markers`, "Raid Markers":

| Id | Name | Icon |
|---|---|---|
| 1 to 8 | Star, Circle, Diamond, Triangle, Moon, Square, Cross, Skull (`RAID_TARGET_1` to `_8`) | 137001 to 137008 |
| 0 | Clear Target Marker Icon (`BINDING_NAME_RAIDTARGETNONE`), last in the list | 135768 |

- 137001 to 137008 are `interface/targetingframe/ui-raidtargetingicon_1` to `_8`, by the file list of the installed wow.export. The owner's trial export of number 5 shows the moon, as it should.
- 135768 is the minus sign of the spell Negative Charge (28084). The buttons that the game itself uses for clearing are UI art, which N7 rules out.

**Neutral icons (N7, ADR 0003):** all of these are file ids in the data, like every other icon. T-13b's switch replaces them, and links never hold an icon, so each can change at any time.

### Two corrections from the review of T-06c2

- `docs/data-sources.md`, in the list "For the data script": a usable item can be in `Item` without a row in `ItemSparse`. It then has no name, and the script can't take it.
- `tools/curation/warlock.ts:74`: the comment "The stones that the spells above make" also covers Create Healthstone, whose stones are in Consumables. Say so.

## 3. T-06d2: Craftables/Utility

### Files

`tools/curation/utility.ts` (new), `tools/curation/index.ts` (`utility` between `gear` and `functions`, the brief's order), `src/data/` (generated), `docs/plans/README.md`.

### How items are chosen

A **candidate** is usable and has a recipe, as in section 3 of [the T-06c spec](T-06c-consumables-gear.md), isn't worn (`InventoryType` 0, 18 or 24), and isn't in `src/data/` yet. There are 519 names with 532 items.

Seven more come in by hand, because their recipe has a slightly different name:

| Item | Recipe |
|---|---|
| Ez-Thro Dynamite 6714, Ez-Thro Dynamite II 18588 | EZ-Thro Dynamite 8339, EZ-Thro Dynamite II 23069 |
| Gnomish Alarm-O-Bot 18645 | Alarm-O-Bot 23096 |
| Ultrasafe Transporter: Gadgetzan 18986 | Ultrasafe Transporter - Gadgetzan 23489 |
| Basic, Journeyman, Expert Campfire Kit 279981, 279961, 279974 | Basic, Journeyman, Expert Campfire 1229737, 1283400, 1291341. The use spells have these names |

A name with several items takes the one that isn't bound: Rough Sharpening Stone 2862 (not 287978), Elemental Sharpening Stone 18262 (not 287980), Lesser Wizard Oil 20746 (not 287979). The others are bound and need level 1, which is evidence rule 1 of T-06c.

### Groups

Section `utility`, "Craftables/Utility". Groups fold, so the section stays whole (the brief allows a split). Entries are in alphabetical order, except in Oils and Stones, which goes by kind and then by tier: Minor, Lesser, plain, Brilliant; and Rough, Coarse, Heavy, Solid, Dense, Elemental.

| Group id | Name | Entries |
|---|---|---|
| `professions` | Professions | 8 |
| `explosives` | Explosives | 41 |
| `gadgets` | Gadgets | 34 |
| `oils-stones` | Oils and Stones | 20 |
| `cures` | Cures | 11 |
| `camp` | Camp Features | 37 |

- **Professions** (spells): Bait and Tackle 1278067, Disenchant 13262, Find Fish 43308, Find Herbs 2383 and 8387, Find Minerals 2580 and 8388, Gardening 1278062, Smelting 2656, Tanning 1278068. Find Herbs and Find Minerals need `countRanks`: the game numbers only their second rank.
- **Explosives:** Arcane Bomb 16040, Big Bronze Bomb 4380, Big Iron Bomb 4394, Coarse Dynamite 4365, Dark Iron Bomb 16005, Dense Dynamite 18641, Explosive Sheep 4384, EZ-Thro Copper Bomb XL 260795, EZ-Thro Dark Bomb 260817, Ez-Thro Dynamite 6714, Ez-Thro Dynamite II 18588, EZ-Thro Grenade 260803, EZ-Thro Mana Bomb 260818, EZ-Thro Thorium Grenade 260816, Flash Bomb 4852, Goblin Land Mine 4395, Goblin Sapper Charge 10646, Heavy Dynamite 4378, Hi-Explosive Bomb 10562, Iron Grenade 4390, Large Copper Bomb 4370, Large Seaforium Charge 4398, Mithril Frag Bomb 10514, Portable Bronze Mortar 4403, Powerful Seaforium Charge 18594, Rough Copper Bomb 4360, Rough Dynamite 4358, SAF-T Bomb 260805, SAF-T Bronze Bomb 260797, SAF-T Clever Dynamite 260814, SAF-T Copper Bomb 260793, SAF-T Dynamite 260792, SAF-T Jumbo Dynamite 260798, Shafety Sheep 260800, Small Bronze Bomb 4374, Small Seaforium Charge 4367, Solid Dynamite 10507, The Big One 10586, Thorium Grenade 15993, Tru-Trigger Frag Bomb 260809, Unsanctified Grenade 284869.
- **Gadgets:** Advanced Target Dummy 4392, Arcanite Skeleton Key 15872, Centaur Banner Deployment Device 269900, Compact Critter Carrier 260807, Compact Harvest Reaper Kit 4391, Dimensional Ripper - Everlook 18984, Dimensional Transporter - Mt. Hyjal 260823, Discombobulator Ray 4388, Field Repair Bot 74A 18232, Flame Deflector 4376, Gnomish Alarm-O-Bot 18645, Golden Skeleton Key 15870, Harvester Override Signalcaster 277132, Heavy Leather Ball 18662, Hoof-Shaped Foot Pedal 269902, Ice Deflector 4386, Loot-A-Rang 260812, Masterwork Target Dummy 16023, Mechanical Repair Kit 11590, Mobile Alarm 10719, Ornate Spyglass 5507, SAF-T Teleport 260830, Salt Shaker 15846, Shredder Autosalvage Unit 210147, Silver Skeleton Key 15869, Snowmaster 9000 17716, Stealthman 52 260827, Steam Tonk Controller 22728, Target Dummy 4366, Truesilver Skeleton Key 15871, Ultralight Goblin Glider 260825, Ultrasafe Rechargeable Battery 260822, Ultrasafe Transporter: Gadgetzan 18986, World Enlarger 18660.
- **Oils and Stones:** Brilliant Mana Oil 20748, Brilliant Wizard Oil 20749, Coarse Sharpening Stone 2863, Coarse Weightstone 3240, Dense Sharpening Stone 12404, Dense Weightstone 12643, Elemental Sharpening Stone 18262, Frost Oil 3829, Heavy Sharpening Stone 2871, Heavy Weightstone 3241, Lesser Mana Oil 20747, Lesser Wizard Oil 20746, Minor Mana Oil 20745, Minor Wizard Oil 20744, Rough Sharpening Stone 2862, Rough Weightstone 3239, Shadow Oil 3824, Solid Sharpening Stone 7964, Solid Weightstone 7965, Wizard Oil 20750.
- **Cures:** Anti-Venom 6452, Clever Poultice 255717, Leather Tourniquet 255721, Potent Anti-Venom 255715, Powerful Anti-Venom 19440, Powerful Poultice 255719, Simple Poultice 255716, Strong Anti-Venom 6453, Superior Poultice 255718, Surgical Tourniquet 255722, Woolen Tourniquet 255720.
- **Camp Features:** Alchemy Laboratory 279990, Anarchist's Workbench 279989, Anvil 279988, Arcane Forge 279987, Arcane Salvager 279985, Basic Campfire Kit 279981, Camp Chair 279979, Camp Tent 279978, Cookie's Feast 279957, Enchanted Lute 279976, Expert Campfire Kit 279974, Fermenter 279970, Field Guide 279969, First Aid Kit 279968, Fish Bowl 279967, Fishing Hut 279966, Fishing Rack 279965, Greenhouse 279964, Incense Candle 279962, Iron Oven 279982, Journeyman Campfire Kit 279961, Lodestone 279960, Loom 279959, Mana Well 279956, Master Forge 279955, Molten Foundry 279952, Plague Doctor's Laboratory 279951, Reagent Bot 279950, Repair Bot 279949, Rock Garden 279948, Seed Hybridizer 279947, Sewing Machine 279945, Sharpening Wheel 279944, Spinning Wheel 279943, Tanning Rack 279941, Toxin Study 279940, Trapper's Workbench 279938.

### What is left out

383 of the 519 candidate names:

| What | Names | Why |
|---|---|---|
| Enchanting scrolls (Enchant …) | 178 | Used once on a piece of gear, never from a key |
| Other permanent changes to gear: scopes, armor kits, shield spikes, Iron Counterweight, Mithril Spurs, Steel Weapon Chain | 28 | The same |
| Food | 123 | Decided in T-06c |
| Fireworks, rockets, Firework Launcher | 29 | Decided in T-06c |
| Companions: Lifelike Mechanical Toad, Lil' Smoky, Pet Bombling, Tranquil Mechanical Yeti; and the lure Aquadynamic Fish Attractor | 5 | Decided in T-06c |
| Potions whose other id is in the menu | 11 | Decided in T-06c, section 6 |
| Lesser Arcane Elixir | 1 | T-06c: the id is unclear |
| Faction Banner 279972 (Horde), 279973 (Alliance) | 1 | Both ids are right, and the script takes one item for each name, as with the Insignias |
| Gordok Ogre Suit 18258, Gurubashi Mojo Madness 19931 | 2 | Quest items (`ClassID` 12), which T-06c rules out |
| Recipes only in the doubtful categories (`TradeSkillCategoryID` 2592, 2593, 2595 to 2598), besides nine enchanting scrolls counted above: Blackfathom Sharpening Stone 211845, Conductive Shield Coating 228980, Magnificent Trollshine 232611, Pop-Up Shrub 237023, Scroll of Spatial Mending 220792 | 5 | Probably leftovers of another version of the game |

Spells left out: the nine professions of T-06d3; Basic Campfire 818 (`AcquireMethod` 3: nobody learns it, and the kit replaced it); Bright Campfire 7359 (only in the old line Survival, so probably a leftover); Skinning, Herbalism and Mining, and Herb Gathering 1235236 and Mining 1235230, which nothing shows to be pressed; specialisations, recipes and riding skills.

### Items without a name

The script can't take an item that has no row in `ItemSparse`. The PR gives these counts of usable items that aren't worn and aren't recipes (`ClassID` 9):

| | Without a name | All |
|---|---|---|
| Together | 673 | 3,877 |
| of these, `ClassID` 0, already counted by T-06c | 434 | 2,092 |
| of these, the rest | 239 | 1,785 |

T-06c gave 435 of 2,094, because it also counted the two that are worn. Of the 673, 28 have a use spell with the name of a recipe. Outside the doubtful categories, two of those names belong to this task: 9-60 Battery Pack 274048, and Gordok Ogre Suit 227855 and 227856. The PR lists them as left out.

## 4. T-06d3: the nine professions

Cooking's eight ids, the ledger's question, are two whole sets. **Every profession has a second set**, among 1240927 to 1240930 and 1240943 to 1240988: the same names, skill lines and rank names, and `AcquireMethod` 0.

| | First set | Second set |
|---|---|---|
| Description | its own | `$@spelldesc` and the id of the first set |
| Icon | the profession's | 134071, the same as "Test Profession [DNT]"; only First Aid has its own |
| `NumSkillUps` | 1, except one rank of Engineering | 0 |

So the second set is probably an unfinished copy. **The tables don't prove which one players have**, so by the owner's standing decision the nine stay out until one id is seen in the game. Then a small PR adds them to `utility/professions` with `countRanks` (Apprentice to Artisan are ranks 1 to 4) and the other set in `leftOut`, with a comment:

| Profession | First set, recommended | Second set |
|---|---|---|
| Alchemy | 2259, 3101, 3464, 11611 | 1240943, 1240954, 1240965, 1240977 |
| Blacksmithing | 2018, 3100, 3538, 9785 | 1240944, 1240955, 1240966, 1240979 |
| Cooking | 2550, 3102, 3413, 18260 | 1240945, 1240956, 1240967, 1240980 |
| Enchanting | 7411, 7412, 7413, 13920 | 1240946, 1240957, 1240968, 1240981 |
| Engineering | 4036, 4037, 4038, 12656 | 1240947, 1240958, 1240969, 1240982 |
| First Aid | 3273, 3274, 7924, 10846 | 1240927, 1240928, 1240929, 1240930 |
| Fishing | 7620, 7731, 7732, 18248 | 1240948, 1240959, 1240970, 1240983 |
| Leatherworking | 2108, 3104, 3811, 10662 | 1240950, 1240961, 1240972, 1240985 |
| Tailoring | 3908, 3909, 3910, 12180 | 1240953, 1240964, 1240976, 1240988 |

## 5. Acceptance criteria

For T-06d1 and T-06d2:

1. `npm run data -- tools/raw/client/1.60.1.71619` exits 0 without a problem. A second run changes nothing.
2. The groups have the names, order and number of entries given here. Another number is explained in the PR.
3. Only the files named here change. No file in `src/core/` changes except the test and the new fixture, and nothing in `tools/` outside `tools/curation/`.
4. The files of the sections that already exist are the same in `src/data/`, byte for byte.
5. No raw table is in the PR. `./scripts/gate.sh` passes.

T-06d1:

6. The table in section 2, the frozen copy, `docs/link-format.md` and `functions.json` agree on all 266: number, command, and by the command the name.
7. **Compared again from the sources, by a script of the tester's own:** the visible bindings of the two files in the mirror, without the nine for raid markers, are exactly these 266, in this order; and each name in `functions.json` is the `TagText_lang` of `BINDING_NAME_<command>`.
8. Changing a number in the curation, leaving out a row there, or changing a number in the table of `docs/link-format.md` each makes a test fail. The same for a key, and for a modifier's number on that page.
9. Marker ids are 0 to 8 with the names and icons of section 2. The names of 1 to 8 are in the order that `docs/link-format.md` gives.
10. Reviewer 1 checks that each icon in "Groups" is that of the item named beside it.
11. The link fixtures (`link-v1.json`, `link-numbers.json`) are unchanged.
12. Both corrections are in.

T-06d2:

13. **Nothing is missing and nothing is extra:** the tester makes the candidate list again from section 3, without looking at the implementer's script. Every candidate is in the curation or in the table "What is left out".
14. Each of the seven items added by hand has the recipe named beside it.
15. Reviewer 1 checks every item with several ids, both uses of `countRanks`, and that no profession of T-06d3 is in.
16. The PR states the counts under "Items without a name".

T-06d3: 1 to 5; the ids are the set that a player saw; the other set is in `leftOut` with the reason; reviewer 1 checks all 36 ranks.

## 6. Tests

**Unit, T-06d1** (`tools/curation/functions.test.ts`):

- The curation's numbers, commands and names are exactly those of the frozen copy, in both directions, each number once.
- The same for the number and name of every `function` entry in the section `functions`, from which `src/data/functions.json` is made.
- The table in `docs/link-format.md`, read only from its section and with "to" expanded, has exactly the numbers and commands of the frozen copy.
- The names of markers 1 to 8 are those in the sentence of `docs/link-format.md`, and there is a 0.

**Unit, T-06d1** (`src/core/link-numbers.test.ts`): the changes in section 2.

**Unit, T-06d2 and T-06d3:** no new ones. `tools/data.test.ts` compares the committed files with the curation, and `tools/catalog.test.ts` covers wrong names, duplicates and missing icons.

**Property:** none, because no logic changes. The round trip in `src/core/link.test.ts` already covers the kinds `function` and `marker` with any id.

**Browser:** none. No page reads the data before T-08.

## 7. Out of scope

- The page's menu, search and icons (T-10a, T-10b, T-13a, T-13b), and the pets' abilities (T-06b7b).
- Exporting a layout to the game. The commands make it possible later.
- A rule for one name with several item ids (Insignias, Faction Banner), which is a tier A change to the script.
- Mounts, companions, food, quest items, and Hearthstone (question 3).

## 8. Ledger

T-06d1's PR:

1. T-06c2: `merged`, #34.
2. The row T-06d becomes T-06d1 (A, `in review`), T-06d2 (B, `todo`) and T-06d3 (B, `todo`), with the needs of section 1. T-10a and T-13a need T-06d2.
3. "Resume here" names T-06d2. T-06b7b and T-06d3 wait for the owner.
4. "Done when": "T-06d" becomes "T-06d1–d3", and "After T-06d" becomes "After T-06d2 … except the pets' if T-06b7b still waits and the nine professions if T-06d3 does". New line: "**T-06d1:** a test fails if a function's number changes, in the code or in the description."
5. Remove the nits "For T-06d: links hold the number of each game function…", "For the next change to the fixed numbers…" and "For T-06d: with Cooking's four ids…" (section 4 answers it).
6. New nit for T-09a and T-11a: all functions of a group share one icon, so a key needs more than the icon to tell Action Button 1 from Action Button 2.
7. New nit for T-12a: after it goes live the function numbers are final. The owner's comparison (section 10) should come first.
8. New nit for T-13a: the markers' icons are in `interface/targetingframe/`, not `interface/icons/`.

T-06d2's PR: T-06d1 `merged`, T-06d2 `in review`; "Resume here" names the next task; remove the nit "For T-06d, handed over by T-06c…"; add Faction Banner to the nit about the Insignias.

## 9. Questions for the owner

**All are chosen provisionally**, by the standing decision of 2026-12-27. None blocks T-06d1 or T-06d2.

| # | Question | Chosen provisionally | Why | What would settle it |
|---|---|---|---|---|
| 1 | Which set of ids do the professions have? | the nine stay out (T-06d3); recommended: the first set | Section 4 | Put Cooking in action slot 1, then `/dump GetActionInfo(1)`: 2550, 3102, 3413 or 18260, or else 1240945, 1240956, 1240967 or 1240980 |
| 2 | Is the list of 266 functions complete and right? | yes, from the public mirror | The only source found for which bindings Forever has | Comparing with the game's Key Bindings window, before T-12a |
| 3 | Hearthstone (6948)? | out; recommended: add it to Gadgets | Many players bind it, but it isn't crafted, and the brief doesn't name it. The id is clear | The owner's word; one line |
| 4 | All bindings, or only the useful ones? | all | The brief says "and other built-in bindings". Each has a clear home, and groups fold | The owner's word. A number stays taken, but an entry can go |
| 5 | One icon for each group of functions? | yes, items rather than abilities | The client has no icons for bindings, and an ability's icon could be taken for the ability | The look of the menu (T-10a) |
| 6 | The icon for clearing a marker? | 135768, a minus sign | N7 rules out the game's buttons | The owner's eye |
| 7 | Scopes, armor kits, spikes and enchanting scrolls? | out | Used once, never from a key | The owner's word |
| 8 | Leftovers of other versions (the last row of "What is left out")? | out | Their recipe category is doubtful | A player who can make one |
| 9 | Faction Banner? | out | One name, two right ids | The rule for the Insignias |
| 10 | Gordok Ogre Suit and Gurubashi Mojo Madness? | out | Quest items | The owner's word; both ids are clear |
| 11 | Gardening, Tanning, Bait and Tackle? | in | They come with the profession, aren't hidden, and have the same flags as Smelting. The ids are clear | A player who has the profession: is it in the spellbook? |
| 12 | Bright Campfire (7359)? | out | Probably a leftover | A player who has it |

## 10. What only a person can check

One `manual-test` issue for each PR. Neither holds up its merge, but T-06d1's should be done **before T-12a**.

- **T-06d1.** Expected: the menu's Game Functions are the ones in the game. Steps: open Options, Key Bindings, and go through each category beside the list in the issue. Checklist: every category is there; nothing is missing or extra; names are the same; Toggle Group Finder exists; raid markers 1 to 8 are in the order Star to Skull; Attack can be put on an action bar.
- **T-06d2.** Expected: the ids are those that players carry. Checklist: one bomb, one SAF-T or EZ-Thro item, one weapon oil, one sharpening stone, one poultice, one camp feature and one campfire kit, each with its id; do Gardening, Tanning and Bait and Tackle show in the spellbook; can Find Herbs reach rank 2; the id of Cooking (question 1). The issue names what was left out on purpose.

## 11. Unconfirmed

- **That Forever loads `Bindings_Camelot.xml`.** The mirror's `.toc` doesn't name a bindings file. The name `camelot` is what the same source uses for Forever elsewhere (`AllowLoadGameType camelot`). Settled by question 2. The implementer doesn't need to settle it.
- **That the mirror is a true copy.** The names fit the owner's own `GlobalStrings.csv` for all 266, which is good evidence but not proof. The same check settles it.
- **The marker icon ids** come from the file list that wow.export downloads, and only number 5 has been looked at. T-13a exports all eight.
- **Which item a recipe makes.** Matched by name, as in T-06c. The table `SpellEffect` would show it.
- **The line counts** are estimates from drafts. If a PR goes well over, it says so.
