# Data sources, icons, modifier limits and link length (T-03)

As of 2026-12-26. The macOS and Discord tests are done. The trial is **partly done** ([#6]), and Windows is untested.

1. **Game tables:** from the installed client, exported to CSV with wow.export.
2. **Icons:** from the installed client, exported to PNG with wow.export. No icon exported yet.
3. **Blocked modifier combinations:** no whole layer was blocked on macOS, Command layers included; some single keys didn't fire ([#4]).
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

The points below come from reading the 0.2.21 source.

- **It uploads client cache files unless told not to.** "Allow Cache Collection" is on by default and there is no prompt. Opening a local installation then sends to kruithne.net the recent cache files (`Cache/WDB` and `Cache/ADB`) of **every** WoW version in the install folder, hashes of the game programs, build details and a lasting random machine id. **Turn it off before opening an installation.**
- **It can fetch from Blizzard's servers** by itself when a file is missing locally. No setting to stop this was found. The runtime log then says `falling back to CDN`.
- It also downloads file names, table definitions and keys from GitHub and kruithne.net.
- It reads no command-line option for exporting, so every export is done by clicking.

### Steps

1. Start the app. In the menu at the top right, open **Manage Settings**.
2. Untick **Allow Cache Collection** and press **Apply**. Exports go to the default folder, `wow.export` in your home folder.
3. **Open Local Installation**, choose the `World of Warcraft` folder itself (choosing `_forever_` fails), then **Forever** (product `wowf`). Note the build shown.
4. Find icon file ids in the **Data** tab. Spells: the id in `SpellName` (names are in `Name_lang`), then `SpellIconFileDataID` in the `SpellMisc` row with that `SpellID`. Items: the id from `ItemSparse`, then `IconFileDataID` in `Item` (these two unconfirmed).
5. **Textures** tab: type `[id]` in the filter, select the file, **Export as PNG**.
6. Raid markers: filter for `raidtargetingicon`. They may be one shared texture, not yet checked (affects T-06d and T-13a).
7. Tables: **Data** tab, select `SpellName`, keep **Export all rows** ticked, **Export as CSV**. Do the same for `SpellMisc`. Files are named after the table. **They are separated by semicolons, not commas** (for T-06a).

## Trial: partly done, pending

The owner ran the app with cache collection off ([#6]).

| To record | Result |
|---|---|
| Build the tool shows | 1.60.1.71619 |
| Ten icons: four spells (Fireball, Heroic Strike, Renew, Sinister Strike), four items (Hearthstone, Linen Cloth, Minor Healing Potion, Minor Mana Potion), one racial (War Stomp), one raid marker | pending |
| Readable images, their size, any that failed | pending |
| Two or three compared with the game | pending |
| `SpellName` and `SpellMisc` exported twice: same checksums? | first export worked, second pending |
| Anything fetched from Blizzard's servers | no `falling back to CDN` in the log so far; at startup the app does contact Blizzard's CDN hosts and downloads file lists from kruithne.net |

For the second run, first copy the CSV files to a `run1` folder inside the export folder, then export again and compare with `shasum -a 256`. The example names are from earlier WoW versions; use another if one is missing.

## Without a tool

`.build.info` names product `wowf`, build **1.60.1.71619**, enough to stamp the data. Game files are packed in the shared `Data/data` archives, with no loose `.db2` or `.blp` files in the Forever folder. The client's program contains the text `ExportInterfaceFiles`, so that command may exist. It hasn't been run.

## Modifier limits

**Tested** rows come from [#4]: macOS 27.2.1, game build 1.60.1.71619. Everything about Windows is **documented only**, and so is every untested key. A documented shortcut doesn't prove that it wins over WoW. "Alt" is Option on a Mac, and F keys there may need Fn. A dash means that the sources read list no use. "Warn" and "unavailable" are proposals for T-09b.

Command is a fourth modifier (brief), so there are 16 layers: the base layer, seven without Command and eight with it. Windows has no Command key.

| Combination | WoW on macOS | macOS | Windows | Evidence | Verdict |
|---|---|---|---|---|---|
| **Whole layers** | | | | | |
| Shift, Ctrl or Alt alone | fired | – | – | tested: [#4] | available |
| Shift+Ctrl, Shift+Alt, Ctrl+Alt | fired | – | Ctrl+Shift alone can switch keyboard layout | tested: [#4] | available |
| Shift+Ctrl+Alt | fired | – | – | tested: [#4] | available |
| Command with Shift, Ctrl, Alt in any mix (7 layers) | fired | – | no Command key | tested: [#4] | available, Mac only |
| Command alone | not tried | single keys below | no Command key | documented only: [Apple] | available, Mac only |
| **Single keys** | | | | | |
| Ctrl+Up | did not fire | Mission Control | – | tested: [#4] | warn |
| Ctrl+Down | not tried | app windows | – | documented only: [Apple] | warn |
| Ctrl+Left, Ctrl+Right | not tried | switch spaces | – | documented only: [Spaces] | warn |
| Ctrl+Space | fired | input source, if several are set up | Chinese IME | tested: [#4] | warn |
| Ctrl+Alt+Space | not tried | input source | – | documented only: [Apple] | warn |
| Ctrl+F2 | did not fire | focus the menu bar | – | tested: [#4] | warn |
| Ctrl+F3 to F8 | not tried | move keyboard focus | – | documented only: [Apple] | warn |
| Ctrl+Tab | did not fire | next control in a text field | – | tested: [#4] | warn |
| Ctrl+M1 | accepted | right click | – | tested: [#4]; documented: [Click] | warn |
| Command+Q | not tried | quit the app | – | documented only: [Apple] | warn |
| Command+Tab, Command+Space | not tried | switch app, Spotlight | – | documented only: [Apple] | warn |
| Command+H, Command+M, Command+W | not tried | hide, minimise, close window | – | documented only: [Apple] | warn |
| Ctrl+Command+Q, Alt+Command+Esc | not tried | lock screen, force quit | – | documented only: [Apple] | warn |
| Alt+Tab, Ctrl+Alt+Tab, Alt+Esc | not tried | – | switch windows | documented only: [Microsoft] | warn |
| Ctrl+Esc | not tried | – | Start menu | documented only: [Microsoft] | warn |
| Ctrl+Shift+Esc | not tried | – | Task Manager | documented only: [Microsoft] | warn |
| Alt+F4 | not tried | – | close window | documented only: [Microsoft] | warn |
| Alt+Space | not tried | – | window menu | documented only: [Microsoft] | warn |
| Ctrl+Alt+Del | not tried | – | security screen | documented only: [Microsoft] | unavailable |

- Mouse button 4 and wheel up fired with Shift and with Shift+Ctrl+Alt, also with Command; left and right buttons were accepted alone, with Shift and with Ctrl ([#4]). The results don't say whether Ctrl+left click also acted as a right click.
- For Ctrl+Up, Ctrl+F2 and Ctrl+Tab, it isn't known whether macOS or WoW was the cause. macOS shortcuts can be changed or turned off.
- WoW drops modifiers until a binding matches ([wiki]), so a key with nothing on a layer can fire its plain binding.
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
[wow.export]: https://github.com/Kruithne/wow.export/releases/tag/0.2.21
[wiki]: https://warcraft.wiki.gg/wiki/API_GetBindingByKey
[Apple]: https://support.apple.com/en-us/102650
[Spaces]: https://support.apple.com/guide/mac-help/work-in-multiple-spaces-mh14112/mac
[Click]: https://support.apple.com/guide/mac-help/right-click-mh35853/mac
[Microsoft]: https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec
[Sticky]: https://support.microsoft.com/en-us/accessibility/windows/windows-keyboard-shortcuts-for-accessibility
