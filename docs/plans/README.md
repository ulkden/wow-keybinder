# Task ledger

One row is one PR, in this order. Tiers follow `CLAUDE.md`. Status: `todo`, `planning`, `in progress`, `in review`, `merged`. A split row can be split again by its planner.

**Resume here:** the page is live with its links: the address follows each edit (T-12a3), and "Copy link" is in (T-12b). An empty combination shows, faded, what the plain key does (T-11d1), and the mouse row says how many assignments a lowered count hides (T-11d2). CI tests each browser in its own job (T-16). The Mage's scrolls, the Moose Mounts, Atiesh, the Talismans and the Faction Banner are in the menu (T-06e2, T-06e3). The page has a switch for Windows and Mac (T-09d1), and Windows hides the Command button unless it is needed (T-09d2). M3 says "Middle Mouse (M3)", and the mouse row stays put when it wraps (T-09d3). The names on the class page have the game's class colours (T-08b). T-10c waits for [issue #65](https://github.com/ulkden/wow-keybinder/issues/65), and T-13a2 to a4 and T-13b for the owner's export of the icons and a yes ([issue #113](https://github.com/ulkden/wow-keybinder/issues/113), section 5 of [the T-13a spec](T-13a-icon-sheets.md)). `npm run icons` says what to export and makes the sheets (T-13a1). On a phone, a layout can be read but not edited (T-14a1), and the line with a key's full name stays in view (T-14a2). The Ctrl-C tests signal the script during its nap (T-15). T-18 is next (the script can, rarely, lose a Ctrl-C), and after it nothing is free until the owner answers: T-14c waits for the Discord address, T-14b for the rest of the table, and the others named here for the owner. The table's order stands, as the owner decided on 2026-12-28 and 2027-01-02. Read [the owner's decisions](owner-decisions.md) before planning a task: where they differ from an older spec, they win, and the newest wins. Cooking is in the menu, and Find Herbs has no rank 2 (T-06d3). Reckless Swings, Seal of Righteousness, Summon Warhorse, Lesser Arcane Elixir, Anathema and Benediction are in the menu, six spells that can't be learned are out, and a spell without ranks can have `alsoIds` (T-06e4a). T-06d3b waits for the owner's answer in [issue #107](https://github.com/ulkden/wow-keybinder/issues/107). T-06e4b waits for the owner's yes to `typedName`, and T-06e4c for the owner's answers ([issue #108](https://github.com/ulkden/wow-keybinder/issues/108), and sections 9 and 10 of [the T-06e4 spec](T-06e4-confirmed-ids.md)). T-06b7b still waits for the id of the pet's Growl (question 5 of the T-06b spec). Sonnet implements simple tier B tasks, the planner builds no prototype, and agents wait for CI with one command (T-17). The supervisor (`scripts/orchestrate.sh`) takes over from here.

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
| T-06d3 | Data: Cooking, and Find Herbs without rank 2 | B | T-06d2, question 1 of the T-06d spec (answered: [Cooking's ids](owner-decisions.md)) | merged | [#106](https://github.com/ulkden/wow-keybinder/pull/106) |
| T-06d3b | Data: the other eight professions that open a window or fish | B | T-06d3, the owner's answer on the eight ids (section 9 of [the T-06d3 spec](T-06d3-professions.md), and [issue #107](https://github.com/ulkden/wow-keybinder/issues/107)) | todo | |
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
| T-11a1 | Choose a key and an entry, and undo | B | T-09a3b, T-09c2, T-10a2 | merged | [#68](https://github.com/ulkden/wow-keybinder/pull/68) |
| T-11a2 | Clear, swap and reset | B | T-11a1 | merged | [#70](https://github.com/ulkden/wow-keybinder/pull/70) |
| T-11a3 | Quick by keyboard: one Tab stop for each list, Enter in the search, Escape, Ctrl+Z | B | T-11a2 | merged | [#71](https://github.com/ulkden/wow-keybinder/pull/71) |
| T-11a4a | Corrections for clicks, keys and the line | B | T-11a3 | merged | [#72](https://github.com/ulkden/wow-keybinder/pull/72) |
| T-11a4b | Tests for what already works | B | T-11a4a | merged | [#73](https://github.com/ulkden/wow-keybinder/pull/73) |
| T-11b1 | Drag an entry onto a key | B | T-11a4b | merged | [#74](https://github.com/ulkden/wow-keybinder/pull/74) |
| T-11b2 | Drag a key onto another | B | T-11b1 | merged | [#76](https://github.com/ulkden/wow-keybinder/pull/76) |
| T-11c1 | Food and Water, and a macro's short text | B | T-11b2 | merged | [#77](https://github.com/ulkden/wow-keybinder/pull/77) |
| T-11c2 | Macro/Generic name dialog | B | T-11c1 | merged | [#79](https://github.com/ulkden/wow-keybinder/pull/79) |
| T-06e1 | Data: leftovers out, and simple additions | B | T-06d2 | merged | [#80](https://github.com/ulkden/wow-keybinder/pull/80) |
| T-06d4 | Data: what the game's Key Bindings window really shows | A | T-06d1, T-06e1 | merged | [#87](https://github.com/ulkden/wow-keybinder/pull/87) |
| T-12a1 | Open a layout from the address | A | T-05c, T-11a2, T-11a3, T-11a4a, T-11a4b, T-06e1 | merged | [#82](https://github.com/ulkden/wow-keybinder/pull/82) |
| T-12a2 | Say what the page doesn't know | A | T-12a1 | merged | [#83](https://github.com/ulkden/wow-keybinder/pull/83) |
| T-12a3 | The address follows each edit. Goes live | A | T-12a2, [issue #37](https://github.com/ulkden/wow-keybinder/issues/37) (done), the owner's merge | merged | [#84](https://github.com/ulkden/wow-keybinder/pull/84) |
| T-12b | Copy link button, reminder and length warning | B | T-12a3 | merged | [#88](https://github.com/ulkden/wow-keybinder/pull/88) |
| T-11d1 | Faded assignments of the plain key | B | T-11a1 | merged | [#90](https://github.com/ulkden/wow-keybinder/pull/90) |
| T-11d2 | A note on assignments that a lowered mouse count hides | B | T-11d1 | merged | [#93](https://github.com/ulkden/wow-keybinder/pull/93) |
| T-16 | One browser-test job per browser (guardrail) | C | – | merged | [#94](https://github.com/ulkden/wow-keybinder/pull/94) |
| T-06e2 | Data: the Mage's scrolls and the Moose Mounts | B | T-06e1 | merged | [#95](https://github.com/ulkden/wow-keybinder/pull/95) |
| T-06e3 | Data: items with several right ids under one name | A | T-06e1 | merged | [#97](https://github.com/ulkden/wow-keybinder/pull/97) |
| T-06e4a | Data: spells and items whose ids the owner confirmed, and what the owner found wrong | A | T-06e3 | merged | [#109](https://github.com/ulkden/wow-keybinder/pull/109) |
| T-06e4b | Data: three trinkets that the tables have no name for | A | T-06e4a, the owner's yes to `typedName` (section 9 of [the spec](T-06e4-confirmed-ids.md)) | todo | |
| T-06e4c | Data: what waits for the owner's answers | B | T-06e4b, the owner (section 10 of [the spec](T-06e4-confirmed-ids.md)) | todo | |
| T-09d1 | Windows/Mac switch: names and marks | B | T-09b2, T-09c2 | merged | [#99](https://github.com/ulkden/wow-keybinder/pull/99) |
| T-09d2 | The Command button on Windows | B | T-09d1 | merged | [#102](https://github.com/ulkden/wow-keybinder/pull/102) |
| T-09d3 | The middle mouse button's label, and a mouse row that stays put | B | T-09d2 | merged | [#103](https://github.com/ulkden/wow-keybinder/pull/103) |
| T-17 | Use less of the weekly allotment (guardrail; owner, 2027-01-02) | C | T-09d3 | merged | [#105](https://github.com/ulkden/wow-keybinder/pull/105) |
| T-08b | Class names in class colours | B | T-07a, T-08 | merged | [#110](https://github.com/ulkden/wow-keybinder/pull/110) |
| T-10c | Racials only for the races that the class can be | B | T-10a2, issue #65 | todo | |
| T-13a1 | The script that says which icons to export, and makes the sheets | B | T-03, T-06d2 | merged | [#112](https://github.com/ulkden/wow-keybinder/pull/112) |
| T-13a2 | The icon sheets, and the icons on the class page | B | T-13a1, the owner's export and yes (section 5 of [the spec](T-13a-icon-sheets.md)) | todo | |
| T-13a3 | Icons in the menu and in search results | B | T-13a2 | todo | |
| T-13a4 | Icons on the keys | B | T-13a3 | todo | |
| T-13b | Neutral icon set and its switch | B | T-13a4 | todo | |
| T-14a1 | Phone view: layouts are view only on a phone ([spec](T-14a-phone-view.md)) | B | T-12b | merged | [#114](https://github.com/ulkden/wow-keybinder/pull/114) |
| T-14a2 | Phone view: reading by touch, with the line in view (section 5 of the spec) | B | T-14a1 | merged | [#115](https://github.com/ulkden/wow-keybinder/pull/115) |
| T-14c | Polish: font, links, problem reports, privacy policy, notice | B | T-14a2, the Discord address | todo | |
| T-15 | "Ctrl-C leaves the session running" in `scripts/orchestrate-test.sh` is flaky: find out why. It must not be loosened ([spec](T-15-ctrl-c-flake.md)) | C | – | in review | [#117](https://github.com/ulkden/wow-keybinder/pull/117) |
| T-18 | `scripts/orchestrate.sh` can, rarely, lose a Ctrl-C: make one always end it (guardrail; owner, 2027-01-02) | C | T-15 | todo | |
| T-14b | Accessibility and performance pass, manual tests, first release | B | all above | todo | |
| T-11e | Mod Bind: a short name for a mod's binding, as a new kind in the link format | A | T-14b | todo | |
| T-13c | Choose an icon for a macro or a Mod Bind, held in the link | A | T-11e, T-13b | todo | |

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
- **T-06b2–b7b, T-06c1–c2, T-06d1–d3b:** the script runs without a problem, and running it again changes nothing. Unclear categories have the owner's answer first. After T-06d2 the menu has every section and group of the brief, except the pets' if T-06b7b still waits and eight professions if T-06d3b does.
- **T-06d1:** a test fails if a function's number changes, in the code or in the description, or if its name changes in the code.
- **T-06d4:** the menu has the functions and markers that the owner sees in the game, and no number from before changes.
- **T-07a–b:** every token pair passes its contrast test, and each control has default, hover, focus, selected and disabled states.
- **T-08:** a class is chosen by click or keyboard, and the notice is visible.
- **T-09a–c:** each key is a named button; arrow keys move between keys; the 16 layers and the mouse count behave as the brief says.
- **T-09a3a–b:** a key's name says what is assigned to it. Whatever the page doesn't know shows a placeholder and stays in the layout.
- **T-09b2:** a combination that the game refuses or a system takes is marked with the system's name, and can still be assigned.
- **T-10a1–b2:** categories fold, ranks toggle, and search answers within 50 ms on the full data.
- **T-11a1–c:** all three ways of assigning give the same result, a cancelled drag changes nothing, and a drag redraws only the keys involved.
- **T-12a–b:** a refresh restores the layout, two tabs never affect each other, Back returns to a replaced layout, and no browser storage is used. The warning appears above 1,900 characters.
- **T-13a1–b:** only the chosen class's icons load at first. With the switch on, the build holds no Blizzard art and every entry still has an icon.
- **T-14a1–2, T-14b:** on a phone, a layout can be read and not edited, and a zoomed desktop window keeps the editor. For the release, axe is clean, a screen reader pass is done, the budgets hold, and every manual-test issue is closed or accepted by the owner.
- **T-06e1–e4c:** as for the other data tasks. Everything that [the owner's decisions](owner-decisions.md) list is in or out as they say, and no id is guessed.
- **T-08b, T-09d1–3, T-10c, T-11d1–2, T-14c:** the page does what [the owner's decisions](owner-decisions.md) say, and new colour pairs have contrast tests.
- **T-17:** the workflow documents and agent files say so: Sonnet implements simple tier B tasks, such as T-08b and the data tasks; the planner builds no prototype, unless the spec depends on something that only a trial can settle; agents wait for CI with one background command, and read logs only when something fails. Review 2 for data tasks and the tester's gate run stay.
- **T-11e, T-13c**, after the first release: as [the owner's decisions](owner-decisions.md) of 2026-12-28 say. Links from before still open and stay as they are, and an older page keeps what it doesn't know. Only the kinds 5 to 7 are free in version 1, so T-11e's planner looks at the icon too before using one up.

## Open nits

- From T-04a: the last property in `edits.test.ts` ("keeps an entry with any id or name…") is redundant; the same bugs were caught without it.
- From T-04a: "needs-owner waits" and "closing: Escape" in `scripts/orchestrate-test.sh` fail at times on a loaded machine.
- From T-04b: `geometry.test.ts:47` misses some wrong key heights in the function row, control pad and arrows. Adding the height to the groups in the gap test closes it.
- For the next change to `CLAUDE.md`: N1 speaks only of unknown ids, while ADR 0004 now also covers unknown keys, kinds, games and mouse button counts.
- From T-05c: the comment at `link.ts:102` gives signed 32-bit operators as the reason for `* 2 +`, but no version 1 field reads more than 30 bits at once. The code is right.
- From T-06a1: `docs/data-sources.md:45` and section 2 of the T-06a spec speak of one appearance that doesn't exist. It is id 0, on 13 rows, so it probably means "no appearance".
- From T-06a1: the spec's rules lack one that the code has: `parseCsv` refuses a last row without a line break.
- From T-06a1: `numbers(...[table, ...columns]: Parameters<typeof column>)` at `tools/tables.ts:45` is hard to read.
- From T-06a1: the shuffle test at `tools/tables.test.ts:110` splits CSV with its own pattern; `parseCsv` would do.
- From T-06a1: no test fails when `\b` is removed from `RANK` (`tools/tables.ts:20`). A subtext like `Frank 2` would cover it.
- For the next change to `CLAUDE.md`: `src/icons/` belongs in "Layout" (generated by `npm run icons`, never edited by hand), and `npm run icons` in "Commands".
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
- For the first task that disables a slot: a disabled slot with an icon looks like a default one, because only the text colour changes.
- For T-13a: `.slot > img` would distort an icon on a wide key (`object-fit`).
- From T-07b1: the token scan (`src/theme/tokens.test.ts`) misses an empty value (`--color-text:;`) and `VAR(--x)` in capitals.
- For the first task with a link: links have no rule yet. The T-07a spec gives them text-accent and an underline; the browser's blue isn't in the theme.
- For T-13a: in a row whose name wraps, the icon is 20 px wide instead of 24 until its image has loaded (Chromium, WebKit). `flex: none` on `.row > img` should prevent it; not tried on an unloaded image. The rows of the menu are in `src/ui/Bindables.svelte`.
- From T-07b2: the browser tests don't notice a wrong icon size or padding in a row, or a missing dark rim on a panel.
- `playwright.config.ts:4`, `vite.config.ts:32` and `docs/ci.md:24` still speak of `/wow-keybinder/` as the current path. The page is at the root of `www.bindon.click` now. Testing under the old path stays useful, because it catches absolute asset paths; only the comments are out of date.
- For T-13a: all functions of a group share one icon, so their short text stays on the key, beside the icon. So does a macro's. Spells, items and markers lose it; the rank stays at the bottom right.
- From T-06d1: `tools/curation/functions.test.ts` and `src/core/link-numbers.test.ts` both have code that expands "X1 to X12". One helper could serve both.
- From T-06d4, for the owner to judge: the groups of Game Functions follow the client's binding files. The game's window has another order: Movement, Interface, the action bars, Chat, Targeting, Target Markers, Vehicle, Camera, Ping System, Miscellaneous.
- From T-06d1: `docs/data-sources.md` doesn't say what to do with a function that the game drops. Its number must stay recorded as taken, so that no other function gets it.
- From T-06d1: `tools/curation/functions.test.ts` reads only the entries in `functions.ts`, so it doesn't see a `function` entry in another section, such as `gear.ts`.
- From T-06c2, for the owner: 349 of the 650 usable worn items have no row in `ItemSparse`, so no name, and the script can't take them. Among them are the partners of two entries in Gear: Shadowstrike (17074) for Thunderstrike, and Sang'thraze (11086) for Jang'thraze. The owner confirms Sang'thraze, Diamond Flask (20130), Burst of Knowledge (11832) and Second Wind (11819), but not Shadowstrike (issue #35), so their names must come from somewhere else than these tables. T-06e4b adds three of them, and Sang'thraze waits for its full name (T-06e4c). 435 usable consumables have the same gap.
- From T-06d2 ([issue #39](https://github.com/ulkden/wow-keybinder/issues/39)): left out until a player confirms them are the spell Bright Campfire (7359), and 9-60 Battery Pack (274048), which has no name in the tables and isn't in the issue.
- For T-06d3b: Engineering has a ninth learned id, 1235244. Section 4 of [the T-06d spec](T-06d-craftables-functions.md) lacks it, and the script asks for it. It has no rank and no description in the tables. Section 9 of [the T-06d3 spec](T-06d3-professions.md) says what it probably is.
- From T-06d2: the header at `tools/curation/utility.ts:18-20` doesn't say that items are matched to recipes by name, so the seven "Its recipe is" comments are hard to understand.
- From T-06d2: section 3 of the T-06d spec groups Skinning with Herbalism and Mining, but its four ranks (8613, 8617, 8618, 10768) aren't hidden. The owner says that it can't be pressed (issue #39), so it stays out.
- From T-06b7a: the Warlock's class mounts use `lines` too, but `tools/learned.ts` (the message), `tools/catalog.ts` and `docs/data-sources.md` offer it only for pets.
- From T-06b1: shared skill lines (Orc Racial, Mounts, Pet - Generic) count as a class's own, so an entry in the wrong class's section can pass. The id is right all the same.
- From T-06b1: not all abilities in the pets' lines have class mask 0 (`docs/data-sources.md`, section 2 of the T-06b spec). Eight hidden Natural Armor rows in line 270 name the Hunter, so Growl passes for the Hunter without `lines`.
- From T-06b1: "The script reports a spell that nobody learns any more" (`docs/data-sources.md`) isn't true of entries with `talentOnly`, because the script doesn't read `Talent`. Check those by hand after a patch.
- For T-06e4c: nobody had asked the owner for the id of Noggenfogger Elixir (8529 or 289081) before [issue #108](https://github.com/ulkden/wow-keybinder/issues/108). Issues #33 and #81 only name it among what is left out.
- For T-06e4c: is 20287 a rank of Seal of Righteousness too? It is in `leftOut` until the owner answers in the same issue ([section 5](T-06e4-confirmed-ids.md#5-seal-of-righteousness)).
- From T-06b5 to b7a: Forever has no Lava Burst, Binding Heal, Haunt, Unstable Affliction, Hydra Shot, Divine Steed or Voice of Truth (issues #27, #29, #31), so they stay out, and the script needs no change for them.
- From T-06e3: `tools/namesakes.ts:6` and `docs/data-sources.md:70` say that the tables have every item of a name. But items without a name pass silently: 236398 to 236401 are perhaps a second set of Atiesh ([issue #98](https://github.com/ulkden/wow-keybinder/issues/98)).
- From T-06e3: an id that is twice in `leftOut` passes.
- From T-06e3: on the keys, two Talismans share "ToA" (of Arathor, of Ascendance), and three entries share "FB" (Faction Banner, Fish Bowl, Flash Bomb). A `short` would tell them apart.
- From T-06e3: `isMeant` (`tools/catalog.ts:250`) has no test with an entry whose first id is another item.
- From T-06b3a: no fixed row in `tools/catalog.test.ts` covers a third listing of one id (for the Warrior and the Mage in one group, and for the Mage again in another). If the script kept only the first listing, only the property would notice, and not in every run.
- From T-06b3a: another class's entry in the same group can hide a missing rank, or a forgotten class that has the same id, because an id listed by any of them doesn't count as missing (`tools/learned.ts`). This belongs under "What it can't tell" in the T-06b3 spec.
- For T-06b7b: `talentOnly` silences a wrong `class`, and the message for an id that nobody learns suggests it (`tools/learned.ts`). Reviews of the data check that it's only on talents.
- From T-06b3a: `leftOut` on one of several entries of a name seems to do nothing, because the others still give the same line (`tools/learned.ts`). Each needs it. Counting the `leftOut` of the whole group and name closes it.
- From T-06b3a: `docs/data-sources.md` calls `class` an exception to "A player sees each id once", but it's one to "one name in a group", which the page doesn't state. "What CI can't see" doesn't say that CI now also checks `class` and the second group.
- From T-06b3a: `new Set(inBlock)` at `tools/catalog.ts:153` is needless; `inBlock` would do. The one in the check for names is needed.
- For T-13a: the class page needs each class's icon on the left (the brief). The numbers are in `menu.json`; `classesOf` doesn't return them yet.
- For T-14b: if T-06b7b, T-06d3b, T-06e4c or T-10c still waits for an answer from the game then, ask the owner whether the release waits too.
- For T-14b: take out "This page is being built." on the class page.
- For the task that imports a keyboard: `neighbour` (`src/core/geometry.ts`) compares positions exactly, so rounding can skip a touching key. With a repeated key, such as a split space bar, an arrow can return the same key and get stuck. `ANSI_104` has neither problem.
- From T-09a3b: the short text can still cut a combining mark from its letter where Unicode has no composed form (`cut` in `src/core/describe.ts`). It also cuts joined emoji apart: a family shows as a man and a woman.
- From T-11d1: the faded assignments are in. If [#51](https://github.com/ulkden/wow-keybinder/issues/51) shows that an empty combination doesn't do what the plain key does, ask the owner whether they stay.
- From T-11d1: in the browser test "the room of the line grows only with its text", with a fractional font size on the line, `window` gets the error "ResizeObserver loop completed with undelivered notifications". It has no visible effect. Not traced, and not compared with the page before T-11d1.
- For T-13a, from T-11d1: the icon of a faded key needs its own way to look faded. The dotted border stays.
- From T-09a3b: after a zoom or a moved window the line can be wrong once (`pointerMoved` in `Keyboard.svelte`), until the focus or the pointer moves. By reasoning, not tested.
- From T-09d1, for T-14b: between about 880 and 1000 px, the longest swap message can take three lines and move the keyboard down by 24 px. Seen in Firefox at 900 px, with the text put in by script.
- For T-13a: the "!" has a dark ground so that it can stand on an icon. Check it on the lightest one.
- After the test in the game (section 8 of [the T-09b2 spec](T-09b2-system-marks.md), the second issue): if the game refuses the drawn modifier keys, say so on them. Correct rows that the test disproves, in `docs/data-sources.md` first.
- From T-09b2: Alt+Command+Space "opens a search in the Finder", which is closer to [Apple's Spotlight guide](https://support.apple.com/guide/mac-help/spotlight-keyboard-shortcuts-mh26783/mac) than "opens a Spotlight search". Add the guide as its source in `docs/data-sources.md`.
- To correct soon, with the next change to `docs/data-sources.md`: from T-09b2, the reading rules in `docs/data-sources.md` don't explain some rows that are in. Apple says that some keyboard focus shortcuts must be enabled first, without saying which; Print Screen and the Win keys have no modifier; F10 on Microsoft's page is left out without a reason.
- To correct soon, with the next change to `docs/data-sources.md`: from T-09b2, `docs/data-sources.md` gives the wrong reason for leaving out Num Pad 5 and Period. The post speaks of the keys printed under the digits: 5 has none, and Period isn't a digit.
- From T-09b2, for T-14c: at 768 px and narrower the line below the keyboard wraps for long notes (up to 72 px high at 320 px), so the paragraph and footer below it move. Since T-11d1 it wraps more often, and keeps the most room that it has taken. Not on a phone: there it sticks to the lower edge of the window (T-14a2).
- From T-09b2: the left padding of the "!" (`Key.svelte:123`) shaves the "t" of "Print". `padding: 0 3px 0 1px` leaves "Print" and "Num" whole, but cuts "Delete" in the middle of its "t".
- From T-09b2: the comment at `Key.svelte:117`, "so the sign needs no text there", is unclear. It means that `aria-label` replaces the content, so the "!" needs no empty alternative text as the tick does.
- For the task that draws another keyboard layout: the rows in `system-shortcuts.ts` go by physical key, but macOS goes by the character for letters. Command with Q, W, H or M would mark the wrong keys there.
- From T-10a2 and T-10b2: no test looks for "Loading…" while the data loads, neither in an open section of the menu nor in the search's status. None checks either that the browser's own cross in the search field is hidden.
- From T-06d4: the three "with everything open" tests in `e2e/menu.spec.ts` are close to their limit of 30 s, mostly because axe checks some 1,000 rows. In CI, WebKit took up to 27.2 s before T-06d3. In Firefox on a busy Mac they time out, on `main` too, unless they run with `--workers=1`. Each data task adds rows: T-06d3b adds 32. Find a faster way to check them before the limit is reached; raising it is the owner's decision.
- From T-06d4: the data script accepts a `short` that has no effect, on a macro or on an entry with ranks.
- From T-06d4: the search doesn't read `short`, so "omw" finds nothing.
- From T-06d4: no test reads "from 273 on" in `docs/link-format.md`, so a wrong first free number there goes unnoticed.
- From T-10a2: at 1280 × 720, the message about a failed load pushes the footer below the window, and the page scrolls.
- From T-10b1: some slang isn't found, such as "snd" for Slice and Dice, or "mana gem" for the Mage's Mana Agate, Jade, Citrine and Ruby. A tag in `tools/curation/` would do it.
- From T-10b1: "fireball r" and "fireball rank" find nothing, so the results vanish while someone types "fireball rank 4". "frostbolt r" shows the Frostwolf Insignias meanwhile.
- From T-10b1: no test notices if the `Set` against duplicate rows in `search` (`src/core/search.ts`) is removed, because no ranked entry has a number in its name today. One made-up entry with a number in its name and a rank of that number would cover it.
- From T-11b2: `pointercancel` in `src/ui/Drag.svelte` doesn't check `pointerId`, so a resting finger that starts to scroll ends a drag with the mouse. Nothing in the layout changes.
- From T-11b2: no test notices if the clearing of selected text (`pressed` in `src/ui/Drag.svelte`) loses its check for the mouse, for the main button or for a button as the target.
- From T-11b2: whether a shaky press on selected text presses nothing in WebKit on the class page too, which has no `Drag`, is unknown.
- From T-11b2: since a press on a button clears selected text, `e2e/drag.spec.ts` passes in Chromium and Firefox without preventing `dragstart`. It stays prevented, as T-11b1 decided.
- From T-11b1: if WebKit sends no `pointerover` after the wheel scrolls, the label names the old key until the mouse moves. The drop is right.
- For T-13a, from T-11b1: an icon in a row or on a key needs `draggable="false"`, or the browser drags the picture and sends `pointercancel`. `Drag.svelte` now prevents every `dragstart`, so that may do instead; not tried with a picture. Test a drag that starts on the icon.
- From T-11a4a: a second click that `ignoreStrayClick` (`src/ui/App.svelte`) stops still moves the focus to the button under it in Chromium and Firefox. So Enter after a double click on "Warlock" at 1280 px adds a mouse button, which is one step to undo. The same check on a captured `mousedown` may close it; not tried.
- From T-11a4a, by reasoning, not seen: `keepFocus` (`src/ui/Keyboard.svelte`) takes every mouse button, so a middle click between two keys may not start autoscroll on Windows. `firstPressed` (`src/ui/App.svelte`) could be out of date if macOS uses up a first click to activate the window.
- For T-14b, from T-11a4b: without the comparison with `pointerAt` in `pointerMoved` (`src/ui/Keyboard.svelte`), the resting-mouse cases of `e2e/line.spec.ts` should fail in WebKit. Nobody has seen that, because WebKit isn't run on the Mac; review 1 saw it only with a script that imitates WebKit in Chromium. Only CI can show it: a draft PR without the comparison, closed afterwards. The third case takes 1 move in WebKit, not 2 as the spec's table says.
- From T-11a4b: in `e2e/line.spec.ts`, the comment on WebKit's `pointermove` states as a fact what is inferred. "has probably already set it" would be right.
- From T-11a4b: in `e2e/line.spec.ts`, the titles "nor does one under a mouse that rests since…" make no sense alone in a failure report.
- From T-11a4b: in `e2e/names.spec.ts`, `toHaveCount(0)` for "Eureka!" also holds if the search never ran. The search's status text would show that it did.
- From T-15: `scripts/orchestrate.sh` can, rarely, lose a SIGINT that arrives during a command substitution, a terminal's Ctrl-C too (measured in a loop of the same kind). The Ctrl-C tests send theirs from inside a nap, so they don't meet this. T-18 fixes the script.
- For T-13a, from T-11c1: a link holds only a macro's name. A key whose macro is called "Food" or "Water" can show that entry's icon; every other macro has the question mark (134400).
- From T-11c2: `e2e/macro.spec.ts:393-404` ("the second click of a double click presses neither button") repeats the test at line 406. It can go.
- From T-11c2: no test fails without `fitMacroName` (`src/ui/MacroDialog.svelte:37`). `encodeLink` applies it again, so the risk is small.
- From T-11c2: no test fails with `close()` after `onname` (`src/ui/MacroDialog.svelte:36`).
- From T-11c2, for the owner to judge: with the dialog opened from the search field, a held Escape closes it and then clears the search text. No layout is lost.
- From T-06e1: the items 271899 to 271901 have no name in `ItemSparse`, and have the use spells of the Warsong Gulch bandages. Look there first if [issue #81](https://github.com/ulkden/wow-keybinder/issues/81) turns up another id.
- From T-12a1: after a double click on "Start a new layout" the focus is on "Paladin" or on nothing (`body`), as on other changes of screen.
- From T-12a2: at 320 px the longest note is about 320 px tall.
- From T-12a2: the `Math.max` for `noteRoom` (`src/ui/App.svelte:454`) is redundant, because the box can't get lower than its `min-height`. A plain `bind:offsetHeight={noteRoom}` passes all tests.
- From T-12a2: no test notices if the note's `grid-column: -2` (`src/ui/App.svelte:530`) goes, and the note then falls into the menu's column. Comparing its `x` with the keyboard's would.
- From T-12a2: the note's kept room survives a change of the window's width. From 320 to 1440 px, 324 px stay around a note of 108 px.
- From T-12a2: `unknownParts().kinds` in `src/core/layout.ts` has no user but its own test. It could go, with the comment at `src/core/unknown-note.ts:14`.
- From T-12a3: an edit whose write the browser refused, followed by Reset within the same second, is missing after Back and a refresh (`src/ui/address.ts:50`). It takes some 100 edits in 10 seconds first.
- From T-12b: after copying with a key selected, a change of layer leaves "Link copied." instead of naming the new combination (`src/ui/App.svelte:131`).
- From T-12b, slow clipboard only: a late "Link copied." covers "Choose the key that swaps with Q." or a newly selected key (`src/ui/App.svelte:211`), and a late refusal puts the link dialog on top of the macro dialog (`src/ui/App.svelte:206`).
- From T-12b, Chromium: in the link dialog, an arrow key and then select all takes the dialog's text, not the link. A bare read-only textarea does the same; a click into the field selects the link again.
- From T-12b: the check for a double click on "Close" (`src/ui/LinkDialog.svelte:53`) seems unreachable and has no test: "Close" never lay over "Copy link" at the sizes tried. It could go.
- From T-16: the comment at `.github/workflows/ci.yml:33` says "e2e tests it", but the `browser` jobs do that now. Fix it with the next change to CI.
- From #105 (T-17): the "Parked" list in `docs/workflow.md` and the list of the state file in `.claude/skills/next-feature/SKILL.md` don't name the implementer's model.
- For T-13a, from T-06e2: the Mage's 27 scrolls share 5 icons, and items lose their short text there. So Imbue Lesser Flame, Greater Flame and Spark would look the same on keys.
- From T-06e2: on keys of 40 px, four wide letters (WDMM, BDMM) are cut off at the right edge. Not compared with the page before T-06e2.
- From T-06e2: `docs/brief.md:43` doesn't mention the Mounts group. Add it with the next change to the brief.
- From T-09d2: no test shows that `$effect.pre` in `src/ui/Modifiers.svelte` matters. With `$effect`, `e2e/system.spec.ts` passes too.
- From T-09d3: in the still-mouse test of `e2e/mouse.spec.ts:86`, the "+" half starts at 5 buttons, not 1, so 15 clicks reach 20 and 4 land on the limit.
- From T-09d3: `src/core/geometry.ts:96` and `:102` write M3's width twice.
- From T-09d3: the T-09d spec says that `address.spec.ts:372` passes in Firefox, but it is skipped there.
- From #105: the "Data" list in `docs/workflow.md` doesn't exclude function and marker numbers (`tools/curation/functions.ts`, `markers.ts`), which links fix. "No function or marker number" would close it.
- From #105: when Sonnet finds that a task needs more than the list covers, `docs/workflow.md` doesn't say whether Opus takes over or the spec goes back to the planner, which comes first, or that the tier may change.
- From #105: a CI job that hits its time limit is `cancelled`, and `gh run view --log-failed` shows no cause. `docs/ci.md` could name `--log --job <id>` for that.
- From #105: the CI wait in `docs/ci.md` says nothing about a commit with no run (a merge conflict), and after a `gh` error it keeps trying for 30 minutes, then says "no finished run".
- From #105: in `.claude/agents/planner.md`, "apart from such a trial (see the rules)" comes before the rule, and "Write only under `docs/plans/`" doesn't allow for a trial in the scratchpad.
- From T-06e4a: `alsoIds` can hide a learned rank that the game's table numbers (`tools/catalog.ts:271`). A sentence in the field's comment is enough.
- From T-06e4a: the check that `rankByPlace` is needed (`tools/learned.ts:105`) passes for ids that have no rank in the game's table.
- From T-06e4a: no test refuses an id in `rankByPlace` that is only in `alsoIds` (`tools/catalog.test.ts:514`).
- From T-13a1: a file in `src/data/` that isn't JSON, such as `.DS_Store`, ends `npm run icons` with a bare `SyntaxError` (`tools/build-icons.ts`). Reading only `*.json` is enough.
- From T-13a1: of two usable PNGs with the same id, `npm run icons` takes the last one read and says nothing, so an old copy can win over a new export. Until then, empty `tools/raw/icons/` before exporting all icons again.
- From T-13a1: a PNG that is damaged in the middle but has its end passes `isUsable` (`tools/icons.ts`), and is drawn in part.
- For T-13a2, from T-13a1: the test of criterion 11 needs tolerance. At a pixel ratio of 1, Firefox was off by up to 9 of 255 at 24 px, and 30 at 16 px.
- From T-13a1: the roll-back when the second rename fails is untested (`tools/icons.ts:115`).
- From T-13a1: `e2e/icon-sheets.spec.ts:45` misses swapped top and bottom edges, and a black ground behind transparent icons.
- From T-13a1, untested: a sheet of under 16 icons may be narrower than 16, and the order of `missingIcons`.
- From T-13a1: "same icons give the same files" (`docs/data-sources.md:119`) holds for one Playwright version only.
- From T-13a1: the Files table of [the T-13a spec](T-13a-icon-sheets.md) lacks `missingIcons`, `replaceFolder` and the `.gitignore` lines.
- From T-14a1: `e2e/phone.spec.ts` checks the note, the buttons and the two view-only cases that `src/ui/App.test.ts` has too. One of the two is enough.
- From T-14a1: "on a phone, %s can only be looked at" in `src/ui/App.test.ts` works out from the page which buttons it expects. A column in its table would be clearer.
- From T-14a1: in "nothing that is pressed changes the address" (`e2e/phone.spec.ts`), Ctrl+Z and Escape can't fail, because there is nothing to undo or to deselect.
- From T-14a2: no test in Chromium or Firefox fails without `preventScroll` in `src/ui/Key.svelte`. They focus a pressed button themselves, so it is for Safari.
- From T-14a2: on a phone with the page scrolled to its very end, the keys move down when the line gets shorter (24 px at 320 × 568, from a tap on M1 with a long text to M2 with one line less). This follows from the spec, which doesn't keep the line's room. For the manual test, [issue #116](https://github.com/ulkden/wow-keybinder/issues/116).
