# Data sources, icons, modifier limits and link length (T-03)

As of 2026-12-26.

1. **Game tables:** from the installed client, exported to CSV with wow.export.
2. **Icons:** from the installed client, exported to PNG with wow.export. All ten trial icons came out and match the game ([#6]).
3. **Blocked modifier combinations:** no whole layer is blocked on macOS, Command layers included; some single combinations don't work ([#4]). Windows is documented only.
4. **1,900-character link in Discord:** stays clickable on desktop and phone, without Nitro ([#5]). 1,900 stands.

## Table source

The owner chose the installed client on 2026-12-26: it is the owner's own copy, so no third-party site's terms apply to the tables. **wago.tools isn't used, and its terms were not read.** Neither route is a licence from Blizzard (ADR 0003).

## Icon route

| | |
|---|---|
| Tool | [wow.export] 0.2.21, portable macOS arm64 build, MIT licence |
| File | `portable-wow-export-osx-arm64-0.2.21.tar.gz`, from the project's GitHub release |
| SHA-256 | `75692d37a41afffc517af8d44de30934b6b8512c832d509d602be809de55444d`, the same as GitHub's digest for the release file |
| Signature | Ad hoc only, not notarised. `spctl --assess` rejects it, so macOS will block a copy that carries the download quarantine flag. Whether to allow it is the owner's decision |
| Start | `open -n wow.export.app --args --disable-auto-update` |

The points below come from reading the 0.2.21 source. In the trial, with cache collection off, the log showed no upload.

- **It uploads client cache files unless told not to.** "Allow Cache Collection" is on by default and there is no prompt. Opening a local installation then sends to kruithne.net the recent cache files (`Cache/WDB` and `Cache/ADB`) of **every** WoW version in the install folder, hashes of the game programs, build details and a lasting random machine id. **Turn it off before opening an installation.**
- **It can fetch missing files from a CDN** by itself, with no setting to turn that off. The hosts are Blizzard's plus those in **CDN Fallback Hosts**, by default `cdn.blizzard.com` and `archive.wow.tools`, which isn't Blizzard's; the quickest wins. The runtime log then says `falling back to CDN`.
- **Hosts it contacts:** at start, `*.version.battle.net`, `cn.version.battlenet.com.cn`, the CDN hosts above (before you can change the setting on a first run), `raw.githubusercontent.com` (keys) and `kruithne.net` (update check, off with the start flag). On opening an installation, `kruithne.net` (file lists), `raw.githubusercontent.com` (table definitions) and fallbacks on `kruithne.net` or `github.com`. In some tabs, `marlam.in` (realm list and characters) and `kruithne.net` (video, then the address it returns).
- It reads no command-line option for exporting, so every export is done by clicking.

### Steps

1. Start the app. In the menu at the top right, open **Manage Settings**.
2. Untick **Allow Cache Collection**, remove `archive.wow.tools` from **CDN Fallback Hosts**, and press **Apply**. Exports go to the default folder, `wow.export` in your home folder.
3. **Open Local Installation**, choose the `World of Warcraft` folder itself (choosing `_forever_` fails), then **Forever** (product `wowf`). Note the build shown.
4. Find icon file ids in the **Data** tab. Spells: the `ID` in `SpellName` (names are in `Name_lang`), then `SpellIconFileDataID` in the `SpellMisc` row with that `SpellID`. Items: the `ID` in `ItemSparse` (names are in `Display_lang`), then `IconFileDataID` in `Item`; if that is `0`, see below.
5. **Textures** tab: type `[id]` in the filter, select the file, **Export as PNG**. Files keep their names (`interface/icons/<name>.png`), while the tables hold ids. For the page's icons, see [The icons](#the-icons).
6. Tables: **Data** tab, select `SpellName`, keep **Export all rows** ticked, **Export as CSV**. Do the same for `SpellMisc`. Files are named after the table.

For the data script (T-06a):

- CSV files are **separated by semicolons**, not commas. A cell holding `;`, `"` or a newline is quoted, so use a real CSV parser.
- **An array is one column**, its values joined by commas (`Attributes`, not `Attributes_0`, `Attributes_1`).
- **`Item.IconFileDataID` is `0` for many items, mostly armour and weapons.** It means: look up the item's appearance, as wow.export does. Also export `ItemModifiedAppearance` (`ItemID` to `ItemAppearanceID`) and `ItemAppearance` (`DefaultIconFileDataID`). Of the items with a name, all but nine then have an icon; those nine are nearly all test and placeholder items.
- `ItemModifiedAppearance` also has items that `Item` lacks, and points to one appearance that doesn't exist. That is normal.
- **A usable item can be in `Item` without a row in `ItemSparse`.** It then has no name, and the script can't take it.
- **Text is UTF-8 without a byte order mark.** Rows end in `\n`, the last one too, but cells in `Spell` and `ItemSparse` can hold `\r\n`. A quote inside a quoted cell is doubled.
- **Rows aren't sorted by id.**
- **`SpellMisc` has up to three rows for one spell**, one for each `DifficultyID`. Use the one with 0. Some spells have no row.
- **Ranks are in `Spell`**, as `NameSubtext_lang`: `Rank 4`, or for pets `Gorilla - Rank 3`. Other values aren't ranks: `Racial`, `Passive`, `Apprentice`, also `Rank 0` and `Rank 1.5`.
- **Icon 136235 stands for "no icon".** Thousands of spells have it, mostly internal ones, but also Attack (6603).
- A few names and subtexts have a space at the start or end.
- **`SkillLineAbility` lists who learns which spell:** `Spell`, its `SkillLine`, `ClassMask` and `AcquireMethod`. One spell can have several rows. About 1,000 rows name spells that `SpellName` lacks, which is normal.
- **`AcquireMethod` 3 means that nobody learns it:** parts of other spells, and leftovers. 0 is learned, 1 and 2 come automatically.
- **`ClassMask`** has the bit `1 << (class - 1)` for each class, and `-1` means all. **0 says nothing about the class**; many talents and all abilities in the pets' lines have it. Such a row counts for a class if another row of its skill line has the class's bit. `-1` doesn't make a line a class's own.
- **The same name and rank can belong to several spells**, and many items share a name. Conjure Food rank 2 is 597 and 1250; Major Healing Potion is 13446 and 223913.
- The files don't say which build they come from. Export all tables from the same one.

## The data script

`npm run data` reads the exported tables, applies the curation in `tools/curation/`, checks both, and writes `src/data/`. Those files are never edited by hand.

```sh
npm run data -- tools/raw/client/1.60.1.71619
```

- **The folder is named after the build**, because the exports don't say it. `tools/raw/` is gitignored. It needs `SpellName`, `Spell`, `SpellMisc`, `ItemSparse`, `Item`, `ItemModifiedAppearance`, `ItemAppearance` and `SkillLineAbility`, each as `<table>.csv`.
- **With a problem it lists them all, changes nothing and exits 1.** Otherwise it writes every file and removes any other `.json` from `src/data/`.
- **It checks each spell against `SkillLineAbility`:** somebody who sees the entry must learn every id, and no other spell of that name in the same skill lines may be missing. A spell without ranks can have the others that players learn in `alsoIds`, as items do below: Summon Warhorse has one id for each side. List a spell that is left out on purpose in `leftOut`, with a comment that says why. For the abilities of pets, `lines` on the block names their skill lines, and `talentOnly` is for a talent that the table lacks.
- **One name of an item is one entry.** Where the game has several items of the name, the menu gives the one in `ids`: the one with the highest required level, or else the lowest id. The others that players have, such as one for each class, level or side, go in `alsoIds`: the page knows them in a link, but the menu doesn't offer them. The wrong ones go in `leftOut`. A comment says why for both. The script refuses an item of the name in neither list, a `leftOut` that isn't needed, an id used twice, another name or icon than the first id's, and `alsoIds` on anything but an item or a spell without ranks. An entry's own `icon` stands for all of its ids, so with it their icons may differ.
- **The ranks are the tables'.** `countRanks` fills in those that the tables lack. Only an id in `rankByPlace` has the rank of its place in `ids` instead of the table's. That is only for what the owner has decided, as in Seal of Righteousness, and a comment says where. The script refuses it where the table gives the same rank.
- **A player sees each id once.** There are two exceptions, both for racials. `class` on an entry shows it to that class only, so that one name can have another id for each class. `alsoIn` on a block puts its spells in a second group of the section too.

**To add an entry:** put it in the file for its section in `tools/curation/`, with the game's name and every id by hand, each rank from 1 up. `icon`, `alsoIds`, `countRanks`, `rankByPlace`, `tags` and `short` are explained in `tools/catalog.ts`. Add a new group together with its first entry, and a new file to `index.ts`. Then run the script, and commit the curation and `src/data/` together. If the entry has an icon of its own, `npm run icons` says which to export ([The icons](#the-icons)); until then the entry shows as text. While players can still learn or get what an id stands for, it isn't swapped for another.

**After a patch:** export all eight tables again, and `GlobalStrings` to compare the names of functions and markers, into a folder with the new build's name, and run the script on it. The build changes in every file; any other change in the diff is the game's. The script reports a spell or item that was renamed or removed, a spell that nobody learns any more, a new rank, and a new item with the name of an entry. Then run `npm run icons` too, in case an icon is new ([The icons](#the-icons)). If Blizzard may have redrawn old ones, export them all again.

- Only the name changed: change `name`.
- The id is gone, nobody can learn or get it any more, or it means something else now, and the game has a new one for the same thing: put the new id in the old one's place. For one rank of several, that is the rank's place.
- There is a new item with an old name: put it in `alsoIds` if players have both, or in `leftOut` if it is something else.
- There is no new id: take out the whole entry. If it is only one rank of several, ask the owner. Don't just remove it: the ranks after it would no longer fit their places, and with `countRanks` they would be renumbered without a report.

Links that hold an old id keep it and show a placeholder (N1). An id in `alsoIds` shows the entry's name instead, so an id that players still have, but that left the menu, can go there: Find Herbs has its old rank 2.

**The script can't compare functions and target markers with the game.** It has no table for them and takes their names, numbers and icons as typed. It only rejects duplicates and impossible ids, such as a marker 9. So after a patch they are compared by hand:

- **Functions:** which ones there are comes from the binding files in the public mirror [Gethe/wow-ui-source], branch `forever`: `Bindings_Camelot.xml`, `Bindings.xml` of the group finder, and `Blizzard_PingUI/Bindings.xml`. Section 2 of [the T-06d spec](plans/T-06d-craftables-functions.md) has the commit and the paths of the first two. The names are `BINDING_NAME_<command>` in `GlobalStrings`, from our own export. A name can differ from the client's on purpose, as those of the four pings from "Ping: Attack" to "Ping: Assist" do; a comment in `functions.ts` says why.
- **Action bars:** the game's window lists Action Bars 2 to 8 only while they are switched on under Options > Action Bars, so a bar missing there proves nothing.
- **Target markers:** the names are `RAID_TARGET_1` to `RAID_TARGET_8` and `BINDING_NAME_RAIDTARGETNONE` in `GlobalStrings`. The same spec says where their icons come from.
- **A new function** goes into three places: its group in `tools/curation/functions.ts`, the end of `src/core/fixtures/function-numbers.json`, and the end of the table in `docs/link-format.md`. It gets the next free number, and no number is changed or used again.

**Entries of the kind `macro`** (Food, Water and Macro) have the page's own names, not the game's, so there is no name to compare. Their ids only tell the entries apart. A link holds the name and not the id, so renaming an entry doesn't change keys that already have it. For "Macro", the id 0, the page asks the player for the name.

**The icons of those entries aren't checked by the script either.** They are typed by hand, so compare each with its source in the exports: Food has the icon of Conjured Sourdough (item 8075), and Water that of Conjured Fresh Water (item 2288). Macro has 134400, the question mark.

**What CI can't see:** it doesn't have the exports, so it checks `src/data/` against the curation only: the same entries, order, tags and format, no file too many or missing, one build. Whether names, ranks and icon ids are the game's, whether somebody learns each spell, and whether the game has another item of a name or a `leftOut` or a `rankByPlace` isn't needed, shows only locally: after running the script on the same build, `git status` is clean. For functions, target markers and the icons of macros a clean `git status` shows nothing of the kind; compare them by hand, as above. Whoever tests or reviews a data PR does that.

## The icons

`npm run icons` makes the pictures that the page shows, in `src/icons/`, from the icons that `src/data/` names. Those files are never edited by hand.

```sh
npm run icons                   # looks in tools/raw/icons
npm run icons -- <folder>
```

It draws with Playwright's Chromium, so run `npx playwright install chromium` once.

1. Run it. **If icons are missing, it changes nothing in `src/icons/` and exits 1.** It writes a filter that finds only those to `tools/raw/icons-filter.txt`. A file that isn't a square PNG counts as missing.
2. In wow.export's settings, tick **Regular Expression Filtering** and untick **Name Exported Files**, so that each file is named by its number, as `132089.png`.
3. **Textures** tab: paste the filter, and compare the number of textures found with the script's. Select them all (click the first, then the last with Shift held) and **Export as PNG**.
4. Copy the files from `wow.export/interface/` in your home folder into `tools/raw/icons/`. Subfolders don't matter: the target markers come from `interface/targetingframe/`.
5. Run it again. With all icons there it replaces `src/icons/`: one sheet for each file in `src/data/`, and `sheets.json`, which lists the icons of each sheet in the order of their cells. If some are still missing, the new filter has only those.

**If the export stops at a texture that fails:** copy what came out, run the script again and paste the new filter. The one that failed is now the first in the list, because the app exports in the list's order. So select from the second on, or it stops there again. **If an icon can't be exported at all, tell Claude.** The script needs every icon, so Claude then either gives the entry another `icon` in the curation or asks you. This is read in the source of version 0.2.21, not seen.

Keep `tools/raw/icons/`: the script always needs all the icons, not only the new ones.

**Do it again** when a data change or a patch brings a new icon. The same icons give the same files, so afterwards `git status` shows only what changed.

## Trial

Run by the owner with cache collection off ([#6]).

| Checked | Result |
|---|---|
| Build the tool shows | 1.60.1.71619 |
| Ten icons by file id: four spells, four items, one racial, one raid marker | ten readable PNGs, 64×64, none failed |
| Compared with the game | they match |
| `SpellName` and `SpellMisc` exported twice | byte-identical |
| Fetched from a CDN | no `falling back to CDN` in the log; at startup the app does contact Blizzard's CDN hosts and downloads file lists from kruithne.net |

- Raid markers: one single marker was exported (64×64), and there is a 256×256 sheet. The other single files weren't checked (for T-13a). "Clear the marker" has the icon 135768, that of the spell Negative Charge.
- Some items appear twice under different ids with the same name. Section 6 of [the T-06c spec](plans/T-06c-consumables-gear.md) says which id the menu uses.

## Without a tool

`.build.info` names product `wowf`, build **1.60.1.71619**, enough to stamp the data. Game files are packed in the shared `Data/data` archives. None of the game's own `.db2` or `.blp` files are loose in the Forever folder; addons ship their own `.blp` files. The client's program contains the text `ExportInterfaceFiles`, so that command may exist. It wasn't needed and hasn't been run.

## Modifier limits

**Tested** rows come from [#4]: macOS 27.2.1, game build 1.60.1.71619. Everything about Windows is **documented only**, and so is every untested key. A documented shortcut doesn't prove that it wins over WoW. "Alt" is Option on a Mac, and F keys there may need Fn. A dash means that no system-wide use was found; uses inside other apps are left out.

Command is a fourth modifier (brief), so there are 16 layers: the base layer, seven without Command and eight with it. Windows has no Command key.

**Marking rule:** the page marks a combination that the game refuses or a system takes, names the system, and still lets the player assign it, because many shortcuts can be turned off. Only the marks of the chosen system show. The list that the page uses is `src/core/system-shortcuts.ts`. A new row goes into this table first.

| Combination | WoW on macOS | macOS | Windows | Evidence | Verdict |
|---|---|---|---|---|---|
| **Whole layers** | | | | | |
| Shift, Ctrl or Alt alone | fired | – | – | tested: [#4] | available |
| Shift+Ctrl, Shift+Alt, Ctrl+Alt | fired | – | Ctrl+Shift alone can switch keyboard layout | tested: [#4]; [Microsoft] | available |
| Shift+Ctrl+Alt | fired | – | – | tested: [#4] | available |
| Command, alone or with any of Shift, Ctrl, Alt (8 layers) | fired | single keys below | no Command key | tested: [#4] | available, Mac only |
| **Single keys** | | | | | |
| Ctrl+Up | did not fire | Mission Control | – | tested: [#4]; [Apple] | mark: failed on macOS |
| Ctrl+Down | not tried | app windows | – | documented only: [Apple] | mark: macOS |
| Ctrl+Left, Ctrl+Right | not tried | switch spaces | – | documented only: [Spaces] | mark: macOS |
| Ctrl+Space | fired | input source, if several are set up | Chinese IME | tested: [#4]; [Apple], [Microsoft] | mark: macOS, Windows |
| Ctrl+Alt+Space | not tried | input source | – | documented only: [Apple] | mark: macOS |
| Ctrl+F2 | did not fire | focus the menu bar | – | tested: [#4]; [Apple] | mark: failed on macOS |
| Ctrl+F3 to F8 | not tried | move keyboard focus | – | documented only: [Apple] | mark: macOS |
| Ctrl+Tab | did not fire | – | – | tested: [#4] | mark: failed on macOS |
| Ctrl+M1 | can't be bound | right click | – | tested: [#4]; [Click] | mark: refused by the game on macOS |
| Command+Q, Shift+Command+Q | not tried | quit the app, log out | – | documented only: [Apple] | mark: macOS |
| Command+Tab, Command+Grave | not tried | switch app or window | – | documented only: [Apple] | mark: macOS |
| Command+Space, Alt+Command+Space | not tried | Spotlight | – | documented only: [Apple] | mark: macOS |
| Command+H, M, W, also with Alt | not tried | hide, minimise, close windows | – | documented only: [Apple] | mark: macOS |
| Ctrl+Command+Q, Alt+Command+Esc | not tried | lock screen, force quit | – | documented only: [Apple] | mark: macOS |
| Ctrl+Command+Space, Ctrl+Command+F | not tried | character viewer, full screen | – | documented only: [Apple] | mark: macOS |
| Shift+Command+3, 4, 5 | not tried | screenshots | – | documented only: [Apple] | mark: macOS |
| Shift+Alt+Command+Q | not tried | log out at once | – | documented only: [Apple] | mark: macOS |
| Alt+Command+D | not tried | show or hide the Dock | – | documented only: [Apple] | mark: macOS |
| Shift+Ctrl+F6 | not tried | focus the previous panel | – | documented only: [Apple] | mark: macOS |
| Shift+Command+Grave | not tried | switch window | – | documented only: [Apple] | mark: macOS |
| Alt+Command+Grave | not tried | focus the window drawer | – | documented only: [Apple] | mark: macOS |
| Alt+Command+F5 | not tried | Accessibility Shortcuts | – | documented only: [Apple] | mark: macOS |
| Shift+Ctrl+Command+3, 4 | not tried | screenshots | – | documented only: [Shots] | mark: macOS |
| Alt+Tab, Ctrl+Alt+Tab, Alt+Esc | not tried | – | switch windows | documented only: [Microsoft] | mark: Windows |
| Ctrl+Esc | not tried | – | Start menu | documented only: [Microsoft] | mark: Windows |
| Ctrl+Shift+Esc | not tried | – | Task Manager | documented only: [Microsoft] | mark: Windows |
| Alt+F4 | not tried | – | close window | documented only: [Microsoft] | mark: Windows |
| Alt+Space | not tried | – | window menu | documented only: [Microsoft] | mark: Windows |
| Ctrl+Alt+Del | not tried | – | security screen | documented only: [Microsoft] | mark: Windows |
| Print Screen, Alt+Print Screen | not tried | – | screenshots | documented only: [Microsoft] | mark: Windows |
| Left Win, Right Win | not tried | – | Start menu | documented only: [Microsoft] | mark: Windows |
| Shift+Alt+Print Screen | not tried | – | High Contrast | documented only: [Sticky] | mark: Windows |
| Shift+Alt+Num Lock | not tried | – | Mouse Keys | documented only: [Sticky] | mark: Windows |
| Shift+Num Pad 0 to 4, 6 to 9 | not tried | – | with Num Lock on: Insert, End, Down, Page Down, Left, Right, Home, Up, Page Up | documented only: [NumLock] | mark: Windows |

- **What is taken from [Apple]** (published 2026-09-14), which mixes shortcuts of the system with those of the Finder and of text fields. A row is taken when all of these hold, and Microsoft's pages are read the same way:
  1. It is a key of our keyboard with Shift, Ctrl, Alt or Command. Not with Fn, the power button, brightness, volume, a double press, or a click or drag.
  2. The page says that it acts on the system, the screen, the login, the input, or an app and its windows as a whole. Not on a file, a folder, text, a document or a control inside a window.
  3. It isn't under "Text-editing shortcuts" and isn't said to work in the Finder only.
  4. The page doesn't say that a player has to turn it on first, as for Ctrl+Alt+Command with 8, Comma and Period, and for Shift+Command+6 and Shift+Command+Space, which need Siri AI (Beta).
- Combinations with the Windows key have no layer of their own on Windows, so they are left out.
- Mouse button 4 and wheel up fired with Shift and with Shift+Ctrl+Alt, also with Command; left and right buttons were accepted alone, with Shift and with Ctrl, except Ctrl+left ([#4]).
- In the game, Ctrl+left click didn't act as a right click either. That is the owner's observation on one addon's map icon that treats the two clicks differently.
- For Ctrl+Up, Ctrl+F2 and Ctrl+Tab, it isn't known whether macOS or WoW was the cause. macOS shortcuts can be changed or turned off.
- **Unconfirmed ([#51]):** a key with nothing on a layer may fire its plain binding. The source ([wiki]) describes a query function, not real key presses, and the wiki files it under removed functions.
- **The drawn modifier keys aren't marked.** The client's own code ([Gethe/wow-ui-source], branch `forever`, `BindingUtil.lua`) skips Shift, Ctrl, Alt and Command as the key of a binding, but it also skips M1 and M2, which the window accepted in the test ([#4]). Unconfirmed until tested.
- **Shift with the number pad:** Shift overrides Num Lock on Windows ([NumLock]); what WoW receives is untested. Num Pad 5 and Num Pad Period aren't marked, because the post doesn't name them.
- Windows: pressing Shift five times toggles Sticky Keys ([Sticky]).

## Discord

A 1,900-character link, from an account without Nitro ([#5]). The phone's system wasn't stated.

| Where | Result |
|---|---|
| Sends as an ordinary message | passed |
| Desktop: whole link clickable, opens ending in `END` | passed |
| Phone: the same | passed |

**1,900 stands.**

[#4]: https://github.com/ulkden/wow-keybinder/issues/4
[#5]: https://github.com/ulkden/wow-keybinder/issues/5
[#6]: https://github.com/ulkden/wow-keybinder/issues/6
[#51]: https://github.com/ulkden/wow-keybinder/issues/51
[wow.export]: https://github.com/Kruithne/wow.export/releases/tag/0.2.21
[Gethe/wow-ui-source]: https://github.com/Gethe/wow-ui-source
[wiki]: https://warcraft.wiki.gg/wiki/API_GetBindingByKey
[Apple]: https://support.apple.com/en-us/102650
[Shots]: https://support.apple.com/en-us/102646
[Spaces]: https://support.apple.com/guide/mac-help/work-in-multiple-spaces-mh14112/mac
[Click]: https://support.apple.com/guide/mac-help/right-click-mh35853/mac
[Microsoft]: https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec
[Sticky]: https://support.microsoft.com/en-us/accessibility/windows/windows-keyboard-shortcuts-for-accessibility
[NumLock]: https://devblogs.microsoft.com/oldnewthing/20040906-00/?p=37953
