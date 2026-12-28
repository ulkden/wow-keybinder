# Task ledger

One row is one PR, in this order. Tiers follow `CLAUDE.md`. Status: `todo`, `planning`, `in progress`, `in review`, `merged`. A split row can be split again by its planner.

**Resume here:** T-11a. Read [the owner's decisions](owner-decisions.md) of 2026-12-27 before planning a task: where they differ from an older spec, they win. Waiting for ids from the game: T-06b7b (question 5 of the T-06b spec), T-06d3 (question 1 of the T-06d spec) and T-06e4. T-10c waits for [issue #65](https://github.com/ulkden/wow-keybinder/issues/65). The supervisor (`scripts/orchestrate.sh`) takes over from here.

| ID | Task | Tier | Needs | Status | PR |
|---|---|---|---|---|---|
| T-01 | App scaffold and `scripts/gate.sh` (guardrail) | C | – | merged | [#1](https://github.com/ulkden/wow-keybinder/pull/1) |
| T-02 | CI, branch protection, live placeholder page (guardrail) | C | T-01 | merged | [#2](https://github.com/ulkden/wow-keybinder/pull/2) |
| T-03 | Spike: data source, icon source, modifier limits, longest link | C | T-02 | merged | [#7](https://github.com/ulkden/wow-keybinder/pull/7) |
| T-04a | Core model: keys, modifiers, bindables, assign, swap, clear, undo | B | T-02 | merged | [#8](https://github.com/ulkden/wow-keybinder/pull/8) |
| T-04b | Key geometry: where each key sits on the drawn keyboard | B | T-04a | merged | [#9](https://github.com/ulkden/wow-keybinder/pull/9) |
| T-05a | Class in the layout, fixed numbers for links, and the nits from T-04a | A | T-04a | merged | [#10](https://github.com/ulkden/wow-keybinder/pull/10) |
| T-05b | Link format: its description, fixtures and ADR, and a place in the layout for what the page doesn't know | A | T-05a | merged | [#12](https://github.com/ulkden/wow-keybinder/pull/12) |
| T-05c | Link format: encode and decode | A | T-05b | merged | [#13](https://github.com/ulkden/wow-keybinder/pull/13) |
| T-06a1 | Read the exported tables: name, rank and icon of every spell and item | A | T-03, T-05b | merged | [#14](https://github.com/ulkden/wow-keybinder/pull/14) |
| T-06a2 | The curation's format, its validation, and the text of the data files | A | T-06a1 | merged | [#15](https://github.com/ulkden/wow-keybinder/pull/15) |
| T-06a3 | The script, the first real entries, and the check in CI | A | T-06a2 | merged | [#16](https://github.com/ulkden/wow-keybinder/pull/16) |
| T-06b1 | The script checks each spell against the game's list of who learns what | A | T-06a3 | merged | [#18](https://github.com/ulkden/wow-keybinder/pull/18) |
| T-06b2 | Data: Mage | B | T-06b1 | merged | [#19](https://github.com/ulkden/wow-keybinder/pull/19) |
| T-06b3a | The data script allows an entry for one class, and a spell in two groups | A | T-06b1 | merged | [#21](https://github.com/ulkden/wow-keybinder/pull/21) |
| T-06b3b | Data: racials | B | T-06b3a | merged | [#22](https://github.com/ulkden/wow-keybinder/pull/22) |
| T-06b4 | Data: Warrior and Rogue | B | T-06b2 | merged | [#24](https://github.com/ulkden/wow-keybinder/pull/24) |
| T-06b5 | Data: Paladin and Shaman | B | T-06b2 | merged | [#26](https://github.com/ulkden/wow-keybinder/pull/26) |
| T-06b6 | Data: Priest and Druid | B | T-06b2 | merged | [#28](https://github.com/ulkden/wow-keybinder/pull/28) |
| T-06b7a | Data: Hunter and Warlock, without their pets | B | T-06b2 | merged | [#30](https://github.com/ulkden/wow-keybinder/pull/30) |
| T-06b7b | Data: the abilities of the Hunter's and the Warlock's pets | B | T-06b7a, question 5 of the T-06b spec | todo | |
| T-06c1 | Data: consumables | B | T-06a3 | merged | [#32](https://github.com/ulkden/wow-keybinder/pull/32) |
| T-06c2 | Data: gear, the Rogue's poisons and the Warlock's stones | B | T-06c1 | merged | [#34](https://github.com/ulkden/wow-keybinder/pull/34) |
| T-06d1 | Data: game functions with their fixed numbers, and raid markers | A | T-06c2 | merged | [#36](https://github.com/ulkden/wow-keybinder/pull/36) |
| T-06d2 | Data: craftables/utility | B | T-06d1 | merged | [#38](https://github.com/ulkden/wow-keybinder/pull/38) |
| T-06d3 | Data: the nine professions that open a window or fish | B | T-06d2, question 1 of the T-06d spec | todo | |
| T-07a | Theme tokens and contrast tests | B | T-02 | merged | [#40](https://github.com/ulkden/wow-keybinder/pull/40) |
| T-07b1 | Token scan gaps, and button and slot styles | B | T-07a | merged | [#41](https://github.com/ulkden/wow-keybinder/pull/41) |
| T-07b2 | Panel, dialog, menu row, input field and `h2` styles | B | T-07b1 | merged | [#42](https://github.com/ulkden/wow-keybinder/pull/42) |
| T-08 | Class page and non-affiliation notice | B | T-06b7a, T-07b2 | merged | [#43](https://github.com/ulkden/wow-keybinder/pull/43) |
| T-09a1 | Key names, and the next key in a direction | B | T-04b | merged | [#45](https://github.com/ulkden/wow-keybinder/pull/45) |
| T-09a2 | Keyboard on the page | B | T-09a1, T-07b1 | merged | [#46](https://github.com/ulkden/wow-keybinder/pull/46) |
| T-09a3a | What an assignment is called, and its short text | B | T-09a2, T-06d2 | merged | [#48](https://github.com/ulkden/wow-keybinder/pull/48) |
| T-09a3b | Assigned keys on the page, and loading the data | B | T-09a3a | merged | [#49](https://github.com/ulkden/wow-keybinder/pull/49) |
| T-09b1 | Modifier buttons and layers | B | T-03, T-09a2 | merged | [#52](https://github.com/ulkden/wow-keybinder/pull/52) |
| T-09c1 | Mouse row in core, and room for it | B | T-09b1 | merged | [#53](https://github.com/ulkden/wow-keybinder/pull/53) |
| T-09c2 | Mouse button row on the page | B | T-09c1 | merged | [#54](https://github.com/ulkden/wow-keybinder/pull/54) |
| T-09b2 | Marks on combinations that a system takes | B | T-09b1, T-09c2 | merged | [#56](https://github.com/ulkden/wow-keybinder/pull/56) |
| T-10a1 | Data for the menu, and a message when it doesn't load | B | T-06d2 | merged | [#59](https://github.com/ulkden/wow-keybinder/pull/59) |
| T-10a2 | Bindables menu with folding and lower ranks | B | T-10a1, T-07b2 | merged | [#60](https://github.com/ulkden/wow-keybinder/pull/60) |
| T-10b1 | Fuzzy search in core | B | T-10a2 | merged | [#62](https://github.com/ulkden/wow-keybinder/pull/62) |
| T-10b2 | Search field in the menu | B | T-10b1 | merged | [#63](https://github.com/ulkden/wow-keybinder/pull/63) |
| T-11a | Assign by click and keyboard | B | T-09a3b, T-09c2, T-10a2 | todo | |
| T-11b | Drag and drop | B | T-11a | todo | |
| T-11c | Macro/Generic name dialog | B | T-11a | todo | |
| T-11d | Faded assignments of the plain key, and a note on hidden ones | B | T-11a | todo | |
| T-06e1 | Data: leftovers out, and simple additions | B | T-06d2 | todo | |
| T-06e2 | Data: the Mage's scrolls and the Moose Mounts | B | T-06e1 | todo | |
| T-06e3 | Data: items with several right ids under one name | A | T-06e1 | todo | |
| T-06e4 | Data: the Insignias, and spells and items whose ids wait for the game | A | T-06e3, ids from the game | todo | |
| T-09d | Windows/Mac switch, and the middle mouse button's label | B | T-09b2, T-09c2 | todo | |
| T-08b | Class names in class colours | B | T-07a, T-08 | todo | |
| T-10c | Racials only for the races that the class can be | B | T-10a2, issue #65 | todo | |
| T-12a | Layout in the page address | A | T-05c, T-11a, T-06e1 | todo | |
| T-12b | Copy link button, reminder and length warning | B | T-12a | todo | |
| T-13a | Icon sheets | B | T-03, T-06d2 | todo | |
| T-13b | Neutral icon set and its switch | B | T-13a | todo | |
| T-14a | Phone view | B | T-12a | todo | |
| T-14c | Polish: font, links, problem reports, privacy policy, notice | B | T-14a, the Discord address | todo | |
| T-14b | Accessibility and performance pass, manual tests, first release | B | all | todo | |

## Done when

Each spec turns these into numbered criteria.

- **T-01:** a placeholder page builds with relative paths. Types, lint, format, one unit test and the bundle budget run from `scripts/gate.sh`, beside the guard and orchestrator tests. A deliberate failure in each makes the gate fail.
- **T-02:** `docs/ci.md` is true. A PR with a failing check can't merge, and the placeholder is live, with a content security policy tag (ADR 0002) that the browser tests run under.
- **T-03:** a short report in `docs/` answers: may we use wago.tools, or do we read the installed client; how to get icon images; which modifier combinations WoW, Windows and macOS block; whether a 1,900-character link stays clickable in Discord. The last two are manual-test issues for the owner. Updates ADR 0003.
- **T-04a:** there are four modifiers (Shift, Ctrl, Alt, Command), so 16 layers. All edits are pure functions with undo, and property tests show that no sequence of edits loses or duplicates an assignment. Lowering the mouse count and raising it again restores what was hidden.
- **T-04b:** key geometry is separate from key identity.
- **T-05a:** the layout holds the class, and a test fails if a key, modifier, kind or class number changes.
- **T-05b:** a Lua reader written from the description alone reads every fixture. The layout has a place for everything a link can hold, known or not. Real lengths replace the estimates in ADR 0004.
- **T-05c:** round trips hold for random layouts, with unknown parts too. Random and hostile input never throws or hangs.
- **T-06a1:** every spell and item in the exports has its name, rank and icon, or a clear "none".
- **T-06a2:** validation catches duplicate ids, missing icons, unknown categories and items with two homes.
- **T-06a3:** the script gives the same output for the same input, and CI fails when `src/data/` isn't what the curation gives.
- **T-06b1:** the script reports a spell that nobody in its section learns, and a missing rank.
- **T-06b3a:** the script accepts one name with an id for each class, and a spell in two groups named on purpose. Any other duplicate is still reported.
- **T-06b2–b7b, T-06c1–c2, T-06d1–d3:** the script runs without a problem, and running it again changes nothing. Unclear categories have the owner's answer first. After T-06d2 the menu has every section and group of the brief, except the pets' if T-06b7b still waits and the nine professions if T-06d3 does.
- **T-06d1:** a test fails if a function's number changes, in the code or in the description, or if its name changes in the code.
- **T-07a–b:** every token pair passes its contrast test, and each control has default, hover, focus, selected and disabled states.
- **T-08:** a class is chosen by click or keyboard, and the notice is visible.
- **T-09a–c:** each key is a named button; arrow keys move between keys; the 16 layers and the mouse count behave as the brief says.
- **T-09a3a–b:** a key's name says what is assigned to it. Whatever the page doesn't know shows a placeholder and stays in the layout.
- **T-09b2:** a combination that the game refuses or a system takes is marked with the system's name, and can still be assigned.
- **T-10a1–b2:** categories fold, ranks toggle, and search answers within 50 ms on the full data.
- **T-11a–c:** all three ways of assigning give the same result, a cancelled drag changes nothing, and a drag redraws only the keys involved.
- **T-12a–b:** a refresh restores the layout, two tabs never affect each other, Back returns to a replaced layout, and no browser storage is used. The warning appears above 1,900 characters.
- **T-13a–b:** only the chosen class's icons load at first. With the switch on, the build holds no Blizzard art and every entry still has an icon.
- **T-14a–b:** axe is clean, a screen reader pass is done, the budgets hold, and every manual-test issue is closed or accepted by the owner.
- **T-06e1–e4:** as for the other data tasks. Everything that [the owner's decisions](owner-decisions.md) list is in or out as they say, and no id is guessed.
- **T-08b, T-09d, T-10c, T-11d, T-14c:** the page does what [the owner's decisions](owner-decisions.md) say, and new colour pairs have contrast tests.

## Open nits

- From T-04a: the last property in `edits.test.ts` ("keeps an entry with any id or name…") is redundant; the same bugs were caught without it.
- From T-04a: "needs-owner waits" and "closing: Escape" in `scripts/orchestrate-test.sh` fail at times on a loaded machine.
- From T-04b: `geometry.test.ts:47` misses some wrong key heights in the function row, control pad and arrows. Adding the height to the groups in the gap test closes it.
- For T-11a: an id that the data doesn't have gets a placeholder. If `layout.game` isn't `menu.game`, don't look up any spell, item or function: the numbers mean something else in another game. `classNameOf` already does this for the class, and `App.svelte` passes `NO_NAMES` to the keyboard then.
- For T-11a: an assignment of the kind `unknown` can be cleared, replaced and swapped like any other.
- For T-11a, decided by the owner: a layout of an unknown game is only looked at, like the phone view, because our menu's ids would be wrong in it. Undo, but no redo.
- For T-12a: `unknownParts(layout)` says what the page can't show. The message gives the number of assignments on unknown keys, says that they stay in the link and that reloading may bring a newer page, and allows for a damaged link. `newer` now means an unknown version only.
- For T-12a: `unknownParts().kinds` also counts assignments on hidden mouse buttons, so the message could name more than the user can find.
- For the next change to `CLAUDE.md`: N1 speaks only of unknown ids, while ADR 0004 now also covers unknown keys, kinds, games and mouse button counts.
- From T-05c: the comment at `link.ts:102` gives signed 32-bit operators as the reason for `* 2 +`, but no version 1 field reads more than 30 bits at once. The code is right.
- For T-12a: treat an empty text as "no layout" before decoding. After a refusal, don't write to the address until the user has chosen to start a new layout, or their link is gone (section 8 of the T-05 spec).
- From T-06a1: `docs/data-sources.md:45` and section 2 of the T-06a spec speak of one appearance that doesn't exist. It is id 0, on 13 rows, so it probably means "no appearance".
- From T-06a1: the spec's rules lack one that the code has: `parseCsv` refuses a last row without a line break.
- From T-06a1: `numbers(...[table, ...columns]: Parameters<typeof column>)` at `tools/tables.ts:45` is hard to read.
- From T-06a1: the shuffle test at `tools/tables.test.ts:110` splits CSV with its own pattern; `parseCsv` would do.
- From T-06a1: no test fails when `\b` is removed from `RANK` (`tools/tables.ts:20`). A subtext like `Frank 2` would cover it.
- For T-13a: the icons to export are the `icon` numbers in `src/data/`. 136235 stands for "no icon" in the game's tables. T-13a needs none of T-06b7b, T-06d3 and T-06e1 to e4, so if one lands after it, its icons must be exported again.
- From T-06a2: `countRanks` on anything but a spell is ignored without a problem, and no test covers it (`toEntry` in `tools/catalog.ts`).
- From T-06a2: no test holds a spell in both an unknown and a known group (`tools/catalog.ts`).
- From T-06a2: `tools/catalog.test.ts` could be shorter. "counts ranks by place if told to" repeats an accepted case, the `JSON.parse` line adds nothing, and the two properties build the same input. The cut-table tests stay.
- From T-06a2: `buildCatalog` checks and writes in one function; the writing could be its own.
- From T-06a3: `tools/build-data.ts:33-37` deletes first and then writes file by file, so a write that fails partway leaves files from two builds, and a stack trace. It exits 1, and git has the old files.
- From T-06a3: a gitignored `.DS_Store` in `src/data/` makes all of `tools/data.test.ts` fail with a JSON error. Reading only `.json` files closes it.
- From T-06a3: a `rank` added by hand to an item in `src/data/` passes CI (`toEntry` in `tools/catalog.ts`).
- From T-06a3: some rows in `tools/catalog.test.ts` repeat others: "an unknown category", "a wrong name", "no icon for a spell", and five of the six bad group ids.
- From T-06a3: any unrelated mistake in the curation also fails "an id listed twice in the committed data is reported" (`tools/data.test.ts`), without the hint about `npm run data`. `toContainEqual` closes it.
- For the next change to `CLAUDE.md`: "Commands" lacks `npm run data`.
- For the next change to `CLAUDE.md`: `src/theme/` also holds the component styles, which its row under "Layout" doesn't say.
- For the first task that disables a slot (T-11a or T-14a): a disabled slot with an icon looks like a default one, because only the text colour changes.
- For T-13a: `.slot > img` would distort an icon on a wide key (`object-fit`).
- From T-07b1: the token scan (`src/theme/tokens.test.ts`) misses an empty value (`--color-text:;`) and `VAR(--x)` in capitals.
- For the first task with a link: links have no rule yet. The T-07a spec gives them text-accent and an underline; the browser's blue isn't in the theme.
- For T-11a: when an entry of the menu is a button, give it the `onfocus` of the fold buttons in `src/ui/Bindables.svelte`, or Firefox leaves a wrapped name partly outside the list. Test it with Tab in Firefox. No test fails if its `:focus-visible` condition is removed: add one that clicks a partly hidden row and expects the list not to move.
- For T-13a: in a row whose name wraps, the icon is 20 px wide instead of 24 until its image has loaded (Chromium, WebKit). `flex: none` on `.row > img` should prevent it; not tried on an unloaded image. The rows of the menu are in `src/ui/Bindables.svelte`.
- From T-07b2: the browser tests don't notice a wrong icon size or padding in a row, or a missing dark rim on a panel.
- For T-11c: a label directly above a `.field` needs `--space-2` below it, or the focus ring touches the label's text.
- `playwright.config.ts:4`, `vite.config.ts:32` and `docs/ci.md:24` still speak of `/wow-keybinder/` as the current path. The page is at the root of `www.bindon.click` now. Testing under the old path stays useful, because it catches absolute asset paths; only the comments are out of date.
- For T-13a: all functions of a group share one icon, so their short text stays on the key, beside the icon. So does a macro's. Spells, items and markers lose it; the rank stays at the bottom right.
- For T-12a: after it goes live, the function numbers are final. The owner's comparison with the game's Key Bindings window (section 10 of [the T-06d spec](T-06d-craftables-functions.md)) should come first. Then take out "until then this list can still be corrected" in `docs/link-format.md`.
- From T-06d1, before T-12a: "These are the bindings of World of Warcraft: Forever" in `docs/link-format.md` is too wide, because `CAMERAORSELECTORMOVE` and `TURNORACTION` (the left and right mouse button) are bindings without a number. "The bindings that the game's Key Bindings window shows" would do.
- From T-06d1, before T-12a: "What can be added later" in `docs/link-format.md` doesn't list functions.
- From T-06d1: `tools/curation/functions.test.ts` and `src/core/link-numbers.test.ts` both have code that expands "X1 to X12". One helper could serve both.
- From T-06d1: `docs/data-sources.md` says to export "all eight tables" after a patch, but comparing the names of functions and markers needs `GlobalStrings` too.
- From T-06d1: `docs/data-sources.md` doesn't say what to do with a function that the game drops. Its number must stay recorded as taken, so that no other function gets it.
- From T-06d1: "Functions and raid markers aren't checked by the script" (`docs/data-sources.md`) is too wide. The script has no table for them, but it does reject duplicates and a marker id of 9.
- From T-06d1: `tools/curation/functions.test.ts` reads only the entries in `functions.ts`, so it doesn't see a `function` entry in another section, such as `gear.ts`.
- For T-13a: the markers' icons are in `interface/targetingframe/`, not `interface/icons/`.
- From T-06c1: Lesser Arcane Elixir (217398 or 250342, section 6 of [the spec](T-06c-consumables-gear.md)) is left out until its id is confirmed in the game (issue #33). The owner has decided the rest: T-06e1, T-06e2, and T-11c for food and water.
- For T-06e3, and T-06e4 for the Insignias, decided by the owner (they go in): the Insignias of the Alliance and the Horde, Atiesh, the Talisman of Arathor, the Defiler's Talisman and, from T-06d2, the Faction Banner (279972 for the Horde, 279973 for the Alliance) are left out, because each name has several right item ids. They need a rule for that, which is a tier A change to the script (section 6 of [the spec](T-06c-consumables-gear.md)). Benediction and Anathema are left out until a player confirms the id (issue #35).
- From T-06c2, for the owner: 349 of the 650 usable worn items have no row in `ItemSparse`, so no name, and the script can't take them. Among them are the partners of two entries in Gear: Shadowstrike (17074) for Thunderstrike, and Sang'thraze (11086) for Jang'thraze. If a player has one (issue #35), its name must come from somewhere else than these tables. 435 usable consumables have the same gap.
- From T-06d2 ([issue #39](https://github.com/ulkden/wow-keybinder/issues/39)): left out until a player confirms them are the spell Bright Campfire (7359), and 9-60 Battery Pack (274048), which has no name in the tables and isn't in the issue. For T-06e1: the use of Unsanctified Grenade (284869) blesses it and doesn't throw it, so Holy Hand Grenade of Alterac (284868) joins it.
- For T-06d3: Engineering has a ninth learned id, 1235244. Section 4 of [the T-06d spec](T-06d-craftables-functions.md) lacks it, and the script asks for it. It has no rank and no description in the tables.
- From T-06d2: the header at `tools/curation/utility.ts:18-20` doesn't say that items are matched to recipes by name, so the seven "Its recipe is" comments are hard to understand.
- From T-06d2: section 3 of the T-06d spec groups Skinning with Herbalism and Mining, but its four ranks (8613, 8617, 8618, 10768) aren't hidden. Issue #39 asks whether it can be pressed.
- From T-06b7a: the Warlock's class mounts use `lines` too, but `tools/learned.ts` (the message), `tools/catalog.ts` and `docs/data-sources.md` offer it only for pets.
- From T-06b1: shared skill lines (Orc Racial, Mounts, Pet - Generic) count as a class's own, so an entry in the wrong class's section can pass. The id is right all the same.
- From T-06b1: not all abilities in the pets' lines have class mask 0 (`docs/data-sources.md`, section 2 of the T-06b spec). Eight hidden Natural Armor rows in line 270 name the Hunter, so Growl passes for the Hunter without `lines`.
- From T-06b1: "The script reports a spell that nobody learns any more" (`docs/data-sources.md`) isn't true of entries with `talentOnly`, because the script doesn't read `Talent`. Check those by hand after a patch.
- From T-06b1: `[...new Set(ids)]` at `tools/learned.ts:88` is needless and untested; `ids.filter((id) => !isLearned(id))` would do.
- From T-06b4: the Warrior's Reckless Swings (1329555) is left out, because the tables don't show whether it is pressed. The owner left it open. Add it to `warrior/fury` if a player has it in the spellbook. For pressing it: Gore Drinker (1323967) lists it among abilities, beside Death Wish and Bloodthirst. But Enrage, which isn't pressed, is in that list too.
- For T-06e4, from T-06b5: the Paladin's Seal of Righteousness (rank 1 is 20154 or 21084) and Summon Warhorse (13819 or 1279399) are left out. Add them to `paladin/holy`, with all eight ranks, and to `paladin/general` once the ids are confirmed in the game (question 6 of the T-06b spec). Both ids of each may be right: for the mount it may depend on the race, for the seal on whether rank 1 was trained.
- For T-06e4, from T-06b5: the Paladin's Divine Steed (461607 or 1237632) is left out. Both rows have class mask 0 in the Mounts line and the descriptions are the same. Add it to `paladin/general` once a player has it and the id is known.
- From T-06b5 to b7a: the Shaman's Lava Burst (issue #27), the Priest's Binding Heal (401937, 1240770 to 1240774; issue #29), and the Warlock's Haunt (403501, 1293693, 1293694) and Unstable Affliction (427717, 1242971, 1242972) and the Hunter's Hydra Shot (1293020, rank 4 only; all three issue #31) have ranks and descriptions, but no row in `SkillLineAbility`, so they are left out. The owner wants Lava Burst and Binding Heal in (T-06e4), and Hydra Shot out. If a player has one, follow it up: the script would refuse the ids as they are.
- For T-06e2, from T-06b6: three mounts named "Druid Moose Mount" (1309377 black, 1309379 white, 1309380 green) are left out so far. The owner says that they drop from a raid boss and aren't only the Druid's, so they need a group that every class sees.
- For T-06e4, from T-06b5: the Paladin's Voice of Truth (1310897) is left out, because the tables don't show whether it is pressed. The owner wants it in: add it to `paladin/holy` once a player has seen it in the spellbook.
- From T-06b3a: no fixed row in `tools/catalog.test.ts` covers a third listing of one id (for the Warrior and the Mage in one group, and for the Mage again in another). If the script kept only the first listing, only the property would notice, and not in every run.
- From T-06b3a: another class's entry in the same group can hide a missing rank, or a forgotten class that has the same id, because an id listed by any of them doesn't count as missing (`tools/learned.ts`). This belongs under "What it can't tell" in the T-06b3 spec.
- For T-06b7b: `talentOnly` silences a wrong `class`, and the message for an id that nobody learns suggests it (`tools/learned.ts`). Reviews of the data check that it's only on talents.
- From T-06b3a: `leftOut` on one of several entries of a name seems to do nothing, because the others still give the same line (`tools/learned.ts`). Each needs it. Counting the `leftOut` of the whole group and name closes it.
- From T-06b3a: `docs/data-sources.md` calls `class` an exception to "A player sees each id once", but it's one to "one name in a group", which the page doesn't state. "What CI can't see" doesn't say that CI now also checks `class` and the second group.
- From T-06b3a: `new Set(inBlock)` at `tools/catalog.ts:127` is needless; `inBlock` would do. The one in the check for names is needed.
- From T-06b3a: no test holds `entry.kind === 'spell'` at `tools/learned.ts:55`. Without it, an item with the number of a missing spell in the same group hides that spell. One row with an item closes it.
- For T-11a: `App.svelte` holds a layout, not a history yet. Record the class change too, because undo covers every edit; undoing the first choice then shows the class page. Test in the browser that changing the class keeps assignments.
- For T-12a: hand the decoded layout to `App` as `start`. It is read once, so an address changed later needs its own way in. Test with real links that class 63 (`BB_BIAAA_____-A`) and game 2 (`BCIFFOEBQ`) show "Unknown class", and that "Change class" and then "Cancel" keeps class 63. The message explains the placeholder.
- For T-13a: the class page needs each class's icon on the left (the brief). The numbers are in `menu.json`; `classesOf` doesn't return them yet.
- For T-14b: if T-06b7b, T-06d3, T-06e4 or T-10c still waits for an answer from the game then, ask the owner whether the release waits too.
- For T-14b: take out "This page is being built." on the class page.
- For T-11a: remove the sentence below the keyboard. The tick of a selected key covers the end of a long label, such as Delete. Keep `focus()` on a click, for older Safari: current WebKit focuses a clicked button that has a `tabindex`, as every key has. Test that one edit changes one key.
- For the task that imports a keyboard: `neighbour` (`src/core/geometry.ts`) compares positions exactly, so rounding can skip a touching key. With a repeated key, such as a split space bar, an arrow can return the same key and get stuck. `ANSI_104` has neither problem.
- For T-11a: a click in the 4 px gap between keys moves the focus to the toolbar (its `tabindex="-1"`). The arrows then move no key, and in a low window Down scrolls the page. Tab returns to the last key.
- From T-09a3b: the short text can still cut a combining mark from its letter where Unicode has no composed form (`cut` in `src/core/describe.ts`). It also cuts joined emoji apart: a family shows as a man and a woman.
- For T-11a: the short text drops U+FE0F, so ❤ and ⚔ are small signs in the text colour instead of emoji. On macOS they are readable in all three browsers; put Windows into the `manual-test` issue.
- For T-11a: move criteria 6 to 11 in section 3 of [the T-09a3 spec](T-09a3-assigned-keys.md) into browser tests, and put the points of its section 6 into the `manual-test` issue. Add a case at 640 px: arrow keys that scroll the keyboard under a resting mouse leave the line on the focused key, and a real move of the mouse then takes it over. Do it once more with the mouse resting since the click on a class: WebKit sends a `pointermove` without a move. Add criteria 8 to 10 in section 4 of [the T-09b spec](T-09b-modifier-layers.md), criterion 8 above all, because no test catches the line reading layer 0. A test that opens a link must move the mouse twice before the line follows it: the first move only sets the position.
- For T-11c, decided by the owner: a macro's short text is the start of its name, so "Arena 2026" gives "Aren". Other names keep rule 6 of the T-09a3 spec, so "Snowmaster 9000" gives "S".
- For T-12a: a browser test that opens a link must move the mouse twice before the line below the keyboard follows it. The layer isn't in the link, so a refresh shows the base layer.
- For T-11d: [#51](https://github.com/ulkden/wow-keybinder/issues/51) shows whether an empty combination does what the plain key does. T-11d doesn't wait for the answer. If the game turns out not to do that, ask the owner whether the faded assignments stay.
- From T-09a3b: after a zoom or a moved window the line can be wrong once (`pointerMoved` in `Keyboard.svelte`), until the focus or the pointer moves. By reasoning, not tested.
- For T-11a: record `stepMouseButtons` in the history. Test in the browser that undo removes a focused mouse button and the last one left gets the focus. Taking out the sentence below the keyboard brings the whole notice back at 1280 × 720 with 15 mouse buttons or more: test it with 20.
- For T-12a: test with the link `#BBIoA` (40 mouse buttons) that the row shows 20, that + leaves the address as it is, and that − gives 19.
- For T-14a: without `onstep`, `Keyboard` shows no − and +.
- After "Change class", a double click on "Cancel" also turns a modifier on (Ctrl at 1280 px, Shift at 1100 px). Harmless.
- From T-09c1, from T-12a on: at 320 px with "Unknown class", "Change class" wraps below the heading (`App.svelte`), and a double click on it could still press "Cancel" too.
- For T-11a: if a mouse button with an assignment is removed by keyboard under a resting pointer, the pointer then leaves, and the button is added back, the line below the keyboard names it again until the focus or the pointer moves (`withPointer` in `Keyboard.svelte`). Seen in all three browsers.
- For T-11a: the tick of a selected key covers the "!" of a marked one. Look at it, and move the sign beside the tick if it is missed. Assigning to a marked key works like any other; add one to the browser tests.
- For T-13a: the "!" has a dark ground so that it can stand on an icon. Check it on the lightest one.
- After the test in the game (section 8 of [the T-09b2 spec](T-09b2-system-marks.md), the second issue): if the game refuses the drawn modifier keys, say so on them. Correct rows that the test disproves, in `docs/data-sources.md` first.
- From T-09c2, for T-11a: criteria 11 and 12 in section 4 of [the T-09c spec](T-09c-mouse-buttons.md) (the line for a removed button; which elements change) have no committed test.
- From T-09c2, for T-12a or sooner: the case with 40 buttons in `src/ui/Keyboard.test.ts` doesn't check the number beside the row or the limit on +. Pass `onstep`, and check the status and `aria-disabled`.
- From T-09b2: Alt+Command+Space "opens a search in the Finder", which is closer to [Apple's Spotlight guide](https://support.apple.com/guide/mac-help/spotlight-keyboard-shortcuts-mh26783/mac) than "opens a Spotlight search". Add the guide as its source in `docs/data-sources.md`.
- To correct soon, with the next change to `docs/data-sources.md`: from T-09b2, the reading rules in `docs/data-sources.md` don't explain some rows that are in. Apple says that some keyboard focus shortcuts must be enabled first, without saying which; Print Screen and the Win keys have no modifier; F10 on Microsoft's page is left out without a reason.
- To correct soon, with the next change to `docs/data-sources.md`: from T-09b2, `docs/data-sources.md` gives the wrong reason for leaving out Num Pad 5 and Period. The post speaks of the keys printed under the digits: 5 has none, and Period isn't a digit.
- From T-09b2, for T-14a: at 768 px and narrower the line below the keyboard wraps for long notes (up to 72 px high at 320 px), so the paragraph and footer below it move.
- From T-09b2: the left padding of the "!" (`Key.svelte:123`) shaves the "t" of "Print". `padding: 0 3px 0 1px` leaves "Print" and "Num" whole, but cuts "Delete" in the middle of its "t".
- From T-09b2: the comment at `Key.svelte:117`, "so the sign needs no text there", is unclear. It means that `aria-label` replaces the content, so the "!" needs no empty alternative text as the tick does.
- For the task that draws another keyboard layout: the rows in `system-shortcuts.ts` go by physical key, but macOS goes by the character for letters. Command with Q, W, H or M would mark the wrong keys there.
- For T-11a: the entries in `src/ui/Bindables.svelte` become `.row` buttons. A group can have more than 100 (Accessories: 129), so decide whether each is a Tab stop. A selected entry can be folded away or be a rank that is hidden again: say what happens to the selection. If undo changes the class, the menu stays open and must show the new class's section.
- For T-11a: a double click on a class also hits what appears in its place: a key from 1024 px up, a row of the menu below. Harmless as long as a click on a key does nothing. Once it selects, look at it again.
- For T-14a: below 1024 px the menu is above the keyboard. A desktop window of 1280 px at 200% zoom counts as 640 px, so hiding the menu by width alone takes it away from people who zoom (WCAG 1.4.4).
- For T-11a, from the reviews of PR #60: `classId={layout.classId}` in `App.svelte` reads the whole layout, so every edit works out the rows of all open groups again (at most about 2 ms, and nothing on the page changes). Pass `const classId = $derived(layout.classId)` instead; measured, that brings it to none. In `src/ui/Bindables.svelte`, `id` is the fold's key outside and the entry's id inside the `{#each}`: call the outer one `foldId` before adding click handlers. While something is typed, the search's entries are prepared again too.
- From T-10a2 and T-10b2: no test looks for "Loading…" while the data loads, neither in an open section of the menu nor in the search's status. None checks either that the browser's own cross in the search field is hidden.
- From T-10a2: at 1280 × 720, the message about a failed load pushes the footer below the window, and the page scrolls.
- From T-10b1: some slang isn't found, such as "snd" for Slice and Dice, or "mana gem" for the Mage's Mana Agate, Jade, Citrine and Ruby. A tag in `tools/curation/` would do it.
- From T-10b1: "fireball r" and "fireball rank" find nothing, so the results vanish while someone types "fireball rank 4". "frostbolt r" shows the Frostwolf Insignias meanwhile.
- From T-10b1: no test notices if the `Set` against duplicate rows in `search` (`src/core/search.ts`) is removed, because no ranked entry has a number in its name today. One made-up entry with a number in its name and a rank of that number would cover it.
- For T-11a: when the results are buttons, `.list` is no Tab stop any more: remove `tabindex="0"`, `role`, `aria-label` and the `svelte-ignore` in `src/ui/Bindables.svelte`. Decide what Enter and the Down arrow do in the search field, and what happens to a selected entry that the search hides.
- From T-10b2, best done in T-11a, which works on the same handler: Escape while text is being composed (an input method or the accent popup) clears the whole search, because `onkeydown` in `src/ui/Bindables.svelte` doesn't check `event.isComposing`. Add it to the early return. Seen with a synthetic event in three browsers, not with a real input method.
