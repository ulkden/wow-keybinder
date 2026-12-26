# Data sources, icons, modifier limits and link length (T-03)

As of 2026-12-26. The trial and both manual tests are **not done yet**.

1. **Game tables:** from the installed client, exported to CSV with wow.export.
2. **Icons:** from the installed client, exported to PNG with wow.export. Not tried yet.
3. **Blocked modifier combinations:** no whole layer is documented as blocked, only single keys. Not tested yet ([#4]).
4. **1,900-character link in Discord:** not tested yet ([#5]). 1,900 is the planned limit, unconfirmed.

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

The points below come from reading the 0.2.21 source. The app has not been run.

- **It uploads client cache files unless told not to.** "Allow Cache Collection" is on by default and there is no prompt. Opening a local installation then sends to kruithne.net the recent cache files (`Cache/WDB` and `Cache/ADB`) of **every** WoW version in the install folder, hashes of the game programs, build details and a lasting random machine id. **Turn it off before opening an installation.**
- **It can fetch from Blizzard's servers** by itself when a file is missing locally. No setting to stop this was found. The runtime log then says `falling back to CDN`.
- It also downloads file names, table definitions and keys from GitHub and kruithne.net.
- It reads no command-line option for exporting, so every export is done by clicking.

### Steps

1. Start the app. In the menu at the top right, open **Manage Settings**.
2. Untick **Allow Cache Collection**. Set **Export Directory** to the full path of `tools/raw/wow-export-trial` in your clone (gitignored). Press **Apply**.
3. **Open Local Installation**, choose the `World of Warcraft` folder, then **Forever** (product `wowf`). Note the build shown.
4. Find icon file ids in the **Data** tab. Spells: the id from `SpellName`, then the `SpellIconFileDataID` column of its `SpellMisc` row. Items: the id from `ItemSparse`, then `IconFileDataID` in `Item`. These column names are unconfirmed.
5. **Textures** tab: type `[id]` in the filter, select the file, **Export as PNG**.
6. Raid markers: filter for `raidtargetingicon`. They may be one shared texture, not yet checked (affects T-06d and T-13a).
7. Tables: **Data** tab, select `SpellName`, keep **Export all rows** ticked, **Export as CSV**. Do the same for `SpellMisc`. Files are named after the table.

## Trial: pending

Not run ([#6]). The agent had no tool for operating a graphical app, and neither the cache upload nor the macOS rejection above was known when the owner approved the tool.

| To record | Result |
|---|---|
| Build the tool shows | pending |
| Ten icons: four spells (Fireball, Heroic Strike, Renew, Sinister Strike), four items (Hearthstone, Linen Cloth, Minor Healing Potion, Minor Mana Potion), one racial (War Stomp), one raid marker | pending |
| Readable images, their size, any that failed | pending |
| Two or three compared with the game | pending |
| `SpellName` and `SpellMisc` exported twice: same checksums? | pending |
| Anything fetched from Blizzard's servers | pending |

For the second run, first copy the CSV files to a `run1` folder inside the export directory, then export again and compare with `shasum -a 256`. The example names are from earlier WoW versions; use another if one is missing.

## Without a tool

`.build.info` names product `wowf`, build **1.60.1.71619**, enough to stamp the data. Game files are packed in the shared `Data/data` archives, with no loose `.db2` or `.blp` files in the Forever folder. The client's program contains the text `ExportInterfaceFiles`, so that command may exist. It hasn't been run.

## Modifier limits

Every row is **documented only** until [#4] has results. A documented system shortcut doesn't prove that it wins over WoW. "Alt" is Option on a Mac, and F keys there may need Fn. A dash means that the sources read list no use. "Warn" and "unavailable" are proposals for T-09b.

| Combination | WoW | macOS | Windows | Evidence | Verdict |
|---|---|---|---|---|---|
| **Whole layers** | | | | | |
| Shift, Ctrl or Alt alone | `SHIFT-T`, `ALT-G` shown | – | – | documented only: [wiki], [wiki2] | available |
| Ctrl+Alt | `ALT-CTRL-F` shown | – | – | documented only: [wiki] | available |
| Shift+Ctrl, Shift+Alt | no example | – | Ctrl+Shift alone can switch keyboard layout | documented only: [Apple], [Microsoft] | available |
| Shift+Ctrl+Alt | `ALT-CTRL-SHIFT-F1` shown | – | – | documented only: [wiki2] | available |
| **Single keys** | | | | | |
| Ctrl+Up, Ctrl+Down | not stated | Mission Control, app windows | – | documented only: [Apple] | warn |
| Ctrl+Left, Ctrl+Right | not stated | switch spaces | – | documented only: [Spaces] | warn |
| Ctrl+Space | not stated | input source | Chinese IME | documented only: [Apple], [Microsoft] | warn |
| Ctrl+Alt+Space | not stated | input source | – | documented only: [Apple] | warn |
| Ctrl+F2 to F8 | not stated | move keyboard focus | – | documented only: [Apple] | warn |
| Ctrl+M1 | not stated | right click | – | documented only: [Click] | warn |
| Alt+Tab, Ctrl+Alt+Tab, Alt+Esc | not stated | – | switch windows | documented only: [Microsoft] | warn |
| Ctrl+Esc | not stated | – | Start menu | documented only: [Microsoft] | warn |
| Ctrl+Shift+Esc | not stated | – | Task Manager | documented only: [Microsoft] | warn |
| Alt+F4 | not stated | – | close window | documented only: [Microsoft] | warn |
| Alt+Space | not stated | – | window menu | documented only: [Microsoft] | warn |
| Ctrl+Alt+Del | not stated | – | security screen | documented only: [Microsoft] | unavailable |

- No list of keys that WoW refuses was found.
- WoW drops modifiers until a binding matches ([wiki2]), so a key with nothing on a layer can fire its plain binding.
- macOS shortcuts can be changed or turned off. Apple lists Ctrl+Tab only for moving between controls.
- Windows: pressing Shift five times toggles Sticky Keys ([Sticky]).

## Discord

| Where | Result |
|---|---|
| Sends as an ordinary message | pending [#5] |
| Desktop: whole link clickable, opens ending in `END` | pending [#5] |
| Phone: the same | pending [#5] |

Whether 1,900 stands is **pending** [#5]. If it fails, ADR 0004 and the brief change only after the owner decides.

[#4]: https://github.com/ulkden/wow-keybinder/issues/4
[#5]: https://github.com/ulkden/wow-keybinder/issues/5
[#6]: https://github.com/ulkden/wow-keybinder/issues/6
[wow.export]: https://github.com/Kruithne/wow.export/releases/tag/0.2.21
[wiki]: https://warcraft.wiki.gg/wiki/API_SetBinding
[wiki2]: https://warcraft.wiki.gg/wiki/API_GetBindingByKey
[Apple]: https://support.apple.com/en-us/102650
[Spaces]: https://support.apple.com/guide/mac-help/work-in-multiple-spaces-mh14112/mac
[Click]: https://support.apple.com/guide/mac-help/right-click-mh35853/mac
[Microsoft]: https://support.microsoft.com/en-us/windows/keyboard-shortcuts-in-windows-dcc61a57-8ff0-cffe-9796-cb9706c75eec
[Sticky]: https://support.microsoft.com/en-us/accessibility/windows/windows-keyboard-shortcuts-for-accessibility
